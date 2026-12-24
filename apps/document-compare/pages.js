// Finds where two pictures of a page differ. No browser features, so it also runs in Node.
const CELL = 8;
/** p, q: RGBA of two pictures of w by h dots. Returns boxes [{ x, y, w, h }] around what differs. A shift of one dot doesn't count. */
export function differs(p, q, w, h) {
  const grey = d => { const g = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 151 + d[i * 4 + 2] * 28) >> 8; return g; }, a = grey(p), b = grey(q), cw = Math.ceil(w / CELL), ch = Math.ceil(h / CELL), hits = new Uint16Array(cw * ch);
  const off = (s, o, x, y) => { let lo = 255, hi = 0; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) { const v = o[j * w + i]; if (v < lo) lo = v; if (v > hi) hi = v; } const v = s[y * w + x]; return v < lo - 56 || v > hi + 56; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (Math.abs(a[i] - b[i]) > 56 && (off(a, b, x, y) || off(b, a, x, y))) hits[Math.floor(y / CELL) * cw + Math.floor(x / CELL)]++; }
  const seen = new Uint8Array(cw * ch), out = []; for (let s = 0; s < hits.length; s++) { if (hits[s] < 2 || seen[s]) continue; let x0 = cw, x1 = 0, y0 = ch, y1 = 0; const todo = [s]; seen[s] = 1; while (todo.length) { const c = todo.pop(), x = c % cw, y = (c - x) / cw; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let j = Math.max(0, y - 1); j <= Math.min(ch - 1, y + 1); j++) for (let i = Math.max(0, x - 2); i <= Math.min(cw - 1, x + 2); i++) { const n = j * cw + i; if (!seen[n] && hits[n] >= 2) { seen[n] = 1; todo.push(n); } } } out.push({ x: x0 * CELL, y: y0 * CELL, w: Math.min(w, (x1 + 1) * CELL) - x0 * CELL, h: Math.min(h, (y1 + 1) * CELL) - y0 * CELL }); }
  return out;
}
