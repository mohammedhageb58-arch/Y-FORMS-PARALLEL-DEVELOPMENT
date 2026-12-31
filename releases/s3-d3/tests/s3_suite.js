// S3 automated suite. Classes: STATIC, HEADLESS (real file, Chromium, network blocked). No live cloud, no real device.
const {chromium}=require('playwright');const fs=require('fs'),cr=require('crypto');
const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/');const BUILD=process.env.BUILD||R+'work/yforms_s3_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,300)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());await c.addInitScript(require('./yds_auto.js').src);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',''+process.env.YF_TEST_PW+'');await p.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await p.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);
// ---- static
const src=fs.readFileSync(R+'src_v3/yf-s3-rules.js','utf8');
const logic=src.replace(/function demoRules\(\)[\s\S]*?\nfunction loadDemo/,'function loadDemo').replace(/\/\*[\s\S]*?\*\//g,'');
T('S3-ST-1','STATIC','engine logic (outside the labelled synthetic demo rules) has no airline names, fleet codes or numeric requirement defaults',!/A3\d\d|B7\d\d|Lion|Jet Airways|airBaltic|Emirates/.test(logic)&&!/value:\s*\d/.test(logic.replace(/value:\s*\d+,unit:'[A-Z_]+'/g,'')),'scan');
T('S3-ST-2','STATIC','no key material in engine source',!/AIza|sk-or-|xai-/.test(src),'scan');
T('S3-ST-3','STATIC','fresh install holds zero rules (nothing invented)',(await E(()=>YData.live('rules').length))===0,'');
// ---- date math (vectors from the Stage 5A reference evaluator)
const dv=await E(()=>{const f=YRules.computeExpiry;return{a:f({value:6,unit:'CALENDAR_MONTHS'},'2026-03-10'),b:f({value:6,unit:'CALENDAR_MONTHS'},'2026-08-05','2026-09-30',{window:2,effect:'KEEPS_ORIGINAL_ANCHOR',basis:'SYNTHETIC'}),c:f({value:6,unit:'CALENDAR_MONTHS'},'2026-05-05','2026-09-30',{window:2,effect:'KEEPS_ORIGINAL_ANCHOR',basis:'SYNTHETIC'}),d:f({value:24,unit:'ROLLING_MONTHS'},'2026-02-28'),e:f({value:1,unit:'ROLLING_YEARS'},'2026-04-01'),g:f({value:12,unit:'ROLLING_MONTHS'},'2024-02-29'),bad:YRules.isCal('2026-02-30'),ok:YRules.isCal('2028-02-29')}});
T('S3-DT-1','HEADLESS','expiry arithmetic matches reference vectors (calendar/rolling, early window keeps/resets anchor, leap day) and rejects invalid dates',dv.a==='2026-09-30'&&dv.b==='2027-03-31'&&dv.c==='2026-11-30'&&dv.d==='2028-02-28'&&dv.e==='2027-04-01'&&dv.g==='2025-02-28'&&dv.bad===false&&dv.ok===true,JSON.stringify(dv));
// ---- validation / versioning / permissions
const base={rule_id:'T.VAL',title:'Test validity',status:'SYNTHETIC_DEMO',applicability:{all:true},requirement:{type:'VALIDITY',name:'Test Cred'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]};
const v1=await E(b=>({noEv:YRules.validate(Object.assign({},b,{status:'VERIFIED_YEMENIA'})).length>0,badStatus:YRules.validate(Object.assign({},b,{status:'X'})).length>0,synNoSrc:YRules.validate(Object.assign({},b,{sources:[]})).length>0,good:YRules.validate(b).length===0,verifiedOk:YRules.validate(Object.assign({},b,{status:'VERIFIED_YEMENIA',verification:{evidence_ref:'TEST-FIXTURE',approved_by:'t',approved_on:'2026-12-01'}})).length===0}),base);
T('S3-RV-1','HEADLESS','validation: VERIFIED_YEMENIA needs recorded evidence; bad status and unsourced synthetic rules rejected; good rule accepted',v1.noEv&&v1.badStatus&&v1.synNoSrc&&v1.good&&v1.verifiedOk,JSON.stringify(v1));
const ver=await E(b=>{const o={};o.a=YRules.saveRule(b);o.b=YRules.saveRule(Object.assign({},b,{title:'Test validity v2'}));const vs=YRules.ruleVersions('T.VAL');o.n=vs.length;o.sup=vs[0].superseded_by===vs[1].id&&vs[1].supersedes===vs[0].id;o.v=vs.map(x=>x.version);o.chain=YData.history.verify();o.title0=vs[0].title;return o},base);
T('S3-RV-2','HEADLESS','versioning: edit creates version 2 linking supersedes/superseded_by; version 1 content preserved; history chain valid',ver.a.ok&&ver.b.ok&&ver.n===2&&ver.sup&&ver.v.join()==='1,2'&&ver.title0==='Test validity'&&ver.chain.tampered.length===0,JSON.stringify(ver).slice(0,250));
const perm=await E(b=>{const role=YPTRMS.STATE.session.role;YPTRMS.STATE.session.role='Staff';const r=YRules.saveRule(Object.assign({},b,{rule_id:'T.DENY'}));const e=YRules.addEvidence({crew_id:'x',rule_id:'T.VAL',completed_date:'2026-01-01'});const ap=YRules.approve('nope','APPROVED');YPTRMS.STATE.session.role=role;return{r,exists:!!YRules.currentRule('T.DENY'),ap}},base);
T('S3-PM-1','HEADLESS','non-administrator cannot save rules or approve (application-level control only)',perm.r.ok===false&&!perm.exists&&perm.ap.ok===false,JSON.stringify(perm).slice(0,200));
// ---- engine scenarios on dedicated test crew
const sc=await E(()=>{
 const asof='2026-12-24';const mk=(n,o)=>Store.add('crew',Object.assign({name:n,staffId:'T'+n,rank:'CAPT',group:'Flight',fleet:'TESTFLEET',status:'Active',creds:[]},o));
 const cur=mk('CurrentCap',{creds:[{name:'Test Cred',expiry:'2027-12-01'}]}),soon=mk('SoonCap',{creds:[{name:'Test Cred',expiry:'2027-01-10'}]}),exp=mk('ExpiredCap',{creds:[{name:'Test Cred',expiry:'2026-10-01'}]}),none=mk('NoneCap',{}),other=mk('OtherFleet',{fleet:'OTHER'});
 const S=(rid,o)=>YRules.saveRule(Object.assign({rule_id:rid,title:rid,status:'SYNTHETIC_DEMO',applicability:{fleets:['TESTFLEET']},requirement:{type:'VALIDITY',name:'Test Cred'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]},o||{}));
 // clear the T.VAL rule from scope by retiring it
 YRules.retireRule('T.VAL','scenario isolation');
 S('SC.MAIN',{title:'Scenario validity'});
 const st=id=>{const d=YRules.evaluate(id,{asof}).find(x=>x.rule_id==='SC.MAIN');return d};
 const out={cur:st(cur.id),soon:st(soon.id),exp:st(exp.id),none:st(none.id),oth:st(other.id)};
 return JSON.parse(JSON.stringify(out,(k,v)=>k==='decision'?undefined:v))});
T('S3-EV-1','HEADLESS','current credential -> ELIGIBLE with explanation',sc.cur.state==='ELIGIBLE'&&sc.cur.requirement_status==='CURRENT'&&/Valid until 2027-12-01/.test(sc.cur.explain),sc.cur.explain);
T('S3-EV-2','HEADLESS','expiry inside confirmed warning window -> still ELIGIBLE, flagged EXPIRING, renewal need raised',sc.soon.state==='ELIGIBLE'&&sc.soon.requirement_status==='EXPIRING'&&sc.soon.needs.some(n=>n.kind==='ARRANGE_RENEWAL'),sc.soon.requirement_status+' '+sc.soon.days_to_expiry);
T('S3-EV-3','HEADLESS','expired credential -> INELIGIBLE naming expiry date',sc.exp.state==='INELIGIBLE'&&sc.exp.requirement_status==='EXPIRED'&&/Expired on 2026-10-01/.test(sc.exp.explain),sc.exp.explain);
T('S3-EV-4','HEADLESS','no record at all -> AWAITING_VERIFICATION (cannot be established), NOT ineligible, with evidence need',sc.none.state==='AWAITING_VERIFICATION'&&sc.none.requirement_status==='MISSING_EVIDENCE'&&sc.none.needs.some(n=>n.kind==='OBTAIN_EVIDENCE'),JSON.stringify(sc.none.needs));
T('S3-EV-5','HEADLESS','fleet outside applicability -> NOT_APPLICABLE with the reason shown',sc.oth.state==='NOT_APPLICABLE'&&/fleet OTHER/.test(sc.oth.explain),sc.oth.explain);

// ---- gating, prerequisites, evidence, recency, conflicts
const g=await E(()=>{const asof='2026-12-24',o={};const cid=YRules.evaluate?Store.get('crew').find(x=>x.name==='ExpiredCap').id:'';const curId=Store.get('crew').find(x=>x.name==='CurrentCap').id,noneId=Store.get('crew').find(x=>x.name==='NoneCap').id;
 const S=(rid,x)=>YRules.saveRule(Object.assign({rule_id:rid,title:'Requirement '+rid.toLowerCase().replace(/[^a-z]/g,''),status:'SYNTHETIC_DEMO',applicability:{fleets:['TESTFLEET']},requirement:{type:'VALIDITY',name:'Test Cred'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]},x||{}));
 const get=(id,rid)=>YRules.evaluate(id,{asof}).find(x=>x.rule_id===rid);
 YRules.retireRule('SC.MAIN','isolate');
 S('G.REF',{status:'REFERENCE_UNVALIDATED',sources:[{authority:'L3_COMPARATIVE'}]});S('G.DRAFT',{status:'DRAFT',sources:[{authority:'PROPOSED'}]});
 S('G.NOAPP',{applicability:{}});S('G.UNVPARAM',{requirement:{type:'VALIDITY',name:'Other Cred',interval:{value:6,unit:'CALENDAR_MONTHS',basis:'UNVERIFIED'}}});
 S('G.CONF',{conflicts:[{open:true,note:'two sources differ'}]});
 o.ref=get(curId,'G.REF');o.draftExp=get(cid,'G.DRAFT');o.noapp=get(curId,'G.NOAPP');o.conf=get(curId,'G.CONF');
 // unverified parameter with a recorded completion -> provisional
 const a=YRules.addEvidence({crew_id:curId,rule_id:'G.UNVPARAM',completed_date:'2026-11-01'});YRules.verifyEvidence(a.record.id,'VERIFIED');o.unv=get(curId,'G.UNVPARAM');
 // evidence required: recorded -> unsupported -> verified -> eligible; rejected ignored
 S('G.EVREQ',{requirement:{type:'COURSE',name:'Ev Course',interval:{value:12,unit:'CALENDAR_MONTHS',basis:'SYNTHETIC'}},evidence:{required:true}});
 const e1=YRules.addEvidence({crew_id:curId,rule_id:'G.EVREQ',completed_date:'2026-06-15',document_ref:'TEST-DOC'});o.ev1=get(curId,'G.EVREQ');
 YRules.verifyEvidence(e1.record.id,'VERIFIED');o.ev2=get(curId,'G.EVREQ');
 const e2=YRules.addEvidence({crew_id:noneId,rule_id:'G.EVREQ',completed_date:'2026-06-15'});YRules.verifyEvidence(e2.record.id,'REJECTED');o.ev3=get(noneId,'G.EVREQ');
 const bad=YRules.addEvidence({crew_id:curId,rule_id:'G.EVREQ',completed_date:'2026-02-30'});o.badDate=bad.ok;
 // prerequisites
 S('P.A',{});S('P.B',{requirement:{type:'COURSE',name:'B Course'},prerequisites:['P.A']});S('P.CYC1',{prerequisites:['P.CYC2']});S('P.CYC2',{prerequisites:['P.CYC1']});S('P.UNK',{prerequisites:['P.DOESNOTEXIST']});
 const bEv=YRules.addEvidence({crew_id:curId,rule_id:'P.B',completed_date:'2026-09-01'});YRules.verifyEvidence(bEv.record.id,'VERIFIED');
 const bEv2=YRules.addEvidence({crew_id:cid,rule_id:'P.B',completed_date:'2026-09-01'});YRules.verifyEvidence(bEv2.record.id,'VERIFIED');
 o.preMet=get(curId,'P.B');o.preFail=get(cid,'P.B');o.preMissing=get(noneId,'P.B');o.cyc=get(curId,'P.CYC1');o.unk=get(curId,'P.UNK');
 // recency
 S('R.REC',{requirement:{type:'RECENCY',name:'Events',recency:{required_count:{value:3,basis:'SYNTHETIC'},window_days:{value:90,basis:'SYNTHETIC'}}}});
 const r1=YRules.addEvidence({crew_id:curId,rule_id:'R.REC',events:['2026-10-01','2026-11-10','2026-12-01']});YRules.verifyEvidence(r1.record.id,'VERIFIED');
 const r2=YRules.addEvidence({crew_id:noneId,rule_id:'R.REC',events:['2026-05-01','2026-11-10','2026-12-01']});YRules.verifyEvidence(r2.record.id,'VERIFIED');
 o.recOk=get(curId,'R.REC');o.recNo=get(noneId,'R.REC');
 const strip=d=>d&&{state:d.state,rs:d.requirement_status,codes:d.reasons.map(r=>r.code),needs:d.needs.map(n=>n.kind),prov:d.provisional};
 Object.keys(o).forEach(k=>{if(typeof o[k]==='object')o[k]=strip(o[k])});return o});
const has=(d,c)=>d.codes.includes(c);
T('S3-GT-1','HEADLESS','REFERENCE_UNVALIDATED rule is explained but never operational (state REFERENCE_ONLY, no needs)',g.ref.state==='REFERENCE_ONLY'&&g.ref.needs.length===0,JSON.stringify(g.ref));
T('S3-GT-2','HEADLESS','DRAFT rule: AWAITING_VERIFICATION, provisional, only a rule-verification need (even though the credential is expired)',g.draftExp.state==='AWAITING_VERIFICATION'&&g.draftExp.prov&&has(g.draftExp,'RULE_NOT_VERIFIED'),JSON.stringify(g.draftExp));
T('S3-GT-3','HEADLESS','rule without applicability -> AWAITING_VERIFICATION + obtain-information need (nothing assumed)',g.noapp.state==='AWAITING_VERIFICATION'&&has(g.noapp,'APPLICABILITY_MISSING')&&g.noapp.needs.includes('OBTAIN_INFORMATION'),JSON.stringify(g.noapp));
T('S3-GT-4','HEADLESS','open source conflict -> AWAITING_VERIFICATION + resolve-conflict need (engine does not choose)',g.conf.state==='AWAITING_VERIFICATION'&&g.conf.needs.includes('RESOLVE_CONFLICT'),JSON.stringify(g.conf));
T('S3-GT-5','HEADLESS','unverified validity period -> provisional, AWAITING_VERIFICATION with obtain-information need',g.unv.state==='AWAITING_VERIFICATION'&&has(g.unv,'PARAM_UNVERIFIED')&&g.unv.prov,JSON.stringify(g.unv));
T('S3-EVD-1','HEADLESS','evidence required: recorded-but-unverified -> AWAITING (unsupported) with sign-off need; after human verification -> ELIGIBLE',g.ev1.state==='AWAITING_VERIFICATION'&&has(g.ev1,'EVIDENCE_UNSUPPORTED')&&g.ev1.needs.includes('VERIFY_EVIDENCE')&&g.ev2.state==='ELIGIBLE',JSON.stringify([g.ev1,g.ev2]));
T('S3-EVD-2','HEADLESS','rejected evidence is ignored and reported; invalid calendar date (2026-02-30) refused',has(g.ev3,'EVIDENCE_REJECTED')&&g.ev3.state==='AWAITING_VERIFICATION'&&g.badDate===false,JSON.stringify(g.ev3));
T('S3-PRE-1','HEADLESS','prerequisite met -> eligible; prerequisite expired -> dependent INELIGIBLE naming it; prerequisite unestablished -> AWAITING',g.preMet.state==='ELIGIBLE'&&has(g.preMet,'PREREQUISITE_MET')&&g.preFail.state==='INELIGIBLE'&&has(g.preFail,'PREREQUISITE_NOT_MET')&&g.preMissing.state==='AWAITING_VERIFICATION',JSON.stringify([g.preMet.state,g.preFail.state,g.preMissing.state]));
T('S3-PRE-2','HEADLESS','prerequisite cycle and unknown prerequisite terminate and ask for configuration correction',has(g.cyc,'PREREQUISITE_CYCLE')&&g.cyc.state==='AWAITING_VERIFICATION'&&has(g.unk,'PREREQUISITE_UNKNOWN'),JSON.stringify([g.cyc.codes,g.unk.codes]));
T('S3-REC-1','HEADLESS','recency: 3 verified events in window -> eligible; event outside window not counted -> not met',g.recOk.state==='ELIGIBLE'&&g.recNo.state==='INELIGIBLE'&&has(g.recNo,'RECENCY_NOT_MET'),JSON.stringify([g.recOk.state,g.recNo.state]));
// ---- tasks, approval, immutability, determinism, performance
const tk=await E(()=>{const asof='2026-12-24';const o={};const crewBefore=JSON.stringify(Store.get('crew'));
 const ds=YRules.evaluateAll({asof});const pl=YRules.plan(ds);o.n=pl.length;o.titles=pl.map(x=>x.title);o.kinds=[...new Set(pl.map(x=>x.kind))];
 o.dry=YRules.applyTasks(pl,{dry:true}).created;o.tasksAfterDry=Store.get('tasks').filter(t=>t.source==='RULES_ENGINE').length;
 const a=YRules.applyTasks(pl);o.created=a.created;const b=YRules.applyTasks(YRules.plan(YRules.evaluateAll({asof})));o.second=b.created;o.skipped=b.skipped;
 const ts=Store.get('tasks').filter(t=>t.source==='RULES_ENGINE');o.deptTasks=ts.filter(t=>t.subject_ref.kind==='DEPARTMENT').length;o.crewTasks=ts.filter(t=>t.subject_ref.kind==='CREW').length;o.stages=[...new Set(ts.map(t=>t.lifecycle_stage))];
 o.ruleIds=Store.get('rules')?0:0;const ids=YData.live('rules').map(r=>r.rule_id).concat(YData.live('rules').map(r=>r.id),Store.get('crew').map(c=>c.id));o.titleIds=ts.filter(t=>ids.some(x=>x&&t.title.includes(x))).map(t=>t.title).slice(0,2).join(' ## ')||false;o.banned=ts.some(t=>/\b(verify|review|check|follow up|handle)\b/i.test(t.title));
 o.crewUnchanged=JSON.stringify(Store.get('crew'))===crewBefore;
 o.deterministic=JSON.stringify(YRules.evaluateAll({asof}))===JSON.stringify(YRules.evaluateAll({asof}));
 o.draftOps=pl.filter(x=>x.rule_id==='G.DRAFT').map(x=>x.kind);o.refTasks=pl.filter(x=>x.rule_id==='G.REF').length;
 return o});
T('S3-TK-1','HEADLESS','tasks: plan produces department tasks (rule-level) and crew tasks; dry run creates none; second apply creates none (fingerprint dedupe)',tk.n>0&&tk.dry>0&&tk.tasksAfterDry===0&&tk.created>0&&tk.second===0&&tk.deptTasks>0&&tk.crewTasks>0,JSON.stringify({n:tk.n,dry:tk.dry,created:tk.created,second:tk.second,dept:tk.deptTasks,crew:tk.crewTasks}));
T('S3-TK-2','HEADLESS','titles come only from formatTaskTitle: no ids/rule codes, none starts with the banned vague verbs; carry lifecycle_stage',!tk.titleIds&&!tk.banned&&tk.stages.every(s=>['Verification','Evidence','Planning'].includes(s)),JSON.stringify({ids:tk.titleIds,banned:tk.banned,stages:tk.stages}));
T('S3-TK-3','HEADLESS','unverified (DRAFT) rule produces verification work only; reference rule produces none',tk.draftOps.every(k=>['VERIFY_RULE','OBTAIN_INFORMATION','RESOLVE_CONFLICT'].includes(k))&&tk.refTasks===0,JSON.stringify(tk.draftOps));
T('S3-TK-4','HEADLESS','running the engine never modifies crew records; evaluation is deterministic',tk.crewUnchanged&&tk.deterministic,'');
const ap=await E(()=>{const o={};const curId=Store.get('crew').find(x=>x.name==='CurrentCap').id;const before=JSON.stringify(Store.get('crew').find(x=>x.id===curId));
 const pr=YRules.propose(curId,'G.EVREQ','TEST_STATUS');o.proposed=pr.ok&&pr.record.approval.state==='PROPOSED';o.unchangedAfterPropose=JSON.stringify(Store.get('crew').find(x=>x.id===curId))===before&&!pr.record.qualification_status;
 const role=YPTRMS.STATE.session.role;YPTRMS.STATE.session.role='Staff';o.staffApprove=YRules.approve(pr.record.id,'APPROVED').ok;YPTRMS.STATE.session.role=role;
 o.stillProposed=YData.live('qualStates').find(x=>x.id===pr.record.id).approval.state==='PROPOSED';
 o.sameAdminDenied=YRules.approve(pr.record.id,'APPROVED','test').ok===false;YRules.setApprovers({roles:['Admin'],separate_proposer:false});/* REMEDIATION DEF-007: default is now fail-closed; this scenario opts out explicitly */
 o.adminApprove=YRules.approve(pr.record.id,'APPROVED','test').ok;const q=YData.live('qualStates').find(x=>x.id===pr.record.id);o.final=q.approval.state+'/'+q.qualification_status+'/'+q.approval.by;o.twice=YRules.approve(pr.record.id,'REJECTED').ok;
 o.hist=YData.history.list().filter(h=>/APPROVED|PROPOSED/.test(JSON.stringify(h))).length;o.chain=YData.history.verify().tampered.length===0;return o});
T('S3-AP-1','HEADLESS','status change: engine only PROPOSES; same-admin approval denied by default (DEF-007); non-admin approval refused; admin approval recorded with approver/time; cannot be decided twice; history chain intact',ap.proposed&&ap.unchangedAfterPropose&&ap.staffApprove===false&&ap.sameAdminDenied&&ap.stillProposed&&ap.adminApprove&&/APPROVED\/TEST_STATUS\//.test(ap.final)&&ap.twice===false&&ap.hist>=2&&ap.chain,JSON.stringify(ap));
const im=await E(()=>{const asof='2026-12-24';const id=Store.get('crew').find(x=>x.name==='CurrentCap').id;const r=YRules.run({asof,store:true});const snap=YData.live('reqInstances').filter(x=>x.subject_ref.id===id&&x.rule_id==='P.A')[0];const v1=snap&&snap.rule_version;
 YRules.saveRule(Object.assign({},YRules.currentRule('P.A'),{id:undefined,title:'P.A edited',requirement:{type:'VALIDITY',name:'Different Cred'}}));
 const snap2=YData.live('reqInstances').filter(x=>x.subject_ref.id===id&&x.rule_id==='P.A')[0];const now=YRules.evaluate(id,{asof}).find(x=>x.rule_id==='P.A');
 const evCount=YData.live('evidence').length;return{v1,sameSnap:snap2.rule_version===v1&&snap2.state===snap.state,nowVersion:now.rule_version,evCount,counts:r.counts}});
T('S3-IM-1','HEADLESS','editing a rule does not rewrite stored evaluation snapshots (they keep rule_version) and does not touch evidence; new evaluations use the new version',im.sameSnap&&im.nowVersion===im.v1+1,JSON.stringify(im));
const pf=await E(()=>{const base=Store.get('crew')[0];for(let i=0;i<300;i++)Store.add('crew',Object.assign({},base,{id:undefined,name:'Perf'+i,fleet:'TESTFLEET',creds:[{name:'Test Cred',expiry:'2027-06-01'}]}));const t0=performance.now();const ds=YRules.evaluateAll({asof:'2026-12-24'});const ms=performance.now()-t0;return{ms:Math.round(ms),n:ds.length,crew:Store.get('crew').length}});
T('S3-PF-1','HEADLESS','performance: full evaluation of '+'~320 crew x all rules under 3 seconds (headless desktop Chromium; not measured on a phone)',pf.ms<3000,JSON.stringify(pf));

// ---- UI (390px)
await E(()=>{YRules.activeRules().forEach(r=>{if(r.status!=='RETIRED')YRules.retireRule(r.rule_id,'ui scenario isolation')});Store.get('tasks').filter(x=>(x.source==='RULES_ENGINE'||x.origin==='RULES_ENGINE')).forEach(x=>{x.done=true})});
await E(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(900);
const clk=async(sel)=>{await E(s=>document.querySelector(s).scrollIntoView({block:'center'}),sel);const r=await E(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},sel);await p.mouse.click(r[0],r[1])};
const u1=await E(()=>({card:!!document.getElementById('yfS3Card'),sw:document.documentElement.scrollWidth,iw:innerWidth}));
T('S3-UI-1','HEADLESS','Rules card visible to administrator; no horizontal overflow at 390px',u1.card&&u1.sw<=u1.iw+1,JSON.stringify(u1));
await E(()=>{document.querySelector('#yfS3Card details').open=true});
await p.fill('#yfS3Json','{bad');await clk('#yfS3Store');const m1=await p.innerText('#yfS3Msg');
const good=JSON.stringify({rule_id:'UI.RULE',title:'Ui test requirement',status:'SYNTHETIC_DEMO',applicability:{all:true},requirement:{type:'VALIDITY',name:'Class 1 Medical'},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]});
await E(v=>{document.getElementById('yfS3Json').value=v},good);await clk('#yfS3Store');await p.waitForTimeout(300);
const u2=await E(()=>({stored:!!YRules.currentRule('UI.RULE'),listed:document.getElementById('yfS3Card').innerText.includes('Ui test requirement')}));
T('S3-UI-2','HEADLESS','real mouse: invalid JSON rejected, IMMEDIATE valid second click stores rule version 1 and lists it',/Not valid JSON/.test(m1)&&u2.stored&&u2.listed,m1.slice(0,30)+JSON.stringify(u2));
await clk('#yfS3Demo');await p.waitForTimeout(400);
const u3=await E(()=>({demo:YRules.activeRules().filter(r=>r.status==='SYNTHETIC_DEMO'&&/^DEMO\./.test(r.rule_id)).length,txt:document.getElementById('yfS3Card').innerText.includes('synthetic demonstration')}));
T('S3-UI-3','HEADLESS','loading demonstration rules stores 3 labelled SYNTHETIC_DEMO rules',u3.demo===3&&u3.txt,JSON.stringify(u3));
const cid=await E(()=>Store.get('crew').find(x=>x.name&&/Faisal/.test(x.name)).id);await E(id=>{document.getElementById('yfS3Crew').value=id},cid);await clk('#yfS3Explain');
const u4=await p.innerText('#yfS3Out');
T('S3-UI-4','HEADLESS','Explain eligibility shows each rule, its state and the reasons with fact class',/Demo: medical certificate validity/.test(u4)&&/(Eligible|Not eligible|Awaiting verification)/.test(u4)&&/\[(confirmed|missing|unverified)/.test(u4),u4.slice(0,200));
await clk('#yfS3Run');const u5=await p.innerText('#yfS3Out');
T('S3-UI-5','HEADLESS','Evaluate all crew reports counts and the number of tasks that would be generated',/evaluations as of/.test(u5)&&/Tasks that would be generated/.test(u5),u5.slice(0,160));
// ---- D3: evaluation snapshot UI
const sc0=await E(()=>({inst:YData.live('reqInstances').length,rules:YData.live('rules').length,ev:YData.live('evidence').length,tasks:Store.get('tasks').length,dec:YRules.run({}).decisions.length,eng:YData.live('reqInstances').filter(x=>x.generated_by==='engine').length}));
await clk('#yfS3Snap');await p.waitForTimeout(500);
const sn1=await E(()=>({txt:document.getElementById('yfS3Out').innerText,info:document.getElementById('yfS3SnapInfo').innerText,eng:(l=>({length:l.length,ok:l.every(x=>x.rule_id&&x.rule_version!=null&&x.state&&x.asof&&x.subject_ref&&x.subject_ref.id)}))(YData.live('reqInstances').filter(x=>x.generated_by==='engine')),rules:YData.live('rules').length,ev:YData.live('evidence').length,tasks:Store.get('tasks').length}));
T('S3-SNAP-1','HEADLESS','Save evaluation snapshot (real mouse, confirmation accepted) stores exactly one record per evaluation (crew x rule), each with rule id, rule version, state and as-of date, and reports it',sc0.dec>0&&sn1.eng.length===sc0.eng+sc0.dec&&sn1.eng.ok&&new RegExp('\\b'+sc0.dec+'\\b record\\(s\\) stored').test(sn1.txt)&&/Stored evaluation snapshots: \d+ record/.test(sn1.info),JSON.stringify({dec:sc0.dec,n:sn1.eng.length,before:sc0.eng,txt:sn1.txt.slice(0,80)}));
T('S3-SNAP-2','HEADLESS','a snapshot does not change rules, evidence or tasks',sn1.rules===sc0.rules&&sn1.ev===sc0.ev&&sn1.tasks===sc0.tasks,JSON.stringify([sc0,sn1.rules,sn1.ev,sn1.tasks]));
await clk('#yfS3Snap');await p.waitForTimeout(500);
const sn2=await E(()=>({txt:document.getElementById('yfS3Out').innerText,n:YData.live('reqInstances').filter(x=>x.generated_by==='engine').length}));
T('S3-SNAP-3','HEADLESS','saving again the same day is idempotent: 0 stored, all reported as already stored, record count unchanged',sn2.n===sn1.eng.length&&/\b0\b record\(s\) stored/.test(sn2.txt)&&/already stored/.test(sn2.txt),sn2.txt.slice(0,100));
const sn3=await E(()=>{const asof='2027-03-01',before=YData.live('reqInstances').length;const r=YRules.run({asof,store:true});const after=YData.live('reqInstances').length;return{stored:r.stored,added:after-before,dec:r.decisions.length}});
T('S3-SNAP-4','HEADLESS','a different as-of date stores a new snapshot alongside the earlier one (history kept, nothing overwritten)',sn3.stored===sn3.dec&&sn3.added===sn3.dec&&sn3.dec>0,JSON.stringify(sn3));
const sn5=await E(()=>{const asof='2027-05-01';const a=YRules.run({asof,store:true});const cur=YRules.currentRule('UI.RULE');const v0=cur.version;const rr=YRules.saveRule(Object.assign({},cur,{id:undefined,title:'Ui test requirement edited'}));const nv=YRules.currentRule('UI.RULE').version;const b=YRules.run({asof,store:true});const olds=YData.live('reqInstances').filter(x=>x.rule_id==='UI.RULE'&&x.asof===asof&&x.rule_version===v0).length,news=YData.live('reqInstances').filter(x=>x.rule_id==='UI.RULE'&&x.asof===asof&&x.rule_version===nv).length;return{v0,nv,first:a.stored,second:b.stored,olds,news}});
T('S3-SNAP-7','HEADLESS','after a rule is edited (new version), the same-day snapshot stores the new version alongside the old one: only that rule is re-stored and the earlier version stays unchanged',sn5.nv>sn5.v0&&sn5.second>0&&sn5.second<sn5.first&&sn5.olds>0&&sn5.news===sn5.second,JSON.stringify(sn5));
const sn4=await E(()=>{const n0=YData.live('reqInstances').length;const s=window.YPTRMS.STATE.session,r=s.role;s.role='Staff';YS3UI.paint();const o={btn:!!document.getElementById('yfS3Snap'),card:!!document.getElementById('yfS3Card')};s.role=r;YS3UI.paint();o.back=!!document.getElementById('yfS3Snap');let denied=false;const s2=window.YPTRMS.STATE.session;s2.role='Staff';try{YRules.run({store:true,asof:'2027-04-01'})}catch(e){denied=true}s2.role=r;o.denied=denied;o.unchanged=YData.live('reqInstances').length===n0;return o});
T('S3-SNAP-5','HEADLESS','non-administrators get no snapshot button, and the engine itself refuses to store a snapshot for them (DENIED, nothing written); the button returns for the administrator',!sn4.btn&&sn4.denied&&sn4.back&&sn4.unchanged,JSON.stringify(sn4));
const sb=await E(()=>{const b=document.getElementById('yfS3Snap').getBoundingClientRect();const c=document.getElementById('yfS3Card').getBoundingClientRect();return{h:b.height,w:b.width,right:b.right,vw:innerWidth,cardRight:c.right}});
T('S3-SNAP-6','HEADLESS','at 390px the snapshot button is at least 40px tall and inside the viewport',sb.h>=40&&sb.right<=sb.vw,JSON.stringify(sb));
await clk('#yfS3Gen');await p.waitForTimeout(500);
const u6=await E(()=>({n:Store.get('tasks').filter(t=>(t.source==='RULES_ENGINE'||t.origin==='RULES_ENGINE')&&!t.done).length,out:document.getElementById('yfS3Out').innerText}));
await clk('#yfS3Gen');await p.waitForTimeout(500);const u7=await E(()=>Store.get('tasks').filter(t=>(t.source==='RULES_ENGINE'||t.origin==='RULES_ENGINE')&&!t.done).length);
T('S3-UI-6','HEADLESS','Generate tasks creates tasks; pressing it again creates no duplicates',u6.n>0&&u7===u6.n,JSON.stringify({first:u6.n,second:u7}));
await E(()=>document.querySelector('#tabs [data-tab="dashboard"]').click());await p.waitForTimeout(1500);
const u8=await E(()=>({cnt:(document.getElementById('dTaskCnt')||{}).innerText,ours:Store.get('tasks').filter(t=>(t.source==='RULES_ENGINE'||t.origin==='RULES_ENGINE')&&!t.done).length,sw:document.documentElement.scrollWidth,iw:innerWidth}));
T('S3-UI-7','HEADLESS','generated tasks are counted in the dashboard Tasks to Do list (badge >= generated open tasks) without overflow at 390px',parseInt(u8.cnt,10)>=u8.ours&&u8.ours>0&&u8.sw<=u8.iw+1,JSON.stringify(u8));
await E(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(600);
const u9=await E(()=>{const role=YPTRMS.STATE.session.role;YPTRMS.STATE.session.role='Staff';YS3UI.paint();const hidden=!document.getElementById('yfS3Card');YPTRMS.STATE.session.role=role;return hidden});
T('S3-UI-8','HEADLESS','Rules card removed for a non-administrator role (application-level only)',u9,'');
const br=await E(async()=>{const before=Store.get('tasks').filter(t=>(t.source==='RULES_ENGINE'||t.origin==='RULES_ENGINE')&&!t.done).length;try{await YFormsBrain9.reconcileAll({reason:'s3-test',noAI:true})}catch(e){return{err:e.message}}const after=Store.get('tasks').filter(t=>(t.source==='RULES_ENGINE'||t.origin==='RULES_ENGINE')&&!t.done).length;return{before,after}});
T('S3-BR-1','HEADLESS','Task Generator reconcile (Brain9) does not purge or alter engine-generated tasks',br.before>0&&br.before===br.after,JSON.stringify(br));

// ---- S3 closure: approver roles, strict titles, form editor
await E(()=>{/* REMEDIATION DEF-006: retired rules are no longer evaluated, so the scenario rule is re-saved as active */YRules.saveRule({rule_id:'G.EVREQ',title:'G.EVREQ',status:'SYNTHETIC_DEMO',applicability:{fleets:['TESTFLEET']},requirement:{type:'COURSE',name:'Ev Course',interval:{value:12,unit:'CALENDAR_MONTHS',basis:'SYNTHETIC'}},warning_days:{value:30,basis:'SYNTHETIC'},evidence:{required:false},sources:[{authority:'SYNTHETIC'}]})});
const ar=await E(()=>{const o={};const role0=YPTRMS.STATE.session.role;const curId=Store.get('crew').find(x=>x.name==='CurrentCap').id;
 o.defaults=JSON.stringify(YRules.approverCfg());
 const mkp=()=>YRules.propose(curId,'G.EVREQ','TEST_STATUS_'+Math.random().toString(36).slice(2,5)).record.id;
 let id=mkp();YPTRMS.STATE.session.role='Manager';o.mgrDefault=YRules.approve(id,'APPROVED','x').ok;YPTRMS.STATE.session.role=role0;
 o.cfgStaffDenied=(()=>{YPTRMS.STATE.session.role='Staff';const r=YRules.setApprovers({roles:['Staff']});YPTRMS.STATE.session.role=role0;return r.ok===false})();
 o.readOnlyRejected=YRules.setApprovers({roles:['Read-Only']}).ok===false;o.emptyRejected=YRules.setApprovers({roles:[]}).ok===false;
 o.set=YRules.setApprovers({roles:['Admin','Manager'],require_rationale:true,separate_proposer:false}).ok;
 YPTRMS.STATE.session.role='Manager';o.mgrNoRationale=YRules.approve(id,'APPROVED','').ok;o.mgrOk=YRules.approve(id,'APPROVED','Reviewed against the confirmed record').ok;
 const id2=mkp();YPTRMS.STATE.session.role='Staff';o.staffAfter=YRules.approve(id2,'APPROVED','x').ok;YPTRMS.STATE.session.role=role0;
 const q=YData.live('qualStates').find(x=>x.id===id);o.rec=q.approval.state+'/'+q.approval.role+'/'+!!q.approval.at;
 o.sepSet=YRules.setApprovers({roles:['Admin','Manager'],separate_proposer:true}).ok;const id3=mkp();o.sepBlocked=YRules.approve(id3,'APPROVED','x').ok===false;
 YRules.setApprovers({roles:['Admin'],require_rationale:true,separate_proposer:false});
 o.denials=YData.history.list().filter(h=>h.kind==='APPROVAL_DENIED').length;o.chain=YData.history.verify().tampered.length===0;return o});
T('S3-AC-1','HEADLESS','approver roles configurable: default Administrator only; Manager denied until configured, then allowed with rationale; Staff still denied; Read-Only/empty rejected; non-admin cannot change settings',ar.defaults.includes('"Admin"')&&!ar.mgrDefault&&ar.cfgStaffDenied&&ar.readOnlyRejected&&ar.emptyRejected&&ar.set&&!ar.mgrNoRationale&&ar.mgrOk&&!ar.staffAfter&&/APPROVED\/Manager\/true/.test(ar.rec),JSON.stringify(ar));
T('S3-AC-2','HEADLESS','optional separation of proposer/approver enforced when configured; denied attempts are written to the hash-chained history; chain valid',ar.sepSet&&ar.sepBlocked&&ar.denials>=3&&ar.chain,JSON.stringify({sep:ar.sepBlocked,den:ar.denials,chain:ar.chain}));
const tt=await E(()=>{const d={rule_title:'  Medical   certificate ',subject:{name:' Test   Person '}};const ok=YRules.formatTaskTitle({kind:'ARRANGE_RENEWAL',decision:d,need:{}});const a=YRules.formatTaskTitle({kind:'ARRANGE_RENEWAL',decision:d,need:{}});
 const bad=(x)=>{try{YRules.formatTaskTitle(x);return false}catch(e){return e.code==='TITLE_INPUT'}};
 return{ok,same:ok===a,noName:bad({kind:'ARRANGE_RENEWAL',decision:{rule_title:'X rule',subject:{name:''}},need:{}}),noTitle:bad({kind:'OBTAIN_EVIDENCE',decision:{rule_title:' ',subject:{name:'A B'}},need:{}}),noDecision:bad({kind:'OBTAIN_EVIDENCE'}),unknownKind:bad({kind:'MADE_UP',decision:d}),deptNoName:(()=>{try{return/Obtain Yemenia confirmation/.test(YRules.formatTaskTitle({kind:'VERIFY_RULE',decision:{rule_title:'Rule T'}}))}catch(e){return false}})()}});
T('S3-TT-1','HEADLESS','formatTaskTitle is deterministic, normalises whitespace, and REJECTS missing components (no "undefined"/partial titles); unknown kinds rejected',tt.ok==='Arrange renewal of Medical certificate for Test Person'&&tt.same&&tt.noName&&tt.noTitle&&tt.noDecision&&tt.unknownKind&&tt.deptNoName,JSON.stringify(tt));
// form editor, real mouse
await E(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(700);await E(()=>YS3UI.paint());
const sel=async(id,val)=>p.selectOption('#'+id,val);
await E(()=>document.getElementById('rfId').scrollIntoView({block:'center'}));
await p.fill('#rfId','FORM.RULE');await p.fill('#rfTitle','Form editor requirement');await sel('rfStatus','VERIFIED_YEMENIA');await p.fill('#rfName','Form Cred');await p.fill('#rfIntV','12');await sel('rfIntU','CALENDAR_MONTHS');await sel('rfIntB','CONFIRMED');await sel('rfScope','sel');
const fleet=await E(()=>document.querySelector('#rfFleets option')&&document.querySelector('#rfFleets option').value);await p.selectOption('#rfFleets',fleet);
await E(()=>{const o=[...document.querySelectorAll('#rfPre option')];if(o[0])o[0].selected=true});
await clk('#yfS3FormStore');const e1=await p.innerText('#yfS3Msg');
T('S3-FE-1','HEADLESS','form editor: VERIFIED_YEMENIA without recorded evidence is refused with the reason shown, nothing stored',/VERIFIED_YEMENIA requires/.test(e1)&&!(await E(()=>!!YRules.currentRule('FORM.RULE'))),e1.slice(0,120));
await sel('rfStatus','DRAFT');await clk('#yfS3FormStore');await p.waitForTimeout(300);
const fe=await E(()=>{const r=YRules.currentRule('FORM.RULE');return r&&{v:r.version,iv:r.requirement.interval,ap:r.applicability,pre:r.prerequisites,st:r.status,src:r.sources[0].authority}});
T('S3-FE-2','HEADLESS','form editor (real mouse, immediately after the refusal): corrected form stores version 1 with interval, selected applicability, prerequisite and source authority',fe&&fe.v===1&&fe.iv.value===12&&fe.iv.basis==='CONFIRMED'&&fe.ap.fleets.length===1&&fe.pre.length===1&&fe.st==='DRAFT'&&fe.src==='PROPOSED',JSON.stringify(fe));
await E(()=>{document.querySelector('[data-edit="FORM.RULE"]').click()});await p.waitForTimeout(200);await p.fill('#rfTitle','Form editor requirement edited');await clk('#yfS3FormStore');await p.waitForTimeout(300);
const fe2=await E(()=>{const v=YRules.ruleVersions('FORM.RULE');return{n:v.length,t:v[v.length-1].title,link:v[0].superseded_by===v[1].id,keptInterval:v[1].requirement.interval.value}});
T('S3-FE-3','HEADLESS','editing an existing rule through the form loads its values and stores version 2 (version 1 retained and linked)',fe2.n===2&&/edited/.test(fe2.t)&&fe2.link&&fe2.keptInterval===12,JSON.stringify(fe2));
const apui=await E(()=>{const curId=Store.get('crew').find(x=>x.name==='CurrentCap').id;window.__ydsQ.push('ui rationale');const pr=YRules.propose(curId,'G.EVREQ','UI_STATUS');YS3UI.paint();const a=document.querySelector('[data-ap="APPROVED"][data-id="'+pr.record.id+'"]');if(!a)return{noLink:true};a.click();return{pid:pr.record.id}});await p.waitForTimeout(600);Object.assign(apui,await E(id=>{const q=YData.live('qualStates').find(x=>x.id===id);return{state:q.approval.state,note:q.approval.note}},apui.pid));
T('S3-FE-4','HEADLESS','pending proposals are listed in Settings and can be approved with a rationale by an authorised user',apui.state==='APPROVED'&&apui.note==='ui rationale',JSON.stringify(apui));
const ov=await E(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
T('S3-FE-5','HEADLESS','form editor and approvals render at 390px with no horizontal overflow',ov.sw<=ov.iw+1,JSON.stringify(ov));
T('S3-ER-1','HEADLESS','no page errors during the S3 scenarios',errs.length===0,errs.slice(0,3).join('|'));

await p.close&&0;
const out2=await b.close();
fs.writeFileSync(R+'tests/s3_results.json',JSON.stringify({results:RES},null,1));
console.log('TOTAL',RES.filter(x=>x.pass).length,'pass',RES.filter(x=>!x.pass).length,'fail');process.exit(0)})();
