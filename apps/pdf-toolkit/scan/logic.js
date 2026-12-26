// Page shapes, sizes and layout. No browser features, so it can be tested in Node.
import { realShape } from './flatten.js';

export const LOOKS = ['clean', 'bw', 'gray', 'photo'];
export const SHAPES = { a4: 210 / 297, letter: 8.5 / 11, card: 85.6 / 54 };
/** Quality steps from best to smallest: dots per inch for an A4 page, and JPEG quality. */
export const STEPS = [[300, 0.86], [200, 0.8], [170, 0.7], [150, 0.6], [125, 0.5], [105, 0.42], [90, 0.35], [72, 0.28]];
export const START = { high: 0, normal: 1, small: 3 };
export const wholePhoto = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
/** Corners as they are after turning the page `turns` quarter turns clockwise. */
export const turned = (corners, turns) => corners.map((_, i) => corners[(i - turns % 4 + 4) % 4]);
const isWhole = (c, w, h) => wholePhoto(w, h).every((p, i) => Math.hypot(p[0] - c[i][0], p[1] - c[i][1]) < 2);
/** Half a percent inside the edge, so that no line of table shows. A whole photo stays whole. */
export function inset(c, w, h) { if (isWhole(c, w, h)) return c; const mx = c.reduce((n, p) => n + p[0], 0) / 4, my = c.reduce((n, p) => n + p[1], 0) / 4; return c.map(([x, y]) => [x + (mx - x) * 0.008, y + (my - y) * 0.008]); }

/** Width divided by height of the finished page. Close to A4 or Letter becomes exactly that. */
export function pageShape({ corners, w, h, turns = 0, shape = 'auto' }) {
  let r = isWhole(corners, w, h) ? w / h : realShape(corners, w, h); if (SHAPES[shape]) { const s = SHAPES[shape], tall = Math.min(s, 1 / s); r = r < 1 ? tall : 1 / tall; }
  else if (shape === 'auto' && !isWhole(corners, w, h)) { const tall = Math.min(r, 1 / r), near = Object.values(SHAPES).map(s => Math.min(s, 1 / s)).sort((a, b) => Math.abs(a - tall) - Math.abs(b - tall))[0]; if (Math.abs(near / tall - 1) < 0.045) r = r < 1 ? near : 1 / near; }
  return turns % 2 ? 1 / r : r;
}
/** Size in dots: as asked, but never more than the photo really holds. */
export function pixels(page, dpi) { const r = pageShape(page), c = page.corners, side = (a, b) => Math.hypot(c[a][0] - c[b][0], c[a][1] - c[b][1]), has = Math.max(side(0, 1), side(2, 3), side(1, 2), side(3, 0)) * (page.look === 'bw' ? 2 : 1.15), long = Math.max(60, Math.round(Math.min(dpi * 297 / 25.4, has, 4200))); return r < 1 ? [Math.max(20, Math.round(long * r)), long] : [long, Math.max(20, Math.round(long / r))]; }

/** Where pictures go. shapes: width / height of each page. Two to a sheet: cards come out in their real size. Returns [{ size: [w, h], items: [{ i, x, y, w, h }] }] in points. */
export function layout(shapes, paper, each) {
  const LONG = 841.89, CARD = 85.6 / 25.4 * 72, sizes = { a4: [595.28, LONG], letter: [612, 792] }, fit = (r, x, y, w, h) => { const k = Math.min(w / r, h), a = k * r; return { x: x + (w - a) / 2, y: y + (h - k) / 2, w: a, h: k }; };
  if (each === 2) { const [W, H] = sizes[paper] ?? sizes.a4, m = 28, out = []; for (let i = 0; i < shapes.length; i += 2) out.push({ size: [W, H], items: [i, i + 1].filter(j => j < shapes.length).map((j, n) => ({ i: j, ...(Math.abs(shapes[j] - SHAPES.card) < 0.002 ? fit(shapes[j], (W - CARD) / 2, m + n * ((H - m) / 2), CARD, (H - m * 3) / 2) : fit(shapes[j], m, m + n * ((H - m) / 2), W - m * 2, (H - m * 3) / 2)) })) }); return out; }
  return shapes.map((r, i) => { if (paper === 'match') { const size = r < 1 ? [LONG * r, LONG] : [LONG, LONG / r]; if (Math.abs(r - SHAPES.letter) < 0.002) { size[0] = 612; size[1] = 792; } if (Math.abs(1 / r - SHAPES.letter) < 0.002) { size[0] = 792; size[1] = 612; } return { size, items: [{ i, x: 0, y: 0, w: size[0], h: size[1] }] }; } const s = sizes[paper], size = r > 1 ? [s[1], s[0]] : s; return { size, items: [{ i, ...fit(r, 0, 0, ...size) }] }; });
}
export const fileName = (s, or) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80) || or;
export const sizeText = n => (n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1)} MB`);
/** Checks a page that comes back from storage. */
export function tidyPage(p) { const n = v => Number.isFinite(v); if (!p || typeof p.id !== 'string' || !(p.w > 0 && p.h > 0) || !p.blob || !Array.isArray(p.corners) || p.corners.length !== 4 || !p.corners.every(c => Array.isArray(c) && n(c[0]) && n(c[1]))) return null; return { id: p.id, order: n(p.order) ? p.order : 0, blob: p.blob, w: p.w, h: p.h, corners: p.corners, turns: n(p.turns) ? p.turns & 3 : 0, look: LOOKS.includes(p.look) ? p.look : 'clean', dark: n(p.dark) ? Math.max(0, Math.min(1, p.dark)) : 0.5, shape: SHAPES[p.shape] || p.shape === 'photo' ? p.shape : 'auto', unsure: p.unsure === true }; }
