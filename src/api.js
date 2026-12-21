async function request(path,method,data) {
  const read=method==='GET';
  const controller=new AbortController();
  const timeout=read?setTimeout(()=>controller.abort(),10000):null;
  try {
    const response=await fetch('/api/'+path,{
      method,
      headers:data?{'Content-Type':'application/json'}:{},
      body:JSON.stringify(data),
      cache:'no-store',
      signal:controller.signal
    });
    const json=response.headers.get('content-type')?.includes('application/json');
    const result=json?await response.json():null;
    if(!response.ok || !json){
      throw Object.assign(new Error(result?.error||'Booking service unavailable. Please retry shortly.'),{status:response.status});
    }
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

export async function api(path,method='GET',data){
  for(let attempt=0;;attempt++){
    try{return await request(path,method,data)}
    catch(error){
      const network=error.name==='AbortError'||error instanceof TypeError||error instanceof SyntaxError;
      if(method==='GET' && attempt<2 && (network||[502,503,504].includes(error.status))){
        await new Promise(resolve=>setTimeout(resolve,500*2**attempt));
        continue;
      }
      if(!network)throw error;
      throw new Error(method==='GET'?'Connection lost. Check your internet connection and retry.':
        'Connection lost. Check whether the change was saved before trying again.');
    }
  }
}
