/* Y-FORMS S4 Crew & Training Records completion layer: re-hire lineage, duplicate soft merge, time-bounded role delegation,
   duplicate email check, extended integrity diagnostics and the Settings card for these records.
   Identity stays in the existing crew collection (no crew creation, no deletion). All edits are application-level and audited. */
(()=>{
if(!window.YCrew||!window.YData||!window.Store)return;
if(window.YCrewFull)return;
const S=()=>window.Store,Y=window.YData,who=()=>Y.who(),NOW=()=>new Date().toISOString();
const COLS=['delegations'];
COLS.forEach(c=>{if(!Y.NEW.includes(c))Y.NEW.push(c);if(!YCrew.COLS.includes(c))YCrew.COLS.push(c)});
const db=()=>S()._db();
const ens=()=>{const d=db();COLS.forEach(c=>{if(!Array.isArray(d[c]))d[c]=[]});return d};
const isCal=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))&&!isNaN(Date.parse(s+'T12:00:00'))&&new Date(s+'T12:00:00').toISOString().slice(0,10)===s;
const today=()=>(window.YDate&&YDate.today?YDate.today():new Date().toISOString().slice(0,10));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const crewList=()=>S().get('crew')||[];
const crewById=id=>crewList().find(c=>String(c.id)===String(id));
const live=col=>((db()[col]||[]).filter(x=>!x.deletedAt));
const deny=m=>({ok:false,errors:[m]});
const put=(col,rec,note)=>{const r=Y.put(col,rec,{note});try{Y.history.append('CREATE',{collection:col,recordId:r.id,note:note||''})}catch(e){}return r};
const ROLES=['Admin','Manager','Staff','Pilot','Instructor','Examiner','CAMA'];

/* ---------- configurable rank structure (generic defaults; stored in orgConfig) ---------- */
const RANK_ID='RANKS_CONFIG',RANK_GROUPS=['Flight','Cabin','Ground'];
const RANK_DEFS=[['CAPT','Captain','Flight'],['F/O','First Officer','Flight'],['F/A','Flight Attendant','Cabin'],['PURS','Purser','Cabin'],['F/D DISP','Flight Dispatcher','Ground'],['G/E ENG','Ground Engineer','Ground'],['OTHR','Other','Ground']];
const rankBaseNorm=window.YRank&&YRank.norm?YRank.norm.bind(YRank):(v=>String(v==null?'':v).trim().toUpperCase());
function savedRanks(){try{const r=Y.live('orgConfig').find(x=>x.id===RANK_ID);if(r&&Array.isArray(r.ranks)&&r.ranks.length)return r.ranks.map(x=>({code:String(x.code||'').trim().toUpperCase(),name:String(x.name||''),group:RANK_GROUPS.includes(x.group)?x.group:'Ground'})).filter(x=>x.code)}catch(e){}return RANK_DEFS.map(([code,name,group])=>({code,name,group}))}
function applyRanks(){const R=window.YRank;if(!R)return;const list=savedRanks();const by={};list.forEach(x=>{by[x.code]=x});
 if(Array.isArray(R.ROLES)){R.ROLES.length=0;list.forEach(x=>{if(!R.ROLES.includes(x.code))R.ROLES.push(x.code)})}else R.ROLES=list.map(x=>x.code);
 R.norm=v=>{const q=String(v==null?'':v).trim();if(!q)return '';const up=q.toUpperCase();const f=list.find(x=>x.code===up||String(x.name).toUpperCase()===up);if(f)return f.code;const b=rankBaseNorm(q);return b||''};
 R.flight=v=>{const x=by[R.norm(v)||String(v||'').toUpperCase()];return!!x&&x.group==='Flight'};
 R.ground=v=>{const x=by[R.norm(v)||String(v||'').toUpperCase()];return!!x&&x.group==='Ground'};
 R.normRoles=v=>{const o=[];String(Array.isArray(v)?v.join(','):v||'').split(/[,;|\s]+/).forEach(x=>{const r=R.norm(x);if(r&&R.ROLES.includes(r)&&!o.includes(r))o.push(r)});return R.ROLES.filter(r=>o.includes(r)).join(',')};
 R.rankOptions=cur=>{const a=list.map(x=>x.code);if(cur&&!a.includes(cur))a.push(cur);return a};
 R.groupOf=v=>{const x=by[R.norm(v)||String(v||'').toUpperCase()];return x?x.group:''};R.rankList=()=>list.slice()}
applyRanks();
function saveRank(o){if(!Y.isAdmin())return deny('Administrator permission required to change the rank structure');
 const code=String(o.code||'').trim().toUpperCase(),name=String(o.name||'').trim(),group=String(o.group||'Ground'),orig=String(o.original||'').trim().toUpperCase();const e=[];
 if(!/^[A-Z0-9][A-Z0-9/ .-]{1,11}$/.test(code))e.push('Rank code must be 2-12 letters, digits, spaces, / . or -');
 if(name.length<2||name.length>40)e.push('Rank name must be 2-40 characters');if(!RANK_GROUPS.includes(group))e.push('Group must be Flight, Cabin or Ground');
 const list=savedRanks();if(!orig&&list.some(x=>x.code===code))e.push('Rank code already exists');
 if(orig){if(!list.some(x=>x.code===orig))e.push('Unknown rank');else if(code!==orig&&crewList().some(c=>String(c.rank||'').trim().toUpperCase()===orig))e.push('Rank '+orig+' is in use by crew records; edit its name or group instead of renaming it')}
 if(e.length)return deny(e.join('. '));
 const next=list.map(x=>({code:x.code,name:x.name,group:x.group}));if(orig){const i=next.findIndex(x=>x.code===orig);next[i]={code,name,group}}else next.push({code,name,group});
 try{Y.put('orgConfig',{id:RANK_ID,ranks:next},{note:orig?'rank updated: '+code:'rank added: '+code});try{Y.history.append('CREATE',{collection:'orgConfig',recordId:RANK_ID,note:(orig?'rank updated: ':'rank added: ')+code})}catch(x){}applyRanks();return{ok:true,ranks:next}}
 catch(x){return deny(x&&x.code==='DENIED'?'Administrator permission required':String(x&&x.message||x))}}
function removeRank(code){if(!Y.isAdmin())return deny('Administrator permission required to change the rank structure');code=String(code||'').trim().toUpperCase();const list=savedRanks();if(!list.some(x=>x.code===code))return deny('Unknown rank');if(list.length<=1)return deny('At least one rank is required');if(crewList().some(c=>String(c.rank||'').trim().toUpperCase()===code))return deny('Rank '+code+' is used by crew records and cannot be removed');
 const next=list.filter(x=>x.code!==code).map(x=>({code:x.code,name:x.name,group:x.group}));try{Y.put('orgConfig',{id:RANK_ID,ranks:next},{note:'rank removed: '+code});applyRanks();return{ok:true,ranks:next}}catch(x){return deny(x&&x.code==='DENIED'?'Administrator permission required':String(x&&x.message||x))}}

/* ---------- duplicate email check (normalised, case-insensitive) ---------- */
const normEmail=v=>String(v==null?'':v).trim().toLowerCase();
function emailTaken(email,exceptId){const n=normEmail(email);if(!n)return null;return crewList().find(c=>!c.deleted&&!c.mergedInto&&normEmail(c.email)===n&&String(c.id)!==String(exceptId||''))||null}

/* ---------- re-hire lineage ---------- */
function linkPrior(newId,priorId,reason){if(!YCrew.canWrite())return deny('Permission required: edit crew records (application-level control only)');
 const n=crewById(newId),p=crewById(priorId);if(!n||!p)return deny('Unknown crew member');if(String(n.id)===String(p.id))return deny('Choose two different crew members');
 const why=String(reason==null?'':reason).trim();if(why.length<3)return deny('A reason is required');
 if(n.priorCrewId&&String(n.priorCrewId)===String(p.id))return{ok:true,duplicate:true};
 if(p.priorCrewId&&String(p.priorCrewId)===String(n.id))return deny('This link would create a loop in the re-hire history');
 const seen=new Set([String(n.id)]);let cur=p,hops=0;while(cur&&cur.priorCrewId&&hops++<50){if(seen.has(String(cur.priorCrewId)))return deny('This link would create a loop in the re-hire history');seen.add(String(cur.priorCrewId));cur=crewById(cur.priorCrewId)}
 S().update('crew',n.id,{priorCrewId:String(p.id),priorLinkedAt:NOW(),priorLinkedBy:who().id,priorLinkReason:why});
 try{Y.history.append('CREW_REHIRE_LINK',{collection:'crew',recordId:String(n.id),note:'re-hire lineage linked to '+String(p.id)+': '+why})}catch(e){}
 return{ok:true,record:String(n.id),prior:String(p.id)}}

/* ---------- duplicate soft merge (no deletion; history is re-pointed; duplicate kept inactive) ---------- */
function mergeDuplicate(primaryId,duplicateId,reason){if(!Y.isAdmin())return deny('Administrator permission required to merge duplicate crew records');
 const a=crewById(primaryId),b=crewById(duplicateId);if(!a||!b)return deny('Unknown crew member');if(String(a.id)===String(b.id))return deny('Choose two different crew members');
 if(b.mergedInto)return deny('This crew record is already merged into another record');
 if(a.mergedInto)return deny('The primary record is itself merged; choose the surviving record');
 const why=String(reason==null?'':reason).trim();if(why.length<3)return deny('A reason is required');
 const T=NOW(),moved={assignments:0,trainingRecords:0,evidence:0,qualStates:0,tasks:0,delegations:0};
 const closeOpen=rec=>{if(['RANK','FLEET','BASE'].includes(rec.kind)&&!rec.to&&!rec.concurrent){const f=rec.from||today(),to=f;Y.put('assignments',{id:rec.id,to,ended_by_assignment:true,note:(rec.note?rec.note+' · ':'')+'closed by duplicate crew merge'},{allow:true,note:'open assignment closed before duplicate crew merge'})}};
 live('assignments').filter(x=>String(x.crew_id)===String(b.id)).forEach(x=>{closeOpen(x);Y.put('assignments',{id:x.id,crew_id:String(a.id),merged_from_crew:String(b.id)},{allow:true,note:'re-pointed by duplicate crew merge'});moved.assignments++});
 live('trainingRecords').filter(x=>String(x.crew_id)===String(b.id)).forEach(x=>{Y.put('trainingRecords',{id:x.id,crew_id:String(a.id),merged_from_crew:String(b.id)},{allow:true,note:'re-pointed by duplicate crew merge'});moved.trainingRecords++});
 Y.live('evidence').filter(x=>x.subject_ref&&String(x.subject_ref.id)===String(b.id)).forEach(x=>{Y.put('evidence',{id:x.id,subject_ref:Object.assign({},x.subject_ref,{id:String(a.id)})},{allow:true,note:'re-pointed by duplicate crew merge'});moved.evidence++});
 Y.live('qualStates').filter(x=>x.subject_ref&&String(x.subject_ref.id)===String(b.id)).forEach(x=>{Y.put('qualStates',{id:x.id,subject_ref:Object.assign({},x.subject_ref,{id:String(a.id)})},{allow:true,note:'re-pointed by duplicate crew merge'});moved.qualStates++});
 (S().get('tasks')||[]).forEach(t=>{let ch=0;if(t.parentType==='crew'&&String(t.parentId)===String(b.id)){t.parentId=String(a.id);ch=1}if(t.crewId&&String(t.crewId)===String(b.id)){t.crewId=String(a.id);ch=1}if(Array.isArray(t.memberIds)&&t.memberIds.map(String).includes(String(b.id))){t.memberIds=t.memberIds.map(i=>String(i)===String(b.id)?String(a.id):i);ch=1}if(t.subject_ref&&String((t.subject_ref||{}).id)===String(b.id)){t.subject_ref=Object.assign({},t.subject_ref,{id:String(a.id)});ch=1}if(ch)moved.tasks++});
 live('delegations').forEach(d=>{let ch=0;if(String(d.from_crew_id)===String(b.id)){d.from_crew_id=String(a.id);ch=1}if(String(d.to_crew_id)===String(b.id)){d.to_crew_id=String(a.id);ch=1}if(ch){Y.put('delegations',{id:d.id,from_crew_id:d.from_crew_id,to_crew_id:d.to_crew_id},{allow:true,note:'re-pointed by duplicate crew merge'});moved.delegations++}});
 S().update('crew',b.id,{status:'Inactive',mergedInto:String(a.id),mergedAt:T,mergedBy:who().id,mergeReason:why,reason:'Merged duplicate',archivedAt:T,archivedBy:who().id});
 try{Y.history.append('CREW_MERGE',{collection:'crew',recordId:String(a.id),note:'duplicate crew '+String(b.id)+' merged into '+String(a.id)+' by '+who().id+': '+why+' ('+JSON.stringify(moved)+')'})}catch(e){}
 return{ok:true,primary:String(a.id),duplicate:String(b.id),moved}}

/* ---------- time-bounded role delegation ---------- */
function addDelegation(o){o=o||{};if(!YCrew.canWrite())return deny('Permission required: edit crew records (application-level control only)');
 if(!Y.isAdmin())return deny('Administrator permission required to record a role delegation');
 const e=[];const f=crewById(o.from_crew_id),t=crewById(o.to_crew_id);if(!f)e.push('Unknown principal crew member');if(!t)e.push('Unknown delegate crew member');if(f&&t&&String(f.id)===String(t.id))e.push('The delegate must be a different crew member');
 const role=String(o.role||'').trim();if(!ROLES.includes(role))e.push('Role must be one of '+ROLES.join(', '));
 const vf=o.valid_from||today(),vt=o.valid_to||'';if(!isCal(vf))e.push('Invalid start date');if(!isCal(vt))e.push('Invalid end date');if(isCal(vf)&&isCal(vt)&&vt<vf)e.push('End date is before the start date');
 const ref=String(o.authority_ref||'').trim();if(ref.length<2)e.push('An authority order reference is required');if(ref.length>120)e.push('Authority reference is limited to 120 characters');
 if(e.length)return deny(e.join('. '));
 if(f&&t&&live('delegations').some(d=>String(d.from_crew_id)===String(f.id)&&String(d.to_crew_id)===String(t.id)&&d.role===role&&d.status!=='ENDED'&&!(vt<d.valid_from||vf>d.valid_to)))return deny('An overlapping delegation already exists for this pair and role');
 const rec=put('delegations',{from_crew_id:String(f.id),to_crew_id:String(t.id),role,valid_from:vf,valid_to:vt,authority_ref:ref,status:'ACTIVE',note:String(o.note||'')},'role delegation recorded');
 return{ok:true,record:rec}}
function endDelegation(id,note){if(!YCrew.canWrite())return deny('Permission required');if(!Y.isAdmin())return deny('Administrator permission required');
 const d=live('delegations').find(x=>x.id===id);if(!d)return deny('Unknown delegation');if(d.status==='ENDED')return{ok:true,duplicate:true};
 const rec=put('delegations',{id:d.id,status:'ENDED',ended_at:NOW(),ended_by:who().id,end_note:String(note||'')},'role delegation ended');return{ok:true,record:rec}}
const delegations=()=>live('delegations').slice().sort((a,b)=>String(b.valid_from||'').localeCompare(String(a.valid_from||'')));
function activeDelegations(asof){const d=asof||today();return live('delegations').filter(x=>x.status!=='ENDED'&&(!x.valid_from||x.valid_from<=d)&&(!x.valid_to||x.valid_to>=d))}

/* ---------- extended integrity diagnostics (reports only) ---------- */
function extraIssues(){const I=[],add=(code,msg,ref)=>I.push({code,msg,ref});const ids=new Set(crewList().map(c=>String(c.id)));
 const byEmail={};crewList().forEach(c=>{if(c.deleted||c.mergedInto)return;const n=normEmail(c.email);if(!n)return;(byEmail[n]=byEmail[n]||[]).push(c.id)});Object.keys(byEmail).forEach(k=>{if(byEmail[k].length>1)add('DUP_EMAIL','Email address shared by '+byEmail[k].length+' crew records',k)});
 crewList().forEach(c=>{if(c.priorCrewId){if(!ids.has(String(c.priorCrewId))||String(c.priorCrewId)===String(c.id))add('PRIOR_CREW_MISSING','Re-hire link points to a missing or same crew record',c.id);
   else{const seen=new Set([String(c.id)]);let cur=crewById(c.priorCrewId),n=0;while(cur&&cur.priorCrewId&&n++<50){if(seen.has(String(cur.priorCrewId))){add('PRIOR_CREW_LOOP','Re-hire links form a loop',c.id);break}seen.add(String(cur.priorCrewId));cur=crewById(cur.priorCrewId)}}}
  if(c.mergedInto){if(!ids.has(String(c.mergedInto)))add('MERGED_INTO_MISSING','Merged crew record points to a missing survivor',c.id);if(c.status==='Active')add('MERGED_CREW_ACTIVE','A merged duplicate is still marked Active',c.id)}});
 live('delegations').forEach(d=>{if(!ids.has(String(d.from_crew_id)))add('DELEGATION_UNKNOWN_CREW','Delegation principal is a missing crew record',d.id);if(!ids.has(String(d.to_crew_id)))add('DELEGATION_UNKNOWN_CREW','Delegation delegate is a missing crew record',d.id);if(d.valid_from&&d.valid_to&&d.valid_to<d.valid_from)add('DELEGATION_BAD_RANGE','Delegation ends before it starts',d.id);if(String(d.from_crew_id)===String(d.to_crew_id))add('DELEGATION_SELF','A person cannot delegate to themselves',d.id)});
 const dh=live('delegations').filter(d=>d.status!=='ENDED');for(let i=0;i<dh.length;i++)for(let j=i+1;j<dh.length;j++){const a=dh[i],b=dh[j];if(String(a.from_crew_id)===String(b.from_crew_id)&&String(a.to_crew_id)===String(b.to_crew_id)&&a.role===b.role&&!(a.valid_to&&a.valid_to<b.valid_from||b.valid_to&&b.valid_to<a.valid_from))add('DELEGATION_OVERLAP','Two delegations overlap for the same people and role',b.id)}
 return I}
const origIntegrity=YCrew.integrity;YCrew.integrity=function(){const r=origIntegrity.apply(this,arguments);try{const ex=extraIssues();if(ex.length){r.issues=r.issues.concat(ex);r.count=r.issues.length;r.ok=false}}catch(e){}return r};

Object.assign(YCrew,{emailTaken,linkPrior,mergeDuplicate,addDelegation,endDelegation,delegations,activeDelegations,DELEGATION_ROLES:ROLES});

/* ---------- Settings card ---------- */
const CSS='<style id="yf4css">.yf4{border:1px solid #d9dde3;border-radius:14px;background:#fff;padding:16px;margin:16px 0;font-size:13px}.yf4 h3{margin:0 0 6px}.yf4 h4{margin:14px 0 6px;font-size:13px}.yf4 .yf4-muted{color:#64748b;font-size:12px}.yf4 .yf4-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px;margin:6px 0}.yf4 label{font-size:11px;color:#475569;display:block}.yf4 input,.yf4 select{width:100%;box-sizing:border-box}.yf4 .yf4-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.yf4 .yf4-err{color:#b91c1c;font-size:12px;margin:4px 0}.yf4 .yf4-msg{color:#15803d;font-size:12px;margin:4px 0}.yf4 .yf4-card{border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin:6px 0}.yf4 table{width:100%;border-collapse:collapse;font-size:12px}.yf4 th,.yf4 td{text-align:start;padding:4px 6px;border-bottom:1px solid #e2e8f0}</style>';
const opts=(list,v)=>list.map(c=>'<option value="'+esc(c.id)+'"'+(String(c.id)===String(v)?' selected':'')+'>'+esc((c.name||'')+' · '+c.staffId+(c.mergedInto?' (merged)':c.status&&c.status!=='Active'?' ('+c.status+')':''))+'</option>').join('');
const dopt=(list,v)=>list.map(k=>'<option'+(k===v?' selected':'')+'>'+esc(k)+'</option>').join('');
function cardHtml(){const adm=Y.isAdmin(),W=YCrew.canWrite(),cl=crewList().filter(c=>!c.mergedInto),act=cl.filter(c=>c.status==='Active'),ds=delegations();const ranks=savedRanks();
 const rcnt={};crewList().forEach(c=>{if(c.rank)rcnt[String(c.rank).trim().toUpperCase()]=(rcnt[String(c.rank).trim().toUpperCase()]||0)+1});
 return CSS+'<div class="yf4" id="yf4CardWrap"><h3>Crew records: ranks, re-hire, duplicates and delegation</h3><div class="yf4-muted">Application-level controls. Nothing is deleted; every change is written to the audit history.</div><div id="yf4Msg"></div>'
 +'<h4>Rank structure</h4><div class="yf4-muted">Generic default ranks. Codes are stored on crew records; names and groups drive forms, course targeting and assignments. Airline-specific ranks can be added here later. '+ranks.length+' rank(s) configured.</div>'
 +'<div style="overflow-x:auto"><table><tr><th>Code</th><th>Name</th><th>Group</th><th>Crew</th><th></th></tr>'+ranks.map(r=>'<tr><td><b>'+esc(r.code)+'</b></td><td>'+esc(r.name)+'</td><td>'+esc(r.group)+'</td><td>'+(rcnt[r.code]||0)+'</td><td style="white-space:nowrap">'+(adm?'<button class="btn" data-yf4="editRank" data-code="'+esc(r.code)+'">Edit</button>'+(rcnt[r.code]?'':' <button class="btn" data-yf4="removeRank" data-code="'+esc(r.code)+'">Remove</button>'):'')+'</td></tr>').join('')+'</table></div>'
 +(adm?'<div class="yf4-f"><input type="hidden" id="yf4ROrig"><div><label for="yf4RCode">Rank code</label><input id="yf4RCode" maxlength="12" placeholder="e.g. TRI"></div><div><label for="yf4RName">Rank name</label><input id="yf4RName" maxlength="40"></div><div><label for="yf4RGroup">Group</label><select id="yf4RGroup">'+dopt(RANK_GROUPS,'Flight')+'</select></div></div><div class="yf4-acts"><button class="btn" data-yf4="saveRank">Store rank</button><button class="btn" data-yf4="clearRank">Clear form</button></div>':'<div class="yf4-muted">Administrator only.</div>')
 +'<h4>Re-hire lineage</h4><div class="yf4-muted">Link a returning crew member to their prior record. Both records stay separate; the prior history stays readable.</div>'+(W?'<div class="yf4-f"><div><label for="yf4New">Returning crew member (new record)</label><select id="yf4New">'+opts(cl)+'</select></div><div><label for="yf4Prior">Prior record</label><select id="yf4Prior">'+opts(cl)+'</select></div><div><label for="yf4LinkWhy">Reason (required)</label><input id="yf4LinkWhy" maxlength="120"></div></div><div class="yf4-acts"><button class="btn" data-yf4="link">Link re-hire record</button></div>':'<div class="yf4-muted">Your role cannot edit crew records.</div>')
 +'<h4>Duplicate profile merge</h4><div class="yf4-muted">Merge a duplicate into the surviving record. Linked assignments, training, evidence, proposals, tasks and delegations move to the survivor. The duplicate record is kept, inactive, with its merge stamp.</div>'+(adm?'<div class="yf4-f"><div><label for="yf4Prim">Surviving record</label><select id="yf4Prim">'+opts(act.length?act:cl)+'</select></div><div><label for="yf4Dup">Duplicate record</label><select id="yf4Dup">'+opts(cl)+'</select></div><div><label for="yf4MergeWhy">Reason (required)</label><input id="yf4MergeWhy" maxlength="120"></div></div><div class="yf4-acts"><button class="btn" data-yf4="merge">Merge duplicate into survivor</button></div>':'<div class="yf4-muted">Administrator only.</div>')
 +'<h4>Role delegation</h4>'+(adm?'<div class="yf4-f"><div><label for="yf4DFrom">Principal (delegating)</label><select id="yf4DFrom">'+opts(act.length?act:cl)+'</select></div><div><label for="yf4DTo">Delegate (acting)</label><select id="yf4DTo">'+opts(cl)+'</select></div><div><label for="yf4DRole">Role</label><select id="yf4DRole">'+dopt(ROLES,'Instructor')+'</select></div><div><label for="yf4DStart">Valid from</label><input type="date" id="yf4DStart" value="'+today()+'"></div><div><label for="yf4DEnd">Valid to</label><input type="date" id="yf4DEnd" value="'+today()+'"></div><div><label for="yf4DRef">Authority order reference (required)</label><input id="yf4DRef" maxlength="120"></div></div><div class="yf4-acts"><button class="btn" data-yf4="addDeleg">Add delegation</button></div>':'<div class="yf4-muted">Administrator only.</div>')
 +(ds.length?'<div style="overflow-x:auto"><table><tr><th>Principal</th><th>Delegate</th><th>Role</th><th>From</th><th>To</th><th>Reference</th><th>Status</th><th></th></tr>'+ds.map(d=>{const f=crewById(d.from_crew_id),t=crewById(d.to_crew_id);return'<tr><td>'+esc(f?f.name+' ('+f.staffId+')':d.from_crew_id)+'</td><td>'+esc(t?t.name+' ('+t.staffId+')':d.to_crew_id)+'</td><td>'+esc(d.role)+'</td><td>'+esc(d.valid_from||'')+'</td><td>'+esc(d.valid_to||'')+'</td><td>'+esc(d.authority_ref||'')+'</td><td>'+esc(d.status||'ACTIVE')+'</td><td>'+(adm&&d.status!=='ENDED'?'<button class="btn" data-yf4="endDeleg" data-id="'+esc(d.id)+'">End</button>':'')+'</td></tr>'}).join('')+'</table></div>':'<div class="yf4-muted">No delegations recorded.</div>')
 +'</div>'}
const val=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
function msg(ok,text){const m=document.getElementById('yf4Msg');if(m)m.innerHTML='<div class="'+(ok?'yf4-msg':'yf4-err')+'" role="status">'+esc(text)+'</div>'}
function paint(){const pane=document.getElementById('tab-settings');if(!pane)return;let old=document.getElementById('yf4Card');if(old)old.remove();const w=document.createElement('div');w.id='yf4Card';const keep=document.getElementById('yf4Msg')&&document.getElementById('yf4Msg').innerHTML;w.innerHTML=cardHtml();pane.appendChild(w);if(keep){const m=document.getElementById('yf4Msg');if(m)m.innerHTML=keep}}
document.addEventListener('yptrms:tab',e=>{if(e.detail==='settings')setTimeout(paint,380)});
document.addEventListener('yptrms:login',()=>{setTimeout(applyRanks,40);setTimeout(paint,1100)});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#yf4Card [data-yf4]');if(!b)return;const a=b.dataset.yf4;
 if(a==='editRank'){const r=savedRanks().find(x=>x.code===b.dataset.code);if(!r)return;document.getElementById('yf4ROrig').value=r.code;document.getElementById('yf4RCode').value=r.code;document.getElementById('yf4RName').value=r.name;document.getElementById('yf4RGroup').value=r.group;return}
 if(a==='clearRank'){['yf4ROrig','yf4RCode','yf4RName'].forEach(i=>document.getElementById(i).value='');document.getElementById('yf4RGroup').value='Flight';return}
 if(a==='saveRank'){const r=saveRank({code:val('yf4RCode'),name:val('yf4RName'),group:val('yf4RGroup'),original:val('yf4ROrig')});msg(r.ok,r.ok?'Rank stored. Crew forms, courses and assignments now use it.':(r.errors||['Not allowed']).join('. '));if(r.ok)paint();return}
 if(a==='removeRank'){if(window.YDS&&YDS.confirm){const ok=await YDS.confirm('The rank is removed from the configured list. Crew records are not changed.',{title:'Remove this rank?',confirmLabel:'Remove rank',danger:true});if(!ok)return}const r=removeRank(b.dataset.code);msg(r.ok,r.ok?'Rank removed.':(r.errors||['Not allowed']).join('. '));if(r.ok)paint();return}
 if(a==='link'){const r=YCrew.linkPrior(val('yf4New'),val('yf4Prior'),val('yf4LinkWhy'));msg(r.ok,r.ok?'Re-hire link saved.':(r.errors||['Not allowed']).join('. '));if(r.ok)paint();return}
 if(a==='merge'){if(window.YDS&&YDS.confirm){const ok=await YDS.confirm('Linked records move to the survivor. The duplicate stays as an inactive record.',{title:'Merge duplicate crew record?',confirmLabel:'Merge',danger:true});if(!ok)return}
  const r=YCrew.mergeDuplicate(val('yf4Prim'),val('yf4Dup'),val('yf4MergeWhy'));msg(r.ok,r.ok?('Merged. Moved: '+JSON.stringify(r.moved)):(r.errors||['Not allowed']).join('. '));if(r.ok)paint();return}
 if(a==='addDeleg'){const r=YCrew.addDelegation({from_crew_id:val('yf4DFrom'),to_crew_id:val('yf4DTo'),role:val('yf4DRole'),valid_from:val('yf4DStart'),valid_to:val('yf4DEnd'),authority_ref:val('yf4DRef')});msg(r.ok,r.ok?'Delegation recorded.':(r.errors||['Not allowed']).join('. '));if(r.ok)paint();return}
 if(a==='endDeleg'){const r=YCrew.endDelegation(b.dataset.id,'ended from settings');msg(r.ok,r.ok?'Delegation ended.':(r.errors||['Not allowed']).join('. '));if(r.ok)paint();return}});
window.YCrewFull={emailTaken,linkPrior,mergeDuplicate,addDelegation,endDelegation,delegations,activeDelegations,extraIssues,paint,rankList:savedRanks,saveRank,removeRank,applyRanks};
})();
