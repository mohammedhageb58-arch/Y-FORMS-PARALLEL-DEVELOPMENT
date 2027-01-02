// S7 real-browser verification (headless Chromium via Playwright) against the standalone S7 demo HTML.
// Usage: S7_HTML=path/to/demo.html [S7_SHOTS=dir] node tests/browser/s7-design-system.browser.mjs
// Evidence class: headless Chromium with device emulation. It is NOT real Safari / iPhone / iPad.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HTML = path.resolve(process.env.S7_HTML ?? 'releases/s7-design-system/yforms-s7-design-system-demo.html');
const SHOTS = process.env.S7_SHOTS ? path.resolve(process.env.S7_SHOTS) : null;
if (!fs.existsSync(HTML)) { console.log('FAIL setup S7_HTML not found: ' + HTML); process.exit(2); }
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const URL = (lang, screen) => `file://${HTML}?lang=${lang}#/${screen}`;

const SCREENS = ['overview', 'schedule', 'directory', 'notices', 'tasks', 'settings', 'components'];
const VIEWPORTS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  tablet: { viewport: { width: 820, height: 1100 }, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};

let pass = 0, fail = 0;
const T = (id, name, ok, detail) => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name}${ok ? '' : ' :: ' + String(detail ?? '').slice(0, 400)}`); };
const browser = await chromium.launch();

async function open(vpName, lang, screen = 'overview') {
  const ctx = await browser.newContext({ ...VIEWPORTS[vpName] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await ctx.route('**/*', (r) => (/^(file|data|blob):/.test(r.request().url()) ? r.continue() : (errors.push('blocked network: ' + r.request().url()), r.abort())));
  await page.goto(URL(lang, screen));
  await page.waitForSelector('.ys-app');
  return { ctx, page, errors };
}
const go = async (page, lang, screen) => { await page.goto(URL(lang, screen)); await page.reload(); await page.waitForSelector('.ys-app'); };
const box = async (loc) => loc.boundingBox();

/* ---------- A. every screen, every viewport, both languages ---------- */
for (const vp of Object.keys(VIEWPORTS)) {
  for (const lang of ['en', 'ar']) {
    const { ctx, page, errors } = await open(vp, lang);
    const rtl = lang === 'ar';
    for (const s of SCREENS) {
      await page.goto(URL(lang, s)); await page.reload(); await page.waitForSelector('.ys-app'); await page.waitForTimeout(120);
      const info = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - window.innerWidth, dir: document.documentElement.dir, lang: document.documentElement.lang, rootDir: document.querySelector('.ys').dir, layout: document.querySelector('.ys').dataset.layout, h1: document.querySelector('h1')?.textContent }));
      T(`A-${vp}-${lang}-${s}`, `no horizontal page overflow; html dir=${rtl ? 'rtl' : 'ltr'} lang=${lang}`, info.over <= 0 && info.dir === (rtl ? 'rtl' : 'ltr') && info.lang === lang && info.rootDir === info.dir, JSON.stringify(info));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp}-${lang}-${s}.png`) });
    }
    T(`A-${vp}-${lang}-errors`, 'no console or page errors, no network requests', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

/* ---------- B. reading-direction placement ---------- */
for (const vp of ['desktop', 'tablet']) {
  for (const lang of ['en', 'ar']) {
    const { ctx, page } = await open(vp, lang);
    const side = await box(page.locator('.ys-sidebar')); const main = await box(page.locator('.ys-main'));
    const ok = lang === 'en' ? side.x < main.x : side.x > main.x;
    T(`B-${vp}-${lang}-sidebar`, `sidebar sits at the inline-start edge (${lang === 'en' ? 'left' : 'right'})`, ok, JSON.stringify({ side, main }));
    const tb = await page.evaluate(() => { const t = document.querySelector('.ys-toolbar-title').getBoundingClientRect(); const s = document.querySelector('.ys-toolbar-slot').getBoundingClientRect(); return { t: t.x, s: s.x }; });
    T(`B-${vp}-${lang}-toolbar`, 'toolbar title at inline-start, actions at inline-end', lang === 'en' ? tb.t < tb.s : tb.t > tb.s, JSON.stringify(tb));
    await ctx.close();
  }
}
for (const lang of ['en', 'ar']) {
  const { ctx, page } = await open('phone', lang);
  const xs = await page.$$eval('.ys-tabbar .ys-tab', (els) => els.map((e) => e.getBoundingClientRect().x));
  T(`B-phone-${lang}-tabbar`, 'tab bar order follows reading direction', lang === 'en' ? xs[0] < xs[xs.length - 1] : xs[0] > xs[xs.length - 1], xs.join(','));
  await ctx.close();
}

/* ---------- C. language switching ---------- */
{
  const { ctx, page } = await open('desktop', 'en');
  await page.click('[data-testid="lang-toggle"]');
  const a = await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, nav: document.querySelector('.ys-nav-item[aria-current]').textContent, stored: JSON.parse(localStorage.getItem('YFORMS_S7_PREFS')).lang }));
  T('C-1', 'toggle switches to Arabic RTL with translated navigation and persists the choice', a.dir === 'rtl' && a.lang === 'ar' && /نظرة عامة/.test(a.nav) && a.stored === 'ar', JSON.stringify(a));
  await page.goto(`file://${HTML}#/schedule`); await page.reload(); await page.waitForSelector('.ys-app');
  const b = await page.evaluate(() => ({ dir: document.documentElement.dir, title: document.querySelector('h1').textContent }));
  T('C-2', 'language survives a reload (localStorage) and deep link opens the Arabic Schedule', b.dir === 'rtl' && /الجدول/.test(b.title), JSON.stringify(b));
  await page.click('[data-testid="lang-toggle"]');
  const c = await page.evaluate(() => ({ dir: document.documentElement.dir, title: document.querySelector('h1').textContent }));
  T('C-3', 'toggle back to English LTR', c.dir === 'ltr' && c.title === 'Schedule', JSON.stringify(c));
  await ctx.close();
}

/* ---------- D. schedule (calendar) ---------- */
for (const lang of ['en', 'ar']) {
  const { ctx, page } = await open('desktop', lang, 'schedule');
  await go(page, lang, 'schedule');
  const xs = await page.$$eval('[data-testid="cal-head"]', (els) => els.map((e) => Math.round(e.getBoundingClientRect().x)));
  const sorted = lang === 'en' ? [...xs].sort((a, b) => a - b) : [...xs].sort((a, b) => b - a);
  T(`D-${lang}-1`, 'week shows 7 day columns, first day at the inline-start side', xs.length === 7 && JSON.stringify(xs) === JSON.stringify(sorted), xs.join(','));
  const timeX = await page.evaluate(() => ({ t: document.querySelector('.ys-cal-time').getBoundingClientRect().x, c: document.querySelector('.ys-cal-col').getBoundingClientRect().x }));
  T(`D-${lang}-2`, 'time axis is on the inline-start side', lang === 'en' ? timeX.t < timeX.c : timeX.t > timeX.c, JSON.stringify(timeX));
  const n = await page.locator('[data-testid="event"]').count();
  T(`D-${lang}-3`, 'all 10 synthetic sessions are rendered', n === 10, n);
  await page.locator('[data-testid="event"]').first().click();
  const insp = await page.locator('[data-testid="inspector"]').innerText();
  T(`D-${lang}-4`, 'selecting an event fills the docked inspector with details', lang === 'en' ? /Sample Course A/.test(insp) && /Room A/.test(insp) : /دورة تجريبية/.test(insp) && /القاعة أ/.test(insp), insp.slice(0, 120));
  const overlapWarn = await page.locator('[data-testid="event"] .ys-icon[data-icon="warn"]').count();
  T(`D-${lang}-5`, 'same-room overlap is flagged visually (se9/se10, Room A)', overlapWarn === 2, overlapWarn);
  await ctx.close();
}
{
  const { ctx, page } = await open('desktop', 'en', 'schedule');
  await go(page, 'en', 'schedule');
  await page.getByRole('button', { name: 'Next' }).click();
  const r = await page.locator('[data-testid="range"]').innerText();
  T('D-nav', 'next-week button moves the range (10 Jan – 16 Jan)', /10 Jan/.test(r) && /16 Jan/.test(r), r);
  await page.getByRole('button', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Agenda' }).click();
  T('D-agenda', 'agenda view lists sessions as buttons', (await page.locator('[data-testid="agenda"] .ys-agenda-item').count()) === 10, '');
  await ctx.close();
}
for (const vp of ['tablet', 'phone']) {
  const { ctx, page } = await open(vp, 'ar', 'schedule');
  await go(page, 'ar', 'schedule');
  if (vp === 'phone') await page.getByRole('button', { name: 'أسبوع' }).click();
  const ev = page.locator('[data-testid="event"]').first();
  await ev.scrollIntoViewIfNeeded();
  await ev.click();
  const dlg = page.locator('aside[role="dialog"]');
  T(`D-${vp}-sheet`, 'event opens the contextual panel as a modal sheet', await dlg.isVisible(), '');
  const inside = await page.evaluate(() => document.querySelector('aside[role="dialog"]').contains(document.activeElement));
  T(`D-${vp}-focus`, 'focus moves into the sheet', inside, '');
  await page.keyboard.press('Escape');
  T(`D-${vp}-esc`, 'Escape closes the sheet and returns focus to the event', (await dlg.count()) === 0 && (await page.evaluate(() => document.activeElement?.dataset?.testid)) === 'event', '');
  await ctx.close();
}

/* ---------- E. dialog, form validation, toast ---------- */
for (const lang of ['en', 'ar']) {
  const { ctx, page } = await open('desktop', lang, 'schedule');
  await go(page, lang, 'schedule');
  const newBtn = page.locator('.ys-pane-bar .ys-btn[data-variant="primary"]');
  await newBtn.click();
  const dlg = page.locator('[role="dialog"][aria-modal="true"]');
  T(`E-${lang}-1`, 'dialog opens with an accessible name', (await dlg.isVisible()) && !!(await dlg.getAttribute('aria-labelledby')), '');
  let trapped = true;
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); if (!(await page.evaluate(() => document.querySelector('[role="dialog"]').contains(document.activeElement)))) trapped = false; }
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Shift+Tab'); if (!(await page.evaluate(() => document.querySelector('[role="dialog"]').contains(document.activeElement)))) trapped = false; }
  T(`E-${lang}-2`, 'Tab and Shift+Tab keep focus inside the dialog', trapped, '');
  await dlg.getByRole('button').last().click(); // Save with empty title
  const errs1 = await dlg.locator('[role="alert"]').allInnerTexts();
  const invalid = await dlg.locator('[aria-invalid="true"]').count();
  T(`E-${lang}-3`, 'empty title shows an announced error and marks the field invalid', errs1.length === 1 && invalid === 1, JSON.stringify(errs1));
  await dlg.locator('input.ys-input').first().fill('QA session');
  await dlg.locator('input[type="time"]').nth(1).fill('08:00');
  await dlg.getByRole('button').last().click();
  const errs2 = await dlg.locator('[role="alert"]').allInnerTexts();
  T(`E-${lang}-4`, 'end before start shows the range error', errs2.length === 1 && (lang === 'en' ? /after start/.test(errs2[0]) : /بعد وقت البداية/.test(errs2[0])), JSON.stringify(errs2));
  await dlg.locator('input[type="time"]').nth(1).fill('10:00');
  await dlg.getByRole('button').last().click();
  await page.waitForSelector('[role="status"]');
  const toast = await page.locator('[role="status"]').first().innerText();
  const count = await page.locator('[data-testid="event"]').count();
  T(`E-${lang}-5`, 'valid save closes the dialog, shows a status notification and adds the event', (await dlg.count()) === 0 && count === 11 && toast.length > 5, `${count} ${toast}`);
  T(`E-${lang}-6`, 'focus returns to the button that opened the dialog', await page.evaluate(() => document.activeElement?.classList.contains('ys-btn') && document.activeElement?.dataset?.variant === 'primary'), '');
  await ctx.close();
}
{
  const { ctx, page } = await open('desktop', 'en', 'schedule');
  await go(page, 'en', 'schedule');
  await page.locator('.ys-pane-bar .ys-btn[data-variant="primary"]').click();
  await page.keyboard.press('Escape');
  T('E-esc', 'Escape closes the dialog', (await page.locator('[role="dialog"]').count()) === 0, '');
  await ctx.close();
}

/* ---------- F. menu keyboard behaviour ---------- */
{
  const { ctx, page } = await open('desktop', 'en', 'components');
  await go(page, 'en', 'components');
  const trig = page.getByRole('button', { name: 'Open menu' });
  await trig.click();
  const items = page.getByRole('menuitem');
  T('F-1', 'menu opens with 3 items and focuses the first', (await items.count()) === 3 && (await page.evaluate(() => document.activeElement?.textContent)) === 'First action', '');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  T('F-2', 'ArrowDown moves through items', (await page.evaluate(() => document.activeElement?.textContent)) === 'Remove', '');
  await page.keyboard.press('ArrowDown');
  T('F-3', 'focus wraps to the first item', (await page.evaluate(() => document.activeElement?.textContent)) === 'First action', '');
  await page.keyboard.press('Escape');
  T('F-4', 'Escape closes the menu and returns focus to the trigger', (await page.getByRole('menu').count()) === 0 && (await page.evaluate(() => document.activeElement?.textContent)) === 'Open menu', '');
  await page.getByTestId('show-toast').click();
  T('F-5', 'notification appears with role=status', (await page.locator('[role="status"]').count()) >= 1, '');
  await ctx.close();
}

/* ---------- G. directory (Finder-style) ---------- */
for (const lang of ['en', 'ar']) {
  const { ctx, page } = await open('desktop', lang, 'directory');
  await go(page, lang, 'directory');
  T(`G-${lang}-1`, '12 synthetic rows listed', (await page.locator('.ys-table tbody tr').count()) === 12, '');
  const firstBefore = await page.locator('.ys-table tbody tr').first().innerText();
  await page.locator('.ys-table th button').first().click();
  const th = await page.locator('.ys-table th').first().getAttribute('aria-sort');
  await page.locator('.ys-table th button').first().click();
  const th2 = await page.locator('.ys-table th').first().getAttribute('aria-sort');
  const firstAfter = await page.locator('.ys-table tbody tr').first().innerText();
  T(`G-${lang}-2`, 'column sorting toggles aria-sort ascending/descending and reorders rows', th === 'ascending' && th2 === 'descending' && firstBefore !== firstAfter, `${th} ${th2}`);
  const align = await page.evaluate(() => { const c = document.querySelector('.ys-table thead th').getBoundingClientRect(); const t = document.querySelector('.ys-table').getBoundingClientRect(); return { c: c.x, t: t.x, tr: t.right, cr: c.right }; });
  T(`G-${lang}-3`, 'first column is at the inline-start edge of the table', lang === 'en' ? Math.abs(align.c - align.t) < 3 : Math.abs(align.cr - align.tr) < 3, JSON.stringify(align));
  await page.locator('.ys-search input').fill(lang === 'en' ? 'Layla' : 'ليلى');
  T(`G-${lang}-4`, 'filter narrows to one row (search works in the active language)', (await page.locator('.ys-table tbody tr').count()) === 1, '');
  await page.locator('.ys-table tbody tr').first().click();
  const insp = await page.locator('[data-testid="inspector"]').innerText();
  T(`G-${lang}-5`, 'row selection populates the inspector', /SYN-003/.test(insp), insp.slice(0, 80));
  await page.locator('.ys-search input').fill('');
  await page.getByRole('button', { name: lang === 'en' ? 'Icons' : 'أيقونات' }).click();
  T(`G-${lang}-6`, 'icon view renders 12 selectable tiles', (await page.locator('.ys-icontile').count()) === 12, '');
  await ctx.close();
}

/* ---------- H. notices, I. tasks ---------- */
{
  const { ctx, page } = await open('desktop', 'en', 'notices');
  await go(page, 'en', 'notices');
  const unread0 = await page.locator('.ys-mail-item[data-unread="true"]').count();
  await page.locator('.ys-mail-item').nth(1).click();
  const unread1 = await page.locator('.ys-mail-item[data-unread="true"]').count();
  T('H-1', 'opening an unread notice marks it read', unread0 === 2 && unread1 === 1, `${unread0}->${unread1}`);
  await page.locator('.ys-mail-read').getByRole('button', { name: 'Archive' }).click();
  T('H-2', 'archive removes it from the inbox and announces it', (await page.locator('.ys-mail-item').count()) === 4 && (await page.locator('[role="status"]').innerText()).includes('archived'), '');
  await ctx.close();
  const p = await open('phone', 'ar', 'notices');
  await go(p.page, 'ar', 'notices');
  T('H-3', 'phone shows the reading pane stacked (no list) and a mirrored back control', (await p.page.locator('.ys-mail-list').count()) === 0 && (await p.page.locator('.ys-iconbtn .ys-icon[data-icon="back"].ys-mirror').count()) === 1, '');
  await p.page.locator('.ys-iconbtn[aria-label="رجوع"]').click();
  T('H-4', 'back returns to the list', (await p.page.locator('.ys-mail-item').count()) === 5, '');
  await p.ctx.close();
}
{
  const { ctx, page } = await open('desktop', 'en', 'tasks');
  await go(page, 'en', 'tasks');
  const before = await page.locator('.ys-task').count();
  await page.locator('.ys-addrow input').fill('QA task');
  await page.locator('.ys-addrow input').press('Enter');
  await page.getByRole('button', { name: /^All/ }).click();
  const after = await page.locator('.ys-task').count();
  T('I-1', 'Enter adds a task (visible in All)', after >= before && (await page.locator('.ys-task-text', { hasText: 'QA task' }).count()) === 1, `${before}->${after}`);
  await page.locator('.ys-task input[type="checkbox"]').first().click();
  const gone = (await page.locator('.ys-task-text', { hasText: 'QA task' }).count()) === 0;
  await page.getByRole('button', { name: /^Completed/ }).click();
  T('I-2', 'checking a task moves it from All to Completed', gone && (await page.locator('.ys-task[data-done="true"] .ys-task-text', { hasText: 'QA task' }).count()) === 1, '');
  await ctx.close();
}

/* ---------- J. settings: theme, text size, density, numerals, persistence ---------- */
{
  const { ctx, page } = await open('desktop', 'en', 'settings');
  await go(page, 'en', 'settings');
  const bg = () => page.evaluate(() => getComputedStyle(document.querySelector('.ys')).backgroundColor);
  const bg0 = await bg();
  await page.getByRole('button', { name: 'Dark' }).click();
  const bg1 = await bg();
  T('J-1', 'dark theme changes the palette', bg0 !== bg1 && (await page.evaluate(() => document.querySelector('.ys').dataset.theme)) === 'dark', `${bg0} ${bg1}`);
  const fs0 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.ys-row-label')).fontSize));
  await page.getByRole('button', { name: 'Accessibility' }).click();
  await page.getByRole('button', { name: 'A++' }).click();
  await page.getByRole('button', { name: 'Appearance' }).click();
  const fs1 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.ys-row-label')).fontSize));
  T('J-2', 'text size A++ scales type by 25%', Math.abs(fs1 / fs0 - 1.25) < 0.03, `${fs0} -> ${fs1}`);
  await page.getByRole('button', { name: 'Accessibility' }).click();
  await page.getByRole('switch', { name: 'Reduce motion' }).click();
  T('J-3', 'reduce motion switch sets data-motion and aria-checked', (await page.evaluate(() => document.querySelector('.ys').dataset.motion)) === 'reduce' && (await page.getByRole('switch', { name: 'Reduce motion' }).getAttribute('aria-checked')) === 'true', '');
  await page.reload(); await page.waitForSelector('.ys-app');
  T('J-4', 'preferences persist across reload', (await page.evaluate(() => document.querySelector('.ys').dataset.theme)) === 'dark', '');
  await page.getByRole('button', { name: 'Language & Region' }).click();
  await page.getByRole('button', { name: 'العربية' }).click();
  await page.getByRole('button', { name: 'هندية عربية' }).click();
  await page.evaluate(() => { window.location.hash = '/schedule'; });
  await page.waitForSelector('[data-testid="cal-head"]');
  const digits = await page.locator('[data-testid="cal-head"] .ys-cal-date').first().innerText();
  T('J-5', 'Arabic-Indic numerals apply to the calendar', /[\u0660-\u0669]/.test(digits), digits);
  await ctx.close();
}

/* ---------- K. touch targets (phone, touch emulation) ---------- */
for (const lang of ['en', 'ar']) {
  const { ctx, page } = await open('phone', lang);
  const small = [];
  for (const s of SCREENS) {
    await page.goto(URL(lang, s)); await page.reload(); await page.waitForSelector('.ys-app'); await page.waitForTimeout(100);
    const r = await page.evaluate((screen) => {
      const out = [];
      const sel = 'button, a[href], select, input:not([type="hidden"]), [role="switch"], [role="option"], tr[tabindex]';
      for (const el of document.querySelectorAll(sel)) {
        if (el.closest('.ys-ev')) continue; // calendar blocks are sized by duration; the Agenda view gives full-size targets
        if (el.classList.contains('ys-skip')) continue;
        let t = el;
        if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) t = el.closest('label') ?? el;
        if (el.classList.contains('ys-switch')) t = el.closest('.ys-switch-hit') ?? el;
        const cs = getComputedStyle(t); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const b = t.getBoundingClientRect(); if (!b.width || !b.height) continue;
        if (b.width < 43.5 || b.height < 43.5) out.push(`${screen}:${t.tagName.toLowerCase()}.${(t.className || '').toString().split(' ')[0]}[${(t.getAttribute('aria-label') || t.textContent || '').trim().slice(0, 16)}] ${Math.round(b.width)}x${Math.round(b.height)}`);
      }
      return out;
    }, s);
    small.push(...r);
  }
  T(`K-${lang}`, 'phone: every interactive control on all 7 screens is at least 44x44 CSS px', small.length === 0, small.slice(0, 8).join(' ; '));
  await ctx.close();
}

/* ---------- L. tablet sheet and phone More dialog ---------- */
{
  const { ctx, page } = await open('phone', 'en');
  await page.locator('.ys-tab', { hasText: 'More' }).click();
  T('L-1', 'phone More opens a dialog with Tasks, Settings and Components', (await page.locator('[role="dialog"] .ys-nav-item').count()) === 3, '');
  await page.locator('[role="dialog"] .ys-nav-item', { hasText: 'Settings' }).click();
  T('L-2', 'choosing an item navigates and closes the dialog', (await page.locator('h1').innerText()) === 'Settings' && (await page.locator('[role="dialog"]').count()) === 0, '');
  await ctx.close();
}
{
  const { ctx, page } = await open('tablet', 'en');
  const labels = await page.locator('.ys-nav-item[aria-label]').count();
  T('L-3', 'tablet rail: icon-only navigation keeps accessible names', labels === 7, labels);
  await ctx.close();
}
{
  const { ctx, page } = await open('desktop', 'en');
  await page.evaluate(() => document.querySelector('.ys-skip').focus());
  const top = await page.evaluate(() => document.querySelector('.ys-skip').getBoundingClientRect().top);
  T('L-4', 'skip link becomes visible on keyboard focus', top >= 0, top);
  await ctx.close();
}

await browser.close();
console.log(`TOTAL ${pass + fail} pass ${pass} fail ${fail}`);
process.exit(fail ? 1 : 0);
