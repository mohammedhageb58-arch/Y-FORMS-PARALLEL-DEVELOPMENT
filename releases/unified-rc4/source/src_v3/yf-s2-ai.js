/* Y-FORMS 5B-S2 AI provider registry (YAI). Direct browser integration. Keys live only in the local vault (YFORMS_KEYS, never synced); this config holds slot references, never keys. */
(()=>{if(window.YAI)return;
const LS=window.localStorage,CK='YFORMS_AIPROV',MK='YFORMS_AIMON',KK='YFORMS_KEYS';
const KINDS=['GOOGLE_GEMINI','OPENROUTER','XAI_GROK','OPENAI_COMPATIBLE','CUSTOM'],ROLES=['APPLICATION_ORCHESTRATOR','PATCH_TOOL','ASSISTANT','TASK_GENERATOR_EXPLAIN'],ENVS=['DEVELOPMENT','TEST','PRODUCTION'];
const DEFAULT=()=>({schema_version:'1.0',providers:[
 {provider_id:'GEMINI',kind:'GOOGLE_GEMINI',endpoint:'https://generativelanguage.googleapis.com/v1beta',enabled:true,configurations:[]},
 {provider_id:'OPENROUTER',kind:'OPENROUTER',endpoint:'https://openrouter.ai/api/v1',enabled:true,configurations:[]},
 {provider_id:'XAI',kind:'XAI_GROK',endpoint:'https://api.x.ai/v1',enabled:true,configurations:[]}],
 profiles:[],active_policy:{fallback_mode:'NONE',on_all_unavailable:'DEGRADE_TO_DETERMINISTIC'},monitoring:{count_requests:true,count_failures:true,record_last_error_class:true,record_provider_reported_usage:true}});
const J=(k,d)=>{try{const v=JSON.parse(LS.getItem(k));return v==null?d:v}catch(e){return d}};
const isAdmin=()=>!!(window.YData&&YData.isAdmin());
function validate(c){const e=[],P=(m)=>e.push(m);if(!c||typeof c!=='object')return['config must be an object'];
 if(c.schema_version!=='1.0')P('schema_version must be "1.0"');
 const ids=new Set(),cfgs=new Map();
 (Array.isArray(c.providers)?c.providers:(P('providers must be an array'),[])).forEach((p,i)=>{const w='providers['+i+']';
  if(!p||!/^[A-Z0-9_.-]+$/.test(p.provider_id||''))P(w+'.provider_id invalid');else{if(ids.has(p.provider_id))P(w+' duplicate provider_id');ids.add(p.provider_id)}
  if(!KINDS.includes(p&&p.kind))P(w+'.kind invalid');if(!/^https:\/\//.test((p&&p.endpoint)||''))P(w+'.endpoint must start with https://');
  if(!Array.isArray(p&&p.configurations))P(w+'.configurations must be an array');else p.configurations.forEach((g,j)=>{const x=w+'.configurations['+j+']';
   Object.keys(g||{}).forEach(k=>{if(!['config_id','label','model_id','key_slot_ref','environment','timeout_ms','retries','retry_backoff_ms','enabled'].includes(k))P(x+'.'+k+' not allowed (keys are never stored in configuration)')});
   if(!g||!g.config_id)P(x+'.config_id required');if(!g||!String(g.model_id||'').trim())P(x+'.model_id required');if(!/^SLOT\.[A-Z0-9_.-]+$/.test((g&&g.key_slot_ref)||''))P(x+'.key_slot_ref must be a slot reference like SLOT.NAME');
   if(!ENVS.includes(g&&g.environment))P(x+'.environment invalid');if(g&&g.timeout_ms!=null&&!(g.timeout_ms>=1000))P(x+'.timeout_ms >= 1000');if(g&&g.retries!=null&&!(g.retries>=0&&g.retries<=5))P(x+'.retries 0..5');
   if(g&&g.config_id){const key=p.provider_id+'/'+g.config_id;if(cfgs.has(key))P(x+' duplicate config_id');cfgs.set(key,g)}})});
 (Array.isArray(c.profiles)?c.profiles:(P('profiles must be an array'),[])).forEach((r,i)=>{if(!ROLES.includes(r.role))P('profiles['+i+'].role invalid');if(!cfgs.has(r.provider_id+'/'+r.config_id))P('profiles['+i+'] refers to an unknown provider/config')});
 const ap=c.active_policy||{};if(!['NONE','EXPLICIT_ORDERED_LIST'].includes(ap.fallback_mode))P('active_policy.fallback_mode invalid');
 if(ap.fallback_mode==='EXPLICIT_ORDERED_LIST'){if(!Array.isArray(ap.fallback_order)||!ap.fallback_order.length)P('fallback_order required for EXPLICIT_ORDERED_LIST');else ap.fallback_order.forEach(x=>{if(![...cfgs.keys()].some(k=>k.split('/')[1]===x))P('fallback_order refers to unknown config '+x)})}
 const s=JSON.stringify(c);if(/(AIza[0-9A-Za-z_-]{20,}|AQ\.[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|xai-[A-Za-z0-9]{20,})/.test(s))P('configuration appears to contain a key; keys belong in the vault only');return e}
const get=()=>J(CK,null)||DEFAULT();
function save(c){if(!isAdmin())return{ok:false,errors:['Administrator permission required']};const e=validate(c);if(e.length)return{ok:false,errors:e};LS.setItem(CK,JSON.stringify(c));
 try{window.YData.history.append('AI_CONFIG_CHANGED',{note:'providers='+c.providers.length+' profiles='+c.profiles.length+' fallback='+c.active_policy.fallback_mode})}catch(_){}return{ok:true}}
const mon=()=>J(MK,{});const monSave=m=>{try{LS.setItem(MK,JSON.stringify(m))}catch(e){}};
function bump(id,f){const m=mon(),x=m[id]||(m[id]={requests:0,failures:0,last_error_class:null,last_success_at:null,provider_usage:null});f(x);monSave(m)}
const slotKey=ref=>{const k=J(KK,{}),v=k[ref];return v?String(v).replace(/[\s"'`]/g,''):''};
function resolve(role,cfg){cfg=cfg||get();const pr=(cfg.profiles||[]).find(p=>p.role===role);if(!pr)return null;return pick(cfg,pr.provider_id,pr.config_id)}
function pick(cfg,pid,cid){const p=(cfg.providers||[]).find(x=>x.provider_id===pid),g=p&&(p.configurations||[]).find(x=>x.config_id===cid);return p&&g?{provider:p,config:g}:null}
function classify(status,err){if(err&&err.name==='AbortError')return'TIMEOUT';if(err&&!status)return'NETWORK';if(status===401||status===403)return'AUTH';if(status===429)return'RATE_LIMIT';if(status===402)return'QUOTA';if(status>=500)return'SERVER';if(status>=400)return'BAD_REQUEST';return'BAD_RESPONSE'}
function build(p,g,prompt,key){const base=p.endpoint.replace(/\/$/,'');
 if(p.kind==='GOOGLE_GEMINI')return{url:base+'/models/'+encodeURIComponent(g.model_id)+':generateContent',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:{contents:[{role:'user',parts:[{text:prompt}]}]},text:j=>j&&j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts.map(x=>x.text||'').join(''),usage:j=>j&&j.usageMetadata||null};
 return{url:base+'/chat/completions',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:{model:g.model_id,messages:[{role:'user',content:prompt}]},text:j=>j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content,usage:j=>j&&j.usage||null}}
async function once(pr,prompt){const {provider:p,config:g}=pr,id=p.provider_id+'/'+g.config_id,key=slotKey(g.key_slot_ref);
 if(p.enabled===false||g.enabled===false)return{ok:false,cls:'DISABLED',id};if(!key)return{ok:false,cls:'NO_KEY',id};
 const r=build(p,g,prompt,key),tmo=g.timeout_ms||20000,max=1+(g.retries==null?1:g.retries);let last={ok:false,cls:'NETWORK',id};
 for(let a=0;a<max;a++){bump(id,x=>{x.requests++});const ac=new AbortController(),t=setTimeout(()=>ac.abort(),tmo);let st=0;
  try{const res=await fetch(r.url,{method:'POST',headers:r.headers,body:JSON.stringify(r.body),signal:ac.signal});st=res.status;clearTimeout(t);
   if(!res.ok)throw Object.assign(new Error('HTTP '+st),{status:st});const j=await res.json(),tx=r.text(j);if(!tx)throw Object.assign(new Error('empty response'),{status:200,bad:true});
   bump(id,x=>{x.last_success_at=new Date().toISOString();if(cfgMon().record_provider_reported_usage!==false)x.provider_usage=r.usage(j)});return{ok:true,text:tx,id,provider:p.provider_id,model:g.model_id,config_id:g.config_id}}
  catch(e){clearTimeout(t);const cls=e.bad?'BAD_RESPONSE':classify(e.status||st,e);bump(id,x=>{x.failures++;x.last_error_class=cls});last={ok:false,cls,id};if(['AUTH','QUOTA','BAD_REQUEST'].includes(cls))break;if(a<max-1)await new Promise(z=>setTimeout(z,g.retry_backoff_ms==null?300:g.retry_backoff_ms))}}
 return last}
const cfgMon=()=>get().monitoring||{};
/* explicit-policy only: no silent fallback */
async function call(role,prompt){const cfg=get(),pr=resolve(role,cfg);if(!pr)return{ok:false,error:'NO_PROFILE',message:'No provider configured for '+role+'. AI features are unavailable; deterministic features are unaffected.'};
 let r=await once(pr,prompt);if(r.ok)return r;
 const ap=cfg.active_policy||{};if(ap.fallback_mode==='EXPLICIT_ORDERED_LIST'){for(const cid of ap.fallback_order||[]){if(cid===pr.config.config_id)continue;let alt=null;for(const p of cfg.providers){const g=(p.configurations||[]).find(x=>x.config_id===cid);if(g){alt={provider:p,config:g};break}}if(!alt)continue;
   const r2=await once(alt,prompt);try{window.YData.history.append('AI_FALLBACK_USED',{note:r.id+' ('+r.cls+') -> '+r2.id+' '+(r2.ok?'ok':r2.cls)})}catch(_){}if(r2.ok)return Object.assign(r2,{fallback_from:r.id,notice:'Answered by '+r2.provider+'/'+r2.model+' after '+r.id+' failed ('+r.cls+')'});}}
 return{ok:false,error:r.cls,provider_config:r.id,message:'AI provider unavailable ('+r.cls+'). '+(ap.on_all_unavailable==='SHOW_UNAVAILABLE'?'':'Continuing with deterministic behaviour.')}}
const status=role=>{const pr=resolve(role);if(!pr)return{role,active:null,text:'AI: not configured'};const g=pr.config,m=mon()[pr.provider.provider_id+'/'+g.config_id]||{};return{role,active:{provider:pr.provider.provider_id,model:g.model_id,config:g.config_id,environment:g.environment},requests:m.requests||0,failures:m.failures||0,last_error_class:m.last_error_class||null,text:'AI: '+pr.provider.provider_id+' · '+g.model_id+' · '+g.environment}};
function setKey(ref,val){if(!isAdmin())return{ok:false,errors:['Administrator permission required']};if(!/^SLOT\.[A-Z0-9_.-]+$/.test(ref))return{ok:false,errors:['invalid slot reference']};const k=J(KK,{});k[ref]=String(val||'').replace(/[\s"'`]/g,'');LS.setItem(KK,JSON.stringify(k));try{YData.history.append('AI_KEY_SLOT_CHANGED',{note:ref+' (value not logged)'})}catch(_){}return{ok:true}}
window.YAI={KINDS,ROLES,DEFAULT,validate,get,save,resolve,call,status,setKey,hasKey:ref=>!!slotKey(ref),monitor:mon,resetMonitor:()=>LS.removeItem(MK)};
})();
