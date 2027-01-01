// Real-browser verification of the Training Planner (Chromium via Playwright).
// Usage: node tests/browser/s5-planner.browser.mjs [outDir]
//   BASE_URL=http://host:port  -> test an already-served build (e.g. vite preview); otherwise bundles with esbuild and serves locally.
//   STYLED=1                   -> build includes Tailwind CSS; enables layout checks (390px overflow).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = path.resolve(process.argv[2] || 'browser-evidence');
fs.mkdirSync(out, { recursive: true });
let base = process.env.BASE_URL, server;
if (!base) {
  const dist = path.join(out, 'app');
  execFileSync('node', ['tests/browser/build-app.mjs', dist], { stdio: 'inherit' });
  server = http.createServer((req, res) => {
    const f = path.join(dist, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    if (!f.startsWith(dist) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push('console: ' + m.text()); });

const results = [];
const shot = (n) => page.screenshot({ path: path.join(out, n + '.png'), fullPage: true });
async function T(id, title, fn) {
  try { await fn(); results.push({ id, title, result: 'PASS' }); console.log('PASS', id, title); }
  catch (e) { results.push({ id, title, result: 'FAIL', detail: String(e.message).split('\n')[0] }); console.log('FAIL', id, title, '::', String(e.message).split('\n')[0]); try { await shot('FAIL-' + id); } catch {} }
}
const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const ok = (v, m) => { if (!v) throw new Error(m); };
const kpi = async (label) => (await page.getByText(label, { exact: true }).locator('xpath=following-sibling::div').first().innerText()).trim();
const form = () => page.locator('form[aria-label="Session form"]');
const vis = async (id) => page.getByTestId('session-' + id).count();
const fresh = async () => { await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.goto(base); await page.getByRole('heading', { name: 'Training Planner' }).waitFor(); };
const openNew = async () => { await page.getByRole('button', { name: /New session/ }).click(); await form().waitFor(); };
const val = async () => (await page.getByTestId('validation').innerText());
const fillForm = async (o) => {
  const f = form();
  if (o.name !== undefined) await f.getByLabel('Class / session name').fill(o.name);
  if (o.date) await f.getByLabel('Date').fill(o.date);
  if (o.start) await f.getByLabel('Start').fill(o.start);
  if (o.end) await f.getByLabel('End').fill(o.end);
  if (o.instructor) await f.getByLabel('Instructor').selectOption(o.instructor);
  if (o.resource) await f.getByLabel('Room / device').selectOption(o.resource);
  if (o.course) await f.getByLabel('Course').selectOption(o.course);
  if (o.capacity !== undefined) await f.getByLabel('Capacity').fill(String(o.capacity));
  for (const t of o.trainees || []) await f.getByRole('checkbox', { name: new RegExp(t) }).check();
};

await fresh();

await T('B01', 'Loads real entry; planner default; week 2027-01-04 shows the 4 seeded sessions', async () => {
  ok(await page.getByText('2027-01-04 → 2027-01-10').count(), 'week label');
  for (const id of ['s-101', 's-102', 's-103', 's-104']) eq(await vis(id), 1, id);
  await shot('B01-week-view');
});
await T('B02', 'KPI tiles reflect derived data (unscheduled=4, without trainees=1)', async () => {
  eq(await kpi('Unscheduled requests'), '4'); eq(await kpi('Sessions w/o trainees'), '1');
  eq(await kpi('Scheduled sessions'), '4'); eq(await kpi('Confirmed'), '1');
});
await T('B03', 'Selecting a session shows detail with roster IDs and linked entities', async () => {
  await page.getByTestId('session-s-101').click();
  const d = await page.getByLabel('Session details').innerText();
  for (const s of ['A320 Recurrent', 'Ground School 01', 'Capt. Samir N. (i-01)', 'Training Room 1 (room-01)', 'Omar A. (c-001)', 'Faisal M. (c-002)', 'Nabil H. (c-003)', '5 places available'])
    ok(d.includes(s), 'detail missing ' + s);
  await shot('B03-detail');
});
await T('B04', 'Live validation: instructor + room + trainee conflicts shown before save; Save disabled', async () => {
  await openNew();
  await fillForm({ name: 'Clash', date: '2027-01-04', start: '10:00', end: '11:00', instructor: 'i-01', resource: 'room-01', trainees: ['c-001'] });
  const v = await val();
  ok(/Instructor is already assigned to Ground School 01/.test(v), 'instructor msg');
  ok(/Resource is already booked/.test(v), 'resource msg');
  ok(/Trainee c-001 is already assigned/.test(v), 'trainee msg');
  ok(await form().getByRole('button', { name: 'Save session' }).isDisabled(), 'save should be disabled');
  await shot('B04-live-conflicts');
});
await T('B05', 'Identity by ID: same display name "Omar A." with different ID (c-006) causes no trainee conflict', async () => {
  await form().getByRole('checkbox', { name: /c-001/ }).uncheck();
  await form().getByRole('checkbox', { name: /c-006/ }).check();
  await fillForm({ instructor: 'i-03', resource: 'sim-01' });
  const v = await val();
  ok(!/Trainee/.test(v) && /No overlaps or data errors/.test(v), 'unexpected: ' + v);
  await page.getByRole('button', { name: 'Close form' }).click();
});
await T('B06', 'Capacity, time-order, and empty-name validation messages', async () => {
  await openNew();
  await fillForm({ name: 'Cap', capacity: 1, trainees: ['c-001', 'c-002'] });
  ok(/exceed capacity/.test(await val()), 'capacity');
  await fillForm({ capacity: 8, start: '12:00', end: '09:00' });
  ok(/End time must be after start/.test(await val()), 'time');
  await fillForm({ name: '', start: '09:00', end: '10:00' });
  ok(/name is required/.test(await val()), 'name');
  await fillForm({ capacity: 0 });
  ok(/Capacity must be/.test(await val()), 'cap0');
  await page.getByRole('button', { name: 'Close form' }).click();
});
await T('B07', 'Create a valid session; appears in week; KPI updates; survives reload', async () => {
  await openNew();
  await fillForm({ name: 'Browser Created', date: '2027-01-07', start: '09:00', end: '11:00', course: 'a320-recurrent', instructor: 'i-02', resource: 'room-02', trainees: ['c-007'] });
  ok(/No overlaps or data errors/.test(await val()), 'valid');
  await form().getByRole('button', { name: 'Save session' }).click();
  await page.getByRole('status').filter({ hasText: 'Session saved.' }).waitFor();
  eq(await page.getByText('Browser Created').count() > 0, true, 'card visible');
  eq(await kpi('Scheduled sessions'), '5');
  eq(await kpi('Unscheduled requests'), '3', 'r-04 satisfied'); // c-007 has an a320 request
  await page.reload(); await page.getByRole('heading', { name: 'Training Planner' }).waitFor();
  eq(await page.getByText('Browser Created').count() > 0, true, 'persisted');
  await shot('B07-created');
});
await T('B08', 'Edit an existing session (rename, move) and see the change', async () => {
  await page.getByTestId('session-s-102').click();
  await page.getByRole('button', { name: 'Edit session' }).click();
  await fillForm({ name: 'CRM Workshop EDITED', end: '17:00' });
  ok(/No overlaps or data errors/.test(await val()), 'valid edit (no self-conflict)');
  await form().getByRole('button', { name: 'Save session' }).click();
  await page.getByLabel('Session details').getByText('CRM Workshop EDITED').waitFor();
  ok((await page.getByLabel('Session details').innerText()).includes('13:00 – 17:00'), 'time updated');
});
await T('B09', 'Cancel with confirmation: status Cancelled, resources released, requests return to unscheduled', async () => {
  await page.getByRole('button', { name: 'Cancel session' }).click();
  await page.getByRole('button', { name: 'Keep' }).click();
  ok(!(await page.getByLabel('Session details').innerText()).includes('Cancelled'), 'Keep must not cancel');
  await page.getByRole('button', { name: 'Cancel session' }).click();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await page.getByRole('status').filter({ hasText: 'Session cancelled.' }).waitFor();
  ok((await page.getByLabel('Session details').innerText()).includes('Cancelled'), 'status');
  eq(await kpi('Unscheduled requests'), '5', 'c-004,c-005 CRM requests return (3+2)');
  // released: new session in same slot/room/instructor is now conflict-free
  await openNew();
  await fillForm({ name: 'Reuse slot', date: '2027-01-04', start: '13:00', end: '16:00', instructor: 'i-02', resource: 'room-02', trainees: ['c-004'] });
  ok(/No overlaps or data errors/.test(await val()), 'released slot: ' + await val());
  await page.getByRole('button', { name: 'Close form' }).click();
  await shot('B09-cancelled');
});
await T('B10', 'Filters: course, instructor, status, date range, combined; empty state; clear', async () => {
  await page.getByRole('tab', { name: 'List' }).click();
  const n = async () => page.locator('[data-testid^="session-"]').count();
  await page.getByLabel('Filter course').selectOption('crm'); eq(await n(), 1, 'crm');
  await page.getByLabel('Filter course').selectOption('');
  await page.getByLabel('Filter instructor').selectOption('i-01'); eq(await n(), 2, 'i-01');
  await page.getByLabel('Filter status').selectOption('Confirmed'); eq(await n(), 1, 'i-01+Confirmed');
  await page.getByLabel('Filter status').selectOption('Cancelled'); eq(await n(), 0, 'none');
  ok(await page.getByText('No sessions match these filters.').count(), 'empty state');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  eq(await n(), 5, '4 seeded (one cancelled) + 1 browser-created');
  await page.getByLabel('Filter from date').fill('2027-01-05'); await page.getByLabel('Filter to date').fill('2027-01-06');
  eq(await n(), 2, 'date range 05..06 (s-103,s-104)');
  await shot('B10-filters');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('tab', { name: 'Week' }).click();
});
await T('B11', 'Week navigation: next week shows only 2027-01-07 session; previous returns', async () => {
  await page.getByRole('button', { name: 'Next week' }).click();
  ok(await page.getByText('2027-01-11 → 2027-01-17').count(), 'label'); eq(await vis('s-101'), 0);
  await page.getByRole('button', { name: 'Previous week' }).click();
  await page.getByRole('button', { name: 'Previous week' }).click();
  ok(await page.getByText('2026-12-28 → 2027-01-03').count(), 'prev label');
  await page.getByRole('button', { name: 'Next week' }).click();
  eq(await vis('s-101'), 1);
});
await T('B12', 'Unscheduled "Plan" pre-fills course and trainee by ID', async () => {
  await page.getByLabel('Unscheduled requests').getByRole('button', { name: 'Plan' }).first().click();
  await form().waitFor();
  const checked = await form().getByRole('checkbox', { checked: true }).count();
  eq(checked, 1, 'one trainee pre-checked');
  await page.getByRole('button', { name: 'Close form' }).click();
});
await T('B13', 'Corrupt / invalid stored data recovers to demo data; Reset demo data works', async () => {
  const bad = ['{not json', '{"a":1}', JSON.stringify([{ id: 'x', className: 'x', date: '2027-01-04', start: '09:00', end: '10:00', courseId: 'crm', instructorId: 'ghost', resourceId: 'room-01', traineeIds: [], capacity: 5, status: 'Planned' }])];
  for (const b of bad) {
    await page.evaluate((v) => localStorage.setItem('yforms.s5.planner.v2', v), b);
    await page.reload(); await page.getByRole('heading', { name: 'Training Planner' }).waitFor();
    eq(await vis('s-101'), 1, 'demo recovered for ' + b.slice(0, 20));
  }
  await openNew(); await fillForm({ name: 'Temp', date: '2027-01-08', trainees: ['c-008'] }); await form().getByRole('button', { name: 'Save session' }).click();
  await page.getByRole('status').filter({ hasText: 'Session saved.' }).waitFor();
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await page.getByRole('status').filter({ hasText: 'Demo data restored.' }).waitFor();
  eq(await kpi('Scheduled sessions'), '4');
});
await T('B14', 'Storage unavailable (throws) does not crash; app still usable in memory', async () => {
  const p2 = await ctx.newPage(); const errs = [];
  p2.on('pageerror', (e) => errs.push(e.message));
  await p2.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); });
  await p2.goto(base); await p2.getByRole('heading', { name: 'Training Planner' }).waitFor();
  eq(await p2.getByTestId('session-s-101').count(), 1);
  eq(errs, [], 'page errors'); await p2.close();
});
await T('B15', 'S8 coexistence: S8 tab renders S8 workspace; planner tab restores', async () => {
  await page.getByRole('button', { name: 'S8 Reporting' }).click();
  await page.waitForFunction(() => !document.body.innerText.includes('Training Planner\n') || document.querySelectorAll('h1').length > 0);
  const h1 = (await page.locator('h1').allInnerTexts()).join('|');
  ok(h1 && !/^Training Planner$/.test(h1), 'S8 h1 expected, got: ' + h1);
  await shot('B15-s8');
  await page.getByRole('button', { name: 'Training Planner' }).click();
  await page.getByRole('heading', { name: 'Training Planner' }).waitFor();
});
if (process.env.STYLED === '1') {
  await T('B16', '390px viewport: no horizontal page overflow (styled build only)', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload(); await page.getByRole('heading', { name: 'Training Planner' }).waitFor();
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    ok(w[0] <= w[1] + 1, 'overflow ' + w.join('/')); await shot('B16-mobile');
  });
} else results.push({ id: 'B16', title: '390px layout/overflow check', result: 'NOT EXECUTED', detail: 'local esbuild bundle has no Tailwind CSS; needs styled Vite build (STYLED=1)' });

await T('B17', 'No uncaught page errors or console errors during the whole run', async () => eq(consoleErrors, []));

await browser.close(); if (server) server.close();
const s = (r) => results.filter((x) => x.result === r).length;
const summary = { base, styled: process.env.STYLED === '1', pass: s('PASS'), fail: s('FAIL'), blocked: s('BLOCKED'), notExecuted: s('NOT EXECUTED'), results };
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(summary, null, 2));
console.log(`BROWSER SUMMARY pass=${summary.pass} fail=${summary.fail} notExecuted=${summary.notExecuted}`);
process.exit(summary.fail ? 1 : 0);
