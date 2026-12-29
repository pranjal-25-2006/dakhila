import { rupees } from './batches.ts';
import type { Batch, Lang, Reason, Student } from './types.ts';
import type { Understood } from './understand.ts';

type Lines = Record<Lang, (b: Batch) => string>;
const part = (b: Batch) => rupees(Math.ceil(b.price / b.instalments));
const day = (b: Batch, lang: Lang) => new Date(b.starts).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** One honest answer per reason. Every fact comes from the course list. */
export const ANSWER: Record<Reason, Lines> = {
  fees: {
    hinglish: (b) => `${b.name} ki poori fee ${rupees(b.price)} hai, aur ise ${b.instalments} parts mein de sakte ho, har part ${part(b)}. Pehle ${b.demo} dekh lo, fee ki baat uske baad.`,
    hi: (b) => `${b.name} की पूरी फीस ${rupees(b.price)} है, और इसे ${b.instalments} किस्तों में दे सकते हैं, हर किस्त ${part(b)}। पहले डेमो क्लास देख लीजिए, फीस की बात उसके बाद।`,
    en: (b) => `The full fee for ${b.name} is ${rupees(b.price)}. You can pay it in ${b.instalments} parts of ${part(b)} each. Try the ${b.demo} first and decide on the fee after that.`,
  },
  parents: {
    hinglish: (b) => `Ghar par baat karna bilkul sahi hai. Main ek chhota note bana deta hoon jisme fee (${rupees(b.price)}), timing (${b.hours}) aur syllabus saaf likha ho. Papa ya mummy demo class saath mein dekh sakte hain.`,
    hi: (b) => `घर पर बात करना बिल्कुल सही है। हम एक छोटा नोट भेज सकते हैं जिसमें फीस (${rupees(b.price)}) और समय (${b.hours}) साफ लिखा हो। माता-पिता डेमो क्लास साथ में देख सकते हैं।`,
    en: (b) => `Talking it over at home is the right thing to do. I can send a one-page note with the fee (${rupees(b.price)}), the class timing (${b.hours}) and the syllabus. Your parents are welcome to watch a demo class with you.`,
  },
  backlog: {
    hinglish: (b) => `Late join karne wale students ke liye ${b.name} mein ${b.catchUp} hai. Pehle hum dekhenge kaunse chapter baaki hain, phir hafte ka ek realistic plan banega. Class ke saath purana bhi cover hota rahega.`,
    hi: (b) => `देर से जुड़ने वालों के लिए ${b.name} में रिकॉर्डेड क्लास और छूटे चैप्टर पूरे करने का प्लान है। पहले देखेंगे कि कौन से चैप्टर बाकी हैं, फिर हफ्ते का प्लान बनेगा।`,
    en: (b) => `${b.name} has ${b.catchUp} for students who join late. We first list the chapters you still have to do, then make a weekly plan you can actually keep.`,
  },
  doubts: {
    hinglish: (b) => `${b.name} mein ${b.doubts} milta hai. Demo class mein apna ek asli doubt pooch kar dekh lo, pata chal jayega jawab kaisa milta hai.`,
    hi: (b) => `${b.name} में डाउट पूछने की अलग सुविधा है। डेमो क्लास में अपना एक असली डाउट पूछकर देखिए कि जवाब कैसा मिलता है।`,
    en: (b) => `With ${b.name} you get ${b.doubts}. Bring one real doubt to a demo class and judge the answer for yourself.`,
  },
  language: {
    hinglish: (b) => b.lang === 'en' ? `${b.name} English mein hai.` : `${b.name} Hindi aur English mix mein padhaya jata hai, aur zaroori terms dono mein likhe jate hain. Ek demo class dekh kar khud check kar lo.`,
    hi: (b) => `${b.name} हिंदी और इंग्लिश मिलाकर पढ़ाया जाता है, और ज़रूरी शब्द दोनों भाषाओं में लिखे जाते हैं। एक डेमो क्लास देखकर खुद तय कीजिए।`,
    en: (b) => b.lang === 'en' ? `${b.name} is taught fully in English, notes included. Watch a demo class to check the pace.` : `${b.name} is taught in Hindi and English mixed, with key terms written in both. Watch a demo class to check it works for you.`,
  },
  online: {
    hinglish: (b) => b.mode === 'centre' ? `${b.name} centre par hota hai, ${b.hours}. ${b.demo} milta hai, aakar mahaul dekh lo.` : `Online mein sabse bada darr focus ka hota hai. ${b.name} mein class ka fixed time hai (${b.hours}) aur class miss ho to recording mil jati hai. Demo dekh kar decide karo.`,
    hi: (b) => b.mode === 'centre' ? `${b.name} सेंटर पर होता है, ${b.hours}। एक दिन आकर माहौल देख सकते हैं।` : `${b.name} ऑनलाइन है, क्लास का समय तय है (${b.hours}) और छूटी क्लास की रिकॉर्डिंग मिलती है। डेमो देखकर तय कीजिए।`,
    en: (b) => b.mode === 'centre' ? `${b.name} runs at a centre, ${b.hours}. You get ${b.demo}, so come and see it first.` : `${b.name} is online with a fixed class time (${b.hours}), and every class is recorded if your network drops. Try a demo class before you decide.`,
  },
  timing: {
    hinglish: (b) => `${b.name} ki live class ${b.hours} hoti hai aur ${day(b, 'hinglish')} se shuru hai. School ya kisi din clash ho to recording usi raat mil jati hai.`,
    hi: (b) => `${b.name} की लाइव क्लास ${b.hours} होती है और ${day(b, 'hi')} से शुरू है। किसी दिन स्कूल से टकराए तो रिकॉर्डिंग मिल जाती है।`,
    en: (b) => `${b.name} has live classes from ${b.hours}, starting ${day(b, 'en')}. If school clashes one day, the recording is up the same night.`,
  },
  trust: {
    hinglish: (b) => `Sahi sawaal hai. Selection ka promise koi bhi imaandaari se nahi kar sakta, hum bhi nahi karte. ${b.demo} dekho, padhai ka tareeka khud parkho, phir decide karo.`,
    hi: (b) => `सही सवाल है। सिलेक्शन का वादा कोई भी ईमानदारी से नहीं कर सकता, हम भी नहीं करते। ${b.name} की डेमो क्लास देखिए, पढ़ाई का तरीका खुद परखिए, फिर तय कीजिए।`,
    en: (b) => `Fair question. Nobody can honestly promise a selection, and we don't. Watch the ${b.demo}, judge the teaching yourself, then decide.`,
  },
  unsure: {
    hinglish: (b) => `Aapke liye ${b.name} theek lag raha hai: ${b.hours}, ${day(b, 'hinglish')} se shuru. ${b.demo} milte hain, bina fee ke.`,
    hi: (b) => `आपके लिए ${b.name} ठीक लग रहा है: ${b.hours}, ${day(b, 'hi')} से शुरू। डेमो क्लास मुफ्त है।`,
    en: (b) => `${b.name} looks like a good fit: ${b.hours}, starting ${day(b, 'en')}. You get ${b.demo}, with no fee.`,
  },
};
/** For a parent who is the one still deciding. */
const NOTE: Lines = {
  hinglish: (b) => `Decision se pehle poori jaankari: ${b.name} ki fee ${rupees(b.price)} hai (${b.instalments} parts mein bhi), class ${b.hours} hoti hai. Aap ${b.demo} bachche ke saath dekh sakte hain, bina fee ke.`,
  hi: (b) => `फैसले से पहले पूरी जानकारी: ${b.name} की फीस ${rupees(b.price)} है (${b.instalments} किस्तों में भी), क्लास ${b.hours} होती है। आप डेमो क्लास बच्चे के साथ मुफ्त में देख सकते हैं।`,
  en: (b) => `Here are the facts before you decide: ${b.name} costs ${rupees(b.price)} (or ${b.instalments} parts), with classes from ${b.hours}. You can watch the ${b.demo} together, with no fee.`,
};
const ASK: Record<Lang, { open: string; demo: string; join: (b: Batch) => string; human: string; stop: string; exam: string }> = {
  hinglish: { open: 'Sabse badi tension kya hai abhi: fees, syllabus, timing ya kuch aur?', demo: 'Demo class ka link bhej doon?', join: (b) => `Badhiya! ${b.name} ke liye counsellor aapko aage ke steps batayega. Fee ${rupees(b.price)} hai, aur payment sirf official page par hi karna, kisi ke personal number par nahi.`, human: 'Theek hai, ek counsellor ko bata diya hai. Woh aapki poori baat padh kar call karega, dobara samjhana nahi padega.', stop: 'Theek hai, ab koi message nahi aayega. Padhai ke liye all the best.', exam: 'Aap kis exam ki taiyari kar rahe ho, aur kaunsi class mein ho?' },
  hi: { open: 'अभी सबसे बड़ी चिंता क्या है: फीस, सिलेबस, समय या कुछ और?', demo: 'डेमो क्लास का लिंक भेज दें?', join: (b) => `बहुत बढ़िया! ${b.name} के लिए काउंसलर आगे के स्टेप बताएंगे। फीस ${rupees(b.price)} है, और भुगतान सिर्फ ऑफिशियल पेज पर ही कीजिए।`, human: 'ठीक है, एक काउंसलर को बता दिया है। वे आपकी पूरी बात पढ़कर कॉल करेंगे।', stop: 'ठीक है, अब कोई मैसेज नहीं आएगा। पढ़ाई के लिए शुभकामनाएं।', exam: 'आप किस परीक्षा की तैयारी कर रहे हैं, और कौन सी क्लास में हैं?' },
  en: { open: 'What worries you most right now: the fee, the syllabus, the timing or something else?', demo: 'Shall I send you the demo class link?', join: (b) => `Great! A counsellor will take you through the next steps for ${b.name}. The fee is ${rupees(b.price)}. Please pay only on the official page, never to someone's personal number.`, human: 'Sure, I have told a counsellor. They will read this chat before they call, so you won’t have to explain again.', stop: 'Understood, we won’t message you again. All the best with your studies.', exam: 'Which exam are you preparing for, and which class are you in?' },
};
/** Safety comes first: no selling, a person is told, and the national helpline is given. Tele-MANAS is India's government mental health line. */
export const CARE: Record<Lang, string> = {
  hinglish: 'Aapne yeh bataya, achha kiya. Padhai aur courses ki baat abhi rehne dete hain. Please abhi kisi apne se baat karo, ghar mein ya kisi dost se. Tele-MANAS par bhi baat kar sakte ho, 14416, free hai aur 24 ghante chalu hai. Agar abhi khatra lag raha hai to 112 par call karo. Humari team ke ek insaan ko bhi bata diya hai.',
  hi: 'आपने यह बताया, अच्छा किया। पढ़ाई और कोर्स की बात अभी रहने देते हैं। कृपया अभी किसी अपने से बात कीजिए। टेली-मानस पर भी बात कर सकते हैं: 14416, मुफ्त और 24 घंटे चालू। अगर अभी खतरा लग रहा है तो 112 पर कॉल कीजिए। हमारी टीम के एक व्यक्ति को भी बता दिया है।',
  en: 'I’m glad you told me. Let’s leave courses aside for now. Please talk to someone close to you today, at home or a friend. You can also call Tele-MANAS on 14416, free and open 24 hours. If you feel in danger right now, call 112. I have also told a person on our team.',
};

const HOME: Record<Lang, string> = { hinglish: 'Demo class ghar walon ke saath dekho, taaki woh bhi khud dekh sakein.', hi: 'डेमो क्लास घर वालों के साथ देखिए, ताकि वे भी खुद देख सकें।', en: 'Watch the demo class with your parents, so they can judge it themselves.' };
export function replyTo(u: Understood, s: Student, b: Batch, knowsStudent: boolean): string {
  const ask = ASK[s.lang];
  if (u.distress) return CARE[s.lang];
  if (u.stop) return ask.stop;
  if (u.ready) return ask.join(b);
  if (u.wantsHuman && u.reason === 'unsure') return ask.human;
  if (!knowsStudent && u.reason === 'unsure') return ask.exam;
  if (u.reason === 'unsure') return `${ANSWER.unsure[s.lang](b)} ${ask.open}`;
  const second = u.others.find((r) => r !== 'parents');
  const extra = second ? `\n\n${ANSWER[second][s.lang](b)}` : '';
  const home = u.reason !== 'parents' && u.others.includes('parents') ? `\n\n${HOME[s.lang]}` : '';
  return `${ANSWER[u.reason][s.lang](b)}${extra}${home}\n\n${u.wantsHuman ? ask.human : knowsStudent ? ask.demo : ask.exam}`;
}

/** Parents are spoken to more formally than students. */
const formal = (t: string) => ([[/\b(dekh|kar) lo\b/g, '$1 lijiye'], [/sakte ho\b/g, 'sakte hain'], [/decide karo\b/g, 'decide kijiye'], [/\bdekho\b/g, 'dekhiye'], [/\bparkho\b/g, 'parakhiye'], [/pooch kar dekh lijiye, pata/g, 'poochkar dekh lijiye, pata'], [/\bAapke liye\b/g, 'Unke liye'], [/आपके लिए/g, 'उनके लिए']] as const).reduce((s, [re, to]) => s.replace(re, to), t);
const first = (name: string) => name.split(' ')[0];
/** The follow-up nobody had time to write. Students under 18 are not messaged first: it goes to a parent. */
export function followUp(s: Student, b: Batch): { to: 'student' | 'parent'; body: string } {
  const g = s.signals, n = first(s.name);
  const studied = { hinglish: `ne ab tak ${g.hours} ghante free classes dekhi hain${g.tests ? ` aur ${g.tests} test diye hain` : ''}`, hi: `ने अब तक ${g.hours} घंटे मुफ्त क्लास देखी हैं${g.tests ? ` और ${g.tests} टेस्ट दिए हैं` : ''}`, en: `has watched ${g.hours} hours of free classes${g.tests ? ` and taken ${g.tests} test${g.tests > 1 ? 's' : ''}` : ''}` }[s.lang];
  const plain = ANSWER[s.reason][s.lang](b), answer = plain;
  if (s.minor) {
    const p = s.parent ?? 'ji', answer = s.reason === 'parents' ? NOTE[s.lang](b) : formal(plain);
    return { to: 'parent', body: { hinglish: `Namaste ${p}. ${n} ${studied}. ${answer}\n\nKoi sawaal ho to isi par reply kar dijiye. Message band karne ke liye STOP likhein.`, hi: `नमस्ते ${p}। ${n} ${studied}। ${answer}\n\nकोई सवाल हो तो इसी पर जवाब दीजिए। मैसेज बंद करने के लिए STOP लिखें।`, en: `Hello ${p}. ${n} ${studied}. ${answer}\n\nReply here with any question, or STOP to end these messages.` }[s.lang] };
  }
  return { to: 'student', body: { hinglish: `Hi ${n}! Aap${studied.replace(" ne", "ne")}, achhi shuruaat hai. ${answer}\n\nKoi sawaal ho to yahin pooch lo. Message band karne ke liye STOP likho.`, hi: `नमस्ते ${n}! आप${studied.replace(" ने", "ने")}, अच्छी शुरुआत है। ${answer}\n\nकोई सवाल हो तो यहीं पूछिए। मैसेज बंद करने के लिए STOP लिखें।`, en: `Hi ${n}! You ${studied.replace(/^has/, 'have')}, which is a good start. ${answer}\n\nAsk me anything here, or reply STOP to end these messages.` }[s.lang] };
}

/** What a counsellor reads in the ten seconds before a call. */
export function callNote(s: Student, b: Batch): string[] {
  const ask: Record<Reason, string> = {
    fees: 'Ask which part is hard: the total, or paying it at once.', parents: 'Offer to speak to the parent. Do not push the student.', backlog: 'Ask which chapters are pending before you talk about the course.',
    doubts: 'Ask for one doubt they are stuck on today, and solve it.', language: 'Speak in the language they wrote in.', online: 'Ask what went wrong with online study before.',
    timing: 'Ask when school ends and how long the trip home takes.', trust: 'Do not quote ranks. Offer a demo class.', unsure: 'Ask what is stopping them, then listen.',
  };
  return [s.minor ? 'Under 18: a parent should be on the call.' : 'Adult student: speak to them directly.', s.evidence ? `They said “${s.evidence}”.` : 'They have not told us the reason yet.', ask[s.reason], `Suggest ${b.name}, ${rupees(b.price)}, or ${b.instalments} parts of ${part(b)}.`];
}
