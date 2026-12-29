import { batches } from './batches.ts';
import { REASONS, type Reason, type Student } from './types.ts';

export interface Lift { followed: Rate; control: Rate; difference: number; low: number; high: number; clear: boolean; extraJoins: number }
export interface Rate { n: number; joined: number; rate: number }
const rate = (list: Student[]): Rate => { const joined = list.filter((s) => s.stage === 'joined').length; return { n: list.length, joined, rate: list.length ? joined / list.length : 0 }; };

/** Compares students we followed up with those we left alone. The range is a 95% interval for the difference between two rates (Newcombe). */
export function lift(students: Student[]): Lift {
  const followed = rate(students.filter((s) => s.group === 'followed')), control = rate(students.filter((s) => s.group === 'control'));
  const wilson = ({ rate: p, n }: Rate) => { if (!n) return [0, 1]; const z = 1.96, d = 1 + z * z / n, mid = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(mid - w) / d, (mid + w) / d]; };
  const [l1, u1] = wilson(followed), [l2, u2] = wilson(control), difference = followed.rate - control.rate;
  const low = difference - Math.sqrt((followed.rate - l1) ** 2 + (u2 - control.rate) ** 2), high = difference + Math.sqrt((u1 - followed.rate) ** 2 + (control.rate - l2) ** 2);
  return { followed, control, difference, low, high, clear: low > 0, extraJoins: Math.max(0, Math.round(difference * followed.n)) };
}
export interface ByReason { reason: Reason; asked: number; joined: number }
export const byReason = (students: Student[]): ByReason[] => REASONS.map((reason) => { const of = students.filter((s) => s.reason === reason); return { reason, asked: of.length, joined: of.filter((s) => s.stage === 'joined').length }; }).sort((a, b) => b.asked - a.asked);

export function weekly(students: Student[], now = new Date()) {
  const week = (iso: string) => 7 - Math.floor((now.getTime() - Date.parse(iso)) / (7 * 864e5));
  return Array.from({ length: 8 }, (_, i) => ({ start: new Date(now.getTime() - (8 - i) * 7 * 864e5).toISOString(), followed: students.filter((s) => s.joinedAt && s.group === 'followed' && week(s.joinedAt) === i).length, control: students.filter((s) => s.joinedAt && s.group === 'control' && week(s.joinedAt) === i).length }));
}
export function income(students: Student[]) {
  const price = new Map(batches().map((b) => [b.id, b.price]));
  return students.reduce((n, s) => n + (s.stage === 'joined' && s.batchId ? price.get(s.batchId) ?? 0 : 0), 0);
}
