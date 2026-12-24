// The plan on paper: one landscape page per week, and a list of exams and deadlines.
import { Paper } from './paper.js';
const INK = '#1e1038', SOFT = '#5f5775', LINE = '#cfc6e6';
function fit(paper, s, room, size, bold) { if (paper.width(s, size, bold) <= room) return s; const c = [...s]; let n = c.length; while (n > 1 && paper.width(c.slice(0, n).join('').trimEnd() + '…', size, bold) > room) n--; return c.slice(0, n).join('').trimEnd() + '…'; }
/** weeks: [{ name, days: [{ name, off, items: [{ time, title, detail, color, exam, done }] }] }] */
export function printWeeks(fonts, weeks, { size, title, foot }) {
  const [short, long] = size, paper = new Paper(fonts, [long, short]), M = 26, top = 74, gap = 6, W = (long - M * 2 - gap * 6) / 7;
  weeks.forEach((week, n) => {
    paper.page(); paper.text(fit(paper, title, 420, 15, true), M, 40, { size: 15, bold: true, color: INK }); paper.text(week.name, long - M, 40, { size: 12, bold: true, color: INK, align: 'right' }); const most = Math.max(1, ...week.days.map(d => d.items.length)), room = short - top - 44, H = Math.min(62, room / most);
    week.days.forEach((d, i) => {
      const x = M + i * (W + gap); paper.box(x, top - 20, W, 17, '#ede9fe'); paper.text(fit(paper, d.name, W - 8, 9, true), x + 4, top - 8, { size: 9, bold: true, color: INK });
      d.items.forEach((s, j) => { const y = top + j * H, h = H - 4, small = H < 34, ink = s.exam ? '#ffffff' : INK; if (s.exam) paper.box(x, y, W, h, s.color); else { for (const [a, b, c, e] of [[x, y, W, 0.6], [x, y + h - 0.6, W, 0.6], [x + W - 0.6, y, 0.6, h]]) paper.box(a, b, c, e, LINE); paper.box(x, y, 3, h, s.color); }
        const tx = x + 7, wide = W - 11; if (h < 12) { paper.text(fit(paper, `${s.time} ${s.title}`, wide, 6), tx, y + h / 2 + 2, { size: 6, color: ink }); return; } paper.text(fit(paper, s.time, wide - 10, 7), tx, y + 9, { size: 7, color: s.exam ? ink : SOFT }); if (!s.exam) { const q = 7, a = x + W - q - 4, b = y + 4; for (const [c, e, f, g] of [[a, b, q, 0.7], [a, b + q - 0.7, q, 0.7], [a, b, 0.7, q], [a + q - 0.7, b, 0.7, q]]) paper.box(c, e, f, g, SOFT); if (s.done) paper.box(a + 1.8, b + 1.8, q - 3.6, q - 3.6, INK); }
        paper.text(fit(paper, s.title, wide, small ? 8 : 9, true), tx, y + (small ? 18 : 20), { size: small ? 8 : 9, bold: true, color: ink }); const lines = Math.floor((h - (small ? 20 : 23)) / 9); if (s.detail && lines > 0) { const all = paper.wrap(s.detail, wide, 7.5), show = all.slice(0, lines); if (all.length > lines) show[lines - 1] = fit(paper, show[lines - 1] + '…', wide, 7.5); show.forEach((l, k) => paper.text(l, tx, y + (small ? 27 : 30) + k * 9, { size: 7.5, color: s.exam ? ink : SOFT })); } });
    });
    paper.text(foot, M, short - 18, { size: 7.5, color: SOFT }); paper.text(`${n + 1} / ${weeks.length}`, long - M, short - 18, { size: 7.5, color: SOFT, align: 'right' });
  }); return paper;
}
/** parts: [{ name, rows: [{ date, time, title, detail, color }] }] */
export function printDates(fonts, parts, { size, title, foot }) {
  const paper = new Paper(fonts, size), [W, H] = size, M = 42; let y = 0; const page = () => { paper.page(); paper.text(foot, M, H - 24, { size: 7.5, color: SOFT }); y = 56; }; page(); paper.text(fit(paper, title, W - M * 2, 18, true), M, y, { size: 18, bold: true, color: INK }); y += 14;
  for (const p of parts) { if (!p.rows.length) continue; if (y > H - 130) page(); y += 22; paper.text(p.name, M, y, { size: 12, bold: true, color: '#6d28d9' }); y += 10; for (const r of p.rows) { const more = r.detail ? paper.wrap(r.detail, W - M * 2 - 175, 9) : [], h = 30 + more.length * 12; if (y + h > H - 44) page(); paper.box(M, y, W - M * 2, 0.6, LINE); paper.box(M, y + 6, 4, h - 12, r.color); paper.text(fit(paper, r.date, 155, 10, true), M + 12, y + 15, { size: 10, bold: true, color: INK }); paper.text(r.time, M + 12, y + 27, { size: 9, color: SOFT }); paper.text(fit(paper, r.title, W - M * 2 - 175, 11, true), M + 172, y + 16, { size: 11, bold: true, color: INK }); more.forEach((l, i) => paper.text(l, M + 172, y + 29 + i * 12, { size: 9, color: SOFT })); y += h; } }
  return paper;
}
