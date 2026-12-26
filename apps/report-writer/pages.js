// Draws the finished document (compose in logic.js) on pages: justified lines, footnotes, tables that go on over pages, contents with page numbers.
import { Paper, A4, LETTER } from './paper.js';
import { roman, compose } from './logic.js';

export const MM = 72 / 25.4;
/** The height of a line, as Word has it for Times New Roman and Arial. */
export const TALL = 1.15;
const INK = '#000000', SOFT = '#444444', FACE = (b, i) => (b ? (i ? 'bolditalic' : 'bold') : i ? 'italic' : false), SOLO = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;

/** Breaks pieces into words with their widths: [{ segs: [{ s, face, size, up, w, u, to, href, note }], w, gap: a space before, br }]. */
export function wordsOf(type, c, size, bold = false) {
  const out = []; let now = null, gap = false; const put = (s, x, z = size, up = 0) => { const face = FACE(bold !== !!x.b && (bold || x.b), x.i), w = type.wide(s, face) * z; if (!now) out.push(now = { segs: [], w: 0, gap }); gap = false; now.segs.push({ s, face, size: z, up, w, u: x.u, to: x.to, note: x.note }); now.w += w; };
  for (const x of c) {
    if (x.br) { out.push({ br: true, segs: [], w: 0 }); now = null; gap = false; continue; } if (x.note) { put(String(x.note), x, size * 0.62, size * 0.36); continue; } const small = x.v ? size * 0.65 : size, up = x.v === 'sup' ? size * 0.34 : x.v === 'sub' ? -size * 0.14 : 0;
    for (const s of x.text.split(/([ \t]+)/)) { if (!s) continue; if (/^[ \t]+$/.test(s)) { now = null; gap = true; continue; } if (SOLO.test(s)) { for (const q of s) { put(q, x, small, up); if (SOLO.test(q)) now = null; } continue; } put(s, x, small, up); }
  } return out;
}
/** Words in lines no wider than room: [{ words: [{ x, … }], w, end: last line of a paragraph }]. first: the first line starts further in (or out, when below 0). */
export function linesOf(type, words, room, size, first = 0) {
  const gap = type.wide(' ') * size, out = []; let l = { words: [], w: 0, x: first }; const end = last => { l.end = last; out.push(l); l = { words: [], w: 0, x: 0 }; };
  for (let g of words) {
    if (g.br) { end(true); continue; } let need = (g.gap && l.words.length ? gap : 0) + g.w; if (l.words.length && l.x + l.w + need > room + 0.01) { end(false); need = g.w; }
    while (g.w > room - l.x + 0.01) {                                                                            // an address or word wider than the page is cut, after a sign when there is one
      const fit = []; let w = 0; const rest = []; for (const s of g.segs) { if (rest.length) { rest.push(s); continue; } if (w + s.w <= room - l.x) { fit.push(s); w += s.w; continue; } const q = [...s.s]; let k = 0, u = 0; while (k < q.length && w + (u += type.wide(q[k], s.face) * s.size) <= room - l.x) k++; const back = q.slice(0, k).join('').search(/[/\-_.?&=][^/\-_.?&=]*$/); if (back > k / 2) k = back + 1; if (!k && !fit.length) k = 1; const a = q.slice(0, k).join(''), b = q.slice(k).join(''); if (a) { const n = type.wide(a, s.face) * s.size; fit.push({ ...s, s: a, w: n }); w += n; } if (b) rest.push({ ...s, s: b, w: type.wide(b, s.face) * s.size }); }
      if (!rest.length) break; l.words.push({ segs: fit, w, gap: false }); l.w += w; end(false); g = { segs: rest, w: rest.reduce((n, s) => n + s.w, 0), gap: false }; need = g.w;
    }
    l.words.push(g); l.w += need;
  } if (l.words.length || !out.length) end(true); else out.at(-1).end = true; return out;
}
/** How wide each column of a table should be, in all `room`: wide columns share what the narrow ones leave. */
export function columns(type, rows, room, size, head, pad = 10) {
  const n = rows[0].length, long = Array(n).fill(0), least = Array(n).fill(0); rows.forEach((r, i) => r.forEach((c, k) => { const face = head && !i ? 'bold' : false; for (const l of c.split('\n')) long[k] = Math.max(long[k], type.wide(l, face) * size + pad + 1); for (const w of c.split(/\s+/)) least[k] = Math.max(least[k], Math.min(room / n * 1.6, type.wide(w, face) * size + pad + 1)); }));
  const sum = long.reduce((a, b) => a + b, 0); if (sum <= room) return long.map(v => v + (room - sum) * (v / sum)); const base = least.reduce((a, b) => a + b, 0); if (base >= room) return least.map(v => v / base * room); const more = long.map((v, i) => Math.max(0, v - least[i])), all = more.reduce((a, b) => a + b, 0) || 1; return least.map((v, i) => v + more[i] / all * (room - base));
}
export const isNumber = s => /^[-–−+(]?(?:[A-Z]{0,2}\p{Sc}\s?|(?:[A-Z]{3}|KSh|R)\s|N(?=\d))?[-–−]?\d[\d.,' ]*\)?\s?(?:%|\p{Sc}|\p{L}{1,4})?$/u.test(s.trim());
/** Columns of numbers stand on the right. */
export const rightOnes = (rows, head) => rows[0].map((_, k) => { const l = rows.slice(head ? 1 : 0).map(r => r[k]).filter(s => s.trim() && !/^[-–—]$/.test(s.trim())); return k > 0 && l.length > 0 && l.every(isNumber); });
export const room = r => { const [W, H] = r.paper === 'letter' ? LETTER : A4; return { W, H, L: r.left * MM, R: r.side * MM, T: r.side * MM, B: r.side * MM, w: W - (r.left + r.side) * MM }; };
export const picSize = (b, [iw, ih], G) => { const w = G.w * { s: 0.42, m: 0.7, l: 1 }[b.size], k = Math.min(w / iw, (G.H - G.T - G.B) * 0.62 / ih); return [iw * k, ih * k]; };
/** What stands on the title page, as groups with space between them. */
export function cover(d, W) {
  const f = d.front, up = s => (d.rule.caps ? s.toLocaleUpperCase() : s), l = s => s.split('\n').map(q => q.trim()).filter(Boolean), z = d.rule.size, g = [];
  if (f.logo) g.push([{ logo: f.logo }]); if (f.place.trim()) g.push(l(up(f.place)).map(s => ({ s, size: z + 1, bold: true }))); if (f.title.trim()) g.push([...l(up(f.title)).map(s => ({ s, size: z + 5, bold: true })), ...l(f.sub).map(s => ({ s, size: z + 1 }))]); if (f.by.trim()) g.push([{ s: W.by, size: z }, ...l(f.by).map(s => ({ s, size: z + 1, bold: true })), ...l(f.number).map(s => ({ s, size: z }))]); if (f.text.trim()) g.push(l(f.text).map(s => ({ s, size: z }))); if (f.guide.trim()) g.push(l(f.guide).map(s => ({ s, size: z }))); if (f.date.trim()) g.push(l(f.date).map(s => ({ s, size: z, bold: true }))); return g;
}
/** The title page: its lines, and how much space is between the groups. */
export function coverSet(type, d, W, G, pics) {
  const gs = cover(d, W).map(g => g.flatMap(x => { if (x.logo) { const i = pics.get(x.logo); if (!i) return []; const k = Math.min(110 / i.w, 90 / i.h); return [{ ...x, img: i, w: i.w * k, h: i.h * k }]; } return linesOf(type, wordsOf(type, [{ text: x.s }], x.size, x.bold), G.w * 0.94, x.size).map((l, i, all) => ({ ...x, l, h: x.size * TALL * 1.2, part: all.length > 1 ? i : 0 })); })).filter(g => g.length), tall = gs.flat().reduce((n, x) => n + x.h, 0), free = G.H - G.T - G.B - tall; return { gs, gap: Math.max(10, Math.min(90, gs.length > 1 ? free / (gs.length - 0.4) : 0)) };
}

/** Lays out everything. pics: Map id → { img, w, h }. Gives { paper, at: Map id → { page, y, label }, labels: the number of each page, main: index of the first page of the text }. */
export function layout(d, words, { fonts, type, pics }) {
  const D = compose(d, words); let known = new Map(), out = null; for (let n = 0; n < 5; n++) { out = once(d, D, { fonts, type, pics, known }); const same = [...out.at].every(([k, v]) => known.get(k)?.label === v.label); known = out.at; if (same) break; } return { ...out, D };
}
function once(d, D, { fonts, type, pics, known }) {
  const r = d.rule, G = room(r), p = new Paper(fonts, [G.W, G.H]), z = r.size, LH = z * TALL * r.line, after = r.indent ? 0 : r.line >= 1.5 ? 6 : 8, foot = z - 2, FH = foot * TALL, at = new Map(), labels = [], W = D.W, pending = [], low = G.H - G.B;
  let y = 0, fresh = true, notes = [], notesH = 0, sect = 'none', no = 0, main = 0, started = false;
  const room1 = () => low - notesH, close = () => { if (!p.pages.length) return; const n = p.pages.length - 1; if (notes.length) { let q = low - notesH + 6; p.box(G.L, q, 130, 0.6, INK); q += 5; for (const l of notes) { put(l, G.L, q, FH, foot, false, G.w); q += FH; } } notes = []; notesH = 0; const s = labels[n]; if (s) p.text(s, r.at === 'right' ? G.W - G.R : G.L + G.w / 2, G.H - Math.max(28, G.B * 0.5), { size: z - 1, align: r.at, page: n }); };
  const page = () => { close(); p.page(); no++; labels.push(sect === 'none' ? '' : sect === 'front' && r.roman ? roman(no) : String(no)); y = G.T; fresh = true; }, need = h => { if (y + h > room1() + 0.5 && !fresh) page(); };
  /** One line of words. just: spread over the whole width. */
  const put = (l, x, top, h, size, just, w, align) => {
    const gaps = l.words.filter((g, i) => i && g.gap).length, wide = w - l.x, extra = just && !l.end && gaps ? (wide - l.w) / gaps : 0, gap = type.wide(' ') * size; let q = x + l.x + (align === 'center' ? (wide - l.w) / 2 : align === 'right' ? wide - l.w : 0); const base = top + h - size * 0.27;
    let run = null; const flush = () => { if (run) p.text(run.s, run.x, run.y, { size: run.size, bold: run.face, color: INK }); run = null; };          // words that look the same go into one text, so that copying from the PDF gives whole lines
    l.words.forEach((g, i) => { if (i && g.gap) { q += gap + extra; } for (const s of g.segs) { const yy = base - s.up; if (run && !extra && run.face === s.face && run.size === s.size && run.y === yy && Math.abs(run.end + (g.gap && s === g.segs[0] && i ? gap : 0) - q) < 0.01) { run.s += (g.gap && s === g.segs[0] && i ? ' ' : '') + s.s; run.end = q + s.w; } else { flush(); run = { s: s.s, x: q, y: yy, size: s.size, face: s.face, end: q + s.w }; } if (s.u) p.path(`M${q.toFixed(2)} ${(base + size * 0.12).toFixed(2)}L${(q + s.w + (l.words[i + 1]?.gap && l.words[i + 1].segs[0].u && s === g.segs.at(-1) ? gap + extra : 0)).toFixed(2)} ${(base + size * 0.12).toFixed(2)}`, INK, { line: size * 0.05 }); if (s.to) jump(s.to, q, top, s.w, h); q += s.w; } }); flush();
  };
  const jump = (id, x, top, w, h) => pending.push([id, x, top, w, h, p.pages.length - 1]), noteLines = n => linesOf(type, wordsOf(type, [{ note: n }, { text: ' ' }, ...D.notes[n - 1]], foot), G.w, foot), here = (id, up = 0) => at.set(id, { page: p.pages.length - 1, y: Math.max(0, y - up), label: labels.at(-1) || '' });
  /** A paragraph, line by line; at least two lines stay together. */
  const para = (c, { x = 0, first = 0, size = z, lh = LH, just = true, bold = false, align, gap = after, keep = 0, mark } = {}) => {
    const w = G.w - x, l = linesOf(type, wordsOf(type, c, size, bold), w, size, first), extra = l.map(q => q.words.flatMap(g => g.segs).filter(s => s.note).flatMap(s => noteLines(s.note)));
    for (let i = 0; i < l.length; i++) {
      const more = extra[i].length ? extra[i].length * FH + (notes.length ? 0 : 14) : 0, left = l.length - i, tied = i === 0 ? Math.min(left, left === 3 && l.length === 3 ? 3 : 2) : left === 2 ? 2 : 1, cost = tied * lh + more + (left <= tied ? keep : 0); if (y + cost > room1() + 0.5 && !fresh) page();
      if (!i && mark) mark(); if (extra[i].length) { notes.push(...extra[i]); notesH += more; } put(l[i], G.L + x, y, lh, size, just && !align, w, align); y += lh; fresh = false;
    } y += gap;
  };
  const caption = (label, name, keep) => para([{ text: label + (name ? ': ' : ''), b: true }, ...(name ? [{ text: name }] : [])], { just: false, align: 'center', lh: z * TALL * 1.15, gap: 5, keep }), counts = []; let last = null;
  const item = b => {
    if (b.t === 'cover') { page(); const { gs, gap } = coverSet(type, d, W, G, pics); y = G.T; for (const g of gs) { for (const x of g) { if (x.img) p.picture(x.img.img, G.L + (G.w - x.w) / 2, y, x.w, x.h); else put(x.l, G.L, y, x.h, x.size, false, G.w, 'center'); y += x.h; } y += gap; } fresh = false; return; }
    if (b.t === 'section') { sect = b.k; if (b.k === 'main') { if (r.roman) no = 0; main = p.pages.length; started = false; } else no = p.pages.length ? 1 : 0; fresh = false; started = false; return; }
    if (b.t === 'head' && b.level === 0) {
      if (b.fresh || !started) { page(); started = true; } else { need(LH * 4 + 30); if (!fresh) y += 14; } const size = z + 2, lh = size * TALL * 1.25; if (b.id) { here(b.id); p.mark(b.over ? `${b.over}: ${b.text}` : `${b.no ? b.no + '  ' : ''}${b.text}`, 0, y); } const look = { size, lh, bold: true, just: false, gap: 0, keep: LH * 2 + 14, ...(b.center ? { align: 'center' } : {}) };
      if (b.over) para([{ text: b.over }], look); if (b.text) para([{ text: (b.no ? b.no + '  ' : '') + b.text }], look); y += 10; return;
    }
    if (b.t === 'head') { if (!fresh) y += 8 - Math.min(after, 6) + 2; const size = b.level === 1 ? z + 1 : z; para([...(b.no ? [{ text: b.no + '  ' }] : []), ...b.c.map(x => ({ ...x, i: b.level === 2 ? !x.i : x.i }))], { size, lh: size * TALL * 1.25, bold: true, just: false, gap: 4, keep: LH * 2 + 4, mark: () => { here(b.id, 4); p.mark(`${b.no ? b.no + '  ' : ''}${b.text}`, b.level, Math.max(0, y - 4)); } }); return; }
    if (b.t === 'p') { para(b.c, { align: b.align, first: r.indent && !b.align && last?.t === 'p' ? 28 : 0 }); return; } if (b.t === 'quote') { G.w -= 28; para(b.c, { x: 28, lh: z * TALL * Math.min(r.line, 1.15), size: z - 1, gap: after + 2 }); G.w += 28; return; }
    if (b.t === 'li') { counts.length = Math.min(counts.length, b.level + 1); if (last?.t !== 'li') counts.length = 0; const c = (counts[b.level] ??= { n: 0, ordered: b.ordered }); if (c.ordered !== b.ordered) { c.n = 0; c.ordered = b.ordered; } c.n++; const x = 22 + b.level * 20, n = b.ordered ? (b.level === 1 ? String.fromCharCode(96 + (c.n - 1) % 26 + 1) + '.' : b.level === 2 ? roman(c.n) + '.' : c.n + '.') : ['•', '–', '•'][b.level]; let page0 = -1, y0 = 0; para(b.c, { x, just: true, gap: after ? 3 : 0, mark: () => { page0 = p.pages.length - 1; y0 = y; } }); p.text(n, G.L + x - 6, y0 + LH - z * 0.27, { size: z, align: 'right', color: INK, page: page0 }); if (D.list[now + 1]?.t !== 'li') y += Math.max(0, after - 3); return; }
    if (b.t === 'entry') { const tab = b.no ? 30 : 28; if (b.no) { let y0 = 0, pg = 0; para(b.c, { x: tab, just: false, lh: z * TALL * Math.min(r.line, 1.5), gap: 6, mark: () => { y0 = y; pg = p.pages.length - 1; } }); p.text(`[${b.no}]`, G.L, y0 + z * TALL * Math.min(r.line, 1.5) - z * 0.27, { size: z, color: INK, page: pg }); } else para(b.c, { x: tab, first: -tab, just: false, lh: z * TALL * Math.min(r.line, 1.5), gap: 6 }); return; }
    if (b.t === 'next') { if (!fresh) page(); return; }
    if (b.t === 'pic') { const i = pics.get(b.pic); if (!i) return; const [w, h] = picSize(b, [i.w, i.h], G), under = z * TALL * 1.15 * 2 + (b.source ? 14 : 0) + 10; need(h + under + 6); if (!fresh) y += 4; here(b.id); p.picture(i.img, G.L + (G.w - w) / 2, y, w, h); y += h + 5; fresh = false; caption(b.label, b.name, b.source ? 14 : 0); if (b.source) para([{ text: b.source }], { size: z - 2, lh: (z - 2) * TALL, just: false, align: 'center', gap: 4 }); y += 6; return; }
    if (b.t === 'table') { table(b); return; }
    if (b.t === 'sign') { for (const s of b.rows) { need(58); y += 34; const a = G.w * 0.58, c = G.w * 0.26; p.box(G.L, y, a, 0.7, INK); p.box(G.L + G.w - c, y, c, 0.7, INK); p.text(s, G.L, y + z * 1.2, { size: z, color: INK }); p.text(W.date, G.L + G.w - c, y + z * 1.2, { size: z, color: INK }); y += z * 1.5 + 4; fresh = false; } y += 6; return; }
    if (b.t === 'toc') {
      const l = b.list === 'heads' ? D.heads : D.lists[b.list], lh = z * TALL * Math.min(1.25, r.line + 0.15); for (const [nth, h] of l.entries()) { const deep = h.level ?? 0, x = deep * 16, label = known.get(h.id)?.label ?? '', num = h.no ? h.no + '  ' : '', w = G.w - x - 40, set = linesOf(type, wordsOf(type, [{ text: num + h.text, b: b.list === 'heads' && !deep }], z), w, z, 0); need(set.length * lh + (deep || nth === l.length - 1 ? 0 : lh)); if (b.list === 'heads' && !deep && !fresh) y += 3; set.forEach((q, i) => { put(q, G.L + x + (i ? 14 : 0), y, lh, z, false, w); if (i === set.length - 1) { const from = G.L + x + (i ? 14 : 0) + q.w + 5, wide = type.wide(label) * z, to = G.L + G.w - wide - 4, dot = type.wide('.') * z * 1.7; for (let k = Math.floor((G.L + G.w - 24) / dot) * dot; k > from; k -= dot) if (k < to) p.text('.', k, y + lh - z * 0.27, { size: z, color: SOFT }); p.text(label, G.L + G.w, y + lh - z * 0.27, { size: z, align: 'right', color: INK }); } jump(h.id, G.L + x, y, G.w - x, lh); y += lh; fresh = false; }); }
    }
  };
  function table(b) {
    const s = z - 1, step = s * TALL * 1.12, pad = 5, ws = columns(type, b.rows, G.w, s, b.head), xs = ws.reduce((l, w) => [...l, l.at(-1) + w], [G.L]), right = rightOnes(b.rows, b.head), rows = b.rows.map((q, i) => q.map((c, k) => linesOf(type, wordsOf(type, c.split('\n').flatMap((t, n) => [...(n ? [{ br: true }] : []), { text: t }]), s, b.head && !i), ws[k] - pad * 2, s))), tall = q => Math.max(1, ...q.map(c => c.length)) * step + 6, line = (yy, w = 0.6) => p.box(G.L, yy - w / 2, G.w, w, INK), sides = (a, c) => { if (r.grid) for (const x of xs) p.box(x - 0.3, a, 0.6, c - a, INK); };
    const head = b.head ? rows[0] : null, bodyRows = rows.slice(b.head ? 1 : 0), draw = (q, from, n) => { const h = Math.min(tall(q), n * step + 6); q.forEach((c, k) => c.slice(from, from + n).forEach((l, i) => put(l, xs[k] + pad, y + 3 + i * step, step, s, false, ws[k] - pad * 2, right[k] ? 'right' : undefined))); sides(y, y + h); y += h; fresh = false; }, top = () => { line(y, r.grid ? 0.6 : 1.2); if (head) { draw(head, 0, 99); line(y); } };
    if (!fresh) y += 4; const firstTall = (head ? tall(head) : 0) + Math.min(tall(bodyRows[0] ?? head), 160); need(firstTall + z * TALL * 2.6 + 10); here(b.id); caption(b.label, b.name, firstTall); top();
    for (const q of bodyRows) { const all = Math.max(1, ...q.map(c => c.length)); if (y + tall(q) > room1() && tall(q) < (low - G.T) * 0.5) { line(y); page(); top(); } let from = 0; while (from < all) { let n = Math.min(all - from, Math.floor((room1() - y - 6) / step)); if (n < 1) { line(y); page(); top(); continue; } draw(q, from, n); from += n; if (from < all) { line(y); page(); top(); } } if (r.grid) line(y); }
    line(y, r.grid ? 0.6 : 1.2); y += 3; if (b.source) para([{ text: b.source }], { size: z - 2, lh: (z - 2) * TALL, just: false, gap: 0 }); y += 10;
  }
  let now = 0; for (; now < D.list.length; now++) { const b = D.list[now]; if (!['cover', 'section', 'head'].includes(b.t) && !p.pages.length) page(); item(b); last = b; } if (!p.pages.length) page(); close();
  for (const [id, x, top, w, h, pg] of pending) { const q = at.get(id); if (q) p.jump(q.page, q.y, x, top, w, h, pg); } return { paper: p, at, labels, main, G };
}
