import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as L from './logic.js';
import { parseCsv } from './sheets.js';
const book = () => L.newBook('b', { out: ['Food', 'Transport', 'Other'], in: ['Salary', 'Other income'] });

test('budget months can begin on payday, and months end where they end', () => {
  assert.deepEqual(L.period('2026-03-24', 25), ['2026-02-25', '2026-03-24']); assert.deepEqual(L.period('2026-03-25', 25), ['2026-03-25', '2026-04-24']); assert.deepEqual(L.period('2028-02-10'), ['2028-02-01', '2028-02-29']); assert.equal(L.addMonths('2026-01-31', 1), '2026-02-28'); assert.equal(L.addMonths('2026-01-15', -1), '2025-12-15');
});
test('amounts: signs, commas, little sums, currencies without cents', () => {
  assert.equal(L.amount('300+250.5', 'NGN'), 55050); assert.equal(L.amount('₦1,200', 'NGN'), 120000); assert.equal(L.amount('1500', 'JPY'), 1500); assert.equal(L.amount('abc', 'NGN'), null); assert.equal(L.amount('', 'NGN'), null); assert.equal(L.plain(120050, 'NGN'), '1200.50'); assert.equal(L.plain(120000, 'NGN'), '1200');
});
test('regular payments are written down once, on the right days', () => {
  const b = book(), r = { id: 'r90', what: 'TV', n: 440000, out: true, cat: 'c1', every: 'month', from: '2026-01-31', until: '', made: '2026-01-30' }; b.rules.push(r); assert.deepEqual(L.runRules(b, '2026-04-15').map(e => e.date), ['2026-01-31', '2026-02-28', '2026-03-31']); assert.equal(L.runRules(b, '2026-04-15').length, 0); assert.equal(L.nextDue(r), '2026-04-30'); assert.equal(L.yearly(r), 5280000);
  assert.deepEqual(L.dues({ ...r, every: 'two', from: '2026-01-02', until: '2026-02-01' }, '2026-01-02', '2026-12-31'), ['2026-01-16', '2026-01-30']); assert.equal(L.dues({ ...r, every: 'week', from: '2000-01-01' }, '2026-01-01', '2026-01-31').length, 5);
  assert.equal(L.nextDue({ ...r, every: 'year', from: '2028-02-29', made: '2028-02-29' }), '2029-02-28');
});
test('a month: sums, limits, what is safe to spend', () => {
  const b = book(); L.newEntry(b, { date: '2026-04-01', n: 20000000, out: false, cat: 'c4', what: 'Pay' }); L.newEntry(b, { date: '2026-04-03', n: 30000, cat: 'c2', what: 'Bus' }); L.newEntry(b, { date: '2026-03-20', n: 777, cat: 'c1' }); L.newEntry(b, { date: '2026-03-02', n: 500, cat: 'c1' }); b.cats[1].limit = 20000; b.rules.push({ id: 'r99', what: 'TV', n: 440000, out: true, cat: 'c1', every: 'month', from: '2026-04-20', until: '', made: '2026-04-15' }); b.goals.push({ id: 'g1', name: 'x', target: 5000, by: '', moves: [{ date: '2026-04-02', n: 1000 }], plan: [{ date: '2026-04-09', n: 200, on: '2026-04-10' }, { date: '2026-04-16', n: 300, on: '' }] });
  const m = L.month(b, L.period('2026-04-15'), '2026-04-15'); assert.equal(m.left, 20000000 - 30000 - 1200); assert.equal(m.toPay, 440000); assert.equal(m.perDay, Math.floor((m.left - 440000) / 16)); assert.ok(m.cats[0].over); assert.equal(m.before, 500); assert.equal(L.month(b, L.period('2026-03-15'), '2026-04-15').perDay, null); assert.equal(L.trend(b, '2026-04-01')[4].spent, 1277);
});
test('remembers categories and what is bought often', () => {
  const b = book(); for (const d of ['2026-04-01', '2026-04-02']) L.newEntry(b, { date: d, n: 55000, cat: 'c2', what: 'Bus 44' }); assert.equal(L.guess(b, 'BUS #12', true), 'c2'); assert.equal(L.guess(b, 'Bus', false), null); assert.equal(L.guess(b, '123', true), null); assert.equal(L.favourites(b, '2026-04-03')[0].times, 2); assert.equal(L.find(b, 'bus transport').length, 2); assert.ok(L.dropCat(b, b.cats[1])); assert.equal(b.entries[0].cat, 'c3');
});
test('savings challenges add up exactly', () => {
  for (const target of [137800, 10000001, 5000000, 99999, 1378]) for (const count of [2, 12, 52, 366]) for (const kind of ['same', 'up', 'down', 'mixed']) { const l = L.challenge(target, count, kind, 'NGN'); assert.equal(l.length, count); assert.equal(l.reduce((a, b) => a + b, 0), target, `${target} ${count} ${kind}`); assert.ok(l.every(n => n > 0 && Number.isInteger(n))); if (kind === 'up') assert.ok(l.every((n, i) => !i || n >= l[i - 1]), `${target} ${count}`); }
  assert.deepEqual(L.challenge(137800, 52, 'up', 'NGN').slice(0, 3), [100, 200, 300]);
  const s = L.goalState({ target: 1000, by: '2026-04-15', moves: [{ n: 300 }], plan: [] }, '2026-04-01'); assert.equal(s.left, 700); assert.equal(s.week, 350); const f = L.fares(50000, 10, 1600000, 30); assert.ok(f.better); assert.equal(f.from, 8);
});
test('bank statements in different shapes', () => {
  const b = book(), go = (s, o) => { const rows = parseCsv(s), c = L.guessColumns(rows); return L.readBank(b, rows, c, { order: c.order ?? 'dmy', ...o }); }, short = r => r.list.map(x => [x.date, x.out ? -x.n : x.n]);
  const first = go('Statement\nName: A,,,\n\nTrans Date,Value Date,Description,Debit,Credit,Balance\n13/04/2026,13/04/2026,POS SHOP 1,"1,500.00",,9\n14/04/2026,14/04/2026,Pay,,"200,000.00",9\nTotal,,,1500,200000,\n'); assert.deepEqual(short(first), [['2026-04-13', -150000], ['2026-04-14', 20000000]]); assert.equal(first.skipped, 1); assert.equal(first.list[0].what, 'POS SHOP 1');
  assert.deepEqual(short(go('Date,Amount,Payee\n04/13/2026,-12.50,Taxi\n04/01/2026,(300.00),Bus\n')), [['2026-04-13', -1250], ['2026-04-01', -30000]]); assert.deepEqual(short(go('Date,Value Date,Narration,Amount,Type\n01-APR-26,02-APR-26,Shop,500.00,DR\n02-APR-26,02-APR-26,Gift,700.00,CR\n')), [['2026-04-01', -50000], ['2026-04-02', 70000]]); assert.deepEqual(short(go('2026-04-03,Shop,300\n2026-04-04,Bus,-20\n', { flip: true })), [['2026-04-03', -30000], ['2026-04-04', 2000]]);
  L.newEntry(b, { date: '2026-04-13', n: 1250, cat: 'c2', what: 'taxi' }); const again = go('Date,Amount,Payee\n04/13/2026,-12.50,Taxi\n04/13/2026,-12.50,Taxi\n').list; assert.deepEqual(again.map(x => x.known), [true, false]); assert.equal(again[1].cat, 'c2'); assert.equal(L.readDate('31/02/2026'), null); const t0 = Date.now(); L.guessColumns(Array.from({ length: 50 }, () => ['-'.repeat(20000) + 'x', '1'.repeat(20000)])); assert.ok(Date.now() - t0 < 1500);
});
test('saved books survive, damaged parts are left out', () => {
  const b = book(); L.newEntry(b, { date: '2026-04-01', n: 5, cat: 'c1', what: 'x' }); b.rules.push({ id: 'r' + b.next++, what: 'TV', n: 1, out: true, cat: 'c1', every: 'month', from: '2026-01-31', until: '', made: '2026-01-30', stop: false }); b.goals.push({ id: 'g' + b.next++, name: 'x', target: 5, by: '', moves: [{ date: '2026-04-01', n: -2 }], plan: [{ date: '2026-04-01', n: 2, on: '' }] }); assert.deepEqual(L.clean(JSON.parse(JSON.stringify(b))), b);
  const d = L.clean({ id: 'z', currency: 'XXX', cats: [{ id: 'c1', name: 'A' }, { id: 'c1', name: 'B' }, 3], entries: [{ id: 'e2', date: '2026-02-31', n: 5 }, { id: 'e3', date: '2026-02-01', n: -5 }, { id: 'e4', date: '2026-02-01', n: 5, cat: 'nope' }], rules: 'no', goals: [null] }); assert.equal(d.entries.length, 1); assert.equal(d.entries[0].cat, 'c1'); assert.ok(d.cats.some(c => !c.out)); assert.ok(d.next > 4); assert.equal(L.clean(null), null); assert.equal(L.readBackup({ app: 'x', books: [] }), null); assert.equal(L.readBackup({ app: 'budget-tracker', books: [b] }).length, 1);
  L.setCurrency(b, 'JPY'); assert.equal(b.entries[0].n, 1); const w = { month: 'M' }; assert.equal(L.monthRows(b, w, '2026-05-01').length, 3); assert.equal(L.entryRows(b, w)[1][4], -1);
});
test('a full book stays quick', () => { const b = book(); for (let i = 0; i < L.MOST; i++) b.entries.push({ id: 'e' + b.next++, date: L.addDays('2020-01-01', i % 2300), n: 100 + i % 900, out: true, cat: 'c' + (1 + i % 3), what: 'Item ' + i % 500, rule: '' }); const t0 = Date.now(), c = L.clean(b); L.month(c, L.period('2026-04-15'), '2026-04-15'); L.trend(c, '2026-04-01'); L.monthRows(c, {}, '2026-04-15'); L.find(c, 'item 4'); assert.equal(c.entries.length, L.MOST); assert.ok(Date.now() - t0 < 3000); });
test('every word exists, none is unused, and every file is saved for offline use', () => {
  const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), words = read('./words.js'), code = read('./app.js') + read('./index.html'), keys = [...words.slice(0, words.indexOf('const LISTS')).matchAll(/(?:^|[ {])([a-zA-Z]\w*): '/gm)].map(m => m[1]); assert.equal(new Set(keys).size, keys.length); const used = [...code.matchAll(/\bt\('(\w+)'|data-(?:t|label|hint)="(\w+)"/g)].map(m => m[1] ?? m[2]); for (const k of used) assert.ok(keys.includes(k), k); for (const k of keys) assert.ok(new RegExp(`['"]${k}['"]`).test(code), `unused: ${k}`);
  const sw = read('./sw.js'); for (const f of readdirSync(new URL('.', import.meta.url))) if (/\.js$/.test(f) && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f); assert.ok(sw.includes(JSON.parse(read('./app.json')).version));
});
