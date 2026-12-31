import { useMemo, useState } from 'react';
import type { PlannerData, PlannerFilters, SessionStatus, TrainingSession } from '../../contracts/s5-training-planner.contract';
import { SESSION_STATUSES } from '../../contracts/s5-training-planner.contract.ts';
import seed from '../../fixtures/s5.training-planner.synthetic.json';
import {
  addDays, emptyFilters, filterSessions, findConflicts, nextSessionId, remainingCapacity,
  sanitizeStoredSessions, sessionsWithoutTrainees, sortSessions, unscheduledRequests, validateSession, weekDays, weekStart,
} from './engine.ts';

const data = seed as PlannerData;
const STORAGE_KEY = 'yforms.s5.planner.v2';
const nameOf = <T extends { id: string; name: string }>(list: T[], id: string) => list.find(x => x.id === id)?.name ?? `Unknown (${id})`;
const pill = (s: string) => s === 'Confirmed' ? 'bg-emerald-50 text-emerald-700' : s === 'Completed' ? 'bg-slate-100 text-slate-600' : s === 'Cancelled' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-700';
const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500';

function loadSessions(): TrainingSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return data.sessions;
    const clean = sanitizeStoredSessions(JSON.parse(raw), data);
    return clean ?? data.sessions; // corrupt payload -> recover to demo data
  } catch { return data.sessions; }
}

export default function TrainingPlanner() {
  const [sessions, setSessions] = useState<TrainingSession[]>(loadSessions);
  const [view, setView] = useState<'week' | 'list'>('week');
  const [anchor, setAnchor] = useState(() => weekStart(sortSessions(data.sessions)[0]?.date ?? '2027-01-04'));
  const [filters, setFilters] = useState<PlannerFilters>(emptyFilters());
  const [selected, setSelected] = useState<string>(data.sessions[0]?.id ?? '');
  const [editing, setEditing] = useState<TrainingSession | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notice, setNotice] = useState('');

  const save = (next: TrainingSession[]) => {
    setSessions(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable: in-memory only */ }
  };
  const filtered = useMemo(() => sortSessions(filterSessions(sessions, filters)), [sessions, filters]);
  const conflictIds = useMemo(() => new Set(sessions.filter(s => findConflicts(s, sessions).length > 0).map(s => s.id)), [sessions]);
  const unscheduled = useMemo(() => unscheduledRequests(data, sessions), [sessions]);
  const noTrainees = useMemo(() => sessionsWithoutTrainees(sessions), [sessions]);
  const active = sessions.find(s => s.id === selected) ?? filtered[0];
  const validation = useMemo(() => editing ? validateSession(editing, data, sessions) : null, [editing, sessions]);
  const isExisting = !!editing && sessions.some(s => s.id === editing.id);

  const openNew = (prefill?: { courseId: string; traineeId: string }) => {
    setNotice(''); setConfirmCancel(false);
    setEditing({
      id: nextSessionId(sessions), courseId: prefill?.courseId ?? data.courses[0].id, className: '', date: addDays(anchor, 0),
      start: '09:00', end: '12:00', instructorId: data.instructors[0].id, traineeIds: prefill ? [prefill.traineeId] : [],
      resourceId: data.resources[0].id, capacity: 8, status: 'Planned',
    });
  };
  const submit = () => {
    if (!editing || !validation?.ok) return;
    save(isExisting ? sessions.map(s => s.id === editing.id ? editing : s) : [...sessions, editing]);
    setSelected(editing.id); setEditing(null); setNotice('Session saved.');
  };
  const cancelSession = (s: TrainingSession) => {
    save(sessions.map(x => x.id === s.id ? { ...x, status: 'Cancelled' as SessionStatus } : x));
    setConfirmCancel(false); setNotice('Session cancelled.');
  };
  const resetDemo = () => { try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ } setSessions(data.sessions); setNotice('Demo data restored.'); };
  const setF = (k: keyof PlannerFilters, v: string) => setFilters(f => ({ ...f, [k]: v }));
  const toggleTrainee = (id: string) => editing && setEditing({ ...editing, traineeIds: editing.traineeIds.includes(id) ? editing.traineeIds.filter(x => x !== id) : [...editing.traineeIds, id] });

  const card = (s: TrainingSession) => (
    <button key={s.id} onClick={() => { setSelected(s.id); setConfirmCancel(false); }} data-testid={`session-${s.id}`}
      className={'block w-full rounded-lg border p-3 text-left transition hover:bg-slate-50 ' + (active?.id === s.id ? 'border-blue-400 bg-blue-50/60' : 'border-slate-200 bg-white')}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="font-semibold">{nameOf(data.courses, s.courseId)}</span>
        <span className={'rounded-full px-2 py-0.5 text-xs font-semibold ' + pill(s.status)}>{s.status}</span>
      </div>
      <div className="mt-1 text-sm text-slate-600">{s.className} · {s.date} · {s.start}–{s.end}</div>
      <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
        <span>◷ {nameOf(data.instructors, s.instructorId)}</span><span>♧ {nameOf(data.resources, s.resourceId)}</span><span>♙ {s.traineeIds.length}/{s.capacity}</span>
      </div>
      {conflictIds.has(s.id) && <div className="mt-1 text-xs font-semibold text-amber-700">⚠ Overlaps another session</div>}
    </button>
  );

  const days = weekDays(anchor);
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#0A1E46] px-5 py-5 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[.22em] text-blue-200">Yemenia · Training Department</div>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Training Planner</h1>
            <p className="mt-1 text-sm text-blue-100">Courses · Classes · Sessions · Resources</p>
          </div>
          <button onClick={() => openNew()} className="rounded-lg bg-[#D71920] px-4 py-2.5 text-sm font-semibold shadow hover:bg-red-700">＋ New session</button>
        </div>
      </header>
      <section className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: 'Scheduled sessions', value: sessions.filter(s => s.status === 'Planned' || s.status === 'Confirmed').length },
            { label: 'Confirmed', value: sessions.filter(s => s.status === 'Confirmed').length },
            { label: 'Trainee places open', value: sessions.filter(s => s.status === 'Planned' || s.status === 'Confirmed').reduce((n, s) => n + remainingCapacity(s), 0) },
            { label: 'Unscheduled requests', value: unscheduled.length },
            { label: 'Sessions w/o trainees', value: noTrainees.length },
          ].map(x => <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={x.label}><div className="text-xs text-slate-500">{x.label}</div><div className="mt-1 text-2xl font-bold tabular-nums">{x.value}</div></div>)}
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="min-w-[130px] flex-1 text-xs font-medium text-slate-500">From<input type="date" aria-label="Filter from date" className={field + ' mt-1'} value={filters.dateFrom} onChange={e => setF('dateFrom', e.target.value)} /></label>
          <label className="min-w-[130px] flex-1 text-xs font-medium text-slate-500">To<input type="date" aria-label="Filter to date" className={field + ' mt-1'} value={filters.dateTo} onChange={e => setF('dateTo', e.target.value)} /></label>
          <label className="min-w-[150px] flex-1 text-xs font-medium text-slate-500">Course<select aria-label="Filter course" className={field + ' mt-1'} value={filters.courseId} onChange={e => setF('courseId', e.target.value)}><option value="">All courses</option>{data.courses.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="min-w-[150px] flex-1 text-xs font-medium text-slate-500">Instructor<select aria-label="Filter instructor" className={field + ' mt-1'} value={filters.instructorId} onChange={e => setF('instructorId', e.target.value)}><option value="">All instructors</option>{data.instructors.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="min-w-[120px] flex-1 text-xs font-medium text-slate-500">Status<select aria-label="Filter status" className={field + ' mt-1'} value={filters.status} onChange={e => setF('status', e.target.value)}><option value="">All statuses</option>{SESSION_STATUSES.map(x => <option key={x}>{x}</option>)}</select></label>
          <button onClick={() => setFilters(emptyFilters())} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">Clear filters</button>
        </div>

        {notice && <div role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

        <div className="grid gap-5 lg:grid-cols-[1.4fr_.8fr]">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1" role="tablist">
                {(['week', 'list'] as const).map(v => <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={'rounded-lg px-3 py-1.5 text-sm font-semibold ' + (view === v ? 'bg-[#0A1E46] text-white' : 'border border-slate-200')}>{v === 'week' ? 'Week' : 'List'}</button>)}
              </div>
              {view === 'week' && <div className="flex items-center gap-2 text-sm">
                <button aria-label="Previous week" onClick={() => setAnchor(addDays(anchor, -7))} className="rounded-lg border border-slate-200 px-3 py-1.5">‹</button>
                <span className="font-medium tabular-nums">{days[0]} → {days[6]}</span>
                <button aria-label="Next week" onClick={() => setAnchor(addDays(anchor, 7))} className="rounded-lg border border-slate-200 px-3 py-1.5">›</button>
              </div>}
              <span className="text-xs text-slate-400">{filtered.length} of {sessions.length} sessions · demo data</span>
            </div>
            {sessions.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">No sessions planned yet. Use “New session” to create the first one.</div>
              : view === 'list'
                ? (filtered.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">No sessions match these filters.</div> : <div className="space-y-2">{filtered.map(card)}</div>)
                : <div className="grid gap-2 md:grid-cols-7">{days.map(d => {
                  const todays = filtered.filter(s => s.date === d);
                  return <div key={d} className="min-h-[60px] rounded-lg bg-slate-50 p-2"><div className="mb-1 text-xs font-semibold text-slate-500">{d}</div>{todays.length === 0 ? <div className="text-xs text-slate-400">No sessions</div> : <div className="space-y-2">{todays.map(card)}</div>}</div>;
                })}</div>}
          </section>

          <div className="space-y-5">
            <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Session details">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Session details</div>
              {active ? <>
                <div className="mt-1 flex items-start justify-between gap-3"><h2 className="text-lg font-bold">{nameOf(data.courses, active.courseId)}</h2><span className={'rounded-full px-2.5 py-1 text-xs font-semibold ' + pill(active.status)}>{active.status}</span></div>
                <p className="mt-1 text-sm text-slate-500">{active.className}</p>
                <dl className="mt-4 space-y-2 text-sm">
                  {([
                    ['Date', active.date], ['Time', `${active.start} – ${active.end}`],
                    ['Instructor', `${nameOf(data.instructors, active.instructorId)} (${active.instructorId})`],
                    ['Resource', `${nameOf(data.resources, active.resourceId)} (${active.resourceId})`],
                    ['Capacity', `${active.traineeIds.length} assigned · ${remainingCapacity(active)} places available`],
                    ['Trainees', active.traineeIds.map(id => `${nameOf(data.trainees, id)} (${id})`).join(', ') || 'None assigned'],
                  ] as const).map(([k, v]) => <div className="border-b border-slate-100 pb-2" key={k}><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>)}
                </dl>
                {conflictIds.has(active.id) && <div className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{findConflicts(active, sessions).map(c => c.message).join(' ')}</div>}
                <div className="mt-4 flex gap-2">
                  <button onClick={() => { setNotice(''); setEditing({ ...active, traineeIds: [...active.traineeIds] }); }} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold">Edit session</button>
                  {active.status !== 'Cancelled' && !confirmCancel && <button onClick={() => setConfirmCancel(true)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600">Cancel session</button>}
                </div>
                {confirmCancel && <div className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">Cancel this session? Trainees are released.<div className="mt-2 flex gap-2"><button onClick={() => cancelSession(active)} className="rounded bg-red-600 px-3 py-1 text-white">Yes, cancel</button><button onClick={() => setConfirmCancel(false)} className="rounded border border-red-200 px-3 py-1">Keep</button></div></div>}
              </> : <p className="mt-3 text-sm text-slate-500">Choose a session to inspect its details.</p>}
            </aside>

            <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Unscheduled requests">
              <h2 className="font-semibold">Unscheduled requests ({unscheduled.length})</h2>
              <p className="mt-1 text-xs text-slate-500">Synthetic planning requests. Not derived from any Yemenia requirement or validity rule.</p>
              {unscheduled.length === 0 ? <p className="mt-3 text-sm text-slate-500">Every request has an active session.</p>
                : <ul className="mt-3 space-y-2">{unscheduled.map(r => <li key={r.id} className="flex items-center justify-between gap-2 text-sm"><span>{nameOf(data.trainees, r.traineeId)} <span className="text-slate-400">({r.traineeId})</span> · {nameOf(data.courses, r.courseId)}</span><button onClick={() => openNew({ courseId: r.courseId, traineeId: r.traineeId })} className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold">Plan</button></li>)}</ul>}
              {noTrainees.length > 0 && <p className="mt-3 text-xs text-amber-700">Sessions with no trainee assigned: {noTrainees.map(s => s.className).join(', ')}</p>}
            </aside>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>Synthetic demonstration records only. Overlap checks detect scheduling collisions; they do not determine legal eligibility, duty/rest compliance, or qualification. Data is stored in this browser only.</p>
          <button onClick={resetDemo} className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-500">Reset demo data</button>
        </div>
      </section>

      {editing && validation && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-5">
          <form onSubmit={e => { e.preventDefault(); submit(); }} aria-label="Session form" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{isExisting ? 'Edit session' : 'Create session'}</h2><button type="button" aria-label="Close form" onClick={() => setEditing(null)} className="rounded-lg px-3 py-1 text-slate-500">✕</button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-500 sm:col-span-2">Course<select className={field + ' mt-1'} value={editing.courseId} onChange={e => setEditing({ ...editing, courseId: e.target.value })}>{data.courses.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <label className="text-xs font-medium text-slate-500 sm:col-span-2">Class / session name<input className={field + ' mt-1'} value={editing.className} onChange={e => setEditing({ ...editing, className: e.target.value })} /></label>
              <label className="text-xs font-medium text-slate-500">Date<input type="date" className={field + ' mt-1'} value={editing.date} onChange={e => setEditing({ ...editing, date: e.target.value })} /></label>
              <label className="text-xs font-medium text-slate-500">Status<select className={field + ' mt-1'} value={editing.status} onChange={e => setEditing({ ...editing, status: e.target.value as SessionStatus })}>{SESSION_STATUSES.map(x => <option key={x}>{x}</option>)}</select></label>
              <label className="text-xs font-medium text-slate-500">Start<input type="time" className={field + ' mt-1'} value={editing.start} onChange={e => setEditing({ ...editing, start: e.target.value })} /></label>
              <label className="text-xs font-medium text-slate-500">End<input type="time" className={field + ' mt-1'} value={editing.end} onChange={e => setEditing({ ...editing, end: e.target.value })} /></label>
              <label className="text-xs font-medium text-slate-500">Instructor<select className={field + ' mt-1'} value={editing.instructorId} onChange={e => setEditing({ ...editing, instructorId: e.target.value })}>{data.instructors.map(x => <option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
              <label className="text-xs font-medium text-slate-500">Room / device<select className={field + ' mt-1'} value={editing.resourceId} onChange={e => setEditing({ ...editing, resourceId: e.target.value })}>{data.resources.map(x => <option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
              <label className="text-xs font-medium text-slate-500">Capacity<input type="number" min={1} step={1} className={field + ' mt-1'} value={Number.isFinite(editing.capacity) ? editing.capacity : ''} onChange={e => setEditing({ ...editing, capacity: e.target.value === '' ? NaN : Number(e.target.value) })} /></label>
              <fieldset className="sm:col-span-2"><legend className="text-xs font-medium text-slate-500">Trainees ({editing.traineeIds.length}/{Number.isFinite(editing.capacity) ? editing.capacity : '–'})</legend>
                <div className="mt-1 grid gap-1 sm:grid-cols-2">{data.trainees.map(t => <label key={t.id} className="flex items-center gap-2 rounded-lg border border-slate-100 px-2 py-1.5 text-sm"><input type="checkbox" checked={editing.traineeIds.includes(t.id)} onChange={() => toggleTrainee(t.id)} />{t.name} <span className="text-xs text-slate-400">{t.id}</span></label>)}</div>
              </fieldset>
            </div>
            <div role="alert" aria-live="polite" data-testid="validation" className="mt-4 space-y-1">
              {validation.errors.map(m => <div key={m} className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{m}</div>)}
              {validation.conflicts.map((c, i) => <div key={i} className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">⚠ {c.message}</div>)}
              {validation.ok && <div className="rounded-lg bg-emerald-50 p-2 text-sm text-emerald-700">No overlaps or data errors detected. (Not an eligibility or compliance check.)</div>}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Close</button>
              <button type="submit" disabled={!validation.ok} className="rounded-lg bg-[#0A1E46] px-5 py-2 text-sm font-semibold text-white disabled:opacity-40">Save session</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
