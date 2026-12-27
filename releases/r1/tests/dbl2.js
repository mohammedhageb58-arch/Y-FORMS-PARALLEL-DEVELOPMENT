const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file:///home/claude/s5b/work/yforms_s2_build.html');await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
await p.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(800);
await p.evaluate(()=>document.getElementById('yfAiSave').scrollIntoView({block:'center'}));
console.log(JSON.stringify(await p.evaluate(()=>{const e=document.elementFromPoint(...(()=>{const r=document.getElementById('yfAiSave').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})());return e&&(e.id||e.className||e.tagName)})));
console.log(await p.evaluate(()=>{const e=document.querySelector('.md.sm');return e?e.parentElement.className+'|'+e.innerText.slice(0,150)+'|'+[...e.querySelectorAll('input,button')].map(x=>x.id+':'+x.type).join(','):'none'}));await b.close()})();
