import Founders from './components/Founders';
import {galleryItems,defaultBackgrounds} from './media';
import VenueGate from './components/VenueGate';
import {venues,profieldPackages,effectiveRates} from './booking';
import { api } from './api';
import { PACKAGES,VENUE } from './data/venueData';
import { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Activities from './components/Activities';
import Packages from './components/Packages';
import Gallery from './components/Gallery';
import GearAndSafety from './components/GearAndSafety';
import FAQ from './components/FAQ';
import LocationSection from './components/LocationSection';
import BookingModal from './components/BookingModal';
import Footer from './components/Footer';

export default function App() {
  const [venue,choose]=useState('rr');
  const [sites,setSites]=useState({});
  const [gate,show]=useState('choose');
  const data=sites[venue];
  const {rates,settings,paymentMode}=data||{};
  const library=data?.media;
  const media=galleryItems(library,venue);
  const background=key=>media.find(item=>item.id===library?.[key]&&item.video)||(venue==='rr'?defaultBackgrounds[key]:null);
  const place={open:settings?.open,...VENUE,...venues[venue],id:venue,area:venues[venue].name+', Bengaluru',
    address:settings?.address||VENUE.address,googleMapsUrl:settings?.map||VENUE.googleMapsUrl,hours:settings?.hours||VENUE.hours};
  const [failed,setFailed]=useState(false);
  const [squad,setSquad]=useState(8);
  const [selected,setSelected]=useState('rookie');
  const refreshSequence=useRef(0);
  const refresh = async () => {
    const sequence=++refreshSequence.current;
    setFailed(false);
    try{
      const rows=await Promise.all(Object.keys(venues).map(id=>api('prices?venue='+id)));
      if(sequence===refreshSequence.current)setSites(Object.fromEntries(rows.map(row=>[row.venue,row])));
    }catch{if(sequence===refreshSequence.current)setFailed(true)}
  };
  const packages = rates && (venue==='ec' ? Object.keys(profieldPackages).map(id=>{
    const details=settings.packages[id];
    return {id,...details,badge:'Profield',originalPrice:rates[id],pricePerPlayer:effectiveRates(rates[id]),
      features:[details.pellets+' paintballs per player','Protective gear included','Safety briefing & referee']};
  }) : PACKAGES.map(pkg=>{
    const details=settings.packages[pkg.id];
    return {...pkg,...details,features:[details.pellets+' paintballs per player',...pkg.features.slice(1)],originalPrice:rates[pkg.id],pricePerPlayer:effectiveRates(rates[pkg.id])};
  }));
  function select(id){
    if(id!==venue)setSelected(id==='ec'?'basic':'rookie');
    setSquad(size=>Math.min(size,venues[id].capacity));
    choose(id);
    show(sites[id]?.settings.posts.length?'posts':null);
  }
  const [bookingOpen, setBookingOpen] = useState(false);
  useEffect(()=>{
    if(bookingOpen && rates) return;
    refresh();
    window.addEventListener('focus',refresh);
    const timer=setInterval(()=>{if(!document.hidden)refresh()},30000);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)};
  },[bookingOpen]);
  useEffect(()=>{
    if(gate==='posts'&&settings&&!settings.posts.length)show(null);
  },[gate,settings]);
  const [bookingPreset, setBookingPreset] = useState(null);
  useEffect(() => {
    if (location.hash === "#gallery") document.getElementById("gallery")?.scrollIntoView({behavior:"instant"});
  }, [Boolean(rates)]);

  const openBooking = (preset = null) => {
    if(settings&&!settings.open&&!preset?.pay)return show('choose');
    setBookingPreset(preset ?? {packageId:selected,squadSize:squad});
    setBookingOpen(true);
  };

  return (
    <div id="home" className="arena-site min-h-screen bg-[#090B0D] text-slate-100 overflow-x-clip">
      {gate && <VenueGate key={gate} choosing={gate==='choose'} current={venue} sites={sites} select={select}
        error={failed} retry={refresh} dismiss={()=>gate==='choose'?select(venue):show(null)}
        claim={coupon=>{show(null);openBooking({coupon,packageId:selected,squadSize:squad})}}/>}
      <Navbar changeVenue={()=>show('choose')} onOpenBooking={openBooking} />
      <main>
        <Hero key={"hero-"+venue} media={media} background={background('lobby')} place={place} changeVenue={()=>show('choose')} updates={settings?.posts.length?()=>show('posts'):null} selected={selected} setSelected={setSelected} squad={squad} setSquad={setSquad} failed={failed} refresh={refresh} bookingOpen={bookingOpen||!!gate} onOpenBooking={openBooking} packages={packages} />
        <Activities capacity={place.capacity} onOpenBooking={openBooking} />
        {rates ? <Packages capacity={place.capacity} key={"packages-"+venue} packages={packages} ammoPrice={rates.ammo} onOpenBooking={openBooking} /> :
          <section id="packages" className="p-10 text-center">{settings&&!settings.open ? 'Bookings are paused for this arena.' : failed ? <>Prices unavailable. <button onClick={refresh} className="underline">Retry</button></> : 'Loading packages…'}</section>}
        <Gallery key={"gallery-"+venue} media={media} venueName={place.name} venue={venue} background={background('banner')}/>
        <GearAndSafety outdoor={venue==='ec'} />
        <FAQ outdoor={venue==='ec'} />
        <LocationSection place={place} onOpenBooking={openBooking} />
        <Founders />
      </main>
      <Footer place={place} onOpenBooking={openBooking} />
      {rates||bookingPreset?.pay ? <BookingModal key={venue} venue={venue} posts={settings?.posts||[]} paymentMode={paymentMode} packages={packages||PACKAGES} ammoPrice={rates?.ammo||0} refresh={refresh}
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialData={bookingPreset}
      /> : bookingOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/90">
        <div>Booking service unavailable. <button className="underline" onClick={refresh}>Retry</button> · <button onClick={()=>setBookingOpen(false)}>Close</button></div>
      </div>}
    </div>
  );
}
