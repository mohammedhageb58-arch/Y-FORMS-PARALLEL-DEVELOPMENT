// T08 — Real .xlsx crew import end-to-end (real SheetJS 0.20.1, real .xlsx workbooks, real UI: file chooser, preview modal, Apply).
// The app loads SheetJS from https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js.
// This suite serves that exact library from a local copy (YF_SHEETJS, or downloaded once into os.tmpdir()).
// All cloud/Firebase requests are blocked. Synthetic data only.
const {chromium}=require('playwright');
const fs=require('fs'),os=require('os'),path=require('path'),https=require('https');
const BUILD=process.env.BUILD,PW=process.env.YF_TEST_PW,NPW=process.env.YF_TEST_NEWPW;
if(!BUILD||!PW||!NPW){console.log('set BUILD, YF_TEST_PW, YF_TEST_NEWPW');process.exit(2)}
const XLSX_URL='https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';
const LIBCACHE=process.env.YF_SHEETJS||path.join(os.tmpdir(),'xlsx_0.20.1.full.min.js');
const download=(url,dest)=>new Promise((ok,no)=>{const out=fs.createWriteStream(dest);https.get(url,r=>{if(r.statusCode!==200)return no(new Error('HTTP '+r.statusCode));r.pipe(out);out.on('finish',()=>out.close(()=>ok()))}).on('error',no)});
(async()=>{
 if(!fs.existsSync(LIBCACHE)){console.log('downloading SheetJS 0.20.1 from '+XLSX_URL);await download(XLSX_URL,LIBCACHE)}
 const libSrc=fs.readFileSync(LIBCACHE,'utf8');
 const X=require(LIBCACHE);
 if(X.version!=='0.20.1'){console.log('unexpected SheetJS version '+X.version);process.exit(2)}
 const RES=[];
 const T=(id,name,ok,det)=>{RES.push({id,pass:!!ok,detail:String(det||'').slice(0,300)});console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'impx-'));
 const H=['NAME','STAFF ID','RANK','FLEET','BASE','PHONE','EMAIL','STATUS'];
 const mkXlsx=(name,sheets)=>{const wb=X.utils.book_new();for(const s of sheets)X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(s.rows),s.name);const buf=X.write(wb,{type:'buffer',bookType:'xlsx'});const f=path.join(dir,name);fs.writeFileSync(f,buf);return f};
 const A=mkXlsx('crew_a.xlsx',[{name:'Crew',rows:[H,
  ['Import Alpha','IM-001','CAPT','A320','Aden','0711234567','alpha@example.invalid','Active'],
  ['Import Beta','IM-002','CAPT','A330','Aden','711234568','beta@example.invalid','Active'],
  ['Import NoId','','CAPT','A320','Aden','','',''],
  ['  ','IM-004','CAPT','A320','Aden','','',''],
  ['Import BadRank','IM-005','ZZZ','A320','Aden','','',''],
  ['Import Gamma','IM-006','CAPT','A320','Aden','','not-an-email','Active'],
  ['Import AlphaAgain','IM-001','CAPT','A320','Aden','','',''],
  ['','','','','','','','']]}]);
 const B=mkXlsx('crew_b.xlsx',[{name:'Crew',rows:[H,
  ['Import Alpha','IM-001','F/O','A320','Aden','','','Active'],
  ['Import Beta','im-002','CAPT','A330','Aden','711234568','beta@example.invalid','Active'],
  ['Import Spaced','IM 001','CAPT','A320','Aden','','',''],
  ['Import Seven','IM-007','CAPT','A320','Aden','','',''],
  ['Import SevenSpaced','im 007','CAPT','A320','Aden','','','']]}]);
 const M=mkXlsx('crew_multi.xlsx',[
  {name:'Notes',rows:[['foo','bar'],['1','2']]},
  {name:'CrewData',rows:[H,['Import Multi','IM-008','CAPT','A320','Aden','','','Active'],['Import MultiBad','IM-009','ZZZ','A320','Aden','','','']]}]);
 const BADFILE=path.join(dir,'crew_bad.xlsx');fs.writeFileSync(BADFILE,Buffer.from('this is not a real xlsx workbook'));
 const magic=fs.readFileSync(A).slice(0,4).toString('hex');
 T('X-0','fixtures are real .xlsx (ZIP local-file header 504b0304) and SheetJS 0.20.1 is the real library',magic==='504b0304'&&X.version==='0.20.1','magic='+magic+' version='+X.version);
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.route('**/*',r=>{const u=r.request().url();if(/^(file|data):/.test(u))return r.continue();if(/cdn\.sheetjs\.com/.test(u))return r.fulfill({status:200,contentType:'application/javascript',body:libSrc});if(/firebaseio\.com/.test(u))return r.fulfill({status:503,body:'down'});return r.abort()});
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
 // preview only
 await choose(A);const libVer=await p.evaluate(()=>window.XLSX&&window.XLSX.version);
 T('X-1','the page loaded real SheetJS served for its own CDN URL',libVer==='0.20.1','version='+libVer);
 const k1=await kp();const tx=await rowsTxt();const warn1=await p.locator('.mo .wn').innerText();
 T('X-2','real .xlsx preview counts: 3 new, 0 updated, 5 skipped (no ID, no name, bad rank, duplicate row, blank)',k1.n===3&&k1.u===0&&k1.s===5,JSON.stringify(k1));
 T('X-3','real .xlsx preview gives a reason for each rejected row',/Missing Staff ID/.test(tx)&&/Missing name/.test(tx)&&/Unknown rank "ZZZ"/.test(tx)&&/Duplicate row in file/.test(tx),tx);
 T('X-4','invalid email is flagged in the preview but the record is still importable',/invalid email/.test(tx),tx);
 await p.locator('.mo [data-x]').first().click();await p.waitForTimeout(200);
 T('X-5','cancelling the real .xlsx preview saves nothing',await crewN()===n0,'');
 // apply
 await choose(A);await p.click('#impOk');await p.waitForTimeout(800);const t1=await toast();
 T('X-6','Apply reports the result and adds exactly the 3 valid crew from the .xlsx',/Import complete: 3 new, 0 updated, 5 skipped/.test(t1)&&await crewN()===n0+3,t1);
 const a=await one('IM-001'),g=await one('IM-006'),nb=await one('IM-005'),ni=await p.evaluate(()=>Store.get('crew').some(c=>c.name==='Import NoId'));
 T('X-7','imported .xlsx data is correct: phone normalised, fleet/rank mapped, invalid email dropped, rejected rows absent',a&&a.phone==='+967711234567'&&a.rank==='CAPT'&&a.fleet==='A320'&&g&&!g.email&&!nb&&!ni,JSON.stringify({a,g,nb,ni}));
 T('X-8','the duplicate row in the .xlsx did not overwrite the first (IM-001 is still "Import Alpha")',a&&a.name==='Import Alpha','');
 const au=await p.evaluate(()=>Store.get('audit').some(x=>/IMPORT crew_a\.xlsx/.test(JSON.stringify(x))));
 T('X-9','the .xlsx import is recorded in the audit log',au,'');
 // second real .xlsx: update / new / normalised duplicate id
 await choose(B);const k2=await kp();const tx2=await rowsTxt();
 T('X-10','real .xlsx re-import: 1 updated (rank change), 1 genuinely new (IM-007), unchanged row not counted',k2.u===1&&k2.n===1&&/Unchanged|No changes/.test(tx2),JSON.stringify(k2)+tx2);
 T('X-11','a spaced Staff ID (IM 001 vs IM-001) is skipped in preview, and a spaced copy of IM-007 is skipped as a duplicate row',/IM 001[\s\S]*Staff ID already in use/.test(tx2)&&/im 007[\s\S]*Duplicate row in file/.test(tx2)&&k2.s===3,JSON.stringify(k2)+' '+tx2);
 await p.click('#impOk');await p.waitForTimeout(800);const t2=await toast();
 const a2=await one('IM-001');
 T('X-12','Apply updates only what changed; no second record is created for the spaced Staff ID',a2&&a2.rank==='F/O'&&await crewN()===n0+4&&!await one('IM 001')&&!await one('im 007')&&!!await one('IM-007'),t2+' '+JSON.stringify(a2));
 // multi-sheet real .xlsx: sheet without header skipped with warning, valid sheet imported
 await choose(M);const k3=await kp();const modal3=await p.locator('.mo .wn').innerText();
 T('X-13','multi-sheet .xlsx: sheet without a NAME header is skipped with a visible warning; valid sheet still previews 1 new and 1 skipped',k3.n===1&&k3.u===0&&k3.s===1&&/Sheet "Notes"/.test(modal3)&&/no header/i.test(modal3),JSON.stringify(k3)+' '+modal3.slice(0,200));
 await p.click('#impOk');await p.waitForTimeout(800);
 T('X-14','multi-sheet .xlsx apply imports the valid row and rejects the bad-rank row',(await one('IM-008'))&&(await one('IM-008')).name==='Import Multi'&&!await one('IM-009'),JSON.stringify(await one('IM-008')));
 // corrupt .xlsx file
 await p.click('#tabs [data-tab="crew"]');await p.locator('#impFile').setInputFiles(BADFILE);await p.waitForTimeout(1200);
 const badToast=await toast();
 T('X-15','a corrupt .xlsx file is rejected with a message and no preview',await p.locator('.mo #impOk').count()===0&&/Import failed|No usable sheet|no header|skipped/i.test(badToast),badToast);
 // persistence
 await p.reload();await p.waitForTimeout(1500);if(await p.$('#lgPw')){await p.fill('#lgId','82900');await p.fill('#lgPw',NPW);await p.click('#loginForm button[type=submit]');await p.waitForTimeout(3500)}
 const r=await one('IM-002'),r1=await one('IM-001');
 T('X-16','real .xlsx imported and updated records survive a reload',r&&r.name==='Import Beta'&&r1&&r1.rank==='F/O',JSON.stringify([r,r1]));
 T('X-17','no uncaught page errors',errs.length===0,errs.join('|'));
 await b.close();
 fs.writeFileSync(process.env.YF_RESULT_JSON||path.join(os.tmpdir(),'import_xlsx_results.json'),JSON.stringify(RES,null,1));
 const f=RES.filter(x=>!x.pass).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0);
})().catch(e=>{console.log('SUITE ERROR '+e.stack);process.exit(2)});
