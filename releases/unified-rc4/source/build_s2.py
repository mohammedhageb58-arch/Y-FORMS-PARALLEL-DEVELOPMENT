#!/usr/bin/env python3
"""Reproducible S2 build: ported file (baseline + r26-r28 repairs) + 5 targeted hooks + core scripts. Asserts every anchor occurs exactly once."""
import re,hashlib,sys,json,os
import os as _o
R=_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__)))+'/'
t=open(R+'work/yforms_s2_ported.html',encoding='utf-8').read()
def sub(old,new,count=1):
    global t
    n=t.count(old)
    assert n==count,(n,old[:70])
    t=t.replace(old,new)
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
# 1. Store accessors
sub("get:c=>db()[c],find:(c","get:c=>db()[c],_db:()=>db(),_persist:()=>persistNow(),find:(c")
# 2. remove embedded key literals; record only hashes of exposed values (cannot reconstruct keys)
m=re.search(r"const SEED=\{([^}]*)\};",t); assert m
vals=re.findall(r"'([^']+)'",m.group(1)); H=sorted({sha(re.sub(r"[\s\"'`]",'',v)) for v in vals})
sub(m.group(0),"const SEED={gemini:'',gemini2:'',openrouter:'',openrouter2:''};/* S2: embedded key literals removed; exposed values are purged by hash (YExposed) */")
# 3. cloud hooks
sub("const local = JSON.parse(localStorage.getItem('YPTRMS_V1') || '{}');\n      if (!isInitial","const local = JSON.parse(localStorage.getItem('YPTRMS_V1') || '{}');\n      /* S2-HOOK 1: never apply an older-schema remote over newer local state */\n      if (window.YData && !YData.acceptRemote(local.db, payload.db, isInitial)) { localDirty = true; setTimeout(pushNow, 600); return; }\n      if (!isInitial")
sub("db: { ...(local.db || {}), ...payload.db },","db: window.YData ? YData.mergeRemote(local.db, payload.db) : { ...(local.db || {}), ...payload.db }, /* S2-HOOK 2 */")
sub("syncInMemoryDB(payload.db);","syncInMemoryDB(merged.db);")
sub("        const res = await fetch(FIREBASE_STATE_URL, {\n          method: 'PUT',","        /* S2-HOOK 3: do not overwrite newer or newer-schema cloud state */\n        const __g = window.YData ? await YData.pushAllowed(FIREBASE_STATE_URL, updatedRaw, lastSeenTs) : { ok: true };\n        if (!__g.ok) { localDirty = true; if (window.YPTRMS) window.YPTRMS.toast('Cloud save held: ' + __g.reason); if (__g.pull) { try { await pullInitialCloudState(true); } catch (e) {} setTimeout(pushNow, 1500); } break; }\n        const res = await fetch(FIREBASE_STATE_URL, {\n          method: 'PUT',")
sub("updated_by: who, ts })","updated_by: who, ts, schemaV: (updatedRaw.db && updatedRaw.db.v) || 1 })") # S2-HOOK 4
# 3b. S4 hooks (eight task views, On Hold); only in S4 builds
S4=os.environ.get('S4')=='1' or os.environ.get('CREW')=='1'
CREW=os.environ.get('CREW')=='1'
if S4:
    sub("function visible(){const me=U().id,l=tasks();l.forEach(bindSrc);\n",
        "function visible(){const me=U().id,l=tasks();l.forEach(bindSrc);\n /* S4-HOOK 1: Overdue / Today / Coming Next / On Hold views */\n if(V.f==='hold')return l.filter(t=>!t.done&&t.status==='On Hold'&&mine(t)).sort((a,b)=>String(a.holdAt||'')<String(b.holdAt||'')?1:-1);\n if(V.f==='over'||V.f==='today'||V.f==='next'){const T0=D.today(),sc=t=>window.YPrio?YPrio.score(t):0;return l.filter(t=>mine(t)&&!t.done&&t.status!=='On Hold'&&!(window.YFormsTaskBrain&&YFormsTaskBrain.hidden(t))&&(V.f==='over'?(t.due&&t.due<T0):V.f==='today'?(!t.due||t.due===T0):(t.due&&t.due>T0))).sort((a,b)=>(sc(b)-sc(a))||((a.due||'9')<(b.due||'9')?-1:1))}\n")
    sub("return l.filter(t=>mine(t)&&!t.done&&!(window.YFormsTaskBrain&&YFormsTaskBrain.hidden(t))).sort((a,b)=>(a.done-b.done)",
        "return l.filter(t=>mine(t)&&!t.done&&t.status!=='On Hold'&&!(window.YFormsTaskBrain&&YFormsTaskBrain.hidden(t))).sort((a,b)=>(a.done-b.done)")
    sub("const open=tasks().filter(t=>!t.done&&mine(t)&&!(window.YFormsTaskBrain&&YFormsTaskBrain.hidden(t))),od=open.filter(overdue).length,un=unread();",
        "const open=tasks().filter(t=>!t.done&&t.status!=='On Hold'&&mine(t)&&!(window.YFormsTaskBrain&&YFormsTaskBrain.hidden(t))),od=open.filter(overdue).length,un=unread();")
    sub("${[['open','My open'],['me','Assigned to me'],['deleg','Delegated by me'],['done','Recently Done']].map(([k,t])=>`<button class=\"chip ${V.f===k?'on':''}\" data-tk=\"f\" data-v=\"${k}\">${t}</button>`).join('')}",
        "${[['over','Overdue'],['today','Today'],['next','Coming Next'],['hold','On Hold'],['open','My open'],['me','Assigned to me'],['deleg','Delegated by me'],['done','Recently Done']].map(([k,t])=>{const _f=V.f;V.f=k;let _n=0;try{_n=visible().length}catch(e){}V.f=_f;return `<button class=\"chip ${V.f===k?'on':''}\" data-tk=\"f\" data-v=\"${k}\" data-view=\"${k}\">${t} <span class=\"bdg\">${_n}</span></button>`}).join('')}")
    sub("function acts(t){const lk=t.link,me=U().id;let b='';\n if(!t.done){b+=window.YPrio?YPrio.acts(t):'';",
        "function acts(t){const lk=t.link,me=U().id;let b='';\n if(!t.done){b+=window.YPrio?YPrio.acts(t):'';b+=t.status==='On Hold'?`<button class=\"mini\" data-tk=\"resume\" data-id=\"${t.id}\">Resume</button>`:`<button class=\"mini\" data-tk=\"hold\" data-id=\"${t.id}\">Put on hold</button>`;")
    sub("data-id=\"${t.id}\" role=\"button\" tabindex=\"0\"><div class=\"tkm\"><b>${esc(t.title)}</b></div><span class=\"tkd${od?' od':''}\">",
        "data-id=\"${t.id}\" role=\"button\" tabindex=\"0\"><div class=\"tkm\"><b>${esc(t.title)}</b>${t.status==='On Hold'?`<span class=\"bdg a\" style=\"margin-left:6px\">On hold</span><small style=\"display:block\">${esc(t.holdReason||'')}</small>`:''}</div><span class=\"tkd${od?' od':''}\">")
# 4. scripts
CAN=os.environ.get('CAN')=='1'
REM=os.environ.get('REM')=='1' or CAN
UI2=os.environ.get('UI2')=='1' or REM
UI=os.environ.get('UI')=='1' or UI2
if CREW and UI:
    sub("['Certificates & Forms','award']].map((t,i)=>","['Certificates & Forms','award'],['Records & Assignments','layers']].map((t,i)=>")
    sub("()=>window.YDocs?YDocs.crewTab(M):''][TAB]();","()=>window.YDocs?YDocs.crewTab(M):'',()=>window.YCrewUI?YCrewUI.tab(M):''][TAB]();")
    sub("if(S.get('crew').some(c=>c.staffId===d.staffId.trim()&&c.id!==d.id))return Y.toast('Staff ID already in use');","/* S4C-HOOK: normalised Staff ID and email uniqueness */ if(window.YCrew?YCrew.staffIdTaken(d.staffId,d.id):S.get('crew').some(c=>c.staffId===d.staffId.trim()&&c.id!==d.id))return Y.toast('Staff ID already in use');if(window.YCrewFull&&YCrewFull.emailTaken(d.email,d.id))return Y.toast('Email address already in use');")
    # S4: rank choices follow the configurable rank list in Settings (generic defaults remain until changed)
    sub("const GR=r=>r==='F/D DISP'||r==='G/E ENG'||r==='OTHR',FL=r=>r==='CAPT'||r==='F/O',","const GR=r=>window.YRank&&YRank.ground?YRank.ground(r):(r==='F/D DISP'||r==='G/E ENG'||r==='OTHR'),FL=r=>window.YRank&&YRank.flight?YRank.flight(r):(r==='CAPT'||r==='F/O'),")
    sub("${sel('Rank','rank',['CAPT','F/O','F/A','PURS','F/D DISP','G/E ENG','OTHR'],M.rank)}","${sel('Rank','rank',(window.YRank&&YRank.rankOptions?YRank.rankOptions(M.rank):['CAPT','F/O','F/A','PURS','F/D DISP','G/E ENG','OTHR']),M.rank)}")
    # S6: execution button on the session detail sheet (opens the S6 attendance/completion dialog)
    sub("${opt.planner?'<button class=\"ios-b p\" data-e>Edit</button><button class=\"ios-b\" data-at>Attendance / OCR</button>':''}${opt.planner?'<button class=\"ios-b dg\" data-d>Cancel Session</button>':''}","${opt.planner?'<button class=\"ios-b p\" data-e>Edit</button><button class=\"ios-b\" data-at>Attendance / OCR</button><button class=\"ios-b\" data-yfexec data-id=\"${id}\">Execution</button>':''}${opt.planner?'<button class=\"ios-b dg\" data-d>Cancel Session</button>':''}")
    sub("if(r.a==='New'){S.add('crew',r.P);n++;nn.push(r.name+' ('+r.sid+')')}","if(r.a==='New'){/* S4C-HOOK: never import a second crew record with an existing Staff ID */ if(window.YCrew&&YCrew.staffIdTaken(r.P.staffId)){r.a='Skip';r.note='Staff ID already in use';return}S.add('crew',r.P);n++;nn.push(r.name+' ('+r.sid+')')}")
    # T08: the import PREVIEW must already show rows whose Staff ID is taken (normalised) or repeated in the file as Skipped, not as New
    sub("seenK=new Set();","seenK=new Set(),seenN=new Set();/* T08-HOOK */")
    sub("if(seenK.has(key))return skip('Duplicate row in file');seenK.add(key);","if(seenK.has(key))return skip('Duplicate row in file');seenK.add(key);/* T08-HOOK: normalised Staff ID checks at preview time */ if(!e1&&sid){const nn2=String(sid).replace(/[\\s\\-_.\\/]+/g,'').toUpperCase();if(seenN.has(nn2))return skip('Duplicate row in file');if(window.YCrew&&YCrew.staffIdTaken(sid))return skip('Staff ID already in use');seenN.add(nn2)}")
if REM:
    # DEF-005: quarantine unparseable stored state instead of silently discarding it
    sub("const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};",
        "const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){/* REM-HOOK DEF-005 */try{const raw=localStorage.getItem(KEY);if(raw&&!window.__yfCorrupt){const qk=KEY+'_CORRUPT_'+Date.now();localStorage.setItem(qk,raw);window.__yfCorrupt=qk;setTimeout(()=>{try{toast('Stored data could not be read. A copy was kept as '+qk+'. Do not clear browser data; contact the administrator.')}catch(x){}},1500)}}catch(x2){}return{}}};")
    # DEF-010: never delete GitHub sync config/tokens on quota pressure; evict caches only; report honestly
    sub("['YPTRMS_GH','YPTRMS_GH_CFG','YPTRMS_GH_CACHE'].forEach(k=>localStorage.removeItem(k));","/* REM-HOOK DEF-010: only disposable caches are evicted; sync configuration is never deleted */['YPTRMS_GH_CACHE','YFORMS_TASKGEN_CACHE'].forEach(k=>localStorage.removeItem(k));")
    # DEF-003: guard permanent delete
    sub("remove(c,id){const r=Store.find(c,id);if(!r)return;","remove(c,id){const r=Store.find(c,id);if(!r)return;/* REM-HOOK DEF-003 */if(c==='crew'&&window.YCrew&&YCrew.refsOf(id).total>0){try{window.YCrewBlocked(id)}catch(x){}return}")
    sub("function delCrew(id){const c=S.find('crew',id);if(c)ask(",
        "function delCrew(id){const c=S.find('crew',id);/* REM-HOOK DEF-003 */if(c&&window.YCrew&&YCrew.refsOf(id).total>0){const rf=YCrew.refsOf(id);const m=modal(`<div class=\"hd\"><h3>Cannot delete</h3></div><div class=\"bd\"><b>${esc(c.name)}</b> has ${rf.total} linked record(s) (assignments, training, evidence, qualification states or tasks). Permanent deletion would orphan them. Archive the crew member instead: status becomes Inactive and all records are kept.</div><div class=\"ft\"><button class=\"btn btn-tonal\" data-x>Cancel</button><button class=\"btn btn-primary\" id=\"arcOk\">Archive</button></div>`,'sm');m.querySelector('#arcOk').onclick=()=>{m.remove();try{YCrew.archiveCrew(id);if(live()&&M.id===id)PM.remove();render();Y.toast('Crew member archived')}catch(e){Y.toast('Not archived: '+e.message)}};return}\n if(c)ask(")
    # DEF-009 / DEF-012: block instead of warning
    sub("const numStr=x=>[['Passport'","/* REM-HOOK DEF-009 */if(dupe.length)return Y.toast('Not saved: '+dupe[0]+'. Numbers must be unique per crew member.');\n /* REM-HOOK DEF-012 */{const bad=d.creds.find(x=>x.no&&!x.expiry&&!(d.lepLevel&&(x.name==='ELP'||x.name==='LEP'))&&!AUTH.some(a=>a[1]===x.name));if(bad)return Y.toast('Not saved: '+bad.name+' has a number but no expiry date. Add the expiry or clear the number.')}\n const numStr=x=>[['Passport'")
    # DEF-014: no silent sync bypass; visible status, persisted pending flag, retry with backoff
    sub("  function scheduleCloudPush() {\n    if (applyingRemote || !hasPulledCloud) return;\n    clearTimeout(pushTimer);\n    pushTimer = setTimeout(pushNow, 250);\n  }",
"""  /* REM-HOOK DEF-014 */
  const PEND_KEY='YFORMS_SYNC_PENDING';let ySyncFails=0,yRetryT=null,yChip=null,yLastOk=0,yErr='';
  function ySyncPending(){try{return !!localStorage.getItem(PEND_KEY)}catch(e){return localDirty}}
  function ySyncMark(){try{_si0.call(localStorage,PEND_KEY,String(Date.now()))}catch(e){}localDirty=true;ySyncPaint()}
  const _si0=Storage.prototype.setItem;
  function ySyncState(){if(navigator.onLine===false)return ySyncPending()?'offline-pending':'offline';if(!hasPulledCloud)return 'connecting';if(ySyncFails>0)return 'retrying';if(isPushing)return 'syncing';return ySyncPending()?'pending':'synced'}
  function ySyncPaint(){try{if(!document.body)return;if(!yChip){yChip=document.createElement('div');yChip.id='yfSyncChip';yChip.setAttribute('role','status');yChip.setAttribute('aria-live','polite');yChip.style.cssText='position:fixed;inset-inline-start:8px;bottom:8px;z-index:50;padding:3px 9px;border-radius:999px;font:600 11px/1.4 system-ui,sans-serif;background:rgba(30,30,30,.78);color:#fff;pointer-events:none;max-width:70vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';document.body.appendChild(yChip)}
    const st=ySyncState(),m={synced:'Synced',pending:'Changes waiting to sync',syncing:'Syncing...','offline':'Offline','offline-pending':'Offline: changes saved on this device, will sync when connected',retrying:'Sync failed, retrying'+(yErr?' ('+yErr+')':''),connecting:'Connecting to cloud...'};
    yChip.textContent=m[st];yChip.dataset.state=st;yChip.style.background=st==='synced'?'rgba(24,120,60,.85)':st==='syncing'||st==='connecting'?'rgba(30,30,30,.78)':'rgba(170,90,0,.92)'}catch(e){}}
  function ySyncOk(){ySyncFails=0;yErr='';yLastOk=Date.now();if(!pendingPush){try{localStorage.removeItem(PEND_KEY)}catch(e){}}ySyncPaint()}
  function ySyncFail(why){ySyncFails++;yErr=String(why||'').slice(0,40);localDirty=true;clearTimeout(yRetryT);const d=Math.min(300000,5000*Math.pow(2,Math.min(ySyncFails-1,6)));yRetryT=setTimeout(()=>{if(navigator.onLine!==false)pushNow(true).catch(()=>{});else ySyncPaint()},d);ySyncPaint()}
  setInterval(()=>{ySyncPaint();if(hasPulledCloud&&!isPushing&&!applyingRemote&&ySyncPending()&&ySyncFails===0&&navigator.onLine!==false&&!pushTimer)pushNow().catch(()=>{})},4000);
  addEventListener('online',()=>{ySyncPaint();if(ySyncPending()){ySyncFails=0;pushNow(true).catch(()=>{})}});addEventListener('offline',ySyncPaint);
  window.YSync={state:ySyncState,pending:ySyncPending,lastOk:()=>yLastOk,failures:()=>ySyncFails};
  function scheduleCloudPush(delay) {
    ySyncMark();
    if (applyingRemote || !hasPulledCloud) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, typeof delay==='number'?delay:250);
  }""")
    sub("      if (window.__skipCloudPush) return;\n      if (hasPulledCloud) localDirty = true;\n      scheduleCloudPush();",
        "      /* REM-HOOK DEF-014: background writes are deferred, never dropped */\n      if (hasPulledCloud) localDirty = true;\n      scheduleCloudPush(window.__skipCloudPush?5000:250);")
    sub("          console.error('Firebase save error:', res.status);","          console.error('Firebase save error:', res.status);ySyncFail('HTTP '+res.status);")
    sub("          localDirty = false;\n          if (session && hasTrackedChange","          localDirty = false;ySyncOk();\n          if (session && hasTrackedChange")
    sub("      console.error('Cloud push failed:', e);","      console.error('Cloud push failed:', e);ySyncFail(e&&e.message);")
    # DEF-013 (remaining baseline dialogs): in-app confirmation through the shared design-system dialog
    sub("if(!confirm('Apply this update?\\n\\n'+describe(i)))return;","/* REM-HOOK DEF-013 */if(!YDS.syncConfirm('Apply this update?\\n\\n'+describe(i),{title:'Apply this update?',confirmLabel:'Apply update'}))return;")
    sub("window.confirm('Daily email limit ('+m.dailyLimit+') would be exceeded: '+q.count+' already opened today + '+n+' now.\\n\\nContinue anyway?')","YDS.syncConfirm('Daily email limit ('+m.dailyLimit+') would be exceeded: '+q.count+' already opened today + '+n+' now.',{title:'Daily email limit',confirmLabel:'Continue anyway'})")
    sub("inspector(){if(confirm('Confirm you deleted a test file in Cloud Storage Inspector and it did not reappear?'))pfSet(","inspector(){if(YDS.syncConfirm('You deleted a test file in Cloud Storage Inspector and it did not reappear?',{title:'Inspector check',confirmLabel:'Yes, verified'}))pfSet(")
    # DEF-016: scalar rank/fleet/base edits on the crew form also write assignment history
    # WP-B: at the first cloud pull never push a dirty local state over the cloud without merging it first
    sub("if (localDirty) await pushNow(); else applyCloudPayload(p, null, true);","applyCloudPayload(p, null, true); if (localDirty) await pushNow(); /* REM-HOOK WP-B */")
    sub("S.update('crew',d.id,P);if(b!==f(d))S.log('crew','CREDENTIALS '+d.name,b,f(d));","const _old=Object.assign({},S.find('crew',d.id)||{});S.update('crew',d.id,P);/* REM-HOOK DEF-016 */try{const _sr=window.YCrew&&YCrew.syncScalars?YCrew.syncScalars(_old,P):null;if(_sr&&_sr.failed.length)setTimeout(()=>Y.toast('Saved. Assignment history was not updated: '+_sr.failed[0]),300)}catch(_e){}if(b!==f(d))S.log('crew','CREDENTIALS '+d.name,b,f(d));")
SD='src_v3/' if REM else 'src/'
core=open(R+SD+'yf-s2-core.js',encoding='utf-8').read(); ai=open(R+'src/yf-s2-ai.js',encoding='utf-8').read()
ui=open(R+SD+'yf-s2-ui.js',encoding='utf-8').read() if os.path.exists(R+SD+'yf-s2-ui.js') else ''
blk="<script id=\"yf-s2-exposed\">window.YExposed={hashes:%s};</script>\n<script id=\"yf-s2-core\">\n%s\n</script>\n<script id=\"yf-s2-ai\">\n%s\n</script>\n"%(json.dumps(H),core,ai)
if ui: blk+="<script id=\"yf-s2-ui\">\n%s\n</script>\n"%ui
S3=os.environ.get('S3')=='1' or S4
if S3:
    for nm in (['yf-ds'] if REM else [])+['yf-s3-rules','yf-s3-ui']+(['yf-s4-crew']+(['yf-s4-syncreview'] if REM else [])+(['yf-s4-crew-ui'] if UI else []) if CREW else [])+(['yf-s4-tasks'] if S4 else [])+(['yf-s4-full','yf-s6-exec','yf-s8-validation'] if CREW else []):
        f=R+('src_v3/' if REM else 'src_v2/' if (UI2 and nm=='yf-s4-crew-ui') else 'src/')+'%s.js'%nm
        if os.path.exists(f): blk+="<script id=\"%s\">\n%s\n</script>\n"%(nm,open(f,encoding='utf-8').read())
if CAN:
    import re as _re
    em='<script id="yf-s8-js">\n'+open(R+'src_v3/yf-s8.js',encoding='utf-8').read()+'\n</script>'; mt='<div id="yf-s8-host"></div>'  # WP-C: replaces the Gemini S8 scaffold mount/engine
    blk+=em+"\n"
    A='</div></template>\n<template id="tpl-set">'; assert t.count(A)==1; t=t.replace(A,mt+A)
    FP=_re.compile(r"<script>if\(navigator\.onLine!==false\)\{document\.write\('<link rel=\"preconnect\" href=\"https:\/\/fonts\.googleapis\.com\">.*?<\/script>",_re.S); assert len(FP.findall(t))==1
    t=FP.sub(lambda m:'<style>/* offline system font stack: no external font requests */:root{--font-sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Segoe UI",Roboto,Helvetica,Arial,"Noto Sans Arabic","Geeza Pro",sans-serif;--font-mono:"SF Mono",Monaco,Menlo,Consolas,monospace}body,button,input,select,textarea{font-family:var(--font-sans)!important}code,pre{font-family:var(--font-mono)!important}</style>',t)
i=t.rfind("</body>"); assert i>0 and t.rstrip().endswith("</html>"); t=t[:i]+blk+t[i:]
t=t.replace("window.YFORMS_BUILD='YF-5B-S2-on-v1.0.0.0 (r26-r28 repairs ported)'","window.YFORMS_BUILD='YF-5B-S2-on-v1.0.0.0'")
out=R+('work/yforms_consolidated_build.html' if CAN else 'work/yforms_remediation_build.html' if REM else 'work/yforms_crew_ui2_build.html' if (CREW and UI2) else 'work/yforms_crew_ui_build.html' if (CREW and UI) else 'work/yforms_crew_build.html' if CREW else 'work/yforms_s4_build.html' if S4 else 'work/yforms_s3_build.html' if S3 else 'work/yforms_s2_build.html')
if S3: t=t.replace("window.YFORMS_BUILD='YF-5B-S2-on-v1.0.0.0'","window.YFORMS_BUILD='YF-5B-S4-on-v1.0.0.0'" if S4 else "window.YFORMS_BUILD='YF-5B-S3-on-v1.0.0.0'")
if os.path.exists(out): os.chmod(out,0o644)
open(out,'w',encoding='utf-8').write(t); print(len(t.encode()),hashlib.sha256(t.encode()).hexdigest(),'exposed_hashes',len(H))
