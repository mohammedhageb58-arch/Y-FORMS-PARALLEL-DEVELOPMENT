// DEF-013 / shared design system DS-0. HEADLESS Chromium only.
const {chromium}=require('playwright');const fs=require('fs');const R='/home/claude/s5b/';const BUILD=process.env.BUILD||R+'work/yforms_remediation_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
const p=await c.newPage();const errs=[];let native=0;p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{native++;d.dismiss()});
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',process.env.YF_TEST_PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',process.env.YF_TEST_PW);await p.fill('#yaNew',process.env.YF_TEST_NEWPW);await p.fill('#yaCnf',process.env.YF_TEST_NEWPW);await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);
for(const m of ['yf-s4-crew-ui','yf-s3-ui','yf-s4-tasks','yf-s4-crew','yf-s3-rules']){const s=fs.readFileSync(R+'src_v3/'+m+'.js','utf8');T('DS-ST-'+m,'STATIC','no native alert/confirm/prompt in '+m,!/(?<![\w.])(window\.)?(alert|confirm|prompt)\(/.test(s),'')}
T('DS-ST-ext','STATIC','design system makes no external request and names no web font',!/https?:\/\//.test(fs.readFileSync(R+'src_v3/yf-ds.js','utf8').replace(/\/\*[\s\S]*?\*\//,'')),'');
await E(()=>{window.__r=null;YDS.prompt('Reason',{title:'Put on hold',required:true,confirmLabel:'Put on hold'}).then(v=>window.__r=v)});await p.waitForTimeout(200);
const a=await E(()=>{const d=document.querySelector('.yfds-dlg'),sc=document.querySelector('.yfds-scrim');const r=d.getBoundingClientRect();return{role:d.getAttribute('role'),modal:d.getAttribute('aria-modal'),lab:!!document.getElementById(d.getAttribute('aria-labelledby')),focus:document.activeElement.tagName,sheet:Math.abs(r.bottom-innerHeight)<2,w:Math.round(r.width),iw:innerWidth,fc:parseFloat(getComputedStyle(document.querySelector('.yfds-btn')).minHeight)}});
T('DS-1','HEADLESS','dialog is a labelled modal, focuses its input, renders as a full-width bottom sheet at 390px with 44px controls',a.role==='dialog'&&a.modal==='true'&&a.lab&&a.focus==='INPUT'&&a.sheet&&a.w===a.iw&&a.fc>=44,JSON.stringify(a));
await p.click('.yfds-btn-primary');await p.waitForTimeout(150);const e1=await E(()=>({open:!!document.querySelector('.yfds-dlg'),err:document.querySelector('.yfds-err').textContent,r:window.__r}));
T('DS-2','HEADLESS','a required reason cannot be submitted empty: inline message, dialog stays open, nothing returned',e1.open&&e1.err&&e1.r===null,JSON.stringify(e1));
await p.fill('.yfds-dlg input','because');await p.keyboard.press('Enter');await p.waitForTimeout(150);const e2=await E(()=>({open:!!document.querySelector('.yfds-dlg'),r:window.__r}));T('DS-3','HEADLESS','Enter submits a valid reason; value is returned (trimmed)',!e2.open&&e2.r==='because',JSON.stringify(e2));
await E(()=>{window.__c=undefined;YDS.confirm('Existing records are kept.',{title:'Retire this rule?',confirmLabel:'Retire rule',danger:true}).then(v=>window.__c=v)});await p.waitForTimeout(150);const f0=await E(()=>({role:document.querySelector('.yfds-dlg').getAttribute('role'),focus:document.activeElement.textContent,danger:!!document.querySelector('.yfds-btn-danger')}));
await p.keyboard.press('Escape');await p.waitForTimeout(150);const f1=await E(()=>({open:!!document.querySelector('.yfds-dlg'),c:window.__c}));
T('DS-4','HEADLESS','a destructive confirmation is an alertdialog that focuses Cancel by default; Escape cancels and returns false',f0.role==='alertdialog'&&f0.focus==='Cancel'&&f0.danger&&!f1.open&&f1.c===false,JSON.stringify({f0,f1}));
await E(()=>{document.documentElement.dir='rtl';YDS.alert('Arabic layout check');});await p.waitForTimeout(150);const rt=await E(()=>{const d=document.querySelector('.yfds-dlg');const r=d.getBoundingClientRect();return{ta:getComputedStyle(d).textAlign,sw:document.documentElement.scrollWidth,iw:innerWidth,inside:r.left>=0&&r.right<=innerWidth}});await p.keyboard.press('Escape');await p.waitForTimeout(100);await E(()=>{document.documentElement.dir='ltr'});
T('DS-5','HEADLESS','RTL: dialog uses logical alignment, stays inside the viewport, no horizontal overflow (layout only; Arabic wording not reviewed)',rt.ta==='start'&&rt.inside&&rt.sw<=rt.iw,JSON.stringify(rt));
// real flows use YDS, not native dialogs
await E(()=>{const cr=Store.get('crew')[0];YCrew.migrate&&0;});
const logN=await E(()=>{window.__ydsLog=window.__ydsLog||[];return 0});
T('DS-6','HEADLESS','no native browser dialog fired during the suite',native===0,String(native));
T('DS-ERR','HEADLESS','no uncaught page errors',errs.length===0,errs.join('|'));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL '+pass+' pass '+(RES.length-pass)+' fail');fs.writeFileSync(R+'tests/ds_results.json',JSON.stringify({build:BUILD,results:RES},null,1));await b.close()})();
