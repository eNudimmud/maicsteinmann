import pg from 'pg';
import {randomBytes,createHash} from 'node:crypto';
const pool=new pg.Pool({max:5});
const digest=value=>createHash('sha256').update(value).digest();
export async function createSession(adminId){
 const token=randomBytes(32).toString('base64url');
 await pool.query("INSERT INTO admin_sessions(token_hash,admin_id,expires_at) SELECT $1,id,now()+interval '8 hours' FROM admin_accounts WHERE id=$2 AND enabled",[digest(token),adminId]);
 return token;
}
export async function getSession(token){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
 const r=await pool.query("SELECT a.id,a.email FROM admin_sessions s JOIN admin_accounts a ON a.id=s.admin_id WHERE s.token_hash=$1 AND s.expires_at>now() AND a.enabled",[digest(token)]);
 return r.rows[0]??null;
}
export async function revokeSession(token){
 if(typeof token==='string'&&/^[A-Za-z0-9_-]{43}$/.test(token))await pool.query('DELETE FROM admin_sessions WHERE token_hash=$1',[digest(token)]);
}
