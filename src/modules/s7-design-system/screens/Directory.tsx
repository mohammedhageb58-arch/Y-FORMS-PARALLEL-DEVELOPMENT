import { useMemo, useState } from 'react';
import { Avatar, Badge, Icon, Segmented, SideItem, initials } from '../components/primitives.tsx';
import type { Tone } from '../components/primitives.tsx';
import { DataTable } from '../components/DataTable.tsx';
import type { Column } from '../components/DataTable.tsx';
import { EmptyInspector, InspectorToggle, Workspace } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import { PEOPLE } from '../fixtures.ts';
import type { Person, PersonStatus } from '../fixtures.ts';
import type { MsgKey } from '../i18n.ts';

type Filter = 'all' | 'instructors' | PersonStatus;
const TONE: Record<PersonStatus, Tone> = { active: 'ok', training: 'info', leave: 'warn' };
const SWATCH: Record<PersonStatus, string> = { active: '#16A34A', training: '#2563EB', leave: '#D97706' };

export function Directory() {
  const { t, name, num, layout } = useS7();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<'list' | 'grid'>('list');
  const [sel, setSel] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);

  const rows = useMemo(() => PEOPLE.filter((p) => {
    if (filter === 'instructors' && p.role !== 'instructor') return false;
    if ((filter === 'active' || filter === 'training' || filter === 'leave') && p.status !== filter) return false;
    const needle = q.trim().toLowerCase();
    return !needle || p.id.toLowerCase().includes(needle) || p.nameEn.toLowerCase().includes(needle) || p.nameAr.includes(q.trim());
  }), [filter, q]);
  const count = (f: Filter) => PEOPLE.filter((p) => (f === 'all' ? true : f === 'instructors' ? p.role === 'instructor' : p.status === f)).length;
  const selected = PEOPLE.find((p) => p.id === sel) ?? null;
  const choose = (p: Person) => { setSel(p.id); if (layout !== 'desktop') setPanel(true); };
  const statusKey = (s: PersonStatus): MsgKey => `status.${s}`;
  const roleKey = (r: Person['role']): MsgKey => `role.${r}`;

  const columns: Column<Person>[] = [
    { key: 'name', label: t('dir.name'), sortValue: (p) => name(p), render: (p) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Avatar text={initials(name(p))} /><strong>{name(p)}</strong></span> },
    { key: 'id', label: t('dir.id'), sortValue: (p) => p.id, render: (p) => <span className="ys-num" dir="ltr">{p.id}</span> },
    { key: 'role', label: t('dir.role'), sortValue: (p) => t(roleKey(p.role)), render: (p) => t(roleKey(p.role)) },
    { key: 'status', label: t('dir.status'), sortValue: (p) => p.status, render: (p) => <Badge tone={TONE[p.status]}>{t(statusKey(p.status))}</Badge> },
    { key: 'base', label: t('dir.base'), sortValue: (p) => p.base, render: (p) => <span className="ys-num" dir="ltr">{p.base}</span>, end: true, optional: true },
  ];

  const filterOptions: { value: Filter; label: string }[] = [
    { value: 'all', label: t('dir.all') }, { value: 'instructors', label: t('dir.instructors') },
    { value: 'active', label: t('status.active') }, { value: 'training', label: t('status.training') }, { value: 'leave', label: t('status.leave') },
  ];

  const inspector = selected ? (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><Avatar size="lg" text={initials(name(selected))} /><div><h3>{name(selected)}</h3><p className="ys-muted ys-num" dir="ltr">{selected.id}</p></div></div>
      <dl className="ys-kv">
        <dt>{t('dir.role')}</dt><dd>{t(roleKey(selected.role))}</dd>
        <dt>{t('dir.status')}</dt><dd><Badge tone={TONE[selected.status]}>{t(statusKey(selected.status))}</Badge></dd>
        <dt>{t('dir.base')}</dt><dd className="ys-num" dir="ltr">{selected.base}</dd>
      </dl>
    </>
  ) : <EmptyInspector />;

  return (
    <Workspace flush inspector={inspector} panelOpen={panel} setPanelOpen={setPanel}>
      <div className="ys-split">
        {layout === 'desktop' ? (
          <nav className="ys-pane-list" aria-label={t('dir.favorites')}>
            <div className="ys-pane-title">{t('dir.favorites')}</div>
            <SideItem icon="directory" label={t('dir.all')} current={filter === 'all'} count={num(count('all'))} onClick={() => setFilter('all')} />
            <SideItem icon="user" label={t('dir.instructors')} current={filter === 'instructors'} count={num(count('instructors'))} onClick={() => setFilter('instructors')} />
            <div className="ys-pane-title">{t('dir.tags')}</div>
            {(['active', 'training', 'leave'] as PersonStatus[]).map((s) => <SideItem key={s} swatch={SWATCH[s]} label={t(statusKey(s))} current={filter === s} count={num(count(s))} onClick={() => setFilter(s)} />)}
          </nav>
        ) : null}
        <div className="ys-pane-main">
          <div className="ys-pane-bar">
            <div className="ys-search" style={{ flex: '1 1 180px' }}>
              <Icon name="search" />
              <input className="ys-input" type="search" aria-label={t('dir.filter')} placeholder={t('dir.filter')} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {layout !== 'desktop' ? (
              <select className="ys-select" aria-label={t('dir.tags')} style={{ inlineSize: 'auto', flex: '0 1 170px' }} value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
                {filterOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : null}
            <Segmented<'list' | 'grid'> label="View" value={mode} onChange={setMode} options={[{ value: 'list', label: t('dir.list') }, { value: 'grid', label: t('dir.grid') }]} />
            <span className="ys-muted ys-num" aria-live="polite">{t('dir.results', { n: num(rows.length) })}</span>
            <InspectorToggle open={panel} setOpen={setPanel} />
          </div>
          <div className="ys-pane-scroll">
            {rows.length === 0 ? <div className="ys-empty">{t('common.empty')}</div> : mode === 'list' ? (
              <DataTable<Person> label={t('dir.title')} columns={columns} rows={rows} selectedId={sel} onSelect={choose} />
            ) : (
              <div className="ys-icons" role="listbox" aria-label={t('dir.title')}>
                {rows.map((p) => (
                  <button key={p.id} type="button" role="option" className="ys-icontile" aria-selected={p.id === sel} onClick={() => choose(p)}>
                    <Avatar size="lg" text={initials(name(p))} /><strong>{name(p)}</strong><span className="ys-muted">{t(roleKey(p.role))}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Workspace>
  );
}

