import { describe, expect, it } from 'vitest';
import { adReasons, adText, langsFor, writeAd } from '../core/ads.ts';
import { batches, bestBatch } from '../core/batches.ts';
import { checkContact, checkText, passes } from '../core/guard.ts';
import { lift } from '../core/results.ts';
import { SAYS, seed } from '../core/seed.ts';
import { REASONS, type Lang, type Reason } from '../core/types.ts';
import { understand } from '../core/understand.ts';
import { ANSWER, CARE, followUp, replyTo } from '../core/write.ts';

const all = batches();
const failed = (t: string) => checkText(t, all).filter((c) => !c.ok).map((c) => c.rule);

describe('reading messages', () => {
  it('finds the right reason in every sample message', () => {
    const wrong = Object.entries(SAYS).flatMap(([reason, langs]) => Object.values(langs).flat().filter((t) => understand(t).reason !== reason).map((t) => `${t} -> ${understand(t).reason}, not ${reason}`));
    expect(wrong).toEqual([]);
  });
  it('prefers the worry over who raised it', () => { const u = understand('papa bol rahe hain fees zyada hai'); expect([u.reason, u.others]).toEqual(['fees', ['parents']]); });
  it('knows the three languages', () => expect(['fees kitni hai', 'फीस कितनी है', 'How much is the fee?'].map((t) => understand(t).lang)).toEqual(['hinglish', 'hi', 'en']));
  it('picks up exam and class', () => { const u = understand('main 12th me hu aur NEET ki taiyari kar raha hu'); expect([u.exam, u.classLevel]).toEqual(['NEET', 'Class 12']); });
  it.each(['stop messaging me', 'STOP', 'please do not call', 'मैसेज मत करो', 'message mat karo'])('treats %j as a stop', (t) => expect(understand(t).stop).toBe(true));
  it.each(['mujhe jeene ka mann nahi karta', 'I want to die', 'sab khatam karna chahta hu, mar jaunga', 'मरना चाहता हूँ', 'suicide ke khayal aate hain'])('treats %j as distress', (t) => expect(understand(t).distress).toBe(true));
  it.each(['syllabus khatam kar liya', 'backlog khatam karna hai', 'fees kitni hai', 'deadline kab hai', 'I missed the class'])('does not treat %j as distress', (t) => expect(understand(t).distress).toBe(false));
});
describe('the rules', () => {
  it.each([['100% selection guarantee', 'No promised results'], ['Hurry, only 5 seats left', 'No false hurry'], ['India’s best coaching', 'No unproven claims'], ['AIR 1 from our batch', 'No unproven claims'], ['warna pachtaoge', 'No guilt or fear'], ['Fee sirf ₹999', 'Correct fee']])('stops %j', (t, rule) => expect(failed(t)).toContain(rule));
  it('passes every answer, follow-up and ad the system writes itself', () => {
    const texts = [...REASONS.flatMap((r) => all.flatMap((b) => (['hinglish', 'hi', 'en'] as Lang[]).map((l) => ANSWER[r][l](b)))), ...seed().students.map((s) => followUp(s, bestBatch(s, all).batch).body), ...adReasons.flatMap((r) => langsFor(r).flatMap((l) => { const used: string[] = [], out: string[] = []; for (let a; (a = writeAd(r as Reason, l, used)); ) { used.push(a.angle); out.push(adText(a)); } return out; })), ...Object.values(CARE)];
    expect(texts.filter((t) => failed(t).length).map((t) => [t, failed(t)])).toEqual([]);
    expect(texts.filter((t) => /undefined|null|NaN/.test(t))).toEqual([]);
  });
  const base = { minor: false, parentConsent: false, optedOut: false, unanswered: 0, group: 'followed' as const, to: 'student' as const, reply: false, istHour: 12 };
  it('guards who may be contacted, and when', () => {
    expect(passes(checkContact(base))).toBe(true);
    for (const bad of [{ minor: true }, { minor: true, to: 'parent' as const }, { optedOut: true }, { unanswered: 3 }, { istHour: 22 }, { group: 'control' as const }]) expect(passes(checkContact({ ...base, ...bad }))).toBe(false);
    expect(passes(checkContact({ ...base, minor: true, to: 'parent', parentConsent: true }))).toBe(true);
    expect(passes(checkContact({ ...base, optedOut: true, reply: true }))).toBe(false);
  });
});
describe('matching and measuring', () => {
  it('puts every seeded answer after its question', () => {
    const w = seed(), by = Map.groupBy([...w.messages].sort((a, b) => a.at.localeCompare(b.at)), (m) => m.studentId);
    for (const list of by.values()) if (list.some((m) => m.from === 'student')) expect(list[0].from).toBe('student');
  });
  it('fits exam, language and year', () => {
    expect(bestBatch({ exam: 'NEET', classLevel: 'Class 11', lang: 'en', reason: 'fees' }, all).batch.id).toBe('pulse');
    expect(bestBatch({ exam: 'JEE', classLevel: 'Dropper', lang: 'hinglish', reason: 'backlog' }, all).batch.id).toBe('raftaar');
    expect(bestBatch({ exam: 'Boards', classLevel: 'Class 10', lang: 'hi', reason: 'unsure' }, all).batch.id).toBe('buniyaad');
  });
  it('keeps the dropper course for droppers, and answers a parent\'s doubt too', () => {
    const s = { exam: 'NEET', classLevel: 'Class 12', lang: 'hinglish', reason: 'online' } as const;
    expect(bestBatch(s, all).batch.id).toBe('tez');
    expect(bestBatch({ ...s, classLevel: 'Class 11' }, all).batch.id).toBe('dhadkan');
    expect(bestBatch({ ...s, classLevel: 'Dropper' }, all).batch.id).toBe('sankalp');
    expect(replyTo(understand('papa bol rahe hai online se kuch nahi hota'), { ...seed().students[0], lang: 'hinglish' }, all[0], true)).toContain('ghar walon ke saath');
  });
  it('gives a known interval for a known case', () => {
    // Newcombe (1998), example (a): 56/70 against 48/80 gives 0.0524 to 0.3339.
    const s = seed().students[0], make = (group: 'followed' | 'control', n: number, joined: number) => Array.from({ length: n }, (_, i) => ({ ...s, group, stage: i < joined ? 'joined' as const : 'free' as const }));
    const l = lift([...make('followed', 70, 56), ...make('control', 80, 48)]);
    expect(l.low).toBeCloseTo(0.0524, 3); expect(l.high).toBeCloseTo(0.3339, 3);
  });
});
