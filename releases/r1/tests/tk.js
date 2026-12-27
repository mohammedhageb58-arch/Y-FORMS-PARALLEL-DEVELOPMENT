const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file:///home/claude/s5b/work/yforms_s3_build.html');await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',process.env.YF_TEST_PW);await p.fill('#yaNew',process.env.YF_TEST_NEWPW);await p.fill('#yaCnf',process.env.YF_TEST_NEWPW);await p.click('#yaOk');await p.waitForTimeout(800)}
console.log(await p.evaluate(()=>{YRules.loadDemo();const r=YRules.applyTasks(YRules.plan(YRules.evaluateAll({})));const tabs=[...document.querySelectorAll('#tabs [data-tab]')].map(x=>x.dataset.tab);
 document.querySelector('#tabs [data-tab="dashboard"]').click();return JSON.stringify({created:r.created,tabs,tabsHtml:[...document.querySelectorAll('[id^=tab-]')].map(x=>x.id).join(',')})}));
await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const ours=Store.get('tasks').filter(x=>x.source==='RULES_ENGINE');return JSON.stringify({hidden:ours.filter(t=>YFormsTaskBrain.hidden(t)).length,n:ours.length,sample:Object.keys(ours[0]).join(','),hiddenSrc:YFormsTaskBrain.hidden.toString().slice(0,400)})}));
await b.close()})();
