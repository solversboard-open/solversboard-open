// The boards and texts as plain records, and everything that can be worked out without the page.
export const COLORS = { white: '#ffffff', purple: '#efe8ff', blue: '#e2efff', green: '#e2f6e6', yellow: '#fff4cf', red: '#ffe5e5' };
export const TINTS = { white: ['#ffffff', '#1b1525'], cream: ['#fbf3df', '#2b2417'], yellow: ['#fff8b8', '#221f08'], blue: ['#dcebfb', '#12243a'], green: ['#e0f3e2', '#14301a'], pink: ['#fde6ec', '#3a1420'], grey: ['#e9e9ec', '#1c1c20'], dark: ['#1d1a24', '#f0ecf7'] };
export const FACES = { plain: 'system-ui,"Segoe UI",Roboto,sans-serif', wide: 'Verdana,"DejaVu Sans","Noto Sans",sans-serif', round: '"Comic Sans MS","Comic Neue","Chalkboard SE",Nunito,cursive,sans-serif', book: 'Georgia,"Noto Serif",serif', even: 'Consolas,Menlo,"Roboto Mono","DejaVu Sans Mono",monospace' };
export const SIZES = { small: 92, normal: 122, large: 164, huge: 240 };
export const RANGE = { rate: [0.5, 1.6, 0.9], pitch: [0.5, 1.6, 1], size: [16, 64, 24], line: [1.2, 3, 1.8], letter: [0, 0.3, 0.04], word: [0, 0.8, 0.12], width: [20, 100, 60] };
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), one = (v, l, or) => (l.includes(v) ? v : or), between = (v, [a, b, or]) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or), idOf = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : '');
export const MOST_KEYS = 200;
export const MOST_TEXT = 400000;
export const cleanKey = k => { const id = idOf(k?.id), label = str(k?.label, 60).trim(); return id && label ? { id, label, say: str(k.say, 400).trim(), sym: str(k.sym, 16).trim(), photo: idOf(k.photo), sound: idOf(k.sound), color: one(k.color, Object.keys(COLORS), '') } : null; };
export function clean(r) {
  if (!r || typeof r !== 'object' || !idOf(r.id)) return null; const base = { id: r.id, type: r.type, changed: Number.isFinite(r.changed) ? r.changed : 0 };
  if (r.type === 'group') { const seen = new Set(); return str(r.name, 60).trim() ? { ...base, name: str(r.name, 60).trim(), at: Number.isFinite(r.at) ? r.at : 0, always: r.always === true, color: one(r.color, Object.keys(COLORS), 'white'), keys: (Array.isArray(r.keys) ? r.keys : []).slice(0, MOST_KEYS).map(cleanKey).filter(k => k && !seen.has(k.id) && seen.add(k.id)) } : null; }
  if (r.type === 'text') return str(r.text, MOST_TEXT).trim() ? { ...base, title: str(r.title, 120), text: str(r.text, MOST_TEXT), spot: Number.isInteger(r.spot) && r.spot >= 0 ? r.spot : 0 } : null;
  if (r.type === 'me') { const s = r.read ?? {}; return { ...base, id: 'me', voice: str(r.voice, 200), rate: between(r.rate, RANGE.rate), pitch: between(r.pitch, RANGE.pitch), auto: r.auto !== false, size: one(r.size, Object.keys(SIZES), 'normal'), hold: one(r.hold, ['0', '0.3', '0.6', '1'], '0'), scan: one(r.scan, ['0', '1', '1.5', '2', '3', '5'], '0'), started: r.started === true, read: { face: one(s.face, Object.keys(FACES), 'wide'), tint: one(s.tint, Object.keys(TINTS), 'cream'), mode: one(s.mode, ['all', 'line', 'one'], 'all'), ...Object.fromEntries(['size', 'line', 'letter', 'word', 'width'].map(k => [k, between(s[k], RANGE[k])])) } }; }
  return null;
}
/** What is said or shown: one key alone has its own sentence, several become one line. */
export function sentence(pieces) { if (!pieces.length) return ''; if (pieces.length === 1) return pieces[0].say || pieces[0].label; const s = pieces.map(p => p.label.trim()).filter(Boolean).join(' '); return s[0].toLocaleUpperCase() + s.slice(1); }
/** Parts to say one after another: neighbours without a recording are said together. */
export function parts(pieces) { if (pieces.length === 1) return [pieces[0].sound ? { sound: pieces[0].sound, text: sentence(pieces) } : { text: sentence(pieces) }]; const out = []; for (const p of pieces) if (p.sound) out.push({ sound: p.sound, text: p.label }); else if (out.length && !out.at(-1).sound) out.at(-1).text += ' ' + p.label; else out.push({ text: p.label }); return out; }

/* ---------- reading ---------- */
const cut = (lang, granularity) => { try { return typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(lang, { granularity }) : null; } catch { return null; } }, SHORT = /(?:^|\s|[("“])(?:Mr|Mrs|Ms|Dr|Prof|Rev|St|Jr|Sr|No|Nos|vs|etc|e\.g|i\.e|p|pp|Vol|Fig|approx|\p{Lu})\.\s*$/u;
/** A text as paragraphs of sentences: [[{ text, no }]]. Long sentences stay whole; lines are kept as paragraphs. */
export function sentences(text, lang = 'en') { const by = cut(lang, 'sentence'); let no = 0; return String(text).replace(/\r\n?/g, '\n').split(/\n\s*\n|\n(?=\s*(?:[-•*]|\d+[.)])\s)/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).map(p => { const raw = by ? [...by.segment(p)].map(x => x.segment) : p.match(/[^.!?…]+(?:[.!?…]+["”’)\]]*\s*|$)/g) ?? [p], out = []; for (const s of raw) { if (out.length && SHORT.test(out.at(-1))) out[out.length - 1] += s; else out.push(s); } return out.map(s => s.trim()).filter(Boolean).map(s => ({ text: s, no: no++ })); }); }
/** Pages of a long text, so that also a book opens at once: lists of paragraphs, each about so many letters. */
export function pagesOf(paras, most = 9000) { const out = []; let now = [], n = 0; for (const p of paras) for (let rest = p; rest.length;) { let i = 0; const start = n; while (i < rest.length && (n < most || !now.length && !i)) n += rest[i++].text.length; if (i) now.push(rest.slice(0, i)); rest = rest.slice(i); if (n >= most || (rest.length && n === start)) { out.push(now); now = []; n = 0; } } if (now.length) out.push(now); return out; }
/** Words and what is between them, with their place in the sentence. */
export const wordsOf = s => [...s.matchAll(/\S+/g)].map(m => ({ text: m[0], at: m.index }));
export const titleOf = (text, most = 60) => { const l = text.trim().split('\n')[0].trim(); return l.length <= most ? l : l.slice(0, most).replace(/\s+\S*$/, '') + '…'; };
export const timeFor = (text, perMinute) => Math.max(1, Math.round(text.trim().split(/\s+/).length / perMinute));

/* ---------- one-button mode ---------- */
/** rows: how many things stand in each row. Rows light up one after another; a press chooses the row, then its things light up; after two rounds without a press the rows go on. */
export class Scan {
  constructor(rows) { this.set(rows); }
  set(rows) { this.rows = rows; this.row = 0; this.item = -1; this.round = 0; return this; }
  next() { if (!this.rows.length) return; if (this.item < 0) { this.row = (this.row + 1) % this.rows.length; return; } if (++this.item >= this.rows[this.row]) { this.item = 0; if (++this.round >= 2) { this.item = -1; this.round = 0; } } }
  /** Returns [row, item] when something was chosen. */
  press() { if (!this.rows.length) return null; if (this.item < 0) { if (this.rows[this.row] === 1) return [this.row, 0]; this.item = 0; this.round = 0; return null; } const hit = [this.row, this.item]; this.item = -1; this.round = 0; return hit; }
}

/* ---------- recorded sound ---------- */
/** Cuts silence off both ends and makes it as loud as the others. */
export function trim(x, rate) { let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); if (top < 0.004) return null; const step = Math.round(rate / 100), quiet = Math.max(0.006, top * 0.06), loud = i => { let m = 0; for (let j = i; j < Math.min(x.length, i + step); j++) m = Math.max(m, Math.abs(x[j])); return m > quiet; }; let a = 0, b = x.length; while (a < b && !loud(a)) a += step; while (b > a && !loud(Math.max(a, b - step))) b -= step; a = Math.max(0, a - step * 6); b = Math.min(x.length, b + step * 14); const k = Math.min(8, 0.85 / top); return x.slice(a, b).map(v => v * k); }
/** A plain WAV file, 16 bit, one channel: every browser can play it. */
export function wav(x, rate) { const d = new DataView(new ArrayBuffer(44 + x.length * 2)), w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, x.length * 2, true); x.forEach((v, i) => d.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true)); return new Uint8Array(d.buffer); }
