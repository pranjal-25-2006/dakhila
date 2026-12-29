import { adReasons, adText, writeAd } from '../core/ads.ts';
import { batches, bestBatch } from '../core/batches.ts';
import { checkContact, checkText, istHour, passes } from '../core/guard.ts';
import { score } from '../core/score.ts';
import { SAYS, random } from '../core/seed.ts';
import type { Ad, Lang, Message, Reason, Stage, Student } from '../core/types.ts';
import { understand } from '../core/understand.ts';
import { CARE, followUp, replyTo } from '../core/write.ts';
import type { ClaudeWriter } from './claude.ts';
import { newId, type Tx } from './store.ts';

export class Problem extends Error { constructor(message: string, readonly status: 400 | 404 | 409 | 429 = 400) { super(message); } }
const now = () => new Date().toISOString();
const need = <T,>(x: T | undefined | null, what: string): T => { if (x === undefined || x === null) throw new Problem(`That ${what} is not here any more.`, 404); return x; };
const words = (x: unknown, max: number, what: string) => { const t = typeof x === 'string' ? x.trim() : ''; if (!t) throw new Problem(`Write ${what} first.`); if (t.length > max) throw new Problem(`Keep ${what} under ${max} characters.`); return t; };
/** How many of our messages in a row have had no answer. */
export function unanswered(list: Message[]) { let n = 0; for (const m of [...list].reverse()) { if (m.from === 'student') break; if (m.status === 'sent') n++; } return n; }
/** Follow-ups queued at night are fine to approve: the clock rule is checked against when they would go out. */
const sendHour = () => { const h = istHour(new Date()); return h >= 9 && h < 20 ? h : 9; };
const contact = (s: Student, list: Message[], to: 'student' | 'parent', reply = false) => checkContact({ minor: s.minor, parentConsent: s.parentConsent, optedOut: s.optedOut, unanswered: unanswered(list), group: s.group, to, reply, istHour: sendHour() });

/** Writes follow-ups for the students most worth a call today. Nothing is sent: a person approves each one. */
export async function writeFollowUps(tx: Tx) {
  const all = batches(), messages = await tx.all<Message>('messages', 'ORDER BY at, id');
  const by = Map.groupBy(messages, (m) => m.studentId);
  const waiting = (await tx.students()).filter((s) => ['free', 'enquired', 'talking'].includes(s.stage) && !s.needsHuman && !by.get(s.id)?.some((m) => m.status === 'draft' || m.status === 'blocked'));
  const out: Message[] = [];
  let ready = 0, blocked = 0;
  for (const s of waiting.filter((s) => s.group === 'followed').sort((a, b) => score(b).total - score(a).total)) {
    if (ready >= 10 || blocked >= 6) break;
    const f = followUp(s, bestBatch(s, all).batch), checks = [...contact(s, by.get(s.id) ?? [], f.to), ...checkText(f.body, all)], ok = passes(checks);
    if (ok) ready++; else blocked++;
    out.push({ id: newId(), studentId: s.id, from: 'dakhila', to: f.to, body: f.body, status: ok ? 'draft' : 'blocked', checks, at: now() });
  }
  await tx.save('messages', ...out);
  if (out.length) await tx.log(`Wrote ${ready} follow-ups for approval and held back ${blocked}`);
  return { ready, blocked };
}
export async function approve(tx: Tx, id: string, body: unknown) {
  const m = need((await tx.all<Message>('messages', 'AND id = $2', [id]))[0], 'message');
  if (m.status !== 'draft' && m.status !== 'blocked') throw new Problem('This message was already handled.', 409);
  const s = need(await tx.student(m.studentId), 'student'), text = words(body ?? m.body, 1200, 'the message');
  const checks = [...contact(s, await tx.messages(s.id), m.to as 'student' | 'parent'), ...checkText(text, batches())], ok = passes(checks);
  await tx.save('messages', { ...m, body: text, checks, status: ok ? 'sent' : 'blocked', at: now() });
  if (ok) await tx.log(`Follow-up sent to ${m.to === 'parent' ? `${s.name}’s parent` : s.name}`, s.id);
  return { sent: ok, checks };
}
export async function skip(tx: Tx, id: string) {
  const m = need((await tx.all<Message>('messages', 'AND id = $2', [id]))[0], 'message');
  if (m.status !== 'draft' && m.status !== 'blocked') throw new Problem('This message was already handled.', 409);
  await tx.save('messages', { ...m, status: 'skipped' });
}
/** A counsellor writes by hand. The same rules apply to people. */
export async function counsellorSays(tx: Tx, id: string, body: unknown) {
  const s = need(await tx.student(id), 'student'), text = words(body, 1200, 'the message'), list = await tx.messages(id);
  const answering = list.findLast((m) => m.status === 'sent' || m.status === 'received')?.from === 'student' || !!s.needsHuman;
  const to = s.minor && !answering ? 'parent' as const : 'student' as const;
  const checks = [...contact(s, list, to, answering), ...checkText(text, batches())];
  if (!passes(checks)) throw new Problem(checks.filter((c) => !c.ok).map((c) => c.note).join('. ') + '.', 409);
  await tx.save('messages', { id: newId(), studentId: id, from: 'counsellor', to, body: text, status: 'sent', checks, at: now() });
  await tx.save('students', { ...s, needsHuman: null, stage: s.stage === 'free' || s.stage === 'enquired' ? 'talking' : s.stage });
}
export async function updateStudent(tx: Tx, id: string, change: { stage?: unknown; parentConsent?: unknown; handled?: unknown }) {
  const s = need(await tx.student(id), 'student'), next = { ...s };
  if (change.stage !== undefined) {
    if (!['free', 'enquired', 'talking', 'joined', 'lost'].includes(change.stage as string)) throw new Problem('Pick one of the listed stages.');
    next.stage = change.stage as Stage;
    next.joinedAt = next.stage === 'joined' ? s.joinedAt ?? now() : null;
    next.batchId = next.stage === 'joined' ? s.batchId ?? bestBatch(s, batches()).batch.id : null;
    if (next.stage === 'joined') { next.needsHuman = null; if (s.stage !== 'joined') await tx.log(`${s.name} joined ${batches().find((b) => b.id === next.batchId)!.name}`, id); }
  }
  if (change.parentConsent !== undefined) next.parentConsent = change.parentConsent === true;
  if (change.handled) next.needsHuman = null;
  await tx.save('students', next);
}

export async function createAd(tx: Tx, reason: unknown, lang: unknown) {
  if (!adReasons.includes(reason as Reason) || !['hinglish', 'hi', 'en'].includes(lang as string)) throw new Problem('Pick a reason and a language.');
  const used = (await tx.all<Ad>('ads', 'AND reason = $2 AND lang = $3', [reason, lang])).map((a) => a.angle), a = writeAd(reason as Reason, lang as Lang, used);
  if (!a) throw new Problem('Every idea for this reason and language is already in the studio. Try another language or reason.', 409);
  const id = newId();
  await tx.save('ads', { id, ...a, status: 'draft', checks: checkText(adText(a), batches()), reach: 0, enquiries: 0, joins: 0, spend: 0, createdAt: now() });
  return { id };
}
export async function editAd(tx: Tx, id: string, c: Record<string, unknown>) {
  const a = need((await tx.all<Ad>('ads', 'AND id = $2', [id]))[0], 'ad');
  if (a.status !== 'draft') throw new Problem('Only a draft can be edited.', 409);
  const next = { ...a, headline: words(c.headline ?? a.headline, 60, 'the headline'), sub: words(c.sub ?? a.sub, 120, 'the second line'), caption: words(c.caption ?? a.caption, 500, 'the caption'), cta: words(c.cta ?? a.cta, 40, 'the button text') };
  await tx.save('ads', { ...next, checks: checkText(adText(next), batches()) });
}
export async function moveAd(tx: Tx, id: string, status: unknown) {
  const a = need((await tx.all<Ad>('ads', 'AND id = $2', [id]))[0], 'ad');
  if (!['testing', 'winner', 'stopped'].includes(status as string)) throw new Problem('That is not something an ad can do.');
  if (status === 'testing' && !passes(a.checks)) throw new Problem('Fix the red checks before this ad can run.', 409);
  await tx.save('ads', { ...a, status });
  await tx.log(`Ad “${a.headline}” ${status === 'testing' ? 'started a test' : status === 'winner' ? 'marked as the winner' : 'stopped'}`);
}

/** Pretends one day passes, so a visitor can see what happens after messages go out. All of it is made up. */
export async function playDay(tx: Tx) {
  const r = random(tx.meta.day * 977 + 11), all = batches(), messages = await tx.all<Message>('messages', 'ORDER BY at, id'), by = Map.groupBy(messages, (m) => m.studentId);
  const students = await tx.students(), changed = new Map<string, Student>(), out: Message[] = [];
  let replies = 0, joins = 0;
  const join = async (s: Student) => { joins++; const b = s.batchId ? all.find((x) => x.id === s.batchId)! : bestBatch(s, all).batch; changed.set(s.id, { ...s, stage: 'joined', joinedAt: now(), batchId: b.id, needsHuman: null }); await tx.log(`${s.name} joined ${b.name}`, s.id); };
  for (const s of students) {
    if (s.stage === 'joined' || s.stage === 'lost' || s.optedOut) continue;
    const last = by.get(s.id)?.findLast((m) => m.status === 'sent' || m.status === 'received');
    const fresh = last?.from !== 'student' && last?.status === 'sent' && Date.now() - Date.parse(last.at) < 864e5;
    if (s.group === 'control') { if (r() < 0.006) await join(s); continue; }
    if (!fresh || !last) continue;
    const x = r();
    if (x < 0.22) await join(s);
    else if (x < 0.7) {
      const reason = s.reason === 'unsure' ? (['fees', 'backlog', 'parents', 'doubts'] as const)[Math.floor(r() * 4)] : s.reason, said = SAYS[reason][s.lang][0], u = understand(said), b = bestBatch({ ...s, reason: u.reason }, all).batch;
      const at = Date.now(), body = replyTo(u, s, b, true);
      replies++;
      out.push({ id: newId(), studentId: s.id, from: 'student', to: 'team', body: said, status: 'received', checks: [], at: new Date(at).toISOString() }, { id: newId(), studentId: s.id, from: 'dakhila', to: 'student', body, status: 'sent', checks: checkText(body, all), at: new Date(at + 2000).toISOString() });
      changed.set(s.id, { ...s, stage: 'talking', reason: u.reason, evidence: u.evidence });
    }
  }
  const ads = (await tx.all<Ad>('ads', `AND status IN ('testing','winner')`)).map((a) => { const reach = 700 + Math.round(r() * 700), enquiries = Math.round(reach * (0.006 + r() * 0.007)); return { ...a, reach: a.reach + reach, enquiries: a.enquiries + enquiries, joins: a.joins + Math.round(enquiries * r() * 0.22), spend: a.spend + Math.round(reach / 2) }; });
  await tx.save('students', ...changed.values()); await tx.save('messages', ...out); await tx.save('ads', ...ads);
  await tx.log(`One day played: ${replies} replies, ${joins} joined`); await tx.setMeta({ ...tx.meta, day: tx.meta.day + 1 });
  return { replies, joins };
}

const CHAT_LIMIT = 150;
/** A visitor plays a student. The message is read, answered and filed exactly like a real enquiry would be. */
export async function chat(tx: Tx, input: { studentId?: unknown; name?: unknown; text?: unknown }, claude?: ClaudeWriter) {
  if (tx.meta.chats >= CHAT_LIMIT) throw new Problem('This demo chat has reached its limit for today.', 429);
  const text = words(input.text, 600, 'a message'), u = understand(text), all = batches();
  const old = typeof input.studentId === 'string' ? await tx.student(input.studentId) : undefined;
  const known = !!old && old.source === 'Chat (you)';
  // Unknown age is treated as under 18 until we learn otherwise.
  const s: Student = known ? { ...old } : { id: newId(), name: typeof input.name === 'string' && input.name.trim() ? input.name.trim().slice(0, 40) : 'New student', classLevel: 'Not told yet', exam: 'JEE', city: 'Not told yet', lang: u.lang, minor: true, parent: null, parentConsent: false, optedOut: false, source: 'Chat (you)', stage: 'enquired', group: 'followed', reason: 'unsure', evidence: '', signals: { hours: 0, lastSeenDays: 0, tests: 0, openedFeePage: false }, batchId: null, createdAt: now(), joinedAt: null, needsHuman: null };
  // Very short messages ("ok", "NEET") do not say much about language, so keep the one we have.
  if (text.split(/\s+/).length > 2 || u.lang === 'hi') s.lang = u.lang;
  if (u.exam) s.exam = u.exam;
  if (u.classLevel) { s.classLevel = u.classLevel; s.minor = u.classLevel !== 'Dropper'; }
  if (u.reason !== 'unsure') { s.reason = u.reason; s.evidence = u.evidence; }
  if (known && s.stage === 'enquired') s.stage = 'talking';
  if (u.stop) s.optedOut = true; else if (s.optedOut) s.optedOut = false; // Writing to us again reopens the chat.
  if (u.distress) s.needsHuman = 'Needs care now: possible distress'; else if (u.ready) s.needsHuman ??= 'Ready to join'; else if (u.wantsHuman) s.needsHuman ??= 'Asked for a call';
  const care = s.needsHuman?.startsWith('Needs care');
  const history = known ? await tx.messages(s.id) : [], batch = bestBatch(s, all).batch;
  const told = !!u.exam || s.classLevel !== 'Not told yet' || history.some((m) => m.from === 'student' && understand(m.body).exam);
  let body = care ? CARE[s.lang] : replyTo(u, s, batch, told), writer: 'rules' | 'claude' = 'rules';
  const began = Math.max(Date.now(), ...history.map((m) => Date.parse(m.at) + 1));
  const mine: Message = { id: newId(), studentId: s.id, from: 'student', to: 'team', body: text, status: 'received', checks: [], at: new Date(began).toISOString() };
  if (claude && !care && !u.stop) {
    try { const better = await claude.reply(s, batch, [...history, mine], body); if (better && passes(checkText(better, all))) { body = better; writer = 'claude'; } } catch (e) { console.error('Claude reply failed, used the rules instead:', e instanceof Error ? e.message : e); }
  }
  const answer: Message = { id: newId(), studentId: s.id, from: 'dakhila', to: 'student', body, status: 'sent', checks: [...contact(s, history, 'student', true).filter((c) => !u.stop || c.rule !== 'Has not opted out'), ...checkText(body, all)], at: new Date(Math.max(Date.now(), began + 1)).toISOString() };
  await tx.save('students', s); await tx.save('messages', mine, answer); await tx.setMeta({ ...tx.meta, chats: tx.meta.chats + 1 });
  if (!known) await tx.log(`${s.name} sent an enquiry in the chat`, s.id);
  if (s.needsHuman && s.needsHuman !== old?.needsHuman) await tx.log(`${s.name}: ${s.needsHuman}`, s.id);
  return { student: s, messages: [mine, answer], understood: u, batch: { name: batch.name, price: batch.price }, writer };
}
