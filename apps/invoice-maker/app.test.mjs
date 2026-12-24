import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readNumber, tidy, over, money, sums, newDoc, nextNumber, numberFor, turnInto, isSettled, merge, readBackup, fileName, dateText } from './logic.js';
import { openFonts, Paper } from './paper.js';
import { lay } from './layout.js';
import { t } from './words.js';

const fonts = await openFonts(new Function(readFileSync(new URL('./vendor/noto-sans.js', import.meta.url), 'utf8') + ';return SB_FONT;')());
const make = (over_ = {}) => ({ ...newDoc('invoice', [], { currency: 'USD' }), ...over_ }), item = (text, qty, price, tax = '') => ({ text, qty, price, tax });

test('reads numbers the way people type them', () => {
  for (const [s, n] of [['1,200.50', 12005000n], ['1.200,50', 12005000n], ['1 200', 12000000n], ['₦500', 5000000n], ['1,200', 12000000n], ['0,5', 5000n], ['12,50', 125000n], ['1,234,567', 12345670000n], ['1.234.567', 12345670000n], ['-3', -30000n], ['7.5%', 75000n], ['.5', 5000n], ['0.12345', 1235n]]) assert.equal(readNumber(s), n, s);
  for (const s of ['', '  ', 'abc', '99999999999999']) assert.equal(readNumber(s), null, s);
  assert.equal(tidy('1.234', true), '1234'); assert.equal(tidy('1,234', true), '1.234'); assert.equal(tidy('1.234', false), '1.234'); assert.equal(tidy('0.125', true), '0.125');
});
test('rounds halves away from zero', () => { assert.equal(over(5n, 2n), 3n); assert.equal(over(-5n, 2n), -3n); assert.equal(over(4n, 3n), 1n); });
test('shows money, also for currencies with no or three decimals', () => {
  assert.equal(money(120050n, 'NGN', 'en-NG'), '₦1,200.50'); assert.equal(money(-5n, 'USD', 'en-US'), '-$0.05'); assert.equal(money(1500n, 'JPY', 'en-US'), '¥1,500'); assert.match(money(1234n, 'KWD', 'en-US'), /1\.234/); assert.equal(money(9007199254740993n, 'USD', 'en-US'), '$90,071,992,547,409.93');
});
test('adds up exactly', () => {
  const s = sums(make({ items: [item('a', '3', '0.10'), item('b', '', '19.99'), item('', '1', '')], tax: { name: 'VAT', rate: '7.5' } })); assert.equal(s.lines.length, 2); assert.equal(s.subtotal, 2029n); assert.equal(s.tax, 152n); assert.equal(s.total, 2181n); assert.equal(s.left, 2181n);
});
test('discount comes off before tax, shared over the rates', () => {
  const s = sums(make({ mixed: true, items: [item('a', '1', '100', '20'), item('b', '1', '50', '5'), item('c', '1', '50', '0')], discount: { value: '10', type: 'percent' }, tax: { name: '', rate: '20' } })); assert.equal(s.discount, 2000n); assert.deepEqual(s.taxes.map(g => g.tax), [1800n, 225n]); assert.equal(s.total, 20025n);
  assert.equal(sums(make({ items: [item('a', '1', '10')], discount: { value: '50', type: 'amount' } })).total, 0n);
});
test('tax already in the price does not change the total', () => { const s = sums(make({ included: true, items: [item('a', '1', '120')], tax: { name: 'VAT', rate: '20' } })); assert.equal(s.tax, 2000n); assert.equal(s.total, 12000n); });
test('paid amounts: receipts are paid in full unless told otherwise, quotes ignore them', () => {
  const items = [item('a', '1', '100')]; assert.equal(sums(make({ kind: 'receipt', items })).left, 0n); assert.equal(sums(make({ kind: 'receipt', items, paid: '40' })).left, 6000n); assert.equal(sums(make({ items, paid: '40' })).left, 6000n); assert.equal(sums(make({ kind: 'quote', items, paid: '40' })).paid, 0n);
  assert.equal(isSettled(make({ items, paid: '100' })), true); assert.equal(isSettled(make({ items })), false);
});
test('numbers follow on and never repeat', () => { assert.equal(nextNumber('INV-009'), 'INV-010'); assert.equal(nextNumber('2026/99'), '2026/100'); assert.equal(nextNumber('A'), 'A-2'); assert.equal(nextNumber('INV-1', ['INV-2', 'INV-3']), 'INV-4'); assert.equal(numberFor('receipt', [{ kind: 'invoice', number: 'INV-7', made: 1 }]), 'REC-001'); });
test('a quote becomes an invoice with the same content', () => { const q = make({ kind: 'quote', number: 'QUO-004', to: { name: 'Ada', details: 'x' }, items: [item('a', '1', '5')], settled: true }), n = turnInto(q, 'invoice', []); assert.equal(n.ref, 'QUO-004'); assert.equal(n.number, 'INV-001'); assert.equal(n.to.name, 'Ada'); assert.notEqual(n.id, q.id); assert.equal(n.settled, false); assert.equal(turnInto(q, 'order', []).to.name, ''); });
test('backups are checked and merged, newest version wins', () => {
  assert.equal(readBackup({ docs: [] }), null); assert.equal(readBackup(null), null); const bad = readBackup({ app: 'invoice-maker', docs: [{ kind: 'invoice', items: 'x', currency: 'zzz', color: 'red', to: 5 }, { kind: 'x' }], logos: { a: 'https://x', b: 'data:image/png;base64,AA==' } });
  assert.equal(bad.docs.length, 1); assert.equal(bad.docs[0].currency, 'USD'); assert.deepEqual(Object.keys(bad.logos), ['b']); assert.ok(lay(bad.docs[0], fonts, null, 'en'));
  const r = merge({ profile: {}, logos: {}, docs: [{ id: 'a', changed: 5, n: 1 }] }, { logos: {}, docs: [{ id: 'a', changed: 4, n: 2 }, { id: 'b', changed: 1 }] }); assert.equal(r.changed, 1); assert.equal(r.store.docs[0].n, 1);
});
test('file names and dates are safe', () => { assert.equal(fileName(make({ number: 'INV/1', to: { name: 'A: B', details: '' } })), 'INV-1 A- B.pdf'); assert.equal(dateText('2026-03-01', 'en-GB'), '1 Mar 2026'); assert.equal(dateText('x', 'en'), ''); });
test('the font has the naira sign and Yoruba, Igbo and Vietnamese letters', () => { for (const c of '₦€£¥₹₵₱ọẹṣỌẸṢịụṅñłőệПΩ\u0301\u0300') assert.ok(fonts.regular.glyph(c.codePointAt(0)) && fonts.bold.glyph(c.codePointAt(0)), c); });
test('lines wrap inside the room, long words are cut', () => { const p = new Paper(fonts); for (const s of ['The quick brown fox jumps over the lazy dog', 'x'.repeat(200), 'a\n\nb']) { const l = p.wrap(s, 80, 10); assert.ok(l.every(v => p.width(v, 10) <= 80)); assert.equal(l.join('').replace(/\s/g, ''), s.replace(/\s/g, '')); } });
test('long documents run over several pages and stay inside the paper', () => {
  const d = make({ items: Array.from({ length: 120 }, (_, i) => item(`Item ${i} ` + 'words '.repeat(i % 30), '2', '1250000.75')), notes: 'n\n'.repeat(80) }), p = lay(d, fonts, null, 'en'); assert.ok(p.pages.length > 4);
  for (const page of p.pages) for (const o of page) if (o.t === 'text') { const w = o.runs.reduce((n, r) => n + r.w, 0) * o.size / 1000; assert.ok(o.x >= 45 && o.x + w <= p.w - 45 && o.y < p.h - 20 && o.y > 40, JSON.stringify([o.x, w, o.y])); }
});
test('makes a PDF file', async () => { const b = await lay(make({ items: [item('Ọjà', '1', '5')] }), fonts, null, 'en').pdf({ title: 'Ọ' }); const s = Buffer.from(await b.arrayBuffer()).toString('latin1'); assert.ok(s.startsWith('%PDF-1.7')); assert.match(s, /%%EOF\n$/); });
test('every word used exists', () => { for (const f of ['app.js', 'layout.js', 'index.html']) for (const m of readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/data-t="(\w+)"|\bt\('(\w+)'/g)) { const k = m[1] ?? m[2]; assert.notEqual(t(k), k, `${f}: ${k}`); } });
