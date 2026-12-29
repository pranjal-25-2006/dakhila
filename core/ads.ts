import type { Ad, Lang, Reason, Scene } from './types.ts';

type Copy = { headline: string; sub: string; scenes: [string, string][]; caption: string; cta: string };
type Angle = { angle: string; look: Ad['look']; copy: Partial<Record<Lang, Copy>> & { hinglish: Copy } };

/** Two ideas per reason. The first talks as the student, the second shows how it works. */
const ANGLES: Partial<Record<Reason, Angle[]>> = {
  fees: [
    { angle: 'Say the price out loud', look: 'marigold', copy: {
      hinglish: { headline: 'Fee chhupani kyun?', sub: 'Poori fee pehle dekho. Parts mein do.', cta: 'Fee aur demo dekho', caption: 'Koi "DM for price" nahi. Fee page par likhi hai, aur parts mein de sakte ho. Pehle demo class dekho.', scenes: [['“Fee kitni hai?” Reply: “DM karo.”', 'Student looks at a phone, tired of waiting'], ['Yahan fee page par hi likhi hai.', 'A hand turns a price board to face the camera'], ['Ek saath nahi, parts mein.', 'One note torn into three equal pieces'], ['Pehle free demo. Phir decide karo.', 'Student presses play on a laptop']] },
      hi: { headline: 'फीस छुपानी क्यों?', sub: 'पूरी फीस पहले देखिए। किस्तों में दीजिए।', cta: 'फीस और डेमो देखें', caption: 'फीस पेज पर साफ लिखी है और किस्तों में दे सकते हैं। पहले डेमो क्लास देखिए।', scenes: [['“फीस कितनी है?” जवाब: “DM करो।”', 'Student looks at a phone, tired of waiting'], ['यहाँ फीस पेज पर ही लिखी है।', 'A hand turns a price board to face the camera'], ['एक साथ नहीं, किस्तों में।', 'One note torn into three equal pieces'], ['पहले मुफ्त डेमो। फिर तय करो।', 'Student presses play on a laptop']] },
      en: { headline: 'Why hide the fee?', sub: 'See the full fee first. Pay it in parts.', cta: 'See fee and demo', caption: 'No “DM for price”. The fee is on the page and you can pay in parts. Watch a demo class first.', scenes: [['“What’s the fee?” “DM us.”', 'Student looks at a phone, tired of waiting'], ['Here, it’s written on the page.', 'A hand turns a price board to face the camera'], ['Not all at once. In parts.', 'One note torn into three equal pieces'], ['Free demo first. Then decide.', 'Student presses play on a laptop']] } } },
    { angle: 'The family budget talk', look: 'vermilion', copy: { hinglish: { headline: 'Budget mein padhai', sub: 'Fee ek saath nahi, parts mein.', cta: 'Parts mein fee dekho', caption: 'Har ghar ka budget alag hota hai. Isliye fee parts mein hai aur demo free hai.', scenes: [['Papa diary mein mahine ka hisaab likh rahe hain.', 'Kitchen table, diary, evening light'], ['“Coaching ki fee ek saath?”', 'Pen stops above the page'], ['“Nahi papa, parts mein.”', 'Student shows the phone'], ['Diary mein ek chhoti line judti hai.', 'Close-up of the new line']] } } },
  ],
  backlog: [
    { angle: 'Monday, chapter one', look: 'vermilion', copy: {
      hinglish: { headline: 'Late ho? Shuru karo.', sub: 'Chhute chapters ka 6 hafte ka plan.', cta: 'Apna plan dekho', caption: 'Syllabus peeche hai to pehle list banao. Chhe hafte ka catch-up plan class ke saath chalta hai.', scenes: [['“Aadha syllabus chhut gaya.”', 'A tall stack of books, a student behind it'], ['Pehle bas list banao.', 'Pen ticks chapters on paper'], ['Har hafte do purane chapter.', 'The stack gets shorter, book by book'], ['Class bhi, catch-up bhi.', 'Student’s face is now visible']] },
      hi: { headline: 'देर हुई? शुरू करो।', sub: 'छूटे चैप्टर का 6 हफ्ते का प्लान।', cta: 'अपना प्लान देखें', caption: 'सिलेबस पीछे है तो पहले लिस्ट बनाइए। छह हफ्ते का प्लान क्लास के साथ चलता है।', scenes: [['“आधा सिलेबस छूट गया।”', 'A tall stack of books, a student behind it'], ['पहले बस लिस्ट बनाओ।', 'Pen ticks chapters on paper'], ['हर हफ्ते दो पुराने चैप्टर।', 'The stack gets shorter, book by book'], ['क्लास भी, कैच-अप भी।', 'Student’s face is now visible']] },
      en: { headline: 'Late? Start anyway.', sub: 'A six-week plan for missed chapters.', cta: 'See your plan', caption: 'Behind on the syllabus? Make the list first. The six-week catch-up plan runs alongside class.', scenes: [['“I missed half the syllabus.”', 'A tall stack of books, a student behind it'], ['First, just make the list.', 'Pen ticks chapters on paper'], ['Two old chapters a week.', 'The stack gets shorter, book by book'], ['Class and catch-up together.', 'Student’s face is now visible']] } } },
    { angle: 'What six weeks look like', look: 'peacock', copy: { hinglish: { headline: '6 hafte, 12 chapter', sub: 'Class ke saath purana syllabus bhi.', cta: 'Plan samjho', caption: 'Hafte mein do purane chapter. Plan demo ke saath dekh sakte ho.', scenes: [['Yeh hai ek khaali calendar.', 'Wall calendar, six empty rows'], ['Har row mein do chapter.', 'Rows fill with chapter names'], ['Sunday ko chhota test.', 'A small tick on each Sunday'], ['Chhe hafte baad, class ke barabar.', 'Full calendar, student closes the pen']] } } },
  ],
  parents: [
    { angle: 'Bring your parents', look: 'peacock', copy: {
      hinglish: { headline: 'Papa ko bhi bulao', sub: 'Demo class ghar walon ke saath dekho.', cta: 'Saath mein demo dekho', caption: 'Bada decision hai, akele kyun lena? Fee, timing aur syllabus ek page par. Demo class saath mein dekho.', scenes: [['“Papa, ek class dekhoge mere saath?”', 'Student holds out one earphone'], ['Fee, timing, syllabus. Sab ek page par.', 'A single sheet on the table'], ['Papa sawaal poochte hain, teacher jawab dete hain.', 'Father leans in to the screen'], ['Decision ghar ka hai.', 'Both smile at the same screen']] },
      hi: { headline: 'पापा को भी बुलाओ', sub: 'डेमो क्लास घर वालों के साथ देखो।', cta: 'साथ में डेमो देखें', caption: 'बड़ा फैसला है, अकेले क्यों लेना? फीस, समय और सिलेबस एक पेज पर।', scenes: [['“पापा, एक क्लास देखोगे मेरे साथ?”', 'Student holds out one earphone'], ['फीस, समय, सिलेबस। सब एक पेज पर।', 'A single sheet on the table'], ['पापा सवाल पूछते हैं।', 'Father leans in to the screen'], ['फैसला घर का है।', 'Both smile at the same screen']] } } },
    { angle: 'Questions a parent asks', look: 'marigold', copy: { hinglish: { headline: 'Papa ke 3 sawaal', sub: 'Aur unke seedhe jawab.', cta: 'Jawab dekho', caption: 'Kitni fee, kitne baje, kaun padhayega. Teeno jawab ek page par.', scenes: [['Sawaal ek: fee kitni hai?', 'Father raises one finger'], ['Sawaal do: class kitne baje?', 'Father raises two fingers'], ['Sawaal teen: doubt kaun lega?', 'Father raises three fingers'], ['Teeno jawab ek page par.', 'Student hands over the page']] } } },
  ],
  doubts: [
    { angle: 'The doubt at 11 pm', look: 'peacock', copy: { hinglish: { headline: 'Doubt raat 11 baje?', sub: 'Poocho. Kal tak mat ruko.', cta: 'Ek doubt pooch kar dekho', caption: 'Demo mein apna asli doubt poocho aur jawab khud parkho.', scenes: [['Raat ke gyarah. Ek sawaal atka hua.', 'Desk lamp, one crossed-out page'], ['Photo kheecho, bhej do.', 'Phone camera over the notebook'], ['Jawab step by step aata hai.', 'Steps appear line by line'], ['Ab so jao.', 'The lamp goes off']] } } },
    { angle: 'Ask in front of nobody', look: 'marigold', copy: { hinglish: { headline: 'Sharm kaisi?', sub: 'Chhota doubt bhi poora doubt hai.', cta: 'Demo mein poocho', caption: 'Class mein haath uthane mein sharm aati hai? Yahan likh kar poocho.', scenes: [['Poori class chup hai.', 'Rows of students, one half-raised hand'], ['“Yeh toh basic hai, kaise poochoon?”', 'The hand goes down'], ['Likh kar poocho. Koi nahi dekh raha.', 'Typing on a phone'], ['Doubt gaya. Sharm bhi.', 'Student nods']] } } },
  ],
  language: [
    { angle: 'Think in Hindi, write in English', look: 'vermilion', copy: {
      hinglish: { headline: 'Hindi mein samjho', sub: 'Terms dono bhasha mein.', cta: 'Demo class dekho', caption: 'Concept Hindi mein, exam ke terms English mein bhi. Demo dekh kar check karo.', scenes: [['“Teacher ne kya bola?”', 'Student pauses a video, confused'], ['Wahi concept, apni bhasha mein.', 'Board writing switches script'], ['Har term Hindi aur English dono mein.', 'Two columns on the board'], ['Ab sawaal samajh aaya.', 'Student writes without stopping']] },
      hi: { headline: 'हिंदी में समझो', sub: 'ज़रूरी शब्द दोनों भाषाओं में।', cta: 'डेमो क्लास देखें', caption: 'कॉन्सेप्ट हिंदी में, परीक्षा के शब्द इंग्लिश में भी।', scenes: [['“टीचर ने क्या बोला?”', 'Student pauses a video, confused'], ['वही कॉन्सेप्ट, अपनी भाषा में।', 'Board writing switches script'], ['हर शब्द दोनों भाषाओं में।', 'Two columns on the board'], ['अब सवाल समझ आया।', 'Student writes without stopping']] } } },
  ],
  online: [
    { angle: 'The phone in the drawer', look: 'marigold', copy: { hinglish: { headline: 'Online mein focus?', sub: 'Fixed time. Fixed jagah. Roz.', cta: 'Demo try karo', caption: 'Online tab chalta hai jab time fix ho. Class miss ho to recording hai.', scenes: [['“Online padhai? Reels khul jaati hain.”', 'Thumb hovering over a phone'], ['Class ka time fix hai.', 'Wall clock at five'], ['Phone drawer mein, laptop par class.', 'Drawer closes'], ['Miss hui? Raat ko recording.', 'Replay button']] } } },
  ],
  timing: [
    { angle: 'School bus to class', look: 'peacock', copy: { hinglish: { headline: 'School ke baad, 5 baje', sub: 'Khaana khao, phir class.', cta: 'Timing dekho', caption: 'Live class shaam ko hai. School late ho to recording usi raat.', scenes: [['Do baje school khatam.', 'School bus door opens'], ['Teen baje khaana aur neend.', 'Plate, then a pillow'], ['Paanch baje class.', 'Laptop opens'], ['Bus late? Recording hai.', 'Replay button']] } } },
  ],
  trust: [
    { angle: 'No promises', look: 'vermilion', copy: { hinglish: { headline: 'Hum promise nahi karte', sub: 'Demo dekho. Khud parkho.', cta: 'Demo class dekho', caption: 'Selection ka promise koi imaandaari se nahi kar sakta. Padhai ka tareeka dekh lo, phir decide karo.', scenes: [['Har poster par bade bade promise.', 'A wall covered with coaching posters'], ['Ek poster khaali hai.', 'One plain poster in the middle'], ['Us par likha hai: demo dekho.', 'Camera moves closer'], ['Decide aap karo.', 'Student walks in frame']] } } },
  ],
};

export const adReasons = Object.keys(ANGLES) as Reason[];
export const anglesFor = (reason: Reason, lang: Lang) => (ANGLES[reason] ?? []).filter((a) => a.copy[lang]).map((a) => a.angle);
export const langsFor = (reason: Reason) => (['hinglish', 'hi', 'en'] as Lang[]).filter((l) => (ANGLES[reason] ?? []).some((a) => a.copy[l]));

/** Writes the next ad for a reason, choosing an idea that has not been used in this language yet. */
export function writeAd(reason: Reason, lang: Lang, used: string[]): Pick<Ad, 'reason' | 'angle' | 'lang' | 'headline' | 'sub' | 'scenes' | 'caption' | 'cta' | 'look'> | null {
  const options = (ANGLES[reason] ?? []).filter((a) => a.copy[lang]);
  const pick = options.find((a) => !used.includes(a.angle));
  if (!pick) return null;
  const c = pick.copy[lang]!;
  const scenes: Scene[] = c.scenes.map(([say, show], i) => ({ say, show, seconds: i === 3 ? 3 : 4 }));
  return { reason, angle: pick.angle, lang, look: pick.look, headline: c.headline, sub: c.sub, scenes, caption: c.caption, cta: c.cta };
}
export const adText = (a: Pick<Ad, 'headline' | 'sub' | 'scenes' | 'caption' | 'cta'>) => [a.headline, a.sub, ...a.scenes.map((s) => s.say), a.caption, a.cta].join('\n');
