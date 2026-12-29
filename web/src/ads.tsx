import { Download } from 'lucide-react';
import { useState } from 'react';
import { adReasons, langsFor } from '../../core/ads.ts';
import { rupees } from '../../core/batches.ts';
import { byReason } from '../../core/results.ts';
import { REASON_LABEL, type Ad, type Lang, type Reason } from '../../core/types.ts';
import { call, go, useDesk } from './api.ts';
import { downloadFilm, downloadPoster } from './poster.ts';
import { Checks, Film, LANG, Link, Page, Poster, num, pct } from './ui.tsx';

const STATUS: Record<Ad['status'], string> = { draft: 'Draft', testing: 'In test', winner: 'Winner', stopped: 'Stopped' };
export function Ads() {
  const { data, act, busy } = useDesk(), counts = byReason(data.students).filter((r) => adReasons.includes(r.reason)), asked = new URLSearchParams(location.search).get('reason') as Reason | null;
  const [reason, setReason] = useState<Reason>(asked && adReasons.includes(asked) ? asked : counts[0].reason), [lang, setLang] = useState<Lang>('hinglish'), langs = langsFor(reason), use = langs.includes(lang) ? lang : langs[0];
  const make = async () => { const r = await act(() => call<{ id: string }>('/ads', { reason, lang: use }), 'Ad written. Check it before it runs.'); if (r) go(`/ads/${r.id}`); };
  const list = [...data.ads].sort((a, b) => ['winner', 'testing', 'draft', 'stopped'].indexOf(a.status) - ['winner', 'testing', 'draft', 'stopped'].indexOf(b.status));
  return <Page title="Ad studio" note="The reasons students give become the ads. Each comes with a poster, a 15-second film and a caption.">
    <form className="maker" onSubmit={(e) => { e.preventDefault(); void make(); }}><label>Reason to answer<select id="ad-reason" value={reason} onChange={(e) => setReason(e.target.value as Reason)}>{counts.map((c) => <option key={c.reason} value={c.reason}>{REASON_LABEL[c.reason]} ({c.asked} students)</option>)}</select></label><label>Language<select id="ad-lang" value={use} onChange={(e) => setLang(e.target.value as Lang)}>{langs.map((l) => <option key={l} value={l}>{LANG[l]}</option>)}</select></label><button className="btn" disabled={busy}>Write an ad</button></form>
    <div className="wall">{list.map((a) => <Link key={a.id} to={`/ads/${a.id}`} className="ad"><Poster ad={a} /><div><b>{REASON_LABEL[a.reason]}</b><span className={`status ${a.status}`}>{STATUS[a.status]}</span></div><small>{a.reach ? `${num(a.enquiries)} enquiries, ${a.joins} joined, ${rupees(a.spend / Math.max(1, a.joins))} per join` : 'Not run yet'}</small></Link>)}</div>
    <p className="sub">Reach, enquiries and spend are made up. No ad is running anywhere.</p>
  </Page>;
}
export function AdPage({ id }: { id: string }) {
  const { data, act, busy } = useDesk(), a = data.ads.find((x) => x.id === id), [scene, setScene] = useState(0), [saving, setSaving] = useState<number | null>(null), [problem, setProblem] = useState('');
  const [edit, setEdit] = useState(() => (a ? { headline: a.headline, sub: a.sub, caption: a.caption, cta: a.cta } : null));
  if (!a || !edit) return <Page title="Ad not found"><p className="empty">This ad is not in your copy of the demo. <Link to="/ads">Back to the studio</Link></p></Page>;
  const draft = a.status === 'draft', dirty = (Object.keys(edit) as (keyof typeof edit)[]).some((k) => edit[k] !== a[k]), move = (status: string, done: string) => act(() => call(`/ads/${id}/status`, { status }), done);
  const field = (k: keyof typeof edit, label: string, rows = 1) => <label htmlFor={`f-${k}`}>{label}{rows > 1 ? <textarea id={`f-${k}`} rows={rows} value={edit[k]} disabled={!draft} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /> : <input id={`f-${k}`} value={edit[k]} disabled={!draft} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />}</label>;
  const film = async () => { setProblem(''); setSaving(0); try { await downloadFilm(a, setSaving); } catch (e) { setProblem((e as Error).message); } finally { setSaving(null); } };
  return <Page title={a.headline} note={`${a.angle}. Answers: ${REASON_LABEL[a.reason].toLowerCase()}. ${LANG[a.lang]}. ${STATUS[a.status]}.`} actions={<>{draft && <button className="btn" disabled={busy || dirty || a.checks.some((c) => !c.ok)} onClick={() => move('testing', 'Test started. Play one day to see made-up results.')}>Start test</button>}{a.status === 'testing' && <button className="btn" disabled={busy} onClick={() => move('winner', 'Marked as the winner.')}>Mark as winner</button>}{(a.status === 'testing' || a.status === 'winner') && <button className="btn quiet" disabled={busy} onClick={() => move('stopped', 'Stopped.')}>Stop</button>}</>}>
    <div className="studio"><figure><Film ad={a} onScene={setScene} /><button className="btn quiet" disabled={saving !== null} onClick={film}><Download size={18} aria-hidden="true" />{saving === null ? 'Save film' : `Recording ${pct(saving)}`}</button></figure>
      <figure><Poster ad={{ ...a, ...edit }} /><button className="btn quiet" onClick={() => downloadPoster(a).catch((e: Error) => setProblem(e.message))}><Download size={18} aria-hidden="true" />Save poster</button></figure>
      <div className="side">{problem && <p className="alert" role="alert">{problem}</p>}<section><h2>Scenes</h2><ol className="scenes">{a.scenes.map((s, i) => <li key={s.show} aria-current={i === scene ? 'step' : undefined}><b lang={a.lang === 'hi' ? 'hi' : undefined}>{s.say}</b><small>{s.show}, {s.seconds} s</small></li>)}</ol><p className="sub">The picture notes also work as prompts for an AI video tool, if you want a filmed version.</p></section>
        <form className="edit" onSubmit={(e) => { e.preventDefault(); void act(() => call(`/ads/${id}`, edit), 'Saved and checked again.'); }}><h2>Words</h2>{field('headline', 'Headline')}{field('sub', 'Second line')}{field('caption', 'Caption', 3)}{field('cta', 'Button')}{draft && <button className="btn" disabled={busy || !dirty}>Save and check</button>}</form>
        <section><h2>Checks</h2><Checks list={a.checks} /></section></div></div>
  </Page>;
}
