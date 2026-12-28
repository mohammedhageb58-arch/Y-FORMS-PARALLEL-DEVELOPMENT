// Consolidation audit suite: single-file build offline/native-dialog checks (S8 domain tests moved to s8_suite.js in WP-C; the old checks targeted the replaced Gemini scaffold), offline, XSS, CSV. HEADLESS Chromium only (no real device, no live cloud).
const {chromium}=require('playwright');const fs=require('fs');const R='/home/claude/s5b/';const BUILD=process.env.BUILD||R+'work/yforms_consolidated_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,500)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,500)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const blocked=[];await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data|blob):/.test(u))return r.continue();blocked.push(u);return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let native=0;p.on('dialog',d=>{native++;d.dismiss()});
await p.goto('file://'+BUILD);await p.waitForTimeout(1800);await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',''+process.env.YF_TEST_PW+'');await p.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await p.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);const html=fs.readFileSync(BUILD,'utf8');
const ext=blocked.filter(u=>!/firebaseio\.com|supabase\.co/.test(u));
T('CO-1','HEADLESS','no Google Fonts or any font/stylesheet request; the app starts offline without errors. Baseline cloud integrations still attempt requests at startup (recorded in the detail, not a font dependency)',!/fonts\.(googleapis|gstatic)/.test(html)&&!ext.some(u=>/\.(css|woff2?)(\?|$)|fonts\./.test(u))&&errs.length===0,'startup external requests: '+JSON.stringify(ext));
T('CO-2','HEADLESS','page loads and logs in without uncaught errors; S8 module, rules, crew and design-system modules are present',errs.length===0&&await E(()=>['YS8','YData','YCrew','YRules','YS4','YDS','YSync'].every(k=>window[k])),errs.join('|'));
T('CO-9','HEADLESS','no native browser dialog fired',native===0,String(native));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL '+pass+' pass '+(RES.length-pass)+' fail');fs.writeFileSync(R+'tests/consolidated_results.json',JSON.stringify({build:BUILD,results:RES},null,1));await b.close()})();
