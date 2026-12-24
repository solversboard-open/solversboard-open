// Borders, shapes and the seal, all drawn with plain curves so they stay sharp at any size.
const r2 = v => Math.round(v * 100) / 100, line = pts => 'M' + pts.map(p => p.map(r2).join(' ')).join('L'), shape = pts => line(pts) + 'Z', frame = (W, H, m) => shape([[m, m], [W - m, m], [W - m, H - m], [m, H - m]]);
export const circle = (x, y, r) => { const k = r * 0.5523; return `M${r2(x + r)} ${r2(y)}C${[x + r, y + k, x + k, y + r, x, y + r].map(r2).join(' ')}C${[x - k, y + r, x - r, y + k, x - r, y].map(r2).join(' ')}C${[x - r, y - k, x - k, y - r, x, y - r].map(r2).join(' ')}C${[x + k, y - r, x + r, y - k, x + r, y].map(r2).join(' ')}Z`; };
const around = (x, y, n, radius) => shape(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = radius(a); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })), corners = (W, H, m) => [[m, m, 1, 1], [W - m, m, -1, 1], [W - m, H - m, -1, -1], [m, H - m, 1, -1]];

/** Draws the background of one page. Returns the free area { x, y, w, h } for the words. back: a picture or null. */
export function drawDecor(paper, doc, W, H, back) {
  const { main, accent } = doc, inner = (x, y = x, extra = 0) => ({ x, y, w: W - x * 2, h: H - y * 2 - extra }); if (doc.tint !== '#ffffff') paper.box(0, 0, W, H, doc.tint);
  switch (doc.design) {
    case 'own': { if (back) { const k = Math.max(W / back.width, H / back.height), w = back.width * k, h = back.height * k; paper.picture(back, (W - w) / 2, (H - h) / 2, w, h); } return inner(60, 52); }
    case 'classic': {
      paper.path(frame(W, H, 20) + frame(W, H, 32), main); paper.path(frame(W, H, 38), accent, { line: 1.4 });
      for (const [x, y, a, b] of corners(W, H, 38)) { paper.path(shape([[x, y], [x + 46 * a, y], [x, y + 46 * b]]), accent); paper.path(`M${r2(x + 62 * a)} ${r2(y)}C${[x + 58 * a, y + 34 * b, x + 34 * a, y + 58 * b, x, y + 62 * b].map(r2).join(' ')}`, accent, { line: 1.2 }); paper.path(circle(x + 11 * a, y + 11 * b, 4), doc.tint); } return inner(68, 60);
    }
    case 'engraved': {
      const m = 40, amp = 15; for (let p = 0; p < 7; p++) for (const side of [0, 1, 2, 3]) { const flat = side % 2 === 0, n = flat ? W : H, waves = Math.round((n - m * 2) / 34), pts = []; for (let i = 0, k = waves * 14; i <= k; i++) { const a = i / k, d = m + (n - m * 2) * a, s = Math.sin(a * waves * Math.PI * 2 + p * Math.PI / 7 * 2) * amp * Math.cos(p * 0.22); pts.push(flat ? [d, side ? H - m + s : m + s] : [side === 1 ? W - m + s : m + s, d]); } paper.path(line(pts), p % 2 ? accent : main, { line: 0.45 }); }
      for (const [x, y] of corners(W, H, m)) { paper.path(circle(x, y, 25), doc.tint); for (let p = 0; p < 6; p++) paper.path(around(x, y, 120, a => 14 + 9 * Math.cos(a * 8 + p * Math.PI / 6)), p % 2 ? accent : main, { line: 0.45 }); paper.path(circle(x, y, 25), main, { line: 0.9 }); } paper.path(frame(W, H, 62), main, { line: 0.8 }); paper.path(frame(W, H, 18), main, { line: 1.6 }); return inner(80, 74);
    }
    case 'modern': {
      const s = Math.min(W, H) * 0.42; paper.path(shape([[0, 0], [s, 0], [0, s]]), main); paper.path(shape([[s + 10, 0], [s + 24, 0], [0, s + 24], [0, s + 10]]), accent); paper.path(shape([[W, H], [W - s, H], [W, H - s]]), main); paper.path(shape([[W - s - 10, H], [W - s - 24, H], [W, H - s - 24], [W, H - s - 10]]), accent);
      paper.path(shape([[W, 0], [W - s * 0.42, 0], [W, s * 0.42]]), accent); paper.path(shape([[0, H], [s * 0.42, H], [0, H - s * 0.42]]), accent); paper.path(frame(W, H, 36), doc.tint); return inner(64, 56);
    }
    case 'waves': {
      const wave = (y, d, flip) => { const Y = v => r2(flip ? H - v : v), X = v => r2(flip ? W - v : v); return `M${X(0)} ${Y(0)}L${X(W)} ${Y(0)}L${X(W)} ${Y(y * 0.35)}C${X(W * 0.72)} ${Y(y + d)} ${X(W * 0.45)} ${Y(-d * 0.4)} ${X(W * 0.25)} ${Y(y * 0.5)}C${X(W * 0.15)} ${Y(y * 0.8)} ${X(W * 0.06)} ${Y(y * 1.3)} ${X(0)} ${Y(y * 1.5)}Z`; };
      for (const f of [false, true]) { paper.path(wave(62, 26, f), accent); paper.path(wave(48, 16, f), main); } return inner(64, 78);
    }
    case 'simple': { paper.path(frame(W, H, 28), main, { line: 0.7 }); for (const [x, y, a, b] of corners(W, H, 28)) paper.path(shape([[x, y], [x + 54 * a, y], [x + 54 * a, y + 3 * b], [x + 3 * a, y + 3 * b], [x + 3 * a, y + 54 * b], [x, y + 54 * b]]), accent); return inner(58, 54); }
    case 'band': { const w = Math.min(120, W * 0.15); paper.box(0, 0, w, H, main); paper.box(w, 0, 6, H, accent); for (let i = 0; i < 5; i++) paper.path(circle(w / 2, H / 2, w * (0.14 + i * 0.075)), accent, { line: 0.8 }); paper.path(star(w / 2, H / 2, w * 0.1), accent); return { x: w + 42, y: 46, w: W - w - 84, h: H - 92 }; }
  }
}
const star = (x, y, r) => shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
/** A round seal with ribbons. It fills a box of size x size * 1.25. */
export function drawSeal(paper, x, y, size, words, { main, accent }) {
  const r = size / 2, cx = x + r, cy = y + r; for (const s of [-1, 1]) paper.path(shape([[cx + s * r * 0.12, cy + r * 0.5], [cx + s * r * 0.66, cy + r * 0.5], [cx + s * r * 0.82, cy + r * 1.5], [cx + s * r * 0.5, cy + r * 1.3], [cx + s * r * 0.24, cy + r * 1.5]]), main); paper.path(around(cx, cy, 192, a => r * (0.95 + 0.05 * Math.cos(a * 24))), accent); paper.path(circle(cx, cy, r * 0.8), '#ffffff', { line: r * 0.025 }); paper.path(circle(cx, cy, r * 0.73), main);
  const lines = words.trim().split(/\s+/).filter(Boolean).slice(0, 3); if (!lines.length) { paper.path(star(cx, cy, r * 0.42), '#ffffff'); return; } const widest = Math.max(...lines.map(l => paper.width(l, 1, true))), at = Math.min(r * 1.2 / widest, r * 0.95 / lines.length, r * 0.5); lines.forEach((l, i) => paper.text(l, cx, cy + at * 0.36 + (i - (lines.length - 1) / 2) * at * 1.1, { size: at, bold: true, color: '#ffffff', align: 'center' }));
}
