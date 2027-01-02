import { createContext, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Badge, Icon, IconButton } from './primitives.tsx';
import { Dialog, Menu, Toasts, useFocusTrap } from './overlays.tsx';
import { Button } from './primitives.tsx';
import { useS7 } from '../context.tsx';
import type { MsgKey } from '../i18n.ts';

export type ScreenId = 'overview' | 'schedule' | 'directory' | 'notices' | 'tasks' | 'settings' | 'components';
export const NAV: { id: ScreenId; icon: string; key: MsgKey }[] = [
  { id: 'overview', icon: 'overview', key: 'nav.overview' },
  { id: 'schedule', icon: 'schedule', key: 'nav.schedule' },
  { id: 'directory', icon: 'directory', key: 'nav.directory' },
  { id: 'notices', icon: 'notices', key: 'nav.notices' },
  { id: 'tasks', icon: 'tasks', key: 'nav.tasks' },
  { id: 'settings', icon: 'settings', key: 'nav.settings' },
  { id: 'components', icon: 'components', key: 'nav.components' },
];
const TABS: ScreenId[] = ['overview', 'schedule', 'directory', 'notices'];

const NavCtx = createContext<{ go: (s: ScreenId) => void }>({ go: () => undefined });
export const useNav = () => useContext(NavCtx);

export function Shell({ screen, go, children }: { screen: ScreenId; go: (s: ScreenId) => void; children: ReactNode }) {
  const { t, prefs, setPref, layout, notices } = useS7();
  const [moreOpen, setMoreOpen] = useState(false);
  const unread = notices.filter((n) => n.unread && !n.archived).length;
  const current = NAV.find((n) => n.id === screen) ?? NAV[0];
  const theme = prefs.theme === 'auto' ? (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : prefs.theme;

  return (
    <div className="ys" dir={prefs.lang === 'ar' ? 'rtl' : 'ltr'} lang={prefs.lang} data-theme={theme} data-density={prefs.density} data-layout={layout} data-motion={prefs.reduceMotion ? 'reduce' : undefined}
      style={{ ['--ys-scale' as string]: String(prefs.textScale / 100) }}>
      <NavCtx.Provider value={{ go }}>
        <a className="ys-skip" href="#ys-main">{t('common.skip')}</a>
        <div className="ys-app">
          <nav className="ys-sidebar" aria-label="Primary">
            <div className="ys-brand">
              <div className="ys-brand-mark" aria-hidden="true">Y</div>
              <div className="ys-brand-text"><div className="ys-brand-name">{t('app')}</div><div className="ys-brand-sub">{t('appSub')}</div></div>
            </div>
            <ul className="ys-nav">
              {NAV.map((n, i) => (
                <li key={n.id}>
                  {i === 5 ? <div className="ys-nav-sep" role="separator" /> : null}
                  <button type="button" className="ys-nav-item" aria-current={screen === n.id ? 'page' : undefined} aria-label={layout === 'tablet' ? t(n.key) : undefined} title={t(n.key)} onClick={() => go(n.id)}>
                    <Icon name={n.icon} /><span className="ys-nav-label">{t(n.key)}</span>
                    {n.id === 'notices' && unread > 0 && layout !== 'tablet' ? <span style={{ marginInlineStart: 'auto' }}><Badge tone="info">{unread}</Badge></span> : null}
                  </button>
                </li>
              ))}
            </ul>
            <div className="ys-side-foot">{t('synthetic')}</div>
          </nav>

          <div className="ys-main">
            <header className="ys-toolbar">
              <h1 className="ys-toolbar-title">{t(current.key)}</h1>
              <div className="ys-toolbar-slot">
                <IconButton icon="globe" label={t('toolbar.language')} onClick={() => setPref('lang', prefs.lang === 'ar' ? 'en' : 'ar')} data-testid="lang-toggle" />
                <Menu label={t('toolbar.notifications')} trigger={<><Icon name="bell" />{unread > 0 ? <span className="ys-dot" aria-hidden="true" /> : null}</>} items={[
                  { key: 'a', label: t('notif.a'), text: true }, { key: 'b', label: t('notif.b'), text: true },
                ]} />
              </div>
            </header>
            {children}
          </div>

          <nav className="ys-tabbar" aria-label="Primary">
            {TABS.map((id) => {
              const n = NAV.find((x) => x.id === id)!;
              return (
                <button key={id} type="button" className="ys-tab" aria-current={screen === id ? 'page' : undefined} onClick={() => go(id)}>
                  <Icon name={n.icon} /><span>{t(n.key)}</span>
                </button>
              );
            })}
            <button type="button" className="ys-tab" aria-haspopup="dialog" aria-current={!TABS.includes(screen) ? 'page' : undefined} onClick={() => setMoreOpen(true)}>
              <Icon name="more" /><span>{t('nav.more')}</span>
            </button>
          </nav>
        </div>
        {moreOpen ? (
          <Dialog title={t('nav.more')} onClose={() => setMoreOpen(false)} footer={<Button onClick={() => setMoreOpen(false)}>{t('common.close')}</Button>}>
            <ul className="ys-nav" style={{ gap: 4 }}>
              {NAV.filter((n) => !TABS.includes(n.id)).map((n) => (
                <li key={n.id}><button type="button" className="ys-nav-item" onClick={() => { setMoreOpen(false); go(n.id); }}><Icon name={n.icon} /><span>{t(n.key)}</span></button></li>
              ))}
            </ul>
          </Dialog>
        ) : null}
        <Toasts />
      </NavCtx.Provider>
    </div>
  );
}

/** Content + contextual (inspector) panel. Docked on desktop; slide-over on tablet; bottom sheet on phone. */
export function Workspace({ children, inspector, inspectorTitle, panelOpen, setPanelOpen, flush }: { children: ReactNode; inspector?: ReactNode; inspectorTitle?: string; panelOpen: boolean; setPanelOpen: (v: boolean) => void; flush?: boolean }) {
  const { layout, t } = useS7();
  const hasPanel = inspector !== undefined;
  return (
    <div className="ys-body">
      <main id="ys-main" tabIndex={-1} className={`ys-content${flush ? ' ys-flush' : ''}`}>{children}</main>
      {hasPanel && layout === 'desktop' ? (
        <aside className="ys-inspector" aria-label={inspectorTitle ?? t('inspector.title')} data-testid="inspector">
          <div className="ys-inspector-head"><h2 className="ys-inspector-title">{inspectorTitle ?? t('inspector.title')}</h2></div>
          <div className="ys-inspector-body">{inspector}</div>
        </aside>
      ) : null}
      {hasPanel && layout !== 'desktop' && panelOpen ? <Sheet title={inspectorTitle ?? t('inspector.title')} onClose={() => setPanelOpen(false)}>{inspector}</Sheet> : null}
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  const { t } = useS7();
  useFocusTrap(ref, onClose);
  return (
    <>
      <div className="ys-scrim" onMouseDown={onClose} />
      <aside className="ys-inspector" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1} data-testid="inspector">
        <div className="ys-inspector-head">
          <h2 className="ys-inspector-title">{title}</h2>
          <IconButton icon="close" label={t('common.close')} onClick={onClose} />
        </div>
        <div className="ys-inspector-body">{children}</div>
      </aside>
    </>
  );
}

export function InspectorToggle({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { layout, t } = useS7();
  if (layout === 'desktop') return null;
  return <IconButton icon="panel" label={t('toolbar.inspector')} pressed={open} onClick={() => setOpen(!open)} />;
}

export function EmptyInspector() {
  const { t } = useS7();
  return <p className="ys-muted">{t('common.select')}</p>;
}
