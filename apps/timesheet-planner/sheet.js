// The rota and the timesheets on paper.
import { Paper } from './paper.js';
const INK = '#1e1038', SOFT = '#5f5775', LINE = '#cfc6e6', HEAD = '#ede9fe';
function fit(paper, s, room, size, bold) { if (paper.width(s, size, bold) <= room) return s; const c = [...s]; let n = c.length; while (n > 1 && paper.width(c.slice(0, n).join('').trimEnd() + '…', size, bold) > room) n--; return c.slice(0, n).join('').trimEnd() + '…'; }
const foots = (paper, foot) => paper.pages.forEach((_, i) => { const [w, h] = paper.sizes[i]; paper.text(foot, 28, h - 16, { size: 7.5, color: SOFT, page: i }); paper.text(`${i + 1} / ${paper.pages.length}`, w - 28, h - 16, { size: 7.5, color: SOFT, align: 'right', page: i }); });
/** A landscape table. rows: [{ name, small, cells: [[{ a, b, color }]] }], one cell a day. Long weeks run on over several pages. */
export function printRota(fonts, { size, title, when, days, rows, foot }) {
  const [short, long] = size, paper = new Paper(fonts, [long, short]), M = 28, first = 108, W = (long - M * 2 - first) / days.length; let y = 0;
  const page = () => { paper.page(); paper.text(fit(paper, title, 430, 15, true), M, 38, { size: 15, bold: true, color: INK }); paper.text(when, long - M, 38, { size: 11, bold: true, color: INK, align: 'right' }); paper.box(M, 50, long - M * 2, 18, HEAD); days.forEach((d, i) => paper.text(fit(paper, d, W - 6, 8.5, true), M + first + i * W + 4, 62, { size: 8.5, bold: true, color: INK })); y = 68; }; page();
  for (const r of rows) {
    const names = paper.wrap(r.name, first - 8, 9, true).slice(0, 2), cells = r.cells.map(c => c.map(x => ({ ...x, lines: paper.wrap(x.b, W - 12, 7.5).filter(Boolean).slice(0, 3) }))), tall = c => c.reduce((n, x) => n + 13 + x.lines.length * 9 + 3, 0); let at = 0, begun = false; const most = Math.max(...cells.map(c => c.length), 0);
    do {                                                                               // a row too tall for one page goes on over the next
      const room = short - 34 - y; let k = at; const h = n => Math.max(24, names.length * 11 + 14, ...cells.map(c => tall(c.slice(at, n)) + 6)); while (k < most && h(k + 1) <= room) k++; if ((k === at && at < most) || h(k) > room) { if (y > 68) { page(); continue; } k = at + 1; } const H = h(k);
      names.forEach((l, i) => paper.text(l, M + 3, y + 13 + i * 11, { size: 9, bold: true, color: INK })); if (r.small) paper.text(r.small, M + 3, y + 13 + names.length * 11, { size: 8, color: SOFT }); cells.forEach((c, i) => { let b = y + 4; for (const x of c.slice(at, k)) { const t = 13 + x.lines.length * 9; paper.box(M + first + i * W + 2, b, 2.5, t, x.color); paper.text(fit(paper, x.a, W - 10, 8, true), M + first + i * W + 8, b + 9, { size: 8, bold: true, color: INK }); x.lines.forEach((l, j) => paper.text(l, M + first + i * W + 8, b + 18.5 + j * 9, { size: 7.5, color: SOFT })); b += t + 3; } }); paper.box(M, y + H, long - M * 2, 0.6, LINE); days.forEach((_, i) => paper.box(M + first + i * W, y, 0.5, H, LINE)); y += H; at = k; begun = true;
    } while (at < most || !begun);
  }
  foots(paper, foot); return paper;
}
/** One or more pages a person. people: [{ name, rows: [[...cells]], total: [...cells], lines: [text] }]; w: { title, columns, sign: [..] }. */
export function printHours(fonts, { size, title, when, people, foot, w }) {
  const paper = new Paper(fonts, size), [W, H] = size, M = 40, wide = W - M * 2, cols = [0, 0.27, 0.38, 0.49, 0.6, 0.71].map(x => M + x * wide), note = M + wide; let y = 0;
  for (const p of people) {
    const heads = () => { paper.box(M, y, wide, 19, HEAD); w.columns.forEach((c, i) => paper.text(fit(paper, c, (cols[i + 1] ?? note) - cols[i] - 6, 8.5, true), cols[i] + 5, y + 13, { size: 8.5, bold: true, color: INK })); y += 19; }, page = () => { paper.page(); paper.text(fit(paper, `${w.title}: ${title}`, wide, 11), M, 42, { size: 11, color: SOFT }); paper.text(fit(paper, p.name || '_'.repeat(30), wide - 190, 17, true), M, 66, { size: 17, bold: true, color: INK }); paper.text(when, W - M, 66, { size: 11, bold: true, color: INK, align: 'right' }); y = 82; heads(); }; page();
    const row = (r, bold) => { const more = paper.wrap(r[5] ?? '', note - cols[5] - 8, 8.5).slice(0, 3), h = Math.max(p.tall ?? 18, 8 + more.length * 10.5); if (y + h > H - 46) page(); r.slice(0, 5).forEach((c, i) => paper.text(fit(paper, c, cols[i + 1] - cols[i] - 6, 9.5, bold), cols[i] + 5, y + h / 2 + 3.5, { size: 9.5, bold, color: INK })); more.forEach((l, i) => paper.text(l, cols[5] + 5, y + 12 + i * 10.5, { size: 8.5, color: SOFT })); y += h; paper.box(M, y, wide, 0.6, LINE); if (p.tall) cols.forEach((x, i) => i && paper.box(x, y - h, 0.5, h, LINE)); };
    p.rows.forEach(r => row(r)); if (y > H - 120 - p.lines.length * 13) page(); row(p.total, true); y += 10; for (const l of p.lines) for (const s of paper.wrap(l, wide, 9.5)) { y += 13; paper.text(s, M, y, { size: 9.5, color: INK }); }
    y = Math.max(y + 40, Math.min(H - 60, y + 80)); w.sign.forEach((s, i) => { const x = M + i * (wide / 2 + 8), l = wide / 2 - 8; paper.box(x, y, l * 0.62, 0.8, INK); paper.box(x + l * 0.68, y, l * 0.32, 0.8, INK); paper.text(s, x, y + 12, { size: 8.5, color: SOFT }); paper.text(w.date, x + l * 0.68, y + 12, { size: 8.5, color: SOFT }); });
  }
  foots(paper, foot); return paper;
}
