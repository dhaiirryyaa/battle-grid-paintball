import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { join } from 'node:path';
import { slotTime } from '../src/booking.js';

export function paymentConfig(dir) {
  let local={};
  try { local=parseEnv(readFileSync(join(dir,'razorpay.env'),'utf8')); }
  catch(e){ if(e.code!=='ENOENT')throw e; }
  const {RAZORPAY_KEY_ID:key,RAZORPAY_KEY_SECRET:secret,RAZORPAY_WEBHOOK_SECRET:webhook}={...local,...process.env};
  const upiId=process.env.BATTLE_GRID_UPI_ID ?? 'whydhairya@fam';
  const payee=process.env.BATTLE_GRID_UPI_NAME || (upiId==='whydhairya@fam'?'BattleGridPaintball':upiId);
  return {key,secret,webhook,upiId,payee};
}

export function payments(db,{key,secret,webhook,transport=fetch},ops){
  const mode=secret && key?.match(/^rzp_(test|live)_\w+$/)?.[1] || null;
  db.exec(`CREATE TABLE IF NOT EXISTS payment_links(
    ref TEXT, mode TEXT, id TEXT UNIQUE, url TEXT, state TEXT, PRIMARY KEY(ref,mode)
  )`);
  const find=db.prepare('SELECT * FROM payment_links WHERE ref=? AND mode=?');
  const booking=db.prepare('SELECT * FROM bookings WHERE ref=?');
  const pending=new Set();
  function describe(ref){
    const link=find.get(ref,mode);
    return {mode,state:link?.state,url:link?.state==='created'?link.url:undefined,id:link?.id};
  }
  function save(b,p,transaction){
    const existing=find.get(b.ref,mode);
    if(!p || !/^plink_[a-zA-Z0-9]+$/.test(p.id) || (existing && existing.id!==p.id) ||
       p.reference_id!==b.ref || p.currency!=='INR' || p.amount!==b.total*100 ||
       !['created','paid','expired','cancelled'].includes(p.status) ||
       (p.status==='paid' && p.amount_paid!==p.amount) ||
       (p.status==='created' && !/^https:\/\//.test(p.short_url)))throw Error('Payment mismatch');
    if(existing && existing.state!=='created' && p.status!=='paid')return;
    db.prepare(`INSERT INTO payment_links VALUES(?,?,?,?,?)
      ON CONFLICT(ref,mode) DO UPDATE SET state=excluded.state`)
      .run(b.ref,mode,p.id,p.short_url||null,p.status);
    if(p.status==='paid'){
      const id=transaction||p.payments?.find(x=>x.status==='captured' && x.amount===p.amount)?.payment_id;
      ops.settle(b.ref,id);
    }else db.prepare('UPDATE bookings SET holdUntil=? WHERE ref=?').run(p.status==='created'?(p.expire_by||0)*1000:0,b.ref);
  }
  async function call(suffix,body){
    const response=await transport('https://api.razorpay.com/v1/payment_links'+suffix,{
      method:body?'POST':'GET',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'},
      body:JSON.stringify(body)
    });
    if(!response.ok)throw Error('Razorpay unavailable');
    return response.json();
  }
  async function action({ref,action},send,fail){
    if(!mode)return fail(503,'Set up Razorpay on the server first.');
    const b=typeof ref==='string' && booking.get(ref);
    if(!b || !['create','sync','cancel'].includes(action))return fail(400,'Invalid payment request.');
    if(pending.has(ref))return fail(409,'Payment update in progress.');
    pending.add(ref);
    try{
      const link=find.get(ref,mode);
      if(action==='create' && !link){
        if(ops.taken(b))return fail(409,'This slot is no longer available.');
        const visit=Math.floor(slotTime(b.date,b.slot)/1000);
        const now=Math.floor(Date.now()/1000);
        if(b.status==='Cancelled'||visit<=now+960)return fail(409,'Payment requires an active slot at least 16 minutes before play.');
        // A stable, unique reference also protects retries after a lost response.
        const data=await call('',{amount:b.total*100,currency:'INR',reference_id:ref,
          description:'Battle Grid Paintball '+ref+' | '+b.date+' '+b.slot+' IST | '+b.squadSize+' players',
          expire_by:Math.min(visit,now+1200),accept_partial:false,
          notify:{sms:false,email:false},reminder_enable:false});
        save(b,data);
      }else if(link){
        const cancel=action==='cancel' && link.state==='created';
        save(b,await call('/'+link.id+(cancel?'/cancel':''),cancel?{}:undefined));
      }else if(action==='sync'){
        const result=await call('?reference_id='+encodeURIComponent(ref));
        const found=result.payment_links?.find(p=>p.reference_id===ref);
        if(!found)return fail(404,'No matching link found on Razorpay.');
        save(b,found);
      }else return fail(409,'No active link.');
      return send(200,describe(ref));
    }catch{return fail(502,'Could not verify the link. Check Razorpay and sync before retrying.')}
    finally{pending.delete(ref)}
  }
  function signed(raw,signature){
    if(!mode || !webhook || !/^[a-f0-9]{64}$/.test(signature))return false;
    return timingSafeEqual(createHmac('sha256',webhook).update(raw).digest(),Buffer.from(signature,'hex'));
  }
  function receive(body){
    const p=body.payload?.payment_link?.entity;
    if(!p || typeof p.reference_id!=='string' || !['payment_link.paid','payment_link.expired','payment_link.cancelled'].includes(body.event))return;
    const link=find.get(p.reference_id,mode);
    if(link && link.id===p.id && body.event==='payment_link.'+p.status)save(booking.get(link.ref),p,body.payload.payment?.entity?.id);
  }
  return {mode,describe,action,signed,receive,locked:ref=>pending.has(ref)||describe(ref).state==='created'};
}
