export function upiPayment(db,config,razorpay){
  db.exec(`CREATE TABLE IF NOT EXISTS upi_receipts(
    ref TEXT PRIMARY KEY REFERENCES bookings(ref), amount INTEGER NOT NULL, received TEXT NOT NULL
  )`);
  const receipt=db.prepare('SELECT amount,received FROM upi_receipts WHERE ref=?');
  const record=db.prepare('INSERT OR IGNORE INTO upi_receipts VALUES(?,?,?)');
  function describe(ref){
    const paid=receipt.get(ref);
    if(paid)return {mode:'upi',state:'paid',received:paid.received};
    const existing=razorpay.describe(ref);
    if(!config.upiId || existing.state)return existing;
    return {mode:'upi',state:'unverified'};
  }
  function details(booking){
    const {ref,total}=booking;
    const fields={pa:config.upiId,pn:config.payee||config.upiId,tr:ref,tn:'Battle Grid '+ref,am:total.toFixed(2),cu:'INR'};
    const query=Object.entries(fields).map(([key,value])=>key+'='+encodeURIComponent(value)).join('&');
    return {id:fields.pa,name:fields.pn,uri:'upi://pay?'+query};
  }
  function confirm(ref){
    if(typeof ref!=='string'||describe(ref).mode!=='upi')return false;
    const b=db.prepare('SELECT total FROM bookings WHERE ref=?').get(ref);
    if(!b)return false;
    record.run(ref,b.total,new Date().toISOString());
    return true;
  }
  return {describe,details,confirm};
}
