import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {randomUUID} from 'node:crypto';
test('overlapping bookings rejected by PostgreSQL', {skip:process.env.TEST_DATABASE!=='1'}, async()=>{
 const c=new pg.Client();await c.connect();
 try{
 await c.query('BEGIN');
 const r=(await c.query("INSERT INTO resources(name) VALUES('Test') RETURNING id")).rows[0].id;
 const s=(await c.query("INSERT INTO services(name,duration_minutes,price_cents) VALUES('Test',60,0) RETURNING id")).rows[0].id;
 const insert=(start,end)=>c.query("INSERT INTO appointments(resource_id,service_id,starts_at,ends_at,occupied,contact_name,contact_email,idempotency_key) VALUES($1,$2,$3,$4,tstzrange($3,$4,'[)'),'Test','test@example.invalid',$5)",[r,s,start,end,randomUUID()]);
 await insert('2030-01-01T10:00Z','2030-01-01T11:00Z');
 await assert.rejects(insert('2030-01-01T10:30Z','2030-01-01T11:30Z'),{code:'23P01'});
 }finally{await c.query('ROLLBACK');await c.end();}
});
