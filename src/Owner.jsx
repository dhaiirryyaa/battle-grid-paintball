import {MediaDesk,PaymentDesk} from './components/ContentDesk';
import ArenaDesk from './components/ArenaDesk';
import BookingAlerts from './components/BookingAlerts';
import { useState, useEffect } from 'react';
import { Crosshair, LockKeyhole, RefreshCw, LogOut, CalendarDays, Tags } from 'lucide-react';
import { PACKAGES, PACKAGE_MODES } from './data/venueData';
import { statuses,venues } from './booking';
import { api } from './api';
import './owner.css';

const money = value => '₹'+value.toLocaleString('en-IN');

function Payment({booking:b,busy,pay}){
  const [copied,setCopied]=useState(false);
  const {mode,state,url,id,destination}=b.payment;
  if(!mode)return null;
  if(mode==='upi')return <div className="pay-row">
    <strong>{destination?.url?'UPI / payment link':'Direct UPI'} · {money(b.total)}</strong>
    {destination&&<small>{destination.upiId} {destination.url&&' · '+new URL(destination.url).hostname}</small>}
    {state==='paid'?<>
      <span>Received · Verified manually</span>
      {b.status==='Cancelled' && <span>Verify and refund any amount still due via UPI.</span>}
    </>:<>
      <span>Unverified</span>
      <button type="button" disabled={busy} onClick={()=>{
        const id=window.prompt('Check the full '+money(b.total)+' credit for '+b.ref+' in your bank app. Enter its '+(destination?.url?'payment reference':'12-digit UPI reference')+' to record payment and confirm the slot. A conflicting or cancelled slot requires a refund.');
        if(id)pay(b.ref,'received',id);
      }}>Mark received</button>
    </>}
  </div>;
  return <div className="pay-row">
    <strong>Razorpay {mode==='test'?'· TEST ONLY':''}</strong>
    <span>{({created:'Awaiting payment',paid:'Paid',cancelled:'Link cancelled',expired:'Link expired'})[state]||'No link'}</span>
    {id && <code>{id}</code>}
    {b.status==='Confirmed' && !state && <button className="bright" disabled={busy} onClick={()=>pay(b.ref,'create')}>Create {money(b.total)} link</button>}
    {url && <>
      <a href={url} target="_blank" rel="noopener noreferrer">Open link ↗</a>
      <button disabled={busy} onClick={async()=>{
        try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),1800)}
        catch{window.prompt('Copy payment link',url)}
      }}>{copied?'Copied':'Copy link'}</button>
      <button disabled={busy} onClick={()=>{if(window.confirm('Cancel this payment link permanently?'))pay(b.ref,'cancel')}}>Cancel link</button>
    </>}
    {(state || b.status==='Confirmed') && <button disabled={busy} onClick={()=>pay(b.ref,'sync')}>Sync payment</button>}
    {state==='paid' && b.status==='Cancelled' && <span>Verify and issue the full refund in Razorpay if still due.</span>}
  </div>;
}

function Requests({bookings:all,update,busy,pay,archive}){
  const [archived,showArchive]=useState(false);
  const bookings=all.filter(b=>Boolean(b.archived)===archived);
  const [search,setSearch]=useState('');
  const [venue,choose]=useState('');
  const [filter,setFilter]=useState('');
  const [date,setDate]=useState('');
  const visible=bookings.filter(b=>(!venue||b.venue===venue)&&(!filter||filter===b.status)&&(!date||date===b.date)&&
    [b.name,b.phone,b.ref,b.transactionId||''].some(v=>v.toLowerCase().includes(search.trim().toLowerCase())));
  return <>
    <div className="tabs">
      <button aria-pressed={!archived} onClick={()=>{showArchive(false);setFilter('')}}>Active bookings</button>
      <button aria-pressed={archived} onClick={()=>{showArchive(true);setFilter('')}}>Transaction archive ({all.filter(b=>b.archived).length})</button>
    </div>
    <div className="metrics">
      {statuses.map(status=><button key={status} aria-pressed={filter===status} onClick={()=>setFilter(filter===status?'':status)}>
        {status}<strong>{bookings.filter(b=>b.status===status).length}</strong>
      </button>)}
    </div>
    <div className="tools">
      <select aria-label="Bookings venue" style={{width:'auto'}} value={venue} onChange={e=>choose(e.target.value)}><option value="">Both venues</option>{Object.entries(venues).map(([key,v])=><option key={key} value={key}>{v.name}</option>)}</select>
      <input type="search"  placeholder="Name, phone, reference or transaction ID" aria-label="Search bookings" value={search} onChange={e=>setSearch(e.target.value)}/>
      <input aria-label="Visit date" type="date" value={date} onChange={e=>setDate(e.target.value)}/>
      <button onClick={()=>{choose('');setDate('');setSearch('');setFilter('')}}>Clear filters</button>
    </div>
    <p>{visible.length} requests · Newest first · Bengaluru time</p>
    {!visible.length && <div className="panel empty"><CalendarDays/><h2>{bookings.length?'No matching requests':'No bookings yet'}</h2>
      <p>{bookings.length?'Try another date or clear your filters.':'New website requests will appear here for review.'}</p></div>}
    {bookings.length>0 && !bookings[0].payment.mode && <p className="pay-row">Razorpay is offline. Add the owner’s API keys on the server to enable payment links.</p>}
    {visible.map(b=><article key={b.ref} className="panel">
      <div className="booking-row">
        <div><small>{b.ref}</small><h2>{b.name}</h2><a href={'tel:'+b.phone.replace(/[^+0-9]/g,'')}>{b.phone}</a></div>
        <div><small>{venues[b.venue].name}</small><strong>{new Date(b.date+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</strong>{b.slot}</div>
        <div><small>{b.occasion} · {b.squadSize} players</small><strong>{b.packageName||PACKAGES.find(p=>p.id===b.packageId)?.name}</strong>{b.extraAmmoPacks} extra pods/player</div>
        <div><small>Quoted total</small><strong>{money(b.total)}</strong>{b.coupon && <small>{b.coupon} · −{money(b.discount)}</small>}</div>
        <label>Status<select aria-label={'Status for '+b.ref} disabled={busy} value={b.status} onChange={e=>update(b.ref,e.target.value)}>
          {statuses.map(s=><option key={s}>{s}</option>)}
        </select></label>
      </div>
      {(archived||b.payment.state==='paid') && <button disabled={busy} onClick={()=>archive(b.ref,!archived)}>
        {archived?'Restore to bookings':'Archive transaction'}
      </button>}
      <Payment booking={b} busy={busy} pay={pay}/>
      {b.transactionId && <p>Transaction ID · {b.transactionId}</p>}
      {b.status==='Pending' && b.holdUntil>Date.now() && <p>Payment hold until {new Date(b.holdUntil).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>}
      {b.status==='Confirmed' && b.consent && b.payment.mode!=='test' && <a className="receipt" target="_blank" rel="noopener noreferrer"
        href={'https://wa.me/91'+b.phone.replace(/\D/g,'').slice(-10)+'?text='+encodeURIComponent(
          'Battle Grid Paintball · Booking confirmed\n'+venues[b.venue].name+' · '+b.date+' at '+b.slot+' IST\n'+b.squadSize+' players · '+b.ref+
          (b.payment.state==='paid'?'\nReceived '+money(b.total)+(b.transactionId?' · Transaction ID '+b.transactionId:''):'\nPayment pending')+
          '\nPlease arrive 15 minutes early.')}>Open WhatsApp confirmation ↗</a>}
      {b.status==='Confirmed' && !b.consent && <p>No WhatsApp opt-in. Confirm by phone.</p>}
      {b.notes && <p className="notes">{b.notes}</p>}
    </article>)}
    {!!visible.length && <p>WhatsApp opens a draft. Review it and press Send in WhatsApp.</p>}
  </>;
}

function PasswordForm({busy,save}){
  const [message,setMessage]=useState('');
  return <form className="panel login" onSubmit={async e=>{
    e.preventDefault();
    const form=e.currentTarget;
    const {currentPassword,newPassword,repeat}=Object.fromEntries(new FormData(form));
    if(newPassword!==repeat)return setMessage('The new passwords don’t match.');
    setMessage('');
    if(await save({currentPassword,newPassword})){
      form.reset();
      setMessage('Password updated. Other sessions have been signed out.');
    }
  }}>
    <h2>Change password</h2>
    <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required/></label>
    <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256} required/></label>
    <p>Use at least 12 characters.</p>
    <label>Confirm new password<input name="repeat" type="password" autoComplete="new-password" required/></label>
    {message && <p role="status">{message}</p>}
    <button className="bright" disabled={busy}>Update password</button>
  </form>;
}

export default function Owner(){
  const [refreshError,setRefreshError]=useState('');
  const [reviewId,setReviewId]=useState(0);
  const [temporary,setTemporary]=useState(false);
  const [bookings,setBookings]=useState(null);
  const [prices,setPrices]=useState(null);
  const [tab,setTab]=useState('Bookings');
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  async function run(task){
    setBusy(true);setError('');
    try{return await task()}
    catch(err){
      if(err.status===401){setBookings(null);setPrices(null)}
      setError(err.message);
    }finally{setBusy(false)}
  }
  const load=async()=>{
    const [rows,rates,account]=await Promise.all([api('bookings'),api('prices'),api('account')]);
    setRefreshError('');
    setTemporary(account.temporary);
    setBookings(rows);setPrices(rates);
  };
  useEffect(()=>{
    document.title='Owner dashboard | Battle Grid';
    run(async()=>{try{await load()}catch(e){if(e.status!==401)throw e}});
  },[]);
  useEffect(()=>{
    if(!bookings||busy)return;
    let active=true;
    let sequence=0;
    async function refresh(){
      const current=++sequence;
      try{
        const rows=await api('bookings');
        if(active && current===sequence){setBookings(rows);setRefreshError('')}
      }catch(e){
        if(!active || current!==sequence)return;
        if(e.status===401){setBookings(null);setPrices(null);setError(e.message)}
        else setRefreshError('Showing earlier bookings. '+e.message);
      }
    }
    const events=prices?.streaming && window.EventSource?new EventSource('/api/booking-events'):null;
    if(events)events.onmessage=refresh;

    const timer=setInterval(refresh,30000);
    window.addEventListener('online',refresh);
    window.addEventListener('focus',refresh);
    return ()=>{active=false;clearInterval(timer);events?.close();window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh)};
  },[Boolean(bookings),busy,prices?.streaming]);
  const review=refs=>run(async()=>{
    setTab('Bookings');
    setReviewId(id=>id+1);
    await api('alerts/read','POST',{refs});
    setBookings(await api('bookings'));
  });
  const pay=(ref,action,transactionId)=>run(async()=>{
    await api(action==='received'?'upi/received':'razorpay','POST',{ref,action,transactionId});
    const rows=await api('bookings');
    setBookings(rows);
    const paid=rows.find(b=>b.ref===ref);
    if(paid?.payment.state==='paid' && paid.status==='Cancelled')setError('Payment recorded but slot unavailable. Issue a full refund for '+ref+'.');
  });
  const archive=(ref,archived)=>run(async()=>{
    await api('transaction-archive','PUT',{ref,archived});
    setBookings(await api('bookings'));
  });
  const update=(ref,status)=>run(async()=>{
    if(status==='Cancelled' && bookings.find(b=>b.ref===ref)?.payment.state==='paid' &&
      !window.confirm('Paid booking. If the slot is unavailable, issue a full refund through the original payment method after cancelling. Continue?'))return;
    await api('bookings','PATCH',{ref,status});
    setBookings(await api('bookings'));
  });
  return <div className="owner"><div className="desk">
    <div className="topline"><a href="/"><Crosshair/> Battle Grid</a>
      {bookings && <button onClick={()=>run(async()=>{
        await api('logout','POST',{});setBookings(null);setPrices(null);setTab('Bookings');
      })}><LogOut size={16}/> Sign out</button>}
    </div>
    {!bookings ? <form className="panel login" onSubmit={e=>{
      e.preventDefault();
      const password=e.currentTarget.elements.password.value;
      run(async()=>{await api('login','POST',{password});await load()});
    }}>
      <LockKeyhole/><h1>Owner sign in</h1><p>Manage Battle Grid bookings and prices.</p>
      <label>Password<input type="password" name="password" autoComplete="current-password" required/></label>
      {error && <p role="alert">{error}</p>}
      <button className="bright" disabled={busy}>Sign in</button>
    </form> : <>
      <h1>Arena dashboard</h1>
      <BookingAlerts bookings={bookings} review={review} busy={busy}/>
      <div className="tabs">
        <button aria-pressed={tab==='Bookings'} onClick={()=>setTab('Bookings')}><CalendarDays size={18}/> Bookings</button>
        <button aria-pressed={tab==='Pricing'} onClick={()=>setTab('Pricing')}><Tags size={18}/> Pricing</button>
        {['Walk-ins','Offers & events','Media','Payments'].map(name=><button key={name} aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}
        <button aria-pressed={tab==='Password'} onClick={()=>setTab('Password')}><LockKeyhole size={18}/> Password</button>
        {tab==='Bookings' && <button aria-label="Refresh bookings" disabled={busy} onClick={()=>run(load)}><RefreshCw size={17}/></button>}
      </div>
      {error && <p role="alert">{error}</p>}
      {refreshError && <p role="status">{refreshError}</p>}
      {temporary && <p>You’re using a temporary password. Change it in the Password tab after handover.</p>}
      {tab==='Password'?<PasswordForm busy={busy} save={data=>run(async()=>{
        await api('password','PUT',data);
        setTemporary(false);
        return true;
      })}/>:tab==='Media'?<MediaDesk/>:tab==='Payments'?<PaymentDesk/>:tab!=='Bookings'?<ArenaDesk tab={tab}/>:<Requests archive={archive} key={reviewId} pay={pay} bookings={bookings} update={update} busy={busy}/>}
    </>}
  </div></div>;
}
