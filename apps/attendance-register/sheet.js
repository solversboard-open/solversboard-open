// The register on paper: a filled one, or an empty one to mark by hand.
import { Paper } from './paper.js';
import { ordered, report, counts, percent } from './logic.js';

const INK = '#1e1038', SOFT = '#5f5775', LINE = '#cfc6e6', COLORS = { p: '#047857', l: '#a15c00', a: '#c81e3a', e: '#6d28d9' };
function fit(paper, s, room, size, bold) { if (paper.width(s, size, bold) <= room) return s; const c = [...s]; let n = c.length; while (n > 1 && paper.width(c.slice(0, n).join('').trimEnd() + '…', size, bold) > room) n--; return c.slice(0, n).join('').trimEnd() + '…'; }
/** days: sessions to print; blank: this many empty columns instead. w: words. dayName(date) gives [day, month]. */
export function printRegister(fonts, r, days, { blank = 0, size, title, sub, w, dayName }) {
  const [short, long] = size, paper = new Paper(fonts, [long, short]), M = 30, top = 84, rowH = 17, people = blank ? ordered(r, r.people.filter(p => !p.left)).map(who => ({ who })) : report(r, days).people, no = people.some(x => x.who.no), nameW = 158, noW = no ? 66 : 0, numW = 22, sumW = blank ? 0 : 4 * 20 + 36, dayW = 20, left = M + numW + nameW + noW;
  const perPage = Math.max(1, Math.floor((long - M - left - sumW) / dayW)), cols = blank ? Array(Math.min(blank, perPage)).fill(null) : days, foot = blank ? 0 : days.some(d => d.guests) ? 2 : 1, rows = Math.max(1, Math.floor((short - top - 46) / rowH) - foot), parts = []; for (let i = 0; i < Math.max(1, cols.length); i += perPage) parts.push(cols.slice(i, i + perPage));
  const pages = parts.length * Math.max(1, Math.ceil(people.length / rows)); let n = 0;
  for (let from = 0; from < Math.max(1, people.length); from += rows) for (const [k, part] of parts.entries()) {
    paper.page(); n++; const list = people.slice(from, from + rows), sums = !blank && k === parts.length - 1, right = left + part.length * dayW + (sums ? sumW : 0), last = from + rows >= people.length; paper.text(fit(paper, title, long - M * 2 - 150, 15, true), M, 44, { size: 15, bold: true, color: INK }); paper.text(sub, M, 60, { size: 9, color: SOFT }); paper.text(`${n} / ${pages}`, long - M, 44, { size: 9, color: SOFT, align: 'right' });
    paper.box(M, top - 14, right - M, 26, '#f1ecfd'); paper.text(w.name, M + numW + 3, top + 3, { size: 9, bold: true, color: INK }); if (no) paper.text(fit(paper, w.no, noW - 5, 9, true), M + numW + nameW + 3, top + 3, { size: 9, bold: true, color: INK });
    part.forEach((d, i) => { if (!d) return; const [a, b] = dayName(d.date), x = left + i * dayW + dayW / 2; paper.text(a, x, top - 3, { size: 9, bold: true, color: INK, align: 'center' }); paper.text(d.label ? fit(paper, d.label, dayW - 2, 5.5) : b, x, top + 7, { size: d.label ? 5.5 : 6.5, color: SOFT, align: 'center' }); });
    const sx = left + part.length * dayW; if (sums) { ['p', 'l', 'a', 'e'].forEach((m, i) => paper.text(w.short[m], sx + i * 20 + 10, top + 3, { size: 9, bold: true, color: COLORS[m], align: 'center' })); paper.text('%', sx + 98, top + 3, { size: 9, bold: true, color: INK, align: 'center' }); }
    const y0 = top + 12; list.forEach((x, i) => {
      const y = y0 + i * rowH, base = y + 12; paper.text(from + i + 1, M + numW - 5, base, { size: 7.5, color: SOFT, align: 'right' }); paper.text(fit(paper, x.who.name, nameW - 6, 9.5), M + numW + 3, base, { size: 9.5, color: INK }); if (no) paper.text(fit(paper, x.who.no, noW - 5, 8), M + numW + nameW + 3, base, { size: 8, color: SOFT });
      part.forEach((d, j) => { const m = d?.marks[x.who.id]; if (m) paper.text(w.short[m], left + j * dayW + dayW / 2, base, { size: 9.5, bold: m !== 'p', color: COLORS[m], align: 'center' }); }); if (sums) { ['p', 'l', 'a', 'e'].forEach((m, j) => paper.text(x[m], sx + j * 20 + 10, base, { size: 9, color: INK, align: 'center' })); const v = percent(x.rate, r.min); paper.text(v === '' ? '–' : v, sx + 98, base, { size: 9, bold: true, color: x.low ? COLORS.a : INK, align: 'center' }); }
    });
    let end = y0 + list.length * rowH; if (last && !blank) { const line = (label, get) => { paper.text(label, M + numW + 3, end + 12, { size: 9, bold: true, color: INK }); part.forEach((d, j) => paper.text(get(d), left + j * dayW + dayW / 2, end + 12, { size: 8.5, bold: true, color: INK, align: 'center' })); end += rowH; }; line(w.here, d => counts(r, d).here); if (days.some(d => d.guests)) line(w.guests, d => d.guests || ''); }
    for (let y = y0; y <= end + 0.1; y += rowH) paper.box(M, y - 0.25, right - M, 0.5, LINE); for (const x of [M, M + numW, ...(no ? [M + numW + nameW] : []), ...Array.from({ length: part.length + 1 }, (_, i) => left + i * dayW), right]) paper.box(x - 0.25, top - 14, 0.5, end - top + 14, LINE);
    paper.text(w.key, M, short - 24, { size: 8, color: SOFT }); paper.text(w.sign, long - M - 170, short - 24, { size: 8, color: SOFT, align: 'right' }); paper.box(long - M - 164, short - 24, 164, 0.6, SOFT);
  }
  return paper;
}
