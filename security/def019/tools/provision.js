// Trusted provisioning tool (Firebase Admin SDK). Roles are assigned ONLY here, never from the browser. NOT executed in the authoring environment.
// Uses Application Default Credentials (gcloud auth / service identity). Contains and requires NO key material.
// Usage:
//   node tools/provision.js seed-roles   --project <id> [--emulator] [--allow-draft]
//   node tools/provision.js set-user     --project <id> --uid <firebaseUid> --role <roleKey> --staff-id <id> [--emulator] [--allow-draft]
//   node tools/provision.js deactivate   --project <id> --uid <firebaseUid> [--emulator]
const fs=require('fs'),path=require('path');
const a=process.argv.slice(2),cmd=a[0],o={};for(let i=1;i<a.length;i++){if(a[i].startsWith('--')){const k=a[i].slice(2);o[k]=(a[i+1]&&!a[i+1].startsWith('--'))?a[++i]:true}}
const M=JSON.parse(fs.readFileSync(path.join(__dirname,'..','matrix.json'),'utf8'));
function die(m){console.error('REFUSED: '+m);process.exit(2)}
if(!o.project)die('--project is required');
if(!o.emulator){if(M.status!=='APPROVED'||!M.approvedBy)die('matrix.json is not APPROVED (status='+M.status+'). Production provisioning needs an approved matrix with approvedBy set by the organisation.')}
else if(M.status!=='APPROVED'&&!o['allow-draft'])die('draft matrix: pass --allow-draft to use it against the emulator only');
if(o.emulator)process.env.FIREBASE_DATABASE_EMULATOR_HOST=process.env.FIREBASE_DATABASE_EMULATOR_HOST||'127.0.0.1:9000';
const admin=require('firebase-admin');admin.initializeApp({projectId:o.project,databaseURL:o.emulator?`http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST}?ns=${o.project}`:`https://${o.project}-default-rtdb.firebaseio.com`});
const db=admin.database();
(async()=>{
 if(cmd==='seed-roles'){const rp={};for(const [r,d] of Object.entries(M.roles)){rp[r]={};for(const p of Object.keys(M.permissions))rp[r][p]=d.grants.includes(p)}await db.ref('authz/rolePerms').set(rp);console.log('rolePerms seeded for',Object.keys(rp).join(', '))}
 else if(cmd==='set-user'){if(!M.roles[o.role])die('unknown role '+o.role);if(!o.uid||!o['staff-id'])die('--uid and --staff-id required');
  await admin.auth().setCustomUserClaims(o.uid,{role:o.role});await db.ref('authz/users/'+o.uid).set({role:o.role,active:true,staffId:String(o['staff-id']),provisionedAt:admin.database.ServerValue.TIMESTAMP});
  await db.ref('yforms/v1/data/history').push({_by:'provisioning-tool',_at:admin.database.ServerValue.TIMESTAMP,byUid:'provisioning-tool',action:'ROLE_SET '+o.role+' for '+o.uid});console.log('claims and authz record set for',o.uid)}
 else if(cmd==='deactivate'){if(!o.uid)die('--uid required');await db.ref('authz/users/'+o.uid+'/active').set(false);await admin.auth().revokeRefreshTokens(o.uid);console.log('deactivated and tokens revoked',o.uid)}
 else die('unknown command');process.exit(0)})().catch(e=>{console.error(e.message);process.exit(1)});
