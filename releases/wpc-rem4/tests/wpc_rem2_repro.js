// Before/after reproduction of the REM2 items (WPC-02/07/08/09/10.1/10.6/11) on any build. Usage: BUILD=<html> node tests/wpc_rem2_repro.js
// Before/after reproduction of DEF-WPC-01..06 on any build (headless Chromium, synthetic data). Usage: BUILD=<html> node tests/wpc_repro.js
const {chromium}=require('playwright');const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;
(async()=>{const b=await chromium.launch();const c=await b.newContext();await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}
const out=await p.evaluate(()=>{const cr=(id,x)=>Object.assign({id,name:'N'+id,staffId:'S'+id,rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]},x||{});const O={asOf:'2027-01-10'};const C=(sn,o)=>YS8.compute(sn,Object.assign({},O,o||{}));const rows=(r,d,t)=>r.domains[d].tables.find(x=>x.id===t).rows;const kp=(r,d,k)=>{const x=r.domains[d].kpis.find(y=>y.k===k);return x?x.v:undefined};const st=v=>v&&v.st?v.st:v;const o={};let r;
 const tk={id:'k',title:'Dept task',due:'2026-12-01',status:'Open'};
 r=C({crew:[cr('D1',{name:'Dee One'})],tasks:[Object.assign({},tk,{subject_ref:{kind:'DEPARTMENT',id:'D1'}})]});
 o['07 DEPARTMENT task id D1 vs crew D1']={crewNameShownOnDeptTask:rows(r,'tasks_bottlenecks','tk_over')[0].c_crew};
 const rm=[{id:'a',name:'Zero',capacity:0},{id:'b',name:'Blank',capacity:''}];const sf=(i,x)=>Object.assign({id:i,date:'2027-01-12',start:'08:00',end:'10:00',room:'Zero',course:'C'+i,instructor:'I'+i,trainees:3},x||{});
 r=C({sessions:[sf('1'),sf('2',{room:'Blank'}),sf('3',{start:'99:00'}),sf('4',{room:'Blank',start:'99:00'})],rooms:rm});
 o['08 capacity 0/blank and time 99:00']={sessionFlags:rows(r,'sessions_attendance','sess').map(x=>x.c_course+':'+st(x.c_flag)).join(' '),roomFlags:rows(r,'resources','rooms').map(x=>x.c_room+':'+st(x.c_flag)).join(' ')};
 r=C({departments:[{id:'d',name:'Training'}],contacts:[{id:'1',dept:'Training '},{id:'2',dept:'training'}],tasks:[{id:'1',title:'a',due:'2026-12-01',status:'Open',assignedTo:'Training'},{id:'2',title:'b',due:'2026-12-01',status:'Open',assignedTo:' training '}]});
 o['09 Training / training / " training "']={deptRows:rows(r,'departments','dept').map(x=>x.c_dept+' open='+x.c_open+' contacts='+x.c_contacts).join(' | '),taskDeptRows:rows(r,'tasks_bottlenecks','tk_dept').map(x=>st(x.c_dept)+' open='+x.c_open).join(' | ')};
 o['10.1 CSV leading pipe']=YS8.escapeCsvCell('|cmd');
 r=C({crew:[cr('c1',{courseRecs:[{courseId:'co1',expiry:'2027-06-01'}]})],courses:[{id:'co1',name:'Dangerous Goods'}]});
 o['10.6 crew.courseRecs in evidence gaps legacy']={legacyRows:rows(r,'evidence_gaps','legacy').length};
 o['11 UNVERIFIED class']=(YS8.clsOf?YS8.clsOf('UNVERIFIED'):'(clsOf not exported in this build; see suite tests WPC-11a/b)');
 const f2={crew:[cr('c1',{fleet:'A320'}),cr('c2',{fleet:'B737',group:'Cabin'})],sessions:[{id:'s1',date:'2027-01-12',start:'08:00',end:'10:00',room:'RA',course:'CA',instructor:'Inst A',trainees:30,traineeIds:['c1']},{id:'s2',date:'2027-01-12',start:'09:00',end:'11:00',room:'RB',course:'CB',instructor:'Inst B',trainees:5,traineeIds:['c2']}],rooms:[{id:'ra',name:'RA',capacity:10},{id:'rb',name:'RB',capacity:10}],departments:[{id:'d1',name:'Ops'},{id:'d2',name:'Cabin Ops'}],contacts:[{id:'1',dept:'Ops'},{id:'2',dept:'Cabin Ops'}],tasks:[{id:'t1',title:'x',due:'2026-12-01',status:'Open',parentType:'crew',parentId:'c1',assignedTo:'Ops'},{id:'t2',title:'y',due:'2026-12-01',status:'Open',parentType:'crew',parentId:'c2',assignedTo:'Cabin Ops'},{id:'t3',title:'old',due:'2026-12-01',status:'Superseded',parentType:'crew',parentId:'c1'}]};
 r=C(f2,{fleet:'B737'});
 o['02 filter fleet=B737 (sessions/instructors/rooms/overview/departments/unlinked)']={sessions:rows(r,'sessions_attendance','sess').length,instructors:rows(r,'instructors','instr').length,rooms:rows(r,'resources','rooms').map(x=>x.c_room+':'+x.c_sessions).join(','),overviewSessions14:kp(r,'overview','k_sessions14'),overviewOvercap:kp(r,'overview','k_overcap'),departments:rows(r,'departments','dept').map(x=>x.c_dept+':'+x.c_contacts).join(','),dqUnlinked:r.dq.unlinked};
 return o});
console.log(JSON.stringify(out,null,1));await b.close()})()
