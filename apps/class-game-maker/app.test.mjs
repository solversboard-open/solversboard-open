import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GAMES, clean, fits, pairs, spelled, groups, signs, readList, readRows, addAll } from './logic.js';
import { play, WORDS } from './play.js';
import { dataOf, pupilFile } from './page.js';
import { LISTS } from './starters.js';
import { t } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'); let n = 0; const id = () => 'i' + ++n, listOf = text => addAll(clean({ id: 'l1', type: 'list', name: 'My <b>list</b>', items: [] }), readList(text).items, id).list;

test('typed lists are read in several ways', () => {
  const r = readList('dog = chien\n2. cat - chat\n# Food:\nbread | pain\nmilk | lait | Drinks\n- water: eau\napple\n10 × 7 = 70\nself-made – fait maison\n#\n'); assert.deepEqual(r.items.map(i => [i.a, i.b, i.g]), [['dog', 'chien', ''], ['cat', 'chat', ''], ['bread', 'pain', 'Food'], ['milk', 'lait', 'Drinks'], ['water', 'eau', 'Food'], ['apple', '', 'Food'], ['10 × 7', '70', 'Food'], ['self-made', 'fait maison', 'Food'], ['#', '', 'Food']].slice(0, 9)); assert.deepEqual(readList('alone\na\tb\tc').lost, ['alone']);
  const q = readRows([['List'], ['Nr', 'Word', 'Translation', 'Group'], [1, 'dog', 'chien', 'Animals'], [2, 'x', '', '']]); assert.deepEqual(q.items, [{ a: 'dog', b: 'chien', g: 'Animals' }]); assert.equal(q.lost.length, 1); assert.equal(readRows([['a', 1], ['b', 2]]).items.length, 2); const l = listOf('a = b\nc = d'); assert.equal(addAll(l, [{ a: 'A', b: 'B' }, { a: 'e', b: 'f' }], id).n, 1);
});

test('games are offered only when the list fits', () => {
  const f = s => fits(listOf(s).items); assert.deepEqual(GAMES.filter(g => !f('a = b')[g]), []); assert.deepEqual(GAMES.filter(g => !f('dog = chien')[g]), ['guess', 'letters']); assert.deepEqual(GAMES.filter(g => !f('one = 1\ntwo = 2\nthree = 3')[g]), ['memory', 'match', 'guess', 'letters']); for (const x of LISTS) { const l = listOf(x.text), g = GAMES.filter(k => !fits(l.items)[k]); assert.ok(g.length >= (x.k === 'x_wordkinds' ? 3 : 4), x.k + g); assert.equal(readList(x.text).lost.length, 0); }
  assert.equal(pairs(listOf('cat = animal\ndog = animal\nrose = plant\nROSE = flower').items).length, 2); assert.deepEqual(spelled(listOf('a = x\nab = y\n12 = z\none two three four = k\nọ̀kan = one').items).map(i => i.a), ['ab', 'ọ̀kan']); assert.equal(signs('ọ̀kan').length, 4); const g = groups(listOf('# A\nx\ny\n# B\nx\nz').items); assert.deepEqual([...g].map(([k, l]) => k + l.map(i => i.a).join('')), ['Ay', 'Bz']);
});

test('the file for pupils is complete in itself and safe', () => {
  const l = listOf('</script><script>alert(1)</script> = b\nc = d\ne = f\ng = h'); const h = pupilFile(l, () => '', t); assert.equal(h.match(/<script>/g).length, 1); assert.equal(h.match(/<\/script>/g).length, 1); assert.ok(h.includes('My &lt;b&gt;list')); assert.ok(!/https?:\/\//.test(h.replace(/open\.solversboard\.com/g, ''))); assert.ok(h.includes('{n} seconds')); const code = play.toString(); for (const w of ['fits(', 'signs(', ' t(', 'LOOK', 'WORDS']) assert.ok(!code.includes(w), w); const used = [...code.matchAll(/say\('(\w+)'/g)].map(m => m[1]); for (const k of used) if (!/^[gsh]_$/.test(k)) assert.ok(WORDS.includes(k), k); const d = dataOf(listOf(LISTS[3].text), () => ''); assert.equal(d.pairs.length, 15); assert.equal(d.groups.length, 3); assert.equal(new Set(d.pairs[0].signs).size > 1, true);
  assert.equal(clean({ id: 'x', type: 'list', name: '' }), null); assert.equal(clean({ id: 'x', type: 'list', name: 'n', items: [{ id: 'a', a: 'x' }], off: ['zz', 'race'] }).items.length, 0);
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'play.js', 'page.js', 'starters.js', 'desk.js', 'photos.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', 'needPairs', 'needWords', 'needGroups', ...WORDS, ...pre('tab_', ['play', 'lists', 'edit', 'more']), ...pre('w_', ['ab', 'ba', 'mix'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
