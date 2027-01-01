// T05 focused browser checks: planner language switching, live-form preservation, RTL and 390px modal fit.
const {chromium}=require('playwright');
const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;
if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
const RES=[];const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:1280,height:900}}),p=await c.newPage(),errs=[];
p.on('pageerror',e=>errs.push(e.message));
await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data|blob):/.test(u))return r.continue();if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
await p.addInitScript(require('./yds_auto.js').src);await p.addInitScript(()=>localStorage.removeItem('yforms-planner-locale'));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}
if(await p.$('#lgPw')){await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}
await p.click('#tabs [data-tab="planner"]');await p.waitForSelector('#plBar [data-pl-lang]');
const root=()=>p.locator('#tab-planner'),lang=()=>root().locator('[data-pl-lang]').first();
T('T05-1','English planner is the initial default',(await root().getAttribute('dir'))==='ltr'&&(await root().locator('h3').first().innerText())==='Training Planner','');
await lang().click();
T('T05-2','language toggle translates planner content and enables RTL',(await root().getAttribute('dir'))==='rtl'&&(await root().locator('h3').first().innerText())==='مخطط التدريب','');
await root().locator('[data-add]').first().click();await p.waitForSelector('.planner-modal #fI');
const modal=p.locator('.planner-modal'),modalLang=modal.locator('[data-pl-lang]');
await modal.locator('#fI').fill('T05 retained instructor');
const dateBefore=await modal.locator('#fD').inputValue();
await modalLang.click();
T('T05-3','switching language from an open form preserves entered values',(await modal.getAttribute('dir'))==='ltr'&&(await modal.locator('#fI').inputValue())==='T05 retained instructor'&&(await modal.locator('#fD').inputValue())===dateBefore&&(await modal.locator('#fConf').innerText()).includes('Fill in course'),'');
await modalLang.click();
const arabicConf=await modal.locator('#fConf').innerText();
T('T05-4','Arabic form validation is translated without replacing the open form',(await modal.getAttribute('dir'))==='rtl'&&arabicConf.includes('أكمل')&&(await modal.locator('#fI').inputValue())==='T05 retained instructor'&&(await modal.locator('#fD').inputValue())===dateBefore,arabicConf);
await modalLang.click();
T('T05-5','switching back restores English and keeps entered data',(await modal.getAttribute('dir'))==='ltr'&&(await modal.locator('#fI').inputValue())==='T05 retained instructor'&&(await modal.locator('#fD').inputValue())===dateBefore,'');
await p.setViewportSize({width:390,height:844});await modalLang.click();
const mobile=await modal.evaluate(m=>({width:m.getBoundingClientRect().width,client:m.clientWidth,scroll:m.scrollWidth,viewport:innerWidth,doc:document.documentElement.scrollWidth}));
T('T05-6','Arabic planner modal fits a 390px viewport without horizontal overflow',mobile.width<=390&&mobile.scroll<=mobile.client+1&&mobile.doc<=391,JSON.stringify(mobile));
T('T05-7','no uncaught page errors',errs.length===0,errs.join('|'));
await b.close();const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
