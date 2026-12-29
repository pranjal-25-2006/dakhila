import type { Exam, Lang, Reason } from './types.ts';

/** Words that point to a reason, in English, Hinglish and Hindi. Longer, clearer phrases carry more weight. */
const CLUES: Record<Exclude<Reason, 'unsure'>, [RegExp, number][]> = {
  fees: [[/\b(fee|fees|price|cost|kitne? (ka|ki|ke)|kitna (lagega|paisa)|paise?|paisa|mehn?ga|mahanga|expensive|afford|discount|emi|instal?ments?|scholarship|budget)\b/i, 2], [/फीस|फ़ीस|पैसे|पैसा|महंगा|महँगा|किस्त/, 2]],
  parents: [[/\b(papa|mummy|mumma|mom|dad|father|mother|parents?|ghar ?wal[ei]|gharwale|bhaiya se puch)\b/i, 2], [/\b(permission|allow|nahi maan|nhi maan|mana kar)\b/i, 1], [/पापा|मम्मी|माता|पिता|घर ?वाले/, 2]],
  backlog: [[/\b(backlog|syllabus (pending|reh|bacha|left)|chhut|chut gay|late (join|ho)|missed|behind|cover (ho|kar)|start se|bahut late|too late|half syllabus)\b/i, 3], [/बैकलॉग|छूट गय|छूट गई|पीछे|सिलेबस/, 3]],
  doubts: [[/\b(doubts?|samajh (nahi|nhi)|samjh (nahi|nhi)|personal attention|teacher se (baat|puch)|mentor)\b/i, 2], [/डाउट|समझ नहीं|शंका/, 2]],
  language: [[/\b(hindi (me|mein|medium)|english (me|mein|medium)|in (hindi|english)|language|bhasha)\b/i, 3], [/हिंदी (में|मीडियम|माध्यम)|भाषा/, 3]],
  online: [[/\b(offline|centre|center|classroom|online se|online pe|phone (se|pe) padh|distract\w*|network|internet)\b/i, 2], [/ऑफलाइन|सेंटर|नेटवर्क|इंटरनेट/, 2]],
  timing: [[/\b(timings?|time ?table|kitne baje|kab (hoti|hogi|hai)|school ke (baad|time|saath)|clash|schedule|evening|morning)\b/i, 2], [/समय|कितने बजे|स्कूल के बाद/, 2]],
  trust: [[/\b(results?|selections?|fake|fraud|trust|bharosa|review|proof|guarantee|sach me|worth it|refund|scam)\b/i, 2], [/भरोसा|रिजल्ट|रिज़ल्ट|गारंटी|सच में/, 2]],
};
const STOP = /\b(stop|unsubscribe|don'?t (message|msg|call|text)|do not (message|call|contact)|(message|msg|call) mat|mat karo (message|msg|call))\b|मैसेज मत|कॉल मत/i;
const HUMAN = /\b(call me|call kar(o|do|na)|baat kar(na|ni|wa)|counsell?or|talk to (someone|a person|a human)|human|number do)\b|कॉल कर|बात कर/i;
const READY = /\b(join kar(na|ni|unga|ungi|oon|u)|i want to join|ready to join|enrol?l|admission (lena|chahiye|karna)|payment (link|kaise)|kaise join|how (do|can) i (join|pay)|le (lunga|lungi|leta|leti))\b|एडमिशन|दाखिला|जॉइन/i;
/** Signs that this is about the person's safety. Selling stops at once. Kept broad on purpose. */
const DISTRESS = /\b(suicid\w*|kill myself|end my life|want to die|mar ?ja(na|u|un|unga|ungi|au)|marna (chaht|hai)|jeena (nahi|nhi)|jeene ka (mann|man)|(sab|sab ?kuch|khud ko|zindagi|life) khatam kar\w*|self ?harm|hurt myself|no reason to live|zindagi se (pareshan|thak))\b|आत्महत्या|मरना चाहत|मर जाऊ|जीना नहीं|जीने का मन/i;

const EXAMS: [Exam, RegExp][] = [['NEET', /\b(neet|mbbs|doctor|biology|bio)\b|नीट|डॉक्टर/i], ['JEE', /\b(jee|iit|engineering|maths?)\b|जेईई|आईआईटी/i], ['Boards', /\b(boards?|10th|class 10|tenth)\b|दसवीं|बोर्ड/i]];
const CLASSES: [string, RegExp][] = [['Dropper', /\b(drop(per|ping|ped)?|repeat(er)?|gap year)\b|ड्रॉप/i], ['Class 12', /\b(12(th)?|twelfth|barahvi)\b|बारहवीं/i], ['Class 11', /\b(11(th)?|eleventh|gyarahvi)\b|ग्यारहवीं/i], ['Class 10', /\b(10(th)?|tenth|dasvi)\b|दसवीं/i]];

export interface Understood {
  reason: Reason; evidence: string; others: Reason[]; exam: Exam | null; classLevel: string | null; lang: Lang;
  stop: boolean; wantsHuman: boolean; ready: boolean; distress: boolean;
}
const HINGLISH = /\b(hai|hain|kya|kaise|nahi|nhi|mujhe|mera|meri|mere|karna|kar|aur|main|mai|kitn[aei]|bhai|sir ji|chahiye|raha|rahi|ho|hu|hoon|ka|ki|ke|se|padh\w*|agar|bhi|bahut|gaya|gayi)\b/gi;

export function language(text: string): Lang {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return (text.match(HINGLISH) ?? []).length >= 1 ? 'hinglish' : 'en';
}

/** Reads one message and says what it is about, quoting the words that decided it. */
export function understand(text: string): Understood {
  const found: { reason: Reason; points: number; quote: string }[] = [];
  for (const [reason, clues] of Object.entries(CLUES) as [Reason, [RegExp, number][]][]) {
    let points = 0, quote = '';
    for (const [re, weight] of clues) {
      const hits = [...text.matchAll(new RegExp(re.source, re.flags.replace('g', '') + 'g'))];
      if (hits.length) { points += weight + (hits.length - 1) * 0.5; quote ||= hits[0][0]; }
    }
    if (points) found.push({ reason, points, quote });
  }
  // A message can touch several things ("papa bol rahe hain fees zyada hai"). Parents are often who is asking, so a named worry beats them.
  const weight = (f: (typeof found)[number]) => f.points - (f.reason === 'parents' && found.length > 1 ? 0.75 : 0);
  found.sort((a, b) => weight(b) - weight(a));
  return {
    reason: found[0]?.reason ?? 'unsure', evidence: found[0]?.quote ?? '', others: found.slice(1).map((f) => f.reason),
    exam: EXAMS.find(([, re]) => re.test(text))?.[0] ?? null, classLevel: CLASSES.find(([, re]) => re.test(text))?.[0] ?? null,
    lang: language(text), stop: STOP.test(text), wantsHuman: HUMAN.test(text), ready: READY.test(text), distress: DISTRESS.test(text),
  };
}
