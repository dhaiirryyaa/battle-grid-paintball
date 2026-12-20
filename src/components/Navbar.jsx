import { useState, useEffect, useRef } from 'react';
import { Menu, X, MapPin, CalendarDays } from 'lucide-react';
import { VENUE } from '../data/venueData';

const links = { Lobby:'home', About:'about', Modes:'activities', Packages:'packages', Gallery:'gallery', Gear:'gear', Contact:'location' };

export default function Navbar({ onOpenBooking }) {
  const [open, setOpen] = useState(false);
  const [active,setActive]=useState('home');
  const bar=useRef(null);
  useEffect(()=>{
    const header=bar.current;
    let frame;
    function update(){
      frame=null;
      const offset=header.offsetHeight+window.innerHeight*.2;
      const sections=Object.values(links).filter(id=>document.getElementById(id)?.getBoundingClientRect().top<=offset);
      setActive(sections.at(-1)||'home');
      const distance=Math.max(document.documentElement.scrollHeight-window.innerHeight,1);
      header.style.setProperty('--progress',Math.min(1,Math.max(0,window.scrollY/distance)));
      header.classList.toggle('scrolled',window.scrollY>12);
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(update)}
    function outside(event){if(!header.contains(event.target))setOpen(false)}
    update();
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    document.addEventListener('pointerdown',outside);
    return ()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      document.removeEventListener('pointerdown',outside);
    };
  },[]);
  return (
    <header ref={bar} className="battle-nav" onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
      <a className="wordmark" href="#home" onClick={() => setOpen(false)}>
        <span className="brand-symbol" aria-hidden="true"/>
        <span className="brand-name" role="img" aria-label="Battle Grid Paintball"/>
      </a>
      <nav className={open ? 'expanded' : ''}>
        {Object.entries(links).map(([label,id]) => (
          <a key={id} aria-current={active===id?'location':undefined} href={'#'+id} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a href="#payment" onClick={event=>{event.preventDefault();setOpen(false);onOpenBooking({pay:true})}}>Pay for booking</a>
      </nav>
      <div className="nav-tools">
        <a href={VENUE.googleMapsUrl} target="_blank" rel="noreferrer" title="Directions to RR Nagar" aria-label="Get directions"><MapPin/></a>
        <button aria-label="Book a slot" title="Book a slot" onClick={() => { setOpen(false); onOpenBooking(); }}><CalendarDays/></button>
        <button className="toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </header>
  );
}
