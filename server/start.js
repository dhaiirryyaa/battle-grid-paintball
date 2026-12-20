import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { createApi } from './api.js';

const api=createApi();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer((req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  api(req,res,async()=>{
    let path=req.url.split('?')[0];
    if(['/', '/admin', '/admin/', '/index.html'].includes(path))path='/index.html';
    else if(/^\/videos\/[\w-]+\.mp4$/.test(path)){
      const file=new URL('../dist'+path,import.meta.url);
      try{
        const {size}=await stat(file);
        const range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
        const start=range ? (range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))) : 0;
        const end=range?.[1] && range[2]?Math.min(size-1,Number(range[2])):size-1;
        if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
        res.setHeader('Accept-Ranges','bytes');
        if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);
        res.writeHead(range?206:200,{'Content-Type':'video/mp4','Content-Length':end-start+1});
        if(req.method==='HEAD')return res.end();
        const stream=createReadStream(file,{start,end});
        res.on('close',()=>stream.destroy());
        stream.on('error',()=>res.destroy());
        return stream.pipe(res);
      }catch{return res.writeHead(404).end()}
    }
    else if(!/^\/(assets|images|videos)\/[\w-]+\.(js|css|png|jpg|webp|woff2)$/.test(path)){
      res.writeHead(404).end();return;
    }
    try{
      const content=await readFile(new URL('../dist'+path,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(path)]}).end(content);
    }catch{res.writeHead(404).end()}
  });
});
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>{
  console.log('Battle Grid listening on port',server.address().port);
});
