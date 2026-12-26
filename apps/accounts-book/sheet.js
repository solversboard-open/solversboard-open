// Draws the blocks of papers.js on paper, and a voucher for one payment.
import { Report } from './report.js';
const start = (p, o, wide) => new Report(p, o.type, { paper: o.paper, name: o.book.name, wide });
const cellText = (c, o) => (c?.n !== undefined ? o.money(c.n) : c?.d ? o.day(c.d) : String(c ?? ''));
/** o: { type, t, money(n), day(s), today, paper, book } */
export function drawBlocks(p, title, sub, list, o) {
  const wide = list.some(b => b.k === 'grid' && b.cols.length > 6), r = start(p, o, wide).title(title, sub); if (o.book.address) r.words(o.book.address.replace(/\n+/g, ', '), { soft: true });
  for (const b of list) { if (b.k === 'head') { r.heading(b.text, 110); if (b.note) r.words(b.note, { soft: true }); } else if (b.k === 'words') r.words(b.text, { soft: true }); else if (b.k === 'facts') r.facts(b.list.map(([k, v, bad]) => [k, cellText(v, o), bad])); else if (b.k === 'sign') r.sign(b.list); else r.grid(b.cols, b.rows.map(l => { const x = l.map(c => cellText(c, o)); x.strong = l.strong; return x; })); }
  return r.done(o.t('madeOn', { date: o.day(o.today) }));
}
/** e: the entry; parts: [[category, sum]]; words: the amount in words or ''. */
export function drawVoucher(p, e, parts, words, o) {
  const { t } = o, r = start(p, o).title(t(e.kind === 'in' ? 'receipt' : 'voucher'), `${t('no')} ${e.no}  ·  ${o.day(e.day)}`); if (o.book.address) r.words(o.book.address.replace(/\n+/g, ', '), { soft: true });
  r.facts([[t('sum'), o.money(e.sum)], [t(e.kind === 'in' ? 'into' : 'outOf'), o.placeName], ...(e.ref ? [[t('ref'), e.ref]] : [])]); if (e.who) r.words(`${t(e.kind === 'in' ? 'gotFrom' : 'paidTo')}: ${e.who}`, { z: 12, bold: true }); if (e.what) r.words(`${t('what')}: ${e.what}`, { z: 11 }); if (words) r.words(words, { z: 11 });
  r.grid([{ word: t('cat'), w: 0 }, { word: t('sum'), w: 120, align: 'right', bold: true }], [...parts.map(([a, b]) => [a, o.money(b)]), Object.assign([t('total'), o.money(e.sum)], { strong: true })]); r.sign(t(e.kind === 'in' ? 'signsIn' : 'signsOut').split(',').map(s => s.trim())); return r.done(t('madeOn', { date: o.day(o.today) }));
}
