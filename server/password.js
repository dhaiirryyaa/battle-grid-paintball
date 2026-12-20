import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const derive=promisify(scrypt);
const options={N:32768,r:8,p:3,maxmem:64*1024*1024};

export function ownerPassword(db,dir){
  const file=join(dir,'temporary-password.txt');
  db.exec('CREATE TABLE IF NOT EXISTS owner_login (id INTEGER PRIMARY KEY, salt BLOB, hash BLOB, temporary INTEGER)');
  const read=db.prepare('SELECT * FROM owner_login WHERE id=1');
  if(!read.get()){
    const password=randomBytes(15).toString('base64url');
    const salt=randomBytes(16);
    const hash=scryptSync(password,salt,64,options);
    writeFileSync(file,password+'\n',{flag:'wx',mode:0o600});
    db.prepare('INSERT INTO owner_login VALUES (1,?,?,1)').run(salt,hash);
  }
  async function verify(password){
    if(typeof password!=='string'||!password||password.length>256)return null;
    const record=read.get();
    const hash=await derive(password,record.salt,64,options);
    return timingSafeEqual(hash,record.hash) && timingSafeEqual(hash,read.get().hash) ? record : null;
  }
  async function change(record,password){
    const salt=randomBytes(16);
    const hash=await derive(password,salt,64,options);
    const result=db.prepare('UPDATE owner_login SET salt=?,hash=?,temporary=0 WHERE id=1 AND hash=?').run(salt,hash,record.hash);
    if(!result.changes)return false;
    if(record.temporary){
      try{unlinkSync(file)}catch(e){if(e.code!=='ENOENT')console.warn('Remove the expired temporary password file manually.')}
    }
    return true;
  }
  return {verify,change,temporary:()=>Boolean(read.get().temporary)};
}
