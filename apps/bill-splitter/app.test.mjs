import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { split, settle, work, balances, newGroup, newEntry, changeHome, rateOf, readRate, clean, readBackup, toCsv, asText, usedIn, names, foreign, byDate, units, MODES } from './logic.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const trip = (...n) => ({ ...newGroup('USD'), name: 'Trip', people: n.map(x => ({ id: x.toLowerCase(), name: x })) }), spend = (g, more) => { const e = { ...newEntry(g), ...more }; if (typeof more.by === 'string') { e.payers = [{ p: more.by, v: '' }]; delete e.by; } g.entries.push(e); return e; }, owed = (e, g) => { const r = work(e, g); assert.equal(r.error, undefined); return Object.fromEntries([...r.owed].map(([k, v]) => [k, Number(v)])); }, total = m => [...m.values()].reduce((a, b) => a + b, 0n);
let seed = 11; const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };

test('sharing out never loses or adds a cent', () => {
  assert.deepEqual(split(100n, [1n, 1n, 1n], 0), [34n, 33n, 33n]); assert.deepEqual(split(100n, [1n, 1n, 1n], 1), [33n, 34n, 33n]); assert.deepEqual(split(-100n, [1n, 1n, 1n]), [-34n, -33n, -33n]); assert.deepEqual(split(5n, [0n, 0n]), [0n, 0n]);
  for (let i = 0; i < 500; i++) { const w = Array.from({ length: 1 + rnd(9) }, () => BigInt(rnd(50))), n = BigInt(rnd(1e6)); if (w.some(Boolean)) { const s = split(n, w, rnd(1000)); assert.equal(s.reduce((a, b) => a + b, 0n), n); s.forEach((x, k) => w[k] || assert.equal(x, 0n)); } }
});
test('the five ways to split', () => {
  const g = trip('Ada', 'Bo', 'Cy'); assert.deepEqual(owed(spend(g, { amount: '90' }), g), { ada: 3000, bo: 3000, cy: 3000 }); assert.deepEqual(owed(spend(g, { amount: '90', who: ['ada', 'cy'] }), g), { ada: 4500, cy: 4500 });
  assert.deepEqual(owed(spend(g, { amount: '100', mode: 'shares', vals: [{ p: 'ada', v: '2' }, { p: 'bo', v: '1.5' }, { p: 'cy', v: '0.5' }] }), g), { ada: 5000, bo: 3750, cy: 1250 });
  assert.deepEqual(owed(spend(g, { amount: '80', mode: 'percent', vals: [{ p: 'ada', v: '75' }, { p: 'bo', v: '25' }] }), g), { ada: 6000, bo: 2000 }); assert.deepEqual(owed(spend(g, { amount: '10.01', mode: 'exact', vals: [{ p: 'ada', v: '3.34' }, { p: 'cy', v: '6.67' }] }), g), { ada: 334, cy: 667 });
  const e = spend(g, { amount: '60', tip: '10', mode: 'items', items: [{ what: 'Fish', price: '30', who: ['ada'] }, { what: 'Rice', price: '10', who: ['bo'] }, { what: 'Water', price: '20', who: ['ada', 'bo'] }, { what: '', price: '', who: [] }] }); assert.deepEqual(owed(e, g), { ada: 4400, bo: 2200 }); assert.equal(work(e, g).extra, 600n);
});
test('mistakes are named, with what is still missing', () => {
  const g = trip('Ada', 'Bo'), err = more => { const e = { ...newEntry(g), amount: '10', ...more }; return work(e, g); }; assert.equal(err({ amount: '' }).error, 'amount'); assert.equal(err({ amount: '-5' }).error, 'amount'); assert.equal(err({ who: [] }).error, 'who'); assert.equal(err({ tip: 'x' }).error, 'tip');
  const p = err({ mode: 'percent', vals: [{ p: 'ada', v: '60' }] }); assert.deepEqual([p.error, p.gap], ['percentSum', 400000n]); const x = err({ mode: 'exact', vals: [{ p: 'ada', v: '12' }] }); assert.deepEqual([x.error, x.gap], ['exactSum', -200n]); const s = err({ several: true, payers: [{ p: 'ada', v: '4' }] }); assert.deepEqual([s.error, s.gap], ['payersSum', 600n]);
  assert.equal(err({ mode: 'items', items: [{ what: 'a', price: '3', who: [] }] }).error, 'itemWho'); assert.equal(err({ mode: 'items' }).error, 'itemsNone'); assert.equal(err({ currency: 'EUR' }).error, 'rate'); assert.equal(err({ kind: 'pay', to: 'ada' }).error, 'same'); assert.equal(err({ mode: 'shares', vals: [{ p: 'ada', v: 'abc' }] }).error, 'number');
  g.entries.push({ ...newEntry(g), amount: '' }); assert.equal(balances(g).wrong.length, 1); assert.equal(balances(g).spent, 0n);
});
test('balances: several payers, payments, and always zero together', () => {
  const g = trip('Ada', 'Bo', 'Cy'); spend(g, { amount: '100', several: true, payers: [{ p: 'ada', v: '70' }, { p: 'bo', v: '30' }] }); g.entries.push({ ...newEntry(g, 'pay'), amount: '20', payers: [{ p: 'cy', v: '' }], to: 'ada' }); const b = balances(g); assert.equal(b.spent, 10000n); assert.equal(b.people.reduce((n, p) => n + p.balance, 0n), 0n); const ada = b.people[0]; assert.deepEqual([ada.paid, ada.got], [7000n, 2000n]); assert.equal(ada.balance, 7000n - ada.share - 2000n);
});
test('other currencies use the typed rate, either way round', () => {
  const g = trip('Ada', 'Bo'); g.home = 'NGN'; const e = spend(g, { amount: '10', currency: 'USD', by: 'ada' }), j = spend(g, { amount: '1000', currency: 'JPY', by: 'bo' }); assert.deepEqual(foreign(g), ['JPY', 'USD']); g.rates = [{ c: 'USD', r: '1,500', flip: false }, { c: 'JPY', r: '0.1', flip: true }];
  assert.equal(work(e, g).home, 1500000n); assert.equal(work(j, g).home, 1000000n); const before = balances(g).people.map(p => p.balance); changeHome(g, 'USD'); assert.deepEqual(rateOf(g, 'NGN'), [1n, 1500n]); assert.equal(work(e, g).home, 1000n); assert.equal(work(j, g).home, 667n); changeHome(g, 'NGN'); assert.ok(balances(g).people.every((p, i) => { const d = p.balance - before[i]; return d * d <= 1n; }));
  assert.deepEqual(readRate('0,00065'), [65n, 100000n]); assert.equal(readRate('0'), null); assert.equal(readRate('abc'), null); assert.equal(units('1.234', 'KWD'), 1234n); assert.equal(units('1500', 'JPY'), 1500n);
});
test('settling uses the fewest payments', () => {
  const run = v => settle(v.map((n, i) => ({ id: 'p' + i, balance: BigInt(n) }))), ok = v => { const { pays } = run(v), left = [...v]; for (const p of pays) { assert.ok(p.n > 0n); left[p.from.slice(1)] += Number(p.n); left[p.to.slice(1)] -= Number(p.n); } assert.ok(left.every(x => x === 0), JSON.stringify([v, left])); return pays.length; };
  assert.equal(ok([]), 0); assert.equal(ok([5, -5, 0]), 1); assert.equal(ok([50, 40, -30, -20, -40]), 3); assert.equal(ok([7, 6, -5, -8, 4, -4]), 4); assert.equal(ok([6, 4, -7, -3, 5, -5, 2, -2]), 5);
  assert.equal(ok([10, 9, -4, -6, -3, -6]), 4);                                                                 // two groups that come out even, though no two people match
  const brute = v => { const o = v.filter(Boolean), go = (rest) => { if (!rest.length) return 0; let best = 0; for (let m = 1; m < 1 << rest.length; m += 2) { let s = 0; rest.forEach((x, i) => { if (m >> i & 1) s += x; }); if (!s) best = Math.max(best, 1 + go(rest.filter((_, i) => !(m >> i & 1)))); } return best; }; return o.length - go(o); };
  for (let i = 0; i < 150; i++) { const v = Array.from({ length: 2 + rnd(6) }, () => rnd(21) - 10); v.push(-v.reduce((a, b) => a + b, 0)); assert.equal(ok(v), brute(v), String(v)); }
  const start = performance.now(), many = Array.from({ length: 15 }, () => rnd(9999) - 5000); many.push(-many.reduce((a, b) => a + b, 0)); assert.ok(ok(many) <= 15); assert.ok(performance.now() - start < 1500); const crowd = Array.from({ length: 60 }, () => rnd(99999) - 50000); crowd.push(-crowd.reduce((a, b) => a + b, 0)); assert.ok(ok(crowd) <= 60); assert.equal(run(crowd).fewest, false);
});
test('names, use of a person, order', () => {
  assert.deepEqual(names('Ada, Bo\nAda;  Cy '), ['Ada', 'Bo', 'Cy']); const g = trip('Ada', 'Bo', 'Cy'); spend(g, { amount: '5', who: ['ada', 'bo'], by: 'ada' }); assert.deepEqual(['ada', 'bo', 'cy'].map(p => usedIn(g, p)), [1, 1, 0]); assert.deepEqual(byDate([{ date: '2026-01-01', id: 1 }, { date: '2026-02-01', id: 2 }, { date: '2026-01-01', id: 3 }]).map(e => e.id), [2, 3, 1]);
});
test('text and spreadsheet', () => {
  const g = trip('Ada', '=Bo'); g.people[1].id = 'bo'; spend(g, { amount: '10', what: 'Taxi, night', by: 'ada', who: ['ada', 'bo'] }); const s = asText(g, t, 'en'); assert.match(s, /Total spent: \$10\.00/); assert.match(s, /=Bo pays Ada \$5\.00/); const c = toCsv(g, t); assert.match(c, /"Taxi, night",10\.00,USD,10\.00,Ada,5\.00,5\.00/); assert.match(c, /'=Bo/); assert.match(c, /5\.00,-5\.00\r\n$/);
});
test('files are checked before they are used', () => {
  assert.equal(readBackup({ app: 'other', groups: [] }), null); assert.equal(clean({ id: '../x', people: [] }), null); const g = trip('Ada', 'Bo'); spend(g, { amount: '5', by: 'ada' }); assert.deepEqual(clean(structuredClone(g)), g); assert.equal(readBackup({ app: 'bill-splitter', groups: [g] }).length, 1);
  const odd = clean({ id: 'a', home: 'XXX', people: [{ id: 'constructor', name: 5 }, { id: 'constructor' }, null], rates: [{ c: '__proto__' }], entries: [{ id: 'e', mode: '__proto__', payers: [{ p: 'gone', v: 1 }], who: ['gone'], date: '2026-02-31', items: 4 }, 3] }); assert.deepEqual([odd.home, odd.people, odd.rates.length, odd.entries.length, odd.entries[0].mode, odd.entries[0].date], ['USD', [{ id: 'constructor', name: '' }], 0, 1, 'equal', '']); assert.equal(balances(odd).wrong.length, 1);
});
test('every word used exists once, and every module is saved for offline use', () => {
  const html = here('index.html'), js = here('app.js') + here('logic.js'), keys = [...html.matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\b(?:t|say)\('(\w+)'(?= *[,)])/g)].map(m => m[1]).concat(MODES, MODES.map(m => 'h_' + m), [...here('logic.js').matchAll(/no\('(\w+)'/g)].map(m => 'e_' + m[1])); for (const k of keys) assert.notEqual(t(k), k, k);
  const all = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]); assert.equal(new Set(all).size, all.length, 'a word key is used twice'); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) assert.ok(sw.includes(`'${f}'`), f);
});
