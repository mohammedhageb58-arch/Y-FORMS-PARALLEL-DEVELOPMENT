#!/usr/bin/env python3
# D3 mutations: each applied to the source, rebuilt, s3_suite run, original restored and the unmutated candidate re-run.
import subprocess,os,re,json,sys
R=os.environ.get('WPC_ROOT','/home/claude/wpc');env=dict(os.environ)
RULES=R+'/src_v3/yf-s3-rules.js';UI=R+'/src_v3/yf-s3-ui.js'
M=[('D3-1 dedupe removed',RULES,"if(have.has(k)){skipped++;return}","if(false){skipped++;return}"),
('D3-2 admin guard removed',RULES,"if(opt&&opt.store&&!YData.isAdmin())throw Object.assign(new Error('Administrator permission required'),{code:'DENIED'});",""),
('D3-3 button shown to everyone',UI,"(adm?'<button class=\"btn\" id=\"yfS3Snap\">Save evaluation snapshot</button>':'')","'<button class=\"btn\" id=\"yfS3Snap\">Save evaluation snapshot</button>'"),
('D3-4 as-of date ignored in identity key',RULES,"const key=(c,r,v,s,a)=>[c,r,v,s,a].join('|');","const key=(c,r,v,s,a)=>[c,r,v,s].join('|');"),
('D3-5 stored count misreported',RULES,"res.stored=stored;","res.stored=ds.length;"),
('D3-6 rule version not part of identity',RULES,"const key=(c,r,v,s,a)=>[c,r,v,s,a].join('|');","const key=(c,r,v,s,a)=>[c,r,s,a].join('|');")]
EQUIV={'D3-3 button shown to everyone':'the Rules card (and so the button) is only painted for administrators; the extra adm check is defence in depth'}
def build():subprocess.run(['python3','tools/build_s2.py'],cwd=R,env=dict(env,CAN='1',CREW='1'),stdout=subprocess.DEVNULL,check=True)
def run():
    build();p=subprocess.run(['node','tests/s3_suite.js'],cwd=R,env=dict(env,BUILD=R+'/work/yforms_consolidated_build.html'),capture_output=True,text=True,timeout=500)
    return [l.split()[1] for l in p.stdout.splitlines() if l.startswith('FAIL ')],('TOTAL' in p.stdout)
orig={f:open(f).read() for f in (RULES,UI)};status={};out={}
try:
    for n,f,a,b in M:
        assert orig[f].count(a)==1,(n,orig[f].count(a))
        m=orig[f].replace(a,b)
        if m==orig[f]:status[n]='unapplied';continue
        open(f,'w').write(m)
        if subprocess.run(['node','--check',f],capture_output=True).returncode:status[n]='invalid';continue
        fl,done=run();out[n]=fl;status[n]='killed' if fl or not done else ('equivalent' if n in EQUIV else 'survived');print(n,'->',fl or ('aborted' if not done else 'SURVIVED'),flush=True)
        open(f,'w').write(orig[f])
finally:
    for f,s in orig.items():open(f,'w').write(s)
base,done=run();print('UNMUTATED failing:',base or 'none',done)
summ={k:sum(v==k for v in status.values()) for k in['killed','survived','invalid','unapplied','equivalent']};print('SUMMARY',summ)
json.dump({'status':status,'killed_by':out,'unmutated_failures':base,'summary':summ},open(R+'/tests/mutation_results_d3.json','w'),indent=1)
