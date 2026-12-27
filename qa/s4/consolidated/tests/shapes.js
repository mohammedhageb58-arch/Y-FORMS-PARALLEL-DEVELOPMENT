const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext();await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file:///home/claude/s5b/work/yforms_s2_build.html');await p.waitForTimeout(2000);
console.log(JSON.stringify(await p.evaluate(()=>{const o={};for(const k of ['crew','courses','licenses','docTypes','sessions','fleets','tasks','departments','rules','programmes','reqInstances','evidence','qualStates','restrictions']){const a=Store._db()[k]||[];o[k]=[a.length,a[0]?JSON.stringify(a[0]).slice(0,330):null]}o.YDataKeys=Object.keys(YData);o.mk=YTasks.mk.toString().slice(0,500);return o}),null,1));await b.close()})();
