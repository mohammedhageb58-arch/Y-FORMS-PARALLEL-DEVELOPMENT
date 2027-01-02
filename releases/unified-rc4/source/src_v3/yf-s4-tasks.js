/* Y-FORMS 5B-S4: Task Generator integration (YS4). The rules engine (YRules) feeds the existing Brain9 reconcile as an extra controller
   (window.__ybExtraCTL), so creation, dedupe (fingerprint), update, history, user-closure memory and condition-cleared removal are done by the
   one existing Task Generator. The controller is pure (reads only). Ownership/meta enrichment runs after reconcile. Also: On Hold state. */
(()=>{if(window.YS4)return;
const CFGID='S4_CFG',PRE='RULE::';
const cfg=()=>{let r={};try{r=YData.live('orgConfig').find(x=>x.id===CFGID)||{}}catch(e){}return{enabled:r.enabled!==false,ownership_mode:r.ownership_mode||'CREW_ACCOUNT_IF_AVAILABLE'}};
function setCfg(o){const c=Object.assign(cfg(),o);return YData.put('orgConfig',{id:CFGID,enabled:c.enabled,ownership_mode:c.ownership_mode},{note:'task generator settings'})}
const todayStr=()=>{try{return window.YDate&&YDate.today?YDate.today():new Date().toISOString().slice(0,10)}catch(e){return new Date().toISOString().slice(0,10)}};
let GRP=[],memo={k:'',v:null},LAST={fp:new Map(),skipped:[],ts:''};
function sig(){const c=Store.get('crew')||[];let s=todayStr()+'|'+c.length;c.forEach(x=>{s+='|'+x.id+x.fleet+x.rank+x.group+x.status+(x.creds||[]).map(k=>k.name+k.expiry).join(',')});
 s+='#'+YData.live('rules').map(r=>r.id+r.rev).join()+'#'+YData.live('evidence').map(e=>e.id+e.rev).join();return YData.sha(s)}
function decisions(){const k=sig();if(memo.k===k)return memo.v;const v=YRules.evaluateAll({asof:todayStr()});memo={k,v};return v}
/* ---- legacy overlap: never create a second task for what an open legacy/TG task already covers; never remove the legacy task ---- */
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
function legacyCovers(open,crewId,name){const n=norm(name);if(!n)return null;
 for(const t of open){if(String(t.fingerprint||'').startsWith(PRE))continue;const fp=norm(t.fingerprint),rk=norm(t.refKey),mem=(t.memberIds||[]).map(String);
  if(fp==='crew::expiring_credential::'+crewId+'::'+n||fp.startsWith('trn::plan_course::'+crewId+'::'+n))return{by:t.fingerprint,id:t.id};
  if(/^(crew::cred_batch::|trn::plan_batch::)/.test(fp)&&fp.includes('::'+n+'::')&&mem.includes(String(crewId)))return{by:t.fingerprint,id:t.id};
  if(rk.startsWith('auto:expired:'+crewId+':'+n+':'))return{by:t.refKey,id:t.id}}
 return null}
const KIND={ARRANGE_RENEWAL:'plan',OBTAIN_EVIDENCE:'forms',VERIFY_EVIDENCE:'forms',VERIFY_RULE:'internal',OBTAIN_INFORMATION:'internal',RESOLVE_CONFLICT:'internal'};
const NOTE=' Created from a configured rule. Planned is not booked, delivered, assessed or approved; official status changes need an authorised approval.';
function stableReason(d,n){const bits=['Rule: '+d.rule_title+' (version '+d.rule_version+')','Status: '+String(d.requirement_status||'').toLowerCase().replace(/_/g,' '),d.expiry?'Expiry: '+d.expiry:'',n.field?'Missing: '+n.field:''].filter(Boolean);return bits.join('. ')+'.'}
function build(){const out=[],skipped=[],map=new Map();GRP=[];let ds;try{ds=decisions()}catch(e){console.warn('S4 evaluate',e);return{out,skipped,map}}
 const open=(Store.get('tasks')||[]).filter(t=>!t.done);
 const openEngine=new Set(open.map(t=>t.fingerprint).filter(fp=>String(fp||'').startsWith(PRE)));
 YRules.plan(ds).forEach(t=>{const d=t.decision,n=t.need;
  const crew=t.subject_ref.kind==='CREW',fp=PRE+t.kind+'::'+t.fingerprint;
  if(t.kind==='ARRANGE_RENEWAL'&&crew&&!openEngine.has(fp)){const c=legacyCovers(open,t.subject_ref.id,d.req_name);if(c){skipped.push({fingerprint:fp,reason:'COVERED_BY_EXISTING_TASK',by:c.by});return}}
  const due=t.kind==='ARRANGE_RENEWAL'?(d.expiry||''):'';
  const desc={source:'BRAIN',fingerprint:fp,template:'RULES_ENGINE',title:t.title,detail:(d.explain||'').slice(0,480)+NOTE+(due?'':' No deadline is configured for this item; set one when assigning.'),causalReason:stableReason(d,n),
   kind:KIND[t.kind]||'internal',priority:(t.kind==='ARRANGE_RENEWAL'&&d.requirement_status==='EXPIRED')?'HIGH':'NORMAL',dueDate:due,department:'Training',assignedTo:'Training Dept',
   parentType:crew?'crew':'department',parentId:crew?t.subject_ref.id:'TRAINING',parentLabel:crew?'Crew':'Training Department',actions:[]};
  out.push(desc);map.set(fp,{rule_id:t.rule_id,rule_version:t.rule_version,stage:t.lifecycle_stage,subject:t.subject_ref,need:t.kind,req:crew&&t.kind==='ARRANGE_RENEWAL'?(d.req_name||''):''});
  if(crew){const nm=d.subject.name,tpl=t.title.split(nm).join('{crew}'),rx='^'+tpl.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace('\\{crew\\}','\\d+ crew')+'$';GRP.push({rx:new RegExp(rx),m:map.get(fp)})}});
 return{out,skipped,map}}
function controller(W){if(!cfg().enabled)return[];const r=build();LAST={fp:r.map,skipped:r.skipped,grp:GRP.slice(),ts:new Date().toISOString()};clearTimeout(controller._t);controller._t=setTimeout(enrich,0);return r.out}
Object.defineProperty(controller,'name',{value:'rulesEngineController'});
(window.__ybExtraCTL=window.__ybExtraCTL||[]).push(controller);
/* ---- post-reconcile enrichment: metadata, ownership (crew account if one exists), S3 task supersession ---- */
function enrich(){try{const all=Store.get('tasks')||[],mg=Store.get('managers')||[],crew=Store.get('crew')||[],c=cfg();let ch=0;
 const oversee=mg.filter(m=>/admin|manager/i.test(m.role||'')).map(m=>String(m.staffId));
 all.filter(t=>String(t.fingerprint||'').startsWith(PRE)&&!t.done).forEach(t=>{const m=LAST.fp.get(t.fingerprint);if(!m)return;
  const want={origin:'RULES_ENGINE',rule_id:m.rule_id,rule_version:m.rule_version,lifecycle_stage:m.stage,subject_ref:m.subject};Object.keys(want).forEach(k=>{if(JSON.stringify(t[k])!==JSON.stringify(want[k])){t[k]=want[k];ch=1}});
  if(c.ownership_mode==='CREW_ACCOUNT_IF_AVAILABLE'&&m.subject.kind==='CREW'&&!t.assignee&&!t.ownerSet){const cr=crew.find(x=>x.id===m.subject.id),acc=cr&&mg.find(x=>String(x.staffId)===String(cr.staffId));
   t.ownerSet=1;ch=1;if(acc){t.assignee=String(acc.staffId);t.notify=[...new Set([...(t.notify||[]),...oversee.filter(x=>x!==t.assignee)])];(t.hist=t.hist||[]).push({ts:new Date().toISOString(),by:'Task Brain',a:'Assigned to the crew member\'s account (ownership mode: crew account if available)'})}}});
 const engOpen=all.filter(t=>String(t.fingerprint||'').startsWith(PRE)&&!t.done&&LAST.fp.has(t.fingerprint));
 if(engOpen.length)all.filter(t=>t.source==='BRAIN'&&!t.done&&!String(t.fingerprint||'').startsWith(PRE)).forEach(t=>{const hit=engOpen.find(e=>{const m=LAST.fp.get(e.fingerprint);return m&&m.need==='ARRANGE_RENEWAL'&&m.req&&m.subject&&m.subject.kind==='CREW'&&legacyCovers([t],m.subject.id,m.req)});if(hit){t.done=true;t.doneAt=new Date().toISOString();t.status='Superseded';(t.hist=t.hist||[]).push({ts:t.doneAt,by:'system',a:'Superseded by the integrated Task Generator task '+hit.id});ch=1}});
 all.filter(t=>/^TRN::GROUP::/.test(t.fingerprint||'')&&!t.done).forEach(t=>{const g=(LAST.grp||[]).find(x=>x.rx.test(String(t.title)));if(!g)return;const want={origin:'RULES_ENGINE',rule_id:g.m.rule_id,rule_version:g.m.rule_version,lifecycle_stage:g.m.stage,engine_need:g.m.need};Object.keys(want).forEach(k=>{if(t[k]!==want[k]){t[k]=want[k];ch=1}})});
 const live=new Set(all.filter(t=>String(t.fingerprint||'').startsWith(PRE)&&!t.done).map(t=>t.rule_id+'|'+(t.subject_ref||{}).id));
 all.filter(t=>t.source==='RULES_ENGINE'&&!t.done&&!String(t.fingerprint||'').startsWith(PRE)).forEach(t=>{if(live.has(t.rule_id+'|'+(t.subject_ref||{}).id)){t.done=true;t.doneAt=new Date().toISOString();t.status='Superseded';(t.hist=t.hist||[]).push({ts:t.doneAt,by:'system',a:'Superseded by the integrated Task Generator task'});ch=1}});
 if(ch){window.__skipCloudPush=true;try{Store.mark('_persist')}catch(e){}finally{window.__skipCloudPush=false}try{YTasks.render&&YTasks.render()}catch(e){}}}catch(e){console.warn('S4 enrich',e)}}
function refresh(){const B=window.YFormsBrain9;let r=null;try{r=B?B.reconcileAll({reason:'rules',force:true,noAI:true}):null}catch(e){console.warn(e)}enrich();
 const mine=(Store.get('tasks')||[]).filter(t=>String(t.fingerprint||'').startsWith(PRE)&&!t.done);return{open:mine.length,skipped:LAST.skipped.slice(),diag:r}}
/* ---- On Hold ---- */
function hold(id,reason){const t=Store.find('tasks',id);if(!t||t.done)return{ok:false,errors:['task not open']};reason=String(reason||'').trim();if(!reason)return{ok:false,errors:['A reason is required']};
 const prev=t.status&&t.status!=='On Hold'?t.status:'Open';YTasks.setStatus(id,'On Hold',reason);Store.update('tasks',id,{holdReason:reason,holdAt:new Date().toISOString(),holdBy:YData.who().id,statusBeforeHold:prev});try{YTasks.render&&YTasks.render(true)}catch(e){}return{ok:true}}
function resume(id){const t=Store.find('tasks',id);if(!t||t.status!=='On Hold')return{ok:false,errors:['task is not on hold']};const prev=t.statusBeforeHold||'Open';YTasks.setStatus(id,prev,'resumed from hold');Store.update('tasks',id,{holdReason:'',statusBeforeHold:''});try{YTasks.render&&YTasks.render(true)}catch(e){}return{ok:true}}
function persist(){window.__skipCloudPush=false;try{Store.mark('_persist')}catch(e){}try{YTasks.render&&YTasks.render(true)}catch(e){}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-tk="hold"],[data-tk="resume"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 if(b.dataset.tk==='hold'){const r=await YDS.prompt('Reason',{title:'Put this task on hold',message:'A reason is required and is kept with the task.',required:true,confirmLabel:'Put on hold'});if(r==null)return;const x=hold(b.dataset.id,r);if(!x.ok)await YDS.alert(x.errors.join(' '))}else resume(b.dataset.id)},true);
window.YS4={VERSION:'S4.1',PRE,cfg,setCfg,build,refresh,enrich,hold,resume,legacyCovers,last:()=>LAST,decisions};
})();
