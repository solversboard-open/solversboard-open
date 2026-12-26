import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readList, boxes, forGrid, bare } from './lists.js';
import { KINDS, LEVELS, clean, fresh, make } from './logic.js';
import { crossword } from './cross.js';
import { wordSearch, find, WAYS } from './search.js';
import { bingo, won, TENS } from './bingo.js';
import { sudoku, solve, plain } from './sudoku.js';
import { match, jumble, code, maze } from './small.js';
import { drawSheets } from './sheet.js';
import { LISTS } from './starters.js';
import { openFonts } from './paper.js';
import { t, paperWords } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'), words = forGrid(readList(LISTS[0].words.join('\n')), true).list;

test('lists are read from lines, clues, Excel columns and commas', () => {
  assert.deepEqual(readList('1. Lion: king of animals\n- Goat – eats grass\nHen\tlays eggs\nCat = pet\n\nice-cream'), [{ word: 'Lion', clue: 'king of animals' }, { word: 'Goat', clue: 'eats grass' }, { word: 'Hen', clue: 'lays eggs' }, { word: 'Cat', clue: 'pet' }, { word: 'ice-cream', clue: '' }]); assert.deepEqual(readList('one, two; three').map(x => x.word), ['one', 'two', 'three']); assert.deepEqual(readList('42: 6 × 7'), [{ word: '42', clue: '6 × 7' }]); assert.deepEqual(readList('3 blind mice'), [{ word: '3 blind mice', clue: '' }]); assert.deepEqual(readList('https://a.b/c')[0].word, 'https://a.b/c');
  assert.deepEqual(boxes('ice-cream 2'), [...'ICECREAM2']); assert.deepEqual(boxes('ọ̀rẹ́').length, 3); assert.deepEqual(boxes('été', false), ['E', 'T', 'E']); assert.equal(bare('Ọṣun Ɓera'), 'Osun Bera'); const g = forGrid(readList('Cat\ncat\nA\nDog'), true); assert.equal(g.list.length, 2); assert.deepEqual(g.left, ['A']);
});

test('crosswords: words only touch where they cross, all runs of letters are words', () => {
  for (let s = 1; s <= 30; s++) { const c = crossword(words, s), known = new Set(words.map(w => w.l.join(''))); assert.deepEqual(c.left, []); const runs = []; for (const [n, m, at] of [[c.h, c.w, (a, b) => c.cells[a * c.w + b]], [c.w, c.h, (a, b) => c.cells[b * c.w + a]]]) for (let a = 0; a < n; a++) runs.push(...Array.from({ length: m }, (_, b) => at(a, b) || ' ').join('').split(' ').filter(r => r.length > 1)); assert.equal(runs.length, words.length); for (const r of runs) assert.ok(known.has(r), r); assert.ok(c.w <= 24 && c.h <= 24); const nos = c.words.map(w => w.no); assert.equal(Math.max(...nos), c.starts.size); }
  assert.deepEqual(crossword(words, 5), crossword(words, 5)); assert.notDeepEqual(crossword(words, 5).cells, crossword(words, 6).cells); assert.deepEqual(crossword(forGrid(readList('abc\nxyz'), true).list, 1).left.length, 1);
});

test('word searches: every word once, only in allowed directions, hidden message in order', () => {
  for (const level of LEVELS) for (let s = 1; s <= 30; s++) { const c = wordSearch(words, s, { level }); assert.deepEqual(c.left, []); for (const p of c.put) { assert.equal(find(c.cells, c.n, p.l).length, 1, p.word); assert.ok(WAYS[level].some(([a, b]) => a === p.dx && b === p.dy)); assert.equal(p.l.map((_, i) => c.cells[(p.y + p.dy * i) * c.n + p.x + p.dx * i]).join(''), p.l.join('')); } }
  const m = boxes('Well done'), c = wordSearch(words, 3, { message: m }), used = new Set(c.put.flatMap(p => p.l.map((_, i) => (p.y + p.dy * i) * c.n + p.x + p.dx * i))); assert.equal(c.cells.filter((_, i) => !used.has(i)).slice(0, m.length).join(''), 'WELLDONE'); assert.ok(wordSearch(words, 1, { size: 8 }).left.length > 0); assert.equal(wordSearch(words, 1, { size: 20 }).n, 20);
});

test('bingo: no card twice, the numbers follow the rules, winning is found', () => {
  const a = bingo([], 1, { mode: '75', cards: 200 }); assert.equal(new Set(a.cards.map(c => c.rows.flat().join())).size, 200); for (const c of a.cards) { c.rows.forEach((l, y) => l.forEach((v, x) => { if (x === 2 && y === 2) assert.equal(v, ''); else assert.ok(+v > x * 15 && +v <= x * 15 + 15); })); assert.equal(new Set(c.rows.flat()).size, 25); } assert.equal(new Set(a.calls.map(c => c.answer)).size, 75); assert.match(a.calls.find(c => c.answer === '31').call, /^N /);
  const b = bingo([], 1, { mode: '90', cards: 200 }); for (const c of b.cards) { for (const l of c.rows) assert.equal(l.filter(Boolean).length, 5); for (let x = 0; x < 9; x++) { const l = c.rows.map(r => r[x]).filter(Boolean).map(Number); assert.ok(l.length >= 1 && l.every(v => v >= TENS[x][0] && v <= TENS[x][1])); assert.deepEqual(l, [...l].sort((p, q) => p - q)); } }
  const items = readList(LISTS[4].words.join('\n')), c = bingo(items, 2, { n: 5, cards: 40 }); assert.equal(c.cards.length, 40); assert.equal(c.calls.find(q => q.answer === '42').call, '6 × 7'); assert.equal(c.cards[0].rows[2][2], ''); assert.deepEqual(bingo(items.slice(0, 5), 1, { n: 3 }).wrong, 'needWords'); assert.ok(bingo(items.slice(0, 8), 1, { n: 3, cards: 3 }).same); assert.equal(bingo(items.slice(0, 9), 1, { n: 3, cards: 60 }).cards.length, 9);
  const card = c.cards[0], w0 = won(card, new Set()); assert.equal(w0.lines, 0); assert.equal(won(card, new Set(card.rows[1])).lines, 1); assert.equal(won(card, new Set(card.rows.map((l, i) => l[i]))).lines, 1); assert.equal(won(card, new Set(card.rows.flat())).full, true); assert.equal(won(b.cards[0], new Set(b.cards[0].rows[0])).lines, 1);
});

test('sudoku has exactly one solution at every size and level', () => {
  for (const n of [4, 6, 9]) for (const l of LEVELS) for (let s = 1; s <= 12; s++) { const q = sudoku(s, n, l), g = [...q.given]; assert.equal(solve([...g], n, 2).found, 1); assert.ok(q.full.every((v, i) => v >= 1 && v <= n && (!g[i] || g[i] === v))); for (let r = 0; r < n; r++) { assert.equal(new Set(q.full.slice(r * n, r * n + n)).size, n); assert.equal(new Set(q.full.filter((_, i) => i % n === r)).size, n); assert.equal(new Set(q.full.filter((_, i) => Math.floor(Math.floor(i / n) / q.bh) * (n / q.bw) + Math.floor(i % n / q.bw) === r)).size, n); } if (l !== 'hard') assert.ok(plain(g, n)); }
  assert.equal(solve(Array(16).fill(0), 4, 2).found, 2);
});

test('matching, mixed letters, code and maze', () => {
  const items = readList(LISTS[1].words.join('\n')), m = match(items, 4); assert.equal(m.length, 3); for (const b of m) b.left.forEach((w, i) => assert.equal(items.find(x => x.word === w).clue, b.right[b.key[i]])); assert.ok(m[0].key.every((k, i) => k !== i));
  for (const q of jumble(items, 3)) { assert.notEqual(q.show.join(''), q.l.join('')); assert.deepEqual([...q.show].sort(), [...q.l].sort()); } assert.deepEqual(jumble([{ word: 'ice cream', clue: '' }], 1, { mode: 'vowels' })[0].show.join(''), '_C_  CR__M'); assert.equal(jumble([{ word: 'ọmọ', clue: '' }], 1, { mode: 'vowels' })[0].show.join(''), '_M_'); assert.ok(jumble(items, 1, { mode: 'some' }).every(q => q.show.includes('_')));
  const c = code('Meet me!\nNow', 5, 2); assert.equal(c.key.length, 6); assert.equal(c.key.filter(k => k.shown).length, 2); const back = new Map(c.key.map(k => [k.no, k.c])); assert.equal(c.words.map(w => (w ? w.map(v => back.get(v.no) ?? v.c).join('') : '/')).join(' '), 'MEET ME! / NOW');
  for (const l of LEVELS) { const z = maze(7, l), open = (a, b) => (b === a + 1 ? !(z.walls[a] & 1) : b === a - 1 ? !(z.walls[b] & 1) : b > a ? !(z.walls[a] & 2) : !(z.walls[b] & 2)); assert.equal(z.way[0], 0); assert.equal(z.way.at(-1), z.w * z.h - 1); for (let i = 1; i < z.way.length; i++) assert.ok(open(z.way[i - 1], z.way[i])); assert.equal([...z.walls].reduce((n, v, i) => n + (!(v & 1) && i % z.w < z.w - 1) + (!(v & 2) && i < z.w * (z.h - 1)), 0), z.w * z.h - 1); }
});

test('saved puzzles are cleaned, and every kind can be drawn in many ways without leaving the page', async () => {
  assert.equal(clean({ id: 'a b' }), null); const d = clean({ id: 'x', kind: 'no', seed: 'q', set: { n: 9, cards: 9999, size: 3 } }); assert.equal(d.kind, 'cross'); assert.equal(d.set.cards, 200); assert.equal(d.set.size, 6); assert.deepEqual(clean(structuredClone(d)), d);
  const window = {}; new Function('window', 'globalThis', here1('vendor/noto-sans.js') + ';globalThis.F=typeof SB_FONT==="undefined"?window.SB_FONT:SB_FONT')(window, window); const fonts = await openFonts(window.F ?? window.SB_FONT); let pages = 0;
  const long = Array.from({ length: 90 }, (_, i) => `${LISTS[i % 3].words[i % 14].split(':')[0]}${i}: A rather long clue that goes on over more than one line because somebody has written a whole sentence here`).join('\n'), check = async (kind, words1, set) => { const q = fresh('a', { kind, words: words1, title: 'A title', text: 'Hello there, meet me at 5 near the bridge.', seed: 3, set }), m = await make(q), p = drawSheets(fonts, q, m, paperWords(kind)); assert.ok(p.pages.length || m.notes.length); p.pages.forEach((l, n) => l.forEach(o => { pages++; if (o.t === 'text') { const w = o.runs.reduce((a, r) => a + r.w, 0) * o.size / 1000; assert.ok(o.x > -1 && o.x + w < p.w + 1 && o.y > 0 && o.y < p.h, `${kind} ${JSON.stringify(set)} page ${n}`); } if (o.t === 'path') assert.ok(!/NaN|undefined/.test(o.d)); })); };
  for (const w of [LISTS[0].words.join('\n'), 'Cat\nCar: goes', long, LISTS[5].words.join('\n')]) for (const page of ['a4', 'letter']) { for (const list of ['words', 'clues', 'none']) await check('search', w, { list, page, message: 'Well done', sheets: 2 }); await check('cross', w, { bank: true, help: '25', page }); await check('cross', w, { sheets: 2, page }); for (const per of ['1', '2', '4', '6']) for (const mode of ['words', '75', '90']) for (const n of ['3', '5']) await check('bingo', w, { per, mode, n, cards: 7, cut: true, page }); for (const j of ['mix', 'vowels', 'some']) await check('jumble', w, { jumble: j, page }); await check('match', w, { page, sheets: 3 }); await check('code', w, { page, given: 5 }); }
  for (const per of ['1', '2', '4', '6']) for (const sud of ['9', '6', '4']) await check('sudoku', '', { sudper: per, sud }); for (const z of LEVELS) await check('maze', '', { maze: z, sheets: 2 }); assert.ok(pages > 1000);
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'bingo.js', 'starters.js', 'desk.js', 'words.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', ...pre('tab_', ['make', 'call', 'mine']), ...pre('k_', KINDS), ...pre('v_', LEVELS), ...pre('d_', LEVELS), ...pre('h_', ['0', '10', '25']), ...pre('li_', ['words', 'clues', 'none']), ...pre('m_', ['words', '75', '90']), ...pre('s_', ['9', '6', '4']), ...pre('j_', ['mix', 'vowels', 'some'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
