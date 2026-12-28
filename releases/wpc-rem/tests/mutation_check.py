#!/usr/bin/env python3
# Reintroduces each defect into a copy of yf-s8.js, rebuilds, runs s8_suite.js and lists the tests that FAIL. Restores the real source at the end.
import subprocess,os,re,shutil,sys,json
R=os.environ.get('WPC_ROOT','/home/claude/s5b')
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
