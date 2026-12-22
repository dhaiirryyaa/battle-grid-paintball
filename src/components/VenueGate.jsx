import {useEffect,useRef} from 'react';
import {ArrowUpRight,MapPin,Trophy,TicketPercent,CalendarDays,X} from 'lucide-react';
import {venues} from '../booking';

export default function VenueGate({choosing,current,sites,select,dismiss,claim,retry,error}){
  const ref=useRef();
  useEffect(()=>{
    const el=ref.current;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    el.showModal();
    return ()=>{el.close();document.body.style.overflow=overflow};
  },[]);
  return <dialog className="venue-gate" aria-labelledby="gate-heading" ref={ref} onCancel={e=>{e.preventDefault();dismiss()}}>
    <button className="gate-close" aria-label={choosing?'Continue with '+venues[current].name:'Close announcements'} onClick={dismiss}><X size={20}/></button>
    <p className="gate-label"><MapPin size={14}/> Battle Grid &nbsp; / &nbsp; {choosing?'Bengaluru':venues[current].name}</p>
    <h2 id="gate-heading">{choosing?<>Choose your <em>arena</em></>:<>Field <em>updates</em></>}</h2>
    {choosing?<div className="gate-choices">{Object.entries(venues).map(([id,v])=>{
      const data=sites[id];
      const open=data?.settings.open;
      const map=open?data.settings.map:v.googleMapsUrl;
      return <div key={id} className="venue-choice">
        <button disabled={!open} onClick={()=>select(id)}>
        <span>{!data?'Loading…':open?'Select arena':id==='ec'?'Coming soon':'Bookings paused'}</span>
        <strong>{v.name}</strong>
        <small>{v.description}</small>
        {open&&<ArrowUpRight size={22}/>}
        </button>
        {map&&<a href={map} target="_blank" rel="noopener noreferrer" aria-label={'Directions to '+v.name}>
          <MapPin size={15}/> Get directions <ArrowUpRight size={14}/>
        </a>}
      </div>
    })}</div>:sites[current]?.settings.posts.map((post,i)=>{
      const Icon=post.kind==='Tournament'?Trophy:post.kind==='Offer'?TicketPercent:CalendarDays;
      return <article key={i}>
        <span className="gate-label"><Icon size={17}/>{post.kind}</span>
        <h3>{post.title}</h3>
        <p>{post.text}</p>
        {post.kind==='Offer'&&<button onClick={()=>claim(post.code)}>Use {post.code} · {post.percent}% off →</button>}
        <small>Through {new Date(post.end+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small>
      </article>
    })}
    {error&&<button onClick={retry}>Unable to load venue details. Retry</button>}
    <button className="gate-skip" onClick={dismiss}>{choosing?'Browse '+venues[current].name:'Continue to lobby'} →</button>
  </dialog>
}
