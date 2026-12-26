// Draws a finished letter on pages (for the screen and the PDF) and prepares a typed one for Word. Sizes are in points.
export const PAPERS = { a4: [595.276, 841.89], letter: [612, 792] };
export const SIDES = { narrow: 42, normal: 64, wide: 85 };
const CM = 28.3465;
const INK = '#17121f', SOFT = '#5b5468', PALE = '#ece5fd', WARN = '#fde7c7', RULE = '#8d879a';
const place = (align, x, room, w) => (align === 'right' ? x + room - w : align === 'center' ? x + (room - w) / 2 : x);
/** look: from the letter. pics: { sign, logo and pictures by address: something Paper can draw, with width and height }. mark: shows what was filled in. Returns how many pages were added. */
export function drawLetter(p, blocks, look, { type, pics = {}, mark = false, gap = 0, pageOf = (a, b) => `${a} / ${b}` }) {
  const [W, H] = PAPERS[look.paper] ?? PAPERS.a4, M = SIDES[look.side] ?? 64, top = Math.min(M, 56), w = W - 2 * M, low = H - top, first = p.pages.length, size = look.size; let y = top; const page = () => { p.page([W, H]); y = top; }, need = h => { if (y + h > low && y > top) page(); };
  /** Pieces in lines no wider than room: [{ list: [{ s, b, u, f, miss, x, w } or { img, x, w, h }], w, h }]. */
  const flow = (c, room, z, bold) => {
    const out = [{ list: [], w: 0, h: 0 }], next = () => out.push({ list: [], w: 0, h: 0 }), push = (s, k, b, n) => { const l = out.at(-1), q = l.list.at(-1); if (q && !q.img && q.b === b && !!q.u === !!k.u && !!q.f === !!k.f) { q.s += s; q.w += n; } else l.list.push({ s, b, u: k.u, f: k.f, miss: k.miss, x: l.w, w: n }); l.w += n; };
    const words = []; for (const k of c) { if (k.br) { words.push({ br: true }); continue; } if (k.img) { words.push({ img: k }); continue; } const b = !!(bold || k.b); for (const s of k.text.split(/( +)/)) if (s) words.push({ s, k, b, n: type.wide(s, b) * z, gap: s[0] === ' ' }); }
    for (let i = 0; i < words.length; i++) {
      const o = words[i], l = out.at(-1); if (o.br) { next(); continue; } if (o.img) { const pic = pics[o.img.img]; if (!pic) continue; let pw = o.img.w ?? pic.width * 0.75, ph = o.img.h ?? pic.height * 0.75; const k = Math.min(1, room / pw, (low - top) / ph); pw *= k; ph *= k; if (l.w && l.w + pw > room) next(); const at = out.at(-1); at.list.push({ img: pic, x: at.w, w: pw, h: ph }); at.w += pw; at.h = Math.max(at.h, ph); continue; }
      if (o.gap) { if (l.w || !l.list.length) push(o.s, o.k, o.b, o.n); continue; } let whole = o.n; for (let j = i + 1; j < words.length && words[j].s && !words[j].gap; j++) whole += words[j].n;                       // a word can change its look halfway
      if (l.w && l.w + (whole > room ? o.n : whole) > room + 0.01 && !(i && words[i - 1].s && !words[i - 1].gap && whole <= room)) { while (l.list.length && !l.list.at(-1).img && !l.list.at(-1).s.trim()) l.w -= l.list.pop().w; next(); } if (o.n > room) { for (const s of type.lines(o.s, room, z, o.b)) { if (out.at(-1).w) next(); push(s, o.k, o.b, type.wide(s, o.b) * z); } continue; } push(o.s, o.k, o.b, o.n);
    }
    for (const l of out) { const q = l.list.at(-1); if (q?.s && / $/.test(q.s)) { const t = q.s.trimEnd(), n = type.wide(t, q.b) * z; l.w += n - q.w; q.w = n; q.s = t; } } return out;
  };
  const tall = (l, step) => Math.max(step, l.h ? l.h + 4 : 0), put = (l, x, at, z, step, color = INK) => { const base = at + tall(l, step) - step + step * 0.5 + z * 0.35; for (const q of l.list) { if (q.img) { p.picture(q.img, x + q.x, at + tall(l, step) - q.h - (l.list.length > 1 ? step * 0.25 : 2), q.w, q.h); continue; } if (mark && q.f && q.s.trim()) p.box(x + q.x - 1, base - z * 0.95, q.w + 2, z * 1.3, q.miss ? WARN : PALE); if (!q.s.trim()) continue; const led = q.s.length - q.s.trimStart().length, off = led ? type.wide(q.s.slice(0, led), q.b) * z : 0; p.text(q.s.trim(), x + q.x + off, base, { size: z, bold: q.b, color }); if (q.u) p.box(x + q.x + off, base + z * 0.13, q.w - off, z * 0.055, color); } };
  page(); if (look.head === 'paper') y = Math.max(top, look.room * CM);
  if (look.head === 'made') {
    if (pics.logo) { const h = 58, k = Math.min(h / pics.logo.height, Math.min(w, 200) / pics.logo.width), lw = pics.logo.width * k, lh = pics.logo.height * k; p.picture(pics.logo, place(look.align, M, w, lw), y, lw, lh); y += lh + 6; } if (look.name.trim()) for (const s of type.lines(look.name.trim(), w, 17, true)) { p.text(s, place(look.align, M, w, type.wide(s, true) * 17), y + 15, { size: 17, bold: true, color: look.ink ?? look.color }); y += 22; }
    for (const raw of look.lines.split('\n').filter(s => s.trim())) for (const s of type.lines(raw.trim(), w, 9.5, false)) { p.text(s, place(look.align, M, w, type.wide(s, false) * 9.5), y + 9.5, { size: 9.5, color: SOFT }); y += 13; } y += 5; p.box(M, y, w, 1.5, look.color); y += 20;
  }
  const count = []; blocks.forEach((b, n) => {
    if (b.t === 'table') {
      const cols = Math.max(1, ...b.rows.map(r => r.length)), z = size * 0.95, step = z * 1.32, cw = w / cols; for (const [i, r] of b.rows.entries()) { const cells = Array.from({ length: cols }, (_, k) => flow(r[k] ?? [], cw - 10, z, b.head && !i)); let from = 0; const lines = Math.max(...cells.map(c => c.length)), whole = Math.max(...cells.map(c => c.reduce((s, l) => s + tall(l, step), 0))) + 8; if (whole <= low - top) need(whole); while (from < lines) { let h = 8, to = from; while (to < lines) { const more = Math.max(...cells.map(c => (c[to] ? tall(c[to], step) : 0))); if (to > from && y + h + more > low) break; h += more; to++; } cells.forEach((c, k) => { let at = y + 4; for (const l of c.slice(from, to)) { put(l, M + k * cw + 5, at, z, step); at += tall(l, step); } }); for (let k = 0; k <= cols; k++) p.box(M + k * cw - 0.3, y, 0.6, h, RULE); p.box(M, y - 0.3, w, 0.6, RULE); p.box(M, y + h - 0.3, w, 0.6, RULE); y += h; from = to; if (from < lines) page(); } } y += Math.max(6, gap); return;
    }
    if (b.t === 'hr') { need(12); p.box(M, y + 6, w, 0.7, RULE); y += 12; return; } const c = b.c ?? (b.text ?? '').split('\n').flatMap((s, i) => [...(i ? [{ br: true }] : []), { text: s }]), head = b.t === 'h', z = head ? (b.level === 1 ? size * 1.5 : size * 1.15) : size, step = z * 1.36; let side = b.t === 'quote' ? 20 : 0, sign = '';
    if (b.t === 'li') { const at = Math.min(6, b.level ?? 0); count.length = at + 1; if (blocks[n - 1]?.t !== 'li' && !at) count[0] = 0; count[at] = (count[at] ?? 0) + (b.ordered ? 1 : 0); if (!b.ordered) count[at] = 0; side = 20 * (at + 1); sign = b.ordered ? count[at] + '.' : '•'; }
    const lines = flow(c, w - side, z, head); if (head) { if (n && blocks[n - 1].c?.length) y += size * 0.5; need(lines.length * step + size * 2.8); }
    lines.forEach((l, i) => { const h = tall(l, step), left = lines.length - i; if (y + h > low + 0.5 || (lines.length > 2 && ((i === 0 && y + h * 2 > low) || (left === 2 && y + h * 2 > low && y + h <= low)))) { if (y > top) page(); } if (!i && sign) p.text(sign, M + side - 7 - (b.ordered ? type.wide(sign, false) * z : 5), y + h - step * 0.5 + z * 0.35, { size: z, color: INK }); if (l.list.length || lines.length > 1 || !gap) { put(l, place(b.align, M + side, w - side, l.w), y, z, step); y += h; } }); y += head ? size * 0.35 : gap;
  });
  const total = p.pages.length - first; if (look.numbers && total > 1) for (let i = 0; i < total; i++) p.text(pageOf(i + 1, total), W / 2, H - top / 2 - 2, { size: 8.5, color: SOFT, align: 'center', page: first + i }); return total;
}
/** The same letter as blocks for writeDocx: letterhead in front, pictures as addresses. pics: { sign, logo } as { url, width, height }. */
export function forWord(blocks, look, pics) {
  const out = [], side = look.align === 'left' ? {} : { align: look.align }; if (look.head === 'paper') for (let i = Math.round(Math.max(0, look.room * CM - 56) / (look.size * 1.36)); i > 0; i--) out.push({ t: 'p', c: [] });
  if (look.head === 'made') { if (pics.logo) { const k = Math.min(58 / pics.logo.height, 200 / pics.logo.width); out.push({ t: 'p', ...side, c: [{ img: pics.logo.url, text: '', w: pics.logo.width * k, h: pics.logo.height * k }] }); } if (look.name.trim()) out.push({ t: 'p', ...side, c: [{ text: look.name.trim(), b: true, size: 17, color: look.ink ?? look.color }] }); for (const s of look.lines.split('\n')) if (s.trim()) out.push({ t: 'p', ...side, c: [{ text: s.trim(), size: 9.5, color: SOFT }] }); out.push({ t: 'hr' }, { t: 'p', c: [] }); }
  for (const b of blocks) out.push(b.c ? { ...b, c: b.c.flatMap(k => (k.img ? (pics[k.img] ? [{ ...k, img: pics[k.img].url }] : []) : [k])) } : b); return out.length ? out : [{ t: 'p', c: [] }];
}
