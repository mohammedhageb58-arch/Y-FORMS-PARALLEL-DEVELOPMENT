const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext();await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
await p.goto('file:///home/claude/s5b/work/yforms_s3_build.html');await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>{const m=Store.get('managers');const crew=Store.get('crew');const auth=(Store.get('auth')||null);return JSON.stringify({mgrN:m.length,mgr:m.slice(0,2),crewIds:crew.slice(0,3).map(x=>[x.id,x.staffId]),matchCrewMgr:crew.filter(x=>m.some(y=>String(y.id)===String(x.staffId)||String(y.staffId)===String(x.staffId))).length,acc:Object.keys(window.YAccess||{}),authKeys:Object.keys(Store._db().auth||{}).slice(0,5)})}));
await b.close()})();
