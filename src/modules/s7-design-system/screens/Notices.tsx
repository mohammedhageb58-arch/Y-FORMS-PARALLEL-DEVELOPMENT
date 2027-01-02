import { useMemo, useState } from 'react';
import { Badge, Button, Icon, IconButton, SideItem } from '../components/primitives.tsx';
import { Workspace } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import type { Notice } from '../fixtures.ts';

type Box = 'inbox' | 'flagged' | 'archive';

export function Notices() {
  const { t, pick, date, num, layout, notices, patchNotice, toast } = useS7();
  const [box, setBox] = useState<Box>('inbox');
  const [sel, setSel] = useState<string | null>('n1');

  const inBox = useMemo(() => notices.filter((n) => (box === 'archive' ? n.archived : box === 'flagged' ? n.flagged && !n.archived : !n.archived)), [notices, box]);
  const open: Notice | null = notices.find((n) => n.id === sel) ?? null;
  const unread = notices.filter((n) => n.unread && !n.archived).length;
  const stacked = layout === 'phone';
  const showList = !stacked || !open;
  const showRead = !stacked || !!open;

  const pickNotice = (n: Notice) => { setSel(n.id); if (n.unread) patchNotice(n.id, { unread: false }); };
  const boxLabel = (b: Box) => (b === 'inbox' ? t('mail.inbox') : b === 'flagged' ? t('mail.flagged') : t('mail.archive'));

  return (
    <Workspace flush panelOpen={false} setPanelOpen={() => undefined}>
      <div className="ys-split">
        {layout === 'desktop' ? (
          <nav className="ys-pane-list" aria-label={t('mail.title')}>
            <div className="ys-pane-title">{t('mail.title')}</div>
            <SideItem icon="notices" label={t('mail.inbox')} current={box === 'inbox'} count={num(unread)} onClick={() => setBox('inbox')} />
            <SideItem icon="flag" label={t('mail.flagged')} current={box === 'flagged'} onClick={() => setBox('flagged')} />
            <SideItem icon="archive" label={t('mail.archive')} current={box === 'archive'} onClick={() => setBox('archive')} />
          </nav>
        ) : null}
        {showList ? (
          <div className="ys-mail-list" style={stacked ? { inlineSize: '100%', borderInlineEnd: 0 } : undefined} data-testid="mail-list">
            {layout !== 'desktop' ? (
              <div className="ys-pane-bar">
                <select className="ys-select" aria-label={t('mail.title')} value={box} onChange={(e) => setBox(e.target.value as Box)}>
                  {(['inbox', 'flagged', 'archive'] as Box[]).map((b) => <option key={b} value={b}>{boxLabel(b)}</option>)}
                </select>
              </div>
            ) : null}
            <div className="ys-pane-bar" style={{ minBlockSize: 0 }}><span className="ys-muted" aria-live="polite">{t('mail.unreadCount', { n: num(unread) })}</span></div>
            {inBox.length === 0 ? <div className="ys-empty">{t('common.empty')}</div> : inBox.map((n) => (
              <button key={n.id} type="button" className="ys-mail-item" data-unread={n.unread} aria-current={n.id === sel ? 'true' : undefined} onClick={() => pickNotice(n)}>
                <span className="ys-mail-subject">{pick(n.subjectEn, n.subjectAr)}</span>
                <span className="ys-mail-meta"><span>{pick(n.fromEn, n.fromAr)}</span><span className="ys-num">{date(n.date)}</span></span>
              </button>
            ))}
          </div>
        ) : null}
        {showRead ? (
          <div className="ys-mail-read" data-testid="mail-read">
            {open ? (
              <>
                <div className="ys-wrap" style={{ marginBlockEnd: 12 }}>
                  {stacked ? <IconButton icon="back" label={t('toolbar.back')} onClick={() => setSel(null)} /> : null}
                  <Button icon="flag" onClick={() => { patchNotice(open.id, { flagged: !open.flagged }); if (!open.flagged) toast(t('mail.flaggedToast')); }}>{open.flagged ? t('mail.unflag') : t('mail.flag')}</Button>
                  <Button onClick={() => patchNotice(open.id, { unread: true })}>{t('mail.markUnread')}</Button>
                  <Button icon="archive" onClick={() => { patchNotice(open.id, { archived: true }); setSel(null); toast(t('mail.archived')); }}>{t('mail.archiveAct')}</Button>
                </div>
                <h2>{pick(open.subjectEn, open.subjectAr)}</h2>
                <p className="ys-muted">{t('mail.from')}: {pick(open.fromEn, open.fromAr)} · <span className="ys-num">{date(open.date, 'long')}</span> {open.flagged ? <Badge tone="warn">{t('mail.flagged')}</Badge> : null}</p>
                <p className="ys-mail-body">{pick(open.bodyEn, open.bodyAr)}</p>
              </>
            ) : <div className="ys-empty"><div><Icon name="notices" /><p>{t('mail.pick')}</p></div></div>}
          </div>
        ) : null}
      </div>
    </Workspace>
  );
}
