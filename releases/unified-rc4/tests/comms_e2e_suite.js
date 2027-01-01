// T07 — Communications Center end-to-end (real UI clicks, headless Chromium, cloud blocked). mailto:/wa.me navigation is INTERCEPTED (no mail or WhatsApp app is opened; actual delivery is NOT tested).
const {chromium}=require('playwright');
const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
const RES=[];const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data):/.test(u))return r.continue();if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
await c.addInitScript(require('./yds_auto.js').src);
await c.addInitScript(()=>{window.__go=[];document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&/^(mailto:|https:\/\/wa\.me)/.test(a.href)){window.__go.push(a.href);e.preventDefault()}},true)});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
async function login(){await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
 if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}else if(await p.$('#lgPw')){await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}}
await login();
const ids=await p.evaluate(()=>{const mk=(n,s,e,ph)=>Store.add('crew',{name:n,staffId:s,rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',email:e,phone:ph,creds:[]});
 const a=mk('Comms Probe Alpha','CM-1','alpha@example.invalid','+967 711 000 001'),b=mk('Comms Probe Beta','CM-2','beta@example.invalid','+967 711 000 002'),z=mk('Comms Probe NoContact','CM-3','','');return[a,b,z].map(x=>x&&x.id||x)});
const idOf=await p.evaluate(()=>Object.fromEntries(Store.get('crew').filter(c=>/^CM-/.test(c.staffId)).map(c=>[c.staffId,c.id])));
await p.click('#tabs [data-tab="comms"]');await p.waitForTimeout(800);
const toast=async()=>(await p.locator('#toast').innerText()).trim();
await p.locator('#cmSub [data-sub="compose"]').click();await p.waitForTimeout(300);await p.locator('[data-tpl="general"]').first().click();await p.waitForTimeout(200);
await p.fill('#cmQ','Comms Probe');await p.waitForTimeout(200);
T('CO-1','recipient list shows the three probe crew; the crew without contact is flagged',(await p.locator('#cmRec').innerText()).includes('No contact')&&await p.locator('#cmRec [data-crew]').count()===3,await p.locator('#cmRec').innerText());
T('CO-2','nothing selected: sending is not offered',/Select at least one recipient/.test(await p.locator('#cmSend').innerText()),await p.locator('#cmSend').innerText());
await p.locator('#cmRec [data-crew="'+idOf['CM-1']+'"]').check();await p.locator('#cmRec [data-crew="'+idOf['CM-2']+'"]').check();await p.locator('#cmRec [data-crew="'+idOf['CM-3']+'"]').check();
T('CO-3','recipient selected but no subject/message: sending is not enabled',/Add a subject and a message/.test(await p.locator('#cmSend').innerText()),await p.locator('#cmSend').innerText());
await p.fill('#cmSubj','Probe notice');await p.fill('#cmBody','Please note the probe schedule.');await p.waitForTimeout(200);
const sendTxt=await p.locator('#cmSend').innerText();
T('CO-4','with subject and message, per-recipient Email/WhatsApp actions and bulk BCC are offered',/Comms Probe Alpha/.test(sendTxt)&&/Email all \(BCC\)/.test(sendTxt)&&await p.locator('#cmSend [data-snd$="|em"]').count()===3,sendTxt);
// preview
await p.locator('#cmSend [data-pv]').first().click();await p.waitForTimeout(400);T('CO-5','preview opens a message preview',await p.locator('.mo, .md, .yfds-dlg').count()>0,'');
await p.keyboard.press('Escape');await p.waitForTimeout(200);if(await p.locator('[data-x]').count())await p.locator('[data-x]').first().click().catch(()=>{});
// email one recipient
const rowA=p.locator('#cmSend .cm-r',{hasText:'Comms Probe Alpha'});await rowA.locator('[data-snd$="|em"]').click();await p.waitForTimeout(400);
const g1=await p.evaluate(()=>window.__go.slice());
T('CO-6','Email click builds a mailto link to the right recipient with encoded subject and body',g1.some(u=>/^mailto:alpha@example\.invalid\?subject=[^&]*Probe%20notice[^&]*YPTRMS-REF/.test(u)&&/&body=.*Please%20note%20the%20probe%20schedule/.test(u)),JSON.stringify(g1));
T('CO-7','the recipient now shows "Confirm Email sent" (not yet recorded as sent)',await rowA.locator('[data-ok]').count()===1&&(await p.evaluate(()=>(Store.get('settings').commsLog||[]).length))===0,'');
await rowA.locator('[data-ok]').click();await p.waitForTimeout(500);
const log1=await p.evaluate(()=>(Store.get('settings').commsLog||[]).map(x=>[x.to,x.ch,x.subject]));
T('CO-8','confirming records the send in the communications log and marks the row sent',log1.length===1&&/Comms Probe Alpha$/.test(log1[0][0])&&log1[0][1]==='Email'&&/Probe notice/.test(log1[0][2])&&await rowA.locator('.sentb').count()===1,JSON.stringify(log1));
// whatsapp beta
const rowB=p.locator('#cmSend .cm-r',{hasText:'Comms Probe Beta'});await rowB.locator('[data-snd$="|wa"]').click();await p.waitForTimeout(300);
const g2=await p.evaluate(()=>window.__go.slice());
T('CO-9','WhatsApp click builds a wa.me link with digits-only number',g2.some(u=>/^https:\/\/wa\.me\/967711000002\?text=/.test(u)),JSON.stringify(g2));
// bulk
const nBefore=(await p.evaluate(()=>window.__go.length));await p.locator('#cmSend [data-bulk]').click();await p.waitForTimeout(400);
const g3=await p.evaluate(n=>window.__go.slice(n),nBefore);
T('CO-10','Email all builds one mailto with both addresses in BCC (recipient without email excluded)',g3.some(u=>/^mailto:\?bcc=alpha@example\.invalid,beta@example\.invalid/.test(u)&&!/undefined/.test(u)),JSON.stringify(g3));
// no-contact recipient
const nNC=await p.evaluate(()=>window.__go.length);const rowZ=p.locator('#cmSend .cm-r',{hasText:'Comms Probe NoContact'});const dis=await rowZ.locator('[data-snd$="|em"]').evaluate(e=>({cls:e.className,pe:getComputedStyle(e).pointerEvents}));
await rowZ.locator('[data-snd$="|em"]').click({force:true,timeout:3000}).catch(()=>{});await p.waitForTimeout(300);const gz=await p.evaluate(n=>window.__go.slice(n),nNC);
T('CO-11','a recipient with no email cannot produce a mailto link',gz.length===0,JSON.stringify({dis,gz}));
// persistence
await p.reload();await p.waitForTimeout(1500);if(await p.$('#lgPw')){await p.fill('#lgId','82900');await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}
const log2=await p.evaluate(()=>(Store.get('settings').commsLog||[]).map(x=>x.to));T('CO-12','the sent log survives a reload',log2.some(x=>/Comms Probe Alpha$/.test(x)),JSON.stringify(log2));
T('CO-13','no uncaught page errors',errs.length===0,errs.join('|'));
await b.close();const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
