import GuestPayment, { RefundNotice } from './GuestPayment';
import { useState, useEffect, useRef } from 'react';
import { X, CheckCircle2, Copy, Check, Calendar, Users } from 'lucide-react';
import { TIME_SLOTS } from '../data/venueData';

import { api } from '../api';
import { localDate, slotTime, minimum, checkRequest } from '../booking';

export default function BookingModal({ paymentMode, packages, ammoPrice, refresh, isOpen, onClose, initialData }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(localDate(new Date(Date.now()+86400000)));
  const [slot, setSlot] = useState('05:00 PM');
  const [packageId, setPackageId] = useState('tactical');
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
      setPackageId(initialData?.packageId || 'tactical');
      setOccasion(initialData?.occasion || 'standard');
      setSquadSize(initialData?.squadSize || 8);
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
  if (!isOpen) return null;

  const pkg = packages.find((p) => p.id === packageId) || packages[1];
  const pricePerPlayer =
    pkg.pricePerPlayer[occasion] + extraAmmoPacks * ammoPrice;
  const totalEstimate = pricePerPlayer * squadSize;

  const buildSummaryText = (refCode,total) =>
    `Battle Grid Paintball — Booking Request (${refCode})\n` +
    `Name: ${name}\n` +
    `Phone: ${phone}\n` +
    `Date: ${date}\n` +
    `Time Slot: ${slot}\n` +
    `Occasion: ${occasion.toUpperCase()}\n` +
    `Package: ${pkg.name} (${pkg.pellets + extraAmmoPacks * 50} pellets/player)\n` +
    `Squad Size: ${squadSize} players\n` +
    `Est. Total: ₹${total.toLocaleString('en-IN')}` +
    (notes ? `\nNotes: ${notes}` : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const data={name,phone,date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes,total:totalEstimate};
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
      if(err.status===409)await refresh();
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
              {initialData?.pay ? (paymentMode==='upi'?'// Direct UPI':'// Pay online') : confirmation ? '// Slot Request Logged' : '// Instant Slot Request'}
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
                  Squad Size ({squadSize} players)
                </label>
                <input
                  type="number" aria-label="Squad size"
                  required min={minimum[occasion]}
                  max={50}
                  value={squadSize}
                  onChange={(e) => setSquadSize(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-black/40 border border-white/15 focus:border-[#ef2530] rounded px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>

            {/* Time Slots */}
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-2">
                Select Time Slot
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TIME_SLOTS.map((s) => (
                  <button
                    type="button"
                    key={s.time} disabled={slotTime(date,s.time)<=Date.now()}
                    onClick={() => setSlot(s.time)}
                    className={`cursor-pointer p-2 rounded border text-center transition-all ${
                      slot === s.time
                        ? 'bg-[#cd1320] text-white border-[#ef2530] font-bold'
                        : 'bg-black/30 text-slate-200 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <span className="block font-mono text-xs">{s.time}</span>
                    <span
                      className={`block text-[10px] ${
                        slot === s.time ? 'text-white/90' : 'text-slate-400'
                      }`}
                    >
                      {slotTime(date,s.time)<=Date.now()?'Passed':s.period}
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
                      {p.name} ({p.pellets} pellets) — ₹{p.pricePerPlayer[occasion]}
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

            <p className="text-sm text-slate-300">Minimum {minimum[occasion]} players. We’ll use your phone number to confirm availability.</p>
            {paymentMode && <RefundNotice/>}
            {error && <p role="alert" className="text-red-300">{error}</p>}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  Estimated Total ({squadSize} players)
                </span>
                <span className="font-display text-3xl font-bold text-[#ff555d]">
                  ₹{totalEstimate.toLocaleString('en-IN')}
                </span>
              </div>
              <button
                type="submit" disabled={busy}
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
