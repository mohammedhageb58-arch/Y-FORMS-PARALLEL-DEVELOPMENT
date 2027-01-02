const {chromium}=require('playwright');const PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW,tag=process.env.TAG;
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data|blob):/.test(u))return r.continue();if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'x'});return r.abort()});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(require('./yds_auto.js').src);
await p.goto('file://'+process.env.BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}
await p.evaluate(()=>{const db=Store._db();const mk=(id,n)=>({id,name:n,staffId:'UI-'+n,rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Medical '+n,expiry:'2027-09-01'}],courseRecs:[]});db.crew=db.crew||[];[mk('uiV1','T11ValidCrew'),mk('undefined','T11BadUndefStr'),mk(undefined,'T11BadNoId'),mk('   ','T11BadBlank')].forEach(x=>db.crew.push(x))});
await p.evaluate(()=>{[...document.querySelectorAll('*')].find(e=>/^Reports & Audits$/.test(e.textContent.trim())&&e.children.length<3&&e.closest('[data-tab],button,a')).closest('[data-tab],button,a').click()});await p.waitForTimeout(800);
await p.evaluate(()=>YS8.setDomain('evidence_gaps'));await p.waitForTimeout(600);
const txt=await p.evaluate(()=>document.getElementById('s8Body').innerText);
const n=s=>(txt.match(new RegExp(s,'g'))||[]).length;
console.log(tag,JSON.stringify({valid:n('Medical T11ValidCrew'),badUndef:n('Medical T11BadUndefStr'),badNoId:n('Medical T11BadNoId'),badBlank:n('Medical T11BadBlank'),errors:errs.length}));
await p.evaluate(()=>{document.getElementById('s8Body').scrollIntoView()});await p.screenshot({path:'./'+tag+'.png'});
const ov=await p.evaluate(()=>document.documentElement.scrollWidth);console.log(tag,'docScrollWidth',ov);await b.close()})()
