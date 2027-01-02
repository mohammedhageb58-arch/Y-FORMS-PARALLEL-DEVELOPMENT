import { useId, useState } from 'react';
import { Badge, Button, Segmented, SideItem } from '../components/primitives.tsx';
import { Workspace } from '../components/Shell.tsx';
import { useS7 } from '../context.tsx';
import { DEMO_TODAY } from '../fixtures.ts';
import type { TaskItem } from '../fixtures.ts';

type ListId = 'today' | 'scheduled' | 'all' | 'done';

export function Tasks() {
  const { t, pick, date, num, layout, tasks, toggleTask, addTask, toast } = useS7();
  const [list, setList] = useState<ListId>('today');
  const [text, setText] = useState('');
  const uid = useId();
  const match = (x: TaskItem, l: ListId) => (l === 'done' ? x.done : l === 'all' ? !x.done : l === 'today' ? !x.done && x.due === DEMO_TODAY : !x.done && x.due !== null);
  const shown = tasks.filter((x) => match(x, list));
  const count = (l: ListId) => tasks.filter((x) => match(x, l)).length;
  const labels: Record<ListId, string> = { today: t('task.today'), scheduled: t('task.scheduled'), all: t('task.all'), done: t('task.done') };
  const ids: ListId[] = ['today', 'scheduled', 'all', 'done'];
  const submit = () => { const v = text.trim(); if (!v) return; addTask(v); setText(''); toast(t('task.added')); };

  return (
    <Workspace flush panelOpen={false} setPanelOpen={() => undefined}>
      <div className="ys-split">
        {layout === 'desktop' ? (
          <nav className="ys-pane-list" aria-label={t('task.title')}>
            <div className="ys-pane-title">{t('task.title')}</div>
            {ids.map((id) => <SideItem key={id} icon={id === 'done' ? 'check' : id === 'today' ? 'overview' : id === 'scheduled' ? 'schedule' : 'list'} label={labels[id]} current={list === id} count={num(count(id))} onClick={() => setList(id)} />)}
          </nav>
        ) : null}
        <div className="ys-pane-main">
          {layout !== 'desktop' ? (
            <div className="ys-pane-bar"><Segmented<ListId> label={t('task.title')} value={list} onChange={setList} options={ids.map((id) => ({ value: id, label: `${labels[id]} ${num(count(id))}` }))} /></div>
          ) : null}
          <div className="ys-addrow">
            <label className="ys-sr" htmlFor={`${uid}-new`}>{t('task.add')}</label>
            <input id={`${uid}-new`} className="ys-input" placeholder={t('task.placeholder')} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
            <Button variant="primary" icon="plus" onClick={submit}>{t('common.add')}</Button>
          </div>
          <div className="ys-pane-scroll" style={{ paddingBlockStart: 0 }}>
            <p className="ys-muted" aria-live="polite" style={{ marginBlockEnd: 8 }}>{t('task.remaining', { n: num(tasks.filter((x) => !x.done).length) })}</p>
            {shown.length === 0 ? <div className="ys-empty">{t('common.empty')}</div> : (
              <div className="ys-group">
                {shown.map((x) => (
                  <div key={x.id} className="ys-task" data-done={x.done}>
                    <label>
                      <input type="checkbox" checked={x.done} onChange={() => toggleTask(x.id)} />
                      <span className="ys-task-text">{pick(x.en, x.ar)}</span>
                    </label>
                    {x.due ? <Badge tone={x.due === DEMO_TODAY ? 'warn' : 'neutral'}>{t('task.due', { d: date(x.due) })}</Badge> : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Workspace>
  );
}
