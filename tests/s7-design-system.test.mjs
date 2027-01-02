import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const mod = path.join(root, 'src/modules/s7-design-system');
const read = (p) => fs.readFileSync(path.join(mod, p), 'utf8');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(mod);

const { REQUIRED_TOKENS, DIRECTIONAL_ICONS, layoutModeForWidth, BREAKPOINTS } = await import('../src/modules/s7-design-system/tokens.ts');
const cal = await import('../src/modules/s7-design-system/calendar.ts');
const i18n = await import('../src/modules/s7-design-system/i18n.ts');
const fx = await import('../src/modules/s7-design-system/fixtures.ts');

/* ---------- tokens ---------- */
function block(css, selector) {
  const i = css.indexOf(selector);
  assert.ok(i >= 0, `selector ${selector} not found`);
  const open = css.indexOf('{', i);
  let depth = 0;
  for (let j = open; j < css.length; j++) {
    if (css[j] === '{') depth++;
    if (css[j] === '}' && --depth === 0) return css.slice(open + 1, j);
  }
  throw new Error('unbalanced');
}
const vars = (b) => Object.fromEntries([...b.matchAll(/(--ys-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const tokensCss = read('styles/tokens.css');
const light = vars(block(tokensCss, '.ys {'));
const dark = { ...light, ...vars(block(tokensCss, '.ys[data-theme="dark"]')) };

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('S7 tokens: every required token is defined in the light theme', () => {
  for (const t of REQUIRED_TOKENS) assert.ok(light[t], `missing ${t}`);
});

const TEXT_PAIRS = [
  ['ink', 'bg'], ['ink', 'surface'], ['ink', 'surface-2'], ['ink', 'surface-3'], ['ink-2', 'surface'], ['ink-2', 'bg'], ['ink-2', 'surface-2'], ['ink-2', 'surface-3'],
  ['ink-3', 'surface'], ['ink-3', 'bg'], ['ink-3', 'surface-2'], ['accent', 'surface'], ['accent', 'bg'],
  ['on-primary', 'primary'], ['on-primary', 'primary-hover'], ['on-danger', 'danger'], ['danger', 'surface'], ['select-ink', 'select-bg'],
  ['ok-ink', 'ok-bg'], ['warn-ink', 'warn-bg'], ['err-ink', 'err-bg'], ['info-ink', 'info-bg'], ['neutral-ink', 'neutral-bg'],
  ['ev1-ink', 'ev1-bg'], ['ev2-ink', 'ev2-bg'], ['ev3-ink', 'ev3-bg'], ['ev4-ink', 'ev4-bg'],
];
for (const [theme, set] of [['light', light], ['dark', dark]]) {
  test(`S7 tokens (${theme}): text pairs meet WCAG AA 4.5:1`, () => {
    for (const [fg, bg] of TEXT_PAIRS) {
      if (theme === 'dark' && fg === 'danger') continue; // dark uses err-ink for error text (covered below)
      const r = ratio(set[`--ys-${fg}`], set[`--ys-${bg}`]);
      assert.ok(r >= 4.5, `${theme} ${fg} on ${bg} = ${r.toFixed(2)}`);
    }
    if (theme === 'dark') assert.ok(ratio(set['--ys-err-ink'], set['--ys-surface']) >= 4.5);
  });
  test(`S7 tokens (${theme}): UI boundaries and focus ring meet 3:1`, () => {
    for (const [fg, bg] of [['focus', 'surface'], ['focus', 'bg'], ['line-strong', 'surface'], ['red', 'surface'], ['ev1-edge', 'ev1-bg'], ['ev2-edge', 'ev2-bg'], ['ev3-edge', 'ev3-bg'], ['ev4-edge', 'ev4-bg']]) {
      if (theme === 'dark' && fg === 'red') continue;
      const r = ratio(set[`--ys-${fg}`], set[`--ys-${bg}`]);
      assert.ok(r >= 3, `${theme} ${fg} on ${bg} = ${r.toFixed(2)}`);
    }
  });
}

test('S7 tokens: dark theme overrides every colour token that differs from light surfaces', () => {
  const darkOnly = vars(block(tokensCss, '.ys[data-theme="dark"]'));
  for (const t of ['--ys-bg', '--ys-surface', '--ys-ink', '--ys-ink-2', '--ys-primary', '--ys-accent', '--ys-ok-bg', '--ys-err-ink', '--ys-ev1-bg', '--ys-focus']) assert.ok(darkOnly[t], `dark override missing ${t}`);
});

test('S7 tokens: touch target is at least 44px and is enforced on coarse pointers and phones', () => {
  assert.equal(light['--ys-hit'], '44px');
  assert.match(tokensCss, /@media \(pointer: coarse\), \(max-width: 699px\)\s*\{[^}]*--ys-control-h:\s*var\(--ys-hit\)/);
  assert.match(tokensCss, /\.ys\[dir="rtl"\]\s*\{[^}]*--ys-font: var\(--ys-font-arabic\)/);
  assert.ok(/Geeza Pro|Noto Sans Arabic/.test(light['--ys-font-arabic']));
});

test('S7 tokens: brand colours match the existing Y-FORMS palette', () => {
  const idx = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
  assert.match(idx, /--y-navy:\s*#0A1E46/i);
  assert.match(idx, /--y-red:\s*#D71920/i);
  assert.equal(light['--ys-navy'].toUpperCase(), '#0A1E46');
  assert.equal(light['--ys-red'].toUpperCase(), '#D71920');
});

/* ---------- RTL / logical layout ---------- */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
test('S7 RTL: stylesheets use logical properties only (no physical left/right)', () => {
  const bad = /(^|[\s;{])(left|right|margin-left|margin-right|padding-left|padding-right|border-left|border-right|border-top-left-radius|border-top-right-radius|float)\s*:|text-align\s*:\s*(left|right)/;
  for (const f of files.filter((x) => x.endsWith('.css'))) {
    stripComments(fs.readFileSync(f, 'utf8')).split('\n').forEach((line, i) => assert.ok(!bad.test(line), `${path.basename(f)}:${i + 1} uses a physical property: ${line.trim()}`));
  }
});
test('S7 RTL: components do not use physical inline styles', () => {
  const bad = /\b(marginLeft|marginRight|paddingLeft|paddingRight|borderLeft|borderRight)\b|\b(left|right)\s*:|textAlign\s*:\s*['"](left|right)/;
  for (const f of files.filter((x) => /\.tsx$/.test(x))) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => assert.ok(!bad.test(line), `${path.basename(f)}:${i + 1}: ${line.trim()}`));
  }
});
test('S7 RTL: directional icons are mirrored in RTL and all icon names exist', () => {
  const prim = read('components/primitives.tsx');
  const keys = [...prim.slice(prim.indexOf('const PATHS'), prim.indexOf('export function Icon')).matchAll(/^  (\w+): /gm)].map((m) => m[1]);
  for (const n of DIRECTIONAL_ICONS) assert.ok(keys.includes(n), `icon ${n} missing`);
  assert.match(prim, /DIRECTIONAL_ICONS as readonly string\[\]\)\.includes\(name\)/);
  assert.match(read('styles/base.css'), /\.ys\[dir="rtl"\] \.ys-mirror \{ transform: scaleX\(-1\); \}/);
  for (const tsx of files.filter((x) => x.endsWith('.tsx'))) {
    for (const m of fs.readFileSync(tsx, 'utf8').matchAll(/(?:icon|name)=["'](\w+)["']/g)) assert.ok(keys.includes(m[1]), `${path.basename(tsx)} uses unknown icon ${m[1]}`);
  }
});

/* ---------- i18n ---------- */
test('S7 i18n: English and Arabic dictionaries have identical keys and no empty values', () => {
  const en = Object.keys(i18n.DICT.en).sort();
  const ar = Object.keys(i18n.DICT.ar).sort();
  assert.deepEqual(ar, en);
  for (const k of en) { assert.ok(i18n.DICT.en[k].trim(), `en ${k}`); assert.ok(i18n.DICT.ar[k].trim(), `ar ${k}`); }
});
test('S7 i18n: placeholders match between languages and Arabic is actually Arabic', () => {
  const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  for (const k of Object.keys(i18n.DICT.en)) {
    assert.equal(ph(i18n.DICT.ar[k]), ph(i18n.DICT.en[k]), `placeholders differ for ${k}`);
    if (k !== 'app') assert.ok(/[\u0600-\u06FF]/.test(i18n.DICT.ar[k]), `ar ${k} has no Arabic letters`);
  }
});
test('S7 i18n: every translation key used in components exists', () => {
  const used = new Set();
  for (const f of files.filter((x) => x.endsWith('.tsx'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\(\s*['"`]([\w.]+)['"`]/g)) used.add(m[1]);
  for (const f of files.filter((x) => x.endsWith('.tsx'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/key:\s*'([a-z]+\.[A-Za-z]+)'/g)) used.add(m[1]);
  for (const k of used) assert.ok(k in i18n.DICT.en, `missing key ${k}`);
  assert.ok(used.size > 60);
});
test('S7 i18n: translate, fallbacks and parameter substitution', () => {
  assert.equal(i18n.translate('en', 'dir.results', { n: 12 }), '12 items');
  assert.match(i18n.translate('ar', 'dir.results', { n: 12 }), /12/);
  assert.equal(i18n.translate('en', 'nav.schedule'), 'Schedule');
});
test('S7 i18n: dates and numerals follow language and numeral choice (timezone independent)', () => {
  assert.match(i18n.formatDate('2027-01-05', 'en', 'latn', 'long'), /Tuesday.*5 January 2027/);
  assert.match(i18n.formatDate('2027-01-05', 'ar', 'latn', 'long'), /الثلاثاء/);
  assert.match(i18n.formatDate('2027-01-05', 'ar', 'latn', 'long'), /5/);
  assert.match(i18n.formatDate('2027-01-05', 'ar', 'arab', 'day'), /[\u0660-\u0669]/);
  assert.match(i18n.formatNumber(12, 'ar', 'arab'), /[\u0660-\u0669]/);
  assert.equal(i18n.formatTime('09:30', 'en', 'latn'), '09:30');
  process.env.TZ = 'Pacific/Kiritimati';
  assert.equal(i18n.formatDate('2027-01-05', 'en', 'latn', 'day'), '5');
});

/* ---------- calendar logic ---------- */
test('S7 calendar: ISO date arithmetic, validity and week boundaries', () => {
  assert.equal(cal.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(cal.addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(cal.isValidISODate('2028-02-29'), true);
  assert.equal(cal.isValidISODate('2027-02-29'), false);
  assert.equal(cal.isValidISODate('2027-13-01'), false);
  assert.equal(cal.dayOfWeek('2027-01-05'), 2);
  assert.equal(cal.weekStart('2027-01-05', 0), '2027-01-03');
  assert.equal(cal.weekStart('2027-01-05', 1), '2027-01-04');
  assert.equal(cal.weekStart('2027-01-05', 6), '2027-01-02');
  assert.equal(cal.weekStart('2027-01-03', 0), '2027-01-03');
  const w = cal.weekDays('2027-01-05', 6);
  assert.equal(w.length, 7);
  assert.equal(w[0], '2027-01-02');
  assert.equal(w[6], '2027-01-08');
});
test('S7 calendar: overlapping events share lanes, separate events use full width', () => {
  const mk = (id, start, end, room = 'r') => ({ id, date: '2027-01-05', start, end, room });
  const out = cal.layoutDay([mk('a', '09:00', '12:00'), mk('b', '10:30', '13:00'), mk('c', '11:00', '12:30'), mk('d', '14:00', '15:00')]);
  const by = Object.fromEntries(out.map((o) => [o.item.id, o]));
  assert.equal(by.a.lanes, 3); assert.equal(by.a.lane, 0);
  assert.equal(by.b.lane, 1); assert.equal(by.c.lane, 2);
  assert.equal(by.d.lanes, 1); assert.equal(by.d.lane, 0);
  const touch = cal.layoutDay([mk('x', '09:00', '10:00'), mk('y', '10:00', '11:00')]);
  assert.ok(touch.every((o) => o.lanes === 1), 'back-to-back events do not overlap');
});
test('S7 calendar: room overlap hint only for same date and room', () => {
  const mk = (id, date, start, end, room) => ({ id, date, start, end, room });
  const hit = cal.overlappingIds([mk('a', '2027-01-05', '09:00', '11:00', 'A'), mk('b', '2027-01-05', '10:00', '12:00', 'A'), mk('c', '2027-01-05', '10:00', '12:00', 'B'), mk('d', '2027-01-06', '10:00', '12:00', 'A'), mk('e', '2027-01-05', '11:00', '12:00', 'A')]);
  assert.deepEqual([...hit].sort(), ['a', 'b', 'e']); // e overlaps b; e only touches a
});
test('S7 calendar: session form validation', () => {
  const ok = { title: 'X', date: '2027-01-05', start: '09:00', end: '10:00', room: 'rA' };
  assert.deepEqual(cal.validateSessionForm(ok), {});
  assert.equal(cal.validateSessionForm({ ...ok, title: '  ' }).title, true);
  assert.equal(cal.validateSessionForm({ ...ok, date: '2027-02-30' }).date, true);
  assert.equal(cal.validateSessionForm({ ...ok, end: '09:00' }).range, true);
  assert.equal(cal.validateSessionForm({ ...ok, end: '08:00' }).range, true);
  assert.equal(cal.validateSessionForm({ ...ok, start: '25:00' }).start, true);
  assert.equal(cal.validateSessionForm({ ...ok, room: '' }).room, true);
});

/* ---------- responsive ---------- */
test('S7 responsive: layout modes at phone, tablet and desktop widths', () => {
  assert.equal(BREAKPOINTS.phoneMax, 699);
  assert.equal(layoutModeForWidth(390), 'phone');
  assert.equal(layoutModeForWidth(699), 'phone');
  assert.equal(layoutModeForWidth(700), 'tablet');
  assert.equal(layoutModeForWidth(820), 'tablet');
  assert.equal(layoutModeForWidth(1099), 'tablet');
  assert.equal(layoutModeForWidth(1100), 'desktop');
  assert.equal(layoutModeForWidth(1440), 'desktop');
});

/* ---------- boundaries and data ---------- */
test('S7 boundaries: module imports only itself and react; no Firebase, network or other stage modules', () => {
  for (const f of files.filter((x) => /\.(ts|tsx)$/.test(x))) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      assert.ok(spec.startsWith('.') || spec === 'react', `${path.basename(f)} imports ${spec}`);
      if (spec.startsWith('.')) assert.ok(path.resolve(path.dirname(f), spec).startsWith(mod), `${path.basename(f)} leaves the module: ${spec}`);
    }
    assert.ok(!/firebase|fetch\(|XMLHttpRequest|supabase/i.test(src), `${path.basename(f)} touches network/firebase`);
  }
});
test('S7 fixtures: explicitly synthetic, no contact data, no requirement or policy language', () => {
  assert.equal(fx.SYNTHETIC, true);
  const src = read('fixtures.ts');
  assert.ok(fx.PEOPLE.every((p) => /^SYN-\d{3}$/.test(p.id)));
  assert.ok(!/@|https?:|\+\d{6,}|\b\d{7,}\b/.test(src.replace(/2027-\d\d-\d\d/g, '')), 'contact-like data');
  assert.ok(!/\b(mandatory|required|validity|expiry|expires|licen[cs]e|regulation|approved|policy|must)\b/i.test(src.replace(/mandatory|approved/g, (x) => x).replace(/No real schedule or policy|nor policy|contains no real schedule or policy|No real.*?used\./gi, '')), 'policy-like wording in fixtures');
  assert.equal(fx.PEOPLE.length, 12);
  assert.ok(fx.SESSIONS.every((s) => cal.toMinutes(s.end) > cal.toMinutes(s.start) && fx.ROOMS.some((r) => r.id === s.room)));
  assert.ok(fx.SESSIONS.every((s) => s.people.every((id) => fx.PEOPLE.some((p) => p.id === id))));
});
test('S7 entry: separate HTML entry is wired into Vite without replacing the existing entry point', () => {
  const vite = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
  assert.match(vite, /index\.html/);
  assert.match(vite, /s7-design-system\.html/);
  const html = fs.readFileSync(path.join(root, 's7-design-system.html'), 'utf8');
  assert.match(html, /src="\/src\/s7-main\.tsx"/);
  assert.match(html, /viewport-fit=cover/);
  assert.equal(fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8').includes('S8ReportingWorkspace'), true);
  assert.ok(!fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8').includes('s7'), 'App.tsx must be untouched');
});
test('S7 a11y (static): dialogs, menus, live regions and skip link exist', () => {
  const ov = read('components/overlays.tsx');
  assert.match(ov, /role="dialog" aria-modal="true" aria-labelledby/);
  assert.match(ov, /aria-haspopup="menu"/);
  assert.match(ov, /role="menuitem"/);
  assert.match(ov, /role=\{x\.tone === 'err' \? 'alert' : 'status'\}/);
  assert.match(read('components/Shell.tsx'), /className="ys-skip" href="#ys-main"/);
  assert.match(read('components/DataTable.tsx'), /aria-sort=/);
});
