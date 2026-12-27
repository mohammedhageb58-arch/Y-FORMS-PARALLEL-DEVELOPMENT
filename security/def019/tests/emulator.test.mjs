// Firebase Emulator security tests (positive AND negative). STATUS: WRITTEN, NOT EXECUTED in the authoring environment (no Firebase CLI/emulator, no network).
// Independent verifier: run with `firebase emulators:exec --only database "node --test tests/emulator.test.mjs"` (see DEPLOYMENT_AND_VERIFICATION.md).
import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {ref,get,set,remove,serverTimestamp} from 'firebase/database';
const require=createRequire(import.meta.url);const {cases,seed}=require('./cases.js');
const rules=fs.readFileSync(new URL('../database.rules.json',import.meta.url),'utf8');
let env;before(async()=>{env=await initializeTestEnvironment({projectId:'demo-yforms-rules-test',database:{rules,host:'127.0.0.1',port:9000}});
 await env.withSecurityRulesDisabled(async c=>{await set(ref(c.database(),'/'),seed())})});
after(async()=>{await env.cleanup()});
const sub=(v)=>JSON.parse(JSON.stringify(v),(k,x)=>x==='NOW'?'__TS__':x);
const stamp=v=>{if(v===null||typeof v!=='object')return v;const o={};for(const k of Object.keys(v))o[k]=v[k]==='NOW'?serverTimestamp():stamp(v[k]);return o};
for(const c of cases){test(c.name,async()=>{
 await env.withSecurityRulesDisabled(async x=>{await set(ref(x.database(),'/'),seed())});// reset state per case
 const ctx=c.actor?env.authenticatedContext(c.actor.uid,c.actor.role?{role:c.actor.role}:{}):env.unauthenticatedContext();const r=ref(ctx.database(),c.path);
 const op=c.op==='read'?get(r):(c.data===null?remove(r):set(r,stamp(c.data)));
 await (c.expect?assertSucceeds(op):assertFails(op))})}
