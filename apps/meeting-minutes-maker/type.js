// Helpers for page layouts: words that are measured once, and colours that can be read. (menu-maker still has its own older copy.)
const SOLO = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
const parts = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** A colour k of the way from a to b. */
export const mix = (a, b, k) => { const [p, q] = [parts(a), parts(b)]; return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const light = c => { const [r, g, b] = parts(c).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** How well two colours can be told apart, 1 to 21. */
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The colour, made darker or lighter until it can be read on `on`. */
export const readable = (c, on) => { const to = light(on) > 0.4 ? '#000000' : '#ffffff'; let k = 0, out = c; while (contrast(out, on) < 4.6 && k < 1) out = mix(c, to, (k += 0.06)); return out; };

/** Measures words and remembers them, which makes trying many sizes fast. */
export class Type {
  constructor(paper) { this.paper = paper; this.widths = new Map(); this.cut = false; }
  wide(s, face = false) { const k = face + '|' + s; let w = this.widths.get(k); if (w === undefined) { w = this.paper.width(s, 1, face); if (this.widths.size > 60000) this.widths.clear(); this.widths.set(k, w); } return w; }
  /** Text in lines no wider than room; words that are too wide are cut, and `cut` says so. */
  lines(text, room, size, face = false) {
    const out = [], gap = this.wide(' ', face) * size; for (const para of text.split('\n')) { let line = '', w = 0; for (const [word, glued] of para.split(' ').filter(Boolean).flatMap(x => (SOLO.test(x) ? [...x].map((c, i) => [c, i > 0]) : [[x, false]]))) { let x = word, n = this.wide(x, face) * size; const g = line && !glued ? gap : 0; if (w + g + n <= room + 0.01) { line += (g ? ' ' : '') + x; w += g + n; continue; } if (line) out.push(line); while (n > room + 0.01 && [...x].length > 1) { if (!SOLO.test(x)) this.cut = true; const c = [...x]; let k = 1, u = this.wide(c[0], face) * size; while (k < c.length - 1 && u + this.wide(c[k], face) * size <= room) u += this.wide(c[k++], face) * size; out.push(c.slice(0, k).join('')); x = c.slice(k).join(''); n = this.wide(x, face) * size; } line = x; w = n; } if (line) out.push(line); } return out;
  }
}
