const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file:///home/claude/s5b/work/yforms_s2_build.html');await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
await p.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const v=document.getElementById('yfAiCfg').value;const j=JSON.parse(v);const r=YAI.save(j);return JSON.stringify({len:v.length,r,adm:YData.isAdmin(),role:YData.who().role})}));await b.close()})();
