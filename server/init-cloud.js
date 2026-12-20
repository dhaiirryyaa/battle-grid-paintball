import { put } from '@vercel/blob';
import { readFileSync,existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createApi } from './api.js';

const dir=join(homedir(),'.battle-grid','production');
const file=join(dir,'arena.sqlite');
if(!existsSync(file)) createApi(dir,{}).close();
await put('private/arena.sqlite',readFileSync(file),{
  access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/octet-stream'
});
console.log('Initialized private store. Initial password file:',join(dir,'temporary-password.txt'));
