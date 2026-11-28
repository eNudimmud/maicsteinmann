import test from 'node:test';
import assert from 'node:assert/strict';
import {hashPassword,verifyPassword} from '../lib/password.mjs';
test('password hashing uses random salts and verifies credentials',async()=>{
 const p='a long test password only';
 const a=await hashPassword(p),b=await hashPassword(p);
 assert.notEqual(a,b);
 assert.equal(await verifyPassword(p,a),true);
 assert.equal(await verifyPassword('wrong',a),false);
 assert.equal(await verifyPassword(p,'invalid'),false);
 await assert.rejects(hashPassword('short'));
});
