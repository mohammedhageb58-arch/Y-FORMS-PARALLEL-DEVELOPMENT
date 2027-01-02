import { useState } from 'react';
import { Badge, Button, Card } from '../components/primitives.tsx';
import { Workspace, useNav } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import { DEMO_TODAY, PEOPLE, ROOMS } from '../fixtures.ts';
import { weekDays } from '../calendar.ts';

export function Overview() {
  const { t, num, sessions, notices, tasks, pick, date, time, prefs } = useS7();
  const { go } = useNav();
  const [panel, setPanel] = useState(false);
  const week = weekDays(DEMO_TODAY, prefs.firstDow);
  const inWeek = sessions.filter((s) => week.includes(s.date)).length;
  const today = sessions.filter((s) => s.date === DEMO_TODAY).sort((a, b) => a.start.localeCompare(b.start));
  const stats: { label: string; value: number; to: 'schedule' | 'notices' | 'tasks' | 'directory' }[] = [
    { label: t('overview.sessions'), value: inWeek, to: 'schedule' },
    { label: t('overview.unread'), value: notices.filter((n) => n.unread && !n.archived).length, to: 'notices' },
    { label: t('overview.tasks'), value: tasks.filter((x) => !x.done).length, to: 'tasks' },
    { label: t('overview.crew'), value: PEOPLE.length, to: 'directory' },
  ];
  return (
    <Workspace panelOpen={panel} setPanelOpen={setPanel}>
      <div className="ys-screen">
        <h2 className="ys-h1">{t('overview.title')}</h2>
        <p className="ys-muted">{t('synthetic')}</p>
        <div className="ys-card-grid">
          {stats.map((s) => (
            <Card key={s.to} title={s.label}>
              <div className="ys-stat ys-num">{num(s.value)}</div>
              <div style={{ marginBlockStart: 12 }}><Button variant="plain" onClick={() => go(s.to)}>{t('overview.open')}</Button></div>
            </Card>
          ))}
        </div>
        <Card title={`${t('overview.next')} · ${date(DEMO_TODAY, 'long')}`}>
          <div className="ys-agenda">
            {today.map((s) => (
              <button key={s.id} type="button" className="ys-agenda-item" style={{ ['--ev-edge' as string]: `var(--ys-ev${s.cat}-edge)` }} onClick={() => go('schedule')}>
                <span className="ys-agenda-bar" aria-hidden="true" />
                <span className="ys-agenda-time ys-num">{time(s.start)}–{time(s.end)}</span>
                <span style={{ flex: 1, minInlineSize: 0 }}><strong>{pick(s.titleEn, s.titleAr)}</strong></span>
                <Badge tone="info">{(() => { const r = ROOMS.find((x) => x.id === s.room); return r ? pick(r.en, r.ar) : s.room; })()}</Badge>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </Workspace>
  );
}
