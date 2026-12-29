import { drawPoster, fonts } from './poster.ts';
import { useEffect, useRef } from 'react';
import { writeAd } from '../../core/ads.ts';
import type { Reason } from '../../core/types.ts';
import { Link, Page } from './ui.tsx';

function Mini({ reason, lang = 'hinglish' }: { reason: Reason; lang?: 'hinglish' | 'hi' }) {
  const ref = useRef<HTMLCanvasElement>(null), a = writeAd(reason, lang, [])!;
  useEffect(() => { const draw = () => ref.current && drawPoster(ref.current.getContext('2d')!, 480, 600, a); draw(); void fonts().then(draw); }, []);
  return <canvas ref={ref} width={480} height={600} role="img" aria-label={`Example ad: ${a.headline}`} />;
}
export function Welcome({ open, opening, error }: { open: (to: string) => void; opening: boolean; error: string }) {
  useEffect(() => { document.title = 'Dakhila'; }, []);
  return <div className="welcome"><header><span className="brand"><img src="/icon.svg" alt="" width="40" height="40" />Dakhila</span><Link to="/how">How it works</Link></header>
    <main><div><h1>Find out why students don’t join, then answer that</h1><p>Lakhs of students study free and never enrol. Dakhila finds each one’s real reason, writes an honest reply in their language, and turns the most common reasons into ads.</p>
      <div className="row"><button className="btn" disabled={opening} onClick={() => open('/overview')}>{opening ? 'Opening…' : 'Open the demo'}</button><button className="btn quiet" disabled={opening} onClick={() => open('/chat')}>Chat as a student</button></div>{error && <p className="alert" role="alert">{error}</p>}
      <small>A concept by Pranjal, built with Claude with a company like Physics Wallah in mind. Not made for, linked to or approved by PW. Every student, course and result here is made up.</small></div>
      <div className="posters" aria-hidden="true"><Mini reason="backlog" /><Mini reason="fees" /><Mini reason="parents" lang="hi" /></div></main></div>;
}
export function How() {
  const steps = [['Watch', 'A student studies free, opens the fee page or sends a message.'], ['Understand', 'The system finds the worry behind it and keeps the exact words as proof.'], ['Write', 'It picks a course that fits and answers that worry with facts from the course list.'], ['Check', 'Every message passes a list of rules. A person approves each follow-up.'], ['Learn', 'One in four students is left alone, so we can see what follow-ups really add.']];
  return <Page title="How it works" note="In plain words, for someone seeing it for the first time.">
    <ol className="steps">{steps.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
    <div className="two prose"><section><h2>The problem</h2><p>PW’s investor presentation for the first half of 2026–27 was <a href="https://www.multibagg.ai/market-pulse/articles/physicswallah-social-funnel-paid-students-ppt-cmwkqrd0k000g2nmucfz8pjuj" target="_blank" rel="noreferrer">reported</a> to show 5.5 million free-batch students and about 3.4 million paid students. The two are separate counts, so they do not give a conversion rate, but the free group is huge.</p><p>PW already has AI for doubts and answer checking. Its <a href="https://www.foundit.in/job/telecaller-pw-physicswallah-hyderabad-secunderabad-telangana-51495875" target="_blank" rel="noreferrer">job posts</a> show that following up on enquiries is done by people on calls. A person cannot remember why each of thousands of students hesitated. Software can.</p></section>
      <section><h2>Why not just send offers to everyone?</h2><p>A discount does not help a student whose father is unsure, or one who missed half the syllabus. The reason decides the reply. When many students share a reason, that reason becomes the next ad.</p></section>
      <section><h2>The rules it cannot break</h2><p>No promised selections, no “last few seats”, no ranks without proof, no guilt. These follow India’s <a href="https://pib.gov.in/PressReleasePage.aspx?PRID=2073013" target="_blank" rel="noreferrer">2024 guidelines on misleading coaching ads</a>. Students under 18 are never messaged first: a parent who agreed is. STOP means stop.</p><p>If a message suggests a student may be in danger, selling stops at once. The student gets the free Tele-MANAS helpline, and a person is told.</p></section>
      <section><h2>What is real, and what is not</h2><p><b>Real:</b> the server, the database, the reading of messages, the course matching, the rules, the approvals, the posters and films, and the comparison maths.</p><p><b>Made up:</b> all students, courses, fees, ad results and join rates. No WhatsApp message or call goes out, and no ad runs. “Play one day” invents what happens next.</p><p><b>The AI part:</b> this public demo runs on rules, so it costs nothing. With an API key, Claude writes the chat replies and the same rules check them.</p></section>
      <section><h2>What PW would need to use it</h2><p>A feed of free-class activity, the real course list, the WhatsApp Business API and a counsellor login. Start with one exam and one language for a month, and keep the comparison group.</p></section>
      <section><h2>Your data here</h2><p>You get a private copy of the demo, deleted after about a day. Please don’t type real personal details.</p></section></div>
  </Page>;
}
