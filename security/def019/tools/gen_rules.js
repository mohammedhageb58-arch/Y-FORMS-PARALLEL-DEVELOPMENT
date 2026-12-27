// Generates database.rules.json from matrix.json so rules and matrix cannot drift. No keys, no network.
const fs=require('fs'),path=require('path');
const M=JSON.parse(fs.readFileSync(path.join(__dirname,'..','matrix.json'),'utf8'));
const ACTIVE="auth != null && auth.token.role != null && root.child('authz/users/'+auth.uid+'/active').val() === true && root.child('authz/users/'+auth.uid+'/role').val() === auth.token.role";
const P=p=>`root.child('authz/rolePerms/'+auth.token.role+'/${p}').val() === true`;
const STAMP="newData.child('_by').val() === auth.uid && newData.child('_at').val() === now";
function gen(){
 const data={};
 for(const [col,s] of Object.entries(M.collections)){
  const rd=s.read==='ANY_ACTIVE'?ACTIVE:`${ACTIVE} && ${P(s.read)}`;
  const wr=s.write==='ANY_ACTIVE'?ACTIVE:`${ACTIVE} && ${P(s.write)}`;
  const node={'.read':rd};
  if(s.mode==='blob'){node['.write']=wr;node['.validate']=`newData.hasChildren(['_by','_at']) && ${STAMP}`}
  else{
   const rec={'.validate':`newData.hasChildren(['id','_by','_at']) && newData.child('id').val() === $id && ${STAMP}`};
   if(s.mode==='appendonly')rec['.write']=`!data.exists() && newData.exists() && ${wr}`;
   else if(s.mode==='versioned')rec['.write']=`newData.exists() && !data.child('superseded_by').exists() && ${wr}`;
   else if(s.mode==='official')rec['.write']=`newData.exists() && ${wr}`;
   else rec['.write']=s.delete?wr:`newData.exists() && ${wr}`;
   if(s.mode==='appendonly'&&col!=='migrations')rec['.validate']=`newData.hasChildren(['id','_by','_at','byUid','action']) && newData.child('id').val() === $id && newData.child('byUid').val() === auth.uid && ${STAMP}`;
   node['$id']=rec}
  data[col]=node}
 return {rules:{
  '.read':false,'.write':false,
  authz:{'.read':false,'.write':false,
   users:{'$uid':{'.read':"auth != null && auth.uid === $uid",'.write':false}},
   rolePerms:{'.read':ACTIVE,'.write':false}},
  yforms:{v1:{'.read':false,'.write':false,
   meta:{'.read':ACTIVE,'.write':false},
   data}},
  yptrms_state:{'.read':false,'.write':false}}}}
if(require.main===module){const out=JSON.stringify(gen(),null,2)+'\n';const f=path.join(__dirname,'..','database.rules.json');if(process.argv.includes('--check')){process.exit(fs.readFileSync(f,'utf8')===out?0:1)}fs.writeFileSync(f,out);console.log('wrote',f)}
module.exports={gen,M};
