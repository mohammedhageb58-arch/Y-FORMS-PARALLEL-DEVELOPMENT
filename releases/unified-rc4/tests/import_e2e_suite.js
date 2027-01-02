// T08 — Crew import end-to-end (real UI: file chooser, preview modal, Apply). Headless Chromium, cloud blocked.
// SheetJS is REPLACED by a tiny CSV shim served for the app's own CDN URL (no SheetJS is available offline): the app's analyse/preview/apply logic and persistence are exercised, real .xlsx parsing is NOT.
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path');
const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
const SHIM=`(()=>{function csv(t){const R=[];let row=[],f='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=ch}else if(ch=='"')q=true;else if(ch==','){row.push(f);f=''}else if(ch=='\\n'||ch=='\\r'){if(ch=='\\r'&&t[i+1]=='\\n')i++;row.push(f);R.push(row);row=[];f=''}else f+=ch}if(f!==''||row.length){row.push(f);R.push(row)}return R}
window.XLSX={read:(ab)=>({SheetNames:['Sheet1'],Sheets:{Sheet1:{rows:csv(new TextDecoder().decode(ab))}}}),utils:{sheet_to_json:(ws)=>ws.rows}}})()`;
const RES=[];const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'imp-'));const F=(n,s)=>{const f=path.join(dir,n);fs.writeFileSync(f,s);return f};
const H='NAME,STAFF ID,RANK,FLEET,BASE,PHONE,EMAIL,STATUS\n';
const A=F('crew_a.csv',H+['Import Alpha,IM-001,CAPT,A320,Aden,0711234567,alpha@example.invalid,Active','Import Beta,IM-002,CAPT,A330,Aden,711234568,beta@example.invalid,Active','Import NoId,,CAPT,A320,Aden,,,','  ,IM-004,CAPT,A320,Aden,,,','Import BadRank,IM-005,ZZZ,A320,Aden,,,','Import Gamma,IM-006,CAPT,A320,Aden,,not-an-email,Active','Import AlphaAgain,IM-001,CAPT,A320,Aden,,,',',,,,,,,'].join('\n')+'\n');
const B=F('crew_b.csv',H+['Import Alpha,IM-001,F/O,A320,Aden,,,Active','Import Beta,im-002,CAPT,A330,Aden,711234568,beta@example.invalid,Active','Import Spaced,IM 001,CAPT,A320,Aden,,,','Import Seven,IM-007,CAPT,A320,Aden,,,','Import SevenSpaced,im 007,CAPT,A320,Aden,,,'].join('\n')+'\n');
const BAD=F('crew_bad.csv','foo,bar\n1,2\n');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data):/.test(u))return r.continue();if(/cdn\.sheetjs\.com/.test(u))return r.fulfill({status:200,contentType:'application/javascript',body:SHIM});if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
await c.addInitScript(require('./yds_auto.js').src);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
async function login(){await p.goto('file://'+BUILD);await p.waitForTimeout(1500);await p.fill('#lgId','82900');await p.fill('#lgPw',PW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500);
 if(await p.$('#yaOk')){await p.fill('#yaCur',PW);await p.fill('#yaNew',NPW);await p.fill('#yaCnf',NPW);await p.click('#yaOk');await p.waitForTimeout(800)}else if(await p.$('#lgPw')){await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}}
await login();
const toast=async()=>(await p.locator('#toast').innerText()).trim();
const crewN=()=>p.evaluate(()=>Store.get('crew').length);
const one=(sid)=>p.evaluate(s=>{const x=Store.get('crew').find(c=>c.staffId===s);return x?{name:x.name,rank:x.rank,fleet:x.fleet,phone:x.phone,email:x.email}:null},sid);
const kp=async()=>{const t=await p.locator('.mo .kp').innerText();const g=l=>+(t.match(new RegExp(l+'\\s*\\n?\\s*(\\d+)','i'))||[])[1];return{n:g('New'),u:g('Updated'),s:g('Skipped')}};
async function choose(f){await p.click('#tabs [data-tab="crew"]');await p.waitForTimeout(300);await p.locator('#impFile').setInputFiles(f);await p.waitForSelector('.mo #impOk',{timeout:15000}).catch(()=>{})}
const rowsTxt=()=>p.locator('.mo table.ora').innerText();
const n0=await crewN();
// IM-1 preview only
await choose(A);const k1=await kp();const tx=await rowsTxt();
T('IM-1','preview counts: 3 new, 0 updated, 5 skipped (no ID, no name, bad rank, duplicate row, blank)',k1.n===3&&k1.u===0&&k1.s===5,JSON.stringify(k1));
T('IM-2','preview gives a reason for each rejected row',/Missing Staff ID/.test(tx)&&/Missing name/.test(tx)&&/Unknown rank "ZZZ"/.test(tx)&&/Duplicate row in file/.test(tx),tx);
T('IM-3','invalid email is flagged in the preview but the record is still importable',/invalid email/.test(tx),tx);
await p.locator('.mo [data-x]').first().click();await p.waitForTimeout(200);
T('IM-4','cancelling the preview saves nothing',await crewN()===n0,'');
// apply
await choose(A);await p.click('#impOk');await p.waitForTimeout(800);const t1=await toast();
T('IM-5','Apply reports the result and adds exactly the 3 valid crew',/Import complete: 3 new, 0 updated, 5 skipped/.test(t1)&&await crewN()===n0+3,t1);
const a=await one('IM-001'),g=await one('IM-006'),nb=await one('IM-005'),ni=await p.evaluate(()=>Store.get('crew').some(c=>c.name==='Import NoId'));
T('IM-6','imported data is correct: phone normalised to +967, fleet/rank mapped, invalid email dropped, rejected rows absent',a&&a.phone==='+967711234567'&&a.rank==='CAPT'&&a.fleet==='A320'&&g&&!g.email&&!nb&&!ni,JSON.stringify({a,g,nb,ni}));
T('IM-7','the duplicate file row did not overwrite the first (IM-001 is still "Import Alpha")',a&&a.name==='Import Alpha','');
const au=await p.evaluate(()=>Store.get('audit').some(x=>/IMPORT crew_a\.csv/.test(JSON.stringify(x))));T('IM-8','the import is recorded in the audit log',au,'');
// second file: update / unchanged / normalised duplicate id
await choose(B);const k2=await kp();const tx2=await rowsTxt();
T('IM-9','re-import: 1 updated (rank change), 1 genuinely new (IM-007), unchanged row not counted',k2.u===1&&k2.n===1&&/Unchanged|No changes/.test(tx2),JSON.stringify(k2)+tx2);
T('IM-10','a row whose Staff ID equals an existing one after normalisation ("IM 001" vs "IM-001") is shown as skipped in the PREVIEW, and a second spaced/cased copy of IM-007 in the same file is skipped as a duplicate',/IM 001[\s\S]*Staff ID already in use/.test(tx2)&&/im 007[\s\S]*Duplicate row in file/.test(tx2)&&k2.s===3,JSON.stringify(k2)+' '+tx2);
await p.click('#impOk');await p.waitForTimeout(800);const t2=await toast();
const a2=await one('IM-001');T('IM-11','Apply updates only what changed; no second record is created for the spaced Staff ID',a2&&a2.rank==='F/O'&&await crewN()===n0+4&&!await one('IM 001')&&!await one('im 007')&&!!await one('IM-007'),t2+' '+JSON.stringify(a2));
// bad file
await p.click('#tabs [data-tab="crew"]');await p.locator('#impFile').setInputFiles(BAD);await p.waitForTimeout(1200);
T('IM-12','a file with no usable header is rejected with a message and no preview',await p.locator('.mo #impOk').count()===0&&/no header|No usable sheet|skipped/i.test(await toast()),await toast());
// persistence
await p.reload();await p.waitForTimeout(1500);if(await p.$('#lgPw')){await p.fill('#lgId','82900');await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}
const r=await one('IM-002'),r1=await one('IM-001');T('IM-13','imported and updated records survive a reload',r&&r.name==='Import Beta'&&r1&&r1.rank==='F/O',JSON.stringify([r,r1]));
T('IM-14','no uncaught page errors',errs.length===0,errs.join('|'));
await b.close();fs.writeFileSync(process.env.YF_RESULT_JSON||path.join(os.tmpdir(),'import_results.json'),JSON.stringify(RES,null,1));const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
