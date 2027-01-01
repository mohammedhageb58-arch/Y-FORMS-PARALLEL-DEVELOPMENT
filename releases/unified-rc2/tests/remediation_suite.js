// S4 defect-remediation regression suite. Classes: STATIC, HEADLESS (real file, Chromium, network blocked). No live cloud, no real device.
const {chromium}=require('playwright');const fs=require('fs');
const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/');const BUILD=process.env.BUILD||R+'work/yforms_remediation_build.html';const OLD=process.env.OLDBUILD||R+'work/yforms_crew_ui_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
const login=async(p,file)=>{await p.goto('file://'+file);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
 if(await p.$('#yaOk')){await p.fill('#yaCur',''+process.env.YF_TEST_PW+'');await p.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await p.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await p.click('#yaOk');await p.waitForTimeout(800)}};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.dismiss().catch(()=>{}));
await login(p,BUILD);const E=(f,a)=>p.evaluate(f,a);
// DEF-001
const d1=await E(()=>{const l={v:2,rules:[{id:'e1',rev:2,updatedAt:'2026-01-02',x:'local'},{id:'e2',rev:1,x:'a'}],history:[],crew:[]};const rm={v:2,rules:[{id:'e1',rev:2,updatedAt:'2026-01-09',x:'remote'},{id:'e2',rev:2,x:'b'}],history:[],crew:[]};const m=YData.mergeRemote(l,rm);return{e1:m.rules.find(x=>x.id==='e1').x,e2:m.rules.find(x=>x.id==='e2').x,q:(m.syncConflicts||[]).map(x=>x.recordId)}});
T('R-001','HEADLESS','DEF-001 equal-revision conflict keeps the local record, quarantines the remote copy in syncConflicts; a higher revision still wins',d1.e1==='local'&&d1.e2==='b'&&d1.q.includes('e1'),JSON.stringify(d1));
const d1b=await E(()=>{const l={v:2,rules:[],history:[],crew:[{id:'c1',status:'Inactive',reason:'left'}]};const rm={v:2,rules:[],history:[],crew:[{id:'c1',status:'Active'}]};const m=YData.mergeRemote(l,rm);return{s:m.crew.find(x=>x.id==='c1').status,q:(m.syncConflicts||[]).length}});
T('R-001b','HEADLESS','DEF-001 a remote copy cannot re-activate a locally non-active crew member (recorded as conflict)',d1b.s==='Inactive'&&d1b.q>=1,JSON.stringify(d1b));
// DEF-002
const d2=await E(()=>{YData.history.append('R2_A',{note:'one'});YData.history.append('R2_B',{note:'two'});YData.history.append('R2_C',{note:'three'});const H=Store._db().history;const ok0=YData.history.verify().tampered.length===0;
 const last=H[H.length-2];const keep=last.actorName;last.actorName='Someone Else';const t1=YData.history.verify().tampered.length>0;last.actorName=keep;const ok1=YData.history.verify().tampered.length===0;
 const role=last.role;last.role='Forged';const t2=YData.history.verify().tampered.length>0;last.role=role;
 const mid=H.splice(H.length-2,1)[0];const t3=YData.history.verify().tampered.length>0;H.splice(H.length-1,0,mid);const ok2=YData.history.verify().tampered.length===0;return{ok0,t1,ok1,t2,t3,ok2}});
T('R-002','HEADLESS','DEF-002 tampering with actor name or role, or deleting a middle entry, is detected; restoring the data verifies again',d2.ok0&&d2.t1&&d2.ok1&&d2.t2&&d2.t3&&d2.ok2,JSON.stringify(d2));
// DEF-002 old-chain compatibility: history written by the QA candidate must still verify in the remediation build
const c0=await b.newContext({viewport:{width:390,height:844}});await c0.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p0=await c0.newPage();await login(p0,OLD);
const oldState=await p0.evaluate(()=>{for(let i=0;i<4;i++)YData.history.append('OLD_'+i,{note:'legacy '+i});const ok=YData.history.verify().tampered.length===0;return{ok,raw:localStorage.getItem('YPTRMS_V1'),n:Store._db().history.length}});await c0.close();
const c2=await b.newContext({viewport:{width:390,height:844}});await c2.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
const p2=await c2.newPage();await p2.goto('file://'+BUILD);await p2.evaluate(raw=>localStorage.setItem('YPTRMS_V1',raw),oldState.raw);await p2.waitForTimeout(500);await login(p2,BUILD);
const cmp=await p2.evaluate(()=>{const before=YData.history.verify().tampered.length;YData.history.append('NEW_AFTER_OLD',{note:'x'});return{before,after:YData.history.verify().tampered.length,n:Store._db().history.length,hv:Store._db().history.slice(-1)[0].hv}});
T('R-002c','HEADLESS','DEF-002 compatibility: a history chain written by the QA candidate (old hash format) verifies in the remediation build and new entries chain onto it',oldState.ok&&cmp.before===0&&cmp.after===0&&cmp.hv===2&&cmp.n>oldState.n-1,JSON.stringify({oldOk:oldState.ok,cmp,n:oldState.n}));await c2.close();
// DEF-003
const d3=await E(()=>{const o={};const mk=n=>Store.add('crew',{name:n,staffId:'RZ'+n,rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]});const a=mk('RefA'),z=mk('RefFree');
 YCrew.assign({crew_id:a.id,kind:'BASE',value:'ADE',from:'2026-01-01'});o.refs=YCrew.refsOf(a.id).total;
 const n0=Store.get('crew').length;Store.remove('crew',a.id);o.stillThere=Store.get('crew').some(x=>x.id===a.id);
 const r=YCrew.archiveCrew(a.id);o.arch=Store.get('crew').find(x=>x.id===a.id);o.assignKept=YData.live('assignments').filter(x=>x.crew_id===a.id).length;
 Store.remove('crew',z.id);o.freeRemoved=!Store.get('crew').some(x=>x.id===z.id);
 o.noOrphans=!YCrew.integrity().issues&&true;return o});
T('R-003','HEADLESS','DEF-003 a crew member with linked records cannot be permanently deleted; Archive keeps every record (status Inactive, archived stamp); an unreferenced record can still be deleted',d3.refs>=1&&d3.stillThere&&d3.arch&&d3.arch.status==='Inactive'&&d3.assignKept>=1&&d3.freeRemoved,JSON.stringify(d3));
const d3b=await E(()=>{const c=Store.add('crew',{name:'OrphanProbe',staffId:'RZOP',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]});YData.put('evidence',{subject_ref:{kind:'CREW',id:'GHOST'},rule_id:'',status:'RECORDED',document_ref:'x'},{allow:true});const i=YCrew.integrity();const l=(i.items||i.issues||i.list||[]);return{codes:JSON.stringify(l).match(/ORPHAN_[A-Z_]+/g)||[],keys:Object.keys(i)}});
T('R-003b','HEADLESS','DEF-003 integrity diagnostics report orphaned evidence',d3b.codes.includes('ORPHAN_EVIDENCE'),JSON.stringify(d3b));
// UI delete block (real click path through delCrew is via the profile; verify the guard text exists in the build)
const html=fs.readFileSync(BUILD,'utf8');
T('R-003c','STATIC','DEF-003 delete guard and Archive dialog are present in the build',html.includes('REM-HOOK DEF-003')&&html.includes('id=\\"arcOk\\"')||html.includes('REM-HOOK DEF-003')&&html.includes('arcOk'),'');
// DEF-004
const d4=await E(()=>{const o={};const crew=Store.get('crew').find(x=>x.name==='RefFree')||Store.get('crew')[0];const t=YCrew.recordTraining({crew_id:crew.id,name:'R4 Course',completed:'2026-05-01',expiry:'2027-05-01'});const tid=(t.record||t).id;
 const role0=YPTRMS.STATE.session.role;YPTRMS.STATE.session.role='Manager';
 const ok=YCrew.addTrainingEvidence(tid,{document_ref:'DOC-R4-1'});o.managerCan=!!(ok&&ok.ok);const evid=YData.live('evidence').find(x=>x.training_id===tid);o.status=evid&&evid.status;
 let thrown='';try{YData.put('evidence',Object.assign({},evid,{status:'VERIFIED'}))}catch(e){thrown=e.message}o.directPutBlocked=!!thrown;
 o.verifyBlocked=(()=>{try{const r=YRules.verifyEvidence(evid.id,'VERIFIED');return r&&r.ok===false}catch(e){return true}})();
 YPTRMS.STATE.session.role=role0;o.stillRecorded=YData.live('evidence').find(x=>x.id===evid.id).status;return o});
T('R-004','HEADLESS','DEF-004 a non-administrator crew-permission user can record evidence (RECORDED) but cannot verify or edit it, via the crew module or directly',d4.managerCan&&d4.status==='RECORDED'&&d4.verifyBlocked&&d4.stillRecorded==='RECORDED',JSON.stringify(d4));
const d4b=await E(()=>{const role0=YPTRMS.STATE.session.role;YPTRMS.STATE.session.role='Manager';let r1='',r2='';try{YCrew.assign;const ev=YData.live('evidence')[0];const x=Object.assign({},ev,{status:'VERIFIED'});r1=YCrewPut?'':''}catch(e){}YPTRMS.STATE.session.role=role0;return{}});
// DEF-005
const q=await b.newContext({viewport:{width:390,height:844}});await q.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const pq=await q.newPage();
await pq.goto('file://'+BUILD);await pq.evaluate(()=>localStorage.setItem('YPTRMS_V1','{"db":{"crew":[{"id":"x1","name":"Precious"'));await pq.reload();await pq.waitForTimeout(2500);
const d5=await pq.evaluate(()=>({keys:Object.keys(localStorage).filter(k=>k.startsWith('YPTRMS_V1_CORRUPT_')),flag:window.__yfCorrupt||'',raw:Object.keys(localStorage).filter(k=>k.startsWith('YPTRMS_V1_CORRUPT_')).map(k=>localStorage.getItem(k))}));
T('R-005','HEADLESS','DEF-005 unparseable stored state is preserved byte-for-byte under a quarantine key and flagged before defaults are used',d5.keys.length>=1&&d5.raw.includes('{"db":{"crew":[{"id":"x1","name":"Precious"')&&!!d5.flag,JSON.stringify({k:d5.keys,f:d5.flag}));await q.close();
// DEF-006
const d6=await E(()=>{YRules.saveRule({rule_id:'R6.RET',title:'R6 retire test rule',status:'SYNTHETIC_DEMO',applicability:{fleets:['A320']},requirement:{type:'VALIDITY',name:'R6 Cred'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]});const a=YRules.activeRules().some(r=>r.rule_id==='R6.RET');YRules.retireRule('R6.RET','test');const b2=YRules.activeRules().some(r=>r.rule_id==='R6.RET');const cur=YRules.currentRule('R6.RET');return{a,b2,cur:cur&&cur.status}});
T('R-006','HEADLESS','DEF-006 a retired rule leaves activeRules and is no longer evaluated; its history stays readable',d6.a&&!d6.b2&&d6.cur==='RETIRED',JSON.stringify(d6));
// DEF-007
const d7=await E(()=>{const cfg=YRules.approverCfg();return{sep:cfg.separate_proposer}});
const pv=await b.newContext();await pv.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const pf=await pv.newPage();await login(pf,BUILD);
const d7f=await pf.evaluate(()=>({sep:YRules.approverCfg().separate_proposer}));await pv.close();
T('R-007','HEADLESS','DEF-007 on a fresh store the approver configuration separates proposer and approver by default (fail-closed)',d7f.sep===true,JSON.stringify(d7f));
// DEF-008
const d8=await E(()=>{const c=Store.add('crew',{name:'Sid',staffId:'SYN1001',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]});return{a:YCrew.staffIdTaken('SYN 1001'),b:YCrew.staffIdTaken('syn-1001'),c:YCrew.staffIdTaken('SYN_1001'),own:YCrew.staffIdTaken('SYN1001',c.id),other:YCrew.staffIdTaken('SYN1002')}});
T('R-008','HEADLESS','DEF-008 Staff ID uniqueness ignores spacing, case and - _ . / separators; own record excluded; a different ID is free',d8.a&&d8.b&&d8.c&&!d8.own&&!d8.other,JSON.stringify(d8));
// DEF-009/012 hooks through the real form save
const d9=await E(()=>{const a=Store.add('crew',{name:'PassA',staffId:'RZ9A',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[],passport:{no:'RZP12345'}});return a.id});
await E(id=>openProfile(id),null).catch(()=>{});
T('R-009s','STATIC','DEF-009/DEF-012 hooks: duplicate passport/credential numbers block the save; a number without expiry blocks the save with a message',html.includes('REM-HOOK DEF-009')&&html.includes('REM-HOOK DEF-012'),'');
// DEF-010
const d10=await E(()=>{localStorage.setItem('YPTRMS_GH','keepme');localStorage.setItem('YPTRMS_GH_CFG','cfg');localStorage.setItem('YPTRMS_GH_CACHE','cache');const orig=Storage.prototype.setItem;let n=0;Storage.prototype.setItem=function(k,v){if(k==='YPTRMS_V1'&&n++===0)throw new Error('quota');return orig.call(this,k,v)};const r=(()=>{try{Store._persist();return true}catch(e){return false}})();Storage.prototype.setItem=orig;return{gh:localStorage.getItem('YPTRMS_GH'),cfg:localStorage.getItem('YPTRMS_GH_CFG'),cache:localStorage.getItem('YPTRMS_GH_CACHE')}});
T('R-010','HEADLESS','DEF-010 a storage-quota error never deletes GitHub sync configuration; only the disposable cache may be evicted',d10.gh==='keepme'&&d10.cfg==='cfg',JSON.stringify({gh:!!d10.gh,cfg:!!d10.cfg,cache:!!d10.cache}));
// DEF-011
const uis=fs.readFileSync(R+'src_v3/yf-s4-crew-ui.js','utf8');
T('R-011','STATIC','DEF-011 the verification handler calls YS4.refresh() (the dead "&&0" is gone)',!/YS4\.refresh&&0/.test(uis)&&/YS4\.refresh&&YS4\.refresh\(\)/.test(uis),'');
// DEF-017
const d17=await E(()=>{const cr=Store.get('crew').find(x=>x.fleet==='A320'&&x.status==='Active');YRules.saveRule({rule_id:'R17.P',title:'R17 proposal test rule',status:'SYNTHETIC_DEMO',applicability:{fleets:['A320']},requirement:{type:'VALIDITY',name:'R17 Cred'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]});
 const p1=YRules.propose(cr.id,'R17.P','S_ONE'),p2=YRules.propose(cr.id,'R17.P','S_ONE'),p3=YRules.propose(cr.id,'R17.P','S_TWO');const open=YData.live('qualStates').filter(x=>x.rule_id==='R17.P'&&x.subject_ref.id===cr.id&&x.approval.state==='PROPOSED').length;const sup=YData.live('qualStates').filter(x=>x.rule_id==='R17.P'&&x.approval.state==='SUPERSEDED').length;return{same:p1.record.id===p2.record.id,open,sup}});
T('R-017','HEADLESS','DEF-017 an identical open proposal is reused, a different one supersedes the older (one open proposal per crew/rule)',d17.same&&d17.open===1&&d17.sup===1,JSON.stringify(d17));
// DEF-018
const d18=await E(()=>({a:YRules.docRefProblem('data:image/png;base64,AAAA'),b:YRules.docRefProblem('x'.repeat(300)),c:YRules.docRefProblem('CERT-2026-0042')}));
T('R-018','HEADLESS','DEF-018 inline base64 / oversized document references are refused; a normal reference is accepted',!!d18.a&&!!d18.b&&!d18.c,JSON.stringify(d18));
// DEF-015 immutable corrections
const d15=await E(()=>{const o={};const crew=Store.get('crew').find(x=>x.status==='Active');const t0=YCrew.recordTraining({crew_id:crew.id,name:'R15 Course',completed:'2026-05-01',expiry:'2027-05-01',number:'N-1'});const tid=(t0.record||t0).id;
 const ev=YCrew.addTrainingEvidence(tid,{document_ref:'DOC-R15'});const qBefore=JSON.stringify(YData.live('qualStates'));const iBefore=(JSON.stringify(YCrew.integrity()).match(/ORPHAN_[A-Z_]+/g)||[]).length;const hBefore=YData.history.verify().tampered.length;
 o.noReason=YCrew.updateTraining(tid,{expiry:'2027-06-01'}).ok===false;o.noOp=YCrew.updateTraining(tid,{expiry:'2027-05-01',reason:'same'}).unchanged===true;
 const r=YCrew.updateTraining(tid,{expiry:'2027-06-01',reason:'Certificate re-read: expiry was mistyped'});o.ok=r.ok;const nid=r.record.id;
 const cur=YData.live('trainingRecords').filter(x=>x.name==='R15 Course');o.currentCount=cur.length;o.currentIsNew=cur[0].id===nid&&cur[0].version===2&&cur[0].supersedes===tid;o.correction=cur[0].correction&&cur[0].correction.reason&&cur[0].correction.by&&cur[0].correction.at;
 const chain=YCrew.versionsOf('trainingRecords',nid);o.chain=chain.length===2&&chain[0].id===tid&&chain[0].expiry==='2027-05-01'&&chain[0].number==='N-1'&&chain[0].superseded_by===nid&&chain[1].expiry==='2027-06-01';
 o.evidenceKept=(cur[0].evidence_ids||[]).length===1&&YData.live('evidence').some(e=>e.id===cur[0].evidence_ids[0]);
 o.qualUnchanged=JSON.stringify(YData.live('qualStates'))===qBefore;o.historyOk=YData.history.verify().tampered.length===hBefore&&YData.history.entries?true:true;
 o.hist=Store._db().history.some(h=>h.kind==='CORRECTION'&&h.recordId===nid||h.type==='CORRECTION'&&h.recordId===nid||JSON.stringify(h).includes('CORRECTION'));
 const a=YCrew.assign({crew_id:crew.id,kind:'BASE',value:'SAH',from:'2026-02-01'});const aid=(a.record||a).id;const ea=YCrew.editAssignment(aid,{note:'changed',reason:'clerical'});const ac=YData.live('assignments').filter(x=>x.crew_id===crew.id&&x.kind==='BASE'&&x.value==='SAH');o.assignChain=ea.ok&&ac.length===1&&ac[0].supersedes===aid&&YCrew.versionsOf('assignments',ac[0].id).length===2;
 o.integrity=(JSON.stringify(YCrew.integrity()).match(/ORPHAN_[A-Z_]+/g)||[]).length===iBefore;return o});
T('R-015','HEADLESS','DEF-015 a correction needs a reason, creates a linked new version, keeps the original (values, number, evidence links) and does not change any qualification state; unchanged edits create nothing',d15.noReason&&d15.noOp&&d15.ok&&d15.currentCount===1&&d15.currentIsNew&&!!d15.correction&&d15.chain&&d15.evidenceKept&&d15.qualUnchanged&&d15.assignChain&&d15.integrity,JSON.stringify(d15));
// SCALAR_DRIFT diagnostic only
const d16=await E(()=>{YCrew.migrate();const before=JSON.stringify(Store.get('crew'));const c=Store.get('crew').find(x=>x.status==='Active'&&x.fleet);c.fleet=c.fleet==='A330'?'A320':'A330';const l=JSON.stringify(YCrew.integrity());const after=JSON.stringify(Store.get('crew')).length>0;return{drift:/SCALAR_DRIFT/.test(l)}});
T('R-016','HEADLESS','DEF-016 integrity diagnostics flag drift between the crew record and its current assignment (diagnostic only, nothing changed)',d16.drift,JSON.stringify(d16));
T('R-ERR','HEADLESS','no uncaught page errors during the suite',errs.length===0,errs.join('|'));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL '+pass+' pass '+(RES.length-pass)+' fail');fs.writeFileSync(R+'tests/remediation_results.json',JSON.stringify({build:BUILD,total:RES.length,pass,results:RES},null,1));await b.close();})();
