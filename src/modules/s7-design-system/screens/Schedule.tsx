import { useId, useMemo, useState } from 'react';
import { Badge, Button, Field, Icon, IconButton, Segmented } from '../components/primitives.tsx';
import { Avatar, initials } from '../components/primitives.tsx';
import { Dialog } from '../components/overlays.tsx';
import { EmptyInspector, InspectorToggle, Workspace } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import { addDays, layoutDay, overlappingIds, toMinutes, validateSessionForm, weekDays } from '../calendar.ts';
import type { SessionErrors, SessionForm } from '../calendar.ts';
import { DEMO_WEEK_ANCHOR, DEMO_TODAY, PEOPLE, ROOMS } from '../fixtures.ts';
import type { Session } from '../fixtures.ts';

const H0 = 7;
const H1 = 19;
type View = 'week' | 'day' | 'agenda';

export function Schedule() {
  const { t, date, time, num, pick, name, prefs, layout, sessions, addSession, toast } = useS7();
  const [view, setView] = useState<View>(() => (layout === 'phone' ? 'day' : 'week'));
  const [anchor, setAnchor] = useState(DEMO_WEEK_ANCHOR);
  const [sel, setSel] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const [dlg, setDlg] = useState(false);

  const days = view === 'week' ? weekDays(anchor, prefs.firstDow) : [anchor];
  const stripDays = weekDays(anchor, prefs.firstDow);
  const flagged = useMemo(() => overlappingIds(sessions), [sessions]);
  const selected = sessions.find((s) => s.id === sel) ?? null;
  const roomName = (id: string) => { const r = ROOMS.find((x) => x.id === id); return r ? pick(r.en, r.ar) : id; };
  const step = view === 'week' ? 7 : 1;
  const choose = (s: Session) => { setSel(s.id); if (layout !== 'desktop') setPanel(true); };
  const range = days.length > 1 ? `${date(days[0])} – ${date(days[days.length - 1])}` : date(days[0], 'long');

  const grid = (
    <div className="ys-cal" data-testid="calendar">
      <div className="ys-cal-inner" style={{ ['--cols' as string]: days.length, ['--hours' as string]: H1 - H0, ['--colmin' as string]: view === 'week' && layout === 'phone' ? '104px' : '0px' }}>
        <div className="ys-cal-head" aria-hidden="true" />
        {days.map((d) => (
          <div key={d} className="ys-cal-head" data-today={d === DEMO_TODAY} data-testid="cal-head">
            <span className="ys-cal-dow">{date(d, 'weekday')}</span>
            <span className="ys-cal-date ys-num">{date(d, 'day')}</span>
          </div>
        ))}
        <div className="ys-cal-time" aria-hidden="true">
          {Array.from({ length: H1 - H0 }, (_, i) => <span key={i} style={{ insetBlockStart: `${(i / (H1 - H0)) * 100}%`, display: i === 0 ? 'none' : undefined }} className="ys-num">{time(`${String(H0 + i).padStart(2, '0')}:00`)}</span>)}
        </div>
        {days.map((d) => {
          const laid = layoutDay(sessions.filter((s) => s.date === d));
          return (
            <div key={d} className="ys-cal-col" data-today={d === DEMO_TODAY} data-testid="cal-col">
              {laid.map(({ item, lane, lanes }) => {
                const s = toMinutes(item.start) - H0 * 60;
                const e = toMinutes(item.end) - H0 * 60;
                const title = pick(item.titleEn, item.titleAr);
                return (
                  <button key={item.id} type="button" className="ys-ev" data-cat={item.cat} data-selected={item.id === sel} data-testid="event"
                    aria-label={`${title}, ${time(item.start)}–${time(item.end)}, ${roomName(item.room)}${flagged.has(item.id) ? `, ${t('sched.overlap')}` : ''}`}
                    style={{ insetBlockStart: `${(s / ((H1 - H0) * 60)) * 100}%`, blockSize: `${((e - s) / ((H1 - H0) * 60)) * 100}%`, insetInlineStart: `${(lane / lanes) * 100}%`, inlineSize: `calc(${100 / lanes}% - 2px)` }}
                    onClick={() => choose(item)}>
                    <strong>{title}{flagged.has(item.id) ? <span className="ys-ev-warn"><Icon name="warn" /></span> : null}</strong>
                    <span className="ys-num">{time(item.start)}–{time(item.end)}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );

  const agendaDays = view === 'agenda' ? weekDays(anchor, prefs.firstDow) : [];
  const agenda = (
    <div className="ys-pane-scroll" data-testid="agenda">
      {agendaDays.map((d) => {
        const list = sessions.filter((s) => s.date === d).sort((a, b) => a.start.localeCompare(b.start));
        return (
          <section key={d} style={{ marginBlockEnd: 20 }}>
            <h3 style={{ marginBlockEnd: 8 }}>{date(d, 'long')}</h3>
            {list.length === 0 ? <p className="ys-muted">{t('sched.noEvents')}</p> : (
              <div className="ys-agenda">
                {list.map((s) => (
                  <button key={s.id} type="button" className="ys-agenda-item" data-selected={s.id === sel} style={{ ['--ev-edge' as string]: `var(--ys-ev${s.cat}-edge)` }} onClick={() => choose(s)}>
                    <span className="ys-agenda-bar" aria-hidden="true" />
                    <span className="ys-agenda-time ys-num">{time(s.start)}–{time(s.end)}</span>
                    <span style={{ flex: 1, minInlineSize: 0 }}><strong>{pick(s.titleEn, s.titleAr)}</strong><br /><span className="ys-muted">{roomName(s.room)}</span></span>
                    {flagged.has(s.id) ? <Badge tone="warn">{t('sched.overlap')}</Badge> : null}
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );

  const inspector = selected ? (
    <>
      <div><h3>{pick(selected.titleEn, selected.titleAr)}</h3><p className="ys-muted">{date(selected.date, 'long')}</p></div>
      {flagged.has(selected.id) ? <Badge tone="warn">{t('sched.overlap')}</Badge> : null}
      <dl className="ys-kv">
        <dt>{t('sched.start')}</dt><dd className="ys-num">{time(selected.start)}</dd>
        <dt>{t('sched.end')}</dt><dd className="ys-num">{time(selected.end)}</dd>
        <dt>{t('sched.room')}</dt><dd>{roomName(selected.room)}</dd>
      </dl>
      <div>
        <div className="ys-label" style={{ marginBlockEnd: 8 }}>{t('sched.trainees')} ({num(selected.people.length)})</div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {selected.people.map((id) => {
            const p = PEOPLE.find((x) => x.id === id);
            return p ? <li key={id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Avatar text={initials(name(p))} /><span>{name(p)}</span></li> : null;
          })}
        </ul>
      </div>
    </>
  ) : <EmptyInspector />;

  return (
    <Workspace flush inspector={inspector} inspectorTitle={t('inspector.title')} panelOpen={panel} setPanelOpen={setPanel}>
      <div className="ys-pane-bar">
        <IconButton icon="chevronStart" label={t('sched.prev')} onClick={() => setAnchor(addDays(anchor, -step))} />
        <Button onClick={() => setAnchor(DEMO_TODAY)}>{t('common.today')}</Button>
        <IconButton icon="chevronEnd" label={t('sched.next')} onClick={() => setAnchor(addDays(anchor, step))} />
        <strong style={{ marginInlineEnd: 'auto', marginInlineStart: 8 }} data-testid="range">{range}</strong>
        <Segmented<View> label="View" value={view} onChange={setView} options={[{ value: 'week', label: t('sched.week') }, { value: 'day', label: t('sched.day') }, { value: 'agenda', label: t('sched.agenda') }]} />
        <Button variant="primary" icon="plus" onClick={() => setDlg(true)}>{t('sched.new')}</Button>
        <InspectorToggle open={panel} setOpen={setPanel} />
      </div>
      {view === 'day' && layout === 'phone' ? (
        <div className="ys-daystrip" role="group" aria-label={t('sched.day')}>
          {stripDays.map((d) => (
            <button key={d} type="button" aria-pressed={d === anchor} onClick={() => setAnchor(d)}><span className="ys-cal-dow" style={{ color: 'inherit' }}>{date(d, 'weekday')}</span><strong className="ys-num">{date(d, 'day')}</strong></button>
          ))}
        </div>
      ) : null}
      {view === 'agenda' ? agenda : grid}
      {dlg ? <NewSession onClose={() => setDlg(false)} onSave={(f) => {
        const s: Omit<Session, 'id'> = { titleEn: f.title, titleAr: f.title, date: f.date, start: f.start, end: f.end, room: f.room, cat: 4, people: [] };
        addSession(s);
        setDlg(false);
        setAnchor(f.date);
        toast(t('sched.created'));
      }} /> : null}
    </Workspace>
  );
}

function NewSession({ onClose, onSave }: { onClose: () => void; onSave: (f: SessionForm) => void }) {
  const { t, pick } = useS7();
  const uid = useId();
  const [f, setF] = useState<SessionForm>({ title: '', date: DEMO_TODAY, start: '09:00', end: '10:00', room: ROOMS[0].id });
  const [err, setErr] = useState<SessionErrors>({});
  const set = (k: keyof SessionForm, v: string) => setF((x) => ({ ...x, [k]: v }));
  const submit = () => {
    const e = validateSessionForm(f);
    setErr(e);
    if (Object.keys(e).length === 0) onSave(f);
  };
  const id = (k: string) => `${uid}-${k}`;
  return (
    <Dialog title={t('sched.new')} onClose={onClose} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" onClick={submit}>{t('common.save')}</Button></>}>
      <Field id={id('title')} label={t('sched.titleField')} error={err.title ? t('common.required') : undefined}>
        <input id={id('title')} className="ys-input" value={f.title} aria-invalid={err.title ? true : undefined} aria-describedby={err.title ? `${id('title')}-err` : undefined} onChange={(e) => set('title', e.target.value)} />
      </Field>
      <Field id={id('date')} label={t('sched.date')} error={err.date ? t('sched.dateError') : undefined}>
        <input id={id('date')} type="date" className="ys-input" value={f.date} aria-invalid={err.date ? true : undefined} onChange={(e) => set('date', e.target.value)} />
      </Field>
      <div className="ys-form-row">
        <Field id={id('start')} label={t('sched.start')} error={err.start ? t('sched.timeError') : undefined}>
          <input id={id('start')} type="time" className="ys-input" value={f.start} aria-invalid={err.start ? true : undefined} onChange={(e) => set('start', e.target.value)} />
        </Field>
        <Field id={id('end')} label={t('sched.end')} error={err.end ? t('sched.timeError') : err.range ? t('sched.rangeError') : undefined}>
          <input id={id('end')} type="time" className="ys-input" value={f.end} aria-invalid={err.end || err.range ? true : undefined} onChange={(e) => set('end', e.target.value)} />
        </Field>
      </div>
      <Field id={id('room')} label={t('sched.room')} error={err.room ? t('common.required') : undefined}>
        <select id={id('room')} className="ys-select" value={f.room} onChange={(e) => set('room', e.target.value)}>
          {ROOMS.map((r) => <option key={r.id} value={r.id}>{pick(r.en, r.ar)}</option>)}
        </select>
      </Field>
    </Dialog>
  );
}
