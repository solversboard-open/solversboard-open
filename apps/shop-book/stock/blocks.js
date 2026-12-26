// A report written once as plain blocks and shown the same on the page, on paper and in Excel. Shared: edit only packages/print/blocks.js. (accounts-book has its own older copy.)
// Blocks: { k: 'facts', list: [[name, cell, bad]] }, { k: 'head', text, note }, { k: 'words', text }, { k: 'grid', cols: [{ word, w, align, bold }], rows (strong = true stands out) }, { k: 'bars', list: [[name, value, words]] }, { k: 'sign', list }.
// Cells: { n } money, { d } a day, or words.
import { Report } from './report.js';
import { make } from './desk.js';
/** o: { type, t, money(n), day(s), today, paper, name, address, foot }. Returns the number of pages. */
export function drawBlocks(p, title, sub, list, o) {
  const text = c => (c?.n !== undefined ? o.money(c.n) : c?.d ? o.day(c.d) : String(c ?? '')), wide = list.some(b => b.k === 'grid' && b.cols.length > 6), r = new Report(p, o.type, { paper: o.paper, name: o.name, wide }).title(title, sub); if (o.address) r.words(o.address.replace(/\n+/g, ', '), { soft: true });
  for (const b of list) { if (b.k === 'head') { r.heading(b.text, 110); if (b.note) r.words(b.note, { soft: true }); } else if (b.k === 'words') r.words(b.text, { soft: !b.strong }); else if (b.k === 'facts') r.facts(b.list.map(([k, v, bad]) => [k, text(v), bad])); else if (b.k === 'sign') r.sign(b.list); else if (b.k === 'bars') r.bars(b.list); else r.grid(b.cols, b.rows.map(l => { const x = l.map(text); x.strong = l.strong; return x; }), { tall: b.tall ?? 0 }); }
  return r.done(o.foot);
}
/** The same for the page. o: { money(n), day(s), fact, most }. Style: .facts, .scroll, .n, .l, tr.sum. */
export function showBlocks(list, o) {
  const text = c => (c?.n !== undefined ? o.money(c.n) : c?.d ? o.day(c.d) : String(c ?? '')), out = [];
  for (const b of list) { if (b.k === 'head') { out.push(make('h3', { textContent: b.text })); if (b.note) out.push(make('p', { className: 'hint', textContent: b.note })); } else if (b.k === 'words') out.push(make('p', { className: 'hint gapup', textContent: b.text })); else if (b.k === 'facts') out.push(make('div', { className: 'facts gapup' }, ...b.list.map(([k, v, bad]) => o.fact(text(v), k, bad)))); else if (b.k === 'grid') out.push(make('div', { className: 'scroll gapup', tabIndex: 0, role: 'region', ariaLabel: b.cols[0].word || b.cols[1]?.word }, make('table', {}, make('thead', {}, make('tr', {}, ...b.cols.map(c => make('th', { scope: 'col', textContent: c.word, className: c.align ? '' : 'l' })))), make('tbody', {}, ...b.rows.slice(0, o.most ?? 400).map(r => make('tr', { className: r.strong ? 'sum' : '' }, ...r.map((c, i) => make('td', { textContent: text(c), className: b.cols[i].align ? 'n' : 'l' })))))))); }
  return out;
}
/** The same as rows for Excel. money(n) gives the number to write. */
export const blockRows = (list, money) => { const v = c => (c?.n !== undefined ? money(c.n) : c?.d ? { date: c.d } : c), rows = []; for (const b of list) { if (b.k === 'head' || b.k === 'words') rows.push([b.text]); else if (b.k === 'facts') rows.push(...b.list.map(([k, x]) => [k, v(x)]), []); else if (b.k === 'grid') rows.push(b.cols.map(c => c.word), ...b.rows.map(r => r.map(v)), []); } return rows; };
