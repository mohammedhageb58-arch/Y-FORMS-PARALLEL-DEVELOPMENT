// T11 integration suite: S8 crew-ID guards, run against the BUILT production HTML (headless Chromium, synthetic snapshots, no network, no login needed).
const {chromium}=require('playwright');const BUILD=process.env.BUILD;if(!BUILD){console.log('set BUILD');process.exit(2)}
const RES=[];const T=(id,name,ok,det)=>{RES.push(!!ok);console.log((ok?'PASS ':'FAIL ')+id+' '+name+(ok?'':' :: '+String(det||'').slice(0,300)))};
(async()=>{const b=await chromium.launch(),c=await b.newContext();await c.route('**/*',r=>/^(file|data|blob):/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+BUILD);await p.waitForTimeout(1500);
const run=sn=>p.evaluate(s=>{const r=YS8.compute(s,{asOf:'2027-01-10'}),D=r.domains,row=(d,t)=>D[d].tables.find(x=>x.id===t).rows;return{exp:row('expirations','exp').map(x=>JSON.stringify(x)),legacy:row('evidence_gaps','legacy').map(x=>JSON.stringify(x)),crew:row('crew_compliance','crew').map(x=>JSON.stringify(x)),fss:row('resources','fss').map(x=>JSON.stringify(x))}},sn);
const mk=(id,n,extra)=>Object.assign({id,name:n,staffId:'S'+n,rank:'CAPT',group:'Flight',fleet:'A320',status:'Active',creds:[{name:'Medical '+n,expiry:'2027-09-01'}],courseRecs:[{courseId:'co1',expiry:'2027-08-01'}]},extra||{});
const base={courses:[{id:'co1',name:'CRM'}],trainingRecords:[],fss:[{id:'p',name:'FSS Provider'}]};
const has=(a,s)=>a.some(x=>x.includes(s));
// valid
let r=await run({...base,crew:[mk('c1','Validone')],fssReqs:[{id:'f2',providerId:'p',crewId:'c1',desc:'y',need:'n'}]});
T('T11-1','valid crew ID: legacy credential and course record attributed in expirations and legacy-evidence',has(r.exp,'Medical Validone')&&has(r.exp,'CRM')&&has(r.legacy,'Medical Validone')&&has(r.legacy,'CRM'),JSON.stringify(r).slice(0,300));
T('T11-2','valid crew ID: FSS request resolves the crew name',has(r.fss,'Validone'),r.fss.join('|'));
const bads=[['missing (no id)',undefined],['null',null],['empty string',''],['whitespace','  '],['string "undefined"','undefined'],['string "UNDEFINED" (case)',' Undefined ']];
let i=3;for(const [lbl,v] of bads){const nm='Bad'+i;r=await run({...base,crew:[mk('c1','Validone'),mk(v,nm)],fssReqs:[{id:'f1',providerId:'p',crewId:v,desc:'x',need:'n'}]});
 T('T11-'+(i++),'invalid crew ID ('+lbl+'): excluded from expirations and legacy-evidence, valid crew unaffected, FSS request not attributed',!has(r.exp,nm)&&!has(r.legacy,nm)&&has(r.exp,'Medical Validone')&&has(r.legacy,'Medical Validone')&&!has(r.fss,nm),JSON.stringify({e:r.exp.length,l:r.legacy.length}))}
// legacy evidence with a training record for the valid crew still hides only the covered item
r=await run({...base,crew:[mk('c1','Validone')],trainingRecords:[{id:'t1',crew_id:'c1',name:'Medical Validone',expiry:'2028-01-01'}]});
T('T11-'+(i++),'valid legacy evidence still listed only for items without a training record (existing behaviour preserved)',!has(r.legacy,'Medical Validone')&&has(r.legacy,'CRM'),r.legacy.join('|'));
// training record pointing at invalid id does not attach to a crew
r=await run({...base,crew:[mk('c1','Validone',{creds:[]})],trainingRecords:[{id:'t2',crew_id:'undefined',name:'Stray',expiry:'2028-01-01'},{id:'t3',crew_id:'c1',name:'Real',expiry:'2028-01-01'}]});
T('T11-'+(i++),'training record with invalid crew_id is not attributed; valid one is',!has(r.exp,'Stray')&&has(r.exp,'Real'),r.exp.join('|'));
T('T11-'+(i++),'no uncaught page errors',errs.length===0,errs.join('|'));
await b.close();const f=RES.filter(x=>!x).length;console.log('TOTAL '+RES.length+' pass '+(RES.length-f)+' fail '+f);process.exit(f?1:0)})();
