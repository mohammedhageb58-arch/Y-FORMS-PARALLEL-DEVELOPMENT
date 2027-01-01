// DEF-WPB-AUTH-01: YSyncReview.addLocal/mark administrator guard. HEADLESS Chromium, no cloud. Non-admin is SIMULATED by overriding YData.isAdmin in the page (application-level control, not server security).
const {chromium}=require('playwright');
const BUILD=process.env.BUILD;const PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
const RES=[];const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data):/.test(u))return r.continue();if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
await c.addInitScript(require('./yds_auto.js').src);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}
const seed=()=>p.evaluate(()=>{const o={items:[{id:'it1',kind:'LOCAL_ONLY',crew:{id:'zz-1',name:'GuardProbe',staffId:'GP-1',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]}}]};const k=Object.keys(localStorage).find(x=>/SYNC_REVIEW/.test(x))||'YFORMS_SYNC_REVIEW';localStorage.setItem(k,JSON.stringify(o));return k});
T('AUTH-0','API exposed and admin session is admin',await p.evaluate(()=>typeof YSyncReview.addLocal==='function'&&typeof YSyncReview.mark==='function'&&YData.isAdmin()===true),'');
// non-admin (simulated)
await seed();
const na=await p.evaluate(()=>{const orig=YData.isAdmin;YData.isAdmin=()=>false;const before=Store.get('crew').length;let r,m;try{r=YSyncReview.addLocal(YSyncReview.load().items[0]);m=YSyncReview.mark('it1','ADDED')}finally{YData.isAdmin=orig}return{r,m,added:Store.get('crew').length-before,resolved:YSyncReview.load().items[0].resolved||null,has:Store.get('crew').some(x=>x.name==='GuardProbe')}});
T('AUTH-1','non-admin addLocal is refused and adds no crew',na.r&&na.r.ok===false&&na.added===0&&!na.has,JSON.stringify(na));
T('AUTH-2','non-admin mark is refused and the review item stays unresolved',na.m===false&&na.resolved===null,JSON.stringify(na));
// admin
const ad=await p.evaluate(()=>{const before=Store.get('crew').length;const r=YSyncReview.addLocal(YSyncReview.load().items[0]);const m=YSyncReview.mark('it1','ADDED');return{r,m,added:Store.get('crew').length-before,resolved:YSyncReview.load().items[0].resolved}});
T('AUTH-3','admin addLocal adds the crew and mark resolves the item (regression)',ad.r&&ad.r.ok===true&&ad.added===1&&ad.resolved==='ADDED',JSON.stringify(ad));
T('AUTH-4','no page errors',errs.length===0,errs.join('|'));
await b.close();const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
