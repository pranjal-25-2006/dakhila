import type { Batch, Check, Lang } from './types.ts';

/**
 * The rules every message and ad must pass. The first four follow India's 2024 guidelines on misleading
 * coaching ads (Central Consumer Protection Authority). The contact rules are this system's own policy.
 */
const GUARANTEE = /(?<!no |not |never |can't |cannot |don't )\b(guarantee[ds]?|pakka selection|selection pakka|100 ?% (selection|result|success)|assured (rank|selection|admission)|sure ?shot|definitely (crack|clear|get selected))\b|गारंटी के साथ|पक्का सिलेक्शन|पक्का चयन/i;
const URGENCY = /\b(last (few )?seats?|only \d+ seats?|seats? (are )?(filling|full|khatam)|hurry|jaldi karo|offer ends|last chance|aakhri mauka|limited seats?|abhi nahi to)\b|आखिरी मौका|सीटें (कम|खत्म)|जल्दी करो/i;
const CLAIM = /\b(no\.? ?1|number one|india'?s best|best (coaching|institute)|sabse (accha|best) (coaching|institute)|AIR ?\d+|\d+\+? selections?|toppers?)\b|नंबर 1|नंबर वन/i;
const PRESSURE = /\b(your (parents|papa) will be (sad|disappointed)|life (barbaad|waste|ruin\w*)|future (barbaad|kharab)|pachtaoge|regret|sab aage nikal)\b|पछताओगे|ज़िंदगी बर्बाद|जिंदगी बर्बाद/i;

export function checkText(text: string, batches: Batch[]): Check[] {
  const rule = (name: string, re: RegExp, good: string, bad: string): Check => {
    const hit = text.match(re)?.[0];
    return { rule: name, ok: !hit, note: hit ? `${bad}: “${hit}”` : good };
  };
  const prices = [...text.matchAll(/(?:₹|Rs\.?|INR) ?([\d,]+)/gi)].map((m) => Number(m[1].replaceAll(',', '')));
  const known = new Set(batches.flatMap((b) => [b.price, Math.ceil(b.price / b.instalments)]));
  const wrong = prices.find((p) => !known.has(p));
  return [
    rule('No promised results', GUARANTEE, 'Makes no promise of selection', 'Promises a result'),
    rule('No false hurry', URGENCY, 'Does not push with seats or deadlines', 'Creates false hurry'),
    rule('No unproven claims', CLAIM, 'No ranks or “best” claims without proof', 'Needs proof and the student’s consent'),
    rule('No guilt or fear', PRESSURE, 'Respectful tone', 'Uses guilt or fear'),
    { rule: 'Correct fee', ok: wrong === undefined, note: wrong === undefined ? (prices.length ? 'Fee matches the course list' : 'No fee mentioned') : `₹${wrong.toLocaleString('en-IN')} is not a fee on the course list` },
  ];
}

export interface Contact { minor: boolean; parentConsent: boolean; optedOut: boolean; unanswered: number; group: 'followed' | 'control'; to: 'student' | 'parent'; reply: boolean; istHour: number }
export function checkContact(c: Contact): Check[] {
  return [
    { rule: 'Has not opted out', ok: !c.optedOut, note: c.optedOut ? 'Asked us to stop. No more messages.' : 'Contact is allowed' },
    { rule: 'Under 18 goes to a parent', ok: c.reply || !c.minor || (c.to === 'parent' && c.parentConsent), note: c.reply ? 'Answering a question that was asked' : !c.minor ? 'Student is 18 or older' : c.parentConsent ? 'Addressed to a parent who agreed' : 'No parent has agreed to be contacted yet' },
    { rule: 'Not too many', ok: c.reply || c.unanswered < 3, note: c.unanswered >= 3 && !c.reply ? 'Three messages have gone unanswered' : 'Within three unanswered messages' },
    { rule: 'Decent hours', ok: c.reply || (c.istHour >= 9 && c.istHour < 20), note: c.reply || (c.istHour >= 9 && c.istHour < 20) ? 'Allowed now' : 'Follow-ups go out only from 9 am to 8 pm' },
    { rule: 'Not in the comparison group', ok: c.reply || c.group === 'followed', note: c.group === 'control' && !c.reply ? 'Kept without follow-up, to measure the difference' : 'In the followed-up group' },
  ];
}
export const passes = (checks: Check[]) => checks.every((c) => c.ok);
export const istHour = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).getUTCHours();
export type { Lang };
