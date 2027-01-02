import { useCallback, useEffect, useState } from 'react';
import { S7Provider } from './context.tsx';
import { NAV, Shell } from './components/Shell.tsx';
import type { ScreenId } from './components/Shell.tsx';
import { Overview } from './screens/Overview.tsx';
import { Schedule } from './screens/Schedule.tsx';
import { Directory } from './screens/Directory.tsx';
import { Notices } from './screens/Notices.tsx';
import { Tasks } from './screens/Tasks.tsx';
import { Settings } from './screens/Settings.tsx';
import { Gallery } from './screens/Gallery.tsx';

function fromHash(): ScreenId {
  const h = window.location.hash.replace(/^#\/?/, '');
  return (NAV.find((n) => n.id === h)?.id ?? 'overview') as ScreenId;
}

function Screen({ id }: { id: ScreenId }) {
  switch (id) {
    case 'schedule': return <Schedule />;
    case 'directory': return <Directory />;
    case 'notices': return <Notices />;
    case 'tasks': return <Tasks />;
    case 'settings': return <Settings />;
    case 'components': return <Gallery />;
    default: return <Overview />;
  }
}

export default function S7App() {
  const [screen, setScreen] = useState<ScreenId>(fromHash);
  const go = useCallback((s: ScreenId) => { setScreen(s); window.location.hash = `/${s}`; }, []);
  useEffect(() => {
    const on = () => setScreen(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return (
    <S7Provider>
      <Shell screen={screen} go={go}><Screen key={screen} id={screen} /></Shell>
    </S7Provider>
  );
}
