import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X, Instagram } from 'lucide-react';

export default function PhotoViewer({items, initial, onClose}){
  const dialog=useRef(null);
  const start=useRef(null);
  const [index,setIndex]=useState(initial);
  const item=items[index];
  const move=delta=>setIndex(i=>(i+delta+items.length)%items.length);
  useEffect(()=>{
    const element=dialog.current;
    const before=document.body.style.overflow;
    element.showModal();
    document.body.style.overflow='hidden';
    return ()=>{element.close();document.body.style.overflow=before};
  },[]);
  useEffect(()=>{
    dialog.current.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[index]);
  return <dialog className="viewer" ref={dialog} aria-label="Arena gallery" onCancel={onClose}
    onClick={e=>{if(e.target===dialog.current)onClose()}}
    onKeyDown={e=>{
      if(e.target.tagName==='VIDEO')return;
      if(e.key==='ArrowLeft')move(-1);
      if(e.key==='ArrowRight')move(1);
    }}>
    <div className="viewer-bar">
      <span>Battle Grid <b>/</b> {item.video?'Arena videos':(item.source||item.uploaded)?'Arena photos':'AI illustrations'}</span>
      <button aria-label="Close lightbox" onClick={onClose}><X/></button>
    </div>
    <div className="viewer-photo"
      onTouchStart={e=>{start.current=e.touches[0].clientX}}
      onTouchEnd={e=>{
        const dx=e.changedTouches[0].clientX-start.current;
        if(Math.abs(dx)>55)move(dx<0?1:-1);
      }}>
      {item.video ? <video key={item.id} aria-label={item.title} src={item.video} poster={item.imageUrl} controls playsInline autoPlay/> :
        <img key={item.id} src={item.imageUrl} alt={item.caption}/>}
    </div>
    <div className="viewer-caption">
      <div aria-live="polite">
        <small>{String(index+1).padStart(2,'0')} / {String(items.length).padStart(2,'0')} &nbsp; · &nbsp; {item.stat}</small>
        <h3>{item.title}</h3>
      </div>
      {item.source && <a href={item.source} aria-label="View original on Instagram" title="View original on Instagram" target="_blank" rel="noreferrer"><Instagram/></a>}
      <button aria-label="Previous item" onClick={()=>move(-1)}><ArrowLeft/></button>
      <button aria-label="Next item" onClick={()=>move(1)}><ArrowRight/></button>
    </div>
    <div className="viewer-strip">{items.map((photo,i)=>
      <button key={photo.id} aria-pressed={i===index} aria-label={photo.title} onClick={()=>setIndex(i)}>
        <img src={photo.imageUrl} alt=""/>
      </button>)}</div>
  </dialog>;
}
