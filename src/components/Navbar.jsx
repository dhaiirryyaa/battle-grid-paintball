import { useState } from 'react';
import { Menu, X, MapPin, CalendarDays } from 'lucide-react';
import { VENUE } from '../data/venueData';

const links = { Lobby:'home', Modes:'activities', Packages:'packages', Gallery:'gallery', Gear:'gear', About:'about', Contact:'location' };

export default function Navbar({ onOpenBooking }) {
  const [open, setOpen] = useState(false);
  return (
    <header id="home" className="battle-nav" onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
      <a className="wordmark" href="#home" onClick={() => setOpen(false)}>
        <span className="brand-symbol" aria-hidden="true"/>
        <span className="brand-name" role="img" aria-label="Battle Grid Paintball"/>
      </a>
      <nav className={open ? 'expanded' : ''}>
        {Object.entries(links).map(([label,id]) => (
          <a key={id} href={'#'+id} onClick={() => setOpen(false)}>{label}</a>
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
