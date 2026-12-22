import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

export default function GalleryBanner({viewerOpen,background,venueName}){
  const video=useRef(null);
  const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const el=video.current;
    if(!el)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting && !paused && !viewerOpen){
        el.play().catch(error=>{if(error.name!=='AbortError')setPaused(true)});
      }else el.pause();
    });
    observer.observe(el);
    return ()=>observer.disconnect();
  },[paused,viewerOpen]);
  return <div className={'arena-reel'+(!background?.video?' empty-reel':'')}>
    {background?.video&&<video ref={video} muted playsInline loop preload="none" poster={background.imageUrl} src={background.video} aria-hidden="true"/>}
    <div className="relative w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
      <p className="eyebrow"><i/>Battle Grid · {venueName}</p>
      <h2>Arena<br/>Gallery</h2>
    </div>
    {background?.video&&<button type="button" onClick={()=>setPaused(!paused)} aria-label={paused?'Play background video':'Pause background video'}>
      {paused?<Play size={18}/>:<Pause size={18}/>}
    </button>}
  </div>;
}
