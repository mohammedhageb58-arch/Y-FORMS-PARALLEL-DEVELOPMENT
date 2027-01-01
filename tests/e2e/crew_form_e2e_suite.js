// T06 — Crew form end-to-end (real UI clicks in headless Chromium; Firebase route-blocked, i.e. local-only). Not a live-cloud or real-device test.
const {chromium}=require('playwright');
const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
const RES=[];const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data):/.test(u))return r.continue();if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
await c.addInitScript(require('./yds_auto.js').src);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
async function login(){await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
 if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}else if(await p.$('#lgPw')){await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}}
await login();
const toast=async()=>(await p.locator('#toast').innerText()).trim();
const crewN=()=>p.evaluate(()=>Store.get('crew').length);
const find=(sid)=>p.evaluate(s=>{const x=Store.get('crew').find(c=>c.staffId===s);return x?{id:x.id,name:x.name,rank:x.rank,fleet:x.fleet,creds:x.creds||[],passport:x.passport||{}}:null},sid);
async function openNew(){await p.click('#tabs [data-tab="crew"]');await p.waitForTimeout(300);await p.click('#cAdd');await p.waitForSelector('[data-a=psave]')}
const setF=async(f,v)=>{const el=p.locator('#pb [data-f="'+f+'"]');if((await el.evaluate(e=>e.tagName))==='SELECT')await el.selectOption(v);else await el.fill(v)};
const closeM=async()=>{const x=p.locator('[data-x]').first();if(await x.count()){await x.click().catch(()=>{});await p.waitForTimeout(300)}};
const tab=async(i)=>{await p.click('#pt button[data-t="'+i+'"]');await p.waitForTimeout(250)};
const save=async()=>{await p.click('[data-a=psave]');await p.waitForTimeout(500)};
const cred=async(k,pp,v)=>p.locator('#pb [data-c="'+k+'"][data-p="'+pp+'"]').fill(v);
const base=await crewN();
// CF-1 required fields
await openNew();await save();let t=await toast();T('CF-1','empty form is refused with the required-fields message; nothing stored',/Name and Staff ID are required/.test(t)&&await crewN()===base,t);
// CF-2 create
await setF('name','Form Probe One');await setF('staffId','CF-001');await setF('rank','CAPT');await setF('fleet','A320');await save();
const a=await find('CF-001');T('CF-2','create: crew record stored with the entered identity',!!a&&a.name==='Form Probe One'&&a.rank==='CAPT'&&a.fleet==='A320'&&await crewN()===base+1,JSON.stringify(a));
await closeM();await p.click('#tabs [data-tab="crew"]');await p.fill('#cQ','Form Probe One');await p.waitForTimeout(400);
T('CF-3','the new crew member is listed in the Crew Records table',(await p.locator('#cTbl').innerText()).includes('Form Probe One'),'');
// CF-4 duplicate Staff ID (normalised)
await openNew();await setF('name','Form Probe Dup');await setF('staffId','cf 001');await save();t=await toast();
T('CF-4','normalised duplicate Staff ID ("cf 001" vs "CF-001") is refused and nothing is added',/Staff ID already in use/.test(t)&&!await find('cf 001')&&await crewN()===base+1,t);
// CF-5 passport number format
await setF('staffId','CF-002');await setF('passport.no','BAD$NO');await save();t=await toast();
T('CF-5','invalid passport number characters are refused',/Passport No\..*letters, digits/.test(t)&&!await find('CF-002'),t);
// CF-6 number without expiry (DEF-012)
await setF('passport.no','');await tab(1);await cred('Licence Validity','no','LIC-777');await save();t=await toast();
T('CF-6','DEF-012: a licence number without an expiry date blocks saving',/has a number but no expiry/.test(t)&&!await find('CF-002'),t);
// CF-7 save with expiry
await cred('Licence Validity','expiry','2030-05-01');await save();const b2=await find('CF-002');
T('CF-7','with the expiry added the record saves and keeps the credential',!!b2&&b2.creds.some(x=>x.no==='LIC-777'&&x.expiry==='2030-05-01'),JSON.stringify(b2));
await closeM();
// CF-8 duplicate credential number on another crew member (DEF-009)
await openNew();await setF('name','Form Probe Three');await setF('staffId','CF-003');await tab(1);await cred('Licence Validity','no','lic-777');await cred('Licence Validity','expiry','2031-01-01');await save();t=await toast();
T('CF-8','DEF-009: the same licence number on another crew member is refused (case-insensitive)',/Not saved:.*also on Form Probe Dup/.test(t)&&!await find('CF-003'),t);
await cred('Licence Validity','no','LIC-888');await save();T('CF-9','a unique licence number saves',!!await find('CF-003'),await toast());await closeM();
// CF-10 edit existing
await p.evaluate(id=>window.YCrewApi&&YCrewApi.open?YCrewApi.open(id):null,(await find('CF-001')).id);await p.waitForSelector('[data-a=psave]').catch(()=>{});
const opened=await p.locator('#pb [data-f="name"]').count();
if(opened){await setF('name','Form Probe One Edited');await setF('rank','F/O');await save()}
const e1=await find('CF-001');T('CF-10','edit: changed name and rank persist in the store',opened&&e1&&e1.name==='Form Probe One Edited'&&e1.rank==='F/O',JSON.stringify(e1)+' opened='+opened);await closeM();
// CF-11 persistence across reload (same browser profile)
await p.reload();await p.waitForTimeout(1500);if(await p.$('#lgPw')){await p.fill('#lgId','82900');await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}
const r1=await find('CF-001'),r2=await find('CF-002');T('CF-11','all saved crew and credentials survive a page reload',!!r1&&r1.name==='Form Probe One Edited'&&!!r2&&r2.creds.some(x=>x.no==='LIC-777'),JSON.stringify([r1&&r1.name,r2&&r2.creds.length]));
T('CF-12','no uncaught page errors during the run',errs.length===0,errs.join('|'));
await b.close();const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
