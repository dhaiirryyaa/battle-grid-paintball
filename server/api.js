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
function cleanRates(input) {
  const rates = {ammo: input?.ammo};
  if (!validPrice(rates.ammo)) return null;
  for (const [key, modes] of Object.entries(initialRates)) {
    if (key === 'ammo') continue;
    rates[key] = {};
    for (const mode of Object.keys(modes)) {
      const value = input[key]?.[mode];
      if (!validPrice(value)) return null;
      rates[key][mode] = value;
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
  db.exec(`CREATE TABLE IF NOT EXISTS booking_alerts(ref TEXT PRIMARY KEY REFERENCES bookings(ref));
    CREATE TRIGGER IF NOT EXISTS notify_booking AFTER INSERT ON bookings
    BEGIN INSERT INTO booking_alerts VALUES (NEW.ref); END;`);
  db.prepare('INSERT OR IGNORE INTO prices VALUES(1,?,1)').run(JSON.stringify(initialRates));
  function pricing() {
    const {rates,version}=db.prepare('SELECT rates,version FROM prices WHERE id=1').get();
    return {rates:JSON.parse(rates),version,paymentMode:config.upiId?'upi':payment.mode,streaming:!config.cloud};
  }
  const owner=ownerPassword(db,dir);
  const payment=payments(db,config);
  const upi=upiPayment(db,config,payment);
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
      if(route==='GET /api/prices') return send(200,pricing());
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
        const b=typeof ref==='string' && db.prepare('SELECT ref,date,slot,status,total,phone FROM bookings WHERE ref=?').get(ref);
        const digits=value=>value.replace(/[^0-9]/g,'').slice(-10);
        if(!b || typeof phone!=='string' || !/^(?:[+]?91)?[0-9]{10}$/.test(phone.replace(/[ ()-]/g,'')) || digits(phone)!==digits(b.phone))
          return fail(404,'Check your booking reference and phone number.');
        const info=upi.describe(ref);
        const available=b.status!=='Cancelled' && slotTime(b.date,b.slot)>Date.now();
        if(info.mode==='upi'){
          return send(200,{ref,total:b.total,mode:'upi',state:info.state,
            upi:available && info.state!=='paid'?upi.details(b):undefined});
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
        const {rates}=pricing();
        const base=rates[packageId][occasion];
        const total=(base+extraAmmoPacks*rates.ammo)*squadSize;
        if(total!==body.total)return fail(409,'Prices changed. Review the new total and submit again.');
        const ref='BG-'+randomBytes(6).toString('hex').toUpperCase();
        db.prepare(`INSERT INTO bookings (ref,requestId,created,name,phone,date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes,basePrice,ammoPrice,total)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(ref,requestId,new Date().toISOString(),name.trim(),phone.trim(),date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes.trim(),base,rates.ammo,total);
        broadcast('data: booking\n\n');
        return send(201,{ref,total});
      }
      const sid=sessionKey(req.headers.cookie?.match(/(?:^|;\s*)bg_owner=([\w-]+)/)?.[1]);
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
        return upi.confirm(body.ref)?send(200,{ok:true}):fail(400,'Invalid UPI booking.');
      }
      if(route==='POST /api/razorpay'){
        if(typeof body.ref==='string' && upi.describe(body.ref).mode==='upi')return fail(409,'Direct UPI is enabled for this booking.');
        return await payment.action(body,send,fail);
      }
      if(route==='GET /api/bookings')return send(200,db.prepare('SELECT *,ref IN (SELECT ref FROM booking_alerts) AS unread FROM bookings ORDER BY rowid DESC').all().map(b=>({...b,payment:upi.describe(b.ref)})));
      if(route==='PATCH /api/bookings'){
        if(!statuses.includes(body.status)||typeof body.ref!=='string')return fail(400,'Invalid booking or status');
        if(body.status==='Cancelled' && payment.locked(body.ref))return fail(409,'Sync or cancel the active payment link first.');
        const result=db.prepare('UPDATE bookings SET status=? WHERE ref=?').run(body.status,body.ref);
        return result.changes?send(200,{ok:true}):fail(404,'Booking not found');
      }
      if(route==='PUT /api/prices'){
        const rates=cleanRates(body.rates);
        if(!rates||!Number.isInteger(body.version))return fail(400,'Enter whole rupee amounts from 1 to 100,000.');
        const result=db.prepare('UPDATE prices SET rates=?,version=version+1 WHERE id=1 AND version=?').run(JSON.stringify(rates),body.version);
        return result.changes?send(200,pricing()):fail(409,'Another edit was saved. Reload before editing again.');
      }
      fail(404,'Not found');
    } catch(err){console.error('Battle Grid API:',err.code);fail(500,'Could not save or load data. Please try again.');}
  };
  api.close=()=>{
    clearInterval(heartbeat);
    for(const response of streams.keys())response.end();
    db.close();
  };
  return api;
}
