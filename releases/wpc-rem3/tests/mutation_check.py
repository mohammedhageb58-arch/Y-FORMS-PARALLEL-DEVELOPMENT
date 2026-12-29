#!/usr/bin/env python3
# Reintroduces each defect into a copy of yf-s8.js, rebuilds, runs s8_suite.js and lists the tests that FAIL. Restores the real source at the end.
import subprocess,os,re,shutil,sys,json
R=os.environ.get('WPC_ROOT','/home/claude/wpc')
SRC=R+'/src_v3/yf-s8.js';orig=open(SRC).read()
M=[
('DEF-WPC-01',"const slot=(legacy||ev==='VERIFIED')?'ok':'unv';","const slot='ok';"),
('DEF-WPC-02',"const crewFilter=!!(fl||gr||q);","const crewFilter=false;"),
('DEF-WPC-03',"const overlap=(x,y)=>{const p=span(x),q2=span(y);return !!p&&!!q2&&p[0]<q2[1]&&q2[0]<p[1]};","const overlap=(x,y)=>{const p=span(x),q2=span(y);return !!p&&!!q2&&x.s.date===y.s.date&&p[0]<q2[1]&&q2[0]<p[1]&&x.b>x.a&&y.b>y.a};"),
('DEF-WPC-04',"['rules','programmes','evidence','trainingRecords'].forEach(c=>{all[c]=g(c)});","all.rules=lv('rules');all.programmes=lv('programmes');all.evidence=lv('evidence');all.trainingRecords=lv('trainingRecords');"),
('DEF-WPC-05a',"const scopedAll=resRaw.filter(r=>scopeIds.has(rcrew(r)));","const scopedAll=resRaw;"),
('DEF-WPC-05c',"const vuBad=vu&&!isDate(vu);","const vuBad=false;"),
('DEF-WPC-06',"const tkey=r=>nk(r.testCode||r.code||r.testId||r.testName)||('#'+nz(r.id));","const tkey=r=>nk(r.testCode||r.code);"),
('S8-9 wiring',"ctrl.group=t.value;draw()","ctrl.group='';draw()"),
('D-3 sessions',"sessionsRaw=cnt(sn.sessions)","sessionsRaw=live(sn.sessions)"),
('WPC-07 subject_ref kind',"nz(t.subject_ref.kind).toUpperCase()==='CREW'","true"),
('WPC-07 orphans',"trAll.forEach(t=>{if(!crewById.has(String(t.crew_id)))dq.orphan++});","trAll.forEach(t=>{});"),
('WPC-07 identity diag',"if(!id||!nz(c.name))dq.crewInvalid++;","if(false)dq.crewInvalid++;"),
('WPC-08 capacity',"raw!==''&&Number.isInteger(n)&&n>0?n:null","+raw>=0?+raw:null"),
('WPC-08 precedence',"c_flag:x.hrs==null?{st:'BADTIME'}:","c_flag:x.cap==null?{st:'NOCAP'}:x.hrs==null?{st:'BADTIME'}:"),
('WPC-08 rooms nocap',"r.unlisted?{st:'UNKROOM'}:r.cap==null?{st:'NOCAP'}:","r.unlisted?{st:'UNKROOM'}:"),
('WPC-08 zero-length',"if(a!=null&&b!=null&&a!==b)hrs=(b>a?b-a:b+1440-a)/60;","if(a!=null&&b!=null)hrs=(b>=a?b-a:b+1440-a)/60;"),
('WPC-09 case',"const dKey=d=>nk(d);","const dKey=d=>nz(d);"),
('WPC-09 master first-wins',"if(k&&!dNames.has(k))dNames.set(k,d)","if(k)dNames.set(k,d)"),
('WPC-09 contacts key',"contacts.filter(c=>nk(c.dept)===nk(n)).length","contacts.filter(c=>nz(c.dept)===n).length"),
('WPC-10.1 pipe',"[=+\\-@|\\t","[=+\\-@\\t"),
('WPC-10.2 expired status',"(v.text?v.text+' ('+tr('st_'+v.st)+')':tr('st_'+v.st))","tr('st_'+v.st)"),
('WPC-10.3b KPI n/a',"k.v==='n/a'?tr('na'):k.v","k.v"),
('WPC-10.4 summary 44px',"summary{display:flex;align-items:center;min-block-size:44px;cursor:pointer}","summary{cursor:pointer}"),
('WPC-10.5 fleet inactive',"function fleets(){try{return[...new Set((Store.get('crew')||[]).filter(c=>c&&!c.deletedAt&&/^active$/i.test(nz(c.status)))","function fleets(){try{return[...new Set((Store.get('crew')||[]).filter(c=>c&&!c.deletedAt)"),
('WPC-10.6 courseRecs',"(c.courseRecs||[]).forEach(x=>{const co=","([]).forEach(x=>{const co="),
('WPC-11 style',"const clsOf=st=>BAD.has(st)?'bad':WARN.has(st)?'warn':OKS.has(st)?'ok':'';","const clsOf=st=>/EXPIRED|REJECTED|OVERCAP|DATA_GAP|NO_EXPIRY|NODATE|BADTIME|UNKROOM|Fail|NO_RECORDS/.test(st)?'bad':/EXPIRING|PENDING|HOLD|NOT_SENT|LEGACY/.test(st)?'warn':/VERIFIED|OK|VALID|COMPLIANT|Pass|YES/.test(st)?'ok':'';"),
('F-1 headcount kept',"if(!enrol.length){dq.headcountSess++;return true}","if(!enrol.length){dq.headcountSess++;return false}"),
('F-1 enrolled filtered',"const ok=enrol.some(i=>scopeIds.has(String(i)));if(!ok)dq.unlinkedSess++;return ok","return true"),
('F-2 dept KPI',"K('k_depts',deptNames.filter(n=>dNames.has(nk(n))).length)","K('k_depts',depts.length)"),
('F-3 scope blank ids',"new Set(crew.filter(c=>nz(c.id)!=='').map(c=>String(c.id)))","new Set(crew.map(c=>String(c.id)))"),
('F-3 crewById blank',"new Map(crewAll.filter(c=>nz(c.id)!=='').map(c=>[String(c.id),c]))","new Map(crewAll.map(c=>[String(c.id),c]))"),
# 'F-3 linkIds blank' removed: equivalent mutant (scope set already excludes blank ids, so the extra filter in linkIds is defence in depth)
('F-4 blank room rows',"rooms.forEach(r=>{if(!nk(r.name)){dq.roomBlank++;return}rm.set(","rooms.forEach(r=>{rm.set("),
('F-4 k_rooms',"K('k_rooms',[...rm.values()].filter(x=>!x.unlisted).length)","K('k_rooms',rooms.length)"),
('WPC-02 superseded unlinked',"if(isExcl(t)){if(inScope)dq.exclTasks++;return false}if(!inScope){dq.unlinked++;return false}","if(!inScope){dq.unlinked++;return false}if(isExcl(t)){dq.exclTasks++;return false}"),
('WPC-02 sessions scope',"const sessScoped=crewFilter?","const sessScoped=false?"),
]
env=dict(os.environ)
def run():
    subprocess.run(['python3','tools/build_s2.py'],cwd=R,env=dict(env,CAN='1',CREW='1'),stdout=subprocess.DEVNULL,check=True)
    p=subprocess.run(['node','tests/s8_suite.js'],cwd=R,env=dict(env,BUILD=R+'/work/yforms_consolidated_build.html'),capture_output=True,text=True,timeout=400)
    return [re.match(r'FAIL (\S+)',l).group(1) for l in p.stdout.splitlines() if l.startswith('FAIL ')]
out={}
try:
    for name,a,b in M:
        assert orig.count(a)==1,(name,orig.count(a))
        open(SRC,'w').write(orig.replace(a,b));out[name]=run();print(name,'->',out[name] or 'NO TEST FAILED (mutation survived)',flush=True)
finally:
    open(SRC,'w').write(orig);subprocess.run(['python3','tools/build_s2.py'],cwd=R,env=dict(env,CAN='1',CREW='1'),stdout=subprocess.DEVNULL)
json.dump(out,open(R+'/tests/mutation_results.json','w'),indent=1)
sys.exit(1 if any(not v for v in out.values()) else 0)
