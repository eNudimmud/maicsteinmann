import pg from 'pg';
import {readdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const client=new pg.Client();
await client.connect();
try {
 await client.query("SELECT pg_advisory_lock(82910421)");
 await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
 for(const name of (await readdir('db/migrations')).filter(x=>/^\d+.*\.sql$/.test(x)).sort()){
  const raw=await readFile('db/migrations/'+name,'utf8');
  const checksum=createHash('sha256').update(raw).digest('hex');
  const existing=await client.query('SELECT checksum FROM schema_migrations WHERE name=$1',[name]);
  if(existing.rowCount){if(existing.rows[0].checksum!==checksum)throw Error('Migration changed: '+name);continue;}
  const sql=raw.trim().replace(/^BEGIN;\s*/i,'').replace(/COMMIT;\s*$/i,'');
  await client.query('BEGIN');
  try{await client.query(sql);await client.query('INSERT INTO schema_migrations(name,checksum) VALUES($1,$2)',[name,checksum]);await client.query('COMMIT');console.log('Applied',name);}
  catch(e){await client.query('ROLLBACK');throw e;}
 }
}finally{await client.end();}
