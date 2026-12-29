import { adText, writeAd } from './ads.ts';
import { batches, bestBatch } from './batches.ts';
import { checkText } from './guard.ts';
import type { Activity, Ad, Lang, Message, Reason, Student } from './types.ts';
import { understand } from './understand.ts';
import { followUp, replyTo } from './write.ts';

export function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const FIRST = ['Aarav', 'Ananya', 'Rohit', 'Priya', 'Kabir', 'Sneha', 'Aditya', 'Ishita', 'Mohit', 'Fatima', 'Harsh', 'Kavya', 'Imran', 'Neha', 'Yash', 'Pooja', 'Arjun', 'Simran', 'Nikhil', 'Tanvi', 'Deepak', 'Ritika', 'Sahil', 'Muskan', 'Vikas', 'Shreya', 'Ayaan', 'Nandini', 'Gaurav', 'Zoya', 'Manish', 'Khushi', 'Tushar', 'Divya', 'Karan', 'Anjali'];
const LAST = ['Verma', 'Yadav', 'Khan', 'Mishra', 'Patel', 'Sahu', 'Singh', 'Joshi', 'Kumari', 'Ansari', 'Chauhan', 'Tiwari', 'Meena', 'Das', 'Rathore', 'Soni', 'Pandey', 'Jain', 'Thakur', 'Maurya'];
const CITY = ['Bhopal', 'Patna', 'Lucknow', 'Indore', 'Ranchi', 'Kanpur', 'Jaipur', 'Nagpur', 'Varanasi', 'Raipur', 'Gwalior', 'Gorakhpur', 'Dehradun', 'Siliguri', 'Jabalpur', 'Hazaribagh'];
const SOURCE = ['Free class', 'Free class', 'Free class', 'YouTube', 'YouTube', 'Instagram ad', 'Website form', 'Missed call'];

/** What students write. The system reads these the same way it reads a live message. */
export const SAYS: Record<Exclude<Reason, 'unsure'>, Record<Lang, string[]>> = {
  fees: { hinglish: ['fees kitni hai? ek saath dena mushkil hai', 'thoda mehnga lag raha hai, discount milega kya', 'emi ka option hai kya?'], hi: ['फीस कितनी है? एक साथ देना मुश्किल है', 'क्या किस्त में दे सकते हैं'], en: ['How much is the fee? Is there an EMI option', 'It is a bit expensive for us right now'] },
  parents: { hinglish: ['papa nahi maan rahe, bol rahe hain ghar pe hi padho', 'mummy se poochna padega pehle'], hi: ['पापा अभी तैयार नहीं हैं', 'मम्मी से पूछना पड़ेगा'], en: ['My parents are not sure about this', 'I need to ask my father first'] },
  backlog: { hinglish: ['mera aadha syllabus reh gaya hai, late join karke fayda hoga?', 'backlog bahut hai yaar, cover ho jayega kya'], hi: ['मेरा आधा सिलेबस छूट गया है, अब जुड़ने से फायदा होगा?', 'बैकलॉग बहुत है'], en: ['I have a huge backlog. Is it too late to start?', 'I missed two months, can I still catch up on the backlog'] },
  doubts: { hinglish: ['doubt poochne ka kya system hai? live class mein samajh nahi aata', 'personal attention milega kya'], hi: ['डाउट कैसे पूछेंगे?', 'लाइव क्लास में समझ नहीं आता'], en: ['Who answers doubts after class?', 'Will I get a mentor for doubts'] },
  language: { hinglish: ['hindi medium se hu, english me padhate ho kya', 'notes hindi me milenge?'], hi: ['क्या पढ़ाई हिंदी में होगी?', 'मैं हिंदी मीडियम से हूँ'], en: ['Are the notes in English?', 'Is the class in English or in Hindi'] },
  online: { hinglish: ['online me focus nahi hota, offline centre hai kya', 'gaon me network ki dikkat hai'], hi: ['क्या ऑफलाइन सेंटर है?', 'नेटवर्क की दिक्कत है'], en: ['Do you have an offline centre near me?', 'I get distracted when I study online'] },
  timing: { hinglish: ['class kitne baje hoti hai? school 2 baje khatam hota hai', 'school ke baad time milega kya, timing batao'], hi: ['क्लास कितने बजे होती है?', 'स्कूल के बाद समय कम मिलता है'], en: ['What are the class timings? I have school till 3', 'Will the schedule clash with school'] },
  trust: { hinglish: ['sach me selection hota hai ya bas ad hai', 'refund milta hai kya agar pasand na aaye'], hi: ['रिजल्ट सच में ऐसे हैं क्या?', 'भरोसा कैसे करें'], en: ['Are the results real? So many fake reviews', 'Is it worth it? What about refund'] },
};
const MIX: [Reason, number][] = [['fees', 27], ['backlog', 21], ['parents', 16], ['doubts', 11], ['timing', 8], ['language', 7], ['online', 6], ['trust', 4]];

export interface World { students: Student[]; messages: Message[]; ads: Ad[]; activity: Activity[] }
export const STUDENTS = 240;

/** Builds a made-up institute: 240 students over eight weeks, one in four kept without follow-up for comparison. */
export function seed(now = new Date(), seedNumber = 27): World {
  const r = random(seedNumber), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const all = batches(now), ago = (days: number) => new Date(now.getTime() - days * 864e5).toISOString();
  const students: Student[] = [], messages: Message[] = [], activity: Activity[] = [];
  let m = 0;
  for (let i = 0; i < STUDENTS; i++) {
    const exam = r() < 0.46 ? 'JEE' as const : r() < 0.75 ? 'NEET' as const : 'Boards' as const;
    const classLevel = exam === 'Boards' ? 'Class 10' : pick(['Class 11', 'Class 11', 'Class 12', 'Class 12', 'Dropper']);
    const lang: Lang = r() < 0.6 ? 'hinglish' : r() < 0.55 ? 'hi' : 'en';
    const surname = pick(LAST), group = i % 4 === 3 ? 'control' as const : 'followed' as const;
    let roll = r() * 100;
    const reason = MIX.find(([, w]) => (roll -= w) < 0)?.[0] as Exclude<Reason, 'unsure'> ?? 'fees';
    const age = 1 + r() * 54, spoke = r() < 0.72;
    const chance = (group === 'followed' ? 0.265 : 0.12) * (reason === 'backlog' ? 1.35 : reason === 'parents' ? 0.75 : 1) * (age > 6 ? 1.15 : 0.35);
    const joined = r() < chance;
    const said = pick(SAYS[reason][lang]), read = understand(said);
    const s: Student = {
      id: `s${i + 1}`, name: `${FIRST[(i * 7 + Math.floor(r() * 5)) % FIRST.length]} ${surname}`, classLevel, exam, city: pick(CITY), lang, minor: classLevel !== 'Dropper' && !(classLevel === 'Class 12' && r() < 0.3),
      parent: null, parentConsent: false, optedOut: false, source: pick(SOURCE), stage: 'free', group, reason: spoke ? read.reason : 'unsure', evidence: spoke ? read.evidence : '',
      signals: { hours: Math.round(2 + r() * r() * 46), lastSeenDays: joined ? 0 : Math.floor(r() * r() * 24), tests: Math.floor(r() * 5), openedFeePage: r() < (reason === 'fees' ? 0.7 : 0.35) },
      batchId: null, createdAt: ago(age), joinedAt: joined ? ago(Math.max(0.1, age - 2 - r() * 12)) : null, needsHuman: null,
    };
    if (s.minor) { s.parent = lang === 'en' ? `Mr ${surname}` : lang === 'hi' ? 'जी' : `${surname} ji`; s.parentConsent = r() < 0.72; }
    const match = bestBatch(s, all).batch;
    const say = (from: Message['from'], body: string, at: number, extra: Partial<Message> = {}) => messages.push({ id: `m${++m}`, studentId: s.id, from, to: from === 'student' ? 'team' : 'student', body, status: from === 'student' ? 'received' : 'sent', checks: from === 'dakhila' ? checkText(body, all) : [], at: ago(Math.max(0.02, at)), ...extra });
    if (spoke) {
      say('student', said, age - 0.2);
      say('dakhila', replyTo(read, s, match, true), age - 0.201);
      s.stage = 'enquired';
      if (r() < 0.5 || joined) { s.stage = 'talking'; say('student', { hinglish: 'ok, demo ka link bhej do', hi: 'ठीक है, डेमो का लिंक भेज दीजिए', en: 'Okay, please send the demo link' }[lang], age - 0.9); say('counsellor', { hinglish: `Bhej diya. ${match.demo} khul jayenge, dekh kar batana.`, hi: 'भेज दिया है। देखकर बताइए।', en: `Sent. You can open the ${match.demo} now. Tell me how it goes.` }[lang], age - 1); }
    }
    // Followed-up students have had one message a few days in. A few have never answered.
    if (group === 'followed' && age > 9 && (!s.minor || s.parentConsent)) { const f = followUp(s, match); say('dakhila', f.body, age - 5, { to: f.to }); }
    if (joined) { s.stage = 'joined'; s.batchId = match.id; }
    else if (age > 40 && r() < 0.5) s.stage = 'lost';
    if (!joined && r() < 0.03) s.optedOut = true;
    students.push(s);
  }
  // One student who asked for a call, and one message the rules stopped.
  const call = students.find((s) => s.stage === 'talking' && s.group === 'followed')!;
  call.needsHuman = 'Asked for a call';
  const ads: Ad[] = [];
  const add = (reason: Reason, lang: Lang, used: string[], stats: Pick<Ad, 'status' | 'reach' | 'enquiries' | 'joins' | 'spend'>, days: number) => {
    const a = writeAd(reason, lang, used)!;
    ads.push({ id: `a${ads.length + 1}`, ...a, checks: checkText(adText(a), all), createdAt: ago(days), ...stats });
  };
  add('backlog', 'hinglish', [], { status: 'winner', reach: 18400, enquiries: 212, joins: 31, spend: 9200 }, 21);
  add('fees', 'hinglish', [], { status: 'testing', reach: 15100, enquiries: 143, joins: 16, spend: 7600 }, 14);
  add('parents', 'hi', [], { status: 'testing', reach: 9800, enquiries: 71, joins: 9, spend: 4900 }, 9);
  add('trust', 'hinglish', [], { status: 'stopped', reach: 8200, enquiries: 29, joins: 2, spend: 4100 }, 18);
  add('doubts', 'hinglish', [], { status: 'draft', reach: 0, enquiries: 0, joins: 0, spend: 0 }, 1);
  const joins = students.filter((s) => s.joinedAt).sort((a, b) => b.joinedAt!.localeCompare(a.joinedAt!)).slice(0, 5);
  for (const s of joins) activity.push({ id: `e${activity.length + 1}`, at: s.joinedAt!, text: `${s.name} joined ${all.find((b) => b.id === s.batchId)!.name}`, studentId: s.id });
  activity.push({ id: 'e6', at: ago(0.3), text: `${call.name} asked for a call`, studentId: call.id }, { id: 'e7', at: ago(3), text: 'Ad “Late ho? Shuru karo.” marked as the winner for backlog', studentId: null });
  return { students, messages, ads, activity };
}
