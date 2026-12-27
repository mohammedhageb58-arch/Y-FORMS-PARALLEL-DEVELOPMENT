const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/claude/s5b/work/yforms_s4_build.html');await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',process.env.YF_TEST_PW);await p.fill('#yaNew',process.env.YF_TEST_NEWPW);await p.fill('#yaCnf',process.env.YF_TEST_NEWPW);await p.click('#yaOk');await p.waitForTimeout(800)}
console.log(JSON.stringify(await p.evaluate(()=>{const t=YDate.today();const c=Store.add('crew',{name:'Legacy Probe',staffId:'T900',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Class 1 Medical',expiry:YDate.addDays(t,20)}]});
 YRules.loadDemo();const r=YFormsBrain9.reconcileAll({reason:'t',force:true,noAI:true});
 const T=Store.get('tasks').filter(x=>!x.done&&JSON.stringify(x).includes(c.id));const d=YRules.evaluate(c.id).map(x=>[x.rule_id,x.state,x.requirement_status,x.expiry,x.needs.map(n=>n.kind).join()]);const b=YS4.build();return{id:c.id,d,skipped:b.skipped,rl:b.out.filter(o=>o.parentId===c.id).map(o=>o.title),eng:Store.get('tasks').filter(x=>String(x.fingerprint).startsWith('RULE::')).length,crewtasks:T.length,ex:c.creds}}),null,0));
console.log(errs);await b.close()})();
