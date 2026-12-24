// Works out where every photo goes. Nothing here draws: each page is a plain list of things to draw, in millimetres (or pixels for screens).

/** Page sizes, upright: [width, height, unit]. */
export const PAPERS = { a4: [210, 297, 'mm'], letter: [215.9, 279.4, 'mm'], a3: [297, 420, 'mm'], a5: [148, 210, 'mm'], p10x15: [102, 152, 'mm'], p13x18: [127, 178, 'mm'], p20x25: [203, 254, 'mm'], p20x20: [203, 203, 'mm'], post: [1080, 1080, 'px'], tall: [1080, 1350, 'px'], story: [1080, 1920, 'px'], screen: [1080, 1920, 'px'] };
/** Real sizes of photo prints in millimetres. */
export const PRINTS = { s9x13: [89, 127], s10x15: [102, 152], s13x18: [127, 178], s15x20: [152, 203], s20x25: [203, 254], wallet: [64, 89], small: [50, 75], square: [89, 89], id35: [35, 45], id2in: [51, 51] };
export const SHAPES = { keep: 0, square: 1, tall: 4 / 5, wide: 16 / 9, story: 9 / 16, print: 3 / 2 };
export const MOST = 300;
export const MOST_COLLAGE = 60;
export const START = {
  mode: 'collage', paper: 'a4', side: false, own: [200, 150], gap: 1.5, margin: 3, round: 0, back: '#ffffff', layout: 'fit', tree: null, title: '', titleAt: 'top', titleSize: 5, titleColor: '#1e1038', font: 'sans',
  sheet: 'a4', sheetSide: false, size: 's10x15', ownPrint: [100, 100], sheetMargin: 5, sheetGap: 0, fit: 'fill', edge: 0, cut: 'lines',
  contactPaper: 'a4', contactSide: false, cols: 4, rows: 5, under: 'name', contactTitle: '',
  frame: 'plain', width: 6, color: '#ffffff', shape: 'keep', fill: 'color', file: 'jpeg',
};
const num = (v, lo, hi, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or), one = (v, list, or) => (list.includes(v) ? v : or), color = (v, or) => (/^#[0-9a-f]{6}$/i.test(v) ? v : or), words = v => (typeof v === 'string' ? v.slice(0, 200) : ''), pair = (v, lo, hi, or) => (Array.isArray(v) && v.length === 2 ? v.map((x, i) => num(x, lo, hi, or[i])) : [...or]);
/** Saved settings may be old or damaged: every value is checked. */
export function tidy(s) {
  const d = START, o = s && typeof s === 'object' ? s : {}, yes = k => o[k] === true, papers = [...Object.keys(PAPERS), 'own'], mm = papers.filter(k => k === 'own' ? false : PAPERS[k][2] === 'mm');
  return { mode: one(o.mode, ['collage', 'print', 'contact', 'border'], d.mode), paper: one(o.paper, papers, d.paper), side: yes('side'), own: pair(o.own, 20, 600, d.own), gap: num(o.gap, 0, 10, d.gap), margin: num(o.margin, 0, 15, d.margin), round: num(o.round, 0, 50, d.round), back: color(o.back, d.back), layout: words(o.layout) || d.layout, tree: goodTree(o.tree) ? o.tree : null, title: words(o.title), titleAt: one(o.titleAt, ['top', 'bottom'], d.titleAt), titleSize: num(o.titleSize, 2, 14, d.titleSize), titleColor: color(o.titleColor, d.titleColor), font: one(o.font, ['sans', 'serif', 'hand'], d.font),
    sheet: one(o.sheet, mm, d.sheet), sheetSide: yes('sheetSide'), size: one(o.size, [...Object.keys(PRINTS), 'own'], d.size), ownPrint: pair(o.ownPrint, 10, 400, d.ownPrint), sheetMargin: num(o.sheetMargin, 0, 30, d.sheetMargin), sheetGap: num(o.sheetGap, 0, 20, d.sheetGap), fit: one(o.fit, ['fill', 'whole'], d.fit), edge: num(o.edge, 0, 15, d.edge), cut: one(o.cut, ['lines', 'corners', 'none'], d.cut),
    contactPaper: one(o.contactPaper, mm, d.contactPaper), contactSide: yes('contactSide'), cols: Math.round(num(o.cols, 1, 10, d.cols)), rows: Math.round(num(o.rows, 1, 14, d.rows)), under: one(o.under, ['name', 'number', 'none'], d.under), contactTitle: words(o.contactTitle),
    frame: one(o.frame, ['plain', 'line', 'instant'], d.frame), width: num(o.width, 0, 25, d.width), color: color(o.color, d.color), shape: one(o.shape, Object.keys(SHAPES), d.shape), fill: one(o.fill, ['color', 'blur'], d.fill), file: one(o.file, ['jpeg', 'png'], d.file) };
}
/** A photo: { id, name, w, h, turn, x, y, zoom, copies, size, caption }. x and y say which part shows when it is cropped: 0 = left/top, 1 = right/bottom. */
export const newPhoto = (id, name, w, h) => ({ id, name, w, h, turn: 0, x: 0.5, y: 0.5, zoom: 1, copies: 1, size: '', caption: '' });
export function tidyPhoto(p) { if (!p || typeof p.id !== 'string' || !(p.w > 0) || !(p.h > 0)) return null; return { id: p.id, name: words(p.name), w: p.w, h: p.h, turn: Math.round(num(p.turn, 0, 3, 0)), x: num(p.x, 0, 1, 0.5), y: num(p.y, 0, 1, 0.5), zoom: num(p.zoom, 1, 5, 1), copies: Math.round(num(p.copies, 0, 200, 1)), size: p.size in PRINTS || p.size === 'own' ? p.size : '', caption: words(p.caption), order: num(p.order, 0, 1e6, 0) }; }
export const shapeOf = p => (p.turn % 2 ? p.h / p.w : p.w / p.h);
export function pageSize(kind, side, own) { const [a, b, unit] = kind === 'own' ? [own[0], own[1], 'mm'] : PAPERS[kind]; return kind !== 'own' && (side || kind === 'screen') ? [b, a, unit] : [a, b, unit]; }

/* ---------- a photo in its place ---------- */
/** How a photo is drawn in a space of w x h: k = scale, dx and dy = shift from the middle, spare = how much is hidden each way. */
export function view(p, w, h, fit = 'fill') { const pw = p.turn % 2 ? p.h : p.w, ph = p.turn % 2 ? p.w : p.h; if (fit === 'whole') return { k: Math.min(w / pw, h / ph), dx: 0, dy: 0, spare: [0, 0] }; const k = Math.max(w / pw, h / ph) * p.zoom, spare = [Math.max(0, pw * k - w), Math.max(0, ph * k - h)]; return { k, dx: spare[0] * (0.5 - p.x), dy: spare[1] * (0.5 - p.y), spare }; }
/** Moves the picture by this much inside its space. */
export function slide(p, w, h, dx, dy) { const { spare } = view(p, w, h), at = (v, s, d) => (s > 1e-6 ? Math.max(0, Math.min(1, v - d / s)) : v); return { x: at(p.x, spare[0], dx), y: at(p.y, spare[1], dy) }; }
/** Dots per inch a photo has at this size in millimetres. */
export const sharpness = (p, w, h, fit) => 25.4 / view(p, w, h, fit).k;

/* ---------- collage layouts ---------- */
// A layout is a tree. A leaf is { s }, a branch { s, d: 'row' | 'col', k: [...] }. s is the share of the parent's length.
const leaf = s => ({ s }), split = (d, k, s = 1) => { if (k.length === 1) return { ...k[0], s }; const sum = k.reduce((n, c) => n + c.s, 0); return { s, d, k: k.map(c => ({ ...c, s: c.s / sum })) }; };
export const leaves = n => (n.k ? n.k.reduce((sum, c) => sum + leaves(c), 0) : 1);
function goodTree(n, depth = 0) { return !!n && typeof n === 'object' && n.s > 0 && n.s <= 1.001 && depth < 6 && (n.k === undefined || (Array.isArray(n.k) && n.k.length > 1 && n.k.length <= MOST_COLLAGE && (n.d === 'row' || n.d === 'col') && n.k.every(c => goodTree(c, depth + 1)))); }
/** Places a layout in a box [x, y, w, h]. cells follow the photo order; bars are the draggable lines between them. */
export function place(tree, box, gap) {
  const cells = [], bars = []; const walk = (n, [x, y, w, h], path) => {
    if (!n.k) { cells.push([x, y, w, h]); return; } const row = n.d === 'row', room = Math.max(0, (row ? w : h) - gap * (n.k.length - 1)); let at = row ? x : y;
    n.k.forEach((c, i) => { const len = room * c.s; if (i) bars.push({ path, i, row, room, box: row ? [at - gap, y, gap, h] : [x, at - gap, w, gap] }); walk(c, row ? [at, y, len, h] : [x, at, w, len], [...path, i]); at += len + gap; });
  }; walk(tree, box, []); return { cells, bars };
}
/** Moves one line by a share of its length; the two sides keep at least a small size. */
export function pull(tree, bar, by) { const t = structuredClone(tree); let n = t; for (const i of bar.path) n = n.k[i]; const a = n.k[bar.i - 1], b = n.k[bar.i], both = a.s + b.s, least = Math.min(both / 2, 0.06); a.s = Math.max(least, Math.min(both - least, a.s + by)); b.s = both - a.s; return t; }
const share = (n, rows) => Array.from({ length: rows }, (_, i) => Math.floor((n + i) / rows)), group = (d, counts) => split(d, counts.map(c => split(d === 'col' ? 'row' : 'col', Array.from({ length: c }, () => leaf(1)))));
/** Cuts a list of numbers into r stretches with sums as equal as possible. */
export function balance(list, r) {
  const n = list.length, sum = [0]; for (const v of list) sum.push(sum.at(-1) + v); const goal = sum[n] / r, best = Array.from({ length: r + 1 }, () => new Array(n + 1).fill(Infinity)), from = best.map(b => b.map(() => 0)); best[0][0] = 0;
  for (let k = 1; k <= r; k++) for (let i = k; i <= n; i++) for (let j = k - 1; j < i; j++) { const c = best[k - 1][j] + (sum[i] - sum[j] - goal) ** 2; if (c < best[k][i]) { best[k][i] = c; from[k][i] = j; } } const out = []; for (let k = r, i = n; k; k--) { out.unshift(i - from[k][i]); i = from[k][i]; } return out;
}
/** Rows (or columns) in which every photo keeps nearly its own shape. */
function fitted(shapes, aspect) {
  let best = null; for (const d of ['col', 'row']) { const list = d === 'col' ? shapes : shapes.map(s => 1 / s), page = d === 'col' ? aspect : 1 / aspect; for (let r = 1; r <= shapes.length; r++) { const counts = balance(list, r); let i = 0; const lines = counts.map(c => list.slice(i, i += c)), tall = lines.map(l => 1 / l.reduce((a, b) => a + b, 0)), off = Math.abs(Math.log(tall.reduce((a, b) => a + b, 0) * page)); if (!best || off < best.off - 1e-9) best = { off, tree: split(d, lines.map((l, j) => split(d === 'col' ? 'row' : 'col', l.map(leaf), tall[j]))) }; } } return best.tree;
}
/** Up to ten layouts for these photos: [{ id, tree }]. The first keeps the photos' own shapes. */
export function layouts(photos, aspect) {
  const n = photos.length; if (!n) return []; const shapes = photos.map(shapeOf), all = [], seen = new Set(), add = (id, tree, kind) => { const { cells } = place(tree, [0, 0, aspect, 1], 0), key = cells.map(c => c.map(v => v.toFixed(2)).join()).sort().join('|'); if (seen.has(key)) return; seen.add(key); all.push({ id, tree, kind, cost: cells.reduce((s, c, i) => s + Math.abs(Math.log(c[2] / c[3] / shapes[i])), 0) / n + (kind ? 0 : (cells.reduce((s, c) => Math.max(s, c[2] * c[3]), 0) / cells.reduce((s, c) => Math.min(s, c[2] * c[3]), 9) - 1) * 0.1) }); };
  add('fit', fitted(shapes, aspect), 'fit'); for (let r = 1; r <= n; r++) { add('r' + r, group('col', share(n, r)), ''); add('c' + r, group('row', share(n, r)), ''); add('R' + r, group('col', share(n, r).reverse()), ''); }
  if (n > 2) for (const [side, d, first] of [['l', 'row', true], ['t', 'col', true], ['b', 'col', false], ['r', 'row', false]]) for (let lines = 1; lines <= Math.min(3, n - 1); lines++) { const rest = group(d, share(n - 1, lines)), part = Math.min(0.5, 0.2 + lines * 0.13); if (!first && side === 'r' && n > 12) continue; const flat = lines === 1 ? { ...split(d === 'row' ? 'col' : 'row', Array.from({ length: n - 1 }, () => leaf(1))), s: part } : { ...rest, s: part }; add(side + 'g' + lines, split(d, first ? [leaf(1 - part), flat] : [flat, leaf(1 - part)]), 'big'); }
  const by = (a, b) => a.cost - b.cost, plain = all.filter(a => !a.kind).sort(by).slice(0, 5), big = all.filter(a => a.kind === 'big').sort(by).slice(0, 9 - plain.length); return [all[0], ...plain, ...big].map(({ id, tree }) => ({ id, tree }));
}

/* ---------- pages ---------- */
const title = (s, x, y, w, size, ink, font) => ({ t: 'text', s, x: x + w / 2, y, size, max: w, color: ink, font, bold: true });
export function collagePage(photos, s) {
  const [w, h, unit] = pageSize(s.paper, s.side, s.own), short = Math.min(w, h), m = s.margin / 100 * short, gap = s.gap / 100 * short, size = s.titleSize / 100 * h, band = s.title.trim() ? size * 1.5 : 0, box = [m, m + (s.titleAt === 'top' ? band : 0), w - m * 2, h - m * 2 - band], list = photos.slice(0, MOST_COLLAGE);
  const items = []; if (band) items.push(title(s.title.trim(), m || short * 0.03, s.titleAt === 'top' ? Math.max(m, size * 0.3) + size * 0.55 : h - Math.max(m, size * 0.3) - size * 0.55, w - (m || short * 0.03) * 2, size, s.titleColor, s.font));
  if (!list.length) return { w, h, unit, back: s.back, items, bars: [], area: box }; const { cells, bars } = place(s.tree, box, gap); cells.forEach(([x, y, cw, ch], i) => items.push({ t: 'photo', p: i, x, y, w: cw, h: ch, round: Math.min(cw, ch) * s.round / 100, fit: 'fill' })); return { w, h, unit, back: s.back, items, bars, area: box };
}
/** Puts boxes [{ w, h }] on as few pages as possible. Returns pages of { i, x, y, w, h, spin }, or null when one is too big. */
export function pack(boxes, W, H, gap = 0) {
  const e = 1e-6, fits = (w, h) => w <= W + e && h <= H + e; if (boxes.some(b => !fits(b.w, b.h) && !fits(b.h, b.w))) return null; const given = boxes.map((_, i) => i), sorted = [...given].sort((a, b) => Math.max(boxes[b].w, boxes[b].h) - Math.max(boxes[a].w, boxes[a].h) || boxes[b].w * boxes[b].h - boxes[a].w * boxes[a].h); let best = null;
  const run = (order, way) => {
    const pages = [], spot = (page, w, h, spin) => { let top = null; for (const f of page.free) if (w <= f[2] + e && h <= f[3] + e && (!top || f[1] < top.y - e || (f[1] < top.y + e && f[0] < top.x))) top = { x: f[0], y: f[1], w, h, spin }; return top; };
    for (const i of order) { const w = boxes[i].w + gap, h = boxes[i].h + gap, ways = way === 'keep' ? [[w, h, 0]] : way === 'turn' ? [[h, w, 1]] : way === 'keep+' ? [[w, h, 0], [h, w, 1]] : [[h, w, 1], [w, h, 0]]; let at = null, page = null; for (const g of pages) { for (const [a, b, c] of ways) if ((at = spot(g, a, b, c))) break; if (at) { page = g; break; } }
      if (!at) { page = { free: [[0, 0, W + gap, H + gap]], items: [] }; for (const [a, b, c] of [...ways, [w, h, 0], [h, w, 1]]) if ((at = spot(page, a, b, c))) break; pages.push(page); if (best && pages.length > best.pages.length) return; }
      page.items.push({ i, x: at.x, y: at.y, w: at.w - gap, h: at.h - gap, spin: at.spin }); const next = [];
      for (const f of page.free) { const [x, y, fw, fh] = f; if (at.x >= x + fw - e || at.x + at.w <= x + e || at.y >= y + fh - e || at.y + at.h <= y + e) { next.push(f); continue; } if (at.x > x + e) next.push([x, y, at.x - x, fh]); if (at.x + at.w < x + fw - e) next.push([at.x + at.w, y, x + fw - at.x - at.w, fh]); if (at.y > y + e) next.push([x, y, fw, at.y - y]); if (at.y + at.h < y + fh - e) next.push([x, at.y + at.h, fw, y + fh - at.y - at.h]); }
      page.free = next.filter((a, j) => !next.some((b, k) => k !== j && a[0] >= b[0] - e && a[1] >= b[1] - e && a[0] + a[2] <= b[0] + b[2] + e && a[1] + a[3] <= b[1] + b[3] + e && (k < j || a.some((v, q) => Math.abs(v - b[q]) > e)))); }
    const spun = pages.reduce((n, g) => n + g.items.filter(x => x.spin).length, 0); if (!best || pages.length < best.pages.length || (pages.length === best.pages.length && spun < best.spun)) best = { pages, spun };
  };
  for (const order of [given, sorted]) for (const way of ['keep', 'keep+', 'turn', 'turn+']) run(order, way); return best.pages.map(g => g.items);
}
export function printSize(p, s) { const kind = p.size || s.size, [a, b] = kind === 'own' ? s.ownPrint : PRINTS[kind]; return kind !== 'own' && shapeOf(p) > 1 ? [b, a] : [a, b]; }
/** { pages, tooBig }: photos at their true size, with lines to cut along. */
export function printPages(photos, s) {
  const [w, h, unit] = pageSize(s.sheet, s.sheetSide), m = s.sheetMargin, boxes = []; photos.forEach((p, i) => { const [a, b] = printSize(p, s); for (let c = 0; c < p.copies; c++) boxes.push({ p: i, w: a, h: b }); });
  const W = w - m * 2, H = h - m * 2, tooBig = photos.filter(p => { const [a, b] = printSize(p, s); return p.copies && !((a <= W && b <= H) || (b <= W && a <= H)); }), ok = boxes.filter(b => !tooBig.includes(photos[b.p])), packed = pack(ok, W, H, s.sheetGap) ?? [];
  return { tooBig, pages: packed.map(list => { const items = []; for (const b of list) { const x = b.x + m, y = b.y + m, edge = Math.min(s.edge, b.w / 3, b.h / 3); items.push({ t: 'photo', p: ok[b.i].p, x: x + edge, y: y + edge, w: b.w - edge * 2, h: b.h - edge * 2, round: 0, fit: s.fit, spin: b.spin }); if (s.cut !== 'none') items.push({ t: 'cut', kind: s.cut, x, y, w: b.w, h: b.h }); } return { w, h, unit, back: '#ffffff', items: [...items.filter(i => i.t === 'photo'), ...items.filter(i => i.t === 'cut')], bars: [] }; }) };
}
/** How many copies of this photo fill the last page without starting a new one. */
export function fillCopies(photos, i, s) { const at = n => printPages(photos.map((p, j) => (j === i ? { ...p, copies: n } : p)), s), now = Math.max(1, at(Math.max(1, photos[i].copies)).pages.length); let n = Math.max(1, photos[i].copies); while (n < 200 && at(n + 1).pages.length <= now) n++; return n; }
export function contactPages(photos, s) {
  const [w, h, unit] = pageSize(s.contactPaper, s.contactSide), m = 10, gap = 4, head = s.contactTitle.trim() ? 12 : 0, per = s.cols * s.rows, cw = (w - m * 2 - gap * (s.cols - 1)) / s.cols, ch = (h - m * 2 - head - gap * (s.rows - 1)) / s.rows, line = s.under === 'none' ? 0 : Math.min(5, ch * 0.2), pages = [];
  for (let from = 0; from < photos.length; from += per) { const items = []; if (head) items.push(title(s.contactTitle.trim(), m, m + 4, w - m * 2, 6, '#1e1038', 'sans')); for (let i = from; i < Math.min(photos.length, from + per); i++) { const x = m + (i - from) % s.cols * (cw + gap), y = m + head + Math.floor((i - from) / s.cols) * (ch + gap); items.push({ t: 'photo', p: i, x, y, w: cw, h: ch - line, round: 0, fit: 'whole' }); if (line) items.push({ t: 'text', s: s.under === 'name' ? photos[i].name : String(i + 1), x: x + cw / 2, y: y + ch - line * 0.42, size: line * 0.62, max: cw, color: '#1e1038', font: 'sans', middle: true }); } pages.push({ w, h, unit, back: '#ffffff', items, bars: [] }); } return pages;
}
/** One photo with a border, in the photo's own pixels. */
export function borderPage(p, i, s) {
  const pw = p.turn % 2 ? p.h : p.w, ph = p.turn % 2 ? p.w : p.h, b = s.width / 100 * Math.min(pw, ph), foot = s.frame === 'instant' ? Math.max(b * 3.2, Math.min(pw, ph) * 0.12) : b; let w = pw + b * 2, h = ph + b + foot, x = b, y = b; const want = SHAPES[s.shape], goal = s.shape === 'print' && ph > pw ? 1 / want : want;
  if (goal) { const W = Math.max(w, h * goal), H = W / goal; x += (W - w) / 2; y += (H - h) / 2; w = W; h = H; } const items = []; if (s.fill === 'blur') items.push({ t: 'blur', p: i }); if (s.frame === 'line' && b) items.push({ t: 'frame', x: x - b * 0.4, y: y - b * 0.4, w: pw + b * 0.8, h: ph + b * 0.8, line: Math.max(1, b * 0.05) }); if (s.frame === 'instant' && s.fill === 'blur') items.push({ t: 'card', x: x - b, y: y - b, w: pw + b * 2, h: ph + b + foot }); items.push({ t: 'photo', p: i, x, y, w: pw, h: ph, round: 0, fit: 'whole' });
  if (s.frame === 'instant' && p.caption.trim()) items.push({ t: 'text', s: p.caption.trim(), x: x + pw / 2, y: y + ph + foot / 2, size: foot * 0.42, max: pw, color: '#1e1038', font: 'hand' }); return { w, h, unit: 'px', back: s.color, items, bars: [] };
}
/** Dots per unit when a page is saved: 300 dots per inch on paper, exact on screens. Kept below 16.7 million dots, the most some phones can draw. */
export function saveScale(page) { const k = page.unit === 'mm' ? 300 / 25.4 : 1; return Math.min(k, Math.sqrt(16.7e6 / (page.w * page.h)), 8000 / Math.max(page.w, page.h)); }
/** Photos that would look soft: fewer than 150 dots per inch on paper. */
export function soft(page, photos) { return page.unit !== 'mm' ? [] : [...new Set(page.items.filter(i => i.t === 'photo' && sharpness(photos[i.p], i.spin ? i.h : i.w, i.spin ? i.w : i.h, i.fit) < 149).map(i => i.p))]; }
/** Writes the print resolution into a JPEG file, so programs show its real size. */
export function setDpi(jpeg, dpi) { if (jpeg[2] !== 0xff || jpeg[3] !== 0xe0 || jpeg[6] !== 0x4a) return jpeg; const b = jpeg.slice(), d = Math.round(dpi); b[13] = 1; b[14] = b[16] = d >> 8; b[15] = b[17] = d & 255; return b; }
/** Different names for all files, without characters that some systems refuse. */
export function names(list, ext) { const used = new Set(); return list.map(n => { const base = n.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 100) || 'photo'; let out = base, i = 2; while (used.has(out.toLowerCase())) out = `${base} ${i++}`; used.add(out.toLowerCase()); return `${out}.${ext}`; }); }
