import {mediaStore,streamMedia} from './media.js';
import {arena, validSettings} from './arena.js';
import {venues, profieldRates, profieldPackages, defaultPackages, saleRate, couponDiscount, localDate, validDay} from '../src/booking.js';
import {TIME_SLOTS,VENUE} from '../src/data/venueData.js';
import { upiPayment } from './upi.js';
import { ownerPassword } from './password.js';
import { payments, paymentConfig } from './payments.js';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { initialRates, checkRequest, statuses, slotTime } from '../src/booking.js';

const token = () => randomBytes(24).toString('base64url');
const validPrice = value => Number.isInteger(value) && value > 0 && value <= 100000;
function cleanRates(input,venue) {
  const rates = {ammo: input?.ammo};
  if (!validPrice(rates.ammo)) return null;
  for (const [key, modes] of Object.entries(venue==='ec'?profieldRates:initialRates)) {
    if (key === 'ammo') continue;
    rates[key] = {};
    for (const mode of Object.keys(modes)) {
      const value = input[key]?.[mode];
      if (!validPrice(value)) return null;
      rates[key][mode] = value;
      const sale=input[key]?.sale?.[mode];
      if(sale!=null){
        if(!validPrice(sale)||sale>=value)return null;
        (rates[key].sale??={})[mode]=sale;
      }
    }
  }
  return rates;
}

export function createApi(dir = process.env.BATTLE_GRID_DATA || join(homedir(), '.battle-grid'), config=paymentConfig(dir)) {
  mkdirSync(dir, {recursive:true, mode:0o700});
  const db = new DatabaseSync(join(dir,'arena.sqlite'));
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS prices (id INTEGER PRIMARY KEY, rates TEXT, version INTEGER);
    CREATE TABLE IF NOT EXISTS bookings (
      ref TEXT PRIMARY KEY, requestId TEXT UNIQUE, created TEXT, name TEXT, phone TEXT,
      date TEXT, slot TEXT, packageId TEXT, occasion TEXT, squadSize INTEGER,
      extraAmmoPacks INTEGER, notes TEXT, basePrice INTEGER, ammoPrice INTEGER, total INTEGER,
      status TEXT DEFAULT 'Pending'
    );
  `);
  db.exec(`CREATE TABLE IF NOT EXISTS transaction_archive(ref TEXT PRIMARY KEY REFERENCES bookings(ref));
    CREATE TABLE IF NOT EXISTS booking_alerts(ref TEXT PRIMARY KEY REFERENCES bookings(ref));
    CREATE TRIGGER IF NOT EXISTS notify_booking AFTER INSERT ON bookings
    BEGIN INSERT INTO booking_alerts VALUES (NEW.ref); END;`);
  db.prepare('INSERT OR IGNORE INTO prices VALUES(1,?,1)').run(JSON.stringify(initialRates));
  const media=mediaStore(db,dir,config.cloud);
  const ops=arena(db);
  const payment=payments(db,config,ops);
  const upi=upiPayment(db,config,payment);
  // Replace the old Electronic City placeholder once. Later owner edits stay independent.
  db.exec('BEGIN IMMEDIATE');
  try {
    const ec=db.prepare("SELECT data FROM settings WHERE venue='ec'").get();
    const previous=ec?JSON.parse(ec.data):{};
    if(!previous.packages?.pro){
      const rr=pricing('rr',true);
      const settings={...previous,open:true,packages:profieldPackages,posts:previous.posts??[],
        hours:rr.settings.hours,times:rr.settings.times,address:previous.address||venues.ec.address,
        map:previous.map||venues.ec.googleMapsUrl};
      db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run('ec',JSON.stringify(settings));
      db.prepare('INSERT INTO prices VALUES(2,?,1) ON CONFLICT(id) DO UPDATE SET rates=excluded.rates,version=version+1')
        .run(JSON.stringify({...profieldRates,ammo:rr.rates.ammo}));
    }
    db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error}
  function pricing(venue='rr',admin=false){
    const {rates,version}=db.prepare('SELECT rates,version FROM prices WHERE id=?').get(venue==='rr'?1:2);
    const row=db.prepare('SELECT data FROM settings WHERE venue=?').get(venue);
    const defaults=venue==='rr'?VENUE:venues[venue];
    const settings=row?JSON.parse(row.data):{open:venue==='rr',packages:defaultPackages,posts:[],hours:VENUE.hours};
    settings.address ||= defaults.address;
    settings.map ||= defaults.googleMapsUrl;
    settings.times??=TIME_SLOTS.map(s=>s.time);
    if(!admin && !settings.open)return {venue,settings:{open:false,posts:[]},rates:null,version,paymentMode:upi.current().upiId?'upi':payment.mode,streaming:!config.cloud};
    const day=localDate();
    if(!admin)settings.posts=settings.posts.filter(p=>p.active&&p.start<=day&&day<=p.end);
    return {venue,media:media.library(venue),settings,rates:admin||settings.open?JSON.parse(rates):null,version,paymentMode:upi.current().upiId?'upi':payment.mode,streaming:!config.cloud};
  }
  const owner=ownerPassword(db,dir);
  // Hosted functions do not share memory. Store only hashes of session cookies.
  const sessions=new Map(), attempts=config.attempts || new Map();
  const sessionKey=value=>createHash('sha256').update(value||'').digest('hex');
  if(config.cloud){
    db.exec('CREATE TABLE IF NOT EXISTS owner_sessions (id TEXT PRIMARY KEY, expiry INTEGER NOT NULL)');
    for(const row of db.prepare('SELECT * FROM owner_sessions WHERE expiry>?').all(Date.now()))sessions.set(row.id,row.expiry);
  }
  const streams=new Map();
  function broadcast(message){
    for(const [response,id] of streams){
      if(!(sessions.get(id)>Date.now()))response.end();
      else response.write(message);
    }
  }
  const heartbeat=setInterval(()=>broadcast(': keepalive\n\n'),20000);
  heartbeat.unref();
  function limited(key,limit){
    const now=Date.now();
    for(const [k,v] of attempts) if(v.until<=now) attempts.delete(k);
    const entry=attempts.get(key)||{count:0,until:now+60000};
    attempts.set(key,entry);
    return ++entry.count>limit;
  }
  const api = async (req,res,next) => {
    const path=req.url.split('?')[0];
    if(!path.startsWith('/api/')) return next();
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json');
    const send=(status,body)=>{res.statusCode=status; res.end(JSON.stringify(body));};
    const fail=(status,error)=>send(status,{error});
    try {
      const route=req.method+' '+path;
      const origin=req.headers.origin;
      if(origin && !['https://'+req.headers.host,'http://'+req.headers.host].includes(origin)) return fail(403,'Invalid origin');
      const query=new URL(req.url,'http://localhost').searchParams;
      const location=query.get('venue')??'rr';
      const date=query.get('date');
      if(!Object.hasOwn(venues,location))return fail(400,'Unknown venue.');
      if(route==='GET /api/prices')return send(200,pricing(location));
      if(route==='GET /api/availability'){
        if(!validDay(date))return fail(400,'Choose a date.');
        const {settings}=pricing(location);
        const closed=TIME_SLOTS.filter(s=>!settings.times?.includes(s.time)).map(s=>s.time);
        return send(200,{unavailable:[...closed,...ops.unavailable(location,date)]});
      }
      const sid=sessionKey(req.headers.cookie?.match(/(?:^|;\s*)bg_owner=([\w-]+)/)?.[1]);
      const file=path.slice('/api/arena-files/'.length);
      if(path.startsWith('/api/arena-files/')){
        if(req.method==='GET' && !config.cloud && media.published(file))return await streamMedia(req,res,file,dir);
        if(req.method!=='PUT'||config.cloud)return fail(404,'File unavailable.');
        if(!(sessions.get(sid)>Date.now()))return fail(401,'Sign in to upload.');
        return await media.upload(req,file,send,fail);
      }
      let body={};
      if(req.method!=='GET'){
        if(req.headers['content-type']?.split(';')[0]!=='application/json') return fail(415,'Expected JSON');
        let bytes=0;
        const chunks=[];
        for await (const chunk of req){
          if((bytes+=chunk.length)>65536) return fail(413,'Request too large');
          chunks.push(chunk);
        }
        const raw=Buffer.concat(chunks);
        const webhook=route==='POST /api/razorpay/webhook';
        if(webhook && !payment.signed(raw,req.headers['x-razorpay-signature']))return fail(401,'Invalid signature');
        try {body=JSON.parse(raw.toString())} catch {return fail(400,'Invalid JSON')}
        if(!body||typeof body!=='object'||Array.isArray(body)) return fail(400,'Invalid request');
      }
      if(route==='POST /api/razorpay/webhook'){payment.receive(body);return send(200,{ok:true});}
      const ip=config.ip || req.socket.remoteAddress;
      if(route==='POST /api/guest-payment'){
        if(limited('guest'+ip,20))return fail(429,'Please retry in one minute.');
        const {ref,phone}=body;
        const b=typeof ref==='string' && db.prepare('SELECT * FROM bookings WHERE ref=?').get(ref);
        const digits=value=>value.replace(/[^0-9]/g,'').slice(-10);
        if(!b || typeof phone!=='string' || !/^(?:[+]?91)?[0-9]{10}$/.test(phone.replace(/[ ()-]/g,'')) || digits(phone)!==digits(b.phone))
          return fail(404,'Check your booking reference and phone number.');
        const info=upi.describe(ref);
        const settings=pricing(b.venue).settings;
        const available=b.status!=='Cancelled' && slotTime(b.date,b.slot)>Date.now() &&
          (b.status==='Confirmed'||b.holdUntil>Date.now()||settings.times?.includes(b.slot));
        if(available && info.state!=='paid' && ops.taken(b))return fail(409,'This slot is unavailable. Do not pay. Please choose another slot.');
        if(info.mode==='upi'){
          const invoice=available && info.state!=='paid'?upi.details(b):undefined;
          if(available && info.state!=='paid' && b.holdUntil<=Date.now()){
            b.holdUntil=Math.min(slotTime(b.date,b.slot),Date.now()+15*60000);
            db.prepare('UPDATE bookings SET holdUntil=? WHERE ref=?').run(b.holdUntil,ref);
          }
          return send(200,{ref,total:b.total,mode:'upi',state:info.state,status:b.status,transactionId:b.transactionId,venue:b.venue,holdUntil:b.holdUntil,
            upi:invoice});
        }
        const reply=(_,p)=>send(200,{ref,date:b.date,slot:b.slot,total:b.total,status:b.status,
          mode:p.mode,state:p.state,available,url:available?p.url:undefined});
        if(!available || !info.mode || (info.state && info.state!=='created'))return reply(200,info);
        return await payment.action({ref,action:info.state?'sync':'create'},reply,
            status=>fail(status,status===409?'Payment unavailable. Check your slot with the arena.':'Unable to verify payment. Please contact the arena before retrying.'));
      }
      if(route==='POST /api/bookings'){
        if(limited('booking'+ip,30))return fail(429,'Please retry in one minute.');
        const {requestId,name,phone,date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes}=body;
        if(typeof requestId!=='string'||!/^[\da-f-]{36}$/i.test(requestId))return fail(400,'Invalid request ID');
        const error=checkRequest(body);
        if(error)return fail(400,error);
        const prior=db.prepare('SELECT ref,total FROM bookings WHERE requestId=?').get(requestId);
        if(prior)return send(200,prior);
        const {venue='rr',coupon='',consent=false}=body;
        if(typeof venue!=='string'||!Object.hasOwn(venues,venue)||typeof coupon!=='string'||typeof consent!=='boolean')return fail(400,'Invalid booking details.');
        const {rates,settings}=pricing(venue);
        if(!settings.open)return fail(409,'This venue is not accepting bookings.');
        if(!settings.times.includes(slot)||ops.taken({venue,date,slot}))return fail(409,'This slot is taken. Choose another time.');
        const code=coupon.trim().toUpperCase();
        const offer=settings.posts.find(p=>p.kind==='Offer'&&p.code===code);
        if(code&&!offer)return fail(409,'Coupon invalid or expired. Remove it or enter a current code.');
        const base=saleRate(rates[packageId],occasion);
        const subtotal=(base+extraAmmoPacks*rates.ammo)*squadSize;
        const discount=couponDiscount(subtotal,offer?.percent||0);
        const total=subtotal-discount;
        if(total!==body.total)return fail(409,'Prices changed. Review the new total and submit again.');
        const ref='BG-'+randomBytes(6).toString('hex').toUpperCase();
        db.prepare(`INSERT INTO bookings (ref,requestId,created,name,phone,date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes,basePrice,ammoPrice,total,venue,coupon,discount,packageName,consent)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(ref,requestId,new Date().toISOString(),name.trim(),phone.trim(),date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes.trim(),base,rates.ammo,total,venue,code,discount,settings.packages[packageId].name,+consent);
        broadcast('data: booking\n\n');
        return send(201,{ref,total});
      }
      const secure=req.socket.encrypted || origin?.startsWith('https://') || process.env.NODE_ENV==='production';
      const cookie=(value,seconds)=>res.setHeader('Set-Cookie',`bg_owner=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure?'; Secure':''}`);
      for(const [id,end] of sessions)if(end<=Date.now())sessions.delete(id);
      function signIn(){
        const id=token();
        const expiry=Date.now()+8*3600000;
        sessions.set(sessionKey(id),expiry);
        if(config.cloud){
          db.prepare('DELETE FROM owner_sessions WHERE expiry<=?').run(Date.now());
          db.prepare('INSERT INTO owner_sessions VALUES(?,?)').run(sessionKey(id),expiry);
        }
        cookie(id,28800);
        return send(200,{ok:true,temporary:owner.temporary()});
      }
      if(route==='POST /api/login'){
        if(limited('login'+ip,10))return fail(429,'Please retry in one minute.');
        if(!await owner.verify(body.password))return fail(401,'Incorrect password.');
        return signIn();
      }
      if(!sessions.has(sid))return fail(401,'Sign in to access the dashboard.');
      if(route==='GET /api/media')return send(200,media.library(location));
      if(route==='POST /api/media-ticket')return await media.ticket(body.type,send,fail);
      if(route==='PUT /api/media'){
        await media.edit(location,body,send,fail);
        if(!config.cloud)await media.cleanup().catch(()=>console.warn('Media cleanup failed'));
        return;
      }
      if(route==='GET /api/booking-events'){
        if(config.cloud)return send(204,null);
        res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
        streams.set(res,sid);
        res.once('close',()=>streams.delete(res));
        res.write('data: refresh\n\n');
        return;
      }
      if(route==='POST /api/alerts/read'){
        if(!Array.isArray(body.refs)||!body.refs.every(ref=>typeof ref==='string'))return fail(400,'Invalid references');
        db.prepare('DELETE FROM booking_alerts WHERE ref IN (SELECT value FROM json_each(?))').run(JSON.stringify(body.refs));
        broadcast('data: refresh\n\n');
        return send(200,{ok:true});
      }
      if(route==='GET /api/settings')return send(200,pricing(location,true));
      if(route==='PUT /api/blocks')return ops.block(body,send,fail);
      if(route==='GET /api/blocks'){
        if(!validDay(date))return fail(400,'Select a date.');
        return send(200,{unavailable:ops.unavailable(location,date),blocks:db.prepare('SELECT slot FROM blocks WHERE venue=? AND date=?').all(location,date).map(r=>r.slot)});
      }
      if(route==='GET /api/checkout-settings')return send(200,upi.current());
      if(route==='PUT /api/checkout-settings'){
        if(limited('checkout'+ip,8))return fail(429,'Please retry in one minute.');
        if(!await owner.verify(body.password)||!sessions.has(sid))return fail(403,'Check your current owner password.');
        return upi.save(body,send,fail);
      }
      if(route==='GET /api/account')return send(200,{temporary:owner.temporary()});
      if(route==='PUT /api/password'){
        if(limited('change'+ip,8))return fail(429,'Please retry in one minute.');
        const {currentPassword,newPassword}=body;
        if(typeof newPassword!=='string'||newPassword.trim().length<12||newPassword.length>256||newPassword===currentPassword)
          return fail(400,'Choose a different password with 12 to 256 characters.');
        const record=await owner.verify(currentPassword);
        if(!record)return fail(403,'Current password is incorrect.');
        if(!sessions.has(sid)||!await owner.change(record,newPassword))return fail(401,'Please sign in again.');
        sessions.clear();
        if(config.cloud)db.exec('DELETE FROM owner_sessions');
        return signIn();
      }
      if(route==='POST /api/logout'){sessions.delete(sid);if(config.cloud)db.prepare('DELETE FROM owner_sessions WHERE id=?').run(sid);cookie('',0);return send(200,{ok:true});}
      if(route==='POST /api/upi/received'){
        const id=typeof body.transactionId==='string' && body.transactionId.trim();
        const linked=typeof body.ref==='string' && upi.destination(body.ref)?.url;
        if(!id||!(linked?/^[A-Z0-9_-]{6,80}$/i:/^\d{12}$/).test(id))return fail(400,'Enter the verified payment reference.');
        const b=typeof body.ref==='string' && db.prepare('SELECT * FROM bookings WHERE ref=?').get(body.ref);
        if(!b||upi.describe(b.ref).mode!=='upi')return fail(400,'Invalid UPI booking.');
        if((b.transactionId && b.transactionId!==id)||db.prepare('SELECT ref FROM bookings WHERE transactionId=? COLLATE NOCASE AND ref<>?').get(id,b.ref))return fail(409,'This payment is already recorded.');
        if(b.transactionId===id)return send(200,{ok:true});
        upi.confirm(b.ref);
        ops.settle(b.ref,id);
        return send(200,{ok:true});
      }
      if(route==='POST /api/razorpay'){
        if(typeof body.ref==='string' && upi.describe(body.ref).mode==='upi')return fail(409,'Direct UPI is enabled for this booking.');
        return await payment.action(body,send,fail);
      }
      if(route==='PUT /api/transaction-archive'){
        const {ref,archived}=body;
        if(typeof ref!=='string'||typeof archived!=='boolean')return fail(400,'Invalid archive request.');
        if(archived){
          if(upi.describe(ref).state!=='paid')return fail(409,'Only paid transactions can be archived.');
          db.prepare('INSERT OR IGNORE INTO transaction_archive(ref) VALUES(?)').run(ref);
          db.prepare('DELETE FROM booking_alerts WHERE ref=?').run(ref);
        }else db.prepare('DELETE FROM transaction_archive WHERE ref=?').run(ref);
        return send(200,{ok:true});
      }
      if(route==='GET /api/bookings')return send(200,db.prepare('SELECT *,ref IN (SELECT ref FROM transaction_archive) AS archived,ref IN (SELECT ref FROM booking_alerts) AS unread FROM bookings ORDER BY rowid DESC').all().map(b=>({...b,payment:{...upi.describe(b.ref),destination:upi.destination(b.ref)}})));
      if(route==='PATCH /api/bookings'){
        if(!statuses.includes(body.status)||typeof body.ref!=='string')return fail(400,'Invalid booking or status');
        if(body.status==='Cancelled' && payment.locked(body.ref))return fail(409,'Sync or cancel the active payment link first.');
        const b=db.prepare('SELECT * FROM bookings WHERE ref=?').get(body.ref);
        if(b && body.status==='Confirmed' && ops.taken(b))return fail(409,'Slot is already taken.');
        if(b && body.status==='Pending' && upi.describe(b.ref).state==='paid')return fail(409,'Paid bookings cannot be pending.');
        const result=db.prepare('UPDATE bookings SET status=? WHERE ref=?').run(body.status,body.ref);
        return result.changes?send(200,{ok:true}):fail(404,'Booking not found');
      }
      if(route==='PUT /api/prices'){
        const rates=cleanRates(body.rates,location);
        if(!rates||!Number.isInteger(body.version))return fail(400,'Enter whole rupee amounts from 1 to 100,000. Sale prices must be lower than original prices.');
        if(body.settings && !validSettings(body.settings,location))return fail(400,'Check venue details, Maps link, package fields and announcement dates or duplicate codes.');
        const result=db.prepare('UPDATE prices SET rates=?,version=version+1 WHERE id=? AND version=?').run(JSON.stringify(rates),location==='rr'?1:2,body.version);
        if(result.changes && body.settings)db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(location,JSON.stringify(body.settings));
        return result.changes?send(200,pricing(location,Boolean(body.settings))):fail(409,'Another edit was saved. Reload before editing again.');
      }
      fail(404,'Not found');
    } catch(err){console.error('Battle Grid API:',err.code);fail(500,'Could not save or load data. Please try again.');}
  };
  api.media=media;
  api.close=()=>{
    clearInterval(heartbeat);
    for(const response of streams.keys())response.end();
    db.close();
  };
  return api;
}
