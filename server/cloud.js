import {streamMedia} from './media.js';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createApi } from './api.js';
import { paymentConfig } from './payments.js';

const attempts=new Map();

// Each invocation owns its scratch file. A successful mutation must reach
// persistent storage before the client receives a receipt or session cookie.
export async function serve(req,res,store){
  const dir=await mkdtemp(join(tmpdir(),'bg-'));
  const file=join(dir,'arena.sqlite');
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Content-Type','application/json');
  try{
    const chunks=[];
    let length=0;
    if(req.readableEnded && req.body!=null){
      chunks.push(Buffer.from(typeof req.body==='string'?req.body:JSON.stringify(req.body)));
    }else{
      for await(const chunk of req){
        length+=chunk.length;
        if(length>65536){
          res.statusCode=413;
          return res.end(JSON.stringify({error:'Request too large'}));
        }
        chunks.push(Buffer.from(chunk));
      }
    }
    const config={...paymentConfig(dir),cloud:true,attempts,ip:req.headers['x-real-ip']||req.socket.remoteAddress};
    for(let retry=0;retry<4;retry++){
      const {bytes,etag}=await store.load();
      if(!etag || !bytes.length)throw Error('Storage not initialized');
      await writeFile(file,bytes,{mode:0o600});
      const api=createApi(dir,config);
      if(req.method==='GET'&&req.url.startsWith('/api/arena-files/')){
        const file=req.url.split('?')[0].slice('/api/arena-files/'.length);
        const published=api.media.published(file);
        api.close();
        if(!published){res.statusCode=404;return res.end('{}')}
        return await streamMedia(req,res,file);
      }
      const input=Object.assign(Readable.from(chunks),{url:req.url,method:req.method,headers:req.headers,socket:{encrypted:true}});
      const headers={};
      const output={setHeader(k,v){headers[k]=v},end(data){this.data=data}};
      try{await api(input,output)}finally{api.close()}
      if(req.method!=='GET' && output.statusCode<300){
        const updated=await readFile(file);
        if(!updated.equals(bytes) && !await store.save(updated,etag))continue;
        // Never remove old files until the published library has committed.
        await api.media.cleanup().catch(()=>console.warn('Media cleanup failed'));
      }
      for(const [key,value] of Object.entries(headers))res.setHeader(key,value);
      res.statusCode=output.statusCode;
      return res.end(output.data);
    }
    throw Error('Concurrent updates');
  }catch(error){
    console.error('Booking storage error',error.name,error.code);
    res.statusCode=503;
    res.end(JSON.stringify({error:'Booking service busy. Please retry shortly.'}));
  }finally{
    await rm(dir,{recursive:true,force:true});
  }
}
