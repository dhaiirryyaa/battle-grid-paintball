import { defaultPackages, profieldPackages, venues, validDay, slotTime } from '../src/booking.js';
import { TIME_SLOTS } from '../src/data/venueData.js';

const short=(v,max)=>typeof v==='string' && v.trim() && v.length<=max;
export function validSettings(s,venue){
  if(!s || typeof s.open!=='boolean' || typeof s.address!=='string'||(s.open&&!short(s.address,240)) || !short(s.hours,60) ||
     ((s.open||s.map) && (!/^https:\/\/(maps\.app\.goo\.gl|maps\.google\.com|(?:www\.)?google\.com\/maps)\//.test(s.map) ||
     !short(s.map,600))) || !Array.isArray(s.posts) || s.posts.length>16)return false;
  if(!Array.isArray(s.times) || !s.times.length || !s.times.every(t=>TIME_SLOTS.some(slot=>slot.time===t)))return false;
  for(const id of Object.keys(venue==='ec'?profieldPackages:defaultPackages)){
    const p=s.packages?.[id];
    if(!short(p?.name,24)||(venue==='ec'?(!Number.isInteger(p.rounds)||p.rounds<1||p.rounds>100):!short(p.duration,45))||!Number.isInteger(p.pellets)||p.pellets<1||p.pellets>5000)return false;
  }
  const codes=new Set();
  for(const p of s.posts){
    if(!short(p?.title,75)||typeof p.text!=='string'||p.text.length>350||typeof p.active!=='boolean'||
      !['Offer','Tournament','Event'].includes(p.kind)||!validDay(p.start)||!validDay(p.end)||p.end<p.start)return false;
    if(p.kind==='Offer'){
      if(typeof p.code!=='string'||!/^[A-Z0-9_-]{3,24}$/.test(p.code)||codes.has(p.code)||
        !Number.isInteger(p.percent)||p.percent<1||p.percent>99)return false;
      codes.add(p.code);
    }
  }
  return true;
}

export function arena(db){
  const columns=db.prepare('PRAGMA table_info(bookings)').all();
  for(const [name,type] of Object.entries({venue:"TEXT DEFAULT 'rr'",coupon:"TEXT DEFAULT ''",discount:'INTEGER DEFAULT 0',
    packageName:'TEXT',consent:'INTEGER DEFAULT 0',transactionId:'TEXT',holdUntil:'INTEGER DEFAULT 0'})){
    if(!columns.some(c=>c.name===name))db.exec('ALTER TABLE bookings ADD COLUMN '+name+' '+type);
  }
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS transaction_unique ON bookings(transactionId COLLATE NOCASE);
    CREATE INDEX IF NOT EXISTS day_slots ON bookings(venue,date,slot);
    CREATE TABLE IF NOT EXISTS settings(venue TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS blocks(venue TEXT,date TEXT,slot TEXT,PRIMARY KEY(venue,date,slot));`);
  function unavailable(venue,date,except=''){
    return db.prepare(`SELECT slot FROM blocks WHERE venue=? AND date=?
      UNION SELECT slot FROM bookings WHERE venue=? AND date=? AND ref<>? AND
      (status='Confirmed' OR (status='Pending' AND holdUntil>?))`).all(venue,date,venue,date,except,Date.now()).map(r=>r.slot);
  }
  const taken=b=>unavailable(b.venue,b.date,b.ref).includes(b.slot);
  function settle(ref,id){
    const b=db.prepare('SELECT * FROM bookings WHERE ref=?').get(ref);
    if(!b)return;
    const transaction=b.transactionId || (typeof id==='string' && /^[\w-]{6,80}$/.test(id)?id:null);
    const confirmed=b.status==='Confirmed'||(b.status==='Pending'&&!taken(b)&&slotTime(b.date,b.slot)>Date.now());
    db.prepare('UPDATE bookings SET transactionId=?,status=?,holdUntil=0 WHERE ref=?')
      .run(transaction,confirmed?'Confirmed':'Cancelled',ref);
  }
  function block({venue,date,slot,blocked},send,fail){
    if(typeof venue!=='string'||!Object.hasOwn(venues,venue)||!validDay(date)||!TIME_SLOTS.some(s=>s.time===slot)||typeof blocked!=='boolean')
      return fail(400,'Choose a venue, day and slot.');
    if(blocked && (slotTime(date,slot)<=Date.now()||taken({venue,date,slot})))return fail(409,'Slot is past, booked or held for payment.');
    db.prepare(blocked?'INSERT INTO blocks VALUES(?,?,?)':'DELETE FROM blocks WHERE venue=? AND date=? AND slot=?').run(venue,date,slot);
    send(200,{ok:true});
  }
  return {unavailable,taken,settle,block};
}
