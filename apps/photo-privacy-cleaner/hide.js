// The covered parts of a picture. Places are kept as fractions of the picture, so they fit any size. No browser features, so it can be tested in Node.
/** An edit: { t: 'box' | 'oval' | 'crop', x, y, w, h } or { t: 'brush', pts: [[x, y]], r } (r as a fraction of the longer side), with fx: 'pixel' | 'blur' | 'solid', s: strength 0 to 1, color. */
export function bounds(e, W, H) { let x1, y1, x2, y2; if (e.t === 'brush') { const r = e.r * Math.max(W, H), xs = e.pts.map(p => p[0] * W), ys = e.pts.map(p => p[1] * H); x1 = xs.reduce((a, b) => Math.min(a, b)) - r; x2 = xs.reduce((a, b) => Math.max(a, b)) + r; y1 = ys.reduce((a, b) => Math.min(a, b)) - r; y2 = ys.reduce((a, b) => Math.max(a, b)) + r; } else { x1 = e.x * W; y1 = e.y * H; x2 = x1 + e.w * W; y2 = y1 + e.h * H; } x1 = Math.max(0, Math.floor(x1)); y1 = Math.max(0, Math.floor(y1)); x2 = Math.min(W, Math.ceil(x2)); y2 = Math.min(H, Math.ceil(y2)); return { x: x1, y: y1, w: Math.max(0, x2 - x1), h: Math.max(0, y2 - y1) }; }
/** Size of the squares, in dots: a few across the covered part, and never small compared with the picture, so that text can't be read back. */
export function cellSize(e, W, H) { const short = e.t === 'brush' ? e.r * 2 * Math.max(W, H) : Math.min(e.w * W, e.h * H); return Math.max(2, Math.round(Math.max(short / (9 - 6 * e.s), Math.max(W, H) * (0.012 + 0.02 * e.s)))); }
/** Averages squares of `cell` dots. Everything finer than that is gone for good. */
export function coarse(px, w, h, cell) {
  const W = Math.ceil(w / cell), H = Math.ceil(h / cell), out = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0, a = 0, n = 0; const x2 = Math.min(w, (x + 1) * cell), y2 = Math.min(h, (y + 1) * cell); for (let j = y * cell; j < y2; j++) for (let i = x * cell; i < x2; i++) { const o = (j * w + i) * 4, q = px[o + 3]; r += px[o] * q; g += px[o + 1] * q; b += px[o + 2] * q; a += q; n++; } const o = (y * W + x) * 4; if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; } out[o + 3] = a / n; } return { px: out, w: W, h: H };
}
/** The topmost edit at a place, or -1. */
export function hit(edits, x, y, W, H) {
  for (let i = edits.length - 1; i >= 0; i--) { const e = edits[i]; if (e.t === 'crop') continue; if (e.t === 'brush') { const r = e.r * Math.max(W, H), p = e.pts.map(q => [q[0] * W, q[1] * H]), X = x * W, Y = y * H; for (let k = 0; k < p.length; k++) { const a = p[Math.max(0, k - 1)], b = p[k], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, f = l ? Math.max(0, Math.min(1, ((X - a[0]) * dx + (Y - a[1]) * dy) / l)) : 0; if (Math.hypot(X - a[0] - dx * f, Y - a[1] - dy * f) <= r) return i; } continue; } if (x < e.x || y < e.y || x > e.x + e.w || y > e.y + e.h) continue; if (e.t === 'oval' && ((x - e.x) / e.w * 2 - 1) ** 2 + ((y - e.y) / e.h * 2 - 1) ** 2 > 1) continue; return i; } return -1;
}
const keep = (v, size) => Math.max(0, Math.min(1 - size, v));
export function moved(e, dx, dy) { if (e.t === 'brush') { const xs = e.pts.map(p => p[0]), ys = e.pts.map(p => p[1]), far = (v, d) => Math.max(-v.reduce((a, b) => Math.max(a, b)), Math.min(1 - v.reduce((a, b) => Math.min(a, b)), d)); dx = far(xs, dx); dy = far(ys, dy); return { ...e, pts: e.pts.map(p => [p[0] + dx, p[1] + dy]) }; } return { ...e, x: keep(e.x + dx, e.w), y: keep(e.y + dy, e.h) }; }
export const sized = (e, w, h) => ({ ...e, w: Math.max(0.01, Math.min(1 - e.x, w)), h: Math.max(0.01, Math.min(1 - e.y, h)) });
export const between = (a, b) => { const c = v => Math.max(0, Math.min(1, v)), x1 = c(Math.min(a[0], b[0])), y1 = c(Math.min(a[1], b[1])); return { x: x1, y: y1, w: c(Math.max(a[0], b[0])) - x1, h: c(Math.max(a[1], b[1])) - y1 }; };

/* ---------- names ---------- */
/** True when a file name gives away a date, such as IMG_20260315_142530.jpg. */
export const tellsDate = name => /(?:19|20)\d\d[-_.]?(?:0[1-9]|1[0-2])[-_.]?(?:0[1-9]|[12]\d|3[01])(?!\d{3})/.test(name) || /\b1[4-9]\d{11}\b/.test(name);
/** Names for the clean files, no two the same. ext: the kind of each file. */
export function cleanNames(list, plain, word, tag) { const used = new Set(), size = String(list.length).length; return list.map(({ name, ext }, i) => { const base = (plain ? `${word} ${String(i + 1).padStart(size, '0')}` : `${name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 100) || word} ${tag}`); let n = `${base}.${ext}`; for (let k = 2; used.has(n.toLowerCase()); k++) n = `${base} ${k}.${ext}`; used.add(n.toLowerCase()); return n; }); }
