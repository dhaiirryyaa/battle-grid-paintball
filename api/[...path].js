import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { serve } from '../server/cloud.js';

const key='private/arena.sqlite';
const store={
  async load(){
    const result=await get(key,{access:'private',useCache:false});
    if(result?.statusCode!==200)throw Error('Booking storage unavailable');
    // Compressed downloads use a weak HTTP validator. Conditional writes
    // require the same object version in the store's quoted, strong format.
    const etag=result.blob.etag.replace(/^W\//,'');
    return {etag,bytes:Buffer.from(await new Response(result.stream).arrayBuffer())};
  },
  async save(bytes,etag){
    try{
      await put(key,bytes,{access:'private',addRandomSuffix:false,allowOverwrite:true,
        contentType:'application/octet-stream',ifMatch:etag});
      return true;
    }catch(error){
      if(error instanceof BlobPreconditionFailedError)return false;
      throw error;
    }
  }
};

export default function handler(req,res){
  return serve(req,res,store);
}
