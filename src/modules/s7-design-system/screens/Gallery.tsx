import { useState } from 'react';
import { Avatar, Badge, Button, Card, Field, Icon, Segmented, Switch } from '../components/primitives.tsx';
import { DataTable } from '../components/DataTable.tsx';
import type { Column } from '../components/DataTable.tsx';
import { Dialog, DialogActions, Menu, MenuButton } from '../components/overlays.tsx';
import { Workspace } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import { PEOPLE } from '../fixtures.ts';
import type { Person } from '../fixtures.ts';

const SWATCHES = ['--ys-navy', '--ys-red', '--ys-primary', '--ys-accent', '--ys-bg', '--ys-surface', '--ys-surface-2', '--ys-line', '--ys-ink', '--ys-ink-2', '--ys-ok-bg', '--ys-warn-bg', '--ys-err-bg', '--ys-info-bg'];

export function Gallery() {
  const { t, name, toast } = useS7();
  const [dlg, setDlg] = useState(false);
  const [sw, setSw] = useState(true);
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [chk, setChk] = useState(true);
  const rows = PEOPLE.slice(0, 4);
  const cols: Column<Person>[] = [
    { key: 'n', label: t('dir.name'), sortValue: (p) => name(p), render: (p) => name(p) },
    { key: 'i', label: t('dir.id'), render: (p) => <span className="ys-num" dir="ltr">{p.id}</span>, end: true },
  ];
  return (
    <Workspace panelOpen={false} setPanelOpen={() => undefined}>
      <div className="ys-screen">
        <h2 className="ys-h1">{t('gal.title')}</h2>
        <section className="ys-gal-sec"><h2>{t('gal.tokens')}</h2>
          <div className="ys-token-grid">{SWATCHES.map((n) => <div className="ys-token" key={n}><i style={{ background: `var(${n})` }} /><span>{n}</span></div>)}</div>
        </section>
        <section className="ys-gal-sec"><h2>{t('gal.buttons')}</h2>
          <div className="ys-wrap">
            <Button variant="primary">{t('gal.primary')}</Button><Button>{t('gal.secondary')}</Button><Button variant="plain">{t('gal.plain')}</Button>
            <Button variant="danger">{t('gal.destructive')}</Button><Button disabled>{t('gal.disabled')}</Button><Button variant="primary" icon="plus">{t('common.add')}</Button>
          </div>
        </section>
        <section className="ys-gal-sec"><h2>{t('gal.forms')}</h2>
          <div className="ys-card-grid">
            <Field id="g-text" label={t('gal.text')} hint={t('gal.hint')}><input id="g-text" className="ys-input" placeholder={t('gal.text')} /></Field>
            <Field id="g-err" label={t('gal.error')} error={t('common.required')}><input id="g-err" className="ys-input" aria-invalid="true" aria-describedby="g-err-err" /></Field>
            <Field id="g-sel" label={t('gal.select')}><select id="g-sel" className="ys-select"><option>{t('menu.item1')}</option><option>{t('menu.item2')}</option></select></Field>
          </div>
          <div className="ys-wrap">
            <label className="ys-check"><input type="checkbox" checked={chk} onChange={(e) => setChk(e.target.checked)} />{t('gal.check')}</label>
            <span className="ys-wrap"><Switch checked={sw} onChange={setSw} label={t('gal.switch')} /><span>{t('gal.switch')}</span></span>
            <Segmented<'a' | 'b' | 'c'> label={t('gal.seg')} value={seg} onChange={setSeg} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }]} />
          </div>
        </section>
        <section className="ys-gal-sec"><h2>{t('gal.badges')}</h2>
          <div className="ys-wrap"><Badge tone="ok">{t('gal.ok')}</Badge><Badge tone="warn">{t('gal.warn')}</Badge><Badge tone="err">{t('gal.err')}</Badge><Badge tone="info">{t('gal.info')}</Badge><Badge>{t('gal.neutral')}</Badge><Avatar text="Y" /></div>
        </section>
        <section className="ys-gal-sec"><h2>{t('gal.cards')}</h2>
          <div className="ys-card-grid"><Card title={t('gal.cardTitle')}><p className="ys-muted">{t('gal.cardBody')}</p></Card><Card title={t('gal.cardTitle')}><p className="ys-muted">{t('gal.cardBody')}</p></Card></div>
        </section>
        <section className="ys-gal-sec"><h2>{t('gal.table')}</h2>
          <DataTable<Person> label={t('gal.table')} columns={cols} rows={rows} selectedId={null} onSelect={() => undefined} />
        </section>
        <section className="ys-gal-sec"><h2>{t('gal.overlays')}</h2>
          <div className="ys-wrap">
            <Button onClick={() => setDlg(true)} data-testid="open-dialog">{t('gal.openDialog')}</Button>
            <MenuButton label={t('gal.openMenu')} items={[{ key: '1', label: t('menu.item1') }, { key: '2', label: t('menu.item2') }, { key: '3', label: t('menu.item3'), danger: true }]} />
            <Menu label={t('common.more')} trigger={<Icon name="more" />} items={[{ key: '1', label: t('menu.item1') }, { key: '2', label: t('menu.item2') }]} />
            <Button onClick={() => toast(t('gal.toast'))} data-testid="show-toast">{t('gal.showToast')}</Button>
          </div>
        </section>
        <p className="ys-footnote">{t('synthetic')}</p>
      </div>
      {dlg ? <Dialog title={t('gal.dialogTitle')} onClose={() => setDlg(false)} footer={<DialogActions onCancel={() => setDlg(false)} onConfirm={() => { setDlg(false); toast(t('gal.toast')); }} confirmLabel={t('common.save')} cancelLabel={t('common.cancel')} />}><p>{t('gal.dialogBody')}</p></Dialog> : null}
    </Workspace>
  );
}
