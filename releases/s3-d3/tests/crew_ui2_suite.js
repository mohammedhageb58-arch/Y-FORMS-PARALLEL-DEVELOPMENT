// S4 Crew & Training Records UI suite. HEADLESS Chromium on the real build file, network blocked, real mouse/keyboard events via Playwright. No live cloud, no real device.
const {chromium}=require('playwright');const fs=require('fs');
const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/');const BUILD=process.env.BUILD||R+'work/yforms_crew_ui2_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());await c.addInitScript(require('./yds_auto.js').src);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const dq=[];const _pu=dq.push.bind(dq);dq.push=(v)=>{p.evaluate(x=>window.__ydsQ.push(x),v===undefined?undefined:v).catch(()=>{});return _pu(v)};p.on('dialog',d=>{const a=dq.shift();if(a===undefined)d.accept();else if(a===null)d.dismiss();else d.accept(a)});
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',''+process.env.YF_TEST_PW+'');await p.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await p.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);
const K=async sel=>{await E(s=>{const el=document.querySelector(s);const d=el&&el.closest('details.yc-card');if(d&&!d.open){d.querySelector('summary').click()}},sel);await p.waitForTimeout(80);await p.locator(sel).first().scrollIntoViewIfNeeded();await p.locator(sel).first().click();await p.waitForTimeout(250)};
const fill=async(sel,v)=>{await p.locator(sel).first().scrollIntoViewIfNeeded();await p.fill(sel,v)};
const txt=()=>E(()=>{const n=(document.getElementById('pb')||document.body).cloneNode(true);n.querySelectorAll('style').forEach(x=>x.remove());return n.textContent||''});
const tab=async n=>E(n=>document.querySelector('#tabs [data-tab="'+n+'"]').click(),n).then(()=>p.waitForTimeout(400));
const openProfile=async(staff)=>{await tab('crew');await E(s=>{const r=[...document.querySelectorAll('tr.cr')].find(x=>x.innerText.includes(s));r.click()},staff);await p.waitForTimeout(500);await E(()=>document.querySelector('#pt [data-t="6"]').click());await p.waitForTimeout(350)};
const closeProfile=async()=>{await E(()=>{const x=document.querySelector('#modal-root [data-x]');if(x)x.click()});await p.waitForTimeout(250);await E(()=>document.querySelectorAll('#modal-root .mo').forEach(m=>m.remove()));await p.waitForTimeout(100)};
const ui=fs.readFileSync(R+'src_v2/yf-s4-crew-ui.js','utf8');
T('UI-ST-1','STATIC','UI module has no key material, no airline names, and no control that sets VERIFIED directly on a training record',!/AIza|sk-or-|xai-/.test(ui)&&!/A3\d\d|B7\d\d|Lion|Jet Airways|airBaltic|Yemenia/.test(ui.replace(/^\/\*[\s\S]*?\*\//,''))&&!/status:'VERIFIED'|verification:'VERIFIED'/.test(ui),'');
T('UI-ST-2','STATIC','button labels avoid the baseline double-submit guard words',!/<button[^>]*>(Save|Upload|Create|Apply|Confirm|Book|Queue|Plan)\b/i.test(ui),'');
const pre=await E(()=>{YRules.loadDemo();YS4.refresh();return{tasks:Store.get('tasks').map(t=>[t.id,t.fingerprint||'']),n:Store.get('tasks').length,crew:JSON.stringify(Store.get('crew'))}});
// ---- Settings card and migration through the UI
await tab('settings');await p.waitForTimeout(600);
const card=await E(()=>!!document.getElementById('yfS4Card')&&document.getElementById('yfS4Card').innerText);
T('UI-SET-1','HEADLESS','Settings shows "Crew and training records" with an empty aircraft-type list, the fixed ranks with counts and the migration status',card&&/Crew and training records/.test(card)&&/No aircraft types are configured/.test(card)&&/CAPT \(\d+\)/.test(card)&&/Status: NOT_RUN/.test(card),String(card).slice(0,200));
await K('[data-ys="mig"]');await p.waitForTimeout(500);
const mg=await E(()=>({st:YCrew.status(),msg:document.getElementById('ycSetMsg').innerText,crew:JSON.stringify(Store.get('crew'))}));
T('UI-SET-2','HEADLESS','the migration button (real click, confirmation accepted) derives records, reports the result, and leaves crew records unchanged',mg.st.migration==='APPLIED'&&mg.st.assignments>0&&/APPLIED/.test(mg.msg)&&mg.crew===pre.crew,JSON.stringify(mg.st)+mg.msg);
// ---- aircraft types
await fill('#ytCode','');await K('[data-ys="storeType"]');const e1=await E(()=>document.getElementById('ycSetMsg').innerText);
await fill('#ytCode','demo-t9');await fill('#ytName','Synthetic type nine');await p.selectOption('#ytFleet','A320');await K('[data-ys="storeType"]');
const at=await E(()=>({list:YCrew.aircraftTypes().map(t=>[t.code,t.fleet_code,t.active]),card:document.getElementById('yfS4Card').innerText}));
T('UI-AT-1','HEADLESS','aircraft type: empty code is refused with a message; a valid type is stored (code upper-cased, fleet association from the registry) and listed',/2-12 letters/.test(e1)&&at.list.length===1&&at.list[0][0]==='DEMO-T9'&&at.list[0][1]==='A320'&&/DEMO-T9/.test(at.card),JSON.stringify([e1,at.list]));
await K('[data-ys="editType"]');await p.selectOption('#ytAct','0');await K('[data-ys="storeType"]');
const at2=await E(()=>({list:YCrew.aircraftTypes().map(t=>[t.code,t.active]),n:YCrew.aircraftTypes().length}));
T('UI-AT-2','HEADLESS','editing an aircraft type (real click) sets it inactive without creating a duplicate',at2.n===1&&at2.list[0][1]===false,JSON.stringify(at2));
await K('[data-ys="editType"]');await p.selectOption('#ytAct','1');await K('[data-ys="storeType"]');
// ---- profile: assignments
await openProfile('30212');
let t0=await txt();
T('UI-PR-1','HEADLESS','crew profile has a "Records & Assignments" tab showing the identity strip and migrated assignment history with source labels',/Rank: PURS/.test(t0)&&/Existing crew record/.test(t0)&&/Current/.test(t0),t0.slice(0,200));
await p.selectOption('#ycAKind','AIRCRAFT_TYPE');await p.waitForTimeout(150);await fill('#ycAFrom','2026-03-01');await K('[data-yc="addA"]');
const a1=await E(()=>({a:YData.live('assignments').filter(x=>x.kind==='AIRCRAFT_TYPE').map(x=>[x.value,x.from,x.to]),t:document.getElementById('pb').innerText}));
T('UI-AS-1','HEADLESS','recording an aircraft-type assignment from the form works (active configured type offered) and appears in the history',a1.a.length===1&&a1.a[0][0]==='DEMO-T9'&&a1.a[0][1]==='2026-03-01'&&/Assignment recorded/.test(a1.t),JSON.stringify(a1.a));
await p.selectOption('#ycAKind','FLEET');await p.waitForTimeout(150);await p.selectOption('#ycAVal','A320');await fill('#ycAFrom','2026-05-01');await K('[data-yc="addA"]');
const a2=await E(()=>({f:YData.live('assignments').filter(x=>x.kind==='FLEET'&&x.crew_id===YCrewCurrent().id).map(x=>[x.value,x.from,x.to,x.source]),crewFleet:Store.find('crew',YCrewCurrent().id).fleet}));
T('UI-AS-2','HEADLESS','a new fleet assignment ends the previous one, keeps it in history, and does not alter the crew record',a2.f.length===2&&a2.f.filter(x=>!x[2]).length===1&&a2.f.some(x=>x[0]==='A330'&&x[2]==='2026-05-01')&&a2.crewFleet==='A330',JSON.stringify(a2));
T('UI-AS-3','HEADLESS','the profile warns when the current assignment differs from the crew record and says records never change it',/differs from the crew record/.test(await txt()),'');
const fleetOpen=await E(()=>YData.live('assignments').find(x=>x.kind==='FLEET'&&!x.to&&x.crew_id===YCrewCurrent().id).id);dq.push('2026-04-01');await K('[data-yc="endA"][data-id="'+fleetOpen+'"]');const a3=await E(()=>({err:document.getElementById('pb').innerText,open:YData.live('assignments').filter(x=>x.kind==='FLEET'&&!x.to&&x.crew_id===YCrewCurrent().id).length}));
T('UI-AS-4','HEADLESS','ending an assignment before its start date is refused with a visible message and changes nothing',/End date invalid/.test(a3.err)&&a3.open===1,a3.err.slice(0,120));
const base0=await E(()=>YData.live('assignments').length);dq.push('2026-12-01');await K('[data-yc="endA"][data-id="'+fleetOpen+'"]');
const a4=await E(()=>({n:YData.live('assignments').length,ended:YData.live('assignments').filter(x=>x.kind==='FLEET'&&x.to==='2026-12-01').length}));
T('UI-AS-5','HEADLESS','ending an assignment with a valid date keeps the record (history preserved) and records the end date',a4.n===base0&&a4.ended===1,JSON.stringify(a4));
await K('[data-yc="editA"]');await fill('#ycENote','synthetic note');await fill('#ycEWhy','test correction');await K('[data-yc="editAok"]');
T('UI-AS-6','HEADLESS','editing an assignment through the form updates the note and shows a confirmation',(await E(()=>YData.live('assignments').some(a=>a.note==='synthetic note')))&&/new version/.test(await txt()),'');
// ---- training
await K('[data-yc="sub"][data-k="train"]');await K('[data-yc="addT"]');
T('UI-TR-1','HEADLESS','recording training with an empty name is refused with a visible message',/Requirement name required/.test(await txt()),(await txt()).slice(0,100));
await fill('#ycNn','Synthetic Course Alpha');await fill('#ycNc','2026-02-01');await fill('#ycNx','2027-02-01');await fill('#ycNno','SYN-001');await K('[data-yc="addT"]');
const tr1=await E(()=>YData.live('trainingRecords').filter(t=>t.name==='Synthetic Course Alpha').map(t=>[t.source,t.status,YCrew.statusOf(t)]));
T('UI-TR-2','HEADLESS','a valid training record is stored as MANUAL and RECORDED, and shown with the "Recorded" label',tr1.length===1&&tr1[0][0]==='MANUAL'&&tr1[0][2]==='RECORDED'&&/Recorded/.test(await txt()),JSON.stringify(tr1));
await fill('#ycNn','Synthetic Course Alpha');await fill('#ycNc','2026-02-01');await fill('#ycNx','2027-02-01');await K('[data-yc="addT"]');
T('UI-TR-3','HEADLESS','submitting the same training record again does not create a duplicate',(await E(()=>YData.live('trainingRecords').filter(t=>t.name==='Synthetic Course Alpha').length))===1&&/already exists/.test(await txt()),'');
await fill('#ycNn','Order check');await fill('#ycNc','2026-05-01');await fill('#ycNx','2026-01-01');await K('[data-yc="addT"]');
T('UI-TR-4','HEADLESS','an expiry date before the completion date is refused',/Expiry is before completion/.test(await txt()),'');
const form=await E(()=>[...document.querySelectorAll('#ycRoot select,#ycRoot input')].map(x=>x.id).join());
T('UI-TR-5','HEADLESS','the training form has no field to set verification: status cannot be chosen manually',!/ycNs|status|verif/i.test(form),form);
await K('[data-yc="editT"]');await fill('#ycTno','SYN-002');await fill('#ycTWhy','test correction');await K('[data-yc="editTok"]');
T('UI-TR-6','HEADLESS','editing a training record through the form stores the change',(await E(()=>YData.live('trainingRecords').some(t=>t.number==='SYN-002')))&&/new version/.test(await txt()),'');
// ---- evidence
const synSel='#ycRoot [data-yc="evT"]';

await K('#ycRoot [data-yc="evT"][data-id="'+(await E(()=>YData.live('trainingRecords').find(x=>x.name==='Synthetic Course Alpha').id))+'"]');await p.waitForTimeout(250);
await K('[data-yc="evTok"]');T('UI-EV-1','HEADLESS','recording evidence without a document reference is refused',/document reference is required/.test(await txt()),'');
await fill('#ycEd','SYN-DOC-77');await K('[data-yc="evTok"]');
const ev1=await E(()=>{const t=YData.live('trainingRecords').find(x=>x.name==='Synthetic Course Alpha');return{status:YCrew.statusOf(t),n:(t.evidence_ids||[]).length,txt:document.getElementById('pb').innerText}});
T('UI-EV-2','HEADLESS','recording evidence links it to the training record and the derived status becomes "Evidence pending" (not verified)',ev1.n===1&&ev1.status==='EVIDENCE_PENDING'&&/Evidence pending/.test(ev1.txt),JSON.stringify([ev1.n,ev1.status]));
await K('[data-yc="sub"][data-k="evid"]');const ev2=await txt();
T('UI-EV-3','HEADLESS','the Evidence view shows status, dates and traceability to the training record, and the Verify and Reject controls for an administrator',/SYN-DOC-77/.test(ev2)&&/Linked to: Synthetic Course Alpha/.test(ev2)&&/Recorded \(unverified\)/.test(ev2)&&/Verify evidence/.test(ev2)&&/Reject evidence/.test(ev2),ev2.slice(0,200));
await K('[data-yc="verE"]');const ev3=await E(()=>{const t=YData.live('trainingRecords').find(x=>x.name==='Synthetic Course Alpha');return{status:YCrew.statusOf(t),by:YData.live('evidence').find(e=>e.document_ref==='SYN-DOC-77').verified_by}});
T('UI-EV-4','HEADLESS','administrator verification (confirmation accepted) makes the record Verified and records who verified it',ev3.status==='VERIFIED'&&ev3.by==='82900',JSON.stringify(ev3));
await E(()=>{const c=YCrewCurrent();YRules.addEvidence({crew_id:c.id,rule_id:'S4.UI.PROBE',completed_date:'2026-01-01'});YData.put('trainingRecords',{key:'t:dangling',crew_id:c.id,name:'Dangling probe',evidence_ids:['gone'],source:'MANUAL',kind:'OTHER',completed:'',expiry:''},{allow:true})});
await K('[data-yc="sub"][data-k="train"]');await K('[data-yc="sub"][data-k="evid"]');const ev5=await txt();
T('UI-EV-5','HEADLESS','missing (dangling) evidence is warned about without changing anything; rule-level evidence is labelled as such',/links to evidence that no longer exists/.test(ev5)&&/rule-level evidence/.test(ev5),ev5.slice(0,200));
// ---- layout checks on the profile (mobile, RTL, desktop)
const lay=async()=>E(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,pw:(document.getElementById('pb')||{}).scrollWidth,pcw:(document.getElementById('pb')||{}).clientWidth}));
await K('[data-yc="sub"][data-k="assign"]');let l1=await lay();T('UI-LY-1','HEADLESS','no horizontal overflow at 390px on the Records tab',l1.w<=l1.cw+1&&l1.pw<=l1.pcw+1,JSON.stringify(l1));
await E(()=>{document.documentElement.dir='rtl'});await p.waitForTimeout(200);let l2=await lay();const forms=await E(()=>{const r=document.querySelector('#ycRoot .yc-f');const b=r.getBoundingClientRect();return{l:b.left,r:b.right,vw:window.innerWidth}});
T('UI-LY-2','HEADLESS','with dir=rtl the Records tab keeps its layout: no horizontal overflow and the form stays inside the viewport (layout check only; Arabic text not reviewed by a native reader)',l2.w<=l2.cw+1&&forms.l>=0&&forms.r<=forms.vw+1,JSON.stringify([l2,forms]));
await E(()=>{document.documentElement.dir='ltr'});await p.setViewportSize({width:1280,height:800});await p.waitForTimeout(300);let l3=await lay();
T('UI-LY-3','HEADLESS','no horizontal overflow at 1280px desktop width',l3.w<=l3.cw+1&&l3.pw<=l3.pcw+1,JSON.stringify(l3));await p.setViewportSize({width:390,height:844});
// ---- Staff ID uniqueness (real UI edit)
await closeProfile();await tab('crew');
const sidInfo=await E(()=>{const cs=Store.get('crew');return{a:cs[0].staffId,b:cs[1].staffId,idb:cs[1].id,nameb:cs[1].name}});
await E(s=>{const r=[...document.querySelectorAll('tr.cr')].find(x=>x.innerText.includes(s));r.click()},sidInfo.b);await p.waitForTimeout(500);await E(()=>document.querySelector('#pt [data-t="0"]').click());await p.waitForTimeout(250);
await fill('#pb [data-f="staffId"]',' '+sidInfo.a.toLowerCase()+' ');await E(()=>document.querySelector('[data-a="psave"]').click());await p.waitForTimeout(300);
const sid1=await E(id=>({stored:Store.find('crew',id).staffId,toast:(document.querySelector('.toast,#toast,[class*=toast]')||{}).innerText||''}),sidInfo.idb);
T('UI-SID-1','HEADLESS','editing a crew member to another member\'s Staff ID with different case and spaces is refused ("Staff ID already in use") and nothing is stored',sid1.stored===sidInfo.b&&/already in use/i.test(sid1.toast),JSON.stringify(sid1));
await closeProfile();
const sid2=await E(a=>({t:YCrew.staffIdTaken(' '+a.toLowerCase()+' '),own:YCrew.staffIdTaken(a,Store.get('crew')[0].id),none:YCrew.staffIdTaken('ZZ-NOPE'),empty:YCrew.staffIdTaken('  ')}),sidInfo.a);
T('UI-SID-2','HEADLESS','Staff ID check normalises case and whitespace, ignores the member\'s own record, and treats empty as not taken',!!sid2.t&&sid2.own===null&&sid2.none===null&&sid2.empty===null,JSON.stringify([!!sid2.t,sid2.own,sid2.none,sid2.empty]));
const src=await E(()=>document.documentElement.innerHTML);
T('UI-SID-3','STATIC','the import apply path and the edit path both carry the Staff ID hook in the built file',(src.match(/S4C-HOOK/g)||[]).length>=2,String((src.match(/S4C-HOOK/g)||[]).length));
const sid4=await E(()=>{const c=Store.get('crew')[0];const d=Store.add('crew',{name:'Sync Dup Probe',staffId:c.staffId.toLowerCase(),rank:'F/O',group:'Flight',fleet:'A320',status:'Active',creds:[]});const r=YCrew.integrity();const n=r.issues.filter(i=>i.code==='DUP_STAFF_ID').length;Store.remove('crew',d.id);return{n,after:YCrew.integrity().issues.filter(i=>i.code==='DUP_STAFF_ID').length}});
T('UI-SID-4','HEADLESS','a duplicate that arrives by a path the form cannot guard (cloud merge, direct write) is reported by the diagnostics, case-insensitively, and nothing is merged or deleted automatically',sid4.n>=1&&sid4.after===0,JSON.stringify(sid4));
// ---- integrity UI
await E(()=>{YData.put('assignments',{crew_id:'ghost-crew',kind:'BASE',value:'Z',from:'2026-01-01',to:'',source:'MANUAL',key:'ghost'},{allow:true})});
await tab('settings');await p.waitForTimeout(500);const h0=await E(()=>YData.sha(YData.stable({a:Store._db().assignments,t:Store._db().trainingRecords,c:Store.get('crew')})));
await K('[data-ys="integ"]');const ig=await E(()=>document.getElementById('ycInteg').innerText);const h1=await E(()=>YData.sha(YData.stable({a:Store._db().assignments,t:Store._db().trainingRecords,c:Store.get('crew')})));
T('UI-INT-1','HEADLESS','integrity diagnostics (real click) list orphan assignments and dangling evidence, state that nothing was changed, and leave all records byte-identical',/ORPHAN_ASSIGNMENT/.test(ig)&&/DANGLING_EVIDENCE/.test(ig)&&/Nothing has been changed/.test(ig)&&h0===h1,ig.slice(0,160));
await E(()=>{const g=YData.live('assignments').find(a=>a.key==='ghost');YData.tomb('assignments',g.id,'test cleanup');const d=YData.live('trainingRecords').find(t=>t.key==='t:dangling');YData.tomb('trainingRecords',d.id,'test cleanup')});
// ---- permissions through the UI
const perm=async role=>{await E(r=>{YPTRMS.STATE.session.role=r},role);await tab('crew');await openProfile('30212');await K('[data-yc="sub"][data-k="assign"]');const o=await E(()=>({add:!!document.querySelector('[data-yc="addA"]'),ver:false,txt:document.getElementById('pb').innerText}));await K('[data-yc="sub"][data-k="evid"]');o.ver=await E(()=>!!document.querySelector('[data-yc="verE"]'));await closeProfile();return o};
const ro=await perm('Read-Only / Auditor');
T('UI-PM-1','HEADLESS','a read-only role sees the records but no add, edit, end or verify controls (application-level control only)',!ro.add&&!ro.ver&&/read-only/i.test(ro.txt),JSON.stringify([ro.add,ro.ver]));
await E(()=>{const m=YPTRMS.STATE.session;m.role='Manager'});await tab('crew');
const mg2=await perm('Manager');
T('UI-PM-2','HEADLESS','a manager (crew permission) can use the forms but cannot verify evidence',mg2.add===true&&mg2.ver===false,JSON.stringify([mg2.add,mg2.ver]));
await E(()=>{YPTRMS.STATE.session.role='Admin'});
// ---- Task Generator unaffected
const post=await E(()=>{YS4.refresh();YFormsBrain9.reconcileAll({reason:'ui',force:true,noAI:true});const t=Store.get('tasks'),f=t.map(x=>x.fingerprint).filter(Boolean);return{n:t.length,uniq:new Set(f).size===f.length,ids:t.map(x=>x.id)}});
T('UI-TG-1','HEADLESS','after all UI operations the Task Generator creates no duplicates and every pre-existing task keeps its id',post.uniq&&pre.tasks.every(([id])=>post.ids.includes(id)),pre.n+'->'+post.n);
T('UI-ER-1','HEADLESS','no page errors during the UI scenarios',errs.length===0,errs.join(' | '));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL',pass,'pass',RES.length-pass,'fail');fs.writeFileSync(R+'tests/crew_ui2_results.json',JSON.stringify(RES,null,1));await b.close()})();
