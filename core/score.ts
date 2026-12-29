import type { Student } from './types.ts';

export interface Points { label: string; points: number }
/** Who to talk to first. Every point is shown on the student's page, so a counsellor can disagree with it. */
export function score(s: Student): { total: number; parts: Points[] } {
  const parts: Points[] = [];
  const add = (label: string, points: number) => points && parts.push({ label, points });
  const g = s.signals;
  add(`Studied ${g.hours} free hours`, Math.min(30, Math.round(g.hours * 1.2)));
  add(g.lastSeenDays <= 2 ? 'Studied in the last 2 days' : g.lastSeenDays <= 7 ? 'Studied this week' : 'Not seen for over a week', g.lastSeenDays <= 2 ? 20 : g.lastSeenDays <= 7 ? 10 : -10);
  add(`Took ${g.tests} practice test${g.tests === 1 ? '' : 's'}`, Math.min(15, g.tests * 5));
  add('Opened the fee page', g.openedFeePage ? 20 : 0);
  add(s.stage === 'talking' ? 'Is replying to us' : 'Sent an enquiry', s.stage === 'talking' ? 20 : s.stage === 'enquired' ? 12 : 0);
  return { total: Math.max(0, Math.min(100, parts.reduce((n, p) => n + p.points, 0))), parts };
}
export const heat = (n: number) => (n >= 65 ? 'Hot' : n >= 40 ? 'Warm' : 'Cool');
