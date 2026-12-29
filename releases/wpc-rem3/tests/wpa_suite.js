// WP-A: scalar edit controls (DEF-016) through the real crew form. HEADLESS Chromium.
const {chromium}=require('playwright');const fs=require('fs');const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/');const BUILD=process.env.BUILD||R+'work/yforms_consolidated_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});await c.addInitScript(require('./yds_auto.js').src);await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',process.env.YF_TEST_PW);await p.fill('#yaNew',process.env.YF_TEST_NEWPW);await p.fill('#yaCnf',process.env.YF_TEST_NEWPW);await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);
const before=await E(()=>{YCrew.migrate();const c=Store.get('crew').find(x=>x.staffId==='30212');return{id:c.id,base:c.base,fleet:c.fleet,openBase:YCrew.assignmentsOf(c.id).filter(a=>a.kind==='BASE'&&!a.to).length,drift:/SCALAR_DRIFT/.test(JSON.stringify(YCrew.integrity()))}});
const open=async()=>{await E(()=>document.querySelector('#tabs [data-tab="crew"]').click());await p.waitForTimeout(300);await E(()=>{[...document.querySelectorAll('tr.cr')].find(x=>x.innerText.includes('30212')).click()});await p.waitForTimeout(600)};
const newBase=before.base==="Sana'a"?'Aden':"Sana'a";
await open();await p.selectOption('#modal-root select[data-f="base"]',{label:newBase});await p.click('#modal-root button:text-is("Save")');await p.waitForTimeout(900);
const a1=await E(id=>{const A=YCrew.assignmentsOf(id).filter(a=>a.kind==='BASE');return{open:A.filter(a=>!a.to).map(a=>a.value),ended:A.filter(a=>a.to).length,scalar:Store.get('crew').find(x=>x.id===id).base,drift:/SCALAR_DRIFT/.test(JSON.stringify(YCrew.integrity()))}},before.id);
T('WA-1','HEADLESS','changing Base on the crew form records a new BASE assignment, ends the previous one, and leaves no drift',a1.open.length===1&&a1.open[0]===newBase&&a1.ended>=before.openBase&&a1.scalar===newBase&&!a1.drift,JSON.stringify({before,a1}));
await E(()=>{document.querySelector('#modal-root button:last-of-type')});
await E(()=>{const x=[...document.querySelectorAll('#modal-root button')].find(b=>b.textContent.trim()==='Close');x&&x.click()});await p.waitForTimeout(400);
const n0=await E(id=>YCrew.assignmentsOf(id).length,before.id);await open();await p.click('#modal-root button:text-is("Save")');await p.waitForTimeout(900);const n1=await E(id=>YCrew.assignmentsOf(id).length,before.id);
T('WA-2','HEADLESS','saving without changing rank/fleet/base creates no assignment records',n0===n1,n0+' vs '+n1);
await E(()=>{const x=[...document.querySelectorAll('#modal-root button')].find(b=>b.textContent.trim()==='Close');x&&x.click()});await p.waitForTimeout(400);
await E(()=>{YPTRMS.STATE.session.role='Viewer'});const nv=await E(id=>({cnt:YCrew.assignmentsOf(id).length,r:YCrew.syncScalars({id,base:'X'},{base:'Y'})}),before.id);
T('WA-3','HEADLESS','without crew-write permission the assignment history is not changed by syncScalars (reported as failed, never silent)',nv.cnt===n1&&nv.r.failed.length===1&&nv.r.recorded.length===0,JSON.stringify(nv));
T('WA-ERR','HEADLESS','no uncaught page errors',errs.length===0,errs.join('|'));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL '+pass+' pass '+(RES.length-pass)+' fail');fs.writeFileSync(R+'tests/wpa_results.json',JSON.stringify({build:BUILD,results:RES},null,1));await b.close()})();
