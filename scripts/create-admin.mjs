import pg from 'pg';
import {hashPassword} from '../lib/password.mjs';
const email=process.argv[2]?.trim().toLowerCase();
if(!email||!/^\S+@\S+\.\S+$/.test(email))throw Error('Supply administrator email');
let password='';
for await(const chunk of process.stdin){password+=chunk;if(password.length>1024)throw Error('Input too long');}
password=password.replace(/\r?\n$/,'');
const hash=await hashPassword(password);
const client=new pg.Client();await client.connect();
try{await client.query('INSERT INTO admin_accounts(email,password_hash) VALUES($1,$2)',[email,hash]);console.log('Administrator created. The first sign-in enrolls TOTP.');}finally{await client.end();}
