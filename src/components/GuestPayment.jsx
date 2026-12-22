import { QRCodeSVG } from 'qrcode.react';
import { venues } from '../booking';
import { useState, useEffect } from 'react';
import { CreditCard } from 'lucide-react';
import { api } from '../api';

export function RefundNotice(){
  return <p className="text-sm text-zinc-200 border-l-2 border-[#ff444d] pl-3">
    Your slot is confirmed after payment verification. If your chosen slot is unavailable, we’ll refund the full amount.
  </p>;
}

export default function GuestPayment({booking,busy,setBusy,paymentMode}){
  const [ref,setRef]=useState(booking?.refCode || '');
  const [phone,setPhone]=useState(booking?.phone || '');
  const [message,setMessage]=useState('');
  const [invoice,setInvoice]=useState(null);
  const [paid,setPaid]=useState(false);
  useEffect(()=>{
    if(!invoice?.holdUntil)return;
    const timer=setTimeout(()=>{setInvoice(null);setMessage('Payment hold ended. If you paid, contact the arena. Otherwise, reopen the QR to check availability.')},Math.max(0,invoice.holdUntil-Date.now()));
    return ()=>clearTimeout(timer);
  },[invoice]);
  async function pay(event){
    event.preventDefault();
    if(busy || paid)return;
    setBusy(true);
    setMessage('');
    try{
      const result=await api('guest-payment','POST',{ref:ref.trim().toUpperCase(),phone});
      if(result.state==='paid'){
        setPaid(true);
        setMessage('Payment received · '+result.ref+(result.transactionId?' · Transaction ID '+result.transactionId:'')+(result.status==='Cancelled'?' · Slot unavailable. Contact the arena for a refund.':result.status==='Confirmed'?' · Slot confirmed.':''));
      }else if(result.upi){
        setInvoice(result);
      }else if(!result.mode){
        setMessage('Online payment is unavailable. Please contact the arena.');
      }else if(!result.url){
        setMessage('This booking is no longer payable. Please contact the arena.');
      }else{
        window.location.assign(result.url);
      }
    }catch(e){setMessage(e.message)}
    finally{setBusy(false)}
  }
  if(invoice){
    const {upi,total,ref:code}=invoice;
    return <div className="text-center bg-black/40 rounded border border-white/15 p-4 space-y-3" aria-live="polite">
      <p className="text-xs font-mono tracking-widest uppercase text-zinc-300">Scan to pay · {venues[invoice.venue].name} · {code}</p>
      <h3 className="text-3xl font-bold">₹{total.toLocaleString('en-IN')}</h3>
      <p className="text-sm">Payment window ends at {new Date(invoice.holdUntil).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
      <QRCodeSVG value={upi.uri} size={240} marginSize={4} level="M" className="mx-auto max-w-full h-auto" title={'UPI payment of ₹'+total+' to '+upi.id}/>
      <div><strong>{upi.name}</strong><p className="font-mono text-sm">{upi.id}</p></div>
      <a href={upi.uri} className="block bg-[#cd1320] rounded py-3 text-white font-semibold">Pay ₹{total.toLocaleString('en-IN')} in UPI app</a>
      {upi.url&&<a className="block border border-white/25 rounded p-3 break-all" href={upi.url} target="_blank" rel="noopener noreferrer">Or pay via {new URL(upi.url).hostname} ↗</a>}
      <p className="text-sm text-zinc-300">Verify the recipient and full amount in your app. Keep your transaction ID. The arena will verify payment manually. If you already paid, don’t pay again.</p>
      <div className="text-left"><RefundNotice/></div>
    </div>;
  }
  const input='block w-full mt-2 p-3 rounded bg-black/50 border border-white/20 text-white';
  return <form className="space-y-4" onSubmit={pay}>
    {!booking && <>
      <label className="block text-sm">Booking reference<input required className={input} placeholder="BG-…" value={ref} onChange={e=>setRef(e.target.value)} disabled={busy||paid}/></label>
      <label className="block text-sm">Booking phone number<input required className={input} type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} disabled={busy||paid}/></label>
    </>}
    {!paid && <>
      <RefundNotice/>
      {paymentMode==='test' && <p className="text-red-300">Test mode · No real money collected</p>}
      <button disabled={busy || !paymentMode} className="flex gap-2 items-center justify-center w-full p-4 bg-[#cd1320] text-white font-bold rounded cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed">
        <CreditCard size={18}/>{busy?'Preparing payment…':paymentMode==='upi'?'Show UPI QR':'Do payment'}{!busy && booking && ' · ₹'+booking.total.toLocaleString('en-IN')}
      </button>
      <p className="text-xs text-zinc-300">{paymentMode==='upi'?'Scan the QR or open your UPI app to pay the full booking total.':paymentMode?'Complete payment securely on Razorpay.':'Online payment is unavailable. Please contact the arena.'}</p>
    </>}
    {message && <p role="status" className="text-red-300">{message}</p>}
  </form>;
}
