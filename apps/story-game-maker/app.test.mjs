import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LOOKS, COLORS, ENDS, clean, pageOf, freeName, readIf, parasOf, dataOf, toText, fromText, check, mapOf, numbers, bookOf } from './logic.js';
import { engine } from './engine.js';
import { STORIES } from './starters.js';
import { t } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'); let n = 0; const id = () => 'i' + ++n, of = text => (x => clean({ ...x, id: 's', type: 'story', name: x.name || 'x' }))(fromText(text, id)), made = x => of(x.text), words = s => check(s).list.map(([p, k]) => [p && pageOf(s, p).title, k]);

test('a story as text can be read and written again', () => {
  const s = of('Title: T\nBy: Me\nNumber: 🪙 coins = 5\n\n# A\n> sign 🌳\n> coins -2\n> get key\nHello {coins}\n\\* no choice\n[key] You have it.\n[no key] Not.\n* Go [coins 3, hidden] -> B\n* Jump -> B 2/6 C\n* Later -> ?\n\n# B\n> every time\nx\n* Back [not been C] -> A\n> end good\n# C\n> end');
  assert.equal(s.pages.length, 3); const a = s.pages[0]; assert.equal(a.text, 'Hello {coins}\n* no choice\n[key] You have it.\n[no key] Not.'); assert.deepEqual(a.gets.map(g => g.n), [-2, 1]); assert.deepEqual(a.choices.map(c => [c.text, pageOf(s, c.to)?.title, c.luck, c.if?.k, c.hide]), [['Go', 'B', 0, 'has', true], ['Jump', 'B', 2, undefined, false], ['Later', undefined, 0, undefined, false]]); assert.equal(s.pages[1].once, false); assert.equal(s.pages[1].choices[0].if.k, 'new'); assert.deepEqual(parasOf(a, s).map(p => p.if?.k), [undefined, undefined, 'has', 'not']);
  for (const x of [s, ...STORIES.map(made)]) { const again = clean({ ...x, ...fromText(toText(x), id, x) }); assert.equal(toText(again), toText(x)); assert.deepEqual(again.pages.map(p => p.id).sort(), x.pages.map(p => p.id).sort()); } assert.deepEqual(clean(s), s); assert.equal(fromText('nothing', id), null); assert.equal(freeName(s, ' a '), 'a 2'); assert.equal(readIf('coins 7', s).if.n, 7); assert.equal(readIf('nobody', s), null);
});

test('things, luck and first visits work while reading', () => {
  const s = of('Number: coins = 5\n# A\n> coins +2\n> get key\n{name} has {coins}. {other}\n* Buy [coins 7] -> B\n* Loop -> A\n# B\n> every time\n> coins -10\n> lose key\n[no key] Gone.\n* Go -> A 2/6 B\n> end'), d = dataOf(s, () => '', 'you'), E = engine(d), { st, got } = E.begin(), [a, b] = s.pages; assert.deepEqual(got.map(g => g[1]), [2, 1]); assert.deepEqual(E.paras(st, 'Ada'), ['Ada has 7. {other}']); assert.equal(E.fits(st, a.choices[0].if), true); assert.deepEqual(E.enter(st, a.id), []); assert.equal(st.have[s.items[0].id], 7); assert.deepEqual(E.enter(st, b.id).map(g => g[1]), [-7, -1]); assert.deepEqual(E.paras(st, ''), ['Gone.']); const c = b.choices[0]; assert.deepEqual([0, 0.3, 0.34, 0.99].map(x => pageOf(s, E.target(c, x)).title), ['A', 'A', 'B', 'B']);
});

test('ways that lead nowhere are found', () => {
  assert.deepEqual(words(of('# A\nx\n* a [key] -> B\n# B\nx\n> end\n# C\nx\n> end')), [['A', 'c_stuck'], ['B', 'c_locked'], ['C', 'c_never']]); assert.deepEqual(words(of('# A\nx\n* a -> B\n* c -> D\n# B\nx\n* b -> C\n# C\nx\n* c -> B\n# D\nx\n> end')), [['B', 'c_lost'], ['C', 'c_lost']]); assert.deepEqual(words(of('# A\nx\n* a -> ?\n* b -> B\n# B\nx')), [['A', 'c_open'], ['B', 'c_dead'], ['', 'c_noEnd']]);
  const free = check(of('# A\nx\n* a -> A\n* b [coins 5] -> B\n> every time\n> coins +1\n# B\nx\n> end')); assert.deepEqual(free.list, []); assert.equal(free.least, 5); const big = check(of(`# A\nx\n> every time\n${['a', 'b', 'c'].map(k => `* ${k} -> ${k}\n* get out [${k}n 60] -> End`).join('\n')}\n${['a', 'b', 'c'].map(k => `# ${k}\nx\n> every time\n> ${k}n +1\n* back -> A`).join('\n')}\n# End\nx\n> end`)); assert.equal(big.all, false); assert.ok(!big.list.some(([, k]) => k === 'c_locked' || k === 'c_lost'));
  for (const x of STORIES) { const s = made(x), c = check(s); assert.deepEqual(words(s), [], x.k); assert.equal(c.ends, c.of); assert.ok(c.all && c.of > 1); }
});

test('map and printed book', async () => {
  for (const x of STORIES) { const s = made(x), m = mapOf(s); assert.equal(m.boxes.length, s.pages.length); assert.equal(new Set(m.boxes.map(b => b.x + ',' + b.y)).size, s.pages.length); assert.ok(m.boxes.every(b => b.x >= 0 && b.x < m.w && b.y < m.h)); const q = numbers(s); assert.equal(q.get(s.start), 1); assert.deepEqual([...q.values()].sort((a, b) => a - b), s.pages.map((_, i) => i + 1)); const text = JSON.stringify(await bookOf(s, { t })); assert.ok(!/undefined|\{name|\{coins/.test(text), x.k); } const b = JSON.stringify(await bookOf(made(STORIES[1]), { t })); assert.ok(b.includes('Throw a dice: 1–2 →')); assert.ok(b.includes('Only with at least 3 🪙 coins'));
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'play.js', 'page.js', 'starters.js', 'desk.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', ...LOOKS.map(k => 'l_' + k), ...ENDS.map(k => 'end_' + k), ...COLORS.map((_, i) => 'color_' + i), ...pre('tab_', ['stories', 'edit', 'page', 'text', 'read', 'more']), ...pre('if_', ['has', 'not', 'been', 'new']), ...pre('h_', ['get', 'lose']), ...pre('e_', ['good', 'bad', 'end'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
