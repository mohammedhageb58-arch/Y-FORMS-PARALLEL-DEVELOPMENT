const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file:///home/claude/s5b/work/yforms_s2_build.html');await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
await p.evaluate(()=>document.querySelector('#tabs [data-tab="settings"]').click());await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>{const g=i=>document.getElementById(i),log=[];
['click'].forEach(t=>{window.addEventListener(t,e=>log.push('cap-win '+e.target.id+' dp='+e.defaultPrevented),true)});
const btn=g('yfAiSave');const orig=btn.onclick;btn.onclick=function(e){log.push('handler run, val='+g('yfAiCfg').value.slice(0,6));return orig.call(this,e)};
g('yfAiCfg').value='{bad';btn.click();log.push('msg1='+g('yfAiMsg').innerText.slice(0,10));
g('yfAiCfg').value=JSON.stringify(YAI.get());log.push('val2='+g('yfAiCfg').value.slice(0,6));btn.click();log.push('msg2='+g('yfAiMsg').innerText.slice(0,10));return log})))
await b.close()})();
