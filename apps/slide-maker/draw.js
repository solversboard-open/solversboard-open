// Draws slides. The screen, the show, the PDF and the pictures use the same code; the PowerPoint file takes its sizes from here too.
import { Paper } from './paper.js';
import { Type, mix, contrast } from './type.js';
import { theme, placeOf, manner } from './look.js';
import { isEmpty } from './logic.js';
import { graphOf, drawGraph } from './graph.js';

const f = v => String(Math.round(v * 100) / 100), n = (...l) => l.map(f).join(' '), K = 0.5523, RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, SOLO = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
export const LINE = 1.26;
export const WHITE = '#ffffff';
/** The outline of a shape. */
export function outline(form, x, y, w, h) {
  const X = k => x + w * k, Y = k => y + h * k; if (form === 'oval') { const a = w / 2, b = h / 2, cx = x + a, cy = y + b; return `M${n(x, cy)}C${n(x, cy - b * K, cx - a * K, y, cx, y)}C${n(cx + a * K, y, x + w, cy - b * K, x + w, cy)}C${n(x + w, cy + b * K, cx + a * K, y + h, cx, y + h)}C${n(cx - a * K, y + h, x, cy + b * K, x, cy)}Z`; }
  const soft = (hh, tail, r = Math.min(w, hh) / 6) => { const k = r * (1 - K), b = y + hh; return `M${n(x + r, y)}L${n(x + w - r, y)}C${n(x + w - k, y, x + w, y + k, x + w, y + r)}L${n(x + w, b - r)}C${n(x + w, b - k, x + w - k, b, x + w - r, b)}${tail}L${n(x + r, b)}C${n(x + k, b, x, b - k, x, b - r)}L${n(x, y + r)}C${n(x, y + k, x + k, y, x + r, y)}Z`; };
  if (form === 'card') return soft(h, '', 18); if (form === 'round') return soft(h, ''); if (form === 'bubble') return soft(h * 0.84, `L${n(X(0.42), Y(0.84))}L${n(X(0.22), Y(1))}L${n(X(0.24), Y(0.84))}`); if (form === 'triangle') return `M${n(X(0.5), y)}L${n(X(1), Y(1))}L${n(x, Y(1))}Z`; if (form === 'line') return `M${n(x, Y(0.5) - 2)}L${n(X(1), Y(0.5) - 2)}L${n(X(1), Y(0.5) + 2)}L${n(x, Y(0.5) + 2)}Z`;
  if (form === 'arrow') { const t = Math.min(0.5, h * 0.5 / w); return `M${n(x, Y(0.25))}L${n(X(1 - t), Y(0.25))}L${n(X(1 - t), y)}L${n(X(1), Y(0.5))}L${n(X(1 - t), Y(1))}L${n(X(1 - t), Y(0.75))}L${n(x, Y(0.75))}Z`; }
  if (form === 'star') { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.191 : 0.5; d += `${i ? 'L' : 'M'}${n(X(0.5 + r * Math.cos(a) * 1.0515), Y(0.5528 + r * Math.sin(a) * 1.1056))}`; } return d + 'Z'; } return `M${n(x, y)}L${n(x + w, y)}L${n(x + w, y + h)}L${n(x, y + h)}Z`;
}

/* ---------- words ---------- */
/** Lines of a text as paragraphs: { deep, runs: [{ s, b }], top: number of the point it belongs to }. **Words** are bold. */
export function paragraphs(text) { let top = -1; return text.split('\n').map(l => { const deep = Math.min(2, Math.floor(/^ */.exec(l.replace(/\t/g, '  '))[0].length / 2)), runs = []; let b = false; for (const part of l.trim().split('**')) { if (part) runs.push({ s: part, b }); b = !b; } if (runs.length && (!deep || top < 0)) top++; return { deep, runs, top: Math.max(0, top) }; }); }
/** Sets paragraphs in lines: { lines: [{ x, w, parts: [{ s, b, x }], y, mark, top }], h, cut }. */
export function flow(type, paras, room, size, { list = '', bold = false } = {}) {
  const lines = [], step = size * 1.2, gap = list ? size * 0.42 : size * 0.12; let y = 0, no = 0, cut = false;
  paras.forEach((p, i) => {
    if (!p.runs.length) { y += size * (list ? 0.3 : 0.75); return; } const head = list && !p.deep && p.runs.every(r => r.b); if (i) y += p.deep && list ? gap * 0.5 : gap; const x0 = head ? 0 : list ? step * (p.deep + 1) : step * p.deep, wide = Math.max(size, room - x0); if (!p.deep && !head) no++; let line = { parts: [], w: 0 }, first = true;
    const flush = () => { lines.push({ x: x0, w: line.w, parts: line.parts, y: y + size, top: p.top, mark: first && list && !head ? (list === 'num' && !p.deep ? `${no}.` : p.deep ? '–' : '•') : '', mx: x0 - step }); y += size * LINE; first = false; line = { parts: [], w: 0 }; };
    const put = (s, b, glued) => { const last = line.parts.at(-1), space = line.parts.length && !glued ? ' ' : '', w = type.wide(s, b) * size, g = space ? type.wide(' ', last.b && b) * size : 0; if (line.parts.length && line.w + g + w > wide + 0.01) { flush(); put(s, b, true); return; } if (w > wide + 0.01 && [...s].length > 1) { const c = [...s]; let k = c.length - 1; while (k > 1 && type.wide(c.slice(0, k).join(''), b) * size > wide) k--; cut = cut || !SOLO.test(s); put(c.slice(0, k).join(''), b, true); flush(); put(c.slice(k).join(''), b, true); return; } if (last && last.b === b) last.s += space + s; else line.parts.push({ s, b, x: line.w + g }); line.w += g + w; };
    let open = false; for (const r of p.runs) { const b = bold || r.b; r.s.split(/( +)/).forEach(word => { if (!word) return; if (/^ +$/.test(word)) { open = false; return; } const l = SOLO.test(word) ? word.match(/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]|[^\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]+/g) : [word]; l.forEach((q, j) => put(q, b, open || j > 0)); open = true; }); } flush();
  });
  return { lines, h: Math.max(0, y), cut };
}
/** Words of a box at the largest size that fits: { size, set, over: does not fit even when small }. */
export function fitWords(type, paras, w, h, look) { let size = look.max, set = flow(type, paras, w, size, look); while ((set.h > h + 1 || set.cut) && size > look.min) { size -= size > 60 ? 4 : size > 30 ? 2 : 1; set = flow(type, paras, w, Math.max(size, look.min), look); size = Math.max(size, look.min); } return { size, set, over: set.h > h + size * 0.5 || set.cut }; }
/** The room for words inside a box. */
export function inside(look, b, [x, y, w, h]) { if (!look.fill) return [x, y, w, h]; if (look.pad) { const top = b.form === 'triangle' ? 0.5 : b.form === 'star' ? 0.36 : 0.15; return [x + w * look.pad * (b.form === 'star' ? 1.9 : 1), y + h * top, w * (1 - 2 * look.pad * (b.form === 'star' ? 1.9 : 1)), h * (b.form === 'triangle' ? 0.46 : b.form === 'star' ? 0.36 : 0.7)]; } if (b.form === 'arrow') return [x + 10, y + h * 0.27, w - 10 - Math.min(w * 0.5, h * 0.5) * 0.7, h * 0.46]; const pad = Math.min(16, w * 0.08, h * 0.12); return [x + pad, y + pad, w - 2 * pad, h * (b.form === 'bubble' ? 0.84 : 1) - 2 * pad]; }

/* ---------- pictures ---------- */
const kept = new Map(), sizeOf = i => [i.naturalWidth || i.width, i.naturalHeight || i.height];
/** The part of a picture that is seen: [x, y, w, h] in its own dots. */
export function crop([iw, ih], w, h, focus) { const k = Math.min(iw / w, ih / h), cw = w * k, ch = h * k, at = { mid: 0.5, start: 0, end: 1 }[focus] ?? 0.5; return [(iw - cw) * at, (ih - ch) * at, cw, ch]; }
/** A picture cut to its box, as a canvas that is used again. */
function cutOut(key, img, w, h, { fit = 'cover', focus = 'mid', form = 'box', dim = 0 }, best) {
  const id = [key, f(w), f(h), fit, focus, form, dim, best].join('|'); if (kept.has(id)) return kept.get(id); const [iw, ih] = sizeOf(img), [sx, sy, sw, sh] = fit === 'contain' ? [0, 0, iw, ih] : crop([iw, ih], w, h, focus), k = Math.min(1, best * Math.max(w, h) / Math.max(sw, sh), (form === 'box' ? 2200 : 1400) / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (form !== 'box') x.clip(new Path2D(outline(form, 0, 0, c.width, c.height))); x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height); if (dim) { x.fillStyle = `rgba(16,12,26,${dim})`; x.fillRect(0, 0, c.width, c.height); } c.photo = form === 'box' && !img.clear; if (kept.size > 260) for (const q of [...kept.keys()].slice(0, 80)) kept.delete(q); kept.set(id, c); return c;
}
/** Where a whole picture stands inside its box. */
export const contained = ([iw, ih], [x, y, w, h]) => { const k = Math.min(w / iw, h / ih); return [x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k]; };

/* ---------- tables ---------- */
/** Widths, heights and the size of the words of a table. */
export function tableSet(type, rows, w, h, head) {
  const cols = Math.max(1, ...rows.map(r => r.length)), nat = Array.from({ length: cols }, (_, c) => Math.max(2.5, Math.min(26, ...[Math.max(...rows.map((r, i) => type.wide(r[c] ?? '', head && i === 0)))]))), sum = nat.reduce((a, b) => a + b, 0), widths = nat.map(v => v / sum * w); let size = 24, set = null;
  for (;; size--) { const pad = size * 0.5; let cut = false; const lines = rows.map((r, i) => widths.map((cw, c) => { const q = flow(type, paragraphs(r[c] ?? ''), cw - 2 * pad, size, { bold: head && i === 0 }); cut = cut || q.cut; return q; })), tall = lines.map(r => Math.max(size * LINE, ...r.map(q => q.h)) + pad * 1.1), all = tall.reduce((a, b) => a + b, 0); set = { size, pad, widths, lines, tall, all, over: all > h + 1 || cut }; if (!set.over || size <= 9) return set; }
}
const isNumber = s => /^[^\p{L}]{0,4}[\d.,\s−-]*\d[\d.,\s]*[^\p{L}\d]{0,3}$/u.test(s.trim()) && s.trim() !== '';
export const numeric = (rows, c, head) => { const l = rows.slice(head ? 1 : 0).map(r => r[c] ?? '').filter(s => s.trim()); return l.length > 0 && l.every(isNumber); };

/* ---------- a slide ---------- */
/** Adds one slide to a page. o: { pics: Map id → picture, no: its number, upto: how many points are shown, best: dots per point for pictures, show: numbers as text, other: word for the rest }. Returns what does not fit well: [{ id, kind }]. */
export function drawSlide(p, d, s, o) {
  const T = theme(d, s), type = o.type, found = [], best = o.best ?? 2; let shown = s.steps && o.upto !== undefined ? o.upto : Infinity; p.box(0, 0, T.W, T.H, T.bg);
  if (T.pic && o.pics.get(T.pic)) p.picture(cutOut(T.pic, o.pics.get(T.pic), T.W, T.H, { dim: 0.5 }, best), 0, 0, T.W, T.H); for (const [form, x, y, w, h, c] of T.deco) p.path(outline(form, x, y, w, h), c);
  const big = s.lay === 'big', scrim = () => { const t = s.boxes.find(b => b.r === 't' && !b.at); if (t && !isEmpty(t)) p.box(0, T.title[1], T.W, T.title[3], '#1b1626'); };
  for (const b of s.boxes) {
    const at = placeOf(d, s, b), [x, y, w, h] = at; if (big && b.r === 't') scrim(); if (isEmpty(b)) continue;
    if (b.k === 'pic') { const img = o.pics.get(b.pic); if (!img) { p.box(x, y, w, h, mix(T.bg, T.ink, 0.12)); continue; } const c = cutOut(b.pic, img, w, h, b, best); p.picture(c, ...(b.fit === 'contain' ? contained(sizeOf(img), at) : at)); continue; }
    if (b.k === 'text') {
      const look = manner(T, s, b), paras = paragraphs(b.text), [ix, iy, iw, ih] = inside(look, b, at), k = fitWords(type, paras, iw, ih, look), tops = paras.some(q => q.runs.length) ? Math.max(...paras.map(q => q.top)) + 1 : 0, part = b.r !== 't' && !(b.r === 's' && T.cover) && !look.fill, may = part ? shown : Infinity; if (part) shown = Math.max(0, shown - tops); if (look.fill) p.path(outline(b.form, x, y, w, h), look.fill);
      if (b.form !== 'line' || !look.fill) { const y0 = iy + (look.v === 'middle' ? (ih - k.set.h) / 2 : look.v === 'bottom' ? ih - k.set.h : 0) - k.size * 0.05; for (const l of k.set.lines) { if (l.top >= may) continue; const right = look.align === 'right' || (look.align === 'left' && RTL.test(l.parts[0].s)), x0 = ix + (look.align === 'center' ? l.x / 2 + (iw - l.w) / 2 : right ? iw - l.w : l.x); if (l.mark) p.text(l.mark, look.align === 'left' && !right ? ix + l.mx + (l.mark.length > 1 ? 0 : k.size * 0.35) : right ? ix + iw + k.size * 0.4 : x0 - k.size * 0.9, y0 + l.y, { size: k.size, color: look.fill ? look.color : T.accent, bold: true }); for (const q of l.parts) p.text(q.s, x0 + q.x, y0 + l.y, { size: k.size, bold: q.b, color: look.color }); } }
      if (k.over) found.push({ id: b.id, kind: 'over' }); else if (k.size < 14 && b.r !== '') found.push({ id: b.id, kind: 'small' }); continue;
    }
    if (shown <= 0) continue; const white = contrast(WHITE, T.face) < 1.25, back = white ? T.face : WHITE, ink = '#1c1530', soft = '#5f5775', pad = white ? 0 : 14; if (!white) p.box(x, y, w, h, WHITE); const r = [x + pad, y + pad, w - 2 * pad, h - 2 * pad];
    if (b.k === 'table') { const rows = b.rows, k = tableSet(type, rows, r[2], r[3], b.head), nums = k.widths.map((_, c) => numeric(rows, c, b.head)); let ty = r[1]; k.lines.forEach((l, i) => { if (b.head && i === 0) p.box(r[0], ty, r[2], k.tall[0], T.main); let tx = r[0]; l.forEach((q, c) => { for (const li of q.lines) for (const pa of li.parts) p.text(pa.s, nums[c] ? tx + k.widths[c] - k.pad - li.w + pa.x : tx + k.pad + pa.x, ty + k.pad * 0.5 + li.y, { size: k.size, bold: pa.b, color: b.head && i === 0 ? T.on : ink }); tx += k.widths[c]; }); ty += k.tall[i]; p.box(r[0], ty - 0.6, r[2], 1.2, mix(back, T.main, 0.3)); }); if (k.over) found.push({ id: b.id, kind: 'over' }); else if (k.size < 13) found.push({ id: b.id, kind: 'small' }); continue; }
    const g = graphOf(b.rows); if (!g) { found.push({ id: b.id, kind: 'numbers' }); continue; } drawGraph(p, r, b.chart, g, { main: contrast(T.main, back) >= 2 ? T.main : '#5b5468', ink, soft, line: '#ded9e8', back, size: Math.max(10, Math.min(18, w / 34, h / 13)), show: o.show, other: o.other, wide: (q, z, bold = false) => type.wide(q, bold) * z });
  }
  if (!T.cover && !big) { const y = T.H - 18, ink = d.look === 'full' && !s.bg ? T.on : T.soft; if (d.foot) p.text(d.foot, T.M, y, { size: 11, color: ink }); if (d.num && o.no) p.text(String(o.no), T.W - T.M, y, { size: 11, color: ink, align: 'right' }); } return found;
}
/** How many points a slide shows one after the other. */
export const stepsOf = s => (s.steps ? s.boxes.reduce((n, b) => { if (b.k !== 'text' || b.r === 't' || b.fill || isEmpty(b)) return n; const l = paragraphs(b.text).filter(q => q.runs.length); return n + (l.length ? l.at(-1).top + 1 : 0); }, 0) : 0);
export const newPaper = (fonts, d) => new Paper(fonts, [d.shape === 'old' ? 720 : 960, 540]);
export const newType = fonts => new Type(new Paper(fonts));
/** Copies what is drawn on one page to another page, smaller. */
export function copyPage(ops, p, x, y, k) { const move = d => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, v => f(+v * k + (i++ % 2 ? y : x))); }; for (const q of ops) p.add(q.t === 'path' ? { ...q, d: move(q.d), line: q.line * k } : { ...q, x: x + q.x * k, y: y + q.y * k, ...(q.t === 'text' ? { size: q.size * k } : { w: q.w * k, h: q.h * k }) }); }
/** Handouts on A4 or Letter: `each` slides on a sheet with lines to write on, or one slide with its notes. */
export function handout(fonts, type, pages, slides, { each, size, words, w: W }) {
  const p = new Paper(fonts, size), [pw, ph] = size, m = 42, H = 540;
  if (each === 1) { pages.forEach((ops, i) => { p.page(); const k = (pw - 2 * m) / W; frame(p, m, m, W * k, H * k); copyPage(ops, p, m, m, k); let y = m + H * k + 28; const l = flow(type, slides[i].notes.trim() ? paragraphs(slides[i].notes) : [], pw - 2 * m, 12, {}).lines; for (const q of l) { if (y + q.y > ph - m) { p.page(); y = m - q.y + 12; } for (const a of q.parts) p.text(a.s, m + q.x + a.x, y + q.y, { size: 12, bold: a.b }); } p.text(words.page(i + 1), pw - m, ph - 22, { size: 9, color: '#5f5775', align: 'right' }); }); return p; }
  const cols = each === 6 ? 2 : 1, rows = 3, gap = 22, cw = each === 6 ? (pw - 2 * m - gap) / 2 : (pw - 2 * m) * 0.5, k = Math.min(cw / W, ((ph - 2 * m) / rows - 30) / H); pages.forEach((ops, i) => { const at = i % each; if (!at) { p.page(); p.text(words.page(Math.floor(i / each) + 1), pw - m, ph - 22, { size: 9, color: '#5f5775', align: 'right' }); } const c = at % cols, r = Math.floor(at / cols), x = m + c * (cw + gap), y = m + r * ((ph - 2 * m) / rows); frame(p, x, y, W * k, H * k); copyPage(ops, p, x, y, k); p.text(String(i + 1), x, y + H * k + 13, { size: 9, color: '#5f5775' }); if (each === 3) for (let q = 1; q <= 7; q++) p.box(x + W * k + 18, y + q * H * k / 7, pw - m - x - W * k - 18, 0.7, '#b9b2c6'); }); return p;
}
const frame = (p, x, y, w, h) => p.box(x - 0.7, y - 0.7, w + 1.4, h + 1.4, '#b9b2c6');
