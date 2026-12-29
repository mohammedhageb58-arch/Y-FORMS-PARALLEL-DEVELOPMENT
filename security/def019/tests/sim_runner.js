// SIMULATED rules evaluation: a small purpose-built evaluator of Realtime Database rule expressions. It is NOT the Firebase emulator and
// can differ from production semantics. It exists to catch logic errors in the rules before the emulator suite is run by an independent verifier.
const fs=require('fs'),path=require('path');const {cases,seed,NOW}=require('./cases.js');
const RULES=JSON.parse(fs.readFileSync(path.join(__dirname,'..','database.rules.json'),'utf8')).rules;
class Snap{constructor(v){this.v=v===undefined?null:v}
 child(p){let v=this.v;for(const k of String(p).split('/').filter(Boolean)){v=v&&typeof v==='object'&&k in v?v[k]:null}return new Snap(v)}
 val(){return this.v}exists(){return this.v!==null&&this.v!==undefined}
 hasChildren(a){if(!this.v||typeof this.v!=='object')return false;return !a||a.every(k=>this.v[k]!==undefined&&this.v[k]!==null)}}
const get=(o,segs)=>{let v=o;for(const k of segs){v=v&&typeof v==='object'&&k in v?v[k]:null}return v===undefined?null:v};
const setv=(o,segs,val)=>{const r=JSON.parse(JSON.stringify(o||{}));if(!segs.length)return val;let c=r;for(let i=0;i<segs.length-1;i++){if(!c[segs[i]]||typeof c[segs[i]]!=='object')c[segs[i]]={};c=c[segs[i]]}if(val===null)delete c[segs[segs.length-1]];else c[segs[segs.length-1]]=val;return r};
function ev(expr,env){if(typeof expr==='boolean')return expr;const names=Object.keys(env);return !!new Function(...names,'return ('+expr+');')(...names.map(n=>env[n]))}
function walk(segs){const chain=[];let node=RULES,vars={};chain.push({node,vars:{...vars}});for(const s of segs){let nx=null;if(node[s]&&typeof node[s]==='object'&&!s.startsWith('.'))nx=node[s];else{const dk=Object.keys(node).find(k=>k.startsWith('$'));if(dk){vars[dk]=s;nx=node[dk]}}if(!nx)break;node=nx;chain.push({node,vars:{...vars}})}return {chain,matched:chain.length-1===segs.length}}
function run(c,fixture){const segs=c.path.split('/').filter(Boolean);const auth=c.actor?{uid:c.actor.uid,token:{role:c.actor.role}}:null;
 const rootData=fixture;const w=walk(segs);
 const mk=(newRoot)=>(vars)=>({root:new Snap(rootData),auth,now:NOW,data:new Snap(get(rootData,segs)),newData:new Snap(newRoot===undefined?get(rootData,segs):get(newRoot,segs)),...vars});
 if(c.op==='read'){for(const {node,vars} of w.chain){if('.read' in node&&ev(node['.read'],mk()(vars)))return true}return false}
 const dat=c.data===null?null:JSON.parse(JSON.stringify(c.data),(k,v)=>v==='NOW'?NOW:v);const newRoot=setv(rootData,segs,dat);
 let granted=false;for(const {node,vars} of w.chain){if('.write' in node&&ev(node['.write'],mk(newRoot)(vars))){granted=true;break}}
 if(!granted)return false;
 if(dat!==null){const last=w.chain[w.chain.length-1];if(w.matched&&'.validate' in last.node&&!ev(last.node['.validate'],mk(newRoot)(last.vars)))return false}
 return true}
let pass=0,fail=0;const out=[];for(const c of cases){const got=run(c,seed());const ok=got===c.expect;ok?pass++:fail++;out.push({name:c.name,expect:c.expect,got,ok});if(!ok)console.log('FAIL',c.name,'expected',c.expect,'got',got)}
console.log('SIMULATED-RULES TOTAL '+pass+' pass '+fail+' fail ('+cases.length+' cases)');
fs.writeFileSync(path.join(__dirname,'sim_results.json'),JSON.stringify({class:'SIMULATED (own evaluator, not the Firebase emulator)',pass,fail,cases:out},null,1));process.exit(fail?1:0);
