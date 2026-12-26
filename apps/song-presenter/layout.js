// Puts the words of a slide in place at the largest size that fits, and draws it: big screen, preview, singers' view and pictures all use this.
import { clock } from './logic.js';
export const H = 900;
export const wide = set => (set.shape === 'old' ? 1200 : 1600);
const FACES = { sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif', serif: 'Georgia, "Noto Serif", "Times New Roman", serif', round: '"Trebuchet MS", "Arial Rounded MT Bold", "Nunito", Verdana, sans-serif' }, SOLO = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/, RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u;
export const fontOf = (px, look, bold) => `${bold ? '700 ' : '400 '}${px}px ${FACES[look.font] ?? FACES.sans}`;
/** Breaks one line into rows that fit, about equally long. wide(text) gives its width. */
export function wrap(line, room, wide) {
  if (wide(line) <= room) return [line]; const words = line.split(/( +)/).flatMap(w => { if (SOLO.test(w)) return [...w]; if (wide(w) <= room) return [w]; const out = [''], c = [...w]; for (const x of c) if (out.at(-1) && wide(out.at(-1) + x) > room) out.push(x); else out[out.length - 1] += x; return out; }).filter(Boolean), fill = r => { const out = []; let now = ''; for (const w of words) { if (!now || wide(now + w.trimEnd()) <= r) now += w; else { out.push(now.trim()); now = w.trimStart(); } } if (now.trim()) out.push(now.trim()); return out; };
  const first = fill(room), n = first.length; if (n < 2) return first; let a = room / n * 0.8, z = room; for (let i = 0; i < 9; i++) { const m = (a + z) / 2, l = fill(m); if (l.length <= n && l.every(x => wide(x) <= room)) z = m; else a = m; } return fill(z);
}
const M = 80;
/** The blocks of a slide from top to bottom: { s, k: size against the words, bold, soft, gap before }. */
function blocksOf(slide, look, set) {
  const up = s => (look.caps ? s.toLocaleUpperCase() : s), l = [], put = (s, k, more = {}) => l.push({ s: up(s), k, bold: look.bold, soft: false, gap: 0, ...more }), more = slide.more ?? [];
  if (slide.kind === 'title') { for (const s of slide.lines) put(s, 1.25, { bold: true }); for (const s of more) put(s, 0.6, { soft: true, bold: false, gap: 0.5 }); return l; }
  if (slide.title) put(slide.title, slide.kind === 'reading' ? 0.62 : 1.12, { bold: true, soft: slide.kind === 'reading', head: true });
  if (more.length && !set.side && more.length === slide.lines.length) slide.lines.forEach((s, i) => { put(s, 1, { gap: i ? 0.28 : 0 }); put(more[i], 0.68, { soft: true, bold: false }); });
  else { slide.lines.forEach((s, i) => put(s, 1, { gap: !i && slide.title ? 0.5 : 0 })); more.forEach((s, i) => put(s, 0.72, { soft: true, bold: false, gap: i ? 0 : 0.6 })); } return l;
}
const LINE = 1.24;
/** Rows of the blocks at one size, with the height they need. */
function rowsAt(blocks, size, room, ruler) { const rows = []; let y = 0; for (const b of blocks) { const px = size * b.k; y += b.gap * size; const l = b.s.trim() ? wrap(b.s, room, s => ruler(s, px, b.bold)) : ['']; for (const s of l) { rows.push({ s, y: y + px * 0.97, px, bold: b.bold, soft: b.soft, w: ruler(s, px, b.bold) }); y += px * LINE; } } return { rows, h: y, broken: rows.length > blocks.length, over: rows.some(r => r.w > room + 1) }; }
const room = (slide, set) => ({ w: wide(set) - 2 * M, h: H - 2 * 56 - (slide.foot?.length ? 24 + slide.foot.length * 30 : 0) });
/** The largest size at which the slide fits. Lines are only broken when that makes the words much larger. */
export function sizeOf(slide, look, set, ruler) {
  const blocks = blocksOf(slide, look, set), { w, h } = room(slide, set), top = 170 * look.size / 100, best = test => { let a = 12, z = top; if (test(z)) return z; for (let i = 0; i < 12; i++) { const m = (a + z) / 2; if (test(m)) a = m; else z = m; } return a; }, fits = r => r.h <= h && !r.over; if (!blocks.length) return top;
  const free = best(s => fits(rowsAt(blocks, s, w, ruler))), whole = best(s => { const r = rowsAt(blocks, s, w, ruler); return fits(r) && !r.broken; }); return whole >= free * 0.55 ? whole : free;
}
/** One size for all slides of an item, so that the words don't jump. A single long slide may be smaller than the others. */
export function sizesOf(slides, look, set, ruler) { const l = slides.map(s => (s.kind === 'pic' || s.kind === 'timer' || s.kind === 'blank' ? 0 : sizeOf(s, look, set, ruler))), words = l.filter((x, i) => x && slides[i].kind !== 'title').sort((a, b) => a - b), usual = words[Math.floor(words.length * 0.15)] ?? 0; return l.map((x, i) => (!x || slides[i].kind === 'title' ? x : Math.min(x, usual))); }
/** Whether a piece of a reading still fits at a size that can be read from the back. */
export function reads(look, set, title, ruler) { const size = Math.min(92, 86 * Math.max(0.65, look.size / 80)); return s => { const slide = { kind: 'reading', title, lines: s.split('\n'), foot: [] }, r = rowsAt(blocksOf(slide, look, set), size, wide(set) - 2 * M, ruler); return r.h <= H - 2 * 56 && !r.over; }; }
/** Where everything goes: { rows: [{ s, x, y, px, bold, soft, align }] } on a page of wide(set) by 900. */
export function place(slide, look, set, size, ruler) {
  const W = wide(set), { w, h } = room(slide, set), r = rowsAt(blocksOf(slide, look, set), size, w, ruler), y0 = 56 + (look.place === 'top' ? 0 : look.place === 'bottom' ? h - r.h : (h - r.h) / 2), left = look.align === 'left' && slide.kind !== 'title', rows = r.rows.map(q => { const rtl = RTL.test(q.s); return { ...q, y: y0 + q.y, rtl, align: left ? (rtl ? 'right' : 'left') : 'center', x: left ? (rtl ? W - M : M) : W / 2 }; });
  (slide.foot ?? []).forEach((s, i, l) => { let px = 24; while (px > 13 && ruler(s, px, false) > w) px--; rows.push({ s, px, bold: false, soft: true, foot: true, rtl: RTL.test(s), align: left ? 'left' : 'center', x: left ? M : W / 2, y: H - 42 - (l.length - 1 - i) * 31 }); }); return rows;
}
/** Fills the canvas with a picture. all: show all of it, otherwise cut the edges. */
function fill(x, pic, w, h, all) { const pw = pic.width, ph = pic.height, k = all ? Math.min(w / pw, h / ph) : Math.max(w / pw, h / ph); x.drawImage(pic, (w - pw * k) / 2, (h - ph * k) / 2, pw * k, ph * k); }
export function back(x, w, h, look, pics) {
  x.fillStyle = look.c1; x.fillRect(0, 0, w, h); const pic = look.bg === 'pic' && pics(look.pic); if (pic) { fill(x, pic, w, h, false); x.fillStyle = `rgba(0,0,0,${look.dim / 100})`; x.fillRect(0, 0, w, h); return; } if (look.bg !== 'fade') return; const g = x.createLinearGradient(0, 0, w * 0.55, h); g.addColorStop(0, look.c1); g.addColorStop(1, look.c2); x.fillStyle = g; x.fillRect(0, 0, w, h);
}
/** view: { slide, size, look, set, mode: 'show'|'clear'|'black'|'logo', msg, end }. pics(id) gives a decoded picture or null. */
export function paint(x, w, h, view, pics, now = Date.now()) {
  const { slide, look, set } = view, W = wide(set), k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = (h - H * k) / 2, ruler = rulerOn(x, look); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.textBaseline = 'alphabetic';
  if (view.mode === 'black') { x.fillStyle = '#000000'; x.fillRect(0, 0, w, h); } else {
    back(x, w, h, look, pics); const logo = view.mode === 'logo' && pics(set.logo); if (logo) { x.save(); x.translate(w * 0.2, h * 0.2); fill(x, logo, w * 0.6, h * 0.6, true); x.restore(); }
    if (view.mode === 'show' && slide?.kind === 'pic') { const p = pics(slide.pic); if (p) { if (!slide.fill) { x.fillStyle = '#000000'; x.fillRect(0, 0, w, h); } fill(x, p, w, h, !slide.fill); } }
    else if (view.mode === 'show' && slide && slide.kind !== 'blank') { x.setTransform(k, 0, 0, k, ox, oy); x.fillStyle = look.ink; if (look.shade) { x.shadowColor = dark(look.ink) ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.6)'; x.shadowBlur = 14 * k; x.shadowOffsetY = 3 * k; } const rows = slide.kind === 'timer' ? timerRows(slide, look, set, view.end === undefined ? slide.mins * 60 : (view.end - now) / 1000, ruler) : place(slide, look, set, view.size, ruler); for (const r of rows) { x.globalAlpha = r.soft ? 0.82 : 1; x.font = fontOf(r.px, look, r.bold); x.textAlign = r.align; x.direction = r.rtl ? 'rtl' : 'ltr'; x.fillText(r.s, r.x, r.y); } }
  }
  if (view.msg) { x.setTransform(k, 0, 0, k, ox, oy); x.globalAlpha = 1; x.shadowColor = 'transparent'; let px = 46; const f = s => { x.font = fontOf(s, { font: 'sans' }, true); return x.measureText(view.msg).width; }; while (px > 20 && f(px) > W - 120) px -= 2; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#ffffff'; x.fillRect(0, h - (px * 1.9) * k, w, px * 1.9 * k + 1); x.setTransform(k, 0, 0, k, ox, h - H * k); x.fillStyle = '#4c1d95'; x.textAlign = 'center'; x.direction = RTL.test(view.msg) ? 'rtl' : 'ltr'; x.fillText(view.msg, W / 2, H - px * 0.62, W - 80); }
  x.restore();
}
function timerRows(slide, look, set, secs, ruler) { const W = wide(set), rows = [], s = clock(secs), px = Math.min(330, 330 * (W - 200) / Math.max(1, ruler(s, 330, true))), title = slide.lines.join(' '); if (title) { let q = 90; while (q > 30 && ruler(title, q, look.bold) > W - 160) q -= 3; rows.push({ s: title, px: q, bold: look.bold, align: 'center', rtl: RTL.test(title), x: W / 2, y: 260 }); } rows.push({ s, px, bold: true, align: 'center', rtl: false, x: W / 2, y: title ? 590 : 565 }); return rows; }
export const dark = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 < 128; };
/** Measures words with the canvas, remembering what it measured at one size. */
export function rulerOn(x, look) { const seen = new Map(); return (s, px, bold) => { const key = (bold ? 'b' : 'n') + s; let w = seen.get(key); if (w === undefined) { x.font = fontOf(100, look, bold); w = x.measureText(s).width; seen.set(key, w); } return w * px / 100; }; }
/** The view for singers and speakers: words now, words next, clock, message. */
export function paintStage(x, w, h, view, now = Date.now()) {
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000000'; x.fillRect(0, 0, w, h); const k = h / H, W = w / k, look = { font: 'sans', bold: true, caps: false, size: 100 }, ruler = rulerOn(x, look), words = s => (s?.title ? [s.title] : []).concat(s?.lines ?? []); x.setTransform(k, 0, 0, k, 0, 0); x.textBaseline = 'alphabetic';
  const put = (l, y, high, top, color, bold) => { let px = top, rows = []; for (; px > 18; px -= 3) { rows = l.flatMap(s => wrap(s, W - 80, q => ruler(q, px, bold))); if (rows.length * px * 1.22 <= high) break; } x.fillStyle = color; x.font = fontOf(px, look, bold); rows.forEach((s, i) => { const rtl = RTL.test(s); x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.fillText(s, rtl ? W - 40 : 40, y + px * (0.95 + i * 1.22)); }); };
  const time = new Date(now), left = view.end === undefined ? '' : clock((view.end - now) / 1000); x.fillStyle = '#c4b5fd'; x.font = fontOf(44, look, true); x.direction = 'ltr'; x.textAlign = 'left'; x.fillText([view.head, view.mode !== 'show' ? view.off : ''].filter(Boolean).join('  ·  '), 40, 62, W - 420); x.textAlign = 'right'; x.fillText([left, `${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}`].filter(Boolean).join('   '), W - 40, 62);
  put(words(view.slide), 100, view.note ? 420 : 500, 110, view.mode === 'show' ? '#ffffff' : '#8b8b99', true); x.fillStyle = '#3b3550'; x.fillRect(40, 632, W - 80, 3); put(view.next ? words(view.next) : [], 650, 215, 62, '#fcd34d', false); if (view.note) { x.fillStyle = '#ffffff'; x.fillRect(0, 540, W, 84); x.fillStyle = '#b91c1c'; let px = 54; x.font = fontOf(px, look, true); while (px > 24 && x.measureText(view.note).width > W - 80) { px -= 2; x.font = fontOf(px, look, true); } x.textAlign = 'center'; x.fillText(view.note, W / 2, 582 + px * 0.36); } x.restore();
}
