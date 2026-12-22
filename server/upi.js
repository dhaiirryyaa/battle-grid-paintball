export function upiPayment(db,config,razorpay){
  db.exec(`CREATE TABLE IF NOT EXISTS upi_receipts(
    ref TEXT PRIMARY KEY REFERENCES bookings(ref), amount INTEGER NOT NULL, received TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checkout_settings(
    id INTEGER PRIMARY KEY, upiId TEXT, payee TEXT, url TEXT, version INTEGER
  );
  CREATE TABLE IF NOT EXISTS checkout_destinations(
    ref TEXT PRIMARY KEY REFERENCES bookings(ref), upiId TEXT, payee TEXT, url TEXT
  )`);
  const receipt=db.prepare('SELECT amount,received FROM upi_receipts WHERE ref=?');
  const record=db.prepare('INSERT OR IGNORE INTO upi_receipts VALUES(?,?,?)');
  const current=()=>db.prepare('SELECT upiId,payee,url,version FROM checkout_settings WHERE id=1').get()||
    {upiId:config.upiId||'',payee:config.payee||config.upiId||'',url:'',version:0};
  function save(body,send,fail){
    if(!Number.isInteger(body.version)||body.version!==current().version)return fail(409,'Payment details changed. Reload before saving.');
    const clean=v=>typeof v==='string'?v.trim():'';
    const upiId=clean(body.upiId),payee=clean(body.payee),url=clean(body.url);
    if(!/^[a-z0-9._-]{2,128}@[a-z0-9.-]{2,64}$/i.test(upiId)||!payee||payee.length>80||/[\x00-\x1f]/.test(payee))
      return fail(400,'Enter a valid UPI ID and payee name.');
    if(url){
      let target;
      try{target=new URL(url)}catch{}
      if(!/^https:\/\/[^/?#{}]+(?:[/?#]|$)/i.test(url)||!target||target.protocol!=='https:'||!target.hostname.includes('.')||target.username||target.password||url.length>1000||/[\s\\]/.test(url))
        return fail(400,'Enter an HTTPS payment link without login details.');
    }
    db.prepare('INSERT OR REPLACE INTO checkout_settings VALUES(1,?,?,?,?)').run(upiId,payee,url,body.version+1);
    return send(200,current());
  }
  function describe(ref){
    const paid=receipt.get(ref);
    if(paid)return {mode:'upi',state:'paid',received:paid.received};
    const existing=razorpay.describe(ref);
    if(!current().upiId || existing.state)return existing;
    return {mode:'upi',state:'unverified'};
  }
  function details(booking){
    const {ref,total}=booking;
    const settings=current();
    // Keep an issued QR on the same recipient during its payment window.
    if(booking.holdUntil<=Date.now()){
      db.prepare('DELETE FROM checkout_destinations WHERE ref=?').run(ref);
    }
    db.prepare('INSERT OR IGNORE INTO checkout_destinations VALUES(?,?,?,?)').run(ref,settings.upiId,settings.payee,settings.url);
    const destination=db.prepare('SELECT * FROM checkout_destinations WHERE ref=?').get(ref);
    const fields={pa:destination.upiId,pn:destination.payee,tr:ref,tn:'Battle Grid '+ref,am:total.toFixed(2),cu:'INR'};
    const query=Object.entries(fields).map(([key,value])=>key+'='+encodeURIComponent(value)).join('&');
    const url=destination.url.replaceAll('{amount}',total.toFixed(2)).replaceAll('{ref}',encodeURIComponent(ref));
    return {id:fields.pa,name:fields.pn,uri:'upi://pay?'+query,url};
  }
  function confirm(ref){
    if(typeof ref!=='string'||describe(ref).mode!=='upi')return false;
    const b=db.prepare('SELECT total FROM bookings WHERE ref=?').get(ref);
    if(!b)return false;
    record.run(ref,b.total,new Date().toISOString());
    return true;
  }
  function destination(ref){
    return db.prepare('SELECT upiId,url FROM checkout_destinations WHERE ref=?').get(ref);
  }
  return {describe,details,confirm,current,save,destination};
}
