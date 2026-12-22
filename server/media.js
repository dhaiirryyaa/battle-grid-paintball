import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {createReadStream} from 'node:fs';
import {mkdir,readFile,stat,writeFile,unlink} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {categories,originalMedia,fileTypes,maxBytes,galleryItems} from '../src/media.js';

const pattern=/^[a-f0-9-]{36}\.(jpg|png|webp|mp4)$/;
const mime=file=>Object.keys(fileTypes).find(type=>fileTypes[type]===file.split('.').pop());
const url=file=>'/api/arena-files/'+file;
const validFile=file=>typeof file==='string'&&pattern.test(file);
const files=item=>[item?.video,item?.imageUrl].filter(path=>path?.startsWith('/api/arena-files/')).map(path=>path.split('/').pop());
const pathFor=file=>'arena-media/'+file;

export async function streamMedia(req,res,file,dir){
  if(!validFile(file))return res.writeHead(404).end();
  let stream,range,size;
  const requested=req.headers.range;
  if(requested&&!/^bytes=\d+-\d*$/.test(requested))return res.writeHead(416).end();
  try{
    if(dir){
      const path=join(dir,'media',file);
      size=(await stat(path)).size;
      let start=0,end=size-1;
      if(requested){
        const [a,b]=requested.slice(6).split('-');
        start=Number(a);end=b?Math.min(Number(b),end):end;
        if(start>end)return res.writeHead(416).end();
        range='bytes '+start+'-'+end+'/'+size;
        size=end-start+1;
      }
      stream=createReadStream(path,{start,end});
    }else{
      const {get}=await import('@vercel/blob');
      const result=await get(pathFor(file),{access:'private',headers:requested?{Range:requested}:{}});
      if(!result?.stream)return res.writeHead(404).end();
      stream=Readable.fromWeb(result.stream);
      range=result.headers.get('content-range');
      size=result.headers.get('content-length');
    }
    res.setHeader('Content-Type',mime(file));
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
    res.setHeader('Cache-Control','public, max-age=300');
    res.setHeader('Accept-Ranges','bytes');
    if(range)res.setHeader('Content-Range',range);
    if(size)res.setHeader('Content-Length',size);
    res.statusCode=range?206:200;
    await pipeline(stream,res);
  }catch{if(!res.headersSent)res.writeHead(404).end();else res.destroy()}
}

export function mediaStore(db,dir,cloud){
  db.exec('CREATE TABLE IF NOT EXISTS media_library(venue TEXT PRIMARY KEY, data TEXT)');
  const folder=join(dir,'media');
  const garbage=[];
  function library(venue){
    const row=db.prepare('SELECT data FROM media_library WHERE venue=?').get(venue);
    return row?JSON.parse(row.data):{version:0,items:[],removed:[],lobby:null,banner:null};
  }
  function published(file){
    return validFile(file)&&['rr','ec'].some(v=>library(v).items.some(item=>files(item).includes(file)));
  }
  async function ticket(type,send,fail){
    if(typeof type!=='string'||!Object.hasOwn(fileTypes,type))return fail(400,'Use JPEG, PNG, WebP or MP4.');
    const file=randomUUID()+'.'+fileTypes[type];
    if(!cloud)return send(200,{file});
    const {generateClientTokenFromReadWriteToken}=await import('@vercel/blob/client');
    const pathname=pathFor(file);
    const token=await generateClientTokenFromReadWriteToken({pathname,allowedContentTypes:[type],
      maximumSizeInBytes:maxBytes(type),validUntil:Date.now()+900000,allowOverwrite:false,addRandomSuffix:false});
    send(200,{file,pathname,token});
  }
  async function upload(req,file,send,fail){
    if(cloud||!validFile(file)||mime(file)!==req.headers['content-type'])return fail(400,'Invalid file type.');
    const parts=[];
    let length=0;
    for await(const chunk of req){
      if((length+=chunk.length)>maxBytes(mime(file)))return fail(413,'File too large.');
      parts.push(chunk);
    }
    await mkdir(folder,{recursive:true,mode:0o700});
    await writeFile(join(folder,file),Buffer.concat(parts),{flag:'wx',mode:0o600});
    send(201,{file});
  }
  async function check(file){
    if(!validFile(file)||published(file))return false;
    const type=mime(file);
    let bytes;
    if(cloud){
      const {head,get}=await import('@vercel/blob');
      const info=await head(pathFor(file));
      if(info.size>maxBytes(type)||info.contentType!==type)return false;
      const response=await get(pathFor(file),{access:'private',headers:{Range:'bytes=0-31'}});
      const reader=response.stream.getReader();
      try{bytes=Buffer.from((await reader.read()).value)}finally{await reader.cancel()}
    }else bytes=await readFile(join(folder,file));
    if(bytes.length<12)return false;
    return type==='video/mp4'?bytes.toString('ascii',4,8)==='ftyp':
      type==='image/png'?bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a':
      type==='image/webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':
      bytes.subarray(0,3).toString('hex')==='ffd8ff';
  }
  async function edit(venue,body,send,fail){
    const data=library(venue);
    const {version,action,id,category,file,poster,target}=body;
    if(version!==data.version)return fail(409,'Gallery changed. Reload before editing.');
    const old=galleryItems(data).find(item=>item.id===id);
    if(action==='background'){
      if(!['lobby','banner'].includes(target)||(id!==null&&!old?.video))return fail(400,'Select a video.');
      data[target]=id;
    }else if(action==='restore'){
      data.removed=[];
    }else if(['add','replace','delete'].includes(action)){
      if(action!=='add'&&!old)return fail(404,'Gallery item not found.');
      const change=action==='add'?null:old;
      let item;
      if(action!=='delete'){
        const title=typeof body.title==='string'&&body.title.trim();
        const video=validFile(file)&&mime(file)==='video/mp4';
        if(!title||title.length>80||!categories.includes(category)||(!change&&data.items.length>=100))return fail(400,'Check title, category and the 100 upload limit.');
        try{
          if(!await check(file)||video&&(!validFile(poster)||mime(poster)!=='image/jpeg'||!await check(poster)))return fail(400,'Invalid media or preview.');
        }catch{return fail(400,'Upload unavailable. Please upload the file again.')}
        item={id:randomUUID(),uploaded:true,title,caption:title,category,tag:'Battle Grid',accent:'#fff',
          stat:video?'Video':'Photo',imageUrl:url(video?poster:file),video:video?url(file):undefined};
      }
      if(change){
        if(!change.uploaded)data.removed.push(change.id);
        data.items=data.items.filter(i=>i.id!==change.id);
        for(const key of ['lobby','banner'])if(data[key]===change.id)data[key]=item?.video?item.id:null;
        garbage.push(...files(change));
      }
      if(item)data.items.unshift(item);
    }else return fail(400,'Unknown gallery action.');
    if(library(venue).version!==version)return fail(409,'Gallery changed. Reload before editing.');
    data.version++;
    db.prepare('INSERT OR REPLACE INTO media_library VALUES(?,?)').run(venue,JSON.stringify(data));
    send(200,data);
  }
  async function cleanup(){
    const paths=garbage.splice(0);
    if(!paths.length)return;
    if(cloud){
      const {del}=await import('@vercel/blob');
      await del(paths.map(pathFor));
    }else await Promise.all(paths.map(file=>unlink(join(folder,file))));
  }
  return {library,published,ticket,upload,edit,cleanup};
}
