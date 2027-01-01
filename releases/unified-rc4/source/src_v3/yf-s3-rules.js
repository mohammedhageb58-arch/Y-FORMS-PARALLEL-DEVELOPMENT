/* Y-FORMS 5B-S3: Rules and Eligibility Engine (YRules).
   Deterministic, offline, no AI. Airline-wide: every parameter comes from a configured rule; nothing is hard-coded to a fleet/airline.
   The engine NEVER writes qualification status. It proposes; an authorised human approves (YRules.approve).
   Rule statuses: DRAFT, PROPOSED, UNDER_REVIEW (-> verification only), VERIFIED_YEMENIA (operational; needs recorded Yemenia evidence),
   SYNTHETIC_DEMO (operational, labelled demonstration data), REFERENCE_UNVALIDATED (never operational), RETIRED. */
(()=>{if(window.YRules)return;
const OPERATIONAL=['VERIFIED_YEMENIA','SYNTHETIC_DEMO'],VERIF_ONLY=['DRAFT','PROPOSED','UNDER_REVIEW'],NONOP=['REFERENCE_UNVALIDATED','RETIRED'];
const STATUSES=[...OPERATIONAL,...VERIF_ONLY,...NONOP],TYPES=['VALIDITY','COURSE','RECENCY'];
const UNITS=['CALENDAR_MONTHS','ROLLING_MONTHS','ROLLING_YEARS','CALENDAR_YEARS','DAYS'];
const OK_BASIS=['CONFIRMED','SYNTHETIC'];
/* ---------- dates (calendar-valid only; mirrors the F10 rule) ---------- */
const isCal=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s};
const P=s=>{const[y,m,d]=s.split('-').map(Number);return{y,m,d}};
const F=(y,m,d)=>y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
const dim=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const addMonths=(s,n)=>{const p=P(s);const t=p.m-1+n,y=p.y+Math.floor(t/12),m=((t%12)+12)%12+1;return F(y,m,Math.min(p.d,dim(y,m)))};
const eom=s=>{const p=P(s);return F(p.y,p.m,dim(p.y,p.m))};
const addDays=(s,n)=>new Date(new Date(s+'T00:00:00Z').getTime()+n*864e5).toISOString().slice(0,10);
const diffDays=(a,b)=>Math.round((new Date(a+'T00:00:00Z')-new Date(b+'T00:00:00Z'))/864e5);
const todayStr=()=>{try{return(window.YDate&&YDate.today&&YDate.today())||new Date().toISOString().slice(0,10)}catch(e){return new Date().toISOString().slice(0,10)}};
function computeExpiry(interval,completed,prevExpiry,early){
 if(!interval||!isCal(completed))return null;const n=+interval.value,u=interval.unit;let anchor=completed;
 if(prevExpiry&&isCal(prevExpiry)&&early&&early.window&&early.effect==='KEEPS_ORIGINAL_ANCHOR'&&OK_BASIS.includes(early.basis)){const st=addMonths(prevExpiry,-(+early.window));if(completed>=st&&completed<=prevExpiry)anchor=prevExpiry}
 if(u==='CALENDAR_MONTHS')return eom(addMonths(anchor,n));if(u==='ROLLING_MONTHS')return addMonths(anchor,n);if(u==='ROLLING_YEARS')return addMonths(anchor,12*n);
 if(u==='CALENDAR_YEARS')return F(P(anchor).y+n,12,31);if(u==='DAYS')return addDays(anchor,n);return null}
/* ---------- store access ---------- */
const crewList=()=>(window.Store?Store.get('crew'):[])||[];
const rulesAll=()=>YData.live('rules');
const evAll=()=>YData.live('evidence');
function ruleVersions(rid){return rulesAll().filter(r=>r.rule_id===rid).sort((a,b)=>a.version-b.version)}
/* latest version of a rule, including a retired one (needed for versioning and for retiring); operational lookups use activeRules() */
function currentRule(rid){const v=ruleVersions(rid);return v[v.length-1]||null}
/* S4-FIX DEF-006: the latest version of each rule; a retired rule is no longer evaluated or used to generate tasks */
function activeRules(){const by={};rulesAll().forEach(r=>{if(!by[r.rule_id]||r.version>by[r.rule_id].version)by[r.rule_id]=r});return Object.values(by).filter(r=>r.status!=='RETIRED')}
/* ---------- validation ---------- */
function validate(r){const e=[];if(!r||typeof r!=='object')return['Rule must be an object'];
 if(!/^[A-Za-z0-9_.-]{3,64}$/.test(r.rule_id||''))e.push('rule_id: 3-64 letters, digits, . _ -');
 if(!r.title||String(r.title).length<3)e.push('title is required');
 else{const bad=(String(r.title).match(/\b(?=[a-z0-9]{6,9}\b)(?=[a-z]*\d)(?=\d*[a-z])[a-z0-9]+\b/gi)||[]).filter(t=>!/^[ab]\d{3}/i.test(t));if(bad.length)e.push('title contains an ID-like token ('+bad[0]+'); the task generator would treat it as an internal id. Reword the title.')}
 if(!STATUSES.includes(r.status))e.push('status must be one of '+STATUSES.join(', '));
 const q=r.requirement;if(!q||!TYPES.includes(q.type))e.push('requirement.type must be one of '+TYPES.join(', '));
 else{if(!q.name)e.push('requirement.name (credential or course name) is required');
  if(q.type==='RECENCY'){const rc=q.recency;if(rc&&(!rc.required_count||!rc.window_days))e.push('recency needs required_count and window_days {value,basis}')}
  if(q.interval){if(!UNITS.includes(q.interval.unit)||!(+q.interval.value>0))e.push('interval needs a positive value and a unit ('+UNITS.join(', ')+')');if(!q.interval.basis)e.push('interval.basis is required (CONFIRMED / UNVERIFIED / SYNTHETIC)')}}
 if(r.applicability&&typeof r.applicability!=='object')e.push('applicability must be an object');
 if(r.prerequisites&&!Array.isArray(r.prerequisites))e.push('prerequisites must be a list of rule_ids');
 if(r.status==='VERIFIED_YEMENIA'){const v=r.verification||{};if(!v.evidence_ref||!v.approved_by||!isCal(v.approved_on))e.push('VERIFIED_YEMENIA requires verification.evidence_ref, approved_by and approved_on (YYYY-MM-DD): no rule is verified without actual Yemenia evidence')}
 if(r.status==='SYNTHETIC_DEMO'&&!(r.sources||[]).some(s=>s.authority==='SYNTHETIC'))e.push('SYNTHETIC_DEMO rules must carry a source with authority SYNTHETIC');
 (r.sources||[]).forEach((s,i)=>{if(!s.authority)e.push('sources['+i+'].authority is required')});
 return e}
/* ---------- rule management (administrator only, versioned, history in the append-only chain) ---------- */
function saveRule(rule,note){const e=validate(rule);if(e.length)return{ok:false,errors:e};
 const prev=currentRule(rule.rule_id);const rec=JSON.parse(JSON.stringify(rule));delete rec.id;delete rec.rev;rec.version=prev?prev.version+1:1;rec.supersedes=prev?prev.id:null;
 try{const out=YData.put('rules',rec,{note:note||(prev?'new version':'created')});if(prev&&prev.status!=='RETIRED'){YData.put('rules',{id:prev.id,superseded_by:out.id,superseded_on:new Date().toISOString()},{note:'superseded by version '+rec.version})}
  return{ok:true,id:out.id,version:rec.version}}catch(x){return{ok:false,errors:[x.code==='DENIED'?'Administrator permission required':x.message]}}}
function retireRule(rid,reason){const c=currentRule(rid);if(!c)return{ok:false,errors:['unknown rule']};try{YData.put('rules',{id:c.id,status:'RETIRED',retired_reason:reason||''},{note:'retired'});return{ok:true}}catch(x){return{ok:false,errors:[x.message]}}}
/* ---------- evidence ---------- */
/* S4-FIX DEF-018: a document reference is a short pointer, never an embedded file */
function docRefProblem(v){v=String(v==null?'':v);if(/^\s*data:/i.test(v)||/;base64,/i.test(v))return'document_ref must be a reference (number, filename or location), not embedded file data';if(v.length>256)return'document_ref is limited to 256 characters';return''}
function addEvidence(ev){const e=[];if(!ev||!ev.crew_id||!ev.rule_id)e.push('crew_id and rule_id are required');if(ev&&ev.completed_date&&!isCal(ev.completed_date))e.push('completed_date is not a valid calendar date');if(ev&&ev.expiry&&!isCal(ev.expiry))e.push('expiry is not a valid calendar date');
 if(ev&&(ev.events||[]).some(d=>!isCal(d)))e.push('events contain an invalid date');const dr=docRefProblem(ev&&ev.document_ref);if(dr)e.push(dr);if(e.length)return{ok:false,errors:e};
 const rec={subject_ref:{kind:'CREW',id:String(ev.crew_id)},rule_id:ev.rule_id,completed_date:ev.completed_date||'',expiry:ev.expiry||'',events:ev.events||[],document_ref:ev.document_ref||'',status:'RECORDED',recorded_by:YData.who().id};
 return{ok:true,record:YData.put('evidence',rec,{allow:true,note:'evidence recorded (not yet verified)'})}}
function verifyEvidence(id,verdict){if(!YData.isAdmin())return{ok:false,errors:['Administrator permission required']};const ev=YData.live('evidence').find(x=>x.id===id);if(!ev)return{ok:false,errors:['unknown evidence']};
 if(!['VERIFIED','REJECTED'].includes(verdict))return{ok:false,errors:['verdict must be VERIFIED or REJECTED']};
 YData.put('evidence',{id,status:verdict,verified_by:YData.who().id,verified_at:new Date().toISOString()},{note:'evidence '+verdict});return{ok:true}}
/* ---------- evaluation ---------- */
const R=(code,text,cls,ref)=>({code,text,fact_class:cls,ref:ref||null});
function matchApplic(rule,c){const a=rule.applicability;if(!a||typeof a!=='object'||(!a.all&&!['fleets','ranks','groups','crew_ids'].some(k=>Array.isArray(a[k])&&a[k].length)))return{state:'UNDEFINED'};
 if(a.all)return{state:'YES'};const why=[];const chk=(k,v,label)=>{if(Array.isArray(a[k])&&a[k].length&&!a[k].map(String).map(s=>s.toLowerCase()).includes(String(v||'').toLowerCase()))why.push(label+' '+(v||'(blank)')+' is not in the applicable list ('+a[k].join(', ')+')')};
 chk('fleets',c.fleet,'fleet');chk('ranks',c.rank,'rank');chk('groups',c.group,'group');if(Array.isArray(a.crew_ids)&&a.crew_ids.length&&!a.crew_ids.includes(c.id))why.push('crew member is not individually listed');
 return why.length?{state:'NO',why}:{state:'YES'}}
function evidenceFor(c,rule,asof){const mine=evAll().filter(e=>e.subject_ref&&e.subject_ref.id===String(c.id)&&e.rule_id===rule.rule_id);const rejected=mine.filter(e=>e.status==='REJECTED').length;
 const usable=mine.filter(e=>e.status!=='REJECTED');return{usable,rejected}}
function paramOK(p){return p&&OK_BASIS.includes(p.basis)}
function evalOne(c,rule,asof,ctx){const D=evalInner(c,rule,asof,ctx);if(!D.explain)D.explain=explainText(D);return D}
function evalInner(c,rule,asof,ctx){ctx=ctx||{stack:[]};const D={subject:{kind:'CREW',id:c.id,name:c.name},rule_id:rule.rule_id,rule_version:rule.version,rule_title:rule.title,rule_status:rule.status,req_name:(rule.requirement||{}).name||'',asof,state:'AWAITING_VERIFICATION',requirement_status:'UNKNOWN',expiry:'',days_to_expiry:null,reasons:[],needs:[],provisional:false};
 const add=(x)=>D.reasons.push(x),need=(n)=>D.needs.push(n);
 // 1 applicability
 const ap=matchApplic(rule,c);
 if(ap.state==='NO'){D.state='NOT_APPLICABLE';D.requirement_status='NOT_APPLICABLE';ap.why.forEach(w=>add(R('NOT_APPLICABLE',w,'CONFIRMED_BY_RULE')));return D}
 if(ap.state==='UNDEFINED'){add(R('APPLICABILITY_MISSING','The rule does not say who it applies to (no fleet, rank, group, crew list or "all"), so applicability cannot be established.','MISSING'));need({kind:'OBTAIN_INFORMATION',field:'applicability',target:'RULE'});return D}
 // 2 rule status gate
 if(NONOP.includes(rule.status)){D.state=rule.status==='RETIRED'?'NOT_APPLICABLE':'REFERENCE_ONLY';D.requirement_status='NOT_OPERATIONAL';add(R(rule.status,rule.status==='RETIRED'?'The rule is retired.':'Comparative reference only: not a Yemenia requirement, so it is explained but never generates operational work.','REFERENCE'));return D}
 if(VERIF_ONLY.includes(rule.status)){add(R('RULE_NOT_VERIFIED','The rule is '+rule.status+'. It has not been confirmed with Yemenia evidence, so the requirement is unverified.','UNVERIFIED'));need({kind:'VERIFY_RULE',target:'RULE'});D.provisional=true}
 if((rule.conflicts||[]).some(x=>x.open!==false)){add(R('RULE_CONFLICT_OPEN','The sources for this rule conflict and the conflict is not resolved. The engine does not choose a value.','CONFLICT'));need({kind:'RESOLVE_CONFLICT',target:'RULE'});return D}
 // 3 prerequisites (cycle-safe)
 const pre=[];for(const pid of (rule.prerequisites||[])){if(ctx.stack.includes(pid)){add(R('PREREQUISITE_CYCLE','Prerequisite cycle through '+pid+'; configuration must be corrected.','CONFLICT'));need({kind:'OBTAIN_INFORMATION',field:'prerequisites (cycle)',target:'RULE'});continue}
  const pr=currentRule(pid);if(!pr){add(R('PREREQUISITE_UNKNOWN','Prerequisite "'+pid+'" is not defined as a rule.','MISSING'));need({kind:'OBTAIN_INFORMATION',field:'prerequisite '+pid,target:'RULE'});pre.push({id:pid,state:'UNKNOWN'});continue}
  const pd=evalOne(c,pr,asof,{stack:ctx.stack.concat(rule.rule_id)});pre.push({id:pid,title:pr.title,state:pd.state});if(pd.reasons.some(r=>r.code==='PREREQUISITE_CYCLE')&&!D.reasons.some(r=>r.code==='PREREQUISITE_CYCLE')){add(R('PREREQUISITE_CYCLE','The prerequisite chain loops back on itself; the configuration must be corrected.','CONFLICT'));need({kind:'OBTAIN_INFORMATION',field:'prerequisites (loop)',target:'RULE'})}
  if(pd.state==='ELIGIBLE')add(R('PREREQUISITE_MET','Prerequisite "'+pr.title+'" is met.','CONFIRMED',pid));
  else if(pd.state==='NOT_APPLICABLE'){add(R('PREREQUISITE_NOT_APPLICABLE','Prerequisite "'+pr.title+'" does not apply to this person.','CONFIRMED',pid))}
  else if(pd.state==='INELIGIBLE'){D.blockedBy=(D.blockedBy||[]).concat(pid);add(R('PREREQUISITE_NOT_MET','Prerequisite "'+pr.title+'" is not met ('+(pd.reasons[0]?pd.reasons[0].text:pd.state)+').','CONFIRMED',pid))}
  else{D.waitingOn=(D.waitingOn||[]).concat(pid);add(R('PREREQUISITE_UNVERIFIED','Prerequisite "'+pr.title+'" cannot be established yet.','UNVERIFIED',pid))}}
 D.prerequisites=pre;
 // 4 requirement
 const q=rule.requirement||{};const{usable,rejected}=evidenceFor(c,rule,asof);if(rejected)add(R('EVIDENCE_REJECTED',rejected+' evidence record(s) were rejected and are ignored.','CONFIRMED'));
 const needEv=!!(rule.evidence&&rule.evidence.required);const latest=usable.slice().sort((a,b)=>String(b.completed_date||b.createdAt).localeCompare(String(a.completed_date||a.createdAt)))[0];
 const legacy=(window.YCrew&&YCrew.bestRecord&&YCrew.bestRecord(c,q.name))||(c.creds||[]).find(x=>String(x.name||'').toLowerCase()===String(q.name||'').toLowerCase());
 let expiry='',src='',supported=false,completed='';
 if(q.type==='RECENCY'){const rc=q.recency||{};if(!paramOK(rc.required_count)||!paramOK(rc.window_days)){add(R('PARAM_UNVERIFIED','Recency count/window are not confirmed values.','UNVERIFIED'));need({kind:'OBTAIN_INFORMATION',field:'recency count and window',target:'RULE'});D.requirement_status='UNKNOWN';return finalize(D,rule)}
  const lo=addDays(asof,-rc.window_days.value);const ev=[].concat(...usable.filter(e=>e.status==='VERIFIED'||!needEv).map(e=>e.events||[])).filter(d=>isCal(d)&&d>=lo&&d<=asof);const n=new Set(ev).size;
  if(n>=rc.required_count.value){D.requirement_status='CURRENT';add(R('RECENCY_MET',n+' qualifying event(s) in the last '+rc.window_days.value+' days (needs '+rc.required_count.value+').','CONFIRMED'))}else{D.requirement_status='NOT_MET';add(R('RECENCY_NOT_MET',n+' qualifying event(s) in the last '+rc.window_days.value+' days; '+rc.required_count.value+' required.','CONFIRMED'))}
  return finalize(D,rule)}
 if(latest){completed=latest.completed_date||'';if(latest.expiry){expiry=latest.expiry;src='evidence expiry'}else if(q.interval&&completed){
   if(!paramOK(q.interval)){add(R('PARAM_UNVERIFIED','The validity period is an unverified value ('+q.interval.basis+'), so the expiry shown is provisional.','UNVERIFIED'));need({kind:'OBTAIN_INFORMATION',field:'validity period',target:'RULE'});D.provisional=true}
   const prev=usable.filter(e=>e!==latest&&e.expiry).sort((a,b)=>b.expiry.localeCompare(a.expiry))[0];expiry=computeExpiry(q.interval,completed,prev&&prev.expiry,q.early_window);src='computed from completion date and the configured interval'}
  supported=latest.status==='VERIFIED'}
 else if(legacy&&legacy.expiry&&isCal(legacy.expiry)){expiry=legacy.expiry;src='existing crew record (no evidence document linked)';supported=false}
 // 5 outcome
 if(!latest&&!(legacy&&legacy.expiry)){D.requirement_status='MISSING_EVIDENCE';add(R('EVIDENCE_MISSING','No completion or expiry is recorded for "'+q.name+'". The requirement cannot be established.','MISSING'));need({kind:'OBTAIN_EVIDENCE',target:'CREW'});return finalize(D,rule)}
 if(!expiry){if(q.type==='COURSE'&&latest&&completed&&!q.interval){D.requirement_status=supported||!needEv?'CURRENT':'UNSUPPORTED_EVIDENCE';add(R('ONE_TIME_COMPLETED','Completed '+completed+'; the rule sets no validity period.','CONFIRMED'));if(needEv&&!supported){add(R('EVIDENCE_UNSUPPORTED','The record is not yet verified by an authorised person.','UNVERIFIED'));need({kind:'VERIFY_EVIDENCE',target:'CREW'})}return finalize(D,rule)}
  D.requirement_status='UNKNOWN';add(R('EXPIRY_UNKNOWN','A completion is recorded but neither an expiry nor a confirmed validity period is available.','MISSING'));need({kind:'OBTAIN_INFORMATION',field:'validity period',target:'RULE'});return finalize(D,rule)}
 D.expiry=expiry;D.days_to_expiry=diffDays(expiry,asof);D.expiry_source=src;
 if(D.days_to_expiry<0){D.requirement_status='EXPIRED';add(R('EXPIRED','Expired on '+expiry+' ('+(-D.days_to_expiry)+' day(s) ago); source: '+src+'.','CONFIRMED'));need({kind:'ARRANGE_RENEWAL',target:'CREW'})}
 else{D.requirement_status='CURRENT';const w=rule.warning_days;if(paramOK(w)&&D.days_to_expiry<=w.value){D.requirement_status='EXPIRING';add(R('EXPIRING','Valid until '+expiry+' ('+D.days_to_expiry+' day(s) left, within the '+w.value+'-day warning period).','CONFIRMED'));need({kind:'ARRANGE_RENEWAL',target:'CREW'})}else add(R('CURRENT','Valid until '+expiry+' ('+D.days_to_expiry+' day(s) left); source: '+src+'.','CONFIRMED'))}
 if(needEv&&!supported){D.requirement_status=D.requirement_status==='EXPIRED'?'EXPIRED':'UNSUPPORTED_EVIDENCE';add(R('EVIDENCE_UNSUPPORTED','The rule requires verified evidence; the available record is '+(latest?'recorded but not verified':'an existing crew record with no evidence linked')+'.','UNVERIFIED'));need({kind:'VERIFY_EVIDENCE',target:'CREW'})}
 return finalize(D,rule)}
function finalize(D,rule){
 const unverified=D.reasons.some(r=>['RULE_NOT_VERIFIED','PARAM_UNVERIFIED','EVIDENCE_UNSUPPORTED','PREREQUISITE_UNVERIFIED','EVIDENCE_MISSING','EXPIRY_UNKNOWN','APPLICABILITY_MISSING','PREREQUISITE_UNKNOWN','PREREQUISITE_CYCLE'].includes(r.code))||D.requirement_status==='MISSING_EVIDENCE'||D.requirement_status==='UNKNOWN';
 const failed=D.requirement_status==='EXPIRED'&&!D.reasons.some(r=>r.code==='RULE_NOT_VERIFIED'||r.code==='PARAM_UNVERIFIED')||D.requirement_status==='NOT_MET'&&!unverified||(D.blockedBy||[]).length>0&&!D.reasons.some(r=>r.code==='RULE_NOT_VERIFIED');
 if(failed&&D.requirement_status!=='UNSUPPORTED_EVIDENCE')D.state='INELIGIBLE';else if(unverified)D.state='AWAITING_VERIFICATION';else D.state='ELIGIBLE';
 if(D.requirement_status==='EXPIRED'&&unverified&&D.reasons.some(r=>r.code==='EVIDENCE_UNSUPPORTED')&&!D.reasons.some(r=>r.code==='RULE_NOT_VERIFIED'||r.code==='PARAM_UNVERIFIED'))D.state='INELIGIBLE';
 D.explain=explainText(D);return D}
function explainText(D){const head={ELIGIBLE:'Eligible',INELIGIBLE:'Not eligible',AWAITING_VERIFICATION:'Awaiting verification (cannot be established yet)',NOT_APPLICABLE:'Not applicable',REFERENCE_ONLY:'Reference only'}[D.state]||D.state;return head+' - '+D.rule_title+(D.provisional?' [provisional: rule or parameters unverified]':'')+'. '+D.reasons.map(r=>r.text).join(' ')}
function evaluate(crewId,opt){opt=opt||{};const asof=opt.asof||todayStr();if(!isCal(asof))throw new Error('asof is not a valid calendar date');const c=crewList().find(x=>x.id===crewId);if(!c)return[];
 return activeRules().filter(r=>!r.superseded_by).map(r=>evalOne(c,r,asof,{stack:[]}))}
function evaluateAll(opt){opt=opt||{};const out=[];crewList().filter(c=>opt.includeInactive||!c.status||c.status==='Active').forEach(c=>evaluate(c.id,opt).forEach(d=>out.push(d)));return out}
/* ---------- tasks (titles only from formatTaskTitle; no AI; no vague verbs; no ids/codes) ---------- */
const TITLES={OBTAIN_EVIDENCE:(d)=>'Obtain proof of '+d.rule_title+' for '+d.subject.name,
 VERIFY_EVIDENCE:(d)=>'Obtain authorised sign-off of the '+d.rule_title+' record for '+d.subject.name,
 ARRANGE_RENEWAL:(d)=>'Arrange renewal of '+d.rule_title+' for '+d.subject.name,
 VERIFY_RULE:(d)=>'Obtain Yemenia confirmation of the requirement: '+d.rule_title,
 OBTAIN_INFORMATION:(d,n)=>'Obtain missing information ('+(n.field||'details')+') for the requirement: '+d.rule_title,
 RESOLVE_CONFLICT:(d)=>'Resolve conflicting sources for the requirement: '+d.rule_title};
const STAGE={OBTAIN_EVIDENCE:'Evidence',VERIFY_EVIDENCE:'Evidence',ARRANGE_RENEWAL:'Planning',VERIFY_RULE:'Verification',OBTAIN_INFORMATION:'Verification',RESOLVE_CONFLICT:'Verification'};
const clean=x=>String(x==null?'':x).replace(/\s+/g,' ').trim();
function formatTaskTitle(task){const f=task&&TITLES[task.kind];const d=task&&task.decision;
 if(!f||!d||!clean(d.rule_title)||(!/^(VERIFY_RULE|OBTAIN_INFORMATION|RESOLVE_CONFLICT)$/.test(task.kind)&&!clean(d.subject&&d.subject.name)))throw Object.assign(new Error('formatTaskTitle: a required component is missing'),{code:'TITLE_INPUT'});
 const dd=Object.assign({},d,{rule_title:clean(d.rule_title),subject:Object.assign({},d.subject,{name:clean(d.subject&&d.subject.name)})});const t=clean(f(dd,task.need||{}));if(/\b(undefined|null|NaN)\b/.test(t))throw Object.assign(new Error('formatTaskTitle: invalid component'),{code:'TITLE_INPUT'});return t}
function fp(d,n){return YData.sha([n.kind,d.rule_id,n.target==='RULE'?'RULE':d.subject.id,n.field||''].join('|')).slice(0,16)}
function plan(decisions){const seen=new Map();decisions.forEach(d=>{if(['NOT_APPLICABLE','REFERENCE_ONLY'].includes(d.state))return;d.needs.forEach(n=>{
  if(VERIF_ONLY.includes(d.rule_status)&&!['VERIFY_RULE','OBTAIN_INFORMATION','RESOLVE_CONFLICT'].includes(n.kind))return; // unverified rules generate verification work only
  const key=fp(d,n);const subj=n.target==='RULE'?{kind:'DEPARTMENT',id:'TRAINING'}:{kind:'CREW',id:d.subject.id};
  const t=seen.get(key)||{fingerprint:key,kind:n.kind,lifecycle_stage:STAGE[n.kind],subject_ref:subj,rule_id:d.rule_id,rule_version:d.rule_version,decision:d,need:n,affected:[]};t.affected.push(d.subject.id);seen.set(key,t)})});
 plan.skipped=[];return[...seen.values()].map(t=>{try{return Object.assign(t,{title:formatTaskTitle(t)})}catch(e){plan.skipped.push({fingerprint:t.fingerprint,kind:t.kind,reason:e.code||e.message});return null}}).filter(Boolean)}
function deptName(){const d=(YData.live('departments')||[]).find(x=>/train/i.test(x.name||''));return d?d.name:''}
function applyTasks(descs,opt){opt=opt||{};const tasks=Store.get('tasks')||[];const open=new Set(tasks.filter(t=>!t.done&&t.refKey).map(t=>t.refKey));const made=[],skipped=[];
 descs.forEach(t=>{const rk='rule:'+t.fingerprint;if(open.has(rk)){skipped.push(t.fingerprint);return}if(opt.dry){made.push({title:t.title,dry:true});return}
  const rec=YTasks.mk({kind:'plan',title:t.title,detail:t.decision.explain.slice(0,600),refKey:rk,source:'RULES_ENGINE',lifecycle_stage:t.lifecycle_stage,subject_ref:t.subject_ref,rule_id:t.rule_id,rule_version:t.rule_version,department:t.subject_ref.kind==='DEPARTMENT'?deptName():'',due:'',pri:t.kind==='ARRANGE_RENEWAL'?'high':'normal',disclaimer:'Created by the rules engine from configured rules. Planned is not booked, delivered, assessed or approved.'});made.push(rec);open.add(rk)});
 if(!opt.dry&&made.length){try{Store.mark&&Store.mark()}catch(e){}try{Store._persist&&Store._persist()}catch(e){}}
 return{created:made.length,skipped:skipped.length,made}}
/* ---------- human approval of qualification / status change (engine only proposes) ---------- */
function propose(crewId,ruleId,proposed,basis){const d=evaluate(crewId).find(x=>x.rule_id===ruleId);if(!d)return{ok:false,errors:['no applicable evaluation']};
 const rec={subject_ref:{kind:'CREW',id:crewId},rule_id:ruleId,rule_version:d.rule_version,proposed_status:proposed,basis:basis||d.explain,decision_state:d.state,approval:{state:'PROPOSED'},proposed_by:YData.who().id};
 /* S4-FIX DEF-017: one open proposal per (crew, rule); a different new proposal supersedes the old one explicitly */
 const open=YData.live('qualStates').filter(x=>x.subject_ref&&String(x.subject_ref.id)===String(crewId)&&x.rule_id===ruleId&&(x.approval||{}).state==='PROPOSED');
 const same=open.find(x=>x.proposed_status===proposed);if(same)return{ok:true,duplicate:true,record:same};
 open.forEach(x=>YData.put('qualStates',{id:x.id,approval:Object.assign({},x.approval,{state:'SUPERSEDED'})},{allow:true,note:'proposal superseded by a newer proposal'}));
 return{ok:true,record:YData.put('qualStates',rec,{allow:true,note:'status change PROPOSED (not applied)'})}}
const APID='S3_APPROVERS';
function approverCfg(){const r=YData.live('orgConfig').find(x=>x.id===APID)||{};return{roles:Array.isArray(r.roles)&&r.roles.length?r.roles:['Admin'],require_rationale:r.require_rationale!==false,separate_proposer:r.separate_proposer!==false}}
function setApprovers(o){if(!YData.isAdmin())return{ok:false,errors:['Administrator permission required']};const known=['Admin','Manager','Staff','Pilot','Instructor','Examiner','CAMA','Read-Only'];const roles=(o.roles||[]).filter(r=>known.includes(r));if(!roles.length)return{ok:false,errors:['Select at least one role']};
 if(roles.includes('Read-Only'))return{ok:false,errors:['A Read-Only role cannot be an approver']};
 YData.put('orgConfig',{id:APID,roles,require_rationale:o.require_rationale!==false,separate_proposer:!!o.separate_proposer},{note:'approver roles changed'});return{ok:true}}
function canApprove(){const w=YData.who();if(YData.isAdmin())return true;const rk=r=>{try{return YAccess.roleKey(r)}catch(e){return String(r).toLowerCase()}};return approverCfg().roles.some(r=>rk(r)===rk(w.role))}
function approve(id,verdict,note){const cfg=approverCfg();const q=YData.live('qualStates').find(x=>x.id===id);
 const deny=(why)=>{try{YData.history.append('APPROVAL_DENIED',{ref:id,why})}catch(e){}return{ok:false,errors:[why]}};
 if(!canApprove())return deny('Your role is not configured as an approver (application-level control only)');
 if(!q)return{ok:false,errors:['unknown proposal']};if(q.approval.state!=='PROPOSED')return{ok:false,errors:['already decided']};
 if(!['APPROVED','REJECTED'].includes(verdict))return{ok:false,errors:['verdict must be APPROVED or REJECTED']};
 if(cfg.require_rationale&&!String(note||'').trim())return{ok:false,errors:['A rationale is required']};
 if(cfg.separate_proposer&&q.proposed_by===YData.who().id)return deny('The proposer may not decide their own proposal (configured)');
 YData.put('qualStates',{id,approval:{state:verdict,by:YData.who().id,role:YData.who().role,at:new Date().toISOString(),note:note||''},qualification_status:verdict==='APPROVED'?q.proposed_status:q.qualification_status},{allow:true,note:'status change '+verdict});return{ok:true}}
/* ---------- run & store snapshot (rule version recorded so later rule edits never rewrite past results) ---------- */
function run(opt){if(opt&&opt.store&&!YData.isAdmin())throw Object.assign(new Error('Administrator permission required'),{code:'DENIED'});const ds=evaluateAll(opt);const p=plan(ds);const res={asof:(opt&&opt.asof)||todayStr(),decisions:ds,plan:p,counts:ds.reduce((a,d)=>(a[d.state]=(a[d.state]||0)+1,a),{})};
 if(opt&&opt.store){/* idempotent: an identical record (same crew, rule, rule version, state, as-of date) is never stored twice */
  const key=(c,r,v,s,a)=>[c,r,v,s,a].join('|');const have=new Set(YData.live('reqInstances').map(x=>key(x.subject_ref&&x.subject_ref.id,x.rule_id,x.rule_version,x.state,x.asof)));let stored=0,skipped=0;
  YData.batch(()=>ds.forEach(d=>{const k=key(d.subject.id,d.rule_id,d.rule_version,d.state,d.asof);if(have.has(k)){skipped++;return}have.add(k);YData.put('reqInstances',{subject_ref:{kind:'CREW',id:d.subject.id},rule_id:d.rule_id,rule_version:d.rule_version,state:d.state,requirement_status:d.requirement_status,expiry:d.expiry,asof:d.asof,explain:d.explain,generated_by:'engine'},{allow:true,note:'evaluation snapshot'});stored++}));res.stored=stored;res.skipped=skipped}
 return res}
/* ---------- synthetic demonstration rules (admin action; clearly labelled; NOT Yemenia rules) ---------- */
function demoRules(){const S=[{authority:'SYNTHETIC',note:'Fictional demonstration value. Not a Yemenia, regulatory or manual requirement.'}];const syn=v=>({value:v,basis:'SYNTHETIC'});
 return[{rule_id:'DEMO.MEDICAL',title:'Demo: medical certificate validity',status:'SYNTHETIC_DEMO',applicability:{all:true},requirement:{type:'VALIDITY',name:'Class 1 Medical'},warning_days:syn(60),evidence:{required:false},sources:S},
  {rule_id:'DEMO.LICENCE',title:'Demo: licence validity',status:'SYNTHETIC_DEMO',applicability:{all:true},requirement:{type:'VALIDITY',name:'Licence Validity'},warning_days:syn(60),evidence:{required:false},sources:S},
  {rule_id:'DEMO.RECURRENT',title:'Demo: recurrent ground course',status:'SYNTHETIC_DEMO',applicability:{all:true},requirement:{type:'COURSE',name:'A320 Recurrent Ground',interval:{value:12,unit:'CALENDAR_MONTHS',basis:'SYNTHETIC'}},prerequisites:['DEMO.MEDICAL'],warning_days:syn(45),evidence:{required:true},sources:S}]}
function loadDemo(){const out=[];demoRules().forEach(r=>out.push(saveRule(r,'synthetic demonstration rule loaded')));return out}
window.YRules={docRefProblem,VERSION:'S3.1',STATUSES,TYPES,UNITS,isCal,addMonths,computeExpiry,validate,saveRule,retireRule,ruleVersions,activeRules,currentRule,addEvidence,verifyEvidence,evaluate,evaluateAll,plan,applyTasks,formatTaskTitle,propose,approve,approverCfg,setApprovers,canApprove,run,demoRules,loadDemo};
})();
