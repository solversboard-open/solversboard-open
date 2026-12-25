// The answer sheet in numbers: where every mark, code cell and bubble is, in points from the top left of the sheet. Drawing it and reading a photo of it both use this. No browser features, so it can be tested in Node.
export const SIZES = ['full', 'half', 'quarter'];
const PAPER = { a4: [595.28, 841.89], letter: [612, 792] };
export const CELL = 7;
export const MOST_Q = 120;
export const MOST_O = 6;
const WIDE = 28, BITS = WIDE * 2;
/** Width and height of one sheet: a whole page, half of it on its side, or a quarter. */
export const sizeOf = (size, letter) => { const [w, h] = PAPER[letter ? 'letter' : 'a4']; return size === 'full' ? [w, h] : size === 'half' ? [w, h / 2] : [w / 2, h / 2]; };
const EDGE = { full: 26, half: 22, quarter: 17 }, SIDE = { full: 18, half: 15, quarter: 13 };
/** The four black squares and the code between the upper two. They depend only on the size, so a photo can be recognised before anything else is known. */
export function frame(size, letter) {
  const [w, h] = sizeOf(size, letter), e = EDGE[size], s = SIDE[size], m = e + s / 2, top = e + 0.5, left = (w - WIDE * CELL) / 2;
  return { w, h, edge: e, side: s, marks: [[m, m], [w - m, m], [w - m, h - m], [m, h - m]], cells: Array.from({ length: BITS }, (_, i) => [left + (i % WIDE + 0.5) * CELL, top + (Math.floor(i / WIDE) + 0.5) * CELL]) };
}
/** Everything on the sheet, or null when so many questions don't fit. counts: how many choices each question has; digits: columns for the student's number, or 0. */
export function layout({ size = 'full', letter = false, digits = 0, counts }) {
  const f = frame(size, letter), n = counts.length, wide = Math.max(2, ...counts), small = size === 'quarter', left = f.edge + 2, right = f.w - f.edge - 2, top = f.edge + CELL * 2 + 8, step = size === 'full' ? 15 : small ? 12 : 12.4, gridW = digits ? digits * step + 10 : 0, below = f.h - f.edge - f.side - (small ? 4 : 6);
  const headH = small ? 62 : size === 'half' ? 68 : 96, gridH = digits ? 26 + step * 10.2 : 0, beside = size === 'half' && digits > 0;                 // on half a page the number stands to the left of the answers
  const area = beside ? { x: left + Math.max(gridW, 92) + 10, y: top + headH, w: right - left - Math.max(gridW, 92) - 10, h: below - top - headH } : { x: left, y: top + Math.max(headH, gridH + (small ? 24 : 8)), w: right - left, h: below - top - Math.max(headH, gridH + (small ? 24 : 8)) };
  const head = { x: left, y: top, w: beside || !digits || small ? right - left : right - left - gridW - 14, h: headH }, grid = digits ? { x: beside ? left : right - gridW + 5, y: beside ? top + headH + 1 : small ? top + 24 : top, step, r: step * 0.38 } : null;
  let best = null; for (let c = 1; c <= 8; c++) {
    const rows = Math.ceil(n / c), gaps = Math.floor((rows - 1) / 5) * 0.4, high = area.h / (rows + gaps + 0.1); if (c > n) break;
    const across = (area.w - (c - 1) * 7) / c / (wide + (n > 99 ? 1.75 : 1.5)), p = Math.min(high, across, 20); if (!best || p > best.p + 0.01) best = { c, rows, p, gaps };
  }
  if (!best || best.p < 11.4) return null; const { c, rows, p } = best, lead = p * (n > 99 ? 1.75 : 1.5), one = lead + wide * p, free = (area.w - c * one) / c, r = p * 0.39, q = [], labels = [];
  for (let i = 0; i < n; i++) { const col = Math.floor(i / rows), row = i % rows, x = area.x + free / 2 + col * (one + free), y = area.y + (row + Math.floor(row / 5) * 0.4 + 0.5) * p; labels.push([x + lead - p * 0.3, y]); q.push(Array.from({ length: counts[i] }, (_, k) => [x + lead + (k + 0.5) * p, y])); }
  const d = grid ? Array.from({ length: digits }, (_, k) => Array.from({ length: 10 }, (_, v) => [grid.x + (k + 0.5) * step, grid.y + 26 + (v + 0.5) * step])) : [];
  return { ...f, size, letter, digits, q, d, r, p, labels, grid, head, area, cols: c, rows, dr: grid?.r ?? 0, dp: step, one, free };
}

/* ---------- the code ---------- */
const crc = bits => { let c = 0xffff; for (const b of bits) { c ^= b << 15; c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c ^ 0x5a5a; }, put = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1), take = (l, at, n) => l.slice(at, at + n).reduce((s, b) => s * 2 + b, 0);
/** tag: which exam and print (16 bits), v: version 0 to 7, who: the student's number in the list, or 0 for an empty sheet. */
export function encode({ tag, v = 0, who = 0, size = 'full', letter = false, digits = 0 }) { const b = [...put(tag, 16), ...put(v, 3), ...put(who, 14), ...put(SIZES.indexOf(size), 2), +letter, ...put(digits, 4)]; return [...b, ...put(crc(b), 16)]; }
export function decode(bits) { if (bits.length !== BITS || take(bits, 40, 16) !== crc(bits.slice(0, 40))) return null; const size = SIZES[take(bits, 33, 2)]; return size ? { tag: take(bits, 0, 16), v: take(bits, 16, 3), who: take(bits, 19, 14), size, letter: !!bits[35], digits: take(bits, 36, 4) } : null; }
export const tagOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; return (h ^ (h >>> 16)) & 0xffff; };
