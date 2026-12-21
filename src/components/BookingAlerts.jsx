import {venues} from '../booking';
import { useEffect, useRef, useState } from 'react';
import { Bell, BellRing } from 'lucide-react';

export default function BookingAlerts({bookings,review,busy}){
  const unseen=bookings.filter(b=>b.unread);
  const latest=unseen[0];
  const previous=useRef(bookings[0]?.ref);
  const supported=window.isSecureContext && 'Notification' in window;
  const [enabled,setEnabled]=useState(()=>supported && Notification.permission==='granted' && localStorage.getItem('booking-alerts')==='on');
  const [notice,setNotice]=useState('');
  useEffect(()=>{
    document.title=(unseen.length?'('+unseen.length+') ':'')+'Owner dashboard | Battle Grid';
    return ()=>{document.title='Owner dashboard | Battle Grid'};
  },[unseen.length]);
  useEffect(()=>{
    const ref=bookings[0]?.ref;
    if(previous.current===ref)return;
    previous.current=ref;
    if(!enabled || !bookings[0]?.unread)return;
    try{
      const alert=new Notification('New Battle Grid booking',{
        body:'Open the owner dashboard to review the request.',tag:ref
      });
      alert.onclick=()=>{window.focus();alert.close()};
    }catch{setNotice('Browser alerts are unavailable. Dashboard alerts are still on.')}
  },[bookings,enabled]);
  async function toggle(){
    try{
      const on=!enabled && await Notification.requestPermission()==='granted';
      localStorage.setItem('booking-alerts',on?'on':'off');
      setEnabled(on);
      setNotice(!enabled&&!on?'Allow notifications in your browser settings.':'');
    }catch{setNotice('Browser alerts are unavailable. Dashboard alerts are still on.')}
  }
  return <>
    <div className="alert-tools">
      <span><Bell size={17}/> Booking alerts</span>
      {supported && <button aria-pressed={enabled} onClick={toggle}>{enabled?'Browser alerts on':'Enable browser alerts'}</button>}
    </div>
    {notice && <p role="status">{notice}</p>}
    <div role="status" aria-live="polite">
      {latest && <div className="booking-alert">
        <BellRing size={22}/>
        <div><strong>{unseen.length} new booking{unseen.length===1?'':'s'}</strong>
          <small>{venues[latest.venue].name} · {latest.name} · {latest.squadSize} players · {latest.date} · {latest.slot}</small>
        </div>
        <button className="bright" disabled={busy} onClick={()=>review(unseen.map(b=>b.ref))}>Review bookings</button>
      </div>}
    </div>
  </>;
}
