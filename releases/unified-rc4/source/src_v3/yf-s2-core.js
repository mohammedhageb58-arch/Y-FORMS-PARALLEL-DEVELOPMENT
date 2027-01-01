/* Y-FORMS 5B-S2 core: shared data layer (YData), migration v1->v2 with snapshot/rollback (YMig), sync guards, AI provider registry (YAI). Additive; legacy code untouched except 4 marked hooks (S2-HOOK). No credentials in this file. */
(()=>{if(window.YData)return;
const LS=window.localStorage,S=()=>window.Store,NOW=()=>new Date().toISOString();
const NEW=['departments','rules','programmes','reqInstances','evidence','qualStates','restrictions','formTemplates','formRevisions','orgConfig','history','migrations'];
const APPEND=['history','migrations'],OFFICIAL=['rules','programmes','reqInstances','evidence','qualStates','restrictions','formTemplates','formRevisions','orgConfig'];
const uid=()=>'x'+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
/* sync SHA-256 (hash chain + checksums) */
const sha=(()=>{const K=[];for(let i=2,n=0;n<64;i++){let p=1;for(let j=2;j*j<=i;j++)if(i%j==0){p=0;break}if(p){K[n++]=(Math.pow(i,1/3)%1)*4294967296|0}}
 return s=>{s=unescape(encodeURIComponent(String(s)));const H=[];for(let i=2,n=0;n<8;i++){let p=1;for(let j=2;j*j<=i;j++)if(i%j==0){p=0;break}if(p)H[n++]=(Math.sqrt(i)%1)*4294967296|0}
 const w=[],l=s.length*8;for(let i=0;i<s.length;i++)w[i>>2]|=s.charCodeAt(i)<<(24-(i%4)*8);w[l>>5]|=0x80<<(24-l%32);w[(((l+64)>>9)<<4)+15]=l;
 for(let o=0;o<w.length;o+=16){const a=H.slice(),x=[];for(let i=0;i<64;i++){if(i<16)x[i]=w[o+i]|0;else{const g=x[i-15],h=x[i-2];x[i]=(x[i-16]+((g>>>7|g<<25)^(g>>>18|g<<14)^(g>>>3))+x[i-7]+((h>>>17|h<<15)^(h>>>19|h<<13)^(h>>>10)))|0}
 const e=a[4],t1=(a[7]+((e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7))+((e&a[5])^(~e&a[6]))+K[i]+x[i])|0,A=a[0],t2=(((A>>>2|A<<30)^(A>>>13|A<<19)^(A>>>22|A<<10))+((A&a[1])^(A&a[2])^(a[1]&a[2])))|0;a.pop();a.unshift((t1+t2)|0);a[4]=(a[4]+t1)|0}
 for(let i=0;i<8;i++)H[i]=(H[i]+a[i])|0}return H.map(v=>('00000000'+(v>>>0).toString(16)).slice(-8)).join('')}})();
const who=()=>{try{const u=window.YPTRMS.STATE.session;return u?{id:u.id,name:u.name,role:u.role}:{id:'-',name:'System',role:'-'}}catch(e){return{id:'-',name:'System',role:'-'}}};
const isAdmin=()=>{try{return !!window.YAccess&&YAccess.roleKey(who().role)==='admin'}catch(e){return false}};
const dbo=()=>{try{return S()._db()}catch(e){return null}};
let deferN=0,deferDirty=false;const persist=()=>{if(deferN){deferDirty=true;return}try{S()._persist()}catch(e){}};
function batch(fn){deferN++;try{return fn()}finally{deferN--;if(!deferN&&deferDirty){deferDirty=false;persist()}}}
const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,c)=>(a[c]=v[c],a),{}):v);
/* ---------- append-only history with hash chain ---------- */
/* S4-FIX DEF-002: entries with hv:2 hash EVERY field except hash/prevHash; older entries keep the original field set so existing chains still verify */
function hpay(e){if(e.hv===2){const c=Object.assign({},e);delete c.hash;delete c.prevHash;return stable(c)}return stable({id:e.id,ts:e.ts,kind:e.kind,actor:e.actor,collection:e.collection,recordId:e.recordId,before:e.before,after:e.after,approvedBy:e.approvedBy,evidenceRef:e.evidenceRef,note:e.note})}
function hAppend(kind,o){const d=dbo();if(!d)return null;const H=d.history||(d.history=[]),prev=H.length?H[H.length-1].hash:'GENESIS',a=who();
 const e=Object.assign({id:uid(),ts:NOW(),kind,actor:a.id,actorName:a.name,role:a.role},o||{},{hv:2,prevHash:prev});e.hash=sha(prev+'|'+hpay(e));H.push(e);persist();return e}
function hVerify(){const d=dbo(),H=(d&&d.history)||[];let prev=null,bad=[];const sorted=H.slice().sort((a,b)=>a.ts<b.ts?-1:a.ts>b.ts?1:0);
 /* chain is per-device order; merged histories from several devices are verified entry-by-entry (hash recomputed from its own prevHash) */
 const known=new Set(H.map(e=>e.hash));sorted.forEach(e=>{const h=sha(e.prevHash+'|'+hpay(e));if(h!==e.hash||(e.prevHash!=='GENESIS'&&!known.has(e.prevHash)))bad.push(e.id)});return{entries:H.length,tampered:bad}}
/* ---------- DAL for new collections ---------- */
function put(col,rec,opt){opt=opt||{};if(!NEW.includes(col)||APPEND.includes(col))throw new Error('YData.put: not a writable collection: '+col);
 if(OFFICIAL.includes(col)&&opt.adminOnly!==false&&!isAdmin()&&!opt.allow)throw Object.assign(new Error('Administrator permission required'),{code:'DENIED'});
 const d=dbo(),L=d[col]||(d[col]=[]),a=who();let cur=rec.id?L.find(x=>x.id===rec.id):null,before=cur?JSON.parse(JSON.stringify(cur)):null;
 if(cur){Object.assign(cur,rec,{rev:(cur.rev||1)+1,updatedAt:NOW(),updatedBy:a.id})}else{cur=Object.assign({id:uid(),rev:1,createdAt:NOW(),createdBy:a.id,updatedAt:NOW(),updatedBy:a.id},rec);L.push(cur)}
 if(OFFICIAL.includes(col))hAppend(before?'UPDATE':'CREATE',{collection:col,recordId:cur.id,before:before&&{rev:before.rev,sha:sha(stable(before))},after:{rev:cur.rev,sha:sha(stable(cur))},note:opt.note||''});else persist();return cur}
function tomb(col,id,reason){const d=dbo(),r=(d[col]||[]).find(x=>x.id===id);if(!r)return null;if(OFFICIAL.includes(col)&&!isAdmin())throw Object.assign(new Error('Administrator permission required'),{code:'DENIED'});
 r.deletedAt=NOW();r.rev=(r.rev||1)+1;r.updatedAt=r.deletedAt;hAppend('TOMBSTONE',{collection:col,recordId:id,note:reason||''});return r}
const live=col=>((dbo()||{})[col]||[]).filter(x=>!x.deletedAt&&!((col==='assignments'||col==='trainingRecords')&&x.superseded_by));/* S4-FIX DEF-015: superseded crew-record versions stay stored but are not current (rule versions keep their own superseded_by semantics) */
/* subject_ref read-time adapter for legacy tasks (never writes) */
function subjectOf(t){if(t&&t.subject_ref&&t.subject_ref.kind)return t.subject_ref;const crewIds=[t.crewId,t.linkedCrewId].concat(t.crewIds||[],t.memberIds||[]).filter(Boolean);
 if(t&&t.parentType==='crew'&&t.parentId)return{kind:'CREW',id:String(t.parentId),inferred:true};if(crewIds.length===1)return{kind:'CREW',id:String(crewIds[0]),inferred:true};
 if(t&&(t.parentType==='department'))return{kind:'DEPARTMENT',id:String(t.parentId||t.department||''),inferred:true};
 if(t&&t.department&&!crewIds.length&&t.parentType!=='session'&&t.parentType!=='crew')return{kind:'DEPARTMENT',id:String(t.department),inferred:true,ambiguous:true};
 return{kind:'UNSPECIFIED',id:'',inferred:true}}
/* ---------- remote merge (hook for applyCloudPayload) ---------- */
function newer(a,b){const ra=a.rev||1,rb=b.rev||1;return ra!==rb?ra>rb:(a.updatedAt||a.ts||'')>=(b.updatedAt||b.ts||'')}
/* S4-FIX DEF-001: higher revision wins; equal revision with different content keeps LOCAL and quarantines the remote copy in syncConflicts (never silently overwritten). */
function unionById(L,R,col){const m=new Map();(L||[]).forEach(x=>m.set(x.id,x));let conf=0;const q=[];(R||[]).forEach(x=>{const c=m.get(x.id);if(!c)m.set(x.id,x);else if(c!==x){const rc=c.rev||1,rx=x.rev||1;if(rc===rx){if(stable(c)!==stable(x)){conf++;q.push({id:uid(),collection:col,recordId:x.id,at:NOW(),remote:x,note:'equal revision, different content; local kept'})}}else if(rx>rc)m.set(x.id,x)}});return{list:[...m.values()],conf,q}}
/* crew is a legacy collection without revisions: a remote copy never silently re-activates a locally suspended/inactive member. Records that exist only locally are NOT merged (a first pull onto a seeded device must not mix demo crew into real data); this stays a documented limitation. */
/* S4-FIX WP-B: local-only crew are never silently dropped. Live update: unpushed local additions are kept. First pull: held for administrator review
   (YFORMS_SYNC_REVIEW), exact Staff-ID matches are flagged as possible duplicates and never merged automatically. */
const sidN=v=>String(v==null?'':v).replace(/[\s\-_.\/]+/g,'').toUpperCase();
function mergeCrew(L,R,out,initial){const m=new Map();let k=0;(R||[]).forEach(x=>m.set(x&&typeof x==='object'&&x.id!=null?x.id:'\u0000'+(k++),x));const q=[],rev=[];
 const bySid=new Map();(R||[]).forEach(x=>{if(x&&typeof x==='object'&&x.staffId!=null&&sidN(x.staffId))bySid.set(sidN(x.staffId),x)});
 (L||[]).forEach(c=>{if(!c||typeof c!=='object'||c.id==null)return;const x=m.get(c.id);
  if(!x){const dup=c.staffId!=null&&sidN(c.staffId)?bySid.get(sidN(c.staffId)):null;
   if(dup)rev.push({id:uid(),kind:'DUPLICATE',crew:c,matchId:dup.id,matchName:dup.name,at:NOW()});
   else if(initial)rev.push({id:uid(),kind:'LOCAL_ONLY',crew:c,at:NOW()});
   else m.set(c.id,c)}
  else if(c.status&&x.status&&c.status!==x.status&&c.status!=='Active'&&x.status==='Active'){m.set(c.id,Object.assign({},x,{status:c.status,reason:c.reason}));q.push({id:uid(),collection:'crew',recordId:c.id,at:NOW(),remote:{status:x.status},note:'remote copy would re-activate a locally non-active crew member; local status kept'})}});
 return{list:[...m.values()],q,rev}}
function queueReview(rev,ldb,initial){if(!rev||!rev.length)return;try{let cur={items:[]};try{cur=JSON.parse(LS.getItem('YFORMS_SYNC_REVIEW'))||cur}catch(e){}
  rev.forEach(r=>{if(!cur.items.some(x=>x.crew&&x.crew.id===r.crew.id&&!x.resolved))cur.items.push(r)});LS.setItem('YFORMS_SYNC_REVIEW',JSON.stringify(cur));
  if(initial)try{LS.setItem('YFORMS_RECOVERY_FIRSTSYNC_'+Date.now(),JSON.stringify({at:NOW(),note:'local state before the first cloud pull was applied',db:ldb}))}catch(e){}
  try{setTimeout(()=>document.dispatchEvent(new CustomEvent('yforms:sync-review')),0)}catch(e){}}catch(e){}}
let __initial=false;
function mergeRemote(ldb,rdb){const out=Object.assign({},ldb||{},rdb||{});let conf=0;const Q=((ldb&&ldb.syncConflicts)||[]).slice();
 NEW.forEach(k=>{if(k==='syncConflicts')return;if(!(ldb&&ldb[k])&&!(rdb&&rdb[k]))return;const u=unionById(ldb&&ldb[k],rdb&&rdb[k],k);let L=u.list;if(APPEND.includes(k))L.sort((a,b)=>(a.ts||a.at||'')<(b.ts||b.at||'')?-1:1);out[k]=L;conf+=u.conf;u.q.forEach(x=>Q.push(x))});
 if(ldb&&ldb.crew&&rdb&&rdb.crew){const c=mergeCrew(ldb.crew,rdb.crew,null,__initial);out.crew=c.list;conf+=c.q.length;c.q.forEach(x=>Q.push(x));queueReview(c.rev,ldb,__initial);__initial=false;if(c.rev.length)try{hAppendTo(out,'SYNC_REVIEW',{note:c.rev.length+' local-only crew record(s) held for administrator review (first-sync reconciliation); a recovery copy was stored'})}catch(e){}}
 (((rdb&&rdb.syncConflicts)||[])).forEach(x=>{if(!Q.some(y=>y.id===x.id))Q.push(x)});if(Q.length)out.syncConflicts=Q.slice(-200);
 __initial=false;out.v=Math.max((ldb&&ldb.v)||1,(rdb&&rdb.v)||1);if(conf)try{hAppendTo(out,'SYNC_CONFLICT',{note:conf+' conflict(s): remote copies were quarantined in syncConflicts; local versions kept'})}catch(e){}return out}
function hAppendTo(db,kind,o){const H=db.history||(db.history=[]),prev=H.length?H[H.length-1].hash:'GENESIS',e=Object.assign({id:uid(),ts:NOW(),kind,actor:'-',actorName:'System',role:'-'},o,{hv:2,prevHash:prev});e.hash=sha(prev+'|'+hpay(e));H.push(e)}
function keepPreApply(reason){try{const raw=LS.getItem('YPTRMS_V1');if(!raw)return;const k='YFORMS_PREAPPLY';const prev=LS.getItem(k);if(prev&&JSON.parse(prev).raw===raw)return;LS.setItem(k,JSON.stringify({at:NOW(),reason,raw}))}catch(e){try{LS.removeItem('YFORMS_PREAPPLY')}catch(_){}}}
function acceptRemote(ldb,rdb,isInitial){__initial=!!isInitial;const lv=(ldb&&ldb.v)||1,rv=(rdb&&rdb.v)||1;
 if(rv<lv){try{hAppend('REMOTE_OLDER_IGNORED',{note:'remote schema v'+rv+' < local v'+lv+'; remote state not applied'})}catch(e){}return false}
 keepPreApply(isInitial?'initial cloud pull':'live cloud update');return true}
async function pushAllowed(url,raw,lastSeenTs){const base=String(url).replace(/\.json$/,'');
 try{if(navigator.onLine===false)return{ok:false,reason:'offline'};
  const j=async p=>{const r=await fetch(base+p+'.json',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
  const [ts,sv]=await Promise.all([j('/ts'),j('/schemaV')]),mine=(raw&&raw.db&&raw.db.v)||1;
  if(sv!=null&&Number(sv)>mine)return{ok:false,reason:'cloud schema v'+sv+' is newer than this device (v'+mine+'); update this device'};
  if(ts!=null&&Number(ts)>Number(lastSeenTs||0))return{ok:false,reason:'cloud holds newer data than this device has seen',pull:true};
  return{ok:true}}catch(e){return{ok:false,reason:'cloud state could not be checked ('+(e&&e.message||e)+')'}}}
/* ---------- migration v1 -> v2 ---------- */
const SNAP='YFORMS_MIGRATION_SNAPSHOT_';
const snaps=()=>{const o=[];for(let i=0;i<LS.length;i++){const k=LS.key(i);if(k&&k.indexOf(SNAP)===0)o.push(k)}return o.sort()};
const legacyKeys=db=>Object.keys(db).filter(k=>!NEW.includes(k)&&k!=='v');
const sums=db=>{const o={};legacyKeys(db).forEach(k=>o[k]={n:Array.isArray(db[k])?db[k].length:null,h:sha(stable(db[k]))});return o};
function migrate(){const st=S();if(!st||!st._db)return{status:'NO_STORE'};const db=st._db();if(!db)return{status:'NO_DB'};
 const led=(db.migrations||[]).find(m=>m.id==='MIG-0001'&&m.status==='APPLIED');if((db.v||1)>=2&&led)return{status:'ALREADY_APPLIED',ledger:led.id};
 const raw=LS.getItem('YPTRMS_V1')||'',ts=NOW().replace(/[-:.TZ]/g,'').slice(0,14),key=SNAP+ts;
 try{LS.setItem(key,raw);if(LS.getItem(key)!==raw)throw new Error('read-back mismatch')}catch(e){try{LS.removeItem(key)}catch(_){}return{status:'ABORTED',reason:'snapshot could not be stored (storage full?): '+(e&&e.message||e)}}
 snaps().slice(0,-2).forEach(k=>LS.removeItem(k));
 const before=sums(db),authBefore=stable((JSON.parse(raw||'{}')).auth||{});
 let clone;try{clone=JSON.parse(JSON.stringify(db));
  NEW.forEach(k=>{if(!Array.isArray(clone[k]))clone[k]=[]});
  const seen=new Set((clone.departments||[]).map(d=>d.id));(clone.contacts||[]).forEach(c=>{const n=String(c.dept||'').trim();if(!n)return;const id='dept-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(seen.has(id))return;seen.add(id);clone.departments.push({id,name:n,active:true,rev:1,createdAt:NOW(),updatedAt:NOW(),createdBy:'migration',source:'contacts.dept'})});
  if(!clone.orgConfig.length)clone.orgConfig.push({id:'org',rev:1,createdAt:NOW(),updatedAt:NOW(),createdBy:'migration',identity:{},roles:{},settings:{},externalProviders:[]});
  const after=sums(clone);const bad=Object.keys(before).filter(k=>before[k].h!==after[k].h);if(bad.length)throw new Error('legacy collections changed during migration: '+bad.join(','))}
 catch(e){return{status:'ABORTED',reason:String(e&&e.message||e),snapshot:key}}
 NEW.forEach(k=>{if(!Array.isArray(db[k]))db[k]=clone[k]});db.v=2;
 const rep={id:'MIG-0001',from:1,to:2,at:NOW(),actor:who().id,status:'APPLIED',snapshot:key,snapshotSha:sha(raw),legacyCounts:Object.fromEntries(Object.entries(before).map(([k,v])=>[k,v.n])),newCollections:NEW,departmentsSeeded:clone.departments.length};
 db.migrations.push(Object.assign({ts:rep.at},rep));hAppend('MIGRATION',{note:'v1->v2 applied; snapshot '+key,after:{v:2}});persist();
 /* post-verify against persisted state; auto-rollback on mismatch */
 try{const p=JSON.parse(LS.getItem('YPTRMS_V1')),a2=sums(p.db),bad=Object.keys(before).filter(k=>!a2[k]||before[k].h!==a2[k].h);if(bad.length||stable(p.auth||{})!==authBefore)throw new Error('post-migration verification failed: '+(bad.join(',')||'auth map'));rep.verified=true;return{status:'APPLIED',report:rep}}
 catch(e){rollback(key,true);return{status:'ROLLED_BACK',reason:String(e&&e.message||e),snapshot:key}}}
function rollback(key,noReload){const raw=LS.getItem(key);if(raw==null)return{status:'NO_SNAPSHOT'};try{const cur=LS.getItem('YPTRMS_V1');if(cur)LS.setItem('YFORMS_RECOVERY_'+NOW().replace(/[-:.TZ]/g,'').slice(0,14),cur)}catch(e){}
 LS.setItem('YPTRMS_V1',raw);if(!noReload)setTimeout(()=>location.reload(),50);return{status:'RESTORED',snapshot:key}}
function snapshotFile(key){const raw=LS.getItem(key||snaps().slice(-1)[0]);if(!raw)return null;const b=new Blob([raw],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='Y-FORMS-snapshot-'+(key||'').replace(SNAP,'')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},500);return true}
window.YData={v:2,NEW,sha,stable,batch,put,tomb,live,history:{append:hAppend,verify:hVerify,list:()=>((dbo()||{}).history||[]).slice()},subjectOf,mergeRemote,acceptRemote,pushAllowed,isAdmin,who};
window.YMig={run:migrate,rollback,snapshots:snaps,downloadSnapshot:snapshotFile,status:()=>{const d=dbo();return{v:d&&d.v,ledger:(d&&d.migrations||[]).map(m=>({id:m.id,status:m.status,at:m.at,snapshot:m.snapshot})),snapshots:snaps()}}};
/* ---------- exposed-key purge (hash-matched; no key material kept) ---------- */
window.YExposed=window.YExposed||{hashes:[]};
function purgeExposed(){const H=new Set(window.YExposed.hashes),n=v=>String(v==null?'':v).replace(/[\s"'`]/g,'');let c=0;if(!H.size)return 0;
 try{const k=JSON.parse(LS.getItem('YFORMS_KEYS')||'{}');let ch=0;Object.keys(k).forEach(s=>{if(k[s]&&H.has(sha(n(k[s])))){k[s]='';ch=1;c++}});if(ch)LS.setItem('YFORMS_KEYS',JSON.stringify(k))}catch(e){}
 try{const a=JSON.parse(LS.getItem('YFORMS_AI')||'null');if(a&&a.key&&H.has(sha(n(a.key)))){a.key='';LS.setItem('YFORMS_AI',JSON.stringify(a));c++}}catch(e){}
 try{const p=JSON.parse(LS.getItem('YPTRMS_V1')||'null');if(p&&p.gemini&&H.has(sha(n(p.gemini)))){p.gemini='';LS.setItem('YPTRMS_V1',JSON.stringify(p));c++}}catch(e){}return c}
window.YExposed.purge=purgeExposed;
/* ---------- boot ---------- */
function boot(){try{const n=purgeExposed();if(n)window.__yfPurged=n}catch(e){}
 try{const r=migrate();window.__yfMig=r;if(r.status==='ABORTED'||r.status==='ROLLED_BACK')console.error('[Y-FORMS S2] migration',r.status,r.reason)}catch(e){console.error('[Y-FORMS S2] migration error',e);window.__yfMig={status:'ERROR',reason:String(e&&e.message||e)}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else setTimeout(boot,0);
})();
