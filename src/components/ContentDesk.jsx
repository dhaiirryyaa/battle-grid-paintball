import {useEffect,useRef,useState} from 'react';
import {MapPin,Upload,Trash2,RefreshCw,ShieldCheck} from 'lucide-react';
import {useVenueData} from './ArenaDesk';
import {api} from '../api';
import {venues} from '../booking';
import {categories,fileTypes,galleryItems,maxBytes} from '../media';

function Loading({error,retry}){
  return <section className="panel">{error?<><p role="alert">{error}</p><button onClick={retry}>Retry</button></>:<p role="status">Loading…</p>}</section>
}

export function PaymentDesk(){
  const [draft,set,loadError,retry]=useVenueData('checkout-settings');
  const [busy,wait]=useState(false);
  const [message,show]=useState('');
  const [error,fail]=useState('');
  if(!draft)return <Loading error={loadError} retry={retry}/>;
  function field(name,label,props={}){
    return <label>{label}<input required {...props} value={draft[name]} onChange={e=>{
      set({...draft,[name]:e.target.value});show('');fail('');
    }}/></label>
  }
  async function save(e){
    e.preventDefault();
    const input=e.currentTarget.elements.password;
    if(!window.confirm('Update checkout for both venues? Verify the recipient '+draft.upiId+' and any external link before continuing.'))return;
    wait(true);show('');fail('');
    try{
      set(await api('checkout-settings','PUT',{...draft,password:input.value}));
      show('Saved for both venues. New payment windows will use these details.');
    }catch(e){fail(e.message)}
    finally{input.value='';wait(false)}
  }
  return <form className="panel content-form" onSubmit={save}>
    <h2>Payment details · Both venues</h2>
    <p>New QR codes use the full booking total. Existing payment windows keep their original details for up to 15 minutes. Verify credits manually before confirming a booking.</p>
    <fieldset disabled={busy}>
      <div className="desk-grid">
        {field('upiId','UPI ID',{placeholder:'name@bank',maxLength:193})}
        {field('payee','Payee name',{maxLength:80})}
      </div>
      {field('url','Additional payment URL (optional)',{type:'url',required:false,maxLength:1000,placeholder:'https://…'})}
      <p>Use a reusable HTTPS checkout link. Clear this field to offer only UPI. If supported by the provider, use <code>{'{amount}'}</code> for rupees and <code>{'{ref}'}</code> for the booking reference. A fixed link won’t set the amount automatically.</p>
      <label>Current owner password<input required type="password" autoComplete="current-password" name="password"/></label>
      <div className="tools"><button className="bright"><ShieldCheck size={16}/>{busy?'Saving…':'Save payment details'}</button></div>
      {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    </fieldset>
  </form>
}

async function upload(file,progress){
  const ticket=await api('media-ticket','POST',{type:file.type});
  if(ticket.token){
    const {put}=await import('@vercel/blob/client');
    await put(ticket.pathname,file,{access:'private',token:ticket.token,contentType:file.type,
      multipart:file.size>5*1024*1024,onUploadProgress:e=>progress(Math.round(e.percentage))});
  }else{
    const result=await fetch('/api/arena-files/'+ticket.file,{method:'PUT',headers:{'Content-Type':file.type},body:file});
    if(!result.ok)throw Error('Upload failed. Please check the file and retry.');
  }
  return ticket.file;
}

function poster(video){
  if(!video?.videoWidth||video.readyState<2)throw Error('Wait for the video preview to load or use a compatible MP4.');
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));
  canvas.width=Math.round(video.videoWidth*scale);
  canvas.height=Math.round(video.videoHeight*scale);
  canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Unable to create a preview.')),'image/jpeg',.85));
}

function Library({venue,busy,wait}){
  const path='media?venue='+venue;
  const [data,set,loadError,retry]=useVenueData(path);
  const [error,fail]=useState('');
  const [status,show]=useState('');
  const [selected,select]=useState(null);
  const [preview,display]=useState('');
  const form=useRef();
  const player=useRef();
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
  if(!data)return <Loading error={loadError} retry={retry}/>;
  const items=galleryItems(data,venue);
  function edit(item){
    form.current.reset();display('');select(item);fail('');show('');
    form.current.elements.title.value=item?.title||'';
    form.current.elements.category.value=categories.includes(item?.category)?item.category:'Arena';
    form.current.scrollIntoView({block:'start'});
  }
  async function change(action,details){
    if(busy)return;
    wait(true);fail('');show('');
    try{
      if(action==='add'||action==='replace'){
        const file=form.current.elements.asset.files[0];
        if(!preview||!file)throw Error('Select a valid photo or MP4.');
        const cover=file.type==='video/mp4'?await poster(player.current):null;
        show('Uploading…');
        details.file=await upload(file,n=>show('Uploading '+n+'%'));
        if(cover)details.poster=await upload(cover,()=>{});
      }
      show('Publishing…');
      const updated=await api(path,'PUT',{action,...details,version:data.version});
      set(updated);
      if(form.current&&(action==='add'||action==='replace'||action==='delete'&&selected?.id===details.id))edit(null);
      show('Saved for '+venues[venue].name+'.');
    }catch(e){fail(e.message);show('')}
    finally{wait(false)}
  }
  function pick(e){
    const file=e.target.files[0];
    display('');fail('');show('');
    if(!file)return;
    if(!Object.hasOwn(fileTypes,file.type)||file.size>maxBytes(file.type)){
      e.target.value='';return fail('Choose a JPEG, PNG or WebP up to 10 MB, or an MP4 up to 60 MB.');
    }
    if(!form.current.elements.title.value)form.current.elements.title.value=file.name.replace(/\.[^.]+$/,'').slice(0,80);
    display(URL.createObjectURL(file));
  }
  const video=form.current?.elements.asset.files[0]?.type==='video/mp4';
  return <>
    <form className="panel content-form" ref={form} onSubmit={e=>{
      e.preventDefault();
      const {title,category}=form.current.elements;
      if(selected&&!window.confirm('Replace '+selected.title+' with this upload?'))return;
      change(selected?'replace':'add',{id:selected?.id,title:title.value,category:category.value});
    }}>
      <fieldset disabled={busy}>
        <h2>{selected?'Replace '+selected.title:'Add a photo or video'}</h2>
        <p>Published to {venues[venue].name}. JPEG, PNG or WebP up to 10 MB. MP4 up to 60 MB. For video, pause on the frame you want as the cover.</p>
        <input name="asset" type="file" required aria-label="Choose media" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={pick}/>
        {preview&&(video?<video className="asset-preview" controls muted playsInline src={preview} ref={player}/>:<img className="asset-preview" src={preview} alt="Upload preview"/>)}
        <div className="desk-grid"><label>Title<input name="title" required maxLength={80}/></label>
        <label>Category<select name="category">{categories.map(c=><option key={c}>{c}</option>)}</select></label></div>
        <div className="tools"><button className="bright"><Upload size={16}/>{selected?'Publish replacement':'Upload & publish'}</button>
        {selected&&<button type="button" onClick={()=>edit(null)}>Cancel</button>}</div>
      </fieldset>
    </form>
    {error&&<div className="media-note" role="alert">{error} <button disabled={busy} onClick={retry}>Reload library</button></div>}
    {status&&<div className="media-note" role="status">{status}</div>}
    <section className="panel">
      <h2>Background videos</h2>
      <p>Choose any gallery video. Backgrounds play muted on a loop.</p>
      <div className="desk-grid">{['lobby','banner'].map(target=><label key={target}>{target==='lobby'?'Homepage':'Gallery banner'}
        <select disabled={busy} value={data[target]||''} onChange={e=>change('background',{target,id:e.target.value||null})}>
          <option value="">{venue==='rr'?'Original background':'No background video'}</option>
          {items.filter(i=>i.video).map(i=><option key={i.id} value={i.id}>{i.title}</option>)}
        </select></label>)}</div>
      <h2>Gallery · {items.length}</h2>
      <p>{venue==='rr'?'Original items can be restored. ':''}Deleting an upload removes its stored file. Removing a selected background resets the background.</p>
      {venue==='rr'&&data.removed.length>0&&<button disabled={busy} onClick={()=>change('restore',{})}><RefreshCw size={16}/>Restore original gallery items</button>}
      {!items.length&&<p>No media yet. Upload photos or videos for this arena above.</p>}
      <div className="desk-grid">{items.map(item=><article key={item.id} className="asset-tile">
        {item.video?<video controls playsInline preload="none" poster={item.imageUrl} src={item.video}/>:<img src={item.imageUrl} alt={item.title} loading="lazy"/>}
        <strong>{item.title}</strong><small>{item.category} · {item.uploaded?'Uploaded':'Original'}</small>
        <div className="tools"><button disabled={busy} onClick={()=>edit(item)}>Replace</button>
        <button disabled={busy} onClick={()=>{
          if(window.confirm((item.uploaded?'Permanently delete ':'Remove from this gallery: ')+item.title+'?'))change('delete',{id:item.id});
        }}><Trash2 size={15}/>{item.uploaded?'Delete':'Remove'}</button></div>
      </article>)}</div>
    </section>
  </>
}

export function MediaDesk(){
  const [venue,choose]=useState('rr');
  const [busy,wait]=useState(false);
  return <>
    <div className="tools">{Object.entries(venues).map(([id,v])=><button disabled={busy} key={id} aria-pressed={venue===id} onClick={()=>choose(id)}><MapPin size={16}/>{v.name}</button>)}</div>
    <Library key={venue} venue={venue} busy={busy} wait={wait}/>
  </>
}
