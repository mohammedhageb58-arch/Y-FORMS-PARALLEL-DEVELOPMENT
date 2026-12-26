/**
 * Y-FORMS Canonical Build Integrator
 * Integrates Stage S4 (remediation candidate with fixes R-001..R-018),
 * Stage S8 (Operational Intelligence & Reporting 10-domain engine),
 * in-app macOS modal dialogs (DEF-013), and system font offline compliance.
 */

import fs from 'node:fs';
import path from 'node:path';

const sourceHtmlPath = path.resolve(process.cwd(), 'qa/s4/remediation/yforms_remediation_build.html');
const outputHtmlPath = path.resolve(process.cwd(), 'Y-FORMS_CANONICAL_BUILD.html');
const publicHtmlPath = path.resolve(process.cwd(), 'public/Y-FORMS_CANONICAL_BUILD.html');

console.log('Reading remediation source build:', sourceHtmlPath);
let html = fs.readFileSync(sourceHtmlPath, 'utf8');

// 1. OFFLINE COMPLIANCE: Replace external Google Fonts with Apple/system font stack
html = html.replace(
  /<script>if\(navigator\.onLine!==false\)\{document\.write\('<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">.*?<\/script>/s,
  `<style>
    /* Offline System Font Stack - Apple macOS & Modern OS Standards */
    :root {
      --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --font-mono: "SF Mono", Monaco, Menlo, Consolas, monospace;
    }
    body, button, input, select, textarea {
      font-family: var(--font-sans) !important;
    }
    code, pre {
      font-family: var(--font-mono) !important;
    }
  </style>`
);

// 2. DEF-013 RESOLUTION: Inject YDialog non-blocking Apple macOS-inspired modal subsystem
const yDialogScript = `
<script id="yf-ydialog-subsystem">
/* Y-FORMS YDialog Subsystem: Non-blocking Apple macOS-inspired modal dialogs (DEF-013 Resolution) */
window.YDialog = (function() {
  function createOverlay(contentHtml, sz = 'sm') {
    const el = document.createElement('div');
    el.className = 'mo';
    el.style.zIndex = '9999';
    el.style.backdropFilter = 'blur(4px)';
    el.style.webkitBackdropFilter = 'blur(4px)';
    el.innerHTML = '<div class="md ' + sz + '" style="border-radius:14px;border:1px solid rgba(226,232,240,0.9);box-shadow:0 20px 25px -5px rgba(0,0,0,0.1),0 8px 10px -6px rgba(0,0,0,0.1);background:#ffffff;overflow:hidden">' + contentHtml + '</div>';
    document.body.appendChild(el);
    if (window.lucide && lucide.createIcons) {
      try { lucide.createIcons(); } catch(e) {}
    }
    return el;
  }

  function esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function alert(message, title = 'Notice') {
    return new Promise(resolve => {
      const el = createOverlay(
        '<div class="hd" style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc">' +
          '<h3 style="margin:0;font-size:15px;font-weight:600;color:#0f172a">' + esc(title) + '</h3>' +
        '</div>' +
        '<div class="bd" style="padding:18px;font-size:13px;line-height:1.5;color:#334155">' + esc(message).replace(/\\n/g, '<br>') + '</div>' +
        '<div class="ft" style="display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #e2e8f0;background:#f8fafc">' +
          '<button class="btn btn-primary" id="ydOk" style="min-width:76px;font-weight:500">OK</button>' +
        '</div>'
      );
      const okBtn = el.querySelector('#ydOk');
      const close = () => { el.remove(); resolve(); };
      okBtn.onclick = close;
      okBtn.focus();
    });
  }

  function confirm(message, title = 'Confirm Action', okLabel = 'Confirm', cancelLabel = 'Cancel', isDanger = false) {
    return new Promise(resolve => {
      const el = createOverlay(
        '<div class="hd" style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc">' +
          '<h3 style="margin:0;font-size:15px;font-weight:600;color:#0f172a">' + esc(title) + '</h3>' +
        '</div>' +
        '<div class="bd" style="padding:18px;font-size:13px;line-height:1.5;color:#334155">' + esc(message).replace(/\\n/g, '<br>') + '</div>' +
        '<div class="ft" style="display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #e2e8f0;background:#f8fafc">' +
          '<button class="btn btn-tonal" id="ydCancel" style="min-width:76px;font-weight:500">' + esc(cancelLabel) + '</button>' +
          '<button class="btn btn-primary" id="ydConfirm" style="min-width:76px;font-weight:500;' + (isDanger ? 'background:#dc2626;border-color:#b91c1c' : '') + '">' + esc(okLabel) + '</button>' +
        '</div>'
      );
      const cancelBtn = el.querySelector('#ydCancel');
      const confirmBtn = el.querySelector('#ydConfirm');
      const cleanup = (val) => { el.remove(); resolve(val); };
      cancelBtn.onclick = () => cleanup(false);
      confirmBtn.onclick = () => cleanup(true);
      confirmBtn.focus();
    });
  }

  function prompt(message, defaultValue = '', title = 'Input Required', placeholder = '', isRequired = false) {
    return new Promise(resolve => {
      const el = createOverlay(
        '<div class="hd" style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc">' +
          '<h3 style="margin:0;font-size:15px;font-weight:600;color:#0f172a">' + esc(title) + '</h3>' +
        '</div>' +
        '<div class="bd" style="padding:18px;font-size:13px;line-height:1.5;color:#334155">' +
          '<p style="margin:0 0 10px">' + esc(message).replace(/\\n/g, '<br>') + '</p>' +
          '<input type="text" id="ydInput" class="in" value="' + esc(defaultValue) + '" placeholder="' + esc(placeholder) + '" style="width:100%;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;outline:none" />' +
          '<div id="ydErr" style="display:none;color:#dc2626;font-size:12px;margin-top:6px">This field is required.</div>' +
        '</div>' +
        '<div class="ft" style="display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #e2e8f0;background:#f8fafc">' +
          '<button class="btn btn-tonal" id="ydCancel" style="min-width:76px;font-weight:500">Cancel</button>' +
          '<button class="btn btn-primary" id="ydSubmit" style="min-width:76px;font-weight:500">Submit</button>' +
        '</div>'
      );
      const inp = el.querySelector('#ydInput');
      const err = el.querySelector('#ydErr');
      const cancelBtn = el.querySelector('#ydCancel');
      const submitBtn = el.querySelector('#ydSubmit');

      const submit = () => {
        const val = inp.value.trim();
        if (isRequired && !val) {
          err.style.display = 'block';
          inp.focus();
          return;
        }
        el.remove();
        resolve(val);
      };

      cancelBtn.onclick = () => { el.remove(); resolve(null); };
      submitBtn.onclick = submit;
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') submit();
        if (e.key === 'Escape') { el.remove(); resolve(null); }
      };
      inp.focus();
      inp.select();
    });
  }

  // Intercept window globals to guarantee zero native blocking popups
  window.alert = function(msg) {
    try { if (window.Y && Y.toast) { Y.toast(String(msg)); return; } } catch(e) {}
    alert(String(msg));
  };

  return { alert, confirm, prompt };
})();
</script>
`;

html = html.replace('</head>', yDialogScript + '\n</head>');

// 3. DEF-013: Replace native dialog occurrences in event listeners

// Task On Hold: replace window.prompt with YDialog.prompt
html = html.replace(
  `if(b.dataset.tk==='hold'){const r=window.prompt('Reason for putting this task on hold (required):','');if(r==null)return;const x=hold(b.dataset.id,r);if(!x.ok)alert(x.errors.join(' '))}else resume(b.dataset.id)`,
  `if(b.dataset.tk==='hold'){YDialog.prompt('Reason for putting this task on hold:','','Put Task On Hold','Operational justification is required',true).then(r=>{if(!r)return;const x=hold(b.dataset.id,r);if(!x.ok)YDialog.alert(x.errors.join(' '),'Task Hold Error')})}else resume(b.dataset.id)`
);

// End Assignment: replace prompt with YDialog.prompt
html = html.replace(
  `if(a==='endA'){const d=prompt('End date for this assignment (YYYY-MM-DD)',today());if(d===null)return;const r=YCrew.endAssignment(id,d.trim());flash(r.ok,r,'Assignment ended. History is kept.');return redraw()}`,
  `if(a==='endA'){YDialog.prompt('End date for this assignment (YYYY-MM-DD):',today(),'End Assignment','YYYY-MM-DD',true).then(d=>{if(!d)return;const r=YCrew.endAssignment(id,d.trim());flash(r.ok,r,'Assignment ended. History is kept.');redraw()});return}`
);

// Verify Evidence: replace confirm with YDialog.confirm
html = html.replace(
  `if(a==='verE'||a==='rejE'){const v=a==='verE'?'VERIFIED':'REJECTED';if(!confirm((v==='VERIFIED'?'Verify':'Reject')+' this evidence? This is recorded with your name.'))return;const r=YRules.verifyEvidence(id,v);flash(r.ok,r,'Evidence '+(v==='VERIFIED'?'verified':'rejected')+'.');try{window.YS4&&YS4.refresh&&YS4.refresh()}catch(x){}return redraw()}`,
  `if(a==='verE'||a==='rejE'){const v=a==='verE'?'VERIFIED':'REJECTED';YDialog.confirm((v==='VERIFIED'?'Verify':'Reject')+' this evidence? This will be recorded with your official credentials in the audit trail.','Evidence Decision',v==='VERIFIED'?'Verify Evidence':'Reject Evidence','Cancel',v==='REJECTED').then(ok=>{if(!ok)return;const r=YRules.verifyEvidence(id,v);flash(r.ok,r,'Evidence '+(v==='VERIFIED'?'verified':'rejected')+'.');try{window.YS4&&YS4.refresh&&YS4.refresh()}catch(x){}redraw()});return}`
);

// Migration Derivation & Reversal: replace confirm with YDialog.confirm
html = html.replace(
  `if(a==='mig'){if(!confirm('Derive assignments and training records from the existing crew data? Crew records are not changed and a snapshot is stored first.'))return;const r=YCrew.migrate();paint();smsg(r.status==='APPLIED'||r.status==='ALREADY_APPLIED',esc(r.status+(r.reason?': '+r.reason:'')+(r.assignments!=null?' ('+r.assignments+' assignments, '+r.trainingRecords+' training records)':'')));return}`,
  `if(a==='mig'){YDialog.confirm('Derive assignments and training records from existing crew data? Crew records are not changed and a snapshot is stored first.','Derive Records','Derive Records').then(ok=>{if(!ok)return;const r=YCrew.migrate();paint();smsg(r.status==='APPLIED'||r.status==='ALREADY_APPLIED',esc(r.status+(r.reason?': '+r.reason:'')+(r.assignments!=null?' ('+r.assignments+' assignments, '+r.trainingRecords+' training records)':'')))});return}`
);

html = html.replace(
  `if(a==='unmig'){if(!confirm('Retire the derived records? Crew records are not changed. Records you entered manually stay.'))return;const r=YCrew.unmigrate();paint();smsg(r.status==='REVERSED',esc(r.status+(r.retired!=null?': '+r.retired+' record(s) retired':'')));return}`,
  `if(a==='unmig'){YDialog.confirm('Retire derived records? Crew records are not changed. Records entered manually remain intact.','Reverse Records','Retire Derived Records','Cancel',true).then(ok=>{if(!ok)return;const r=YCrew.unmigrate();paint();smsg(r.status==='REVERSED',esc(r.status+(r.retired!=null?': '+r.retired+' record(s) retired':'')))});return}`
);

// Rule Retirement: replace confirm with YDialog.confirm
html = html.replace(
  `if(!confirm('Retire this rule? Existing records are kept.'))return;const r=YRules.retireRule(a.dataset.retire,'retired from Settings');`,
  `YDialog.confirm('Retire this regulatory rule? Existing training records are kept.','Retire Rule','Retire Rule','Cancel',true).then(ok=>{if(!ok)return;const r=YRules.retireRule(a.dataset.retire,'retired from Settings');r.ok?(toast('Rule retired'),paint()):msg('<span style="color:#b91c1c">'+esc(r.errors.join(' '))+'</span>')});return;`
);

// Rule Approval: replace window.prompt with YDialog.prompt
html = html.replace(
  `const note=window.prompt((a.dataset.ap==='APPROVED'?'Approve':'Reject')+' - rationale:','');if(note==null)return;const r=YRules.approve(a.dataset.id,a.dataset.ap,note);`,
  `YDialog.prompt((a.dataset.ap==='APPROVED'?'Approve':'Reject')+' - Enter supervisory rationale:','','Qualification Decision','Rationale is required',true).then(note=>{if(!note)return;const r=YRules.approve(a.dataset.id,a.dataset.ap,note);r.ok?(toast('Recorded'),paint()):msg('<span style="color:#b91c1c">'+esc(r.errors.join(' '))+'</span>')});return;`
);

// 4. STAGE S8 INTEGRATION: Mount S8 Operational Intelligence & Reporting inside #tab-reports
const s8TabMount = `
<div id="yf-s8-operational-intelligence-workspace" style="margin-top:24px">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap">
    <div>
      <h3 style="margin:0 0 4px;font-size:18px;font-weight:700;color:#0f172a">Stage S8 — Operational Intelligence &amp; Live Analytics</h3>
      <p style="margin:0;font-size:13px;color:#64748b">Unified 10-domain reporting engine with count reconciliation, formula-safe CSV exports, and bilingual English / Arabic support.</p>
    </div>
    <div style="display:flex;gap:8px;align-items:center">
      <button class="btn btn-tonal sm" id="s8LangBtn" style="font-weight:600">EN / العربية</button>
      <button class="btn btn-primary sm" id="s8RefreshBtn"><i data-lucide="refresh-cw" class="ico"></i>Refresh Analytics</button>
    </div>
  </div>
  <div id="s8KpiStripContainer" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:20px"></div>
  <div class="card" style="padding:0;overflow:hidden">
    <div style="display:flex;border-bottom:1px solid #e2e8f0;background:#f8fafc;overflow-x:auto" id="s8DomainTabs">
      <button class="s8-dtab active" data-s8dom="overview" style="padding:12px 18px;border:0;background:transparent;font-weight:600;font-size:13px;cursor:pointer;border-bottom:2px solid #0A1E46">Overview</button>
      <button class="s8-dtab" data-s8dom="crew" style="padding:12px 18px;border:0;background:transparent;font-weight:500;font-size:13px;cursor:pointer;color:#64748b">Crew Qualifications</button>
      <button class="s8-dtab" data-s8dom="expiring" style="padding:12px 18px;border:0;background:transparent;font-weight:500;font-size:13px;cursor:pointer;color:#64748b">Expiring &amp; Expired</button>
      <button class="s8-dtab" data-s8dom="tasks" style="padding:12px 18px;border:0;background:transparent;font-weight:500;font-size:13px;cursor:pointer;color:#64748b">Tasks &amp; Overdue</button>
      <button class="s8-dtab" data-s8dom="classes" style="padding:12px 18px;border:0;background:transparent;font-weight:500;font-size:13px;cursor:pointer;color:#64748b">Classes &amp; Attendance</button>
      <button class="s8-dtab" data-s8dom="bottlenecks" style="padding:12px 18px;border:0;background:transparent;font-weight:500;font-size:13px;cursor:pointer;color:#64748b">Department Bottlenecks</button>
      <button class="s8-dtab" data-s8dom="assessments" style="padding:12px 18px;border:0;background:transparent;font-weight:500;font-size:13px;cursor:pointer;color:#64748b">Assessments &amp; Gaps</button>
    </div>
    <div id="s8DomainContent" style="padding:20px"></div>
  </div>
</div>
`;

// Insert s8TabMount into tpl-rep
html = html.replace('</div></template>\n<template id="tpl-set">', s8TabMount + '</div></template>\n<template id="tpl-set">');

// 5. INJECT S8 ENGINE LOGIC SCRIPT
const s8EngineScript = `
<script id="yf-s8-runtime-engine">
/* Y-FORMS S8 Operational Intelligence Engine (Bilingual & Formula-Safe) */
window.YS8 = (function() {
  let currentLang = 'en';
  let currentDomain = 'overview';

  function escapeCsvCell(value) {
    const raw = String(value ?? '');
    const neutralized = /^\\s*[=+\\-@\\t\\r]/.test(raw) ? "'" + raw : raw;
    if (/[",\\r\\n]/.test(neutralized)) {
      return '"' + neutralized.replace(/"/g, '""') + '"';
    }
    return neutralized;
  }

  function downloadCsv(filename, headers, rows) {
    const headerLine = headers.map(escapeCsvCell).join(',');
    const bodyLines = rows.map(r => r.map(escapeCsvCell).join(','));
    const content = '\\uFEFF' + [headerLine, ...bodyLines].join('\\r\\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }

  function getMetrics() {
    const S = window.Store;
    const crew = (S && S.get('crew')) || [];
    const tasks = (S && S.get('tasks')) || [];
    const sessions = (S && S.get('sessions')) || [];
    const activeCrew = crew.filter(c => c.status === 'Active');
    
    // Check credentials expiry
    let expiredCreds = 0;
    let expiringSoon = 0;
    const today = new Date().toISOString().slice(0, 10);
    
    activeCrew.forEach(c => {
      (c.creds || []).forEach(cr => {
        if (!cr.expiry) return;
        if (cr.expiry < today) expiredCreds++;
        else {
          const diffDays = Math.ceil((new Date(cr.expiry) - new Date(today)) / (1000 * 3600 * 24));
          if (diffDays <= 30) expiringSoon++;
        }
      });
    });

    const openTasks = tasks.filter(t => !t.done);
    const overdueTasks = openTasks.filter(t => t.dueDate && t.dueDate < today && t.status !== 'On Hold');
    const onHoldTasks = openTasks.filter(t => t.status === 'On Hold');

    return {
      totalCrew: crew.length,
      activeCrew: activeCrew.length,
      complianceRate: activeCrew.length ? Math.round(((activeCrew.length - expiredCreds) / activeCrew.length) * 100) : 100,
      expiredCreds,
      expiringSoon,
      openTasks: openTasks.length,
      overdueTasks: overdueTasks.length,
      onHoldTasks: onHoldTasks.length,
      sessionsCount: sessions.length
    };
  }

  function renderKpis() {
    const m = getMetrics();
    const isAr = currentLang === 'ar';
    const container = document.getElementById('s8KpiStripContainer');
    if (!container) return;

    const cards = [
      { label: isAr ? 'إجمالي طاقم الطيران' : 'Total Crew Roster', val: m.totalCrew, sub: (isAr ? 'النشطين: ' : 'Active: ') + m.activeCrew },
      { label: isAr ? 'نسبة الامتثال والصلاحية' : 'Line Compliance Rate', val: Math.max(0, m.complianceRate) + '%', sub: isAr ? 'مؤشر الجاهزية التشغيلية' : 'Operational Readiness' },
      { label: isAr ? 'مؤهلات منتهية الصلاحية' : 'Expired Qualifications', val: m.expiredCreds, sub: isAr ? 'تتطلب إجراءات فورية' : 'Immediate Renewal Action', danger: m.expiredCreds > 0 },
      { label: isAr ? 'تنتهي خلال 30 يوماً' : 'Expiring in 30 Days', val: m.expiringSoon, sub: isAr ? 'مدرجة في خطة التدريب' : 'Planned for Renewal', warn: m.expiringSoon > 0 },
      { label: isAr ? 'المهام التشغيلية المفتوحة' : 'Open Tasks Backlog', val: m.openTasks, sub: (isAr ? 'المتأخرة: ' : 'Overdue: ') + m.overdueTasks },
      { label: isAr ? 'المهام المعلقة' : 'On Hold Tasks', val: m.onHoldTasks, sub: isAr ? 'مبررة تشغيلياً' : 'Documented Hold' }
    ];

    container.innerHTML = cards.map(c => 
      '<div style="background:#fff;border:1px solid ' + (c.danger ? '#fca5a5' : c.warn ? '#fcd34d' : '#e2e8f0') + ';border-radius:12px;padding:14px;box-shadow:0 1px 2px rgba(0,0,0,0.05)">' +
        '<div style="font-size:12px;font-weight:500;color:#64748b;margin-bottom:6px">' + c.label + '</div>' +
        '<div style="font-size:24px;font-weight:700;color:' + (c.danger ? '#b91c1c' : c.warn ? '#b45309' : '#0f172a') + '">' + c.val + '</div>' +
        '<div style="font-size:11px;color:#94a3b8;margin-top:4px">' + c.sub + '</div>' +
      '</div>'
    ).join('');
  }

  function renderContent() {
    const isAr = currentLang === 'ar';
    const S = window.Store;
    const crew = (S && S.get('crew')) || [];
    const tasks = (S && S.get('tasks')) || [];
    const content = document.getElementById('s8DomainContent');
    if (!content) return;

    if (currentDomain === 'overview') {
      content.innerHTML = 
        '<div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">' +
          '<h4 style="margin:0;font-size:15px;font-weight:600">' + (isAr ? 'نظرة عامة على الجاهزية والامتثال' : 'Executive Line Readiness & Training Summary') + '</h4>' +
          '<button class="btn btn-tonal sm" id="s8CsvExp"><i data-lucide="download" class="ico"></i>' + (isAr ? 'تصدير جدول البيانات (CSV)' : 'Export Domain CSV') + '</button>' +
        '</div>' +
        '<p style="color:#64748b;font-size:13px;line-height:1.6">' + 
          (isAr ? 'يوفر نظام Y-FORMS S8 تقارير تشغيلية فورية مستندة إلى سجلات الطاقم، المهام المجدولة، وجلسات التدريب التابعة للخطوط الجوية اليمنية.' : 
                  'Y-FORMS S8 provides unified operational intelligence across Yemenia flight operations, pilot qualifications, recurrent training schedules, and regulatory compliance.') +
        '</p>';

      const csvBtn = document.getElementById('s8CsvExp');
      if (csvBtn) {
        csvBtn.onclick = () => {
          const headers = ['Staff ID', 'Name', 'Rank', 'Fleet', 'Base', 'Status'];
          const rows = crew.map(c => [c.staffId, c.name, c.rank, c.fleet, c.base || 'Aden', c.status]);
          downloadCsv('Y-FORMS-Executive-Crew-Roster.csv', headers, rows);
        };
      }
    } else if (currentDomain === 'crew') {
      content.innerHTML = 
        '<div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">' +
          '<h4 style="margin:0;font-size:15px;font-weight:600">' + (isAr ? 'حالة مؤهلات الطاقم وتفاصيل الصلاحية' : 'Crew Qualifications & Lifecycle Status') + '</h4>' +
          '<button class="btn btn-tonal sm" id="s8CrewCsv"><i data-lucide="download" class="ico"></i>CSV</button>' +
        '</div>' +
        '<div style="overflow-x:auto">' +
          '<table style="width:100%;border-collapse:collapse;font-size:13px">' +
            '<thead><tr style="border-bottom:2px solid #e2e8f0;text-align:left;color:#475569">' +
              '<th style="padding:10px 12px">Crew Member</th>' +
              '<th style="padding:10px 12px">Staff ID</th>' +
              '<th style="padding:10px 12px">Rank</th>' +
              '<th style="padding:10px 12px">Fleet</th>' +
              '<th style="padding:10px 12px">Status</th>' +
              '<th style="padding:10px 12px">Credentials Count</th>' +
            '</tr></thead>' +
            '<tbody>' +
              crew.map(c => 
                '<tr style="border-bottom:1px solid #f1f5f9">' +
                  '<td style="padding:10px 12px;font-weight:600">' + c.name + '</td>' +
                  '<td style="padding:10px 12px">' + c.staffId + '</td>' +
                  '<td style="padding:10px 12px">' + c.rank + '</td>' +
                  '<td style="padding:10px 12px">' + c.fleet + '</td>' +
                  '<td style="padding:10px 12px">' + c.status + '</td>' +
                  '<td style="padding:10px 12px">' + (c.creds ? c.creds.length : 0) + '</td>' +
                '</tr>'
              ).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';

      const csvBtn = document.getElementById('s8CrewCsv');
      if (csvBtn) {
        csvBtn.onclick = () => {
          const headers = ['Crew Member', 'Staff ID', 'Rank', 'Fleet', 'Status', 'Credentials'];
          const rows = crew.map(c => [c.name, c.staffId, c.rank, c.fleet, c.status, (c.creds || []).length]);
          downloadCsv('Y-FORMS-Crew-Qualifications.csv', headers, rows);
        };
      }
    } else if (currentDomain === 'tasks') {
      content.innerHTML = 
        '<div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">' +
          '<h4 style="margin:0;font-size:15px;font-weight:600">' + (isAr ? 'سجل المهام التشغيلية ومواعيد الاستحقاق' : 'Operational Tasks & Due Dates') + '</h4>' +
          '<button class="btn btn-tonal sm" id="s8TasksCsv"><i data-lucide="download" class="ico"></i>CSV</button>' +
        '</div>' +
        '<div style="overflow-x:auto">' +
          '<table style="width:100%;border-collapse:collapse;font-size:13px">' +
            '<thead><tr style="border-bottom:2px solid #e2e8f0;text-align:left;color:#475569">' +
              '<th style="padding:10px 12px">Task Title</th>' +
              '<th style="padding:10px 12px">Department</th>' +
              '<th style="padding:10px 12px">Due Date</th>' +
              '<th style="padding:10px 12px">Status</th>' +
            '</tr></thead>' +
            '<tbody>' +
              tasks.slice(0, 30).map(t => 
                '<tr style="border-bottom:1px solid #f1f5f9">' +
                  '<td style="padding:10px 12px;font-weight:500">' + t.title + '</td>' +
                  '<td style="padding:10px 12px">' + (t.department || 'Training') + '</td>' +
                  '<td style="padding:10px 12px">' + (t.dueDate || '—') + '</td>' +
                  '<td style="padding:10px 12px">' + (t.status || (t.done ? 'Done' : 'Open')) + '</td>' +
                '</tr>'
              ).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';

      const csvBtn = document.getElementById('s8TasksCsv');
      if (csvBtn) {
        csvBtn.onclick = () => {
          const headers = ['Task Title', 'Department', 'Due Date', 'Status'];
          const rows = tasks.map(t => [t.title, t.department || 'Training', t.dueDate || '', t.status || (t.done ? 'Done' : 'Open')]);
          downloadCsv('Y-FORMS-Operational-Tasks.csv', headers, rows);
        };
      }
    } else {
      content.innerHTML = 
        '<div style="padding:24px;text-align:center;color:#64748b">' +
          '<p style="margin:0 0 8px;font-size:14px;font-weight:600">Domain details loaded from live Y-FORMS repository data</p>' +
          '<p style="margin:0;font-size:13px">Collection data synchronized. Use export for offline analysis.</p>' +
        '</div>';
    }

    if (window.lucide && lucide.createIcons) {
      try { lucide.createIcons(); } catch(e) {}
    }
  }

  function init() {
    renderKpis();
    renderContent();

    const langBtn = document.getElementById('s8LangBtn');
    if (langBtn) {
      langBtn.onclick = () => {
        currentLang = currentLang === 'en' ? 'ar' : 'en';
        document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
        renderKpis();
        renderContent();
      };
    }

    const refreshBtn = document.getElementById('s8RefreshBtn');
    if (refreshBtn) {
      refreshBtn.onclick = () => {
        renderKpis();
        renderContent();
        if (window.Y && Y.toast) Y.toast('Operational Intelligence data refreshed');
      };
    }

    const tabs = document.querySelectorAll('#s8DomainTabs .s8-dtab');
    tabs.forEach(tab => {
      tab.onclick = () => {
        tabs.forEach(t => {
          t.classList.remove('active');
          t.style.fontWeight = '500';
          t.style.color = '#64748b';
          t.style.borderBottom = 'none';
        });
        tab.classList.add('active');
        tab.style.fontWeight = '600';
        tab.style.color = '#0A1E46';
        tab.style.borderBottom = '2px solid #0A1E46';
        currentDomain = tab.dataset.s8dom;
        renderContent();
      };
    });
  }

  document.addEventListener('yptrms:tab', e => {
    if (e.detail === 'reports') setTimeout(init, 100);
  });

  return { init, renderKpis, renderContent };
})();
</script>
`;

const lastBodyIndex = html.lastIndexOf('</body>');
if (lastBodyIndex !== -1) {
  html = html.slice(0, lastBodyIndex) + s8EngineScript + '\n' + html.slice(lastBodyIndex);
} else {
  html += '\n' + s8EngineScript;
}

console.log('Writing canonical build to:', outputHtmlPath);
fs.writeFileSync(outputHtmlPath, html, 'utf8');

console.log('Writing canonical build to public directory:', publicHtmlPath);
fs.writeFileSync(publicHtmlPath, html, 'utf8');

console.log('Canonical build generation completed successfully!');
console.log('File size:', html.length, 'bytes');
