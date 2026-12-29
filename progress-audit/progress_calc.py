#!/usr/bin/env python3
"""Computes provisional stage and overall measures from Y-FORMS_PROGRESS_LEDGER.json. Usage: python3 progress_calc.py [ledger.json]
Scoring (PROPOSED, pending ChatGPT approval): weight 1 per deliverable; implemented Y=1,P=0.5,N=0; verified/accepted credit = implemented score x factor (Y=1, C(conditional)=0.5, else 0); stage weight 1/11; stages without a documented deliverable list are NOT COMPUTABLE."""
import json,sys
L=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'Y-FORMS_PROGRESS_LEDGER.json'))
IMP={'Y':1,'P':.5,'N':0};FAC={'Y':1,'C':.5}
def sc(d):
    i=IMP[d['implemented']];return i,i*(1 if d['verified_self']=='Y' else 0),i*FAC.get(d['verified_independent'],0),i*FAC.get(d['accepted'],0)
out={}
for s in L['stages']:
    ds=[d for d in L['deliverables'] if d['stage']==s['id']]
    if not s['computable']:out[s['id']]=None;continue
    n=len(ds);t=[0,0,0,0]
    for d in ds:
        for k,v in enumerate(sc(d)):t[k]+=v
    out[s['id']]=dict(total=n,completed_impl=sum(d['implemented']=='Y' for d in ds),partial=sum(d['implemented']=='P' for d in ds),outstanding=sum(d['implemented']=='N' and not d['blocked'] for d in ds),blocked=sum(bool(d['blocked']) for d in ds),implemented=round(100*t[0]/n,1),verified_self=round(100*t[1]/n,1),verified_independent=round(100*t[2]/n,1),accepted=round(100*t[3]/n,1))
for s,v in out.items():print(s,v)
comp=[v for v in out.values() if v]
print('floor over 11 stages (uncomputable = 0):',{k:round(sum(v[k] for v in comp)/11,1) for k in['implemented','verified_self','verified_independent','accepted']})
json.dump(out,open('progress_computed.json','w'),indent=1)
