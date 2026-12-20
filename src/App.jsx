import { api } from './api';
import { PACKAGES } from './data/venueData';
import { useState, useEffect } from 'react';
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
  const [rates,setRates] = useState(null);
  const [paymentMode,setPaymentMode]=useState(null);
  const [failed,setFailed]=useState(false);
  const [squad,setSquad]=useState(8);
  const [selected,setSelected]=useState('rookie');
  const refresh = async () => {
    setFailed(false);
    try{
      const data=await api('prices');
      setRates(data.rates);
      setPaymentMode(data.paymentMode);
    }catch{setFailed(true)}
  };
  const packages = rates && PACKAGES.map(pkg=>({...pkg,pricePerPlayer:rates[pkg.id]}));
  const [bookingOpen, setBookingOpen] = useState(false);
  useEffect(()=>{
    if(bookingOpen && rates) return;
    refresh();
    window.addEventListener('focus',refresh);
    const timer=setInterval(()=>{if(!document.hidden)refresh()},30000);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)};
  },[bookingOpen]);
  const [bookingPreset, setBookingPreset] = useState(null);
  useEffect(() => {
    if (location.hash === "#gallery") document.getElementById("gallery")?.scrollIntoView({behavior:"instant"});
  }, [Boolean(rates)]);

  const openBooking = (preset = null) => {
    setBookingPreset(preset ?? {packageId:selected,squadSize:squad});
    setBookingOpen(true);
  };

  return (
    <div id="home" className="arena-site min-h-screen bg-[#090B0D] text-slate-100 overflow-x-clip">
      <Navbar onOpenBooking={openBooking} />
      <main>
        <Hero selected={selected} setSelected={setSelected} squad={squad} setSquad={setSquad} failed={failed} refresh={refresh} bookingOpen={bookingOpen} onOpenBooking={openBooking} packages={packages} />
        <Activities onOpenBooking={openBooking} />
        {rates ? <Packages packages={packages} ammoPrice={rates.ammo} onOpenBooking={openBooking} /> :
          <section id="packages" className="p-10 text-center">{failed ? <>Prices unavailable. <button onClick={refresh} className="underline">Retry</button></> : 'Loading packages…'}</section>}
        <Gallery />
        <GearAndSafety />
        <FAQ />
        <LocationSection onOpenBooking={openBooking} />
      </main>
      <Footer onOpenBooking={openBooking} />
      {rates ? <BookingModal paymentMode={paymentMode} packages={packages} ammoPrice={rates.ammo} refresh={refresh}
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialData={bookingPreset}
      /> : bookingOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/90">
        <div>Booking service unavailable. <button className="underline" onClick={refresh}>Retry</button> · <button onClick={()=>setBookingOpen(false)}>Close</button></div>
      </div>}
    </div>
  );
}
