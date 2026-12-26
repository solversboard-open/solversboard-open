import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PACKS } from './packs.js';
import { GAMES, KINDS, clean, readNames, readCards, keyOf, allPacks, deck, remember, turnOf, roundOf, over, points, ranking, deal, below, mixed } from './logic.js';
import { t } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8');

test('ready-made cards are complete', () => {
  for (const p of PACKS) { const lines = p.text.split('\n').length, l = readCards(p.kind, p.text); assert.equal(l.length, lines, p.name); assert.ok(lines >= 20 && KINDS.includes(p.kind)); if (p.kind === 'no') for (const c of l) { assert.equal(c.no.length, 5, c.w); assert.ok(!c.no.some(x => x.toLowerCase() === c.w.toLowerCase())); } if (p.kind === 'word' || p.kind === 'place') assert.ok(l.every(c => c.w.length < 40)); } assert.equal(new Set(PACKS.map(p => p.id)).size, PACKS.length); for (const k of Object.values(GAMES)) assert.ok(PACKS.some(p => p.kind === k), k); const w = PACKS.filter(p => p.kind === 'word').flatMap(p => readCards('word', p.text).map(keyOf)); assert.equal(new Set(w).size, w.length);
});

test('reading typed cards and names', () => {
  assert.deepEqual(readCards('no', '1. Beach: sand, sea\nNothing here\n- Tea = cup; hot'), [{ w: 'Beach', no: ['sand', 'sea'] }, { w: 'Tea', no: ['cup', 'hot'] }]); assert.deepEqual(readCards('rather', 'fly | swim or dive\neat or drink\nonly one'), [{ a: 'fly', b: 'swim or dive' }, { a: 'eat', b: 'drink' }]); assert.deepEqual(readCards('word', ' Eba \n\neba\n3 bears').map(c => c.w), ['Eba', '3 bears']); assert.deepEqual(readNames('Ada\nBen, ada;  Chi '), ['Ada', 'Ben', 'Chi']);
});

test('cards come before they come again', () => {
  const own = [{ id: 'a', kind: 'word', text: 'A\nB\nC\nD' }, { id: 'b', kind: 'word', text: 'D\nE' }, { id: 'c', kind: 'talk', text: 'x' }], all = allPacks(own); assert.equal(all.length, PACKS.length + 3); let d = deck(all, ['a', 'b', 'c'], 'word', ['a', 'c']); assert.equal(d.length, 5); assert.deepEqual(d.slice(0, 3).map(c => c.w).sort(), ['B', 'D', 'E']); d = deck(own, [], 'word', []); assert.equal(d.length, 5); assert.deepEqual(remember(['a', 'b'], [{ w: 'A' }, { w: 'Q' }]), ['b', 'a', 'q']); const n = [0, 0, 0]; for (let i = 0; i < 3000; i++) n[below(3)]++; assert.ok(n.every(x => x > 850 && x < 1150)); assert.deepEqual(mixed([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test('turns and points', () => {
  const g = clean({ id: 'game', game: 'no', names: ['Red', 'Blue'], rounds: 2, log: [{ who: 0, got: ['a', 'b'], miss: ['c'], bad: ['d'] }, { who: 1, got: ['e'], bad: [] }, { who: 0, got: [], bad: [] }] }); assert.deepEqual([turnOf(g), roundOf(g), over(g)], [1, 2, false]); assert.deepEqual(points(g), [1, 1]); assert.deepEqual(ranking(g).map(x => x.place), [1, 1]); const h = { ...g, log: [...g.log, { who: 1, got: ['z'], miss: [], bad: [] }] }; assert.ok(over(h)); assert.equal(ranking(h)[0].name, 'Blue'); assert.deepEqual(clean(JSON.parse(JSON.stringify(g))), g);
  const s = clean({ id: 'game', game: 'spy', names: ['A', 'B', 'C'], log: [{ end: 'caught', spies: [1], w: 'x' }, { end: 'guessed', spies: [0], w: 'y' }, { end: 'free', spies: [2], w: 'y' }] }); assert.deepEqual(points(s), [4, 0, 3]); const seen = new Set(); for (let i = 0; i < 200; i++) { const d = deal(5, 4, { w: 'x' }); assert.equal(d.spies.length, 2); d.spies.forEach(x => seen.add(x)); assert.ok(d.first < 5); } assert.equal(seen.size, 5); assert.equal(deal(3, 1, { w: 'x' }).spies.length, 1); assert.equal(clean({ id: 'x', type: 'pack', kind: 'zz' }), null); assert.equal(clean({ id: 'me', secs: 'abc' }).secs, 60);
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'desk.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', 'goOnBtn', 'pause', 'timeOverSpy', 'firstAsk', ...['g_', 'd_', 'h_'].flatMap(x => pre(x, Object.keys(GAMES))), ...pre('k_', KINDS), ...pre('m_', ['got', 'miss', 'bad']), ...pre('e_', ['caught', 'free', 'guessed']), ...pre('tab_', ['games', 'play', 'packs', 'more'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
