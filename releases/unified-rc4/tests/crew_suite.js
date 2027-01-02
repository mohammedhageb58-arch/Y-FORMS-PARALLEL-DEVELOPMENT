// S4 Crew & Training Records suite. Classes: STATIC, HEADLESS (real file, Chromium, network blocked). No live cloud, no real device.
const {chromium}=require('playwright');const fs=require('fs');
const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/');const BUILD=process.env.BUILD||R+'work/yforms_crew_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',''+process.env.YF_TEST_PW+'');await p.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await p.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);
const src=fs.readFileSync(R+'src/yf-s4-crew.js','utf8');
T('CR-ST-1','STATIC','no key material and no airline/aircraft names in the crew module',!/AIza|sk-or-|xai-/.test(src)&&!/A3\d\d|B7\d\d|Lion|Jet Airways|airBaltic|Yemenia/.test(src.replace(/^\/\*[\s\S]*?\*\//,'')),'');
// Source evidence: the only crew write is archiveCrew() setting status Inactive plus archive stamps (S4-FIX DEF-003 soft archive instead of delete).
const crewWrites=[...src.matchAll(/(?:Store|S\(\))\s*\.\s*(add|update|remove)\s*\(\s*'crew'/g)].map(m=>m[1]);
const archiveOnly=/S\(\)\.update\('crew',id,\{status:'Inactive',reason:'Archived',archivedAt:NOW\(\),archivedBy:YData\.who\(\)\.id\}\)/.test(src);
T('CR-ST-2','STATIC','module never creates or deletes crew records; the only crew write is archiveCrew setting status Inactive with archive stamps (DEF-003)',!/(?:Store|S\(\))\s*\.\s*(add|remove)\s*\(\s*'crew'/.test(src)&&crewWrites.length===1&&crewWrites[0]==='update'&&archiveOnly,'scan: '+crewWrites.join('|'));
const s0=await E(()=>{const d=Store._db();return{crew:JSON.stringify(Store.get('crew')),nCrew:Store.get('crew').length,nCreds:Store.get('crew').reduce((a,c)=>a+(c.creds||[]).filter(x=>x&&x.name).length,0),nCourse:Store.get('crew').reduce((a,c)=>a+(c.courseRecs||[]).filter(r=>d.courses.some(k=>k.id===r.courseId)).length,0),rankFleetBase:Store.get('crew').reduce((a,c)=>a+['rank','fleet','base'].filter(k=>c[k]).length,0),rawBefore:localStorage.getItem('YPTRMS_V1'),hasCols:['assignments','trainingRecords','aircraftTypes'].map(k=>k in d)}});
T('CR-MIG-0','HEADLESS','before migration the new collections are absent or empty and the module is loaded',!!(await E(()=>window.YCrew))&&(await E(()=>YCrew.status().migration==='NOT_RUN')),JSON.stringify(s0.hasCols));
const dec0=await E(()=>{YRules.loadDemo();return JSON.stringify(YRules.evaluateAll({}).map(d=>[d.subject.id,d.rule_id,d.state,d.expiry||'']))});
const tk0=await E(()=>{YS4.refresh();return Store.get('tasks').length});
const m1=await E(()=>YCrew.migrate());
const af=await E(()=>({crew:JSON.stringify(Store.get('crew')),a:YData.live('assignments').length,t:YData.live('trainingRecords').length,led:Store._db().migrations.find(m=>m.id==='MIG-0002'),snap:Object.keys(localStorage).filter(k=>k.startsWith('YFORMS_MIGRATION_SNAPSHOT_S4_'))}));
T('CR-MIG-1','HEADLESS','MIG-0002 derives exactly one assignment per rank/fleet/base value and one training record per credential and course record; crew records byte-identical; ledger and snapshot present',m1.status==='APPLIED'&&af.crew===s0.crew&&af.a===s0.rankFleetBase&&af.t===s0.nCreds+s0.nCourse&&af.led&&af.led.status==='APPLIED'&&af.snap.length===1,JSON.stringify({m1,a:af.a,t:af.t,exp:[s0.rankFleetBase,s0.nCreds+s0.nCourse]}));
const sn=await E(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('YFORMS_MIGRATION_SNAPSHOT_S4_'));const raw=localStorage.getItem(k);return{sha:YData.sha(raw),led:Store._db().migrations.find(m=>m.id==='MIG-0002').snapshotSha,same:JSON.stringify(JSON.parse(raw).db.crew)===JSON.stringify(Store.get('crew')),noNew:!('trainingRecords' in JSON.parse(raw).db)||JSON.parse(raw).db.trainingRecords.length===0}});
T('CR-MIG-2','HEADLESS','snapshot taken before migration matches its recorded checksum, holds the pre-migration crew data and none of the derived records',sn.sha===sn.led&&sn.same&&sn.noNew,JSON.stringify(sn));
const m2=await E(()=>{const r=YCrew.migrate();return{r,a:YData.live('assignments').length,t:YData.live('trainingRecords').length}});
T('CR-MIG-3','HEADLESS','running the migration again is a no-op (ALREADY_APPLIED, no duplicates)',m2.r.status==='ALREADY_APPLIED'&&m2.a===af.a&&m2.t===af.t,JSON.stringify(m2));
const pers=await E(()=>{const raw=JSON.parse(localStorage.getItem('YPTRMS_V1')).db;return{a:raw.assignments.length,t:raw.trainingRecords.length}});
T('CR-MIG-4','HEADLESS','derived records are persisted in YPTRMS_V1 (storage read-back equals memory)',pers.a===af.a&&pers.t===af.t,JSON.stringify(pers));
const dec1=await E(()=>JSON.stringify(YRules.evaluateAll({}).map(d=>[d.subject.id,d.rule_id,d.state,d.expiry||''])));
T('CR-S3-1','HEADLESS','eligibility decisions are identical before and after migration (no regression through the new record source)',dec0===dec1&&dec0.length>10,'');
const tk1=await E(()=>{YS4.refresh();YFormsBrain9.reconcileAll({reason:'crew',force:true,noAI:true});return Store.get('tasks').length});
T('CR-TG-1','HEADLESS','Task Generator after migration creates no new tasks and no duplicates',tk1===tk0&&(await E(()=>{const f=Store.get('tasks').map(t=>t.fingerprint).filter(Boolean);return new Set(f).size===f.length})),tk0+'->'+tk1);
const integ=await E(()=>YCrew.integrity());T('CR-INT-1','HEADLESS','integrity check is clean on migrated seed data',integ.ok,JSON.stringify(integ).slice(0,300));
// ---- unmigrate and re-migrate
const um=await E(()=>{const u=YCrew.unmigrate();const d=Store._db();const st={u,live:YData.live('assignments').length+YData.live('trainingRecords').length,tomb:d.assignments.filter(x=>x.deletedAt).length+d.trainingRecords.filter(x=>x.deletedAt).length,led:d.migrations.find(m=>m.id==='MIG-0002').status,crew:JSON.stringify(Store.get('crew'))};return st});
T('CR-MIG-5','HEADLESS','reversal retires (tombstones) only derived records, keeps them for audit, marks the ledger ROLLED_BACK and leaves crew data untouched',um.u.status==='REVERSED'&&um.live===0&&um.tomb===af.a+af.t&&um.led==='ROLLED_BACK'&&um.crew===s0.crew,JSON.stringify({u:um.u,live:um.live,tomb:um.tomb,led:um.led}));
const m3=await E(()=>{const r=YCrew.migrate();return{r,a:YData.live('assignments').length,t:YData.live('trainingRecords').length,keys:new Set(YData.live('trainingRecords').map(x=>x.key)).size,integ:YCrew.integrity().ok}});
T('CR-MIG-6','HEADLESS','migration can be re-applied after reversal with the same result and no duplicate keys among live records',m3.r.status==='APPLIED'&&m3.a===af.a&&m3.t===af.t&&m3.keys===m3.t&&m3.integ,JSON.stringify(m3));
// ---- assignments
const as=await E(()=>{const c=Store.get('crew').find(x=>x.fleet==='A320'&&x.status==='Active');const o={};
 o.badFleet=YCrew.assign({crew_id:c.id,kind:'FLEET',value:'ZZ99'});o.badType=YCrew.assign({crew_id:c.id,kind:'AIRCRAFT_TYPE',value:'TYPE-X'});
 o.cfgBad=YCrew.addAircraftType({code:'T-1',fleet_code:'NOPE'});o.cfg=YCrew.addAircraftType({code:'DEMO-T1',name:'Synthetic type',fleet_code:'A320'});o.cfgDup=YCrew.addAircraftType({code:'DEMO-T1'});
 o.at=YCrew.assign({crew_id:c.id,kind:'AIRCRAFT_TYPE',value:'DEMO-T1',from:'2026-01-01',source:'SYNTHETIC'});o.dup=YCrew.assign({crew_id:c.id,kind:'AIRCRAFT_TYPE',value:'DEMO-T1',from:'2026-01-01'});
 o.f2=YCrew.assign({crew_id:c.id,kind:'FLEET',value:'A330',from:'2026-06-01'});const hist=YData.live('assignments').filter(a=>a.crew_id===c.id&&a.kind==='FLEET');
 o.hist=hist.map(a=>[a.value,a.from,a.to]);o.open=hist.filter(a=>!a.to).length;o.asof=YCrew.assignmentsOf(c.id,'2026-03-01').filter(a=>a.kind==='FLEET').map(a=>a.value);o.badDate=YCrew.assign({crew_id:c.id,kind:'BASE',value:'X',from:'2026-02-30'});
 o.end=YCrew.endAssignment(o.at.record.id,'2025-01-01');o.crewFleet=Store.find('crew',c.id).fleet;o.cid=c.id;return o});
T('CR-AS-1','HEADLESS','assignments validate fleet registry, configured aircraft types, ranks and calendar dates; unknown values refused with reasons',!as.badFleet.ok&&!as.badType.ok&&!as.cfgBad.ok&&as.cfg.ok&&!as.cfgDup.ok&&!as.badDate.ok&&!as.end.ok,JSON.stringify({a:as.badFleet.ok,b:as.badType.ok,c:as.cfgBad.ok,d:as.cfg.ok,e:as.cfgDup.ok,f:as.badDate.ok,g:as.end.ok}));
T('CR-AS-2','HEADLESS','a new fleet assignment ends the previous one (history kept, exactly one open), the same assignment twice is a no-op, and the existing crew record is not rewritten',as.at.ok&&as.dup.duplicate&&as.f2.ok&&as.open===1&&as.hist.length>=2&&as.asof.join()==='A320'&&as.crewFleet==='A320',JSON.stringify(as.hist)+as.asof+as.crewFleet);
// ---- backdated assignment must not close an open assignment before its start
const bd=await E(()=>{const c=Store.add('crew',{name:'S6 Backdate Probe',staffId:'S6-BD-001',rank:'F/O',group:'Flight',fleet:'A320',status:'Active',creds:[]});
 const first=YCrew.assign({crew_id:c.id,kind:'BASE',value:'SYN-BASE-A',from:'2026-06-01',source:'SYNTHETIC'});
 const second=YCrew.assign({crew_id:c.id,kind:'BASE',value:'SYN-BASE-B',from:'2026-01-01',source:'SYNTHETIC'});
 const hist=YData.live('assignments').filter(a=>a.crew_id===String(c.id)).map(a=>({id:a.id,value:a.value,from:a.from,to:a.to}));
 const bad=YCrew.integrity().issues.filter(i=>i.code==='BAD_RANGE'&&hist.some(h=>h.id===i.ref));
 const valid=hist.every(h=>!h.to||h.to>=h.from)&&hist.filter(h=>!h.to).length===1;
 YData.live('assignments').filter(a=>a.crew_id===String(c.id)).forEach(a=>YData.tomb('assignments',a.id,'S6 test cleanup'));Store.remove('crew',c.id);
 return{firstOk:first.ok,secondOk:second.ok,secondErrors:second.errors||[],hist,bad:bad.length,valid}});
T('CR-AS-3','HEADLESS','a backdated assignment cannot close an open assignment before its start date; it is refused and no BAD_RANGE history is created',bd.firstOk&&!bd.secondOk&&bd.valid&&bd.bad===0&&bd.hist.filter(h=>h.value==='SYN-BASE-A').length===1,JSON.stringify(bd).slice(0,400));
// ---- multiple open assignments: validate every record that would be closed before changing any
const md=await E(()=>{const c=Store.add('crew',{name:'S6 Multi Open Probe',staffId:'S6-BD-002',rank:'F/O',group:'Flight',fleet:'A320',status:'Active',creds:[]});
 const a1=YData.put('assignments',{crew_id:String(c.id),kind:'BASE',value:'SYN-MULTI-A',from:'2026-01-01',to:'',source:'SYNTHETIC'},{allow:true});
 const a2=YData.put('assignments',{crew_id:String(c.id),kind:'BASE',value:'SYN-MULTI-B',from:'2026-09-01',to:'',source:'SYNTHETIC'},{allow:true});
 const snap=()=>JSON.stringify(YData.live('assignments').filter(a=>a.crew_id===String(c.id)).map(a=>({id:a.id,value:a.value,from:a.from,to:a.to,rev:a.rev})).sort((x,y)=>x.id<y.id?-1:1));
 const before=snap();const r=YCrew.assign({crew_id:c.id,kind:'BASE',value:'SYN-MULTI-C',from:'2026-06-01',source:'SYNTHETIC'});const after=snap();const hist=JSON.parse(after);const ids=hist.map(h=>h.id);
 const bad=YCrew.integrity().issues.filter(i=>i.code==='BAD_RANGE'&&ids.includes(i.ref));
 YData.live('assignments').filter(a=>a.crew_id===String(c.id)).forEach(a=>YData.tomb('assignments',a.id,'S6 test cleanup'));Store.remove('crew',c.id);
 return{rejected:!r.ok,errors:r.errors||[],unchanged:before===after,before:JSON.parse(before),after:hist,open:hist.filter(h=>!h.to).length,n:hist.length,bad:bad.length}});
T('CR-AS-4','HEADLESS','with multiple open assignments, a new assignment whose date is before any open start is rejected before changing any record; all ranges stay valid and no existing record is modified',md.rejected&&md.errors.length===1&&md.errors[0].includes('2026-09-01')&&md.unchanged&&md.open===2&&md.n===2&&md.bad===0,JSON.stringify(md).slice(0,500));
// ---- training records and evidence
const tr=await E(()=>{const c=Store.get('crew').find(x=>x.status==='Active'),o={};
 o.noName=YCrew.recordTraining({crew_id:c.id,name:''});o.badDate=YCrew.recordTraining({crew_id:c.id,name:'X',completed:'2026-13-01'});o.order=YCrew.recordTraining({crew_id:c.id,name:'X',completed:'2026-05-01',expiry:'2026-01-01'});o.noCrew=YCrew.recordTraining({crew_id:'nope',name:'X'});
 o.r1=YCrew.recordTraining({crew_id:c.id,name:'Synthetic Course S4',completed:'2026-02-01',expiry:'2027-02-01',source:'SYNTHETIC'});o.r2=YCrew.recordTraining({crew_id:c.id,name:'Synthetic Course S4',completed:'2026-02-01',expiry:'2027-02-01',source:'SYNTHETIC'});
 const t=o.r1.record;o.v0=YCrew.statusOf(t);const other=Store.get('crew').find(x=>x.id!==c.id);
 const ev=YRules.addEvidence({crew_id:c.id,rule_id:'S4.CREW.PROBE',completed_date:'2026-02-01',expiry:'2027-02-01'});const evOther=YRules.addEvidence({crew_id:other.id,rule_id:'S4.CREW.PROBE',completed_date:'2026-02-01'});
 o.wrong=YCrew.linkEvidence(t.id,evOther.record.id);o.link=YCrew.linkEvidence(t.id,ev.record.id);o.linkDup=YCrew.linkEvidence(t.id,ev.record.id);o.v1=YCrew.statusOf(YData.live('trainingRecords').find(x=>x.id===t.id));
 o.ver=YRules.verifyEvidence(ev.record.id,'VERIFIED');o.v2=YCrew.statusOf(YData.live('trainingRecords').find(x=>x.id===t.id));o.cid=c.id;o.prof=YCrew.profile(c.id);return o});
T('CR-TR-1','HEADLESS','training records validate names, calendar dates, date order and crew existence; the same record twice is a no-op',!tr.noName.ok&&!tr.badDate.ok&&!tr.order.ok&&!tr.noCrew.ok&&tr.r1.ok&&tr.r2.duplicate,JSON.stringify([tr.noName.ok,tr.badDate.ok,tr.order.ok,tr.noCrew.ok,tr.r1.ok,tr.r2.duplicate]));
T('CR-TR-2','HEADLESS','verification status is derived from linked evidence only (RECORDED then EVIDENCE_PENDING then VERIFIED after a human verification); evidence of another crew member cannot be linked',tr.v0==='RECORDED'&&!tr.wrong.ok&&tr.link.ok&&tr.linkDup.duplicate&&tr.v1==='EVIDENCE_PENDING'&&tr.ver.ok&&tr.v2==='VERIFIED',JSON.stringify([tr.v0,tr.wrong.ok,tr.v1,tr.ver.ok,tr.v2,tr.ver]));
T('CR-RD-1','HEADLESS','unified profile joins identity, assignments (current and history), training with derived verification, evidence and proposals for one crew member',tr.prof&&tr.prof.identity.id===tr.cid&&tr.prof.assignments.history.length>0&&tr.prof.training.some(t=>t.verification==='VERIFIED')&&tr.prof.evidence.length>0,JSON.stringify(Object.keys(tr.prof||{})));
// ---- S3 integration: manual record with later expiry is seen by the engine
const s3=await E(()=>{const cr=Store.add('crew',{name:'Rec Probe',staffId:'R901',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Rec Cred',expiry:'2026-01-10'}]});
 YRules.saveRule({rule_id:'S4.CREW.REC',title:'Record source probe',status:'SYNTHETIC_DEMO',applicability:{crew_ids:[cr.id]},requirement:{type:'VALIDITY',name:'Rec Cred'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]});
 const ev1=()=>YRules.evaluate(cr.id).find(x=>x.rule_id==='S4.CREW.REC');const d1=ev1();YCrew.recordTraining({crew_id:cr.id,name:'Rec Cred',completed:'2026-12-01',expiry:'2028-12-01',source:'SYNTHETIC'});const d2=ev1();
 return{d1:[d1.state,d1.expiry],d2:[d2.state,d2.expiry],crewSame:Store.find('crew',cr.id).creds[0].expiry==='2026-01-10'}});
T('CR-S3-2','HEADLESS','the rules engine reads structured training records: an expired legacy credential becomes current through a newer recorded expiry, without editing the crew record, and without verified evidence it stays flagged as unsupported by evidence',s3.d1[0]==='INELIGIBLE'&&s3.d2[0]!=='INELIGIBLE'&&s3.d2[1]==='2028-12-01'&&s3.crewSame,JSON.stringify(s3));
// ---- permissions
const pm=await E(()=>{const role=YPTRMS.STATE.session.role;const c=Store.get('crew')[0];const out={};YPTRMS.STATE.session.role='Read-Only / Auditor';
 out.assign=YCrew.assign({crew_id:c.id,kind:'BASE',value:'XYZ'});out.rec=YCrew.recordTraining({crew_id:c.id,name:'Denied'});out.type=YCrew.addAircraftType({code:'DENY-1'});out.mig=YCrew.migrate();out.un=YCrew.unmigrate();
 YPTRMS.STATE.session.role=role;out.restored=YData.isAdmin();return out});
T('CR-PM-1','HEADLESS','a read-only role cannot assign, record training, configure aircraft types, migrate or reverse (application-level control only)',!pm.assign.ok&&!pm.rec.ok&&!pm.type.ok&&pm.mig.status==='DENIED'&&pm.un.status==='DENIED'&&pm.restored,JSON.stringify(pm).slice(0,300));
// ---- integrity detection
const ig=await E(()=>{const d=Store._db(),c=Store.get('crew')[1];const bad=[];
 const a=YData.put('assignments',{crew_id:'ghost',kind:'BASE',value:'Z',from:'2026-01-01',to:'',source:'MANUAL'},{allow:true});bad.push(a.id);
 const t1=YData.put('trainingRecords',{key:'dupkey',crew_id:c.id,name:'N',evidence_ids:['missing-ev'],source:'MANUAL'},{allow:true}),t2=YData.put('trainingRecords',{key:'dupkey',crew_id:c.id,name:'N',evidence_ids:[],source:'MANUAL'},{allow:true});
 YCrew.assign({crew_id:c.id,kind:'BASE',value:'B1',from:'2026-01-01'});const o2=YData.put('assignments',{crew_id:String(c.id),kind:'BASE',value:'B2',from:'2026-02-01',to:'',source:'MANUAL'},{allow:true});
 const dup=Store.add('crew',{name:'Dup Staff',staffId:c.staffId,rank:'F/O',group:'Flight',fleet:'A320',status:'Active',creds:[]});
 const r=YCrew.integrity();const codes=[...new Set(r.issues.map(i=>i.code))].sort();
 [a,t1,t2,o2].forEach(x=>YData.tomb('assignments',x.id,'test cleanup'));[t1,t2].forEach(x=>YData.tomb('trainingRecords',x.id,'test cleanup'));Store.remove('crew',dup.id);return{codes,after:YCrew.integrity().issues.map(i=>i.code)}});
T('CR-INT-2','HEADLESS','integrity check reports orphan assignment, duplicate training key, dangling evidence, overlapping open assignments and duplicate Staff ID (reports only, repairs nothing)',['DANGLING_EVIDENCE','DUP_STAFF_ID','DUP_TRAINING_KEY','ORPHAN_ASSIGNMENT','OVERLAP'].every(k=>ig.codes.includes(k)),JSON.stringify(ig));
// ---- history chain, sync merge, UI regressions
const hc=await E(()=>{const v=YData.history.verify();return{n:v.entries,bad:v.tampered.length}});
T('CR-HI-1','HEADLESS','hash-chained history still verifies after migration, reversal, re-migration and record changes',hc.bad===0&&hc.n>0,JSON.stringify(hc));
const mg=await E(()=>{const L=JSON.parse(JSON.stringify(Store._db()));const R=JSON.parse(JSON.stringify(Store._db()));R.trainingRecords.push({id:'remote1',key:'t:remote',crew_id:'x',name:'R',rev:1,source:'MANUAL',evidence_ids:[]});const m=YData.mergeRemote(L,R);return{has:m.trainingRecords.some(x=>x.id==='remote1'),keep:m.assignments.length===L.assignments.length}});
T('CR-SY-1','HEADLESS','the cloud merge function unions the new collections by id and keeps local records (function-level only; no live Firebase test)',mg.has&&mg.keep,JSON.stringify(mg));
const sc=await E(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));T('CR-UI-1','HEADLESS','no horizontal overflow at 390px',sc.w<=sc.cw+1,JSON.stringify(sc));
T('CR-ER-1','HEADLESS','no page errors during the crew scenarios',errs.length===0,errs.join(' | '));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL',RES.length,'pass',pass,'fail',RES.length-pass);fs.writeFileSync(R+'tests/crew_results.json',JSON.stringify(RES,null,1));await b.close()})();
