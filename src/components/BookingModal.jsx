import GuestPayment, { RefundNotice } from './GuestPayment';
import { useState, useEffect, useRef } from 'react';
import { X, CheckCircle2, Copy, Check, Calendar, Users } from 'lucide-react';
import { TIME_SLOTS } from '../data/venueData';

import { api } from '../api';
import { localDate, slotTime, minimum, checkRequest, venues, couponDiscount } from '../booking';

export default function BookingModal({ venue, posts, paymentMode, packages, ammoPrice, refresh, isOpen, onClose, initialData }) {
  const [coupon,setCoupon]=useState('');
  const [consent,agree]=useState(false);
  const [calendar,setCalendar]=useState(null);
  const [revision,reload]=useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(localDate(new Date(Date.now()+86400000)));
  const [slot, setSlot] = useState('05:00 PM');
  const [packageId, setPackageId] = useState(packages[1].id);
  const [occasion, setOccasion] = useState('standard');
  const [squadSize, setSquadSize] = useState(8);
  const [extraAmmoPacks, setExtraAmmoPacks] = useState(0);
  const [notes, setNotes] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const previous = useRef({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setError('');
    if (isOpen) {
      setCoupon(initialData?.coupon||'');
      agree(false);
      setPackageId(initialData?.packageId || packages[1].id);
      setOccasion(initialData?.occasion || 'standard');
      setSquadSize(Math.min(initialData?.squadSize || 8,venues[venue].capacity));
      setExtraAmmoPacks(initialData?.extraAmmoPacks || 0);
      setConfirmation(null);
      setCopied(false);
    }
  }, [isOpen, initialData]);

  const dialog=useRef(null);
  const panel=useRef(null);
  useEffect(()=>{
    if(!isOpen)return;
    const el=dialog.current;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    el.showModal();
    return ()=>{el.close();document.body.style.overflow=overflow};
  },[isOpen]);
  useEffect(()=>{if(confirmation && panel.current)panel.current.scrollTop=0},[confirmation]);
  useEffect(()=>{
    if(!isOpen||confirmation||initialData?.pay||!date)return;
    let active=true;
    setCalendar(null);
    async function load(){
      try{
        const data=await api('availability?venue='+venue+'&date='+date);
        if(active)setCalendar({...data,date});
      }catch{if(active)setCalendar({failed:true,date})}
    }
    load();
    const timer=setInterval(load,30000);
    return ()=>{active=false;clearInterval(timer)};
  },[isOpen,venue,date,confirmation,initialData,revision]);
  if (!isOpen) return null;
  const taken=calendar?.date===date?calendar.unavailable:null;
  const available=time=>taken && !taken.includes(time)&&slotTime(date,time)>Date.now();

  const pkg = packages.find((p) => p.id === packageId) || packages[1];
  const pricePerPlayer =
    pkg.pricePerPlayer[occasion] + extraAmmoPacks * ammoPrice;
  const subtotal=pricePerPlayer*squadSize;
  const code=coupon.trim().toUpperCase();
  const offer=posts.find(p=>p.kind==='Offer'&&p.code===code);
  const discount=subtotal?couponDiscount(subtotal,offer?.percent||0):0;
  const totalEstimate=subtotal-discount;

  const buildSummaryText = (refCode,total) =>
    `Battle Grid Paintball · ${venues[venue].name} — Booking Request (${refCode})\n` +
    `Name: ${name}\n` +
    `Phone: ${phone}\n` +
    `Date: ${date}\n` +
    `Time Slot: ${slot}\n` +
    `Occasion: ${occasion.toUpperCase()}\n` +
    `Package: ${pkg.name} (${pkg.pellets + extraAmmoPacks * 50} paintballs/player${pkg.rounds ? " · "+pkg.rounds+" rounds" : ""})\n` +
    `Squad Size: ${squadSize} players\n` +
    (offer?`Coupon: ${code} (−₹${discount})\n`:'') +
    `Est. Total: ₹${total.toLocaleString('en-IN')}` +
    (notes ? `\nNotes: ${notes}` : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if(!available(slot))return setError('Select an available time.');
    if(code&&!offer)return setError('Enter a valid coupon or clear the code.');
    const data={venue,coupon:code,consent,name,phone,date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes,total:totalEstimate};
    const issue=checkRequest(data);
    if(issue)return setError(issue);
    const fingerprint=JSON.stringify(data);
    if(previous.current.fingerprint!==fingerprint) previous.current={fingerprint,id:crypto.randomUUID()};
    setBusy(true);
    setError('');
    try {
      const {ref,total}=await api('bookings','POST',{...data,requestId:previous.current.id});
      setConfirmation({refCode:ref,phone,total,summary:buildSummaryText(ref,total)});
      setName('');setPhone('');setNotes('');
      previous.current={};
    } catch(err) {
      setError(err.message);
      if(err.status===409){reload(n=>n+1);await refresh()}
    } finally {setBusy(false)}
  };

  const handleCopy = () => {
    if (!confirmation) return;
    navigator.clipboard.writeText(confirmation.summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <dialog ref={dialog} aria-labelledby="booking-title" className="booking-window"
      onCancel={event=>{event.preventDefault();if(!busy)onClose()}}
      onClick={busy ? undefined : onClose}
    >
      <div ref={panel}
        className="booking-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-black/30">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#ff555d] uppercase">
              {initialData?.pay ? (paymentMode==='upi'?'// Direct UPI':'// Pay online') : confirmation ? '// Slot Request Logged' : venues[venue].name+' · Bengaluru'}
            </p>
            <h3 id="booking-title" className="font-display text-2xl font-bold uppercase text-white">
              {initialData?.pay ? 'Pay for booking' : confirmation ? 'Request received' : 'Request a slot'}
            </h3>
          </div>
          <button
            autoFocus disabled={busy} onClick={onClose}
            className="cursor-pointer w-9 h-9 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {initialData?.pay ? <div className="p-6"><GuestPayment paymentMode={paymentMode} busy={busy} setBusy={setBusy}/></div> : confirmation ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4 bg-[#cd1320]/10 border border-[#ef2530]/30 p-4 rounded">
              <CheckCircle2 className="w-7 h-7 text-[#ff555d] shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-xs text-[#ff555d] font-bold">
                  REF: {confirmation.refCode}
                </p>
                <p className="text-sm text-white mt-1">
                  Save this reference for your records.
                </p>
              </div>
            </div>

            <GuestPayment paymentMode={paymentMode} booking={confirmation} busy={busy} setBusy={setBusy}/>
            <pre className="bg-black/50 border border-white/10 p-4 rounded text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
              {confirmation.summary}
            </pre>

            <div className="flex flex-col sm:flex-row gap-3">

              <button
                onClick={handleCopy}
                className="cursor-pointer flex-1 bg-white/10 hover:bg-white/20 text-white font-display font-bold uppercase tracking-wider text-sm py-3.5 clip-tactical-sm flex items-center justify-center gap-2 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-[#ff555d]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Summary Copied!' : 'Copy Summary'}
              </button>
            </div>

          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8"><fieldset className="space-y-5" disabled={busy}>
            {/* Contact */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5">
                  Full Name *
                </label>
                <input
                  required
                  type="text"
                  maxLength={100} value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Squad Captain Name"
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5">
                  Phone Number *
                </label>
                <input
                  required
                  type="tel"
                  maxLength={24} value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>

            {/* Date & Squad Size */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#ff555d]" />
                  Preferred Date *
                </label>
                <input
                  required
                  type="date"
                  min={localDate()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#ff555d]" />
                  Squad Size (max {venues[venue].capacity} players)
                </label>
                <input
                  type="number" aria-label="Squad size"
                  required min={minimum[occasion]}
                  max={venues[venue].capacity}
                  value={squadSize}
                  onChange={(e) => setSquadSize(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>

            {calendar?.failed && <button type="button" onClick={()=>reload(n=>n+1)}>Couldn’t load slots. Retry ↻</button>}
            {taken&&!available(slot)&&<p className="text-red-300 text-sm">{TIME_SLOTS.some(s=>available(s.time))?'Choose an available time.':'No slots available. Pick another date.'}</p>}
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-2">
                Select Time Slot
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TIME_SLOTS.map((s) => (
                  <button
                    type="button"
                    key={s.time} disabled={!available(s.time)}
                    onClick={() => setSlot(s.time)}
                    className={`cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed p-2 rounded border text-center transition-all ${
                      available(s.time) && slot === s.time
                        ? 'bg-[#cd1320] text-white border-[#ef2530] font-bold'
                        : 'bg-black/30 text-slate-200 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <span className="block font-mono text-xs">{s.time}</span>
                    <span
                      className={`block text-[10px] ${
                        available(s.time) && slot === s.time ? 'text-white/90' : 'text-slate-400'
                      }`}
                    >
                      {slotTime(date,s.time)<=Date.now()?'Passed':!taken?'…':taken.includes(s.time)?'Unavailable':s.period}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Package & Occasion */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5">
                  Package
                </label>
                <select
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#151515]">
                      {p.name} ({p.pellets} paintballs{p.rounds && ` · ${p.rounds} rounds`}) — ₹{p.pricePerPlayer[occasion]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5">
                  Occasion
                </label>
                <select
                  value={occasion}
                  onChange={(e) => {setOccasion(e.target.value); setSquadSize(Math.max(squadSize,minimum[e.target.value]))}}
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  <option value="standard" className="bg-[#151515]">
                    Standard Squad
                  </option>
                  <option value="birthday" className="bg-[#151515]">
                    Birthday / Private Party
                  </option>
                  <option value="corporate" className="bg-[#151515]">
                    Corporate Team Outing
                  </option>
                </select>
              </div>
            </div>

            <label className="block text-sm">Extra 50-pellet pods per player · ₹{ammoPrice} each
              <select className="ml-3 p-2 bg-black rounded" value={extraAmmoPacks} onChange={e=>setExtraAmmoPacks(Number(e.target.value))}>
                {[0,1,2,3,4].map(n=><option key={n}>{n}</option>)}
              </select>
            </label>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5">
                Special Requests (optional)
              </label>
              <input
                type="text"
                maxLength={800} value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., first-timers, cake table, tournament bracket..."
                className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <label className="block text-sm">Coupon code
              <input className="mt-2 w-full bg-black/40 border border-white/20 p-3 rounded uppercase" value={coupon} placeholder="Optional" maxLength={24} onChange={e=>{setCoupon(e.target.value.toUpperCase());setError('')}}/>
              {code&&<span role="status" className="block mt-2">{offer?offer.percent+'% off · You save ₹'+discount.toLocaleString('en-IN'):'Code unavailable at this venue. Check the code or clear it.'}</span>}
            </label>
            <label className="flex items-start gap-3 text-sm"><input className="accent-red-600 mt-1" type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>Send my booking confirmation and payment receipt to this number on WhatsApp.</label>
            <p className="text-sm text-slate-300">Minimum {minimum[occasion]} players. We’ll use your phone number to confirm availability.</p>
            {paymentMode && <RefundNotice/>}
            {error && <p role="alert" className="text-red-300">{error}</p>}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  Estimated Total ({squadSize} players)
                </span>
                {pkg.originalPrice?.[occasion]>pkg.pricePerPlayer[occasion]&&<del className="block text-sm text-slate-400">₹{((pkg.originalPrice[occasion]+extraAmmoPacks*ammoPrice)*squadSize).toLocaleString('en-IN')}</del>}
                <span className="font-display text-3xl font-bold text-[#ff555d]">
                  ₹{totalEstimate.toLocaleString('en-IN')}
                </span>
              </div>
              <button
                type="submit" disabled={busy||!available(slot)||Boolean(code&&!offer)}
                className="cursor-pointer bg-[#cd1320] hover:bg-[#e71a27] text-white font-display font-bold uppercase tracking-wider text-sm px-8 py-3.5 clip-tactical-sm transition-all active:scale-95"
              >
                {busy?'Sending…':paymentMode?'Continue to payment':'Send request'}
              </button>
            </div>
          </fieldset></form>
        )}
      </div>
    </dialog>
  );
}
