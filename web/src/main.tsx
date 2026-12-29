import '@fontsource/baloo-2/latin-600.css'; import '@fontsource/baloo-2/latin-700.css'; import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/baloo-2/latin-ext-600.css'; import '@fontsource/baloo-2/latin-ext-700.css'; import '@fontsource/baloo-2/latin-ext-800.css';
import '@fontsource/baloo-2/devanagari-600.css'; import '@fontsource/baloo-2/devanagari-700.css'; import '@fontsource/baloo-2/devanagari-800.css';
import '@fontsource/hind/latin-400.css'; import '@fontsource/hind/latin-500.css'; import '@fontsource/hind/latin-600.css'; import '@fontsource/hind/latin-ext-400.css'; import '@fontsource/hind/latin-ext-500.css'; import '@fontsource/hind/latin-ext-600.css';
import '@fontsource/hind/devanagari-400.css'; import '@fontsource/hind/devanagari-500.css'; import '@fontsource/hind/devanagari-600.css';
import './style.css';
import { BarChart3, BookOpen, Home, Megaphone, MessageCircle, Send, Users } from 'lucide-react';
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ApiError, DeskContext, call, go, usePath, type Data, type Desk } from './api.ts';
import { AdPage, Ads } from './ads.tsx';
import { Chat } from './chat.tsx';
import { FollowUps, Overview, Results, StudentPage, Students } from './desk.tsx';
import { How, Welcome } from './story.tsx';
import { Link } from './ui.tsx';

const NAV = [['/overview', 'Overview', Home], ['/students', 'Students', Users], ['/follow-ups', 'Follow-ups', Send], ['/ads', 'Ad studio', Megaphone], ['/results', 'Results', BarChart3], ['/chat', 'Student chat', MessageCircle], ['/how', 'How it works', BookOpen]] as const;
function App() {
  const path = usePath(), [data, setData] = useState<Data | null>(null), [error, setError] = useState(''), [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null), [busy, setBusy] = useState(false), [opening, setOpening] = useState(false);
  const working = useRef(false);
  const reload = useCallback(async () => { setData(await call<Data>('/state')); }, []);
  const enter = useCallback(async (fresh = false) => { setOpening(true); setError(''); try { await call('/enter', { fresh }); await reload(); return true; } catch (e) { setError((e as Error).message); return false; } finally { setOpening(false); } }, [reload]);
  const act: Desk['act'] = useCallback(async (work, done) => {
    if (working.current) return; working.current = true; setBusy(true);
    try { const r = await work(); await reload(); if (done) setToast({ text: typeof done === 'function' ? done(r) : done }); return r; }
    catch (e) { if (e instanceof ApiError && e.status === 401) { await enter(); setToast({ text: 'The demo was reset, so this is a fresh copy.' }); } else { setToast({ text: (e as Error).message, bad: true }); if (e instanceof ApiError && e.status === 409) await reload().catch(() => {}); } }
    finally { working.current = false; setBusy(false); }
  }, [reload, enter]);
  const inside = NAV.some(([p]) => path === p || path.startsWith(p + '/'));
  useEffect(() => { if (inside && path !== '/how' && !data && !opening && !error) void enter(); }, [inside, path, data, opening, error, enter]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast]);
  const desk = useMemo(() => data && { data, reload, act, busy }, [data, reload, act, busy]);
  const waiting = data?.messages.filter((m) => m.status === 'draft').length ?? 0, people = data?.students.filter((s) => s.needsHuman).length ?? 0;
  if (!inside) return <Welcome open={async (to) => { if (await enter()) go(to); }} opening={opening} error={error} />;
  const [, section, id] = path.split('/');
  const page = path === '/how' ? <How /> : !desk ? <div className="wait" role="status">{error ? <><p>{error}</p><button className="btn" onClick={() => enter()}>Try again</button></> : <p>Setting up 240 made-up students for you…</p>}</div>
    : <DeskContext value={desk}>{section === 'overview' ? <Overview /> : section === 'students' ? id ? <StudentPage key={id} id={id} /> : <Students /> : section === 'follow-ups' ? <FollowUps /> : section === 'ads' ? id ? <AdPage key={id} id={id} /> : <Ads /> : section === 'results' ? <Results /> : <Chat />}</DeskContext>;
  return <div className="app"><aside><Link to="/" className="brand"><img src="/icon.svg" alt="" width="36" height="36" />Dakhila</Link>
    <nav aria-label="Main">{NAV.map(([to, label, Icon]) => { const n = to === '/follow-ups' ? waiting : to === '/students' ? people : 0; return <Link key={to} to={to} current={path === to || path.startsWith(to + '/')}><Icon size={20} aria-hidden="true" /><span>{label}</span>{n > 0 && <b aria-label={to === '/students' ? `${n} need a person` : `${n} waiting`}>{n}</b>}</Link>; })}</nav>
    <div className="foot"><p>Unofficial concept. All students, courses and results are made up.</p><button onClick={async () => { if (await enter(true)) { setToast({ text: 'Fresh copy ready.' }); go('/overview'); } }} disabled={opening}>Start over</button></div></aside>
    <main>{page}</main>{toast && <div className={`toast ${toast.bad ? 'bad' : ''}`} role="status">{toast.text}</div>}</div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
