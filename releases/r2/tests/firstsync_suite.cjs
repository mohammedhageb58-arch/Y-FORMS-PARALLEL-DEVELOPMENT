// WP-B first-cloud-sync reconciliation. HEADLESS with a MOCKED Firebase endpoint (route interception). NOT a live-cloud or two-real-device test.
const {chromium}=require('playwright');const fs=require('fs');const R='';const BUILD=process.env.BUILD||R+'work/yforms_consolidated_build.html';
const PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;if(!PW||!NPW){console.log('set YF_TEST_PW and YF_TEST_NEWPW');process.exit(2)}
const RES=[];const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
let cloud=null,cloudUp=false,puts=[];
async function mk(b){const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data):/.test(u))return r.continue();
  if(/firebaseio\.com/.test(u)){const m=r.request().method();
   if(m==='PUT'){const body=r.request().postData();puts.push(body);cloud=body;return r.fulfill({status:200,contentType:'application/json',body:body})}
   if(!cloudUp)return r.fulfill({status:503,body:'down'});
   return r.fulfill({status:200,contentType:'application/json',body:cloud||'null'})}
  return r.abort()});
 await c.addInitScript(require('./yds_auto.cjs').src);return c}
async function login(p){const path = require('path'); await p.goto('file://' + path.resolve(BUILD));await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
 if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}}
(async()=>{const b=await chromium.launch();
// Device A: shared cloud data
cloudUp=true;const cA=await mk(b);const pA=await cA.newPage();const eA=[];pA.on('pageerror',e=>eA.push(e.message));await login(pA);
await pA.evaluate(()=>{Store.add('crew',{name:'CloudOnlyOne',staffId:'CLD1',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]});Store.add('crew',{name:'DupShared',staffId:'DUP-7',rank:'FO',group:'Flight',fleet:'A320',status:'Active',creds:[]})});
await pA.waitForTimeout(6000);const aCrew=await pA.evaluate(()=>Store.get('crew').map(x=>x.staffId));
T('FS-0','HEADLESS-MOCK','device A pushed its crew to the mocked cloud',!!cloud&&/CLD1/.test(cloud),'puts='+puts.length);
const cloudSnap=cloud;await cA.close();
// Device B: cloud down at first, local-only data entered, then cloud comes up
cloud=null;cloudUp=false;const cB=await mk(b);const pB=await cB.newPage();const eB=[];pB.on('pageerror',e=>eB.push(e.message));await login(pB);
await pB.evaluate(()=>{Store.add('crew',{name:'LocalOnlyZed',staffId:'LOC9',rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[]});Store.add('crew',{name:'DupLocal',staffId:'dup 7',rank:'FO',group:'Flight',fleet:'A320',status:'Active',creds:[]})});
const beforeIds=await pB.evaluate(()=>Store.get('crew').map(x=>x.id));
cloud=cloudSnap;cloudUp=true;const putsBefore=puts.length;await pB.evaluate(()=>{window.__ydsQ.push(null,null,null)});
await pB.evaluate(()=>YCloud.pullInitialCloudState(true));await pB.waitForTimeout(1000);
const st=await pB.evaluate(()=>{const c=Store.get('crew');const sid=c.map(x=>String(x.staffId).replace(/[\s\-_.\/]/g,'').toUpperCase());return{names:c.map(x=>x.name),dupSid:sid.length-new Set(sid).size,rev:(JSON.parse(localStorage.getItem('YFORMS_SYNC_REVIEW')||'{"items":[]}')).items,rec:Object.keys(localStorage).filter(k=>/^YFORMS_RECOVERY_FIRSTSYNC_/.test(k))}});
T('FS-1','HEADLESS-MOCK','after the first pull the cloud crew are present and local-only crew are not silently merged',st.names.includes('CloudOnlyOne')&&st.names.includes('DupShared')&&!st.names.includes('LocalOnlyZed')&&!st.names.includes('DupLocal'),JSON.stringify(st.names));
T('FS-2','HEADLESS-MOCK','no Staff ID duplicates exist after the first pull',st.dupSid===0,st.dupSid);
const nLoc=st.rev.filter(i=>i.kind==='LOCAL_ONLY').length,nDup=st.rev.filter(i=>i.kind==='DUPLICATE').length;
T('FS-3','HEADLESS-MOCK','review list holds exactly one LOCAL_ONLY item and the Staff-ID duplicates (incl. DupLocal and the independently seeded demo crew)',nLoc===1&&nDup>=1&&st.rev.some(i=>i.kind==='DUPLICATE'&&i.crew.name==='DupLocal'),nLoc+'/'+nDup);
const recOk=st.rec.length>=1&&await pB.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k));return /LocalOnlyZed/.test(JSON.stringify(o))&&/DupLocal/.test(JSON.stringify(o))},st.rec[0]);
T('FS-4','HEADLESS-MOCK','a recovery copy with the complete pre-pull local data was stored',recOk,st.rec.join(','));
// review dialogs: admin chooses Add for LOCAL_ONLY, Keep cloud for duplicate
await pB.waitForTimeout(5000);await pB.evaluate(()=>{window.__ydsQ.length=0;window.__ydsQ.push(undefined,undefined)});
const res=await pB.evaluate(()=>YSyncReview.run());await pB.waitForTimeout(500);
const after=await pB.evaluate(()=>({c:Store.get('crew').map(x=>({n:x.name,id:x.id})),pend:YSyncReview.pending().length,items:YSyncReview.load().items.map(i=>i.resolved)}));
const zed=after.c.find(x=>x.n==='LocalOnlyZed');
T('FS-5','HEADLESS-MOCK','administrator approval adds the held member with its original id; duplicate is kept as cloud record; nothing pending',res.shown===2&&zed&&beforeIds.includes(zed.id)&&!after.c.some(x=>x.n==='DupLocal')&&after.pend===0,JSON.stringify({res,zed:!!zed,idKept:zed&&beforeIds.includes(zed.id),dupLeft:after.c.some(x=>x.n==='DupLocal'),pend:after.pend,items:after.items}));
await pB.waitForTimeout(7000);
T('FS-6','HEADLESS-MOCK','the approved member is pushed to the (mocked) cloud',puts.length>putsBefore&&/LocalOnlyZed/.test(cloud)&&!/DupLocal/.test(cloud),'puts='+(puts.length-putsBefore));
// live (non-initial) update keeps unpushed local additions
cloudUp=false;await pB.evaluate(()=>{Store.add('crew',{name:'LiveLocalKeep',staffId:'LIV3',rank:'FO',group:'Flight',fleet:'A320',status:'Active',creds:[]})});
const keep=await pB.evaluate(()=>{const l=JSON.parse(localStorage.getItem('YPTRMS_V1'));const r=JSON.parse(JSON.stringify(l.db));r.crew=r.crew.filter(x=>x.name!=='LiveLocalKeep');YData.acceptRemote(l.db,r,false);YData.mergeRemote(l.db,r);return l.db.crew.some(x=>x.name==='LiveLocalKeep')});
T('FS-7','HEADLESS-MOCK','a live (non-initial) merge keeps an unpushed local addition',keep,String(keep));
T('FS-ERR','HEADLESS','no uncaught page errors',eA.length===0&&eB.length===0,eA.concat(eB).join('|'));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL '+pass+' pass '+(RES.length-pass)+' fail');
fs.writeFileSync(R+'tests/firstsync_results.json',JSON.stringify({build:BUILD,class:'headless with mocked Firebase endpoint',results:RES},null,1));await b.close();process.exit(RES.length-pass?1:0)})();
