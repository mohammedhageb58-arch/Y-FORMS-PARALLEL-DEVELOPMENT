const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/claude/s5b/work/yforms_s2_build.html');await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
await p.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(800);
await p.evaluate(()=>{document.getElementById('yfAiCfg').value='{bad';document.getElementById('yfAiSave').click()});const m1=await p.innerText('#yfAiMsg');
await p.waitForTimeout(700);
await p.evaluate(()=>{document.getElementById('yfAiCfg').value=JSON.stringify(YAI.get());document.getElementById('yfAiSave').click()});await p.waitForTimeout(300);
const r=await p.evaluate(()=>({stored:!!localStorage.getItem('YFORMS_AIPROV'),msg:document.getElementById('yfAiMsg').innerText}));
console.log(m1.slice(0,14),JSON.stringify(r),errs);await b.close()})();
