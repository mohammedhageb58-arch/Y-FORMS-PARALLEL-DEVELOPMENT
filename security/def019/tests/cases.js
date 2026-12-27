// Shared security test cases. Used by sim_runner.js (own rules evaluator, EXECUTED here) and emulator.test.mjs (Firebase Emulator, NOT executed here).
const {M}=require('../tools/gen_rules.js');
const NOW=1800000000000;
const roles=Object.keys(M.roles);
const uidOf=r=>'uid_'+r;
function seed(){const authz={users:{},rolePerms:{}};
 for(const r of roles){authz.users[uidOf(r)]={role:r,active:true,staffId:'S_'+r};authz.rolePerms[r]={};for(const p of Object.keys(M.permissions))authz.rolePerms[r][p]=M.roles[r].grants.includes(p)}
 authz.users.uid_off={role:'admin',active:false};authz.users.uid_demoted={role:'pilot',active:true};
 return {authz,yforms:{v1:{data:{
  crew:{c1:{id:'c1',_by:'uid_tm',_at:1,name:'X'}},
  assignments:{a1:{id:'a1',_by:'uid_tm',_at:1,superseded_by:'a2'},a2:{id:'a2',_by:'uid_tm',_at:2}},
  history:{h1:{id:'h1',_by:'uid_tm',_at:1,byUid:'uid_tm',action:'X'}},
  rules:{r1:{id:'r1',_by:'uid_admin',_at:1}},tasks:{t1:{id:'t1',_by:'uid_tm',_at:1}},managers:{m1:{id:'m1',_by:'uid_admin',_at:1}}}}},
  yptrms_state:{app_json:'{}'}}}
const actor=r=>r?{uid:uidOf(r),role:r}:null;
const rec=(id,uid,extra)=>Object.assign({id,_by:uid,_at:'NOW'},extra||{});
const D='/yforms/v1/data/';
const cases=[];const add=(name,a,op,path,data,expect)=>cases.push({name,actor:a,op,path,data,expect});
// ---- generated matrix conformance (each role x collection, read and create)
for(const r of roles)for(const [col,s] of Object.entries(M.collections)){
 const readOk=s.read==='ANY_ACTIVE'||M.roles[r].grants.includes(s.read),wrOk=s.write==='ANY_ACTIVE'||M.roles[r].grants.includes(s.write);
 add(`MX read ${col} as ${r}`,actor(r),'read',D+col,null,readOk);
 if(s.mode==='blob')add(`MX write ${col} as ${r}`,actor(r),'write',D+col,{_by:uidOf(r),_at:'NOW',x:1},wrOk);
 else{const body=rec('n1',uidOf(r),s.mode==='appendonly'&&col!=='migrations'?{byUid:uidOf(r),action:'T'}:{});add(`MX create ${col} as ${r}`,actor(r),'write',D+col+'/n1',body,wrOk)}}
// ---- hand-written negative and positive cases (expected values written independently of the matrix generator)
for(const p of ['/','/authz','/authz/rolePerms','/authz/users/uid_admin','/yforms/v1/data/crew','/yforms/v1/data/crew/c1','/yforms/v1/data/history','/yptrms_state','/yptrms_state/app_json','/yforms/v1/meta'])add('UNAUTH read '+p,null,'read',p,null,false);
for(const p of ['/authz/rolePerms/pilot/crew','/authz/users/uid_pilot/role','/yforms/v1/data/crew/z9','/yforms/v1/data/history/z9','/yptrms_state'])add('UNAUTH write '+p,null,'write',p,{id:'z9',_by:'x',_at:'NOW',byUid:'x',action:'A'},false);
add('NOCLAIM authenticated without role claim reads crew',{uid:'uid_tm',role:null},'read',D+'crew',null,false);
add('UNKNOWN user record: token role but no authz record',{uid:'uid_ghost',role:'admin'},'read',D+'crew',null,false);
add('INACTIVE account with admin role cannot read',{uid:'uid_off',role:'admin'},'read',D+'crew',null,false);
add('INACTIVE account with admin role cannot write',{uid:'uid_off',role:'admin'},'write',D+'crew/n1',rec('n1','uid_off'),false);
add('STALE claim: token says admin, server record says pilot',{uid:'uid_demoted',role:'admin'},'read',D+'crew',null,false);
add('STALE claim write',{uid:'uid_demoted',role:'admin'},'write',D+'rules/n1',rec('n1','uid_demoted'),false);
for(const r of roles){add('SELF-PROMOTE '+r+' cannot write own authz user',actor(r),'write','/authz/users/'+uidOf(r),{role:'admin',active:true},false);
 add('SELF-GRANT '+r+' cannot write rolePerms',actor(r),'write','/authz/rolePerms/'+r+'/users',true,false);
 add('LEGACY '+r+' cannot read legacy open state node',actor(r),'read','/yptrms_state',null,false);
 add('LEGACY '+r+' cannot write legacy open state node',actor(r),'write','/yptrms_state',{app_json:'{}'},false);
 add('OWN authz '+r+' can read own record',actor(r),'read','/authz/users/'+uidOf(r),null,true);
 add('OTHER authz '+r+' cannot read another user record',actor(r),'read','/authz/users/'+(r==='pilot'?'uid_tm':'uid_pilot'),null,false);
 add('BULK '+r+' cannot read whole data tree',actor(r),'read','/yforms/v1/data',null,false);
 add('BULK '+r+' cannot overwrite whole data tree',actor(r),'write','/yforms/v1/data',{crew:{}},false);
 add('ROOT '+r+' cannot read root',actor(r),'read','/',null,false)}
add('POS tm creates crew record',actor('tm'),'write',D+'crew/n1',rec('n1','uid_tm'),true);
add('POS tm updates crew record',actor('tm'),'write',D+'crew/c1',rec('c1','uid_tm',{name:'Y'}),true);
add('NEG tm cannot hard-delete crew',actor('tm'),'write',D+'crew/c1',null,false);
add('NEG admin cannot hard-delete crew',actor('admin'),'write',D+'crew/c1',null,false);
add('NEG pilot cannot create crew',actor('pilot'),'write',D+'crew/n1',rec('n1','uid_pilot'),false);
add('NEG ro cannot create crew',actor('ro'),'write',D+'crew/n1',rec('n1','uid_ro'),false);
add('POS pilot reads crew',actor('pilot'),'read',D+'crew',null,true);
add('NEG cama cannot read managers directory',actor('cama'),'read',D+'managers',null,false);
add('NEG tm cannot write managers',actor('tm'),'write',D+'managers/n1',rec('n1','uid_tm'),false);
add('POS admin writes managers',actor('admin'),'write',D+'managers/n1',rec('n1','uid_admin'),true);
add('POS staff may update tasks',actor('staff'),'write',D+'tasks/t1',rec('t1','uid_staff',{x:1}),true);
add('POS staff may delete tasks (matrix delete:true)',actor('staff'),'write',D+'tasks/t1',null,true);
add('NEG pilot cannot delete tasks',actor('pilot'),'write',D+'tasks/t1',null,false);
add('NEG inst cannot create sessions',actor('inst'),'write',D+'sessions/n1',rec('n1','uid_inst'),false);
add('POS inst records tests',actor('inst'),'write',D+'tests/n1',rec('n1','uid_inst'),true);
add('NEG inst cannot delete test records',actor('inst'),'write',D+'tests/n1',null,false);
add('NEG tm cannot write official rules',actor('tm'),'write',D+'rules/n1',rec('n1','uid_tm'),false);
add('NEG tm cannot update official rules',actor('tm'),'write',D+'rules/r1',rec('r1','uid_tm',{x:1}),false);
add('POS admin writes official rules',actor('admin'),'write',D+'rules/n1',rec('n1','uid_admin'),true);
add('NEG admin cannot delete official rules',actor('admin'),'write',D+'rules/r1',null,false);
add('NEG qualification state not writable by inst',actor('inst'),'write',D+'qualStates/n1',rec('n1','uid_inst'),false);
// append-only history
const hist=(r,extra)=>Object.assign({id:'h9',_by:uidOf(r),_at:'NOW',byUid:uidOf(r),action:'A'},extra||{});
add('POS any active role appends history (pilot)',actor('pilot'),'write',D+'history/h9',hist('pilot'),true);
add('NEG history entry with forged byUid',actor('pilot'),'write',D+'history/h9',hist('pilot',{byUid:'uid_admin'}),false);
add('NEG history entry overwrite existing',actor('tm'),'write',D+'history/h1',hist('tm',{id:'h1'}),false);
add('NEG history delete',actor('admin'),'write',D+'history/h1',null,false);
add('NEG history read by pilot (no audit perm)',actor('pilot'),'read',D+'history',null,false);
add('POS history read by ro (audit perm)',actor('ro'),'read',D+'history',null,true);
add('NEG history missing action field',actor('tm'),'write',D+'history/h9',{id:'h9',_by:'uid_tm',_at:'NOW',byUid:'uid_tm'},false);
// versioned
add('POS update current (non-superseded) assignment',actor('tm'),'write',D+'assignments/a2',rec('a2','uid_tm',{superseded_by:'a3'}),true);
add('NEG update frozen (superseded) assignment',actor('tm'),'write',D+'assignments/a1',rec('a1','uid_tm',{note:'tamper'}),false);
add('NEG un-supersede a frozen assignment',actor('admin'),'write',D+'assignments/a1',rec('a1','uid_admin'),false);
add('NEG delete assignment',actor('admin'),'write',D+'assignments/a2',null,false);
add('POS create new assignment version',actor('tm'),'write',D+'assignments/a3',rec('a3','uid_tm',{supersedes:'a2'}),true);
// stamps and shape
add('NEG forged _by',actor('tm'),'write',D+'crew/n1',rec('n1','uid_admin'),false);
add('NEG _at not server time',actor('tm'),'write',D+'crew/n1',{id:'n1',_by:'uid_tm',_at:5},false);
add('NEG id differs from key',actor('tm'),'write',D+'crew/n1',rec('other','uid_tm'),false);
add('NEG missing _by',actor('tm'),'write',D+'crew/n1',{id:'n1',_at:'NOW'},false);
add('NEG blob settings without stamp',actor('tm'),'write',D+'settings',{theme:'x'},false);
add('POS blob settings with stamp',actor('tm'),'write',D+'settings',{_by:'uid_tm',_at:'NOW',theme:'x'},true);
add('NEG unknown collection is default-deny (admin)',actor('admin'),'write',D+'secretStuff/n1',rec('n1','uid_admin'),false);
add('NEG unknown top-level path default-deny (admin)',actor('admin'),'write','/anything/else',{a:1},false);
add('NEG role perms read by unauthenticated',null,'read','/authz/rolePerms',null,false);
add('POS role perms readable by active user',actor('pilot'),'read','/authz/rolePerms',null,true);
add('NEG role perms readable by inactive user',{uid:'uid_off',role:'admin'},'read','/authz/rolePerms',null,false);
module.exports={cases,seed,NOW,roles,uidOf};
