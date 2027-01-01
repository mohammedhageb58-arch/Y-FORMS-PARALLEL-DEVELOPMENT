/* Y-FORMS 5B-S2 UI: Settings card "Data integrity and AI systems" (administrator only; application-level control). */
(()=>{if(window.__yfS2ui)return;window.__yfS2ui=1;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{try{YPTRMS.toast(m)}catch(e){console.warn(m)}};
function paint(){const pane=document.getElementById('tab-settings');if(!pane)return;let c=document.getElementById('yfS2Card');const adm=window.YData&&YData.isAdmin();
 if(!adm){if(c)c.remove();return}
 if(!c){c=document.createElement('section');c.id='yfS2Card';c.className='card';c.style.cssText='margin:16px 0;padding:16px;border:1px solid #d9dde3;border-radius:14px;background:#fff';pane.appendChild(c)}
 const st=YMig.status(),cfg=YAI.get(),hv=YData.history.verify();
 const slots=[];cfg.providers.forEach(p=>p.configurations.forEach(g=>slots.push([g.key_slot_ref,p.provider_id+' / '+g.config_id])));
 const roles=YAI.ROLES.map(r=>'<li>'+esc(r)+': <b>'+esc(YAI.status(r).text)+'</b></li>').join('');
 const mon=YAI.monitor(),monH=Object.keys(mon).map(k=>'<li>'+esc(k)+' — requests '+mon[k].requests+', failures '+mon[k].failures+(mon[k].last_error_class?' (last: '+esc(mon[k].last_error_class)+')':'')+'</li>').join('')||'<li>No requests recorded</li>';
 c.innerHTML='<h3 style="margin:0 0 8px">Data integrity and AI systems</h3>'
 +'<p style="margin:0 0 8px;font-size:12px;color:#555">Administrator controls. These are application-level controls enforced in this browser, not server-side security.</p>'
 +'<h4>Data layer</h4><ul><li>Schema version: <b>'+esc(st.v)+'</b>; migrations: '+st.ledger.map(m=>esc(m.id+' '+m.status)).join(', ')+'</li><li>Official history entries: '+hv.entries+' — chain check: <b>'+(hv.tampered.length?'TAMPERING DETECTED ('+hv.tampered.length+')':'intact')+'</b></li><li>Snapshots held: '+st.snapshots.length+'</li></ul>'
 +'<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="yfSnapDl" '+(st.snapshots.length?'':'disabled')+'>Download latest snapshot</button><button class="btn" id="yfSnapRb" '+(st.snapshots.length?'':'disabled')+'>Restore latest snapshot</button></div>'
 +'<h4 style="margin-top:14px">AI providers</h4><p style="font-size:12px;color:#555">API keys are stored only on this device, are never synchronised, and are visible to anyone with access to this browser. Use a dedicated, replaceable key per provider and environment.</p><ul>'+roles+'</ul><ul style="font-size:12px">'+monH+'</ul>'
 +'<label style="font-size:12px">Provider configuration (JSON, keys not allowed)</label><textarea id="yfAiCfg" rows="12" style="width:100%;font:12px monospace" spellcheck="false">'+esc(JSON.stringify(cfg,null,1))+'</textarea>'
 +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn" id="yfAiSave">Validate and apply configuration</button><button class="btn" id="yfAiMonReset">Reset usage counters</button></div><div id="yfAiMsg" style="font-size:12px"></div>'
 +'<h4>Key slots (this device only)</h4>'+(slots.length?slots.map(([s,l],i)=>'<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><span style="min-width:160px;font-size:12px">'+esc(l)+' <code>'+esc(s)+'</code></span><input type="password" autocomplete="off" data-slot="'+esc(s)+'" placeholder="'+(YAI.hasKey(s)?'key stored — enter to replace':'paste key')+'" style="flex:1"><button class="btn" data-save-slot="'+esc(s)+'">Store key</button></div>').join(''):'<p style="font-size:12px">Add a configuration above to create key slots.</p>');
 const $=id=>c.querySelector(id);
 $('#yfSnapDl').onclick=()=>YMig.downloadSnapshot();
 $('#yfSnapRb').onclick=async()=>{if(window.YDS?await YDS.confirm('Current data is first copied to a recovery key, and the page reloads.',{title:'Restore the latest pre-migration snapshot?',confirmLabel:'Restore snapshot',danger:true}):false)YMig.rollback(YMig.snapshots().slice(-1)[0])};
 $('#yfAiMonReset').onclick=()=>{YAI.resetMonitor();paint()};
 $('#yfAiSave').onclick=()=>{let j;try{j=JSON.parse($('#yfAiCfg').value)}catch(e){$('#yfAiMsg').innerHTML='<span style="color:#b91c1c">Not valid JSON: '+esc(e.message)+'</span>';return}
  const r=YAI.save(j);if(r.ok){toast('AI configuration saved');paint()}else $('#yfAiMsg').innerHTML='<span style="color:#b91c1c">'+r.errors.map(esc).join('<br>')+'</span>'};
 c.querySelectorAll('[data-save-slot]').forEach(b=>b.onclick=()=>{const s=b.dataset.saveSlot,i=c.querySelector('[data-slot="'+s+'"]'),r=YAI.setKey(s,i.value);i.value='';if(r.ok){toast('Key saved on this device');paint()}else toast(r.errors[0])})}
document.addEventListener('yptrms:tab',e=>{if(e.detail==='settings')setTimeout(paint,120)});document.addEventListener('yptrms:login',()=>setTimeout(paint,600));
window.YS2UI={paint};
})();
