const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/^https?:\/\//,r=>r.abort());
await p.goto('file:///home/claude/s5b/work/yforms_s2_build.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(()=>({mig:window.__yfMig&&{s:window.__yfMig.status,r:window.__yfMig.reason},v:Store._db().v,cols:Object.keys(Store._db()).length,purged:window.__yfPurged,keys:Object.keys(JSON.parse(localStorage.getItem('YFORMS_KEYS')||'{}')).map(k=>k+':'+(JSON.parse(localStorage.getItem('YFORMS_KEYS'))[k]?'set':'empty')),tasksApi:Object.keys(window.YTasks||{}),cloud:Object.keys(window.YCloud||{}),ai:Object.keys(window.YAI||{})})),null,1));console.log(errs.slice(0,5));await b.close()})();
