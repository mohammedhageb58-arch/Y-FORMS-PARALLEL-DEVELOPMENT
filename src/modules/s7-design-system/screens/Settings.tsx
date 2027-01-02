import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Icon, IconButton, Segmented, Switch } from '../components/primitives.tsx';
import { Workspace } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import type { Prefs } from '../context.tsx';
import type { MsgKey } from '../i18n.ts';

type Cat = 'general' | 'appearance' | 'language' | 'notifications' | 'accessibility';
const CATS: { id: Cat; icon: string; color: string; key: MsgKey }[] = [
  { id: 'general', icon: 'settings', color: 'gray', key: 'set.general' },
  { id: 'appearance', icon: 'palette', color: 'blue', key: 'set.appearance' },
  { id: 'language', icon: 'globe', color: 'navy', key: 'set.language' },
  { id: 'notifications', icon: 'bell', color: 'red', key: 'set.notifications' },
  { id: 'accessibility', icon: 'accessibility', color: 'green', key: 'set.accessibility' },
];

function Row({ label, children, id }: { label: string; children: ReactNode; id?: string }) {
  return (
    <div className="ys-row">
      <div className="ys-row-text"><label className="ys-row-label" htmlFor={id}>{label}</label></div>
      <div className="ys-row-ctl">{children}</div>
    </div>
  );
}

export function Settings() {
  const { t, prefs, setPref, resetPrefs, layout, toast } = useS7();
  const [cat, setCat] = useState<Cat | null>(layout === 'phone' ? null : 'appearance');
  const stacked = layout === 'phone';
  const active: Cat | null = stacked ? cat : (cat ?? 'appearance');
  const sw = <K extends keyof Prefs>(k: K, label: string) => (
    <Row label={label}><Switch label={label} checked={prefs[k] as boolean} onChange={(v) => setPref(k, v as Prefs[K])} /></Row>
  );

  const detail = active ? (
    <div className="ys-set-detail"><div className="ys-set-detail-inner">
      <div className="ys-wrap">
        {stacked ? <IconButton icon="back" label={t('toolbar.back')} onClick={() => setCat(null)} /> : null}
        <h2 className="ys-h1">{t(CATS.find((c) => c.id === active)!.key)}</h2>
      </div>
      {active === 'general' ? (
        <>
          <div className="ys-group" style={{ marginBlockStart: 16 }}>
            <Row label={t('set.firstDow')} id="s-dow">
              <select id="s-dow" className="ys-select" value={prefs.firstDow} onChange={(e) => setPref('firstDow', Number(e.target.value) as Prefs['firstDow'])}>
                {([0, 1, 6] as const).map((d) => <option key={d} value={d}>{t(`dow.${d}` as MsgKey)}</option>)}
              </select>
            </Row>
          </div>
          <p className="ys-hint" style={{ marginBlockStart: 8 }}>{t('set.previewNote')}</p>
          <div style={{ marginBlockStart: 16 }}><Button onClick={() => { resetPrefs(); toast(t('set.resetDone')); }}>{t('set.reset')}</Button></div>
        </>
      ) : null}
      {active === 'appearance' ? (
        <div className="ys-group" style={{ marginBlockStart: 16 }}>
          <Row label={t('set.theme')}><Segmented<Prefs['theme']> label={t('set.theme')} value={prefs.theme} onChange={(v) => setPref('theme', v)} options={[{ value: 'light', label: t('set.themeLight') }, { value: 'dark', label: t('set.themeDark') }, { value: 'auto', label: t('set.themeAuto') }]} /></Row>
          <Row label={t('set.density')}><Segmented<Prefs['density']> label={t('set.density')} value={prefs.density} onChange={(v) => setPref('density', v)} options={[{ value: 'comfortable', label: t('set.densityComfortable') }, { value: 'compact', label: t('set.densityCompact') }]} /></Row>
        </div>
      ) : null}
      {active === 'language' ? (
        <div className="ys-group" style={{ marginBlockStart: 16 }}>
          <Row label={t('set.lang')}><Segmented<Prefs['lang']> label={t('set.lang')} value={prefs.lang} onChange={(v) => setPref('lang', v)} options={[{ value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }]} /></Row>
          <Row label={t('set.digits')}><Segmented<Prefs['digits']> label={t('set.digits')} value={prefs.digits} onChange={(v) => setPref('digits', v)} options={[{ value: 'latn', label: t('set.digitsLatn') }, { value: 'arab', label: t('set.digitsArab') }]} /></Row>
        </div>
      ) : null}
      {active === 'notifications' ? (
        <div className="ys-group" style={{ marginBlockStart: 16 }}>
          {sw('notifyTasks', t('set.notifyTasks'))}
          {sw('notifySchedule', t('set.notifySchedule'))}
          {sw('notifyNotices', t('set.notifyNotices'))}
        </div>
      ) : null}
      {active === 'accessibility' ? (
        <div className="ys-group" style={{ marginBlockStart: 16 }}>
          <Row label={t('set.textSize')}><Segmented<Prefs['textScale']> label={t('set.textSize')} value={prefs.textScale} onChange={(v) => setPref('textScale', v)} options={[{ value: 100, label: 'A' }, { value: 112, label: 'A+' }, { value: 125, label: 'A++' }]} /></Row>
          {sw('reduceMotion', t('set.reduceMotion'))}
        </div>
      ) : null}
    </div></div>
  ) : null;

  return (
    <Workspace flush panelOpen={false} setPanelOpen={() => undefined}>
      <div className="ys-split">
        {!stacked || !active ? (
          <nav className="ys-set-list" aria-label={t('set.title')}>
            <ul className="ys-nav">
              {CATS.map((c) => (
                <li key={c.id}>
                  <button type="button" className="ys-nav-item" aria-current={active === c.id ? 'page' : undefined} onClick={() => setCat(c.id)}>
                    <span className="ys-set-icon" data-c={c.color}><Icon name={c.icon} /></span>
                    <span>{t(c.key)}</span>
                    <span style={{ marginInlineStart: 'auto' }}><Icon name="chevronEnd" /></span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {detail}
      </div>
    </Workspace>
  );
}
