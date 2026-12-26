// Chord pictures as plain shapes, the same for the page (SVG) and for paper.
/** Lines, dots and words of a chord on a neck: { w, h, ops }. */
export function neck(shape, { left = false, name = '' } = {}) {
  const f = left ? [...shape.frets].reverse() : shape.frets, n = f.length, held = f.filter(x => x > 0), high = Math.max(0, ...held), low = Math.min(...(held.length ? held : [1])), base = high <= 4 ? 1 : low, gap = 11, tall = 14, x0 = 14, y0 = name ? 32 : 16, ops = [], w = x0 * 2 + gap * (n - 1), h = y0 + tall * 4 + 6; if (name) ops.push({ word: name, x: w / 2, y: 13, size: 13, bold: true });
  for (let i = 0; i < n; i++) ops.push({ line: [x0 + i * gap, y0, x0 + i * gap, y0 + 4 * tall], wide: 0.8 }); for (let i = 0; i <= 4; i++) ops.push({ line: [x0, y0 + i * tall, x0 + (n - 1) * gap, y0 + i * tall], wide: i || base > 1 ? 0.8 : 2.4 });
  if (base > 1) ops.push({ word: String(base), x: 5, y: y0 + tall * 0.75, size: 8 });
  if (shape.bar) { const [a, b] = left ? [n - 1 - shape.bar.to, n - 1 - shape.bar.from] : [shape.bar.from, shape.bar.to]; ops.push({ line: [x0 + a * gap, y0 + (shape.bar.fret - base + 0.5) * tall, x0 + b * gap, y0 + (shape.bar.fret - base + 0.5) * tall], wide: 7, round: true }); }
  f.forEach((v, i) => { const x = x0 + i * gap; if (v > 0) ops.push({ dot: [x, y0 + (v - base + 0.5) * tall, 4.2], full: true }); else if (v === 0) ops.push({ dot: [x, y0 - 6, 2.4] }); else { ops.push({ line: [x - 2.4, y0 - 8.4, x + 2.4, y0 - 3.6], wide: 0.9 }, { line: [x - 2.4, y0 - 3.6, x + 2.4, y0 - 8.4], wide: 0.9 }); } }); return { w, h, ops };
}
/** Keys of a piano with the tones of a chord marked. */
export function keyboard(tones, { name = '' } = {}) {
  const y0 = name ? 20 : 2, ops = [], white = [0, 2, 4, 5, 7, 9, 11], gap = 9, w = gap * 7 + 4, h = y0 + 46; if (name) ops.push({ word: name, x: w / 2, y: 13, size: 13, bold: true }); white.forEach((t, i) => { const x = 2 + i * gap; ops.push({ line: [x, y0, x, y0 + 42], wide: 0.8 }); if (tones.includes(t)) ops.push({ dot: [x + gap / 2, y0 + 35, 3], full: true }); }); ops.push({ line: [2 + 7 * gap, y0, 2 + 7 * gap, y0 + 42], wide: 0.8 }, { line: [2, y0, 2 + 7 * gap, y0], wide: 0.8 }, { line: [2, y0 + 42, 2 + 7 * gap, y0 + 42], wide: 0.8 });
  [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]].forEach(([t, i]) => { ops.push({ rect: [2 + i * gap - 2.8, y0, 5.6, 26], full: true }); if (tones.includes(t)) ops.push({ dot: [2 + i * gap, y0 + 20, 2.3], light: true }); }); return { w, h, ops };
}
const NS = 'http://www.w3.org/2000/svg', INK = '#1f1147', MAIN = '#7c3aed', el = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (text) e.textContent = text; return e; };
/** The picture as SVG; label says it in words. */
export function toSvg({ w, h, ops }, label, scale = 1.3) {
  const s = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w * scale, height: h * scale, role: 'img', 'aria-label': label });
  for (const o of ops) s.append(o.line ? el('line', { x1: o.line[0], y1: o.line[1], x2: o.line[2], y2: o.line[3], stroke: o.wide > 5 ? MAIN : INK, 'stroke-width': o.wide, ...(o.round && { 'stroke-linecap': 'round' }) }) : o.dot ? el('circle', { cx: o.dot[0], cy: o.dot[1], r: o.dot[2], fill: o.light ? '#c4a5ff' : o.full ? MAIN : '#fff', ...(!o.full && !o.light && { stroke: INK, 'stroke-width': 0.9 }) }) : o.rect ? el('rect', { x: o.rect[0], y: o.rect[1], width: o.rect[2], height: o.rect[3], fill: INK }) : el('text', { x: o.x, y: o.y, 'font-size': o.size, 'text-anchor': 'middle', fill: INK, 'font-weight': o.bold ? 700 : 400 }, o.word)); return s;
}
const ring = (x, y, r) => { const k = r * 0.5523; return `M${x - r} ${y}C${x - r} ${y - k} ${x - k} ${y - r} ${x} ${y - r}C${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y}C${x + r} ${y + k} ${x + k} ${y + r} ${x} ${y + r}C${x - k} ${y + r} ${x - r} ${y + k} ${x - r} ${y}Z`; };
/** The same picture on paper, its top left corner at x, y. */
export function onPaper(p, { ops }, x, y, k = 1) {
  for (const o of ops) { if (o.line) { const [a, b, c, d] = o.line; p.path(`M${x + a * k} ${y + b * k}L${x + c * k} ${y + d * k}`, '#000000', { line: o.wide * k }); if (o.round) for (const [u, v] of [[a, b], [c, d]]) p.path(ring(x + u * k, y + v * k, 3.5 * k), '#000000'); } else if (o.dot) { const [a, b, r] = o.dot; p.path(ring(x + a * k, y + b * k, r * k), o.light ? '#ffffff' : '#000000', o.full || o.light ? {} : { line: 0.9 * k }); } else if (o.rect) p.box(x + o.rect[0] * k, y + o.rect[1] * k, o.rect[2] * k, o.rect[3] * k, '#000000'); else p.text(o.word, x + o.x * k, y + o.y * k, { size: o.size * k, bold: !!o.bold, align: 'center' }); }
}
