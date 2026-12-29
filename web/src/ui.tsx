import { Check as Tick, X } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { Ad, Check, Lang, Stage, Student } from '../../core/types.ts';
import { heat, score } from '../../core/score.ts';
import { go, useWidth } from './api.ts';
import { drawFilm, drawPoster, fonts, length } from './poster.ts';

export const LANG: Record<Lang, string> = { hinglish: 'Hinglish', hi: 'Hindi', en: 'English' };
export const STAGE: Record<Stage, string> = { free: 'Studying free', enquired: 'Enquired', talking: 'Talking', joined: 'Joined', lost: 'Not joining' };
export const pct = (x: number, d = 0) => (x * 100).toFixed(d) + '%';
export const num = (n: number) => n.toLocaleString('en-IN');
export function when(iso: string) { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 2880 ? 'yesterday' : m < 14 * 1440 ? `${Math.round(m / 1440)} days ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }

export function Link({ to, children, className, current }: { to: string; children: ReactNode; className?: string; current?: boolean }) {
  return <a href={to} className={className} aria-current={current ? 'page' : undefined} onClick={(e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>;
}
export function Page({ title, note, actions, children }: { title: string; note?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  useEffect(() => { document.title = `${title} · Dakhila`; }, [title]);
  return <div className="page"><header className="head"><div><h1>{title}</h1>{note && <p>{note}</p>}</div>{actions && <div className="row">{actions}</div>}</header>{children}</div>;
}
export const Heat = ({ s }: { s: Student }) => { const n = score(s).total, h = heat(n); return <span className={`heat ${h.toLowerCase()}`}><b>{n}</b> {h}</span>; };
export const StageTag = ({ stage }: { stage: Stage }) => <span className={`stage ${stage}`}>{STAGE[stage]}</span>;
export function Checks({ list, onlyBad }: { list: Check[]; onlyBad?: boolean }) {
  const show = onlyBad ? list.filter((c) => !c.ok) : [...list].sort((a, b) => Number(a.ok) - Number(b.ok));
  return <ul className="checks">{show.map((c) => <li key={c.rule} className={c.ok ? 'ok' : 'bad'}>{c.ok ? <Tick size={16} aria-label="Passed" /> : <X size={16} aria-label="Failed" />}<span><b>{c.rule}</b> {c.note}</span></li>)}</ul>;
}
/** Horizontal bars. Rows can be links. */
export function Bars({ rows, unit }: { rows: { label: string; value: number; tip: string; to?: string; dim?: boolean }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <div className="bars" role="list">{rows.map((r) => { const inner = <><span className="lab">{r.label}</span><span className="track"><i className={r.dim ? 'dim' : ''} style={{ width: `${(r.value / max) * 100}%` }} /><b>{num(r.value)}</b></span><span className="tip">{r.tip}</span></>; return <div role="listitem" key={r.label} aria-label={`${r.label}: ${r.value} ${unit}. ${r.tip}`}>{r.to ? <Link to={r.to} className="bar">{inner}</Link> : <div className="bar" tabIndex={0}>{inner}</div>}</div>; })}</div>;
}
/** Columns for two groups, week by week. */
export function Weeks({ rows }: { rows: { start: string; followed: number; control: number }[] }) {
  const [ref, w] = useWidth(), [on, setOn] = useState<number | null>(null);
  const h = 210, top = 14, foot = 26, left = 26, max = Math.max(4, ...rows.map((r) => Math.max(r.followed, r.control))), step = Math.ceil(max / 4), y = (v: number) => top + (h - top - foot) * (1 - v / (step * 4)), slot = (w - left) / rows.length, bw = Math.min(20, slot * 0.32);
  const col = (x: number, v: number, cls: string) => v > 0 && <path className={cls} d={`M${x} ${y(0)}V${y(v) + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${y(0)}z`} />;
  const label = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return <figure className="chart"><div className="legend"><span><i className="k1" />Followed up</span><span><i className="k2" />Left alone</span></div>
    <div ref={ref} style={{ position: 'relative' }} onMouseLeave={() => setOn(null)}>{w > 0 && <svg width={w} height={h} role="img" aria-label="Students who joined each week, by group. The table below has the numbers.">
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={left} x2={w} y1={y(i * step)} y2={y(i * step)} className="grid" /><text x={left - 8} y={y(i * step) + 4} textAnchor="end">{i * step}</text></g>)}
      {rows.map((r, i) => { const mid = left + slot * (i + 0.5); return <g key={r.start} opacity={on === null || on === i ? 1 : 0.45}>{col(mid - bw - 1, r.followed, 'c1')}{col(mid + 1, r.control, 'c2')}{(slot > 46 || i % 2 === 0) && <text x={mid} y={h - 6} textAnchor="middle">{label(r.start)}</text>}<rect x={left + slot * i} y={0} width={slot} height={h} fill="transparent" onMouseEnter={() => setOn(i)} onClick={() => setOn(i)} /></g>; })}</svg>}
      {on !== null && <div className="hover" style={{ left: Math.min(Math.max(left + slot * (on + 0.5), 84), w - 84) }}><b>Week of {label(rows[on].start)}</b><span>{rows[on].followed} followed up</span><span>{rows[on].control} left alone</span></div>}</div>
    <details><summary>Show as a table</summary><table><thead><tr><th>Week of</th><th>Followed up</th><th>Left alone</th></tr></thead><tbody>{rows.map((r) => <tr key={r.start}><td>{label(r.start)}</td><td>{r.followed}</td><td>{r.control}</td></tr>)}</tbody></table></details></figure>;
}
export function Poster({ ad, width = 540 }: { ad: Ad; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), height = Math.round(width * 1.25);
  useEffect(() => { let live = true; const draw = () => live && ref.current && drawPoster(ref.current.getContext('2d')!, width, height, ad); draw(); fonts().then(draw); return () => { live = false; }; }, [ad, width, height]);
  return <canvas ref={ref} width={width} height={height} className="poster" role="img" aria-label={`Poster: ${ad.headline}. ${ad.sub}`} />;
}
export function Film({ ad, onScene }: { ad: Ad; onScene?: (i: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), t = useRef(0), [playing, setPlaying] = useState(false), scene = useRef(-1);
  const tell = useRef(onScene); tell.current = onScene;
  const draw = () => { const c = ref.current?.getContext('2d'); if (!c) return true; const f = drawFilm(c, 540, 960, ad, t.current); if (f.scene !== scene.current) { scene.current = f.scene; tell.current?.(f.scene); } return f.done; };
  useEffect(() => { t.current = 1.4; scene.current = -1; draw(); fonts().then(draw); setPlaying(false); }, [ad]);
  useEffect(() => { if (!playing) return; let id = 0, last = performance.now(); const tick = (n: number) => { t.current += (n - last) / 1000; last = n; if (draw()) { setPlaying(false); return; } id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); }, [playing, ad]);
  return <button className="film" onClick={() => { if (!playing && (t.current >= length(ad) || t.current === 1.4)) t.current = 0; setPlaying(!playing); }} aria-label={playing ? 'Pause the film' : 'Play the film'}><canvas ref={ref} width={540} height={960} />{!playing && <span aria-hidden="true"><svg viewBox="0 0 24 24" width="30"><path d="M7 4v16l13-8z" fill="currentColor" /></svg></span>}</button>;
}
