import { SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { REASON_LABEL, type Student } from '../../core/types.ts';
import type { Understood } from '../../core/understand.ts';
import { call, useDesk } from './api.ts';
import { Bubble } from './desk.tsx';
import { LANG, Link, Page } from './ui.tsx';

interface Turn { student: Student; understood: Understood; batch: { name: string; price: number }; writer: string }
const TRY = ['Bhai fees kitni hai? 12th me hu, JEE', 'Papa nahi maan rahe', 'मेरा आधा सिलेबस छूट गया है', 'Is selection guaranteed?', 'Mujhe call karo'];
const KEY = 'dakhila-chat';
/** Plays the student. The right side shows what the system understood from the last message. */
export function Chat() {
  const { data, act, busy } = useDesk(), [id, setId] = useState(() => sessionStorage.getItem(KEY)), [text, setText] = useState(''), [turn, setTurn] = useState<Turn | null>(null), end = useRef<HTMLLIElement>(null);
  const s = data.students.find((x) => x.id === id), list = s ? data.messages.filter((m) => m.studentId === s.id && m.status !== 'draft' && m.status !== 'blocked' && m.status !== 'skipped' && m.to !== 'parent') : [];
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [list.length]);
  const send = async (t: string) => { if (!t.trim() || busy) return; const r = await act(() => call<Turn>('/chat', { studentId: s?.id, name: 'You (student)', text: t })); if (r) { setTurn(r); setId(r.student.id); sessionStorage.setItem(KEY, r.student.id); setText(''); } };
  const u = turn && s && turn.student.id === s.id ? turn.understood : null;
  return <Page title="Student chat" note="Play the student. Ask in Hinglish, Hindi or English, then see what the counsellor gets.">
    <div className="chat"><section className="phone" aria-label="Chat"><header><img src="/icon.svg" alt="" width="34" height="34" /><div><b>Course help</b><small>Automatic assistant. A person can step in.</small></div>{s && <button onClick={() => { sessionStorage.removeItem(KEY); setId(null); setTurn(null); }}>New chat</button>}</header>
      <ol className="talk" aria-live="polite"><li className="bubble dakhila"><p>Namaste! Course, fees ya padhai ke baare mein kuch bhi poocho. Hindi, English, dono chalega.</p></li>{s && list.map((m) => <Bubble key={m.id} m={m} s={s} />)}<li ref={end} aria-hidden="true" /></ol>
      <div className="try">{TRY.map((t) => <button key={t} disabled={busy} onClick={() => send(t)}>{t}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }}><input id="chat-text" aria-label="Your message" value={text} maxLength={600} autoComplete="off" onChange={(e) => setText(e.target.value)} placeholder="Type a message" /><button aria-label="Send" disabled={busy || !text.trim()}><SendHorizontal size={20} /></button></form></section>
      <section className="read"><h2>What the system understood</h2>{s && u ? <><dl><div><dt>Main worry</dt><dd>{REASON_LABEL[s.reason]}{s.evidence && <small>from “{s.evidence}”</small>}</dd></div><div><dt>Exam and class</dt><dd>{u.exam || s.classLevel !== 'Not told yet' ? `${s.exam}, ${s.classLevel.toLowerCase()}` : 'Not told yet'}</dd></div><div><dt>Language</dt><dd>{LANG[s.lang]}</dd></div><div><dt>Suggested course</dt><dd>{turn!.batch.name}</dd></div><div><dt>Needs a person</dt><dd>{s.needsHuman ?? 'No'}</dd></div><div><dt>Reply written by</dt><dd>{turn!.writer === 'claude' ? 'Claude, then checked by the rules' : 'Built-in rules, no AI model'}</dd></div></dl><Link to={`/students/${s.id}`} className="btn">See the counsellor’s view</Link></> : <p>Send a message and this fills in: the worry behind it, the words that gave it away, and who should answer.</p>}</section></div>
  </Page>;
}
