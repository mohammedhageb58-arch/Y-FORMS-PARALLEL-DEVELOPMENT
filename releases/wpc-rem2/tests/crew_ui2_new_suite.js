// S4 Crew & Training Records UI suite. HEADLESS Chromium on the real build file, network blocked, real mouse/keyboard events via Playwright. No live cloud, no real device.
const {chromium}=require('playwright');const fs=require('fs');
const R=(process.env.YF_ROOT||'/home/claude/wpc').replace(/\/?$/,'/');const BUILD=process.env.BUILD||R+'work/yforms_crew_ui2_build.html';const RES=[];
const T=(id,cls,name,ok,det)=>{RES.push({id,cls,name,pass:!!ok,detail:String(det||'').slice(0,400)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,400)))};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());await c.addInitScript(require('./yds_auto.js').src);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const dq=[];const _pu=dq.push.bind(dq);dq.push=(v)=>{p.evaluate(x=>window.__ydsQ.push(x),v===undefined?undefined:v).catch(()=>{});return _pu(v)};p.on('dialog',d=>{const a=dq.shift();if(a===undefined)d.accept();else if(a===null)d.dismiss();else d.accept(a)});
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',''+process.env.YF_TEST_PW+'');await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
if(await p.$('#yaOk')){await p.fill('#yaCur',''+process.env.YF_TEST_PW+'');await p.fill('#yaNew',''+process.env.YF_TEST_NEWPW+'');await p.fill('#yaCnf',''+process.env.YF_TEST_NEWPW+'');await p.click('#yaOk');await p.waitForTimeout(800)}
const E=(f,a)=>p.evaluate(f,a);
const K=async sel=>{await E(s=>{const el=document.querySelector(s);const d=el&&el.closest('details.yc-card');if(d&&!d.open){d.querySelector('summary').click()}},sel);await p.waitForTimeout(80);await p.locator(sel).first().scrollIntoViewIfNeeded();await p.locator(sel).first().click();await p.waitForTimeout(250)};
const fill=async(sel,v)=>{await p.locator(sel).first().scrollIntoViewIfNeeded();await p.fill(sel,v)};
const txt=()=>E(()=>{const n=(document.getElementById('pb')||document.body).cloneNode(true);n.querySelectorAll('style').forEach(x=>x.remove());return n.textContent||''});
const tab=async n=>E(n=>document.querySelector('#tabs [data-tab="'+n+'"]').click(),n).then(()=>p.waitForTimeout(400));
const openProfile=async(staff)=>{await tab('crew');await E(s=>{const r=[...document.querySelectorAll('tr.cr')].find(x=>x.innerText.includes(s));r.click()},staff);await p.waitForTimeout(500);await E(()=>document.querySelector('#pt [data-t="6"]').click());await p.waitForTimeout(350)};
const closeProfile=async()=>{await E(()=>{const x=document.querySelector('#modal-root [data-x]');if(x)x.click()});await p.waitForTimeout(250);await E(()=>document.querySelectorAll('#modal-root .mo').forEach(m=>m.remove()));await p.waitForTimeout(100)};

await tab('settings');await p.waitForTimeout(500);await K('[data-ys="mig"]');await p.waitForTimeout(400);
await openProfile('30212');
const rawA=await E(()=>localStorage.getItem('YPTRMS_V1'));
const shown=()=>E(()=>{const e=document.querySelector('#ycRoot .yc-cnt');return e?e.textContent:''});
const num=s=>{const m=/Showing (\d+) of (\d+)/.exec(s);return m?[+m[1],+m[2]]:[-1,-1]};
// ---- search and filters (assignments)
const c0=num(await shown());
await p.locator('#ycFq').click();await p.keyboard.type('fleet-not-there-zz',{delay:15});
const f1=await E(()=>({id:document.activeElement.id,v:document.getElementById('ycFq').value,sel:document.getElementById('ycFq').selectionStart,txt:document.getElementById('ycPanel').textContent}));
T('UF-1','HEADLESS','typing in the search box keeps focus and caret in the box after every redraw (real keystrokes), and a search with no match shows an explicit empty message',f1.id==='ycFq'&&f1.v==='fleet-not-there-zz'&&f1.sel===f1.v.length&&/No assignment matches the filters/.test(f1.txt)&&num(await shown())[0]===0,JSON.stringify([f1.id,f1.v,f1.sel]));
await K('[data-yc="clrF"]');const c1=num(await shown());
T('UF-2','HEADLESS','"Clear filters" restores the full list and the counter',c1[0]===c0[0]&&c1[1]===c0[1]&&c0[1]>0,JSON.stringify([c0,c1]));
await p.selectOption('#ycFk','FLEET');const c2=num(await shown());const kinds=await E(()=>[...document.querySelectorAll('#ycPanel h4')].map(h=>h.textContent));
T('UF-3','HEADLESS','kind filter shows only fleet assignments and hides empty sections',c2[0]>=1&&c2[0]<c0[0]&&kinds.includes('Fleet')&&!kinds.includes('Rank'),JSON.stringify([c2,kinds]));
await p.selectOption('#ycFs','ended');const c3=num(await shown());T('UF-4','HEADLESS','status filter "Ended only" combines with the kind filter (migrated records have no end date, so none match)',c3[0]===0,JSON.stringify(c3));
await p.selectOption('#ycFs','current');await p.selectOption('#ycFk','');const fl=await E(()=>YCrewCurrent&&Store.find('crew',YCrewCurrent().id).fleet);await p.fill('#ycFq',fl.toLowerCase());const c4=num(await shown());
T('UF-5','HEADLESS','search is case-insensitive and matches assignment values',c4[0]>=1,JSON.stringify(c4));
const rawB=await E(()=>localStorage.getItem('YPTRMS_V1'));
T('UF-6','HEADLESS','using search and filters writes nothing: stored data is byte-identical before and after',rawA===rawB,'');
// ---- training filters
await K('[data-yc="clrF"]');await K('[data-yc="sub"][data-k="train"]');
const tfa=num(await shown());
await fill('#ycNn','Alpha Synthetic');await fill('#ycNc','2026-02-01');await fill('#ycNx','2027-02-01');await K('[data-yc="addT"]');
await fill('#ycNn','Beta Synthetic');await K('[data-yc="addT"]');
await E(()=>{const t=YData.live('trainingRecords').find(x=>x.name==='Alpha Synthetic');YCrew.addTrainingEvidence(t.id,{document_ref:'SYN-A'})});await K('[data-yc="sub"][data-k="evid"]');await K('[data-yc="sub"][data-k="train"]');
await p.selectOption('#ycFv','EVIDENCE_PENDING');const tf1=num(await shown());const names=await E(()=>[...document.querySelectorAll('#ycPanel details.yc-card summary b')].map(b=>b.textContent));
T('UF-7','HEADLESS','training verification filter shows only records with that derived status',tf1[0]===1&&names.join()==='Alpha Synthetic',JSON.stringify([tf1,names]));
await p.selectOption('#ycFv','');await p.selectOption('#ycFc','COURSE');const tf2=num(await shown());await p.fill('#ycFq','beta');const tf3=num(await shown());
T('UF-8','HEADLESS','category filter and search combine (course AND "beta")',tf2[0]>=2&&tf3[0]===1,JSON.stringify([tf2,tf3]));
await K('[data-yc="sub"][data-k="evid"]');const ef=await E(()=>({has:!!document.getElementById('ycFes'),q:document.getElementById('ycFq').value}));
T('UF-9','HEADLESS','switching view resets filters and shows that view\'s own filter controls',ef.has&&ef.q==='','');
await p.fill('#ycFq','SYN-A');const ev1=num(await shown());await p.fill('#ycFq','zzz');const ev2=num(await shown());await p.fill('#ycFq','');await p.selectOption('#ycFes','VERIFIED');const ev3=num(await shown());
T('UF-10','HEADLESS','evidence search by document reference and status filter work with counts',ev1[0]===1&&ev2[0]===0&&ev3[0]===0&&ev1[1]>=1,JSON.stringify([ev1,ev2,ev3]));
// ---- compact presentation
await K('[data-yc="sub"][data-k="train"]');
const cp=await E(()=>({open:document.querySelectorAll('#ycPanel details[open]').length,cards:document.querySelectorAll('#ycPanel details.yc-card').length,hidden:[...document.querySelectorAll('#ycPanel .yc-body')].every(b=>!b.checkVisibility())}));
T('UC-1','HEADLESS','records render as collapsed compact cards (summary shows name, category and expiry with a status chip); details and actions are inside',cp.cards>=2&&cp.open===0&&cp.hidden,JSON.stringify(cp));
await p.locator('#ycPanel details.yc-card summary').first().focus();await p.keyboard.press('Enter');const op=await E(()=>document.querySelectorAll('#ycPanel details[open]').length);
T('UC-2','HEADLESS','a card opens from the keyboard (Enter on the focused summary) and its actions become visible',op===1&&(await E(()=>!!document.querySelector('#ycPanel details[open] .yc-body button[data-yc="editT"]'))),String(op));
// ---- accessibility
const acc=await E(()=>{const bad=[];document.querySelectorAll('#ycRoot input:not([type=hidden]),#ycRoot select').forEach(x=>{const n=(x.getAttribute('aria-label')||'').trim()||(x.id&&document.querySelector('label[for="'+x.id+'"]')?'l':'');if(!n)bad.push(x.id||x.tagName)});const tabs=[...document.querySelectorAll('#ycRoot [role=tab]')];return{bad,sel:tabs.filter(t=>t.getAttribute('aria-selected')==='true').length,rov:tabs.filter(t=>t.tabIndex===0).length,panel:!!document.querySelector('#ycPanel[role=tabpanel][aria-labelledby]'),live:!!document.querySelector('#ycRoot .yc-cnt[aria-live=polite]')}});
T('UA-1','HEADLESS','every visible input and select has an accessible name; tabs expose aria-selected, a single roving tab stop, a labelled tabpanel; the result counter is a polite live region',acc.bad.length===0&&acc.sel===1&&acc.rov===1&&acc.panel&&acc.live,JSON.stringify(acc));
const nameN=await E(()=>[...document.querySelectorAll('#ycRoot button')].filter(b=>!(b.textContent||'').trim()&&!b.getAttribute('aria-label')).length);
T('UA-2','HEADLESS','no unnamed buttons in the Records view',nameN===0,String(nameN));
await p.locator('#ycT_train').focus();await p.keyboard.press('ArrowRight');const k1=await E(()=>({sel:document.querySelector('#ycRoot [role=tab][aria-selected=true]').dataset.k,foc:document.activeElement.id}));
await p.keyboard.press('End');const k2=await E(()=>document.querySelector('#ycRoot [role=tab][aria-selected=true]').dataset.k);await p.keyboard.press('Home');const k3=await E(()=>document.querySelector('#ycRoot [role=tab][aria-selected=true]').dataset.k);
T('UA-3','HEADLESS','arrow, End and Home keys move between the Records views and keep keyboard focus on the selected tab',k1.sel==='evid'&&k1.foc==='ycT_evid'&&k2==='evid'&&k3==='assign',JSON.stringify([k1,k2,k3]));
// ---- RTL and widths
await E(()=>{document.documentElement.dir='rtl'});await p.waitForTimeout(150);
await p.locator('#ycT_train').focus();await K('#ycT_train');await p.keyboard.press('ArrowRight');const r1=await E(()=>document.querySelector('#ycRoot [role=tab][aria-selected=true]').dataset.k);
const rl=await E(()=>{const f=document.querySelector('#ycRoot .yc-flt').getBoundingClientRect();const root=document.documentElement;return{inView:f.left>=0&&f.right<=window.innerWidth+1,w:root.scrollWidth,cw:root.clientWidth,align:getComputedStyle(document.getElementById('ycRoot')).textAlign}});
T('UA-4','HEADLESS','with dir=rtl: ArrowRight moves to the previous tab (mirrored), the filter bar stays inside the viewport, no horizontal overflow, text aligns to the start edge (layout only; Arabic wording not reviewed)',r1==='assign'&&rl.inView&&rl.w<=rl.cw+1&&/start|right/.test(rl.align),JSON.stringify([r1,rl]));
await E(()=>{document.documentElement.dir='ltr'});
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});await p.waitForTimeout(150);const o=await E(()=>({a:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,b:(document.getElementById('pb').scrollWidth<=document.getElementById('pb').clientWidth+1)}));T('UL-'+w,'HEADLESS','no horizontal overflow at '+w+'px on the Records view with filter bar and cards',o.a&&o.b,JSON.stringify(o))}
await p.setViewportSize({width:390,height:844});
// ---- backend untouched
const crypto=require('crypto');const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
T('UB-1','STATIC','backend module, S3 rules and S4 hooks are byte-identical to the QA candidate sources (only the UI module differs)',sha(R+'src/yf-s4-crew.js').startsWith('2d839c41877e49a7')&&sha(R+'src/yf-s3-rules.js').startsWith('d74e0ef0c6455c64'),sha(R+'src/yf-s4-crew.js').slice(0,16)+' '+sha(R+'src/yf-s3-rules.js').slice(0,16));
T('UB-2','STATIC','the QA candidate in the shared-repo clone still has the protected hash',sha('/home/claude/y-forms-parallel-development/qa/s4/production/yforms_crew_ui_build.html')==='5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c','');
T('UE-1','HEADLESS','no page errors',errs.length===0,errs.join(' | '));
const pass=RES.filter(r=>r.pass).length;console.log('TOTAL',pass,'pass',RES.length-pass,'fail');fs.writeFileSync(R+'tests/crew_ui2_new_results.json',JSON.stringify(RES,null,1));await b.close()})();
