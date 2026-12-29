import type { Batch, Student } from './types.ts';

/** Invented courses. Names, prices and dates are not PW's. */
export function batches(now = new Date()): Batch[] {
  const on = (days: number) => new Date(now.getTime() + days * 864e5).toISOString().slice(0, 10);
  const y = now.getUTCFullYear() + (now.getUTCMonth() >= 5 ? 1 : 0);
  return [
    { id: 'shikhar', name: 'Shikhar JEE', exam: 'JEE', year: y + 1, lang: 'hinglish', price: 4499, starts: on(12), hours: '5 pm to 8 pm', mode: 'online', catchUp: 'recorded classes plus a 6-week catch-up plan', doubts: 'doubt answers within 2 hours', demo: '3 free demo classes', instalments: 3 },
    { id: 'raftaar', name: 'Raftaar JEE Crash', exam: 'JEE', year: y, lang: 'hinglish', price: 2299, starts: on(5), hours: '6 pm to 9 pm', mode: 'online', catchUp: 'recorded classes for every chapter', doubts: 'daily doubt hour with a teacher', demo: '2 free demo classes', instalments: 2 },
    { id: 'summit', name: 'Summit JEE (English)', exam: 'JEE', year: y + 1, lang: 'en', price: 4999, starts: on(15), hours: '5 pm to 8 pm', mode: 'online', catchUp: 'recorded classes plus a 6-week catch-up plan', doubts: 'doubt answers within 2 hours', demo: '3 free demo classes', instalments: 3 },
    { id: 'dhadkan', name: 'Dhadkan NEET', exam: 'NEET', year: y + 1, lang: 'hinglish', price: 4299, starts: on(10), hours: '4 pm to 7 pm', mode: 'online', catchUp: 'recorded classes plus a 6-week catch-up plan', doubts: 'doubt answers within 2 hours', demo: '3 free demo classes', instalments: 3 },
    { id: 'tez', name: 'Tez NEET Crash', exam: 'NEET', year: y, lang: 'hinglish', price: 2199, starts: on(6), hours: '6 pm to 9 pm', mode: 'online', catchUp: 'recorded classes for every chapter', doubts: 'daily doubt hour with a teacher', demo: '2 free demo classes', instalments: 2 },
    { id: 'sankalp', name: 'Punaraarambh NEET Dropper', exam: 'NEET', year: y, lang: 'hinglish', price: 4799, starts: on(7), hours: '9 am to 1 pm', mode: 'online', catchUp: 'full syllabus again from chapter one', doubts: 'daily doubt hour with a teacher', demo: '3 free demo classes', instalments: 3, droppers: true },
    { id: 'pulse', name: 'Pulse NEET (English)', exam: 'NEET', year: y + 1, lang: 'en', price: 4799, starts: on(14), hours: '4 pm to 7 pm', mode: 'online', catchUp: 'recorded classes plus a 6-week catch-up plan', doubts: 'doubt answers within 2 hours', demo: '3 free demo classes', instalments: 3 },
    { id: 'buniyaad', name: 'Buniyaad Class 10', exam: 'Boards', year: y, lang: 'hinglish', price: 1999, starts: on(4), hours: '5 pm to 7 pm', mode: 'online', catchUp: 'chapter-wise revision videos', doubts: 'doubt answers the same day', demo: '2 free demo classes', instalments: 2 },
    { id: 'aangan', name: 'Aangan Centre Class 11', exam: 'JEE', year: y + 1, lang: 'hinglish', price: 48000, starts: on(20), hours: '3 pm to 7 pm', mode: 'centre', catchUp: 'extra weekend classes', doubts: 'a teacher at the centre every day', demo: '1 free day at the centre', instalments: 4 },
  ];
}

export interface Match { batch: Batch; why: string[] }
/** Picks the course that fits on exam, year, language and format, and says why. Price only breaks ties. */
export function bestBatch(s: Pick<Student, 'exam' | 'classLevel' | 'lang' | 'reason'>, all: Batch[]): Match {
  const first = Math.min(...all.filter((b) => b.exam === s.exam).map((b) => b.year));
  const ranked = all.filter((b) => b.exam === s.exam).map((batch) => {
    const why: string[] = [`Prepares for ${batch.exam === 'Boards' ? 'Class 10 boards' : batch.exam}`];
    let points = 0;
    const finishing = s.classLevel === 'Class 12' || s.classLevel === 'Dropper' || batch.exam === 'Boards';
    if ((batch.year === first) === finishing) { points += 3; why.push(`Exam year ${batch.year} fits ${s.classLevel}`); }
    if ((batch.lang === 'en') === (s.lang === 'en')) { points += 2; why.push(batch.lang === 'en' ? 'Taught in English' : 'Taught in Hindi and English mixed'); }
    if (batch.droppers) { if (s.classLevel === 'Dropper') { points += 1; why.push('Made for students repeating a year'); } else points -= 9; }
    if (batch.mode === 'centre' && s.reason === 'online') { points += 1; why.push('Classes at a centre, which the student asked about'); }
    if (batch.mode === 'centre' && s.reason !== 'online') points -= 2;
    if (s.reason === 'fees') why.push(`Fee can be paid in ${batch.instalments} parts`);
    if (s.reason === 'backlog') why.push(`Has ${batch.catchUp}`);
    return { batch, why, points };
  });
  ranked.sort((a, b) => b.points - a.points || a.batch.price - b.batch.price);
  return { batch: ranked[0].batch, why: ranked[0].why };
}
export const rupees = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
