export async function api(path, method='GET', data) {
  const response=await fetch('/api/'+path,{
    method,
    headers: data ? {'Content-Type':'application/json'} : {},
    body: JSON.stringify(data),
    cache:'no-store'
  });
  if(!response.headers.get('content-type')?.includes('application/json')){
    throw new Error('Booking service unavailable. Please retry shortly.');
  }
  const result=await response.json();
  if(!response.ok)throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}
