import {scrypt,randomBytes,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
const opts={N:32768,r:8,p:3,maxmem:64*1024*1024};
export async function hashPassword(password){
 if(typeof password!=='string'||password.length<16||password.length>256)throw Error('Password must contain 16–256 characters');
 const salt=randomBytes(16);
 const key=await derive(password,salt,64,opts);
 return 'scrypt:'+salt.toString('hex')+':'+key.toString('hex');
}
export async function verifyPassword(password,encoded){
 if(typeof password!=='string'||password.length>256||!/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(encoded))return false;
 const [,salt,hash]=encoded.split(':');
 const key=await derive(password,Buffer.from(salt,'hex'),64,opts);
 return timingSafeEqual(key,Buffer.from(hash,'hex'));
}
