// T11 browser evidence: actual unified RC4 S8 identity guards.
// Authentication is local test-auth only, not production-auth.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
const BUILD=process.env.BUILD||path.resolve(__dirname,'../yforms_unified_rc4.html');
const OUT=process.env.OUT||'/tmp/t11-s8-evidence';
const INITIAL_PW='Yemenia@2026',TEST_PW='T11-Safe-Test-2027!';
const RES=[];const T=(id,name,ok,det)=>{RES.push({id,name,pass:!!ok,detail:String(det||'')});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/opt/google/chrome/chrome'});
 const c=await b.newContext({viewport:{width:390,height:844}});
 const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route('**/*',r=>/^(file|data|blob):/.test(r.request().url())?r.continue():r.abort());
 await p.goto('file://'+BUILD);await p.waitForTimeout(1000);
 await p.fill('#lgId','82900');await p.fill('#lgPw',INITIAL_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(2400);
 if(await p.locator('#yaOk').count()){await p.fill('#yaCur',INITIAL_PW);await p.fill('#yaNew',TEST_PW);await p.fill('#yaCnf',TEST_PW);await p.click('#yaOk');await p.waitForTimeout(700)}
 T('T11-B1','local test-auth opens the unified RC4 application',await p.locator('#appShell').isVisible(),'');

 const tab=await p.evaluateHandle(()=>[...document.querySelectorAll('*')].find(e=>e.children.length<3&&/^Reports & Audits$/.test(e.textContent.trim())&&e.closest('[data-tab],button,a')));
 if(tab)await tab.evaluate(e=>e.closest('[data-tab],button,a').click());
 await p.waitForTimeout(700);
 T('T11-B2','S8 reporting domain opens',await p.evaluate(()=>!!window.YS8&&Array.isArray(window.YS8.DOMAINS)&&window.YS8.DOMAINS.length>=11),'');

 const result=await p.evaluate(()=>YS8.compute({
  crew:[
   {id:'C1',name:'Valid Crew',staffId:'S1',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Valid Credential',expiry:'2030-01-01'}],courseRecs:[{courseId:'K1',expiry:'2030-02-01'}]},
   {id:undefined,name:'Missing ID Crew',staffId:'S2',rank:'FO',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Missing Credential',expiry:'2030-01-01'}],courseRecs:[{courseId:'K1',expiry:'2030-02-01'}]},
   {id:'undefined',name:'Literal Undefined Crew',staffId:'S3',rank:'FO',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Literal Credential',expiry:'2030-01-01'}],courseRecs:[{courseId:'K1',expiry:'2030-02-01'}]}
  ],
  courses:[{id:'K1',name:'Course K1'}],fss:[{id:'P1',name:'Provider A'}],
  fssReqs:[
   {providerId:'P1',desc:'Valid',crewId:'C1'},
   {providerId:'P1',desc:'Missing',crewId:null},
   {providerId:'P1',desc:'Literal',crewId:'undefined'}
  ]
 },{}));
 const fss=result.domains.resources.tables.find(t=>t.id==='fss').rows.map(r=>r.c_crew);
 const legacy=result.domains.evidence_gaps.tables.find(t=>t.id==='legacy').rows;
 T('T11-B3','valid FSS crew ID resolves',fss[0]==='Valid Crew',JSON.stringify(fss));
 T('T11-B4','missing and literal-undefined FSS IDs produce blank attribution',fss[1]===''&&fss[2]==='',JSON.stringify(fss));
 T('T11-B5','invalid-ID legacy evidence is excluded while valid legacy evidence remains',legacy.length===2&&legacy.every(r=>r.c_source==='crew.creds'||r.c_source==='crew.courseRecs'),JSON.stringify(legacy));
 const mobile=await p.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,app:document.querySelector('#yf-s8')?.getBoundingClientRect().toJSON()||null}));
 T('T11-B6','390px S8 workflow has no page overflow',mobile.document<=mobile.viewport,JSON.stringify(mobile));
 await p.screenshot({path:path.join(OUT,'t11-s8-390.png'),fullPage:true});
 T('T11-B7','390px S8 screenshot is recorded',fs.existsSync(path.join(OUT,'t11-s8-390.png')),'');
 T('T11-B8','no uncaught browser page errors',errs.length===0,errs.join('|'));
 await b.close();
 fs.writeFileSync(path.join(OUT,'t11-results.json'),JSON.stringify({class:'test-auth local file build; not production-auth',build:BUILD,viewport:'390x844',results:RES},null,2));
 const fail=RES.filter(r=>!r.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-fail)+' fail '+fail);process.exit(fail?1:0);
})();
