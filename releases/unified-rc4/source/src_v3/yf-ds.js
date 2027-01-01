/* Y-FORMS shared design system v0.1 (DS-0). Tokens + non-blocking dialogs. Offline: system fonts only, no external requests.
   macOS-inspired: SF/system font stack, rounded surfaces, translucent sheets, 44px touch targets, bottom sheet on phones,
   centred card on iPad/desktop, logical (RTL-safe) properties, reduced-motion respected. */
(function(){
if(window.YDS)return;
const css=`
:root{--yfds-font:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Arabic","Segoe UI",system-ui,"Helvetica Neue","Noto Sans Arabic","Geeza Pro",Tahoma,sans-serif;
--yfds-fg:#1d1d1f;--yfds-fg2:#6e6e73;--yfds-bg:#ffffff;--yfds-bg2:#f5f5f7;--yfds-line:rgba(60,60,67,.18);--yfds-accent:#0a64d6;--yfds-accent-fg:#fff;--yfds-danger:#c4231a;--yfds-ok:#1a7f37;
--yfds-r1:8px;--yfds-r2:12px;--yfds-r3:18px;--yfds-s1:4px;--yfds-s2:8px;--yfds-s3:12px;--yfds-s4:16px;--yfds-s5:24px;--yfds-tap:44px;--yfds-shadow:0 12px 40px rgba(0,0,0,.28);
--yfds-t-body:15px;--yfds-t-small:13px;--yfds-t-title:17px}
.yfds-scrim{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.38);display:flex;align-items:center;justify-content:center;padding:var(--yfds-s4);font-family:var(--yfds-font);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.yfds-dlg{background:var(--yfds-bg);color:var(--yfds-fg);border-radius:var(--yfds-r3);box-shadow:var(--yfds-shadow);width:min(420px,100%);max-height:calc(100dvh - 32px);overflow:auto;padding:var(--yfds-s5) var(--yfds-s5) var(--yfds-s4);font-size:var(--yfds-t-body);line-height:1.45;text-align:start}
.yfds-dlg h2{margin:0 0 var(--yfds-s2);font-size:var(--yfds-t-title);font-weight:650}
.yfds-dlg p{margin:0 0 var(--yfds-s3);color:var(--yfds-fg2);white-space:pre-wrap;overflow-wrap:anywhere}
.yfds-dlg label{display:block;margin:0 0 var(--yfds-s1);font-size:var(--yfds-t-small);font-weight:600}
.yfds-dlg input,.yfds-dlg textarea{box-sizing:border-box;width:100%;min-height:var(--yfds-tap);padding:10px 12px;border:1px solid var(--yfds-line);border-radius:var(--yfds-r2);background:var(--yfds-bg2);color:var(--yfds-fg);font:inherit}
.yfds-dlg input:focus-visible,.yfds-dlg textarea:focus-visible,.yfds-btn:focus-visible{outline:3px solid color-mix(in srgb,var(--yfds-accent) 55%,transparent);outline-offset:1px}
.yfds-err{color:var(--yfds-danger);font-size:var(--yfds-t-small);min-height:1.2em;margin:var(--yfds-s1) 0 0}
.yfds-row{display:flex;gap:var(--yfds-s2);justify-content:flex-end;margin-top:var(--yfds-s4);flex-wrap:wrap}
.yfds-btn{min-height:var(--yfds-tap);min-width:88px;padding:0 var(--yfds-s4);border-radius:var(--yfds-r2);border:1px solid var(--yfds-line);background:var(--yfds-bg2);color:var(--yfds-fg);font:inherit;font-weight:600;cursor:pointer}
.yfds-btn-primary{background:var(--yfds-accent);border-color:transparent;color:var(--yfds-accent-fg)}
.yfds-btn-danger{background:var(--yfds-danger);border-color:transparent;color:#fff}
@media (max-width:600px){.yfds-scrim{align-items:flex-end;padding:0}.yfds-dlg{width:100%;border-end-start-radius:0;border-end-end-radius:0;padding-bottom:max(var(--yfds-s4),env(safe-area-inset-bottom))}.yfds-row{flex-direction:column-reverse}.yfds-row .yfds-btn{width:100%}}
@media (prefers-reduced-motion:no-preference){.yfds-dlg{animation:yfdsIn .16s ease-out}@keyframes yfdsIn{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}}
`;
const st=document.createElement('style');st.id='yfds-style';st.textContent=css;(document.head||document.documentElement).appendChild(st);
let chain=Promise.resolve();let seq=0;let pre=null;
function dialog(o){o=o||{};const run=()=>new Promise(res=>{const id='yfds'+(++seq),prev=document.activeElement;
 const sc=document.createElement('div');sc.className='yfds-scrim';sc.setAttribute('data-yfds','1');
 const d=document.createElement('div');d.className='yfds-dlg';d.setAttribute('role',o.input?'dialog':(o.danger?'alertdialog':'dialog'));d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby',id+'t');if(o.message)d.setAttribute('aria-describedby',id+'m');
 const h=document.createElement('h2');h.id=id+'t';h.textContent=o.title||'';d.appendChild(h);
 if(o.message){const p=document.createElement('p');p.id=id+'m';p.textContent=o.message;d.appendChild(p)}
 let inp=null,err=null;
 if(o.input){const lb=document.createElement('label');lb.htmlFor=id+'i';lb.textContent=o.input.label||'';d.appendChild(lb);inp=document.createElement(o.input.multiline?'textarea':'input');inp.id=id+'i';if(o.input.multiline)inp.rows=3;else inp.type='text';inp.value=o.input.value||'';if(o.input.placeholder)inp.placeholder=o.input.placeholder;inp.setAttribute('aria-describedby',id+'e');d.appendChild(inp);err=document.createElement('div');err.className='yfds-err';err.id=id+'e';err.setAttribute('role','alert');d.appendChild(err)}
 const row=document.createElement('div');row.className='yfds-row';
 const no=document.createElement('button');no.type='button';no.className='yfds-btn';no.textContent=o.cancelLabel||'Cancel';
 const yes=document.createElement('button');yes.type='button';yes.className='yfds-btn '+(o.danger?'yfds-btn-danger':'yfds-btn-primary');yes.textContent=o.confirmLabel||'OK';
 if(o.noCancel)no.style.display='none';row.appendChild(no);let th=null;if(o.third){th=document.createElement('button');th.type='button';th.className='yfds-btn';th.textContent=o.third;th.onclick=()=>done({ok:false,value:'third'});row.appendChild(th)}row.appendChild(yes);d.appendChild(row);sc.appendChild(d);
 const done=r=>{document.removeEventListener('keydown',key,true);sc.remove();try{prev&&prev.focus&&prev.focus()}catch(e){}res(r)};
 const ok=()=>{let v=null;if(inp){v=inp.value.trim();if(o.input.required&&!v){err.textContent=o.input.requiredMessage||'This field is required.';inp.focus();return}if(o.input.validate){const m=o.input.validate(v);if(m){err.textContent=m;inp.focus();return}}}done({ok:true,value:v})};
 const key=e=>{if(!sc.isConnected)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done({ok:false,value:null})}else if(e.key==='Enter'&&!(inp&&inp.tagName==='TEXTAREA')&&document.activeElement!==no){e.preventDefault();e.stopPropagation();ok()}else if(e.key==='Tab'){const f=[...d.querySelectorAll('input,textarea,button')].filter(x=>x.offsetParent!==null||x===document.activeElement);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===f.length-1)){e.preventDefault();f[0].focus()}}};
 yes.onclick=ok;no.onclick=()=>done({ok:false,value:null});sc.addEventListener('mousedown',e=>{if(e.target===sc&&!o.danger)done({ok:false,value:null})});
 document.addEventListener('keydown',key,true);document.body.appendChild(sc);(inp||(o.danger?no:yes)).focus()});
 const p=chain.then(run);chain=p.catch(()=>{});return p}
window.YDS={dialog,
 confirm:(msg,o)=>dialog(Object.assign({title:'Please confirm',message:msg,confirmLabel:'Continue'},o||{})).then(r=>r.ok),
 prompt:(label,o)=>{o=o||{};return dialog({title:o.title||label,message:o.message,confirmLabel:o.confirmLabel||'OK',danger:o.danger,input:{label:o.title?label:'',value:o.value,required:o.required,multiline:o.multiline,validate:o.validate,requiredMessage:o.requiredMessage,placeholder:o.placeholder}}).then(r=>r.ok?r.value:null)},
 alert:(msg,o)=>dialog(Object.assign({title:'Notice',message:msg,confirmLabel:'OK',noCancel:true},o||{})).then(()=>true),
 /* syncConfirm: for legacy synchronous call sites (a synchronous confirm-then-return pattern). First call opens the dialog and returns false; on accept the originating
    control is re-clicked once (after the baseline double-click guard window) and this call then returns true. */
 syncConfirm:(msg,o)=>{if(pre&&pre.k===msg&&Date.now()-pre.t<5000){pre=null;return true}
  const ev=window.event,t0=Date.now();let tg=ev&&ev.target;try{tg=tg&&tg.closest&&(tg.closest('button,a,[role=button]')||tg)}catch(e){}
  dialog(Object.assign({title:'Please confirm',message:msg,confirmLabel:'Continue'},o||{})).then(r=>{if(r.ok&&tg&&tg.isConnected){setTimeout(()=>{pre={k:msg,t:Date.now()};tg.click()},Math.max(0,800-(Date.now()-t0)))}});return false},
 version:'DS-0.2'};
})();
