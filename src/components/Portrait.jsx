import { useEffect, useRef, useState } from 'react';
import { Crosshair, Play, Pause } from 'lucide-react';

// Keep each splash repeatable across React renders.
function paintShape(seed) {
  const random = () => {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 4294967296;
  };
  const ring = Array.from({ length: 72 }, (_,i)=>{
    const angle = i*Math.PI/36;
    const r = 16+random()*6+(i%5===0 ? random()*32 : 0);
    return [Math.cos(angle)*r, Math.sin(angle)*r];
  });
  const path = ring.map(([x,y],i)=>{
    const [a,b]=ring[(i+1)%ring.length];
    return 'Q'+x+' '+y+' '+(a+x)/2+' '+(b+y)/2;
  }).join(' ');
  const drops = Array.from({length:42},()=>{
    const angle=random()*Math.PI*2;
    const distance=26+random()*36;
    return {cx:Math.cos(angle)*distance,cy:Math.sin(angle)*distance,r:.4+random()**3*3};
  });
  return {path:'M'+ring[0].join(' ')+path+'Z',drops};
}

export default function Portrait({obscured,background}){
  const video=useRef(null);
  const [paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const el=video.current;
    if(!el)return;
    let visible=false;
    function sync(){
      if(!visible || document.hidden || paused || obscured)el.pause();
      else el.play().catch(err=>{if(err.name!=='AbortError')setPaused(true)});
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    document.addEventListener('visibilitychange',sync);
    return ()=>{
      observer.disconnect();
      document.removeEventListener('visibilitychange',sync);
      el.pause();
    };
  },[paused,obscured]);
  const [hits,setHits]=useState([]);
  const count=useRef(0);
  useEffect(()=>{
    if(!hits.length)return;
    const timer=setTimeout(()=>setHits([]),3100);
    return ()=>clearTimeout(timer);
  },[hits]);
  function fire(event){
    const rect=event.currentTarget.getBoundingClientRect();
    const x=event.detail ? (event.clientX-rect.left)*100/rect.width : 50;
    const y=event.detail ? (event.clientY-rect.top)*100/rect.height : 54;
    const id=++count.current;
    setHits(prev=>[...prev.slice(-4),{x,y,id,...paintShape(id*9563)}]);
  }
  return (
    <>
    <button className="portrait" aria-label="Fire a virtual paintball at the arena" onClick={fire}>
      {background?.video&&<video ref={video} muted playsInline loop preload="none" poster={background.imageUrl}
        src={background.video} aria-hidden="true"/>}
      <span className="sparks" aria-hidden="true">
        {Array.from({length:32},(_,i)=><i key={i} style={{
          left:((i*73)%97)+'%',bottom:((i*47)%64)+'%',
          animationDelay:-(i%11)*.65+'s',animationDuration:4+i%5+'s',
          '--drift':(i%2?-1:1)*(15+i)+'px'
        }}/>)}
      </span>
      {hits.map(({id,x,y,path,drops})=>
        <svg aria-hidden="true" key={id} className="impact" viewBox="-65 -65 130 130"
          style={{left:x+'%',top:y+'%',rotate:id*41+'deg'}}>
          <path d={path}/>{drops.map((drop,i)=><circle key={i} {...drop}/>)}
        </svg>)}
      <span className="aim-label" aria-hidden="true"><Crosshair size={15}/> {hits.length ? 'Fire again' : 'Tap to fire'}</span>
    </button>
    {background?.video&&<button type="button" className="lobby-motion" aria-label={paused?'Play lobby video':'Pause lobby video'}
      onClick={()=>setPaused(!paused)}>
      {paused?<Play size={17}/>:<Pause size={17}/>}
    </button>}
    </>
  );
}
