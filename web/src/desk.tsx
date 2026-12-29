import { PhoneCall, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { adReasons } from '../../core/ads.ts';
import { batches, bestBatch, rupees } from '../../core/batches.ts';
import { byReason, income, lift, weekly } from '../../core/results.ts';
import { score } from '../../core/score.ts';
import { REASON_LABEL, type Message, type Reason, type Stage, type Student } from '../../core/types.ts';
import { callNote } from '../../core/write.ts';
import { call, go, useDesk } from './api.ts';
import { Bars, Checks, Heat, LANG, Link, Page, STAGE, StageTag, Weeks, num, pct, when } from './ui.tsx';

const active = (s: Student) => s.stage !== 'joined' && s.stage !== 'lost';
const top = (a: Student, b: Student) => Number(!!b.needsHuman) - Number(!!a.needsHuman) || score(b).total - score(a).total;
function DayButton() { const { act, busy } = useDesk(); return <button className="btn quiet" disabled={busy} onClick={() => act(() => call<{ replies: number; joins: number }>('/day', {}), (r) => `One made-up day passed: ${r.replies} replies, ${r.joins} joined.`)}>Play one day</button>; }

export function Overview() {
  const { data, act, busy } = useDesk(), l = lift(data.students), reasons = byReason(data.students).filter((r) => r.reason !== 'unsure');
  const people = data.students.filter((s) => s.needsHuman), drafts = data.messages.filter((m) => m.status === 'draft'), hot = data.students.filter((s) => active(s) && s.group === 'followed' && !s.optedOut).sort(top).slice(0, 6);
  const reached = (stages: Stage[]) => data.students.filter((s) => stages.includes(s.stage)).length, all = data.students.length, spoke = new Set(data.messages.filter((m) => m.from === 'student').map((m) => m.studentId)).size, talked = reached(['talking', 'joined']), joined = reached(['joined']);
  const steps: [string, number][] = [['Study free', all], ['Tell us something', spoke], ['Keep talking', talked], ['Join', joined]];
  const topReason = reasons[0];
  return <Page title="Overview" actions={<DayButton />}>
    <section className="hero">
      <div className="finding"><h2>{l.difference > 0 ? 'Following up brings more students in' : 'Following up is not helping yet'}</h2>
        <div className="versus"><div><strong>{pct(l.followed.rate)}</strong><span>joined after a follow-up</span><i style={{ width: pct(l.followed.rate / Math.max(l.followed.rate, l.control.rate, 0.01)) }} /></div><div className="alone"><strong>{pct(l.control.rate)}</strong><span>joined when left alone</span><i style={{ width: pct(l.control.rate / Math.max(l.followed.rate, l.control.rate, 0.01)) }} /></div></div>
        <p>In this made-up data, about {l.extraJoins} extra students in 8 weeks. <Link to="/results">See how this is measured</Link></p></div>
      <div className="today"><h2>Today</h2>
        {people.slice(0, 2).map((s) => <Link key={s.id} to={`/students/${s.id}`} className={`job ${s.needsHuman!.startsWith('Needs care') ? 'care' : ''}`}><b>{s.name}</b><span>{s.needsHuman}</span></Link>)}
        {drafts.length ? <Link to="/follow-ups" className="job"><b>{drafts.length} follow-ups</b><span>Read and approve them</span></Link> : <button className="job" disabled={busy} onClick={async () => { const r = await act(() => call<{ ready: number; blocked: number }>('/follow-ups', {}), (r) => `${r.ready} follow-ups written. ${r.blocked} held back by the rules.`); if (r) go('/follow-ups'); }}><b>Write today’s follow-ups</b><span>Nothing is sent until you approve it</span></button>}
        <Link to="/ads" className="job"><b>Ad studio</b><span>Most asked about: {REASON_LABEL[topReason.reason].toLowerCase()}</span></Link></div>
    </section>
    <section className="funnel" aria-label="From free study to joining">{steps.map(([name, n], i) => <div key={name}><strong>{num(n)}</strong><span>{name}</span><i style={{ height: `${Math.max(8, (n / all) * 100)}%` }} />{i > 0 && <em>{pct(n / steps[i - 1][1])} of the step before</em>}</div>)}</section>
    <div className="two">
      <section><h2>Why they have not joined</h2><p className="sub">What students said, in their own words. Pick a reason to see them.</p><Bars unit="students" rows={reasons.map((r) => ({ label: REASON_LABEL[r.reason], value: r.asked, tip: `${r.joined} of ${r.asked} joined anyway`, to: `/students?reason=${r.reason}` }))} /></section>
      <section><h2>Who to talk to first</h2><p className="sub">Ranked by what they did, not by guesswork.</p><ul className="people">{hot.map((s) => <li key={s.id}><Link to={`/students/${s.id}`}><span><b>{s.name}</b><small>{s.classLevel}, {s.exam}, {s.city}</small></span><small className="why">{REASON_LABEL[s.reason]}</small><Heat s={s} /></Link></li>)}</ul></section>
    </div>
    <section><h2>What happened</h2><ul className="log">{data.activity.slice(0, 7).map((e) => <li key={e.id}><time dateTime={e.at}>{when(e.at)}</time>{e.studentId ? <Link to={`/students/${e.studentId}`}>{e.text}</Link> : <span>{e.text}</span>}</li>)}</ul></section>
  </Page>;
}

export function Students() {
  const { data } = useDesk(), first = new URLSearchParams(location.search);
  const [q, setQ] = useState(''), [stage, setStage] = useState(''), [reason, setReason] = useState(first.get('reason') ?? ''), [more, setMore] = useState(40);
  const list = useMemo(() => data.students.filter((s) => (stage ? s.stage === stage : active(s)) && (!reason || s.reason === reason) && (!q || `${s.name} ${s.city} ${s.exam} ${s.classLevel}`.toLowerCase().includes(q.toLowerCase()))).sort(top), [data.students, q, stage, reason]);
  return <Page title="Students" note="Every score can be opened to see exactly where it came from.">
    <div className="filters"><label className="search"><Search size={18} aria-hidden="true" /><input id="q" type="search" placeholder="Name, city, exam" aria-label="Search students" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <select id="stage" aria-label="Stage" value={stage} onChange={(e) => setStage(e.target.value)}><option value="">Still deciding</option>{Object.entries(STAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select id="reason" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Any reason</option>{Object.entries(REASON_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><span aria-live="polite">{list.length} students</span></div>
    {list.length ? <div className="scroll"><table className="list"><thead><tr><th>Student</th><th>Why not yet</th><th>Free study</th><th>Stage</th><th>Priority</th></tr></thead><tbody>{list.slice(0, more).map((s) => <tr key={s.id} onClick={() => go(`/students/${s.id}`)}><td><Link to={`/students/${s.id}`}>{s.name}</Link><small>{s.classLevel}, {s.exam}, {s.city}</small></td><td>{REASON_LABEL[s.reason]}{s.evidence && <small>“{s.evidence}”</small>}</td><td>{s.signals.hours} h<small>{s.signals.tests} tests</small></td><td><StageTag stage={s.stage} />{s.needsHuman && <small className="alert">{s.needsHuman}</small>}</td><td><Heat s={s} /></td></tr>)}</tbody></table></div> : <p className="empty">Nobody matches. Clear a filter to see more students.</p>}
    {list.length > more && <button className="btn quiet" onClick={() => setMore(more + 60)}>Show more</button>}
  </Page>;
}

export function Bubble({ m, s }: { m: Message; s: Student }) {
  const who = m.from === 'student' ? s.name.split(' ')[0] : m.from === 'counsellor' ? 'Counsellor' : 'Dakhila';
  return <li className={`bubble ${m.from}`} lang={/[\u0900-\u097f]/.test(m.body) ? 'hi' : undefined}><small>{who}{m.to === 'parent' ? ' to parent' : ''}, {when(m.at)}{m.status === 'draft' ? ', waiting for approval' : m.status === 'blocked' ? ', held back' : m.status === 'skipped' ? ', skipped' : ''}</small><p>{m.body}</p>{m.status === 'blocked' && <Checks list={m.checks} onlyBad />}</li>;
}
export function StudentPage({ id }: { id: string }) {
  const { data, act, busy } = useDesk(), s = data.students.find((x) => x.id === id), [text, setText] = useState('');
  if (!s) return <Page title="Student not found"><p className="empty">This student is not in your copy of the demo. <Link to="/students">See all students</Link></p></Page>;
  const all = batches(), match = bestBatch(s, all), chosen = all.find((b) => b.id === s.batchId) ?? match.batch, sc = score(s), list = data.messages.filter((m) => m.studentId === id && m.status !== 'skipped');
  const send = async () => { if (await act(() => call(`/students/${id}/message`, { body: text }), 'Sent. In this demo no real message leaves the system.')) setText(''); };
  return <Page title={s.name} note={`${s.classLevel}, ${s.exam}, ${s.city}. Came from: ${s.source}. Writes in ${LANG[s.lang]}.`} actions={<label className="pick">Stage <select id="set-stage" value={s.stage} disabled={busy} onChange={(e) => act(() => call(`/students/${id}`, { stage: e.target.value }), 'Stage changed.')}>{Object.entries(STAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}>
    {s.needsHuman && <div className={`banner ${s.needsHuman.startsWith('Needs care') ? 'care' : ''}`}><PhoneCall size={22} aria-hidden="true" /><p><b>{s.needsHuman}</b> {s.needsHuman.startsWith('Needs care') ? 'Selling has stopped. A trained person should call now. Tele-MANAS: 14416.' : 'Read the call note, then call.'}</p><button className="btn" disabled={busy} onClick={() => act(() => call(`/students/${id}`, { handled: true }), 'Marked as handled.')}>Handled</button></div>}
    <div className="person"><section><h2>Conversation</h2>{list.length ? <ol className="talk">{list.map((m) => <Bubble key={m.id} m={m} s={s} />)}</ol> : <p className="empty">No messages yet. This student has only watched free classes.</p>}
      {s.optedOut ? <p className="empty">Asked us to stop. Messages are closed.</p> : <form className="compose" onSubmit={(e) => { e.preventDefault(); void send(); }}><label htmlFor="say">Write as the counsellor</label><textarea id="say" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="The same rules check what you write" /><button className="btn" disabled={busy || !text.trim()}>Send</button></form>}</section>
      <div className="side"><section className="note"><h2>Call note</h2><ul>{callNote(s, chosen).map((n) => <li key={n}>{n}</li>)}</ul></section>
        <section><h2>{s.stage === 'joined' ? 'Joined' : 'Best course'}: {chosen.name}</h2><p className="price">{rupees(chosen.price)}</p><ul className="ticks">{match.why.map((w) => <li key={w}>{w}</li>)}</ul></section>
        <section><h2>Priority <Heat s={s} /></h2><ul className="points">{sc.parts.map((p) => <li key={p.label}><span>{p.label}</span><b>{p.points > 0 ? '+' : ''}{p.points}</b></li>)}</ul></section>
        <section><h2>Permission</h2><p>{s.minor ? 'Treated as under 18, so first contact goes to a parent.' : '18 or older.'} {s.group === 'control' ? 'In the comparison group: we answer, but never message first.' : ''}</p>{s.minor && <label className="toggle"><input id="consent" type="checkbox" checked={s.parentConsent} disabled={busy} onChange={(e) => act(() => call(`/students/${id}`, { parentConsent: e.target.checked }), 'Saved.')} />A parent agreed to be contacted</label>}</section></div></div>
  </Page>;
}

function Draft({ m, s }: { m: Message; s: Student }) {
  const { act, busy } = useDesk(), [body, setBody] = useState(m.body), held = m.status === 'blocked';
  return <article className={`draft ${held ? 'held' : ''}`}><header><div><Link to={`/students/${s.id}`}>{s.name}</Link><small>To {m.to === 'parent' ? `parent${s.parent && s.parent !== 'जी' ? ` (${s.parent})` : ''}` : 'the student'}, in {LANG[s.lang]}. Reason: {REASON_LABEL[s.reason].toLowerCase()}</small></div><Heat s={s} /></header>
    <textarea aria-label={`Message for ${s.name}`} id={`m-${m.id}`} value={body} lang={s.lang === 'hi' ? 'hi' : undefined} rows={6} onChange={(e) => setBody(e.target.value)} />
    {held ? <Checks list={m.checks} onlyBad /> : <details><summary>{m.checks.length} checks passed</summary><Checks list={m.checks} /></details>}
    <div className="row"><button className="btn" disabled={busy || !body.trim()} onClick={() => act(() => call<{ sent: boolean }>(`/messages/${m.id}/approve`, { body }), (r) => (r.sent ? 'Approved and sent. In this demo no real message leaves the system.' : 'Still held back. See the red checks.'))}>{held ? 'Check again and send' : 'Approve and send'}</button><button className="btn quiet" disabled={busy} onClick={() => act(() => call(`/messages/${m.id}/skip`, {}), 'Skipped.')}>Skip</button></div></article>;
}
export function FollowUps() {
  const { data, act, busy } = useDesk(), by = new Map(data.students.map((s) => [s.id, s])), of = (st: string) => data.messages.filter((m) => m.status === st).map((m) => ({ m, s: by.get(m.studentId)! })).sort((a, b) => top(a.s, b.s)), drafts = of('draft'), held = of('blocked');
  const write = <button className={drafts.length ? 'btn quiet' : 'btn'} disabled={busy} onClick={() => act(() => call<{ ready: number; blocked: number }>('/follow-ups', {}), (r) => (r.ready + r.blocked ? `${r.ready} written for approval. ${r.blocked} held back by the rules.` : 'Everyone who can be contacted already has a message.'))}>Write the next follow-ups</button>;
  return <Page title="Follow-ups" note="Each message answers the student’s own reason. Nothing goes out until a person approves it." actions={<>{write}<DayButton /></>}>
    {drafts.length ? <div className="drafts">{drafts.map(({ m, s }) => <Draft key={m.id + m.status} m={m} s={s} />)}</div> : <div className="blank"><h2>Nothing is waiting</h2><p>Dakhila picks the students most worth a message today and writes one for each. Already approved some? Play one day to see who replies.</p></div>}
    {held.length > 0 && <section><h2>Held back by the rules</h2><p className="sub">Edit the text, or fix the reason on the student’s page, then try again.</p><div className="drafts">{held.map(({ m, s }) => <Draft key={m.id + m.status} m={m} s={s} />)}</div></section>}
  </Page>;
}

export function Results() {
  const { data } = useDesk(), l = lift(data.students), rows = byReason(data.students), weeks = weekly(data.students), money = income(data.students);
  const pp = (x: number) => `${Math.abs(x * 100).toFixed(0)}`;
  return <Page title="Results" note="These students are made up, so the numbers only show how the system would be judged." actions={<DayButton />}>
    <section className="proof"><div><h2>{l.clear ? 'In this example, follow-ups make a clear difference' : 'In this example, it is too early to be sure'}</h2><p>One student in four is never messaged first. Comparing the two groups shows what follow-ups add, because both groups had the same classes and the same season.</p></div>
      <dl><div><dt>Followed up</dt><dd>{pct(l.followed.rate, 1)}</dd><small>{l.followed.joined} of {l.followed.n} joined</small></div><div><dt>Left alone</dt><dd>{pct(l.control.rate, 1)}</dd><small>{l.control.joined} of {l.control.n} joined</small></div><div className="big"><dt>Difference</dt><dd>{l.difference >= 0 ? '+' : '−'}{pp(l.difference)} points</dd><small>95% range: {l.low < 0 ? '−' : ''}{pp(l.low)} to {pp(l.high)}</small></div><div><dt>Course fees from everyone who joined</dt><dd>{rupees(money)}</dd><small>{l.followed.joined + l.control.joined} students</small></div></dl></section>
    <div className="two"><section><h2>Students who joined, by week</h2><p className="sub">The left-alone group is a third of the size, so compare rates above, not column heights.</p><Weeks rows={weeks} /></section>
      <section><h2>By reason</h2><p className="sub">A low rate on a common reason is where the next ad or answer should go.</p><div className="scroll"><table><thead><tr><th>Reason</th><th>Students</th><th>Joined</th><th>Rate</th><th /></tr></thead><tbody>{rows.filter((r) => r.asked).map((r) => <tr key={r.reason}><td>{REASON_LABEL[r.reason]}</td><td>{r.asked}</td><td>{r.joined}</td><td>{pct(r.joined / r.asked)}</td><td>{adReasons.includes(r.reason as Reason) && <Link to={`/ads?reason=${r.reason}`}>Make an ad</Link>}</td></tr>)}</tbody></table></div></section></div>
  </Page>;
}
