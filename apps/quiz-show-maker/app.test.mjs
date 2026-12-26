import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MODES, WHO, HELPS, clean, items, scores, ranking, choicesOf, mark, opened, closed, nextOf, left, ladder, safe, climb, answered, stopped, nextClimber, help, canSwap, newGame, readQuestions, readTable, addAll, nextPoints } from './logic.js';
import { drawHost, drawAnswerSheet } from './sheet.js';
import { SETS } from './starters.js';
import { openFonts, Paper } from './paper.js';
import { Type } from './type.js';
import { t } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'); let n = 0; const id = () => 'i' + ++n, empty = () => ({ id: id(), type: 'quiz', name: 'Quiz', cats: [], last: null }), quizOf = text => addAll(empty(), readQuestions(text), id, 'Category').quiz, BIG = quizOf(SETS[0].text), game = (q, more = {}) => newGame(q, { id: 'g1', mode: 'board', teams: ['Red', 'Blue', 'Green'], set: { time: 30, minus: true, who: 'buzz' }, start: '2026-05-01T10:00', last: true, ...more });

test('typed questions are read in several ways', () => {
  const r = readQuestions('# Nature\n1. How many legs? = 8\n200: Largest ocean? | Pacific | Atlantic | Indian\nSolve 2 + 3 = ? = 5\nCategory: World\n2) What is the capital of Japan?\nA) Kyoto\nB) Tokyo\nC. Osaka\nAnswer: B\nWho?\na) one\nb) two *\nNo answer here\nMax time?\nAns: 10:30');
  assert.deepEqual(r.cats.map(c => c.name), ['Nature', 'World']); assert.deepEqual(r.cats[0].items.map(i => [i.q, i.a, i.wrong.length, i.pts]), [['How many legs?', '8', 0, null], ['Largest ocean?', 'Pacific', 2, 200], ['Solve 2 + 3 = ?', '5', 0, null]]); assert.deepEqual(r.cats[1].items.map(i => [i.q, i.a, i.wrong]), [['What is the capital of Japan?', 'Tokyo', ['Kyoto', 'Osaka']], ['Who?', 'two', ['one']], ['Max time?', '10:30', []]]); assert.deepEqual(r.lost, ['No answer here']);
  const q = addAll(empty(), r, id, 'Category').quiz; assert.deepEqual(q.cats[0].items.map(i => i.pts), [100, 200, 300]); assert.equal(addAll(q, readQuestions('More? = yes'), id, 'x').quiz.cats[1].items.length, 4); assert.equal(nextPoints({ items: [{ pts: 10 }, { pts: 20 }] }), 30);
});

test('tables are read with and without titles', () => {
  const r = readTable([['My quiz'], ['No', 'Question', 'A', 'B', 'C', 'Correct answer', 'Points', 'Topic'], ['1', 'Q1', 'x', 'y', 'z', 'B', 50, 'One'], ['2', 'Q2', 'k', 'l', '', 'k', '', 'Two'], ['3', 'Q3', '', '', '', '', '', '']]); assert.deepEqual(r.cats.map(c => c.name), ['One', 'Two']); assert.equal(r.cats[0].items[0].a, 'y'); assert.equal(r.cats[0].items[0].pts, 50); assert.ok(!r.cats[0].items[0].wrong.includes('y')); assert.deepEqual(r.lost, ['Q3']); const s = readTable([['Legs?', 8, 6, 7], ['Sea?', 'Red']]); assert.deepEqual(s.cats[0].items.map(i => [i.a, i.wrong.length]), [['8', 2], ['Red', 0]]);
});

test('the ready-made quizzes are complete and answers are not given twice', () => { for (const s of SETS) { const r = readQuestions(s.text); assert.equal(r.lost.length, 0); assert.ok(r.cats.length >= 4); for (const c of r.cats) { assert.equal(c.items.length, 5, c.name); for (const i of c.items) { assert.equal(i.wrong.length, 3, i.q); assert.equal(new Set([i.a, ...i.wrong]).size, 4, i.q); } } } });

test('board: marks, double fields, stakes, places and turns', () => {
  const q = structuredClone(BIG); q.cats[0].items[0].dbl = true; q.last = { q: 'Last?', a: 'Yes' }; let g = game(q); const [a, b] = q.cats[0].items; assert.equal(g.teams.length, 3); assert.equal(left(g), 25); g = opened(g, a.id); g = mark(g, a.id, 't1', -1); g = mark(g, a.id, 't2', 1); assert.deepEqual(scores(g), { t1: -200, t2: 200, t3: 0 }); g = mark(g, a.id, 't1', -1); assert.equal(scores(g).t1, 0); g = closed(g); assert.equal(g.turn, 1); assert.deepEqual(g.done, [a.id]); assert.equal(nextOf(g), b.id); g = mark(opened(g, b.id), b.id, 't3', 1); g = closed(g); assert.deepEqual(ranking(g).map(r => [r.team.id, r.place]), [['t2', 1], ['t3', 1], ['t1', 3]]);
  g = { ...opened(g, 'last'), stake: { t2: 150, t3: 50 } }; g = mark(mark(g, 'last', 't2', -1), 'last', 't3', 1); assert.deepEqual(scores({ ...g, set: { ...g.set, minus: false } }), { t1: 0, t2: 50, t3: 250 }); assert.deepEqual(clean(structuredClone(g)), g); g = closed(g); assert.equal(closed(g), g); assert.equal(newGame(q, { id: 'x', mode: 'board', teams: ['A'], set: {}, cats: [q.cats[1].id], last: false }).cats.length, 1);
  const c = choicesOf(g, a); assert.equal(c.length, 4); assert.deepEqual(c, choicesOf(g, a)); assert.ok(c.includes(a.a)); const spots = new Set(items(g).map(i => choicesOf(g, i).indexOf(i.a))); assert.equal(spots.size, 4);
});

test('ladder: steps, stars, helps, next player', () => {
  let g = game(BIG, { mode: 'climb', set: { steps: 10 } }); const l = ladder(g); assert.equal(l.length, 10); assert.equal(l.flat().length, 25); assert.ok(l[0][0].pts <= l[9][0].pts); assert.equal(g.last, null); const right = () => { g = climb(g); const i = items(g).find(x => x.id === g.open); assert.ok(l[g.run.step].some(x => x.id === i.id)); g = answered(g, i.a); };
  for (let k = 1; k <= 6; k++) { right(); assert.equal(g.run.step, k); } assert.ok(safe(5, 10) && !safe(10, 10) && !safe(4, 10)); g = climb(g); const i = items(g).find(x => x.id === g.open); g = help(g, 'half'); assert.equal(g.run.gone.length, 2); assert.ok(!g.run.gone.includes(i.a)); assert.equal(help(g, 'half'), g); if (canSwap(g)) { const o = g.open; g = help(g, 'swap'); assert.notEqual(g.open, o); assert.equal(g.run.gone.length, 0); } g = answered(g, 'nonsense'); assert.equal(g.run.state, 'out'); assert.equal(g.reached.t1, 5); assert.deepEqual(clean(structuredClone(g)), g);
  g = nextClimber(g); assert.equal(g.run.team, 1); right(); right(); g = stopped(g); assert.equal(scores(g).t2, 2); g = nextClimber(g); for (let k = 0; k < 10; k++) right(); assert.equal(g.reached.t3, 10); assert.equal(g.run.state, 'out'); assert.equal(ranking(g)[0].team.id, 't3'); g = nextClimber(g); assert.equal(climb(g), g); assert.ok(clean(structuredClone(g)));
});

test('broken files do no harm; printed lists fit', async () => {
  assert.equal(clean({ id: 'x', type: 'game', teams: [] }), null); assert.equal(clean({ id: '<b>', type: 'quiz', name: 'x' }), null); const g = clean({ ...game(BIG), open: 'nowhere', marks: { zz: { t1: 1 } }, turn: 99, fix: { t9: 4, t1: 'x' } }); assert.equal(g.open, ''); assert.deepEqual(g.marks, {}); assert.equal(g.turn, 2); assert.deepEqual(g.fix, {});
  const window = {}; new Function('window', here1('vendor/noto-sans.js') + ';window.F=SB_FONT')(window); const fonts = await openFonts(window.F), q = structuredClone(BIG); q.last = { q: 'Last? '.repeat(40), a: 'Yes' }; q.cats[0].items[0].q = 'A long question with many words '.repeat(18); for (const paper of ['a4', 'letter']) for (const job of [drawHost, drawAnswerSheet]) { const p = new Paper(fonts); job(p, q, { t, number: String, type: new Type(p), paper }); assert.ok(p.pages.length); p.pages.forEach((l, k) => l.forEach(o => { if (o.t === 'text') { const w = o.runs.reduce((a, r) => a + r.w, 0) * o.size / 1000; assert.ok(o.x > 0 && o.x + w < p.sizes[k][0] + 1 && o.y > 0 && o.y < p.sizes[k][1]); } })); }
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'stage.js', 'sheet.js', 'starters.js', 'desk.js', 'photos.js', 'second.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', ...pre('tab_', ['play', 'lists', 'edit', 'more']), ...pre('m_', MODES), ...pre('w_', WHO), ...pre('h_', HELPS)]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
