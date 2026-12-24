import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Crosshair, Images, Play, MapPin, ChevronsRight, Check, Minus, Plus, Users } from 'lucide-react';

import Portrait from './Portrait';
import PhotoViewer from './PhotoViewer';



const cards = [
  ['Explore the arena', 'gallery', 'bg-squads.jpg'],
  ['Choose your game', 'activities', 'bg-cover.jpg'],
  ['Find your package', 'packages', 'grid-3.webp'],
];

function ArenaHours(){
  const [hour,setHour]=useState(()=>new Date(Date.now()+330*60000).getUTCHours());
  useEffect(()=>{
    const timer=setInterval(()=>setHour(new Date(Date.now()+330*60000).getUTCHours()),30000);
    return ()=>clearInterval(timer);
  },[]);
  const open=hour>=8 && hour<22;
  return <span className="arena-hours" data-open={open}><i/>{open?'Open until 10 PM':'Opens at 8 AM'}</span>;
}

export default function Hero({ media,background,place,changeVenue,updates, bookingOpen, packages, onOpenBooking, selected,setSelected,squad,setSquad,failed,refresh }) {

  const photos=media.filter(item=>!item.video&&(item.uploaded||item.source));
  const choice=packages?.find(pkg=>pkg.id===selected);
  const amount=choice?.pricePerPlayer.standard*squad;
  const [showPhotos,setShowPhotos]=useState(false);
  const options = useRef(null);
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;
    const observer = new IntersectionObserver(([entry]) => {
      entry.target.classList.toggle("visible", entry.isIntersecting);
    });
    observer.observe(options.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <section className="lobby">
        <Portrait key={background?.video||'static'} background={background} obscured={showPhotos || bookingOpen}/>
        <div className="lobby-title">
          <div className="arena-meta"><button onClick={changeVenue} title="Change venue"><MapPin size={16}/> {place.name} ⌄</button>
          {place.hours==='8:00 AM – 10:00 PM'?<ArenaHours/>:<span className="arena-hours">{place.hours}</span>}</div>
          <h1>
            <span className="brand-symbol" aria-hidden="true"/>
            <span className="brand-name"><span className="sr-only">Battle Grid Paintball</span></span>
          </h1>
          {updates && <button onClick={updates} className="mx-auto block mt-5 cursor-pointer text-sm font-bold text-red-400">Offers & events ↗</button>}
          <div className="lobby-links">
            <a href="#gallery"><Play size={16} fill="currentColor"/>{media.some(item=>item.video)?' Arena videos':' Arena gallery'}</a>
            {photos.length>0 && <button onClick={()=>setShowPhotos(photos)}><Images size={18}/> Photos</button>}
          </div>
        </div>
        <div className="loadout">
          {place.open===false?<button className="retry-loadout" onClick={changeVenue}>Bookings paused · Change venue</button>:<>
          <div className="loadout-head">
            <strong><i/> {place.id==='ec'?'Profield · Outdoor':'Select loadout'}</strong>
            <a href="#packages">Compare packages <ArrowRight size={15}/></a>
          </div>
          <div className={place.id==='ec'?'loadout-row profield':'loadout-row'}>
            {!packages && !failed && [1,2,3].map(i=><div className="loadout-skeleton" aria-hidden="true" key={i}/>)}
            {!packages && failed && <button className="retry-loadout" onClick={refresh}>Reload packages</button>}
            {packages?.map((pkg,index)=><button className="loadout-choice" key={pkg.id} aria-pressed={selected===pkg.id} onClick={()=>setSelected(pkg.id)}>
              <span className="rank" aria-hidden="true">{Array.from({length:index+1},(_,i)=><i key={i}/>)}</span>
              <span><strong>{pkg.name}</strong><small>{pkg.pellets} paintballs</small>{pkg.rounds&&<small>{pkg.rounds} rounds</small>}</span>
              <b>{pkg.originalPrice?.standard>pkg.pricePerPlayer.standard&&<del className="sale-original">₹{pkg.originalPrice.standard.toLocaleString('en-IN')}</del>}₹{pkg.pricePerPlayer.standard.toLocaleString('en-IN')}</b>
              {selected===pkg.id && <Check size={13} strokeWidth={4}/>}
            </button>)}
            <button className="start-match" onClick={()=>onOpenBooking()} disabled={!choice}>
              <span>Book a slot{choice && <small aria-live="polite" key={amount}>₹{amount.toLocaleString('en-IN')} for {squad} players</small>}</span>
              <ChevronsRight/>
            </button>
          </div>
          <div className="loadout-foot">
            <span>Per player · Full gear included</span>
            <div className="squad-control">
              <Users size={15}/> Squad
              <button aria-label="Remove one player" disabled={squad<=4} onClick={()=>setSquad(squad-1)}><Minus size={15}/></button>
              <output aria-label="Players">{squad}</output>
              <button aria-label="Add one player" disabled={squad>=place.capacity} onClick={()=>setSquad(squad+1)}><Plus size={15}/></button>
            </div>
          </div>
          </>}
        </div>
        {showPhotos && <PhotoViewer items={showPhotos} initial={0} onClose={()=>setShowPhotos(false)}/>}
      </section>
      <section className="story" id="about">
        <div className="intro">
          <div><span className="tag"><Crosshair/> About us</span><h2>Your first round<br/>at Battle Grid</h2></div>
          <p>Arrive 15 minutes early to gear up. Your referee will walk you through the rules, split you into teams and start the first round.</p>
        </div>
        <div className="montage">
          <div><img src="/images/bg-friends.jpg" loading="lazy" alt="Friends in paintball gear"/>Bring friends or colleagues. We provide the masks, markers and protective gear.</div>
          <div className="numbers"><strong>4–{place.capacity}</strong>Players per group<strong>{place.hours}</strong>Open every day</div>
          <img src="/images/bg-lineup.jpg" alt="Five players with gear inside Battle Grid" loading="lazy"/>
        </div>
        <div className="choices">
          <span className="tag"><Crosshair/> Plan your visit</span>
          <h2>Get ready to play</h2>
          <div className="options" ref={options}>
            {cards.map(([label,link,pic],i) => (
              <a href={'#'+link} key={link} style={{'--order':i}}>
                0{i+1}<strong>{label}</strong><ArrowRight/>
                <img alt="" loading="lazy" src={`/images/${pic}`}/>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
