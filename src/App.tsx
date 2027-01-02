import { useState } from 'react';
import { S8ReportingWorkspace } from './modules/s8-reporting/index.ts';
import { TrainingPlanner } from './modules/crew-planning/index.ts';

type Tab = 'planner' | 's8';

export default function App() {
  const [tab, setTab] = useState<Tab>('planner');
  const btn = (t: Tab) => 'rounded-lg px-3 py-1.5 text-sm font-semibold ' + (tab === t ? 'bg-[#0A1E46] text-white' : 'border border-slate-200 bg-white text-slate-700');
  return (
    <>
      <nav aria-label="Modules" className="flex gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
        <button className={btn('planner')} aria-pressed={tab === 'planner'} onClick={() => setTab('planner')}>Training Planner</button>
        <button className={btn('s8')} aria-pressed={tab === 's8'} onClick={() => setTab('s8')}>S8 Reporting</button>
      </nav>
      {tab === 'planner' ? <TrainingPlanner /> : <S8ReportingWorkspace />}
    </>
  );
}
