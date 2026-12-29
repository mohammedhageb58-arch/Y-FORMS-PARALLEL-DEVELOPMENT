const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const URL='file:///home/claude/s5b/work/yforms_s2_build.html';
await p.goto(URL);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',process.env.YF_TEST_PW);await p.fill('#yaNew',process.env.YF_TEST_NEWPW);await p.fill('#yaCnf',process.env.YF_TEST_NEWPW);await p.click('#yaOk');await p.waitForTimeout(800)}
await p.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(800);
const clickBtn=async()=>{await p.evaluate(()=>document.getElementById('yfAiSave').scrollIntoView({block:'center'}));const r=await p.evaluate(()=>{const r=document.getElementById('yfAiSave').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.mouse.click(r[0],r[1])};
await p.fill('#yfAiCfg','{bad');await clickBtn();const m1=await p.innerText('#yfAiMsg');
await p.evaluate(()=>{document.getElementById('yfAiCfg').value=JSON.stringify(YAI.get())});await clickBtn();
const r=await p.evaluate(()=>({stored:!!localStorage.getItem('YFORMS_AIPROV'),msg:document.getElementById('yfAiMsg').innerText}));
console.log(m1.slice(0,14),JSON.stringify(r),errs);await b.close()})();
