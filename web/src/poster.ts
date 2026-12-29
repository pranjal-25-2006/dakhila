import type { Ad, Reason } from '../../core/types.ts';

/** Draws the ads: a poster, and a 15-second film. Everything is drawn in code, so there is no stock art to license. */
type C = CanvasRenderingContext2D;
export const LOOK = {
  vermilion: { ground: '#d9381e', deep: '#a82411', light: '#ffc233', paper: '#fff3dc', ink: '#2a0d06' },
  peacock: { ground: '#0b6e6e', deep: '#074a4c', light: '#ffc233', paper: '#f3fbf4', ink: '#062a2b' },
  marigold: { ground: '#ffb81f', deep: '#ef8f0c', light: '#d9381e', paper: '#fffaf0', ink: '#2f1704' },
} as const;
type Look = (typeof LOOK)[keyof typeof LOOK];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - (1 - clamp(x)) ** 3;
const box = (c: C, x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const disc = (c: C, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const shape = (c: C, fill: string, pts: number[]) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };

function student(c: C, x: number, y: number, s: number, l: Look, shirt: string) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = shirt; c.beginPath(); c.moveTo(-88, 150); c.bezierCurveTo(-88, 62, -52, 50, 0, 50); c.bezierCurveTo(52, 50, 88, 62, 88, 150); c.fill();
  box(c, -17, 22, 34, 44, 14, '#a9643c'); disc(c, 0, -12, 46, '#c07a4c');
  c.fillStyle = l.ink; c.beginPath(); c.arc(0, -18, 50, Math.PI * 0.97, Math.PI * 2.03); c.bezierCurveTo(34, -34, 8, -44, -20, -30); c.bezierCurveTo(-34, -24, -44, -20, -50, -10); c.fill();
  disc(c, -16, -8, 4.5, l.ink); disc(c, 18, -8, 4.5, l.ink);
  c.strokeStyle = l.ink; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(1, 6, 13, 0.35, 2.6); c.stroke();
  c.restore();
}
/** One picture per reason, drawn in a 400 by 400 space. p runs from 0 to 1 and moves it. */
const PICTURE: Record<Reason, (c: C, l: Look, p: number) => void> = {
  fees(c, l, p) { // a note that comes apart into three equal parts
    const gap = 26 * ease(p * 1.6);
    for (let i = 0; i < 3; i++) { c.save(); c.translate(200 + (i - 1) * (112 + gap), 210 + (i - 1) * -10 * ease(p)); c.rotate((i - 1) * 0.09 * ease(p)); box(c, -52, -92, 112, 196, 6, l.deep); box(c, -56, -98, 112, 196, 6, l.paper); c.strokeStyle = l.light; c.lineWidth = 5; c.strokeRect(-42, -84, 84, 168); disc(c, 0, 0, 32, l.light); c.fillStyle = l.paper; c.font = '800 44px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 0, 4); c.restore(); }
  },
  backlog(c, l, p) { // a stack of books that gets shorter until the student shows
    student(c, 200, 236, 1.05, l, l.light);
    const left = 7 - Math.round(4 * ease(p)), shade = [l.paper, l.light, l.deep, l.ink];
    for (let i = 0; i < left; i++) { const y = 356 - i * 38, w = 270 - (i % 3) * 22, x = 200 - w / 2 + ((i % 2) * 18 - 9); box(c, x, y, w, 34, 5, shade[i % 4]); box(c, x + w - 34, y + 5, 30, 24, 2, i % 4 === 0 ? l.light : l.paper); }
  },
  parents(c, l, p) { // two people, one pair of earphones, one screen
    student(c, 128, 190, 1.12, l, l.deep); student(c, 278, 214, 0.94, l, l.light);
    c.strokeStyle = l.ink; c.lineWidth = 9; c.beginPath(); c.moveTo(106, 197); c.quadraticCurveTo(128, 187, 150, 197); c.stroke();
    c.strokeStyle = l.paper; c.lineWidth = 5; c.beginPath(); c.moveTo(172, 182); c.bezierCurveTo(186, 300, 196, 320, 200, 340); c.moveTo(240, 206); c.bezierCurveTo(226, 290, 208, 310, 200, 340); c.stroke(); disc(c, 174, 180, 9, l.paper); disc(c, 238, 204, 9, l.paper);
    box(c, 86, 312, 228, 78, 10, l.ink); box(c, 96, 320, 208, 62, 5, l.paper); shape(c, l.light, [188, 334, 188, 368, 188 + 28, 351]); box(c, 104, 372, 190 * clamp(p), 5, 2, l.light);
  },
  doubts(c, l, p) { // a desk lamp and the page it lights
    const on = p < 0.92; if (on) { c.globalAlpha = 0.35; shape(c, l.light, [226, 118, 300, 160, 372, 372, 60, 372]); c.globalAlpha = 1; }
    box(c, 40, 366, 320, 16, 6, l.ink); c.strokeStyle = l.ink; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); c.moveTo(332, 366); c.lineTo(348, 220); c.lineTo(276, 96); c.stroke(); box(c, 296, 352, 78, 16, 8, l.ink);
    shape(c, l.paper, [250, 70, 312, 106, 318, 166, 214, 112]); disc(c, 262, 140, 17, on ? l.light : l.deep);
    c.save(); c.translate(160, 318); c.transform(1, 0, -0.3, 0.6, 0, 0); box(c, -96, -74, 200, 150, 5, l.paper); for (let i = 0; i < 4; i++) box(c, -76, -52 + i * 32, 158 * clamp(p * 4.5 - i), 9, 4, i === 3 ? l.light : l.ink); c.restore();
  },
  language(c, l, p) { // one board, two scripts
    box(c, 40, 78, 330, 236, 8, l.deep); box(c, 32, 70, 330, 236, 8, l.ink); box(c, 46, 84, 302, 208, 4, l.paper); box(c, 195, 84, 5, 208, 0, l.light);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = l.ink; c.font = '800 126px "Baloo 2"'; c.globalAlpha = ease(p * 2.5); c.fillText('अ', 121, 196); c.globalAlpha = ease(p * 2.5 - 0.8); c.fillStyle = l.light === '#d9381e' ? l.light : l.ground; c.fillText('A', 274, 200); c.globalAlpha = 1;
    shape(c, l.ink, [96, 306, 116, 306, 88, 392, 68, 392]); shape(c, l.ink, [280, 306, 300, 306, 328, 392, 308, 392]);
  },
  online(c, l, p) { // the phone goes in the drawer
    const e = ease(p * 1.4); box(c, 46, 176, 308, 200, 8, l.deep); box(c, 62, 192, 276, 78, 4, l.ink);
    c.save(); c.translate(200, 128 + 92 * e); c.rotate(-0.12 * (1 - e)); box(c, -42, -80, 84, 150, 12, l.ink); box(c, -35, -68, 70, 126, 5, l.light); disc(c, 0, -6, 16, l.paper); c.restore();
    box(c, 62, 232, 276, 60, 4, l.paper); box(c, 170, 254, 60, 12, 6, l.ink); box(c, 62, 302, 276, 60, 4, l.paper); box(c, 170, 324, 60, 12, 6, l.ink);
  },
  timing(c, l, p) { // a clock that stops at five
    disc(c, 208, 218, 150, l.deep); disc(c, 200, 210, 150, l.ink); disc(c, 200, 210, 130, l.paper);
    for (let i = 0; i < 12; i++) { c.save(); c.translate(200, 210); c.rotate(i * Math.PI / 6); box(c, -5, -120, 10, i % 3 ? 15 : 26, 3, i === 5 ? l.light : l.ink); c.restore(); }
    const hour = 2 + 3 * ease(p); for (const [turn, len, w, col] of [[(hour / 12), 66, 15, l.ink], [hour % 1, 98, 9, l.light]] as const) { c.save(); c.translate(200, 210); c.rotate(turn * Math.PI * 2); box(c, -w / 2, -len, w, len + 14, w / 2, col); c.restore(); } disc(c, 200, 210, 13, l.ink);
  },
  trust(c, l, p) { // one plain poster on a loud wall
    const cols = [l.light, l.deep, l.paper, l.ink]; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { c.save(); c.translate(62 + x * 92, 78 + y * 122); c.rotate(((x * 7 + y * 5) % 5 - 2) * 0.03); c.globalAlpha = 1 - 0.55 * ease(p); box(c, -40, -54, 80, 108, 2, cols[(x + y * 3) % 4]); shape(c, cols[(x + y * 3 + 1) % 4], [0, -38, 11, -12, 36, -10, 16, 6, 24, 32, 0, 17, -24, 32, -16, 6, -36, -10, -11, -12]); c.restore(); }
    const s = 0.9 + 0.12 * ease(p); c.save(); c.translate(200, 204); c.scale(s, s); box(c, -82, -112, 176, 236, 4, l.ink); box(c, -88, -118, 176, 236, 4, l.paper); box(c, -58, -10, 116, 12, 6, l.ink); box(c, -36, 16, 72, 12, 6, l.ink); shape(c, l.light, [-18, -82, -18, -38, 20, -60]); c.restore();
  },
  unsure(c, l) { student(c, 200, 210, 1.3, l, l.light); },
};

function lines(c: C, text: string, max: number) { const out: string[] = []; for (const w of text.split(' ')) { const last = out[out.length - 1]; if (last !== undefined && c.measureText(last + ' ' + w).width <= max) out[out.length - 1] = last + ' ' + w; else out.push(w); } return out; }
/** Sets text as large as fits the box, and returns where it ended. */
function set(c: C, text: string, x: number, y: number, w: number, h: number, size: number, weight: number, fill: string, align: 'left' | 'center' = 'left', leading = 1.08) {
  let s = size, rows: string[] = [];
  for (; s > 12; s -= 2) { c.font = `${weight} ${s}px "Baloo 2"`; rows = lines(c, text, w); if (rows.length * s * leading <= h && rows.every((r) => c.measureText(r).width <= w)) break; }
  c.fillStyle = fill; c.textAlign = align; c.textBaseline = 'alphabetic'; rows.forEach((r, i) => c.fillText(r, align === 'left' ? x : x + w / 2, y + s * 0.86 + i * s * leading)); return y + rows.length * s * leading;
}
function rays(c: C, w: number, h: number, l: Look, cx: number, cy: number, turn: number) { c.save(); c.globalAlpha = 0.5; c.fillStyle = l.deep; for (let i = 0; i < 16; i++) { const a = turn + i * Math.PI / 8, R = w + h; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a + 0.19) * R, cy + Math.sin(a + 0.19) * R); c.fill(); } c.restore(); }
function picture(c: C, a: Pick<Ad, 'reason'>, l: Look, x: number, y: number, size: number, p: number) { c.save(); c.translate(x, y); c.scale(size / 400, size / 400); PICTURE[a.reason](c, l, p); c.restore(); }
function button(c: C, text: string, w: number, y: number, h: number, l: Look, scale = 1) { c.save(); c.translate(w / 2, y + h / 2); c.scale(scale, scale); c.font = `700 ${h * 0.4}px "Baloo 2"`; const bw = Math.min(w * 0.86, c.measureText(text).width + h); box(c, -bw / 2, -h / 2, bw, h, h / 2, l.ink); set(c, text, -bw / 2 + h * 0.3, -h * 0.25, bw - h * 0.6, h * 0.5, h * 0.4, 700, l.paper, 'center'); c.restore(); }

export function drawPoster(c: C, w: number, h: number, a: Pick<Ad, 'reason' | 'look' | 'headline' | 'sub' | 'cta'>) {
  const l = LOOK[a.look], m = w * 0.045; c.clearRect(0, 0, w, h); box(c, 0, 0, w, h, 0, l.ground);
  const size = h * 0.49, py = h * 0.315; rays(c, w, h, l, w / 2, py + size / 2, 0.1);
  c.strokeStyle = l.paper; c.lineWidth = w * 0.009; c.strokeRect(m, m, w - m * 2, h - m * 2);
  set(c, a.headline, m * 2, h * 0.075, w - m * 4, h * 0.24, w * 0.18, 800, l.paper === '#fffaf0' ? l.ink : l.paper, 'center', 0.98);
  picture(c, a, l, (w - size) / 2, py, size, 0.62);
  box(c, 0, h * 0.8, w, h * 0.2, 0, l.paper); set(c, a.sub, m * 1.5, h * 0.815, w - m * 3, h * 0.07, w * 0.06, 600, l.ink, 'center', 1.2); button(c, a.cta, w, h * 0.895, h * 0.08, l);
}
export const length = (a: Pick<Ad, 'scenes'>) => a.scenes.reduce((n, s) => n + s.seconds, 0);
const NEXT = { vermilion: ['vermilion', 'marigold', 'peacock', 'vermilion'], peacock: ['peacock', 'vermilion', 'marigold', 'peacock'], marigold: ['marigold', 'peacock', 'vermilion', 'marigold'] } as const;
/** One frame of the film at t seconds. */
export function drawFilm(c: C, w: number, h: number, a: Ad, t: number) {
  let i = 0, start = 0; while (i < a.scenes.length - 1 && t >= start + a.scenes[i].seconds) start += a.scenes[i++].seconds;
  const s = a.scenes[i], inside = t - start, p = clamp(inside / s.seconds), l = LOOK[NEXT[a.look][i % 4]], light = l.paper === '#fffaf0' ? l.ink : l.paper, last = i === a.scenes.length - 1, total = length(a);
  box(c, 0, 0, w, h, 0, l.ground); const size = w * (0.86 + 0.05 * p), py = h * 0.4; rays(c, w, h, l, w / 2, py + size / 2, 0.1 + t * 0.05);
  picture(c, a, l, (w - size) / 2, py, size, clamp((i + p) / a.scenes.length));
  const all = s.say.split(' '), shown = Math.ceil(all.length * clamp(inside / 1.3 + 0.15));
  // Measure the whole line first so words do not jump as they appear.
  c.save(); let fs = w * 0.135, rows: string[] = []; for (; fs > 14; fs -= 2) { c.font = `800 ${fs}px "Baloo 2"`; rows = lines(c, s.say, w * 0.86); if (rows.length * fs <= h * 0.27 && rows.every((r) => c.measureText(r).width <= w * 0.86)) break; }
  c.fillStyle = light; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let n = 0; rows.forEach((r, k) => { const rowWords = r.split(' '), vis = rowWords.slice(0, Math.max(0, shown - n)).join(' '); c.fillText(vis, (w - c.measureText(r).width) / 2, h * 0.1 + fs * 0.86 + k * fs); n += rowWords.length; }); c.restore();
  if (last) { box(c, 0, h * 0.86, w, h * 0.14, 0, l.paper); button(c, a.cta, w, h * 0.894, h * 0.072, l, 0.9 + 0.1 * ease(inside * 2)); }
  const wipe = 1 - ease(inside / 0.45); if (i && wipe > 0) box(c, 0, 0, w, h * wipe, 0, LOOK[NEXT[a.look][(i - 1) % 4]].ground);
  a.scenes.forEach((x, k) => { const g = w * 0.015, bw = (w - g * (a.scenes.length + 1)) / a.scenes.length, bx = g + k * (bw + g); c.globalAlpha = 0.35; box(c, bx, h * 0.025, bw, h * 0.006, 4, light); c.globalAlpha = 1; box(c, bx, h * 0.025, bw * (k < i ? 1 : k === i ? p : 0), h * 0.006, 4, light); });
  return { scene: i, done: t >= total };
}
export const fonts = () => Promise.all(['800 40px "Baloo 2"', '700 40px "Baloo 2"', '600 40px "Baloo 2"'].flatMap((f) => [document.fonts.load(f, 'A₹'), document.fonts.load(f, 'अ')]));
const save = (blob: Blob, name: string) => { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
const file = (a: Ad) => `dakhila-${a.reason}-${a.lang}`;
export async function downloadPoster(a: Ad) { await fonts(); const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; drawPoster(cv.getContext('2d')!, 1080, 1350, a); const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')); if (!blob) throw new Error('Your browser could not make the picture.'); save(blob, file(a) + '.png'); }
/** Records the film in real time, so it takes as long as the film. */
export async function downloadFilm(a: Ad, progress: (p: number) => void) {
  if (typeof MediaRecorder === 'undefined') throw new Error('This browser cannot record video. Try Chrome.');
  await fonts(); const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1280; const c = cv.getContext('2d')!; drawFilm(c, 720, 1280, a, 0);
  const type = ['video/mp4;codecs=avc1.640020', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 }), parts: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data); const stopped = new Promise<void>((r) => (rec.onstop = () => r())); rec.start(500);
  const began = performance.now(), total = length(a);
  await new Promise<void>((done) => { const timer = setInterval(() => { const t = (performance.now() - began) / 1000; drawFilm(c, 720, 1280, a, Math.min(t, total)); progress(clamp(t / total)); if (t >= total + 0.2) { clearInterval(timer); done(); } }, 33); });
  rec.stop(); await stopped; save(new Blob(parts, { type: rec.mimeType }), `${file(a)}.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`);
}
