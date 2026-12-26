import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GAMES, LEVELS, DAILY, DIRS, FIELD, clean, better, streak, longest, dayAfter, seedFor, wordFor, mark, combine, reachSteps, makeReach, makeSlide, slid, slide, push, drop, stuck, around, counts, openField, deduce, noGuess, makeMines, begin } from './logic.js';
import { WORDS } from './wordlist.js';
import { chance } from './chance.js';
import { solve, plain } from './sudoku.js';
import { t } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8');

test('the word', () => {
  assert.ok(WORDS.length > 700 && WORDS.every(w => /^[a-z]{5}$/.test(w))); assert.equal(new Set(WORDS).size, WORDS.length); assert.equal(new Set(WORDS.map((_, i) => wordFor(1, dayAfter('2026-01-01', i)))).size, WORDS.length); assert.deepEqual(mark('allow', 'llama'), [1, 2, 1, 0, 0]); assert.deepEqual(mark('eerie', 'there'), [1, 0, 1, 0, 2]); assert.deepEqual(mark('apple', 'apple'), [2, 2, 2, 2, 2]);
});

test('reach the number', () => {
  assert.deepEqual(combine([3, 4, 5], 0, '+', 2), [4, 8]); assert.equal(combine([3, 4], 0, '−', 1), null); assert.equal(combine([3, 4], 1, '÷', 0), null); assert.deepEqual(combine([12, 4], 0, '÷', 1), [3]); assert.equal(combine([3], 0, '+', 0), null); assert.equal(reachSteps([2, 2], 100), null);
  for (const level of LEVELS.reach) for (let i = 1; i < 25; i++) { const q = makeReach(i, level); assert.deepEqual(q, makeReach(i, level)); let l = [...q.nums]; for (const s of q.steps) { const [a, op, b, , v] = s.split(' '), i1 = l.indexOf(Number(a)); let j = l.indexOf(Number(b)); if (j === i1) j = l.indexOf(Number(b), i1 + 1); l = combine(l, i1, op, j); assert.equal(l?.at(-1), Number(v), s); } assert.equal(l.at(-1), q.target); }
});

test('mines never need a guess', () => {
  for (const level of LEVELS.mines) for (let i = 1; i < 12; i++) { const m = makeMines(i, level), [w, h, n] = FIELD[level], num = counts(m.mines, w, h); assert.ok(m.tried > 0); assert.equal(m.mines.length, n); assert.equal(num[m.start], 0); let open = openField([], num, w, h, m.start); while (open.length < w * h - n) { const d = deduce(open, num, w, h, n); assert.ok(d.safe.length); assert.ok(d.safe.every(k => num[k] >= 0) && d.mines.every(k => num[k] < 0)); for (const k of d.safe) open = openField(open, num, w, h, k); } } const num = counts([0], 2, 1); assert.deepEqual(num, [-1, 1]); assert.equal(noGuess(1, counts([0, 5], 6, 1), 6, 1, 2), false); assert.equal(around(0, 8, 8).length, 3);
});

test('sliding and doubling', () => {
  for (const n of [3, 4, 5]) for (let i = 1; i < 20; i++) { const l = makeSlide(i, n), h = l.indexOf(0); assert.deepEqual([...l].sort((a, b) => a - b), [...Array(n * n).keys()]); assert.ok(!slid(l)); let odd = 0; const q = [...l]; for (let k = 0; k < q.length; k++) while (q[k] !== (k + 1) % q.length) { const j = (q[k] + q.length - 1) % q.length; [q[k], q[j]] = [q[j], q[k]]; odd ^= 1; } const far = (n - 1 - h % n) + (n - 1 - Math.floor(h / n)); assert.equal(odd, far % 2); } assert.deepEqual(slide([1, 2, 3, 4, 5, 6, 0, 7, 8], 3, 8), { l: [1, 2, 3, 4, 5, 6, 7, 8, 0], m: 2 }); assert.equal(slide([1, 2, 3, 4, 5, 6, 0, 7, 8], 3, 1), null);
  const g = [2, 2, 2, 0, 4, 0, 4, 8, 0, 0, 0, 0, 2, 0, 0, 2]; assert.deepEqual(push(g, 'left').g, [4, 2, 0, 0, 8, 8, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0]); assert.equal(push(g, 'left').got, 16); assert.deepEqual(push(g, 'right').g.slice(0, 8), [0, 0, 2, 4, 0, 0, 8, 8]); assert.deepEqual(push([2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0], 'down').g, [0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0]); assert.equal(push([2, 4, 0, 0, ...Array(12).fill(0)], 'left'), null); assert.ok(stuck([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2])); assert.equal(drop(Array(16).fill(0), chance(3)).filter(Boolean).length, 1);
});

test('all games begin, are kept, and the same day is the same', () => {
  for (const g of GAMES) for (const level of LEVELS[g]) { const s = begin(g, level, 77), r = clean({ id: 'run-' + g, game: g, level, seed: 77, ms: 5, s }); assert.deepEqual(s, begin(g, level, 77)); assert.deepEqual(clean(JSON.parse(JSON.stringify(r))), r); if (g === 'sudoku') { assert.equal(solve([...s.given], s.n, 2).found, 1); if (level === 'medium') assert.ok(plain(s.given, 9)); } if (g === 'pairs') assert.equal(new Set(s.cards).size, Number(level) / 2); } for (const g in DAILY) { assert.ok(LEVELS[g].includes(DAILY[g])); assert.notEqual(seedFor('2026-01-01', g), seedFor('2026-01-02', g)); } assert.equal(clean({ id: 'run-word', game: 'word', level: '9', s: {} }), null); assert.equal(clean({ id: 'day-2026-13-01' }), null);
});

test('records and days in a row', () => {
  let b = better(null, 'word', '5', { won: true, ms: 9000, n: 4 }); b = better(b, 'word', '5', { won: true, ms: 100, n: 3 }); b = better(b, 'word', '5', { won: false, ms: 1, n: 6 }); assert.deepEqual([b.plays, b.won, b.n, b.sum, b.by], [3, 2, 3, 7, [0, 0, 1, 1, 0, 0]]); let s = better(null, 'sudoku', 'easy', { won: true, ms: 9000, n: 0 }); s = better(s, 'sudoku', 'easy', { won: true, ms: 11000, n: 0 }); assert.deepEqual([s.ms, s.sum, s.n], [9000, 20000, null]); let d = better(null, 'double', '4', { won: false, ms: 1, n: 500 }); d = better(d, 'double', '4', { won: false, ms: 1, n: 300 }); assert.deepEqual([d.n, d.sum], [500, 800]); assert.deepEqual(clean(b), b);
  const day = (x, ok) => clean({ id: 'day-' + x, done: { word: { ok, n: 3, ms: 5 } } }), l = [day('2026-02-27', true), day('2026-02-28', true), day('2026-03-01', true), day('2026-03-03', true), day('2026-03-04', false)]; assert.equal(streak(l, '2026-03-04'), 1); assert.equal(streak(l, '2026-03-02'), 3); assert.equal(streak(l, '2026-03-09'), 0); assert.equal(longest(l), 3);
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'desk.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', 'solved', 'lost', 'goOn', 'playIt', 'triesIs', 'movesIs', 'pointsIs', 'flagMode', 'openMode', ...['g_', 'd_', 'h_'].flatMap(x => pre(x, GAMES)), ...GAMES.flatMap(g => pre(`l_${g}_`, LEVELS[g])), ...pre('s_', [0, 1, 2]), ...pre('d_', Object.keys(DIRS)), ...pre('tab_', ['today', 'all', 'puzzle', 'records', 'more'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
