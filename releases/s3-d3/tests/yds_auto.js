// Test helper: answers real in-app dialogs (YDS in the remediation build, YDialog in the Gemini canonical build) by clicking their real buttons.
// Queue values: undefined = accept (keep default text), null = cancel, string = fill the input then accept.
exports.src=`(()=>{window.__ydsQ=[];window.__ydsLog=[];const go=()=>{const mo=new MutationObserver(()=>{
 let d=document.querySelector('.yfds-dlg'),kind='yds';if(!d){const o=[...document.querySelectorAll('.mo')].find(x=>x.querySelector('#ydCancel,#ydConfirm,#ydSubmit,#ydOk'));if(o){d=o;kind='yd'}}
 if(!d||d.__auto)return;d.__auto=1;window.__ydsLog.push(((d.querySelector('h2,h3')||{}).textContent||'')+'|'+kind);
 setTimeout(()=>{const v=window.__ydsQ.length?window.__ydsQ.shift():undefined;const inp=d.querySelector('input,textarea');
  if(kind==='yds'){const b=d.querySelectorAll('.yfds-btn');if(v===null){b[0].click();return}if(typeof v==='string'&&inp){inp.value=v}b[b.length-1].click()}
  else{const c=d.querySelector('#ydCancel'),ok=d.querySelector('#ydConfirm,#ydSubmit,#ydOk');if(v===null&&c){c.click();return}if(typeof v==='string'&&inp){inp.value=v}ok.click()}},60)});mo.observe(document.documentElement,{childList:true,subtree:true})};if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()`;
