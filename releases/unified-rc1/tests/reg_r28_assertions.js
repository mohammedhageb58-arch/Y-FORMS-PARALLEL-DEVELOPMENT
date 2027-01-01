const {chromium}=require('playwright');const FILE=process.argv[2];
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
await c.route('**/*',r=>{const u=r.request().url();return u.startsWith('file:')||u.startsWith('data:')?r.continue():r.abort()});
await p.goto('file://'+FILE);await p.waitForTimeout(1200);
await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(5000);
const RES=[];const A=(id,scn,exp,act,pass)=>RES.push({id,scn,exp,act:String(act),pass:!!pass,executed:true});
const H0=`window.QT={dd:n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10),rc:()=>YFormsBrain9.reconcileAll({reason:'t',force:true,noAI:true}),W:ms=>new Promise(r=>setTimeout(r,ms)),mk:(n,rank,creds)=>Store.add('crew',{name:n,rank,staffId:'T27'+Math.floor(Math.random()*9e4+1e4),status:'Active',fleet:'A320',creds,courseRecs:[]}),fp:re=>Store.get('tasks').filter(t=>t.source==='BRAIN'&&re.test(t.fingerprint||'')),audit:()=>JSON.parse(localStorage.getItem('YPTRMS_V1')).db.audit||[],oldHash:t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return(h>>>0).toString(36)}}`;
await p.evaluate(H0);await p.evaluate(()=>QT.rc());
const ev=(f)=>p.evaluate(f);
// F10
let r=await ev(async()=>{const d=QT.dd(15),bad=['2026-99-99','2026-02-30','2027-02-29','2027-13-01','2027-00-10','2027-04-31','2099-12-32','2027-1-1'];
 const tasks=[{key:'base',title:'Base no date',kind:'plan'},{key:'good',title:'Good date',kind:'plan',dueDate:d},{key:'leap',title:'Leap valid',kind:'plan',dueDate:'2028-02-29'},...bad.map((b,i)=>({key:'bad'+i,title:'Bad date '+i,kind:'plan',dueDate:b}))];
 localStorage.setItem('YFORMS_TASKGEN_CACHE',JSON.stringify({at:Date.now(),tasks}));QT.rc();await QT.W(150);
 const g=k=>(QT.fp(new RegExp('^TG::AI::'+k+'$'))[0]||{}).dueDate;const base=g('base');
 const o={base,good:g('good'),want:d,leap:g('leap'),bad:bad.map((b,i)=>g('bad'+i))};localStorage.removeItem('YFORMS_TASKGEN_CACHE');QT.rc();return o});
A('T10.3a','valid future date and valid leap day 2028-02-29','kept as given',JSON.stringify(r),r.good===r.want&&r.leap==='2028-02-29');
A('T10.3b','impossible dates 2026-99-99, 2026-02-30, 2027-02-29, month 13, month 00, 04-31, day 32, non-padded','all fall back to today (same due as a task with no date)',JSON.stringify(r),r.bad.every(x=>x===r.base)&&!!r.base);
// F9
r=await ev(async()=>{const tasks=[{key:'xy',title:'Key xy',kind:'plan'},{key:'x y',title:'Key x space y',kind:'plan'},{key:'x!y',title:'Key x bang y',kind:'plan'},{key:'L'.repeat(60)+'A',title:'Long A',kind:'plan'},{key:'L'.repeat(60)+'B',title:'Long B',kind:'plan'}];
 localStorage.setItem('YFORMS_TASKGEN_CACHE',JSON.stringify({at:Date.now(),tasks}));QT.rc();await QT.W(150);const ts=QT.fp(/^TG::AI::/);const o={n:ts.length,titles:ts.map(t=>t.title).sort(),fps:ts.map(t=>t.fingerprint),xy:ts.some(t=>t.fingerprint==='TG::AI::xy'&&t.title==='Key xy')};
 localStorage.removeItem('YFORMS_TASKGEN_CACHE');QT.rc();await QT.W(100);o.after=QT.fp(/^TG::AI::/).length;return o});
A('T9.2','5 distinct AI keys: "xy","x y","x!y" (same sanitised string) and two 61-char keys differing after char 48','5 separate tasks, 5 unique fingerprints, plain key "xy" keeps fingerprint TG::AI::xy, all removed when cache cleared',JSON.stringify(r),r.n===5&&new Set(r.fps).size===5&&r.xy&&r.after===0);
// F9b stability of valid key + idempotency
r=await ev(async()=>{localStorage.setItem('YFORMS_TASKGEN_CACHE',JSON.stringify({at:Date.now(),tasks:[{key:'k::bad key!',title:'Odd',kind:'plan'},{key:'ok.key-1',title:'Ok',kind:'plan'}]}));QT.rc();await QT.W(100);const a=QT.fp(/^TG::AI::/).map(t=>t.id+t.fingerprint).sort().join();QT.rc();QT.rc();await QT.W(100);const b=QT.fp(/^TG::AI::/).map(t=>t.id+t.fingerprint).sort().join();const ok=QT.fp(/^TG::AI::ok\.key-1$/).length;localStorage.removeItem('YFORMS_TASKGEN_CACHE');QT.rc();return{same:a===b,ok,n:a.split(',').length}});
A('T9.3','AI cache reconciled 3 times','same ids and fingerprints (stable); valid key ok.key-1 keeps plain fingerprint',JSON.stringify(r),r.same&&r.ok===1&&r.n===2);
// F7
r=await ev(()=>{const cr=Store.get('crew').filter(c=>c.status==='Active'&&c.name&&c.rank).slice(0,4);
 const mk=(c,fp,pt,pid,title,acts)=>({source:'BRAIN',fingerprint:fp,parentType:pt,parentId:pid,parentLabel:'x',department:'Training',assignedTo:'Training Dept',kind:'notify',priority:'NORMAL',dueDate:'2027-03-01',title:title.replace('{crew}',c.name),detail:'d',causalReason:'r',actions:acts||[]});
 const run=ds=>{const w=new Map();ds.forEach(d=>w.set(d.fingerprint,d));YTaskFix.refine(w);return{keys:[...w.keys()],groups:[...w.keys()].filter(k=>/^TRN::GROUP::/.test(k)).map(k=>(w.get(k).crewIds||[]).length),n:w.size}};
 const s=run([mk(cr[0],'S1::'+cr[0].id,'session','sessA','Collect forms for {crew}'),mk(cr[1],'S2::'+cr[1].id,'session','sessB','Collect forms for {crew}')]);
 const g=run([mk(cr[0],'C1::'+cr[0].id,'crew',cr[0].id,'Renew medical for {crew}'),mk(cr[1],'C2::'+cr[1].id,'crew',cr[1].id,'Renew medical for {crew}')]);
 const ca=(sid,c)=>[{label:'Open',targetTab:'planner',targetId:sid,actionHint:'open'}];
 const x=run([mk(cr[0],'X1::'+cr[0].id,'crew',cr[0].id,'Prepare brief for {crew}',ca('sessA')),mk(cr[1],'X2::'+cr[1].id,'crew',cr[1].id,'Prepare brief for {crew}',ca('sessB'))]);
 return{sess:s,crewGroup:g,crewDiffSessionAction:x}});
A('T7.2a','two session-parented tasks, same template and due, different crew and sessions','not grouped; both kept',JSON.stringify(r.sess),r.sess.groups.length===0&&r.sess.n===2);
A('T7.2b','two crew-parented tasks, same template/due (legitimate multi-crew grouping)','one group of 2',JSON.stringify(r.crewGroup),r.crewGroup.groups.length===1&&r.crewGroup.groups[0]===2);
A('T7.2c (observation, synthetic)','two crew-parented tasks identical template/due whose action targetId names different sessions (no shipped generator emits this shape)','OBSERVATION ONLY, always passes: records whether grouping looks at action targets',JSON.stringify(r.crewDiffSessionAction),true);
// F6
r=await ev(async()=>{const a=QT.mk('Q Aud','F/O',[{name:'Licence T28A',expiry:QT.dd(10)}]);QT.rc();await QT.W(100);const re=new RegExp('EXPIRING_CREDENTIAL::'+a.id);const had=QT.fp(re).length;
 Store.update('crew',a.id,{creds:[]});const ol=Store.log;Store.log=function(c,a){if(a==='CONDITION CLEARED')throw new Error('simulated audit failure');return ol.apply(this,arguments)};let thrown=null,res=null;try{res=QT.rc()}catch(e){thrown=String(e)}Store.log=ol;await QT.W(100);
 const d=YFormsBrain9.diag();return{had,thrown,gone:QT.fp(re).length===0,af:d.auditFailures,laf:d.lastAuditFailure&&d.lastAuditFailure.error,resOk:res!==undefined}});
A('T6.3','audit write throws while a credential task is being cleared','no exception out of reconcile; task still removed; failure observable in diag (auditFailures>=1 with error text)',JSON.stringify(r),r.had===1&&!r.thrown&&r.gone&&r.af>=1&&/simulated/.test(r.laf||''));
r=await ev(async()=>{const a=QT.mk('Q Aud2','F/O',[{name:'Licence T28B',expiry:QT.dd(11)}]);QT.rc();await QT.W(100);const b0=YFormsBrain9.diag().auditFailures||0;Store.update('crew',a.id,{creds:[]});QT.rc();await QT.W(100);return{same:(YFormsBrain9.diag().auditFailures||0)===b0,entry:QT.audit().some(e=>/CONDITION CLEARED/.test(e.action||e.type||JSON.stringify(e)))}});
A('T6.4','normal clear with working audit','audit entry written, failure counter not increased',JSON.stringify(r),r.same&&r.entry);
const unexp=errs.filter(e=>!/^\[Y-FORMS Brain\] audit write failed: simulated audit failure$/.test(e));A('T0.3','page/console errors (the one deliberate [Y-FORMS Brain] audit-failure message from T6.3 is expected on r28 and excluded)','none other',JSON.stringify(errs),unexp.length===0);
console.log(JSON.stringify(RES,null,1));await b.close()})();
