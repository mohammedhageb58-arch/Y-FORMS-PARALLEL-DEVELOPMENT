// T22 — 390px (iPhone-width) smoke: every main tab opens without uncaught errors and without horizontal page overflow. Chromium with a phone viewport/UA; NOT a real iPhone/Safari.
const {chromium,devices}=require('playwright');const fs=require('fs');
const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW,OUT=process.env.OUT||'/tmp/mobile-shots';if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
fs.mkdirSync(OUT,{recursive:true});const RES=[];const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],viewport:{width:390,height:844}});
await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data|blob):/.test(u))return r.continue();if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
await c.addInitScript(require('./yds_auto.js').src);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}
const tabs=await p.evaluate(()=>[...document.querySelectorAll('#tabs [data-tab]')].map(e=>[e.dataset.tab,e.textContent.trim()]));
T('MS-0','the app shell loads at 390px after login and lists tabs',tabs.length>=8,JSON.stringify(tabs));
for(const [k,label] of tabs){
  const btn=p.locator('#tabs [data-tab="'+k+'"]');
  // on phones the tab strip may be horizontally scrollable: scroll the button into view before clicking
  await btn.scrollIntoViewIfNeeded().catch(()=>{});await btn.click({timeout:5000}).catch(async()=>{await p.evaluate(x=>document.querySelector('#tabs [data-tab="'+x+'"]').click(),k)});await p.waitForTimeout(700);
  const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:window.innerWidth,over:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>window.innerWidth+2&&!e.closest('[style*="overflow"],.tbl,.scroll,table,#tabs,.ora,pre')&&getComputedStyle(e).position!=='fixed'}).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,30))}));
  T('MS-'+k,label+': no horizontal page overflow at 390px',m.sw<=m.iw+1,JSON.stringify(m));
  await p.screenshot({path:OUT+'/'+k+'.png'}).catch(()=>{});
}
T('MS-E','no uncaught page errors while visiting all tabs',errs.length===0,errs.join('|'));
await b.close();const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
