/* Y-FORMS WP-B: first-sync reconciliation review. Local-only crew records found at the first cloud pull are held (never merged automatically)
   and an administrator decides per record. A recovery copy of the pre-pull local state is stored by the core (YFORMS_RECOVERY_FIRSTSYNC_*). */
(function(){
if(window.YSyncReview)return;
const KEY='YFORMS_SYNC_REVIEW';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{items:[]}}catch(e){return{items:[]}}};
const save=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
const pending=()=>load().items.filter(i=>!i.resolved);
const adm=()=>{try{return !!YData.isAdmin()}catch(e){return false}};
/* DEF-WPB-AUTH-01: application-level guard (browser-only control, not server security) */
function mark(id,how){if(!adm())return false;const o=load();const it=o.items.find(x=>x.id===id);if(it){it.resolved=how;it.resolvedAt=new Date().toISOString();try{it.resolvedBy=YData.who().id}catch(e){}}save(o)}
function addLocal(item){if(!adm())return{ok:false,msg:'Administrator permission is required.'};const c=item.crew;const db=Store._db();
 if(db.crew.some(x=>x.id===c.id))return{ok:false,msg:'Already present'};
 if(window.YCrew&&YCrew.staffIdTaken(c.staffId))return{ok:false,msg:'Staff ID '+c.staffId+' already exists in the shared data'};
 db.crew.push(Object.assign({},c));try{Store.update('crew',c.id,{});Store.log('crew','SYNC REVIEW ADDED',null,c.name)}catch(e){}
 try{YData.history.append('SYNC_REVIEW_ADD',{note:'local-only crew record added after administrator review',recordId:c.id})}catch(e){}return{ok:true}}
async function run(){const isAdm=(()=>{try{return YData.isAdmin()}catch(e){return false}})();const list=pending();if(!list.length||running)return{shown:0,admin:isAdm};
 if(!isAdm){try{YPTRMS.toast(list.length+' local record(s) wait for administrator review after cloud sync')}catch(e){}return{shown:0,admin:false}}
 running=true;let n=0;try{for(const it of list){const c=it.crew;if(it.kind==='LOCAL_ONLY')n++;
  if(it.kind==='LOCAL_ONLY'){const refs=window.YCrew?YCrew.refsOf(c.id).total:0;
   const r=await YDS.dialog({title:'Crew member found only on this device',message:c.name+' (Staff ID '+c.staffId+', '+(c.fleet||'no fleet')+') exists on this device but not in the cloud data.'+(refs?'\nIt has '+refs+' linked record(s), so it cannot be discarded.':'')+'\nNothing is changed until you choose.',confirmLabel:'Add to shared data',cancelLabel:'Decide later',third:refs?null:'Discard'});
   if(r.ok){const a=addLocal(it);if(a.ok)mark(it.id,'ADDED');else await YDS.alert(a.msg)}else if(r.value==='third')mark(it.id,'DISCARDED')}
  }
  const dups=pending().filter(x=>x.kind==='DUPLICATE');if(dups.length){n++;const r=await YDS.dialog({title:'Duplicate crew records not merged',message:dups.length+' crew record(s) on this device have the same Staff ID as a record in the cloud data ('+dups.slice(0,5).map(x=>x.crew.name+' / '+x.crew.staffId).join('; ')+(dups.length>5?'; …':'')+'). They were not merged; the cloud records are in use. A recovery copy of this device\'s previous data is stored on this device.',confirmLabel:'Keep cloud records',cancelLabel:'Decide later'});if(r.ok)dups.forEach(x=>mark(x.id,'KEPT_CLOUD'))}
 }finally{running=false}
 return{shown:n,admin:true}}
let running=false;
document.addEventListener('yforms:sync-review',()=>setTimeout(run,1200));
document.addEventListener('yptrms:login',()=>setTimeout(run,2500));
window.YSyncReview={pending,run,load,mark,addLocal};
})();
