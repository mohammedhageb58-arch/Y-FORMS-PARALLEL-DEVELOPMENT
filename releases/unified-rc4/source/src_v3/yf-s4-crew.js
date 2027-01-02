/* Y-FORMS S4 Crew & Training Records foundation (YCrew). Additive layer over the EXISTING crew collection (Store 'crew' stays the only identity source).
   New YData collections: assignments (effective-dated rank/fleet/aircraft-type/base), trainingRecords (structured, evidence-linked), aircraftTypes (configurable, empty by default).
   MIG-0002 derives records from legacy crew fields without changing them (snapshot, verify, ledger, reversible). No credentials, no airline rules, no automatic qualification changes. */
(()=>{'use strict';
if(!window.YData||!window.Store)return;
const COLS=['assignments','trainingRecords','aircraftTypes'];
COLS.forEach(c=>{if(!YData.NEW.includes(c))YData.NEW.push(c)});
const KINDS=['RANK','FLEET','AIRCRAFT_TYPE','BASE'],SRC=['LEGACY_CREW','LEGACY_CREDS','LEGACY_COURSEREC','MANUAL','SYNTHETIC','SESSION'];
const NOW=()=>new Date().toISOString(),S=()=>window.Store,db=()=>S()._db(),LS=window.localStorage;
const isCal=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(Date.parse(s+'T12:00:00'))&&new Date(s+'T12:00:00').toISOString().slice(0,10)===s;
const slug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const today=()=>(window.YDate&&YDate.today?YDate.today():new Date().toISOString().slice(0,10));
function canWrite(){try{if(YData.isAdmin())return true;return !!(window.YAccess&&YAccess.can&&YAccess.can('crew'))}catch(e){return false}}
const deny=()=>({ok:false,errors:['Permission required: edit crew records (application-level control only)']});
const ens=()=>{const d=db();COLS.forEach(c=>{if(!Array.isArray(d[c]))d[c]=[]});return d};
/* S4-FIX DEF-015: superseded versions stay stored (immutable history) but are not current */
const live=c=>(ens()[c]||[]).filter(x=>!x.deletedAt&&!((c==='assignments'||c==='trainingRecords')&&x.superseded_by));
const rawAll=c=>(ens()[c]||[]).filter(x=>!x.deletedAt);
const crewList=()=>S().get('crew')||[];
const crewById=id=>crewList().find(c=>String(c.id)===String(id));
/* S4-FIX DEF-004: the admin bypass is limited to creating UNVERIFIED evidence; a non-admin can never change or create evidence in any other state. Verification stays with YRules.verifyEvidence (administrator). */
function put(col,rec,note){if(col==='evidence'&&!YData.isAdmin()&&(rec.id||rec.status!=='RECORDED'))throw Object.assign(new Error('Administrator permission required to change or verify evidence'),{code:'DENIED'});const r=YData.put(col,rec,{allow:col==='evidence',note});try{YData.history.append(rec.id&&live(col).some(x=>x.id===rec.id&&x.rev>1)?'UPDATE':'CREATE',{collection:col,recordId:r.id,note:note||''})}catch(e){}return r}
function crewHash(){return YData.sha(YData.stable(crewList()))}

/* ---------- configuration ---------- */
const POLICIES=['shared_type_credit','differences_required','separate_type_rating'];
const splitList=v=>Array.isArray(v)?v.map(x=>String(x&&x.code?x.code:x||'').trim()).filter(Boolean):String(v==null?'':v).split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
function addAircraftType(o){if(!canWrite())return deny();const code=String(o.code||'').trim().toUpperCase(),fleet=String(o.fleet_code||'').trim().toUpperCase();
 const e=[];if(!/^[A-Z0-9\/-]{2,12}$/.test(code))e.push('Aircraft type code must be 2-12 letters/digits');if(fleet&&!(S().get('fleets')||[]).some(f=>f.code===fleet))e.push('Fleet '+fleet+' is not in the fleet registry');
 const rawV=splitList(o.variants).map(x=>x.toUpperCase()),rawA=splitList(o.aliases).map(x=>x.toUpperCase());
 const variants=[...new Set(rawV)].filter(x=>/^[A-Z0-9\/-]{2,20}$/.test(x)&&x!==code);const aliases=[...new Set(rawA)].filter(x=>/^[A-Z0-9\/ -]{2,24}$/.test(x)&&x!==code&&!variants.includes(x));
 if(rawV.some(x=>!/^[A-Z0-9\/-]{2,20}$/.test(x)))e.push('Variant codes must be 2-20 letters or digits');
 if(rawA.some(x=>!/^[A-Z0-9\/ -]{2,24}$/.test(x)))e.push('Aliases must be 2-24 letters, digits, spaces or hyphens');
 if(o.differences_policy&&!POLICIES.includes(o.differences_policy))e.push('Unknown variant differences policy');
 const policy=POLICIES.includes(o.differences_policy)?o.differences_policy:'shared_type_credit';
 const others=live('aircraftTypes').filter(x=>x.id!==o.id);
 if(others.some(x=>x.code===code))e.push('Aircraft type already exists');
 if(others.some(x=>(x.variants||[]).includes(code)||(x.aliases||[]).includes(code)))e.push('Code is already a variant or alias of another aircraft type');
 variants.forEach(v=>{if(others.some(x=>x.code===v||(x.variants||[]).includes(v)||(x.aliases||[]).includes(v)))e.push('Variant '+v+' is already used by another aircraft type')});
 aliases.forEach(a=>{if(others.some(x=>x.code===a||(x.variants||[]).includes(a)||(x.aliases||[]).includes(a)))e.push('Alias '+a+' is already used by another aircraft type')});
 if(e.length)return{ok:false,errors:[...new Set(e)]};
 return{ok:true,record:put('aircraftTypes',Object.assign(o.id?{id:o.id}:{},{code,name:String(o.name||'').trim(),fleet_code:fleet,variants,aliases,differences_policy:policy,active:o.active!==false}),'aircraft type configured')}}
function resolveAircraftType(v){const q=String(v||'').trim().toUpperCase();if(!q)return null;const L=live('aircraftTypes');
 for(const t of L){if(t.code===q)return{code:t.code,variant:'',matchedBy:'type',policy:t.differences_policy||'shared_type_credit'}}
 for(const t of L){if((t.variants||[]).includes(q))return{code:t.code,variant:q,matchedBy:'variant',policy:t.differences_policy||'shared_type_credit'}}
 for(const t of L){if((t.aliases||[]).includes(q))return{code:t.code,variant:'',matchedBy:'alias',policy:t.differences_policy||'shared_type_credit'}}
 return null}

/* ---------- assignments (effective-dated; never deleted, only ended) ---------- */
function openOf(crewId,kind){return live('assignments').filter(a=>a.crew_id===String(crewId)&&a.kind===kind&&!a.to)}
function assign(o){if(!canWrite())return deny();const e=[];const c=crewById(o.crew_id);if(!c)e.push('Unknown crew member');if(!KINDS.includes(o.kind))e.push('Unknown assignment kind');
 let v=String(o.value||'').trim(),variant='';if(!v)e.push('Value required');const from=o.from||today();if(!isCal(from))e.push('Invalid start date');
 if(o.kind==='FLEET'&&v&&!(S().get('fleets')||[]).some(f=>f.code===v))e.push('Fleet '+v+' is not in the fleet registry');
 if(o.kind==='AIRCRAFT_TYPE'&&v){const r=resolveAircraftType(v);if(!r)e.push('Aircraft type '+v+' is not configured');else{v=r.code;variant=r.variant}}
 if(o.kind==='RANK'&&v&&window.YRank&&!YRank.ROLES.includes(v))e.push('Rank '+v+' is not a known rank');
 if(e.length)return{ok:false,errors:e};
 const open=openOf(c.id,o.kind);const dup=open.find(a=>a.value===v&&(a.variant||'')===variant);if(dup)return{ok:true,duplicate:true,record:dup};
 const conc=o.concurrent===true&&(o.kind==='BASE'||o.kind==='FLEET');
 if(!conc&&(o.kind==='RANK'||o.kind==='FLEET'||o.kind==='BASE')){const early=open.filter(a=>a.from&&from<a.from);if(early.length)return{ok:false,errors:early.map(a=>'Start date is before the current open '+o.kind+' assignment ('+a.from+')')};open.forEach(a=>put('assignments',{id:a.id,to:from,ended_by_assignment:true},'assignment ended by new '+o.kind+' assignment'))}
 const rec={crew_id:String(c.id),kind:o.kind,value:v,from,to:'',source:o.source&&SRC.includes(o.source)?o.source:'MANUAL',note:String(o.note||'')};if(variant)rec.variant=variant;if(conc)rec.concurrent=true;
 return{ok:true,record:put('assignments',rec,'assignment recorded')}}
/* S4-FIX DEF-016: a rank/fleet/base change on the crew form also records an assignment (history), so the record and its assignments cannot drift apart */
function syncScalars(old,patch){const out={recorded:[],failed:[]};if(!old||!patch)return out;if(((db().migrations||[]).find(m=>m.id==='MIG-0002')||{}).status!=='APPLIED')return out;
 [['RANK','rank'],['FLEET','fleet'],['BASE','base']].forEach(([k,f])=>{const nv=patch[f];if(nv===undefined||nv===null||String(nv).trim()===''||String(nv)===String(old[f]||''))return;
  const r=assign({crew_id:old.id,kind:k,value:String(nv).trim(),source:'MANUAL',note:'changed on the crew form'});if(r.ok)out.recorded.push(k);else out.failed.push(k+': '+(r.errors||[]).join(' '))});return out}
function endAssignment(id,date){if(!canWrite())return deny();const a=live('assignments').find(x=>x.id===id);if(!a)return{ok:false,errors:['Unknown assignment']};const to=date||today();if(!isCal(to)||to<a.from)return{ok:false,errors:['End date invalid']};return{ok:true,record:put('assignments',{id,to},'assignment ended')}}
const assignmentsOf=(crewId,asof)=>live('assignments').filter(a=>a.crew_id===String(crewId)&&(!asof||(a.from<=asof&&(!a.to||a.to>asof))));

/* ---------- training records ---------- */
function recordTraining(o){if(!canWrite())return deny();const e=[];const c=crewById(o.crew_id);if(!c)e.push('Unknown crew member');const name=String(o.name||'').trim();if(!name)e.push('Requirement name required');
 if(o.completed&&!isCal(o.completed))e.push('Invalid completion date');if(o.expiry&&!isCal(o.expiry))e.push('Invalid expiry date');
 /* configurable expiry calculation: only when no expiry is supplied and a validity interval or course validity is configured */
 let expiry=o.expiry||'',calc=null;const completed=o.completed||'';
 if(!expiry&&completed&&isCal(completed)&&window.YRules&&YRules.computeExpiry){let iv=null,srcLabel='';if(o.interval&&o.interval.value&&o.interval.unit){iv={value:+o.interval.value,unit:o.interval.unit,basis:o.interval.basis||'CONFIRMED'};srcLabel='configured interval'}else if(o.course_id&&o.auto_expiry!==false){const co=(S().get('courses')||[]).find(x=>x.id===o.course_id||x.code===o.course_id);const m=co?parseFloat(co.validity):NaN;if(m>0){iv={value:m,unit:'CALENDAR_MONTHS',basis:'CONFIRMED'};srcLabel='course validity'}}
  if(iv){const d=YRules.computeExpiry(iv,completed,o.prev_expiry||'',o.early_window);if(d){expiry=d;calc={mode:iv.unit,value:iv.value,unit:iv.unit,basis:iv.basis,anchor:completed,source:srcLabel}}}}
 if(completed&&expiry&&expiry<completed)e.push('Expiry is before completion');
 if(e.length)return{ok:false,errors:e};
 const key=o.key||('t:m:'+c.id+':'+slug(name)+':'+(completed||expiry||''));const ex=live('trainingRecords').find(x=>x.key===key);if(ex)return{ok:true,duplicate:true,record:ex};
 const rec={key,crew_id:String(c.id),name,kind:o.kind||'OTHER',completed,expiry,number:o.number||'',provider:o.provider||'',course_id:o.course_id||'',evidence_ids:[],status:'RECORDED',source:o.source&&SRC.includes(o.source)?o.source:'MANUAL',legacy_ref:o.legacy_ref||null,note:String(o.note||'')};
 if(calc)rec.expiry_calc=calc;if(o.session_id)rec.session_id=String(o.session_id);
 return{ok:true,record:put('trainingRecords',rec,'training record created (unverified)')}}
function linkEvidence(trainingId,evidenceId){if(!canWrite())return deny();const t=live('trainingRecords').find(x=>x.id===trainingId),ev=YData.live('evidence').find(x=>x.id===evidenceId);if(!t||!ev)return{ok:false,errors:['Unknown training record or evidence']};
 if(String((ev.subject_ref||{}).id)!==t.crew_id)return{ok:false,errors:['Evidence belongs to a different crew member']};if((t.evidence_ids||[]).includes(evidenceId))return{ok:true,duplicate:true,record:t};
 return{ok:true,record:put('trainingRecords',{id:t.id,evidence_ids:(t.evidence_ids||[]).concat(evidenceId)},'evidence linked')}}
/* verification status is DERIVED from linked evidence; it is never set here (human verification stays in YRules.verifyEvidence) */
function statusOf(t){const ev=(t.evidence_ids||[]).map(i=>YData.live('evidence').find(x=>x.id===i)).filter(Boolean);if(!ev.length)return'RECORDED';if(ev.some(e=>e.status==='VERIFIED'))return'VERIFIED';if(ev.every(e=>e.status==='REJECTED'))return'REJECTED';return'EVIDENCE_PENDING'}
function bestRecord(c,name){const n=String(name||'').toLowerCase();const out=[];const lg=(c.creds||[]).find(x=>String(x.name||'').toLowerCase()===n);if(lg&&lg.expiry)out.push({expiry:lg.expiry,name:lg.name});
 live('trainingRecords').filter(t=>t.crew_id===String(c.id)&&String(t.name).toLowerCase()===n&&t.expiry).forEach(t=>out.push({expiry:t.expiry,name:t.name}));
 return out.sort((a,b)=>b.expiry.localeCompare(a.expiry))[0]||null}

/* ---------- unified read model ---------- */
function profile(crewId){const c=crewById(crewId);if(!c)return null;const asof=today();
 return{identity:{id:c.id,staffId:c.staffId,name:c.name,rank:c.rank,group:c.group,fleet:c.fleet,base:c.base||'',status:c.status},assignments:{current:assignmentsOf(c.id,asof),history:live('assignments').filter(a=>a.crew_id===String(c.id))},
  training:live('trainingRecords').filter(t=>t.crew_id===String(c.id)).map(t=>Object.assign({},t,{verification:statusOf(t)})),
  evidence:YData.live('evidence').filter(e=>e.subject_ref&&String(e.subject_ref.id)===String(c.id)),proposals:YData.live('qualStates').filter(q=>q.subject_ref&&String(q.subject_ref.id)===String(c.id))}}

/* ---------- integrity (reports only; never repairs silently) ---------- */
/* S4-FIX DEF-003: a crew member with linked records cannot be hard-deleted; the safe action is to archive (kept, inactive, audit lineage intact) */
function refsOf(crewId){const id=String(crewId),r={assignments:live('assignments').filter(a=>a.crew_id===id).length,trainingRecords:live('trainingRecords').filter(t=>t.crew_id===id).length,evidence:YData.live('evidence').filter(e=>e.subject_ref&&String(e.subject_ref.id)===id).length,qualStates:YData.live('qualStates').filter(q=>q.subject_ref&&String(q.subject_ref.id)===id).length,tasks:(S().get('tasks')||[]).filter(t=>(t.parentType==='crew'&&String(t.parentId)===id)||(t.crewId&&String(t.crewId)===id)||(t.subject_ref&&String(t.subject_ref.id)===id)||(Array.isArray(t.memberIds)&&t.memberIds.map(String).includes(id))).length};r.total=r.assignments+r.trainingRecords+r.evidence+r.qualStates+r.tasks;return r}
function archiveCrew(id){if(!canWrite())return deny();const c=crewById(id);if(!c)return{ok:false,errors:['Unknown crew member']};if(c.archivedAt)return{ok:true,duplicate:true};
 S().update('crew',id,{status:'Inactive',reason:'Archived',archivedAt:NOW(),archivedBy:YData.who().id});try{YData.history.append('CREW_ARCHIVED',{collection:'crew',recordId:String(id),note:'crew member archived instead of deleted; linked records kept'})}catch(e){}return{ok:true}}
function integrity(){const I=[],add=(code,msg,ref)=>I.push({code,msg,ref});const ids=new Set(crewList().map(c=>String(c.id)));const fleets=new Set((S().get('fleets')||[]).map(f=>f.code));
 const sid={};crewList().forEach(c=>{if(c.deleted)return;(sid[c.staffId]=sid[c.staffId]||[]).push(c.id)});Object.keys(sid).forEach(k=>{if(k&&sid[k].length>1)add('DUP_STAFF_ID','Staff ID shared by '+sid[k].length+' crew records',k)});
 live('assignments').forEach(a=>{if(!ids.has(a.crew_id))add('ORPHAN_ASSIGNMENT','Assignment refers to a missing crew record',a.id);if(a.to&&a.to<a.from)add('BAD_RANGE','Assignment ends before it starts',a.id);if(a.kind==='FLEET'&&!fleets.has(a.value))add('UNKNOWN_FLEET','Fleet '+a.value+' not in registry',a.id);if(a.kind==='AIRCRAFT_TYPE'&&!resolveAircraftType(a.value))add('UNKNOWN_AIRCRAFT_TYPE','Aircraft type '+a.value+' is not configured',a.id)});
 crewList().forEach(c=>['RANK','FLEET','BASE'].forEach(k=>{if(openOf(c.id,k).filter(a=>!a.concurrent).length>1)add('OVERLAP','More than one open '+k+' assignment',c.id)}));
 const keys={};live('trainingRecords').forEach(t=>{if(!ids.has(t.crew_id))add('ORPHAN_TRAINING','Training record refers to a missing crew record',t.id);if(keys[t.key])add('DUP_TRAINING_KEY','Duplicate training record key',t.id);keys[t.key]=1;(t.evidence_ids||[]).forEach(e=>{const ev=YData.live('evidence').find(x=>x.id===e);if(!ev)add('DANGLING_EVIDENCE','Linked evidence not found',t.id);else if(String((ev.subject_ref||{}).id)!==t.crew_id)add('EVIDENCE_CREW_MISMATCH','Evidence belongs to a different crew member',t.id)})});
 YData.live('evidence').forEach(e=>{if(e.subject_ref&&e.subject_ref.kind==='CREW'&&!ids.has(String(e.subject_ref.id)))add('ORPHAN_EVIDENCE','Evidence refers to a missing crew record',e.id)});
 YData.live('qualStates').forEach(q=>{if(q.subject_ref&&q.subject_ref.kind==='CREW'&&!ids.has(String(q.subject_ref.id)))add('ORPHAN_QUALSTATE','Proposal refers to a missing crew record',q.id)});
 /* S4-FIX DEF-016 (diagnostic only): once records are derived, the scalar rank/fleet/base on the crew record should match the open assignment */
 if(((db().migrations||[]).find(m=>m.id==='MIG-0002')||{}).status==='APPLIED')crewList().forEach(c=>[['RANK','rank'],['FLEET','fleet'],['BASE','base']].forEach(([k,f])=>{const o=openOf(c.id,k);if(o.length===1&&c[f]&&o[0].value!==c[f])add('SCALAR_DRIFT',k+' on the crew record ('+c[f]+') differs from the open assignment ('+o[0].value+')',c.id)}));
 return{ok:I.length===0,count:I.length,issues:I}}

/* ---------- MIG-0002: derive records from legacy crew fields (non-destructive, idempotent, reversible) ---------- */
const SNAP='YFORMS_MIGRATION_SNAPSHOT_';
function derive(d){const out={assignments:[],trainingRecords:[]};const courses=d.courses||[];
 (d.crew||[]).forEach(c=>{const id=String(c.id);[['RANK',c.rank,'rank'],['FLEET',c.fleet,'fleet'],['BASE',c.base,'base']].forEach(([k,v,f])=>{if(v)out.assignments.push({key:'a:'+id+':'+k,crew_id:id,kind:k,value:String(v),from:'',to:'',source:'LEGACY_CREW',legacy_ref:{collection:'crew',id,field:f},note:'derived from current crew record; start date unknown'})});
  (c.creds||[]).forEach(x=>{if(!x||!x.name)return;out.trainingRecords.push({key:'t:cred:'+id+':'+slug(x.name),crew_id:id,name:x.name,kind:'CREDENTIAL',completed:'',expiry:isCal(x.expiry)?x.expiry:'',number:x.no||'',provider:'',course_id:'',evidence_ids:[],status:'RECORDED',source:'LEGACY_CREDS',legacy_ref:{collection:'crew',id,field:'creds',name:x.name},note:''})});
  (c.courseRecs||[]).forEach(r=>{const co=courses.find(k=>k.id===r.courseId);if(!co)return;out.trainingRecords.push({key:'t:course:'+id+':'+r.courseId,crew_id:id,name:co.name,kind:'COURSE',completed:isCal(r.done)?r.done:'',expiry:isCal(r.expiry)?r.expiry:'',number:'',provider:'',course_id:r.courseId,evidence_ids:[],status:'RECORDED',source:'LEGACY_COURSEREC',legacy_ref:{collection:'crew',id,field:'courseRecs',courseId:r.courseId},note:''})})});
 return out}
function migrate(){if(!YData.isAdmin())return{status:'DENIED',reason:'Administrator permission required'};const d=db();if(!d)return{status:'NO_DB'};
 if((d.migrations||[]).some(m=>m.id==='MIG-0002'&&m.status==='APPLIED'))return{status:'ALREADY_APPLIED'};
 const raw=LS.getItem('YPTRMS_V1')||'',key=SNAP+'S4_'+NOW().replace(/[-:.TZ]/g,'').slice(0,14);
 try{LS.setItem(key,raw);if(LS.getItem(key)!==raw)throw new Error('read-back mismatch')}catch(e){try{LS.removeItem(key)}catch(_){}return{status:'ABORTED',reason:'snapshot could not be stored: '+(e&&e.message||e)}}
 const before=crewHash(),legacyOthers=YData.sha(YData.stable({courses:d.courses,fleets:d.fleets,tasks:d.tasks}));
 ens();const D=derive(d);let na=0,nt=0,skip=0;
 try{D.assignments.forEach(r=>{if(live('assignments').some(x=>x.key===r.key)){skip++;return}put('assignments',r,'MIG-0002 derived');na++});
  D.trainingRecords.forEach(r=>{if(live('trainingRecords').some(x=>x.key===r.key)){skip++;return}put('trainingRecords',r,'MIG-0002 derived');nt++});
  if(crewHash()!==before)throw new Error('crew collection changed during migration');
  if(YData.sha(YData.stable({courses:d.courses,fleets:d.fleets,tasks:d.tasks}))!==legacyOthers)throw new Error('legacy collections changed during migration');
  const rep={id:'MIG-0002',from:2,to:2,status:'APPLIED',at:NOW(),ts:NOW(),actor:YData.who().id,snapshot:key,snapshotSha:YData.sha(raw),assignments:na,trainingRecords:nt,skipped:skip,crewSha:before};
  d.migrations.push(rep);YData.history.append('MIGRATION',{note:'MIG-0002 crew & training records derived ('+na+' assignments, '+nt+' training records); snapshot '+key});S()._persist();
  const chk=JSON.parse(LS.getItem('YPTRMS_V1')||'{}').db;if(!chk||(chk.assignments||[]).length<na)throw new Error('persisted state verification failed');
  return{status:'APPLIED',assignments:na,trainingRecords:nt,skipped:skip,snapshot:key}}
 catch(e){/* reversible: retire only what this run created, then restore consistency */unmigrate(true);return{status:'ROLLED_BACK',reason:String(e&&e.message||e),snapshot:key}}}
/* tombstone (never hard-delete) every record derived by the migration; legacy crew data is untouched */
function unmigrate(silent){const d=db();let n=0;const T=NOW();['assignments','trainingRecords'].forEach(c=>(d[c]||[]).forEach(r=>{if(!r.deletedAt&&/^LEGACY_/.test(r.source||'')){r.deletedAt=T;r.rev=(r.rev||1)+1;r.updatedAt=T;n++}}));
 const m=(d.migrations||[]).find(x=>x.id==='MIG-0002'&&x.status==='APPLIED');if(m){m.status='ROLLED_BACK';m.rolledBackAt=T}
 try{YData.history.append('MIGRATION',{note:'MIG-0002 reversed: '+n+' derived record(s) retired (tombstoned); crew records untouched'})}catch(e){}S()._persist();return{status:'REVERSED',retired:n}}
/* the re-run after reversal re-derives with the same keys: tombstoned rows stay for audit, new rows get fresh ids */


/* ---------- S4 UI support: edits, training evidence, Staff ID check ---------- */
/* S4-FIX DEF-008: spaces and common separators are ignored, so 'SYN 1001', 'SYN-1001' and 'syn1001' are the same Staff ID */
const normSid=v=>String(v==null?'':v).replace(/[\s\-_.\/]+/g,'').toUpperCase();
function staffIdTaken(sid,exceptId){const n=normSid(sid);if(!n)return null;return crewList().find(c=>!c.deleted&&normSid(c.staffId)===n&&String(c.id)!==String(exceptId||''))||null}
/* S4-FIX DEF-015: a correction never edits a record in place. It creates version n+1 (supersedes -> previous), keeps reason/actor/time,
   marks the previous version superseded_by, carries evidence links and never touches qualification states. */
function correct(col,id,patch,reason){const old=rawAll(col).find(x=>x.id===id&&!x.superseded_by);if(!old)return{ok:false,errors:['Unknown or already superseded record']};
 const why=String(reason==null?'':reason).trim();if(why.length<3)return{ok:false,errors:['A reason for the correction is required']};
 Object.keys(patch).forEach(k=>{if(JSON.stringify(patch[k])===JSON.stringify(old[k]))delete patch[k]});if(!Object.keys(patch).length)return{ok:true,record:old,unchanged:true};
 const w=YData.who(),at=new Date().toISOString();const nw={};Object.keys(old).forEach(k=>{if(!['id','rev','createdAt','createdBy','updatedAt','updatedBy','superseded_by','superseded_at'].includes(k))nw[k]=old[k]});Object.assign(nw,patch);
 nw.supersedes=old.id;nw.version=(old.version||1)+1;nw.correction={reason:why,by:w.id,by_name:w.name||'',role:w.role||'',at,changed:Object.keys(patch)};
 const before=YData.sha(YData.stable(old));const rec=YData.put(col,nw);YData.put(col,{id:old.id,superseded_by:rec.id,superseded_at:at});
 try{YData.history.append('CORRECTION',{collection:col,recordId:rec.id,supersedes:old.id,reason:why,before:before,after:YData.sha(YData.stable(rec)),note:'correction (new version; previous version retained)'})}catch(e){}
 return{ok:true,record:rec,previous:old.id}}
function versionsOf(col,id){const all=rawAll(col),by=new Map(all.map(x=>[x.id,x]));let cur=by.get(id);if(!cur)return[];while(cur&&cur.supersedes&&by.get(cur.supersedes))cur=by.get(cur.supersedes);const out=[];while(cur){out.push(cur);cur=cur.superseded_by?by.get(cur.superseded_by):null}return out}
function editAssignment(id,o){if(!canWrite())return deny();const a=live('assignments').find(x=>x.id===id);if(!a)return{ok:false,errors:['Unknown assignment']};const e=[],patch={};
 if(o.from!==undefined){if(!isCal(o.from))e.push('Invalid start date');else patch.from=o.from}
 const f=patch.from||a.from;if(f&&a.to&&f>a.to)e.push('Start date is after the end date');
 if(o.note!==undefined)patch.note=String(o.note);if(e.length)return{ok:false,errors:e};if(!Object.keys(patch).length)return{ok:true,record:a};
 if(a.source==='LEGACY_CREW'&&patch.from!==undefined)patch.source='MANUAL';
 return correct('assignments',id,patch,o.reason)}
function updateTraining(id,o){if(!canWrite())return deny();const t=live('trainingRecords').find(x=>x.id===id);if(!t)return{ok:false,errors:['Unknown training record']};const e=[],patch={};
 ['name','kind','number','provider','note'].forEach(k=>{if(o[k]!==undefined)patch[k]=String(o[k]).trim()});if(patch.name!==undefined&&!patch.name)e.push('Requirement name required');
 ['completed','expiry'].forEach(k=>{if(o[k]!==undefined){if(o[k]&&!isCal(o[k]))e.push('Invalid '+k+' date');else patch[k]=o[k]||''}});
 const c=patch.completed!==undefined?patch.completed:t.completed,x=patch.expiry!==undefined?patch.expiry:t.expiry;if(c&&x&&x<c)e.push('Expiry is before completion');
 if(e.length)return{ok:false,errors:e};if(!Object.keys(patch).length)return{ok:true,record:t};
 return correct('trainingRecords',id,patch,o.reason)}
/* evidence attached to a training record. rule_id is empty on purpose: the record is not tied to any rule, so the rules engine ignores it until a rule-level evidence record exists. Verification is a separate human action (YRules.verifyEvidence). */
const ATTEST=['manual_legacy_entry','wet_signature_scan','digital_signature','authenticated_digital_id','external_certificate'];
function addTrainingEvidence(trainingId,o){if(!canWrite())return deny();const t=live('trainingRecords').find(x=>x.id===trainingId);if(!t)return{ok:false,errors:['Unknown training record']};const e=[];o=o||{};
 if(!String(o.document_ref||'').trim())e.push('A document reference is required (number, filename or location of the record)');else{const pr=window.YRules&&YRules.docRefProblem?YRules.docRefProblem(o.document_ref):'';if(pr)e.push(pr)}if(o.completed_date&&!isCal(o.completed_date))e.push('Invalid completion date');if(o.expiry&&!isCal(o.expiry))e.push('Invalid expiry date');
 const mode=o.attestation_mode||'manual_legacy_entry';if(!ATTEST.includes(mode))e.push('Unknown attestation mode');
 if(o.qualifying===false||/^confidential/i.test(String(o.document_class||'')))e.push('This document class does not qualify as sign-off evidence');
 let rep=null;if(o.replaces_evidence_id){rep=YData.live('evidence').find(x=>x.id===o.replaces_evidence_id&&x.subject_ref&&String(x.subject_ref.id)===String(t.crew_id));if(!rep)e.push('The replaced evidence record was not found for this crew member')}
 if(e.length)return{ok:false,errors:e};
 const rec={subject_ref:{kind:'CREW',id:t.crew_id},rule_id:'',training_id:t.id,completed_date:o.completed_date||t.completed||'',expiry:o.expiry||t.expiry||'',events:[],document_ref:String(o.document_ref).trim(),attestation_mode:mode,document_class:String(o.document_class||''),replaces_evidence_id:rep?rep.id:'',status:'RECORDED',recorded_by:YData.who().id};
 const ev=put('evidence',rec,'evidence recorded for a training record (not yet verified)'+(rep?' (replaces '+rep.id+'; original kept)':''));
 const l=linkEvidence(trainingId,ev.id);return{ok:l.ok,record:ev,errors:l.errors}}
window.YCrew={syncScalars,versionsOf,refsOf,archiveCrew,normSid,staffIdTaken,editAssignment,updateTraining,addTrainingEvidence,COLS,KINDS,SRC,POLICIES,ATTEST,canWrite,addAircraftType,resolveAircraftType,aircraftTypes:()=>live('aircraftTypes'),assign,endAssignment,assignmentsOf,recordTraining,linkEvidence,statusOf,bestRecord,profile,integrity,migrate,unmigrate:()=>YData.isAdmin()?unmigrate():{status:'DENIED'},derive:()=>derive(db()),status:()=>{const m=(db().migrations||[]).find(x=>x.id==='MIG-0002');return{migration:m?m.status:'NOT_RUN',assignments:live('assignments').length,trainingRecords:live('trainingRecords').length}}};
})();
