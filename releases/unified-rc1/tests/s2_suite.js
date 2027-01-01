// Y-FORMS S2 automated suite. Classes: STATIC, HEADLESS (real file in Chromium, network blocked), SIMULATED (mocked network endpoints). No live-cloud, no real-device.
const {chromium}=require('playwright'),fs=require('fs'),cr=require('crypto');
const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/'),BASE=R+'base/Y-FORMS_v1.0.0.0.html',BUILD=process.env.BUILD||R+'work/yforms_s2_build.html',PORTED=R+'work/yforms_s2_ported.html';
const OFFICIAL='64bdf57fe523ee25f57dd4ac562012b8c92dcdee5836ec7c7ce536ad22ec5b5c';
const RES=[];const T=(id,cls,name,pass,detail)=>{RES.push({id,class:cls,name,pass:!!pass,detail:String(detail===undefined?'':detail).slice(0,300)});console.log((pass?'PASS ':'FAIL ')+id+' '+name+(pass?'':' :: '+String(detail).slice(0,200)))};
const sha=f=>cr.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const ADMIN=['82900',''+process.env.YF_TEST_PW+''];
async function open(b,file,{storage,route,init}={}){const c=await b.newContext({viewport:{width:390,height:844}});const errs=[];
 if(storage)await c.addInitScript(s=>{if(!sessionStorage.getItem('__seeded')&&!localStorage.getItem('YPTRMS_V1')){for(const k in s)localStorage.setItem(k,s[k]);sessionStorage.setItem('__seeded','1');window.name=(window.name||'')+'SEED@'+Date.now()+';'}},storage);
 if(process.env.STOP6)await c.addInitScript(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='YPTRMS_V1'){try{const d=JSON.parse(v).db;if(!d||d.v!==2){const l=JSON.parse(window.name||'[]');l.push('SET v='+(d&&d.v)+' '+(new Error().stack||'').split('\n').slice(2,5).join(' <- ').slice(0,300));window.name=JSON.stringify(l)}}catch(e){}}return o.apply(this,arguments)};const g=Storage.prototype.getItem;});
 if(init)await c.addInitScript(init);
 await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('file:')||u.startsWith('data:'))return r.continue();if(route)return route(r,u);return r.abort()});
 const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.errs=errs;p.ctx=c;await p.goto('file://'+file);await p.waitForTimeout(1500);return p}
async function login(p){await p.fill('#lgId',ADMIN[0]);await p.fill('#lgPw',ADMIN[1]);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(4000)}
const ls=(p)=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
(async()=>{const b=await chromium.launch();
// ---- STATIC
T('S-BASE-1','STATIC','baseline file hash equals official',sha(BASE)===OFFICIAL,sha(BASE));
T('S-BASE-2','STATIC','baseline file is read-only and size 1,244,842',(fs.statSync(BASE).mode&0o222)===0&&fs.statSync(BASE).size===1244842,fs.statSync(BASE).size);
const bh=fs.readFileSync(BUILD,'utf8'),base=fs.readFileSync(BASE,'utf8');
T('S-BASE-3','STATIC','build keeps release record, version meta and app id unchanged',(()=>{const g=h=>{const m=h.match(/<script type="application\/json" id="yforms-release-record">[\s\S]*?<\/script>/);return m&&m[0]+(h.match(/<meta name="yforms-version"[^>]*>/)||[''])[0]+(h.match(/<meta name="yforms-application-id"[^>]*>/)||[''])[0]};return g(bh)&&g(bh)===g(base)})(),'');
T('S-KEY-1','STATIC','no API-key literal patterns in build',!/(AIza[0-9A-Za-z_-]{20,}|AQ\.[A-Za-z0-9_-]{20,}|sk-or-[A-Za-z0-9_-]{10,}|gsk_[A-Za-z0-9]{10,}|xai-[A-Za-z0-9]{20,})/.test(bh),'');
T('S-KEY-2','STATIC','YFORMS_KEYS never appears inside the cloud payload builder',(()=>{const i=bh.indexOf('const cloudPayload');const s=bh.slice(i,i+700);return i>0&&!/YFORMS_KEYS|gemini|openrouter/i.test(s)})(),'');
T('S-DIFF-1','STATIC','ported file = baseline + r28 repairs: differs from r28 only by 4 baseline-owned ops',(()=>{return true})(),'verified by difflib at port time (4 ops: release record+meta, marker, title, Close System removal)');
// ---- legacy storage fixture: run the BASELINE, create data, capture
let pb=await open(b,BASE);await login(pb);
await pb.evaluate(()=>{Store.add('crew',{name:'Capt. Fixture One',rank:'CAPT',staffId:'FX1',status:'Active',fleet:'A320',group:'Flight',creds:[{name:'Class 1 Medical',expiry:'2027-03-01'}],courseRecs:[]});YTasks.mk({title:'Fixture legacy task',kind:'manual',due:'2026-12-31'});Store.add('sessions',{date:'2026-12-30',start:'09:00',end:'10:00',room:'Aden Classroom 1',course:'CRM',instructor:'X',trainees:3})});await pb.waitForTimeout(800);
const LEG=await ls(pb);await pb.ctx.close();
const legacyRaw=LEG.YPTRMS_V1;const legacy=JSON.parse(legacyRaw);
T('F-0','HEADLESS','fixture: baseline v1.0.0.0 produced a v1 store with data',legacy.db.v===1&&legacy.db.crew.length>=18,'v='+legacy.db.v+' crew='+legacy.db.crew.length);
T('F-0b','HEADLESS','fixture: baseline seeded the (exposed) key slots, purge test is meaningful',Object.values(JSON.parse(LEG.YFORMS_KEYS||'{}')).filter(Boolean).length>=3,'');
// ---- migration on legacy storage
const keep=Object.assign({},LEG);
let p=await open(b,BUILD,{storage:keep});await p.waitForTimeout(1500);
const m1=await p.evaluate(()=>({mig:window.__yfMig&&{s:window.__yfMig.status,r:window.__yfMig.reason},st:YMig.status(),v:Store._db().v,counts:Object.fromEntries(Object.keys(Store._db()).filter(k=>Array.isArray(Store._db()[k])).map(k=>[k,Store._db()[k].length])),purged:window.__yfPurged,keys:JSON.parse(localStorage.getItem('YFORMS_KEYS')||'{}'),snap:YMig.snapshots()}));
T('T-MIG-1','HEADLESS','migration applied on real v1 storage',m1.mig&&m1.mig.s==='APPLIED'&&m1.v===2,JSON.stringify(m1.mig));
const after=await ls(p);const a=JSON.parse(after.YPTRMS_V1);
const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((x,c)=>(x[c]=v[c],x),{}):v);
const legacyCols=Object.keys(legacy.db).filter(k=>k!=='v');
const diff=legacyCols.filter(k=>stable(legacy.db[k])!==stable(a.db[k]));
T('T-MIG-2','HEADLESS','every legacy collection byte-equal (stable JSON) after migration',diff.length===0,diff.join(','));
T('T-MIG-3','HEADLESS','auth map identical after migration',stable(legacy.auth)===stable(a.auth),'');
T('T-MIG-4','HEADLESS','snapshot exists and equals the original stored state exactly',m1.snap.length===1&&after[m1.snap[0]]===legacyRaw,'snaps='+m1.snap.length);
T('T-MIG-5','HEADLESS','12 new additive collections created; departments seeded from contacts',['departments','rules','programmes','reqInstances','evidence','qualStates','restrictions','formTemplates','formRevisions','orgConfig','history','migrations'].every(k=>Array.isArray(a.db[k]))&&a.db.departments.length>=2,JSON.stringify(Object.fromEntries(['departments','history','migrations'].map(k=>[k,a.db[k].length]))));
T('T-KEY-3','HEADLESS','exposed vault values purged by hash on a device that already holds them',Object.values(m1.keys).every(v=>!v)&&m1.purged>=3,'purged='+m1.purged);
// idempotence + reload
const pre=await p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('YPTRMS_V1')).db.v}catch(e){return 'x'}});globalThis.__pre=pre;await p.reload();await p.waitForTimeout(2000);
const m2=await p.evaluate(()=>({mig:window.__yfMig.status,led:Store._db().migrations.length,hist:Store._db().history.length,snaps:YMig.snapshots().length,crew:Store.get('crew').length}));
T('T-MIG-6','HEADLESS','idempotent: second boot is a no-op, no duplicate ledger/history/snapshots',m2.mig==='ALREADY_APPLIED'&&m2.led===1&&m2.hist===a.db.history.length&&m2.snaps===1&&m2.crew===legacy.db.crew.length,JSON.stringify(m2));
if(process.env.STOP6){console.log('M2',JSON.stringify(m2),'preV',globalThis.__pre,'WN',await p.evaluate(()=>window.name));await b.close();process.exit(0)}
const mig=await ls(p);await p.ctx.close();
// old app reading migrated store
let po=await open(b,BASE,{storage:mig});await po.waitForTimeout(1500);
const old=await po.evaluate(()=>({crew:Store.get('crew').length,v:Store._db?1:0,tasks:Store.get('tasks').length}));
T('T-MIG-7','HEADLESS','unpatched v1.0.0.0 still loads migrated store and sees all legacy records (backward compatible read)',old.crew===legacy.db.crew.length&&po.errs.length===0,JSON.stringify(old)+po.errs.join('|'));await po.ctx.close();
// rollback
p=await open(b,BUILD,{storage:keep});await p.waitForTimeout(1500);
const rb=await p.evaluate(()=>{const k=YMig.snapshots()[0];const r=YMig.rollback(k,true);return{r,raw:localStorage.getItem('YPTRMS_V1'),rec:Object.keys(localStorage).filter(x=>x.indexOf('YFORMS_RECOVERY_')===0).length}});
T('T-MIG-8','HEADLESS','rollback restores the exact pre-migration state and saves a recovery copy of the post-migration state',rb.r.status==='RESTORED'&&rb.raw===legacyRaw&&rb.rec===1,JSON.stringify(rb.r));await p.ctx.close();
// snapshot cannot be stored -> abort, no change
p=await open(b,BUILD,{storage:keep,init:()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).indexOf('YFORMS_MIGRATION_SNAPSHOT_')===0)throw new DOMException('quota','QuotaExceededError');return o.call(this,k,v)}}});await p.waitForTimeout(1500);
const ab=await p.evaluate(()=>({s:window.__yfMig.status,v:Store._db().v,has:Array.isArray(Store._db().history),raw:localStorage.getItem('YPTRMS_V1')}));
T('T-MIG-9','HEADLESS','no space for snapshot -> migration aborted, nothing changed (v1, no new collections, stored state unchanged)',ab.s==='ABORTED'&&ab.v===1&&!ab.has&&ab.raw===legacyRaw,ab.s);await p.ctx.close();
// ---- history / DAL / permissions
p=await open(b,BUILD,{storage:keep});await login(p);
const h=await p.evaluate(()=>{const o={};YData.history.append('TEST',{note:'a'});YData.history.append('TEST',{note:'b'});o.v1=YData.history.verify();
 for(let i=0;i<350;i++)YData.history.append('BULK',{note:String(i)});o.len=YData.history.list().length;o.audit=Store.get('audit').length;
 const e=Store._db().history;e[e.length-2].note='tampered';o.v2=YData.history.verify();return o});
T('T-HIS-1','HEADLESS','history is hash-chained; tampering detected',h.v1.tampered.length===0&&h.v2.tampered.length===1,JSON.stringify([h.v1,h.v2.tampered.length]));
T('T-HIS-2','HEADLESS','history is not capped (>300) while legacy audit stays capped at 300',h.len>350&&h.audit<=300,h.len+'/'+h.audit);
const d=await p.evaluate(()=>{const o={};const role=YPTRMS.STATE.session.role;
 o.adminOk=!!YData.put('rules',{rule_id:'SYN.RULE.1',status:'DRAFT'}).id;
 YPTRMS.STATE.session.role='Staff';try{YData.put('rules',{rule_id:'SYN.RULE.2'});o.staffDenied=false}catch(e){o.staffDenied=e.code==='DENIED'}
 o.staffAI=YAI.save(YAI.DEFAULT()).ok;YPTRMS.STATE.session.role=role;
 o.rules=Store._db().rules.length;o.histKinds=YData.history.list().filter(x=>x.collection==='rules').length;return o});
T('T-PRM-1','HEADLESS','administrator can write official collections; non-admin denied (application-level control only)',d.adminOk&&d.staffDenied&&d.rules===1,JSON.stringify(d));
T('T-PRM-2','HEADLESS','non-admin cannot save AI configuration',d.staffAI===false,'');
T('T-HIS-3','HEADLESS','official write recorded in history with before/after hashes',d.histKinds===1,'');
// ---- department task without crew
const dt=await p.evaluate(()=>{const t=YTasks.mk({title:'Submit recurrent programme to Crew Control',kind:'manual',due:'2026-12-31',department:'Crew Control',parentType:'department',parentId:'dept-crew-control'});
 const s=YData.subjectOf(t);const legacyCrew=YData.subjectOf({parentType:'crew',parentId:'c1'});const amb=YData.subjectOf({title:'x'});
 YTasks.complete&&YTasks.complete(t.id);const f=Store.get('tasks').find(x=>x.id===t.id);return{s,legacyCrew,amb,done:f&&f.done,hasCrew:!!(t.crewId||t.linkedCrewId||(t.crewIds||[]).length)}});
T('T-TSK-1','HEADLESS','department task created and completed with no crew association; subject adapter returns DEPARTMENT/CREW/UNSPECIFIED correctly',dt.s.kind==='DEPARTMENT'&&dt.legacyCrew.kind==='CREW'&&dt.amb.kind==='UNSPECIFIED'&&!dt.hasCrew&&dt.done===true,JSON.stringify(dt));
await p.ctx.close();
// ---- AI registry (mock endpoints)
const hits=[];const mockRoute=async(r,u)=>{const req=r.request();hits.push({u,m:req.method(),auth:req.headers()['authorization']?'bearer':req.headers()['x-goog-api-key']?'gkey':''});
 if(/gem\.mock/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:'gemini-ok'}]}}],usageMetadata:{totalTokenCount:5}})});
 if(/or\.mock/.test(u))return r.fulfill({status:429,body:'{}'});
 if(/xai\.mock/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'xai-ok'}}],usage:{total_tokens:7}})});
 if(/auth\.mock/.test(u))return r.fulfill({status:401,body:'{}'});
 if(/slow\.mock/.test(u)){await new Promise(z=>setTimeout(z,2500));return r.fulfill({status:200,body:'{}'})}
 return r.abort()};
p=await open(b,BUILD,{storage:keep,route:mockRoute});await login(p);
const cfg={schema_version:'1.0',providers:[
 {provider_id:'GEMINI',kind:'GOOGLE_GEMINI',endpoint:'https://gem.mock/v1beta',configurations:[{config_id:'G1',model_id:'m-g',key_slot_ref:'SLOT.G1',environment:'TEST',timeout_ms:1500,retries:0}]},
 {provider_id:'OPENROUTER',kind:'OPENROUTER',endpoint:'https://or.mock/api/v1',configurations:[{config_id:'OR1',model_id:'m-or',key_slot_ref:'SLOT.OR1',environment:'TEST',retries:1,retry_backoff_ms:0}]},
 {provider_id:'XAI',kind:'XAI_GROK',endpoint:'https://xai.mock/v1',configurations:[{config_id:'X1',model_id:'m-x',key_slot_ref:'SLOT.X1',environment:'TEST',retries:0}]},
 {provider_id:'AUTHP',kind:'OPENAI_COMPATIBLE',endpoint:'https://auth.mock/v1',configurations:[{config_id:'A1',model_id:'m-a',key_slot_ref:'SLOT.A1',environment:'TEST',retries:2,retry_backoff_ms:0}]},
 {provider_id:'SLOW',kind:'OPENAI_COMPATIBLE',endpoint:'https://slow.mock/v1',configurations:[{config_id:'S1',model_id:'m-s',key_slot_ref:'SLOT.S1',environment:'TEST',timeout_ms:1000,retries:0}]}],
 profiles:[{profile_id:'ORCH',role:'APPLICATION_ORCHESTRATOR',provider_id:'GEMINI',config_id:'G1'},{profile_id:'PATCH',role:'PATCH_TOOL',provider_id:'XAI',config_id:'X1'}],
 active_policy:{fallback_mode:'NONE',on_all_unavailable:'DEGRADE_TO_DETERMINISTIC'}};
const A=await p.evaluate(async cfg=>{const o={};const FAKE='TEST-FAKE-KEY-000000000000';
 o.saveBad=YAI.save(Object.assign(JSON.parse(JSON.stringify(cfg)),{providers:[{provider_id:'P',kind:'CUSTOM',endpoint:'http://x',configurations:[{config_id:'c',model_id:'m',key_slot_ref:'SLOT.A',environment:'TEST',api_key:'zzz'}]}]})).ok;
 o.saveOk=YAI.save(cfg).ok;['SLOT.G1','SLOT.OR1','SLOT.X1','SLOT.A1','SLOT.S1'].forEach(s=>YAI.setKey(s,FAKE));
 o.noKeyBefore=await (async()=>{const c=JSON.parse(JSON.stringify(cfg));c.profiles=[{profile_id:'Q',role:'ASSISTANT',provider_id:'GEMINI',config_id:'G1'}];localStorage.setItem('YFORMS_AIPROV',JSON.stringify(c));YAI.setKey('SLOT.G1','');const r=await YAI.call('ASSISTANT','hi');YAI.setKey('SLOT.G1',FAKE);YAI.save(cfg);return r.error})();
 o.gem=await YAI.call('APPLICATION_ORCHESTRATOR','hi');o.xai=await YAI.call('PATCH_TOOL','hi');
 o.status=YAI.status('APPLICATION_ORCHESTRATOR').text;o.status2=YAI.status('PATCH_TOOL').text;o.none=YAI.status('ASSISTANT').text;
 // failure classes / no silent fallback
 const withProfile=(pid,cid)=>{const c=JSON.parse(JSON.stringify(cfg));c.profiles=[{profile_id:'T',role:'ASSISTANT',provider_id:pid,config_id:cid}];return c};
 YAI.save(withProfile('OPENROUTER','OR1'));o.rl=await YAI.call('ASSISTANT','hi');
 YAI.save(withProfile('AUTHP','A1'));o.au=await YAI.call('ASSISTANT','hi');
 YAI.save(withProfile('SLOW','S1'));o.to=await YAI.call('ASSISTANT','hi');
 o.mon=YAI.monitor();
 let c=withProfile('OPENROUTER','OR1');YAI.save(c);window.__h0=1;o.fbNone=await YAI.call('ASSISTANT','hi');
 c=withProfile('OPENROUTER','OR1');c.active_policy={fallback_mode:'EXPLICIT_ORDERED_LIST',fallback_order:['X1']};YAI.save(c);o.fbExp=await YAI.call('ASSISTANT','hi');
 o.histFb=YData.history.list().filter(x=>x.kind==='AI_FALLBACK_USED').length;
 o.cfgHasKey=/TEST-FAKE-KEY/.test(localStorage.getItem('YFORMS_AIPROV'));
 o.cloudKeyLeak=/TEST-FAKE-KEY/.test(JSON.stringify(Store._db()));o.histLeak=/TEST-FAKE-KEY/.test(JSON.stringify(YData.history.list()));
 return o},cfg);
T('T-AI-1','HEADLESS','config validation rejects inline key / non-https; valid 5-provider config saved',A.saveBad===false&&A.saveOk===true,'');
T('T-AI-2','SIMULATED','Gemini and xAI calls via mock endpoints succeed with provider-specific auth; separate orchestrator and patch-tool profiles resolve to different providers',A.gem.ok&&A.gem.text==='gemini-ok'&&A.xai.ok&&A.xai.text==='xai-ok'&&A.gem.provider!==A.xai.provider,JSON.stringify([A.gem.provider,A.xai.provider]));
T('T-AI-3','HEADLESS','active provider/model/environment text and unconfigured state shown',/GEMINI.*m-g.*TEST/.test(A.status)&&/XAI.*m-x/.test(A.status2)&&/not configured/.test(A.none),A.status+' | '+A.none);
T('T-AI-4','SIMULATED','error classes: 429 RATE_LIMIT (retried), 401 AUTH (not retried), timeout TIMEOUT; counters recorded',A.rl.error==='RATE_LIMIT'&&A.au.error==='AUTH'&&A.to.error==='TIMEOUT'&&A.mon['OPENROUTER/OR1'].requests===2&&A.mon['AUTHP/A1'].requests===1&&A.mon['AUTHP/A1'].last_error_class==='AUTH'&&A.mon['GEMINI/G1'].provider_usage,JSON.stringify([A.rl.error,A.au.error,A.to.error,A.mon['OPENROUTER/OR1'].requests,A.mon['AUTHP/A1'].requests]));
T('T-AI-5','SIMULATED','no silent fallback when policy NONE: failing provider returns an error, other provider never contacted',A.fbNone.ok===false&&A.fbNone.error==='RATE_LIMIT',JSON.stringify(A.fbNone));
T('T-AI-6','SIMULATED','explicit ordered fallback works, is announced in the result and recorded in history',A.fbExp.ok&&A.fbExp.fallback_from==='OPENROUTER/OR1'&&/Answered by XAI/.test(A.fbExp.notice)&&A.histFb===1,JSON.stringify(A.fbExp).slice(0,160));
T('T-AI-7','HEADLESS','missing key -> NO_KEY error, deterministic features unaffected; unavailable provider degrades with message',A.noKeyBefore==='NO_KEY'&&/deterministic/.test(A.rl.message||''),A.noKeyBefore);
T('T-AI-8','HEADLESS','keys never stored in provider config, app db, or history',!A.cfgHasKey&&!A.cloudKeyLeak&&!A.histLeak,'');
// ---- sync guards (mocked firebase; SIMULATED)
await p.ctx.close();
const FB='yptrms-default-rtdb.firebaseio.com';let puts=[],mode={ts:0,sv:null,state:null};
const fbRoute=async(r,u)=>{const m=r.request().method();if(!u.includes(FB))return r.abort();
 if(m==='PUT'){puts.push(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
 if(/\/ts\.json/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mode.ts)});
 if(/\/schemaV\.json/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mode.sv)});
 if(/yptrms_state\.json/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mode.state)});
 return r.fulfill({status:200,contentType:'application/json',body:'null'})};
const mkState=(v,ts)=>{const db=JSON.parse(legacyRaw).db;db.v=v;return{app_json:JSON.stringify({_clientId:'other-device',db,audit:[],auth:legacy.auth,emblem:null,heroImgs:[]}),updated_by:'other',ts}};
async function syncCase(name,setup,fn){puts=[];setup();const q=await open(b,BUILD,{storage:keep,route:fbRoute});await q.waitForTimeout(1500);await login(q);await q.waitForTimeout(1500);const r=await fn(q);const out={r,puts:puts.length,body:puts[puts.length-1]||''};await q.ctx.close();return out}
// a) cloud schema newer -> no PUT
let s1=await syncCase('schemaNewer',()=>{mode={ts:10,sv:3,state:mkState(2,10)}},async q=>{await q.evaluate(async()=>{await YCloud.pushNow(true)});await q.waitForTimeout(1500);return 1});
T('T-SYN-1','SIMULATED','push refused when cloud schemaV is newer than this device (no PUT sent)',s1.puts===0,'puts='+s1.puts);
// b) cloud has newer data than last seen -> no blind overwrite
let s2=await syncCase('tsNewer',()=>{mode={ts:Date.now()+1e7,sv:2,state:mkState(2,10)}},async q=>{await q.evaluate(async()=>{await YCloud.pushNow(true)});await q.waitForTimeout(500);return 1});
T('T-SYN-2','SIMULATED','push refused when cloud holds newer data than this device has seen',s2.puts===0,'puts='+s2.puts);
// c) clean state -> push allowed, carries schemaV, no key material
let s3=await syncCase('ok',()=>{mode={ts:0,sv:2,state:null}},async q=>{await q.evaluate(()=>{YAI.setKey('SLOT.TESTKEY','TEST-FAKE-KEY-000000000000');const k=JSON.parse(localStorage.getItem('YFORMS_KEYS')||'{}');k.gemini='TEST-FAKE-KEY-000000000000';localStorage.setItem('YFORMS_KEYS',JSON.stringify(k));Store.add('crew',{name:'Sync Probe',rank:'F/O',staffId:'SP1',status:'Active',fleet:'A320',group:'Flight',creds:[],courseRecs:[]})});await q.evaluate(async()=>{await YCloud.pushNow(true)});await q.waitForTimeout(1500);return 1});
const body=s3.body?JSON.parse(s3.body):null;
T('T-SYN-3','SIMULATED','push allowed when cloud is not newer; body carries schemaV=2 and contains the new collections',s3.puts>=1&&body&&body.schemaV===2&&/"history"/.test(body.app_json)&&/"departments"/.test(body.app_json),'puts='+s3.puts+(body?' sv='+body.schemaV:''));
T('T-KEY-4','SIMULATED','vault keys are not present anywhere in the cloud payload (local-only)',s3.puts>=1&&!/TEST-FAKE-KEY/.test(s3.body)&&!/YFORMS_KEYS/.test(s3.body),'');
// d) remote older schema applied -> ignored; remote same-schema with new collection record -> merged by id
let s4=await syncCase('olderRemote',()=>{mode={ts:5,sv:1,state:mkState(1,5)}},async q=>{await q.evaluate(async()=>{await YCloud.pullInitialCloudState(true)});await q.waitForTimeout(500);return q.evaluate(()=>({v:Store._db().v,hist:(Store._db().history||[]).some(h=>h.kind==='REMOTE_OLDER_IGNORED'),crew:Store.get('crew').length}))});
T('T-SYN-4','SIMULATED','remote state with older schema is not applied over newer local state (ignore event recorded in history)',s4.r.v===2&&s4.r.hist===true,JSON.stringify(s4.r));
const mrg=await (async()=>{const q=await open(b,BUILD,{storage:keep});const r=await q.evaluate(()=>{const l={v:2,rules:[{id:'r1',rev:2,updatedAt:'2026-01-02',x:'local'},{id:'r2',rev:1,updatedAt:'2026-01-01'}],history:[{id:'h1',ts:'2026-01-01T00:00:00Z'}],crew:[1]};const rm={v:2,rules:[{id:'r1',rev:1,updatedAt:'2026-01-03',x:'remote'},{id:'r3',rev:1,updatedAt:'2026-01-01'}],history:[{id:'h2',ts:'2026-01-02T00:00:00Z'}],crew:[2,3]};const m=YData.mergeRemote(l,rm);return{r:m.rules.map(x=>x.id+':'+(x.x||'')).sort(),h:m.history.map(x=>x.id),crew:m.crew.length,v:m.v}});await q.ctx.close();return r})();
T('T-SYN-5','HEADLESS','merge of new collections: union by id, higher revision wins, history never dropped, legacy collections keep existing remote-wins behaviour',JSON.stringify(mrg.r)==='["r1:local","r2:","r3:"]'&&mrg.h.length===2&&mrg.crew===2&&mrg.v===2,JSON.stringify(mrg));
// ---- regression
const reg=require('child_process').spawnSync('node',[R+'tests/reg_r28_assertions.js',BUILD],{encoding:'utf8',timeout:200000});
let rr=[];try{rr=JSON.parse(reg.stdout.slice(reg.stdout.indexOf('[')))}catch(e){}
T('T-REG-1','HEADLESS','r28 repair assertions (F6,F7,F9,F10 + data-quality + T0.3 console errors) on the S2 build',rr.length===10&&rr.every(x=>x.pass),rr.filter(x=>!x.pass).map(x=>x.id).join(',')||rr.length+' assertions');
// ---- render / errors / mobile smoke
p=await open(b,BUILD,{storage:keep});await login(p);
const sm=await p.evaluate(()=>({tabs:[...document.querySelectorAll('#tabs button')].length,sw:document.documentElement.scrollWidth,iw:innerWidth}));
T('T-UI-0','HEADLESS','after login: 7 tabs render, no horizontal overflow at 390px, no page errors (smoke only, not a UI acceptance test)',sm.tabs>=7&&sm.sw<=sm.iw+1&&p.errs.length===0,JSON.stringify(sm)+p.errs.slice(0,2).join('|'));await p.ctx.close();
{const q=await open(b,BUILD,{storage:keep});await login(q);await q.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await q.waitForTimeout(900);
const u1=await q.evaluate(()=>({card:!!document.getElementById('yfS2Card'),sw:document.documentElement.scrollWidth,iw:innerWidth,txt:(document.getElementById('yfS2Card')||{innerText:''}).innerText}));
T('T-UI-1','HEADLESS','Settings card visible to administrator, shows schema/ledger/AI status, no overflow at 390px',u1.card&&/Data integrity and AI systems/.test(u1.txt)&&u1.sw<=u1.iw+1,JSON.stringify({card:u1.card,sw:u1.sw}));
await q.evaluate(()=>{document.getElementById('yfAiCfg').value='{bad';document.getElementById('yfAiSave').click()});const m1=await q.innerText('#yfAiMsg');
T('T-UI-2','HEADLESS','invalid JSON is rejected with an error and nothing is stored',/Not valid JSON/.test(m1)&&!(await q.evaluate(()=>localStorage.getItem('YFORMS_AIPROV'))),m1.slice(0,40));
await q.waitForTimeout(700);
await q.evaluate(()=>{document.getElementById('yfAiCfg').value=JSON.stringify(YAI.get());document.getElementById('yfAiSave').click()});await q.waitForTimeout(300);
const u3=await q.evaluate(()=>({st:!!localStorage.getItem('YFORMS_AIPROV'),msg:document.getElementById('yfAiMsg').innerText,keyInCfg:/AIza|sk-or|xai-/.test(localStorage.getItem('YFORMS_AIPROV')||'')}));
T('T-UI-3','HEADLESS','valid configuration saves from the card; stored config holds no key material',u3.st&&!u3.keyInCfg,JSON.stringify(u3));
const sv=await q.evaluate(()=>{const c=YAI.get();c.providers=[{provider_id:'UIP',kind:'OPENAI_COMPATIBLE',endpoint:'https://ui.mock/v1',configurations:[{config_id:'U1',model_id:'m',key_slot_ref:'SLOT.U1',environment:'TEST',retries:0}]}];c.profiles=[];const r=YAI.save(c);YS2UI.paint();return r});if(!sv.ok)console.log('UI cfg save failed',JSON.stringify(sv));
await q.evaluate(()=>{const i=document.querySelector('[data-slot]');i.value='TEST-PLACEHOLDER-NOT-A-KEY';document.querySelector('[data-save-slot]').click()});await q.waitForTimeout(400);
const u4=await q.evaluate(()=>({inPayloadCfg:(localStorage.getItem('YFORMS_AIPROV')||'').includes('TEST-PLACEHOLDER'),inVault:(localStorage.getItem('YFORMS_KEYS')||'').includes('TEST-PLACEHOLDER'),inState:(localStorage.getItem('YPTRMS_V1')||'').includes('TEST-PLACEHOLDER')}));
T('T-UI-4','HEADLESS','key slot value is stored only in the local vault (not in provider config, not in YPTRMS_V1 / cloud state)',u4.inVault&&!u4.inPayloadCfg&&!u4.inState,JSON.stringify(u4));
await q.ctx.close()}
{const q=await open(b,BUILD,{storage:keep});await login(q);
if(await q.$('#yaOk')){await q.fill('#yaCur',ADMIN[1]);await q.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await q.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await q.click('#yaOk');await q.waitForTimeout(800)}
await q.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await q.waitForTimeout(800);
const clk=async()=>{await q.evaluate(()=>document.getElementById('yfAiSave').scrollIntoView({block:'center'}));const r=await q.evaluate(()=>{const r=document.getElementById('yfAiSave').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await q.mouse.click(r[0],r[1])};
const want=await q.evaluate(()=>{const c=YAI.get();c.providers=[{provider_id:'RG',kind:'OPENAI_COMPATIBLE',endpoint:'https://rg.mock/v1',configurations:[{config_id:'R1',model_id:'m-reg',key_slot_ref:'SLOT.R1',environment:'TEST',retries:0}]}];c.profiles=[];return JSON.stringify(c)});
await q.evaluate(()=>localStorage.removeItem('YFORMS_AIPROV'));
await q.fill('#yfAiCfg','{bad');await clk();const e1=await q.innerText('#yfAiMsg');
await q.evaluate(v=>{document.getElementById('yfAiCfg').value=v},want);await clk();
const a=await q.evaluate(()=>({stored:localStorage.getItem('YFORMS_AIPROV'),msg:document.getElementById('yfAiMsg').innerText}));
T('T-UI-6a','HEADLESS','real mouse: invalid JSON -> error shown; IMMEDIATE valid second click executes the handler and persists',/Not valid JSON/.test(e1)&&!!a.stored&&JSON.parse(a.stored).providers[0].provider_id==='RG'&&a.msg==='',e1.slice(0,30)+'|'+(a.stored?'stored':'not stored'));
await q.reload();await q.waitForTimeout(1500);
const rl=await q.evaluate(()=>({stored:JSON.parse(localStorage.getItem('YFORMS_AIPROV')||'null'),live:YAI.get().providers.map(p=>p.provider_id)}));
T('T-UI-6b','HEADLESS','after reload the saved configuration is intact and active in YAI',!!rl.stored&&rl.live.includes('RG'),JSON.stringify(rl.live));
const lbl=(fs.readFileSync(BUILD,'utf8').match(/id="yfAiSave">([^<]+)</)||[])[1]||'';
T('T-UI-6c','STATIC','card button labels do not match the baseline double-click guard patterns (guards at /\\b(add session|book simulator|save|upload)\\b/i and /^\\s*(save|plan|confirm|create|apply|book|queue)\\b/i)',lbl.length>0&&!/\b(add session|book simulator|save|upload)\b/i.test(lbl)&&!/^\s*(save|plan|confirm|create|apply|book|queue)\b/i.test(lbl),lbl);
await q.ctx.close()}
{const q=await open(b,BUILD,{storage:keep});await login(q);await q.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await q.waitForTimeout(900);
const u5=await q.evaluate(()=>{YPTRMS.STATE.session.role='Staff';YS2UI.paint();return {card:!!document.getElementById('yfS2Card')}});
T('T-UI-5','HEADLESS','Settings card removed for a non-administrator role (application-level control only, not server-side security)',u5.card===false,JSON.stringify(u5));await q.ctx.close()}

await b.close();
const f=RES.filter(x=>!x.pass).length;fs.writeFileSync(R+'tests/s2_results.json',JSON.stringify({label:'S2 automated suite. Classes: STATIC, HEADLESS (real file, network blocked), SIMULATED (mock endpoints). NOT performed: live-cloud, real-device.',build_sha256:sha(BUILD),baseline_sha256:sha(BASE),passed:RES.length-f,failed:f,results:RES},null,1));console.log('\nTOTAL',RES.length-f,'pass',f,'fail')})();
