// Handwriting sheets: guide lines, an example, letters to trace and empty lines.
import { Paper } from './paper.js';
export const MM = 72 / 25.4;
export const INK = '#1b1330';
export const COLORS = { grey: ['#c9c9d1', '#8e8e9b'], blue: ['#b5cdea', '#6a9bd3'], purple: ['#d3c5f3', '#9b7fe0'], green: ['#b5dcc4', '#5faf82'], black: ['#7a7a85', '#1f1f27'] };
/** Name, date and title at the top of a page. Returns where the sheet may start. */
export function heading(paper, { title, name, words, score }, M) { const W = paper.sizes.at(-1)[0]; let y = M; if (title) { let size = 16; while (size > 9 && paper.width(title, size, true) > W - M * 2) size -= 1; const l = paper.wrap(title, W - M * 2, size, true)[0]; y += size; paper.text(l, M, y, { size, bold: true, color: INK }); y += 8; } if (name || score) { y += 12; const list = [...(name ? [[words.name, 0.6], [words.date, 0.4]] : [])], room = W - M * 2 - (score ? 80 : 0); let x = M; for (const [s, part] of list) { const w = room * part - 12, t = paper.text(s, x, y, { size: 10, color: INK }); paper.box(x + t + 5, y + 2, Math.max(10, w - t - 5), 0.6, '#77727f'); x += room * part; } if (score) paper.text(score, W - M, y, { size: 11, bold: true, color: INK, align: 'right' }); y += 10; } return y + (title || name || score ? 8 : 0); }
const dashes = (paper, x, y, w, color) => { let d = ''; for (let a = x; a < x + w - 1; a += 7) d += `M${a.toFixed(1)} ${y.toFixed(2)}L${Math.min(x + w, a + 3.6).toFixed(1)} ${y.toFixed(2)}`; paper.path(d, color, { line: 0.6 }); };
/** One line to write on. guide: 'four', 'three', 'two', 'one' or 'none'. y is the writing line. */
export function guides(paper, guide, [light, dark], x, y, w, up, mid, down) { if (guide === 'none') return; paper.box(x, y - 0.4, w, 0.8, dark); if (guide === 'one') return; if (guide === 'two') { paper.box(x, y - mid - 0.25, w, 0.5, light); return; } dashes(paper, x, y - mid, w, dark); paper.box(x, y - up - 0.25, w, 0.5, light); if (guide === 'four') paper.box(x, y + down - 0.25, w, 0.5, light); }
/** Draws a set word. look: 'solid', 'dots', 'grey' or 'hollow'. */
export function word(paper, hand, set, x, y, k, look) {
  if (look === 'dots') { const size = Math.max(0.9, 34 * k), gap = Math.max(size * 1.75, 62 * k, 2) / k; let d = ''; for (const [a, b] of hand.dots(set, gap)) { const px = (x + a * k).toFixed(2), py = (y - b * k).toFixed(2); d += `M${px} ${py}L${(+px + 0.02).toFixed(2)} ${py}`; } if (d) paper.path(d, '#6d6880', { line: size }); return; }
  const list = hand.outlines(set, x, y, k); if (look === 'hollow') { for (const d of list) paper.path(d, '#6d6880', { line: 1.3 }); for (const d of list) paper.path(d, '#ffffff'); return; } for (const d of list) paper.path(d, look === 'grey' ? '#c4bfd0' : INK);
}
/** Splits text into lines that fit the row; a word that is too long is cut. */
export function fold(hand, text, room) { const out = []; let line = ''; for (let w of text.trim().split(/\s+/).filter(Boolean)) { if (hand.set(line ? `${line} ${w}` : w).w <= room) { line = line ? `${line} ${w}` : w; continue; } if (line) out.push(line); while (hand.set(w).w > room && [...w].length > 1) { const c = [...w]; let n = c.length - 1; while (n > 1 && hand.set(c.slice(0, n).join('')).w > room) n--; out.push(c.slice(0, n).join('')); w = c.slice(n).join(''); } line = w; } if (line) out.push(line); return out; }
/**
 * o: { text, size: height of an x in mm, look, guide, color, example, fill: repeat along the row, rest: empty lines to the end of the last page, trace: rows, empty: rows, each: one page for every line of text, title, name, words, margin (mm) }.
 * Returns { paper, missing, more: true when it was cut at `most` pages }.
 */
export function handSheet(fonts, hand, o, size, most = 60) {
  const paper = new Paper(fonts, size), [W, H] = size, M = o.margin * MM, k = o.size * MM / hand.x, room = (W - M * 2) / k, missing = new Set(), color = COLORS[o.color] ?? COLORS.grey, texts = String(o.text).split(/\r?\n/).map(s => s.trim()).filter(Boolean), rows = []; for (const [n, s] of texts.entries()) { for (const [j, l] of fold(hand, s, room).entries()) { const set = hand.set(l); set.missing.forEach(c => missing.add(c)); if (set.list.length) rows.push({ set, first: n > 0 && j === 0 }); } }
  let up = hand.up, down = hand.down; for (const r of rows) { const [a, b] = hand.reach(r.set); up = Math.max(up, Math.min(a, hand.up * 1.35)); down = Math.max(down, Math.min(b, hand.down * 1.35)); } const high = (up + down) * k + Math.max(2.2 * MM, 0.35 * o.size * MM), end = H - M; let y = 0, more = false; const fresh = () => { if (paper.pages.length >= most) { more = true; return false; } paper.page(); y = heading(paper, o, M); return true; }, fits = n => y + high * n <= end + 2;
  const row = () => { if (!paper.pages.length || !fits(1)) { if (!fresh()) return null; } const base = y + up * k; guides(paper, o.guide, color, M, base, W - M * 2, hand.up * k, o.size * MM, hand.down * k); y += high; return base; }, write = (set, base, solid) => { const gap = Math.max(420, hand.x * 0.9), n = o.fill ? Math.max(1, Math.floor((room + gap) / (set.w + gap))) : 1; for (let i = 0; i < n; i++) word(paper, hand, set, M + i * (set.w + gap) * k, base, k, solid && !i ? 'solid' : o.look); };
  for (const r of rows) {
    if (more) break; if (o.each && r.first) y = Infinity; const need = Math.min(o.trace + (o.trace ? 0 : 1), 3); if (!paper.pages.length || !fits(need)) if (!fresh()) break; const lines = Math.max(1, o.trace); for (let i = 0; i < lines && !more; i++) { const base = row(); if (base === null) break; if (o.trace) write(r.set, base, o.example && !i); else if (o.example) word(paper, hand, r.set, M, base, k, 'solid'); } for (let i = 0; i < o.empty && !more; i++) row(); if (o.each && !more) { const now = paper.pages.length; while (fits(1) && paper.pages.length === now) row(); }
  }
  if (o.rest && paper.pages.length && !o.each) { const now = paper.pages.length; while (!more && fits(1) && paper.pages.length === now) row(); }
  if (!paper.pages.length) { fresh(); while (fits(1)) row(); } return { paper, missing: [...missing], more };
}
