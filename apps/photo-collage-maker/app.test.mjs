import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { START, PRINTS, PAPERS, tidy, tidyPhoto, newPhoto, pageSize, view, slide, sharpness, leaves, place, pull, balance, layouts, collagePage, pack, printSize, printPages, fillCopies, contactPages, borderPage, saveScale, soft, setDpi, names } from './logic.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), photo = (w, h, more) => ({ ...newPhoto(`${w}x${h}`, 'p.jpg', w, h), ...more });
const apart = list => { for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) assert.ok(a.x + a.w <= b.x + 1e-6 || b.x + b.w <= a.x + 1e-6 || a.y + a.h <= b.y + 1e-6 || b.y + b.h <= a.y + 1e-6, 'two photos overlap'); };

test('a cropped photo always covers its frame, and moving stops at its edges', () => {
  for (const turn of [0, 1, 2, 3]) for (const x of [0, 0.3, 1]) { const p = photo(400, 300, { turn, x, y: x, zoom: 1.5 }), v = view(p, 100, 200), pw = (turn % 2 ? 300 : 400) * v.k, ph = (turn % 2 ? 400 : 300) * v.k; assert.ok(v.dx - pw / 2 <= -50 + 1e-6 && v.dx + pw / 2 >= 50 - 1e-6 && v.dy - ph / 2 <= -100 + 1e-6 && v.dy + ph / 2 >= 100 - 1e-6); }
  const p = photo(400, 200), s = slide(p, 100, 100, 20, 9); near(view({ ...p, ...s }, 100, 100).dx - view(p, 100, 100).dx, 20); assert.equal(s.y, 0.5); assert.equal(slide(p, 100, 100, 1e4, 0).x, 0); near(view(photo(400, 200), 100, 100, 'whole').k, 0.25); near(sharpness(photo(1200, 1800), 101.6, 152.4), 300, 0.01);
});
test('layouts hold every photo once, inside the page, without overlaps', () => {
  for (const n of [1, 2, 3, 5, 8, 13, 31, 60]) { const photos = Array.from({ length: n }, (_, i) => photo([4, 3, 16, 1][i % 4], [3, 4, 9, 1][i % 4])), all = layouts(photos, 0.7); assert.ok(all.length >= 1 && all.length <= 10); assert.equal(new Set(all.map(l => l.id)).size, all.length); for (const l of all) { assert.equal(leaves(l.tree), n); const { cells } = place(l.tree, [5, 5, 70, 100], 0.5); assert.equal(cells.length, n); for (const c of cells) assert.ok(c[2] > 0 && c[3] > 0 && c[0] >= 5 - 1e-6 && c[1] >= 5 - 1e-6 && c[0] + c[2] <= 75 + 1e-6 && c[1] + c[3] <= 105 + 1e-6); if (n < 14) apart(cells.map(([x, y, w, h]) => ({ x, y, w, h }))); } }
  assert.deepEqual(layouts([], 1), []); assert.deepEqual(balance([1, 1, 1, 3], 2), [3, 1]);
});
test('the first layout hardly crops', () => {
  const photos = [photo(4, 3), photo(3, 4), photo(3, 2), photo(1, 1), photo(16, 9)], { cells } = place(layouts(photos, 0.7)[0].tree, [0, 0, 0.7, 1], 0); cells.forEach((c, i) => near(c[2] / c[3] / (photos[i].w / photos[i].h), 1, 0.1));
});
test('dragging a line keeps the page full and both sides visible', () => {
  const { tree } = layouts([photo(4, 3), photo(4, 3), photo(3, 4)], 1)[0], box = [0, 0, 100, 100], { bars } = place(tree, box, 2); assert.equal(bars.length, 2); for (const by of [0.1, 5, -5]) { const next = place(pull(tree, bars[0], by), box, 2).cells; near(next.reduce((s, c) => s + c[2] * c[3], 0) / 9604, 1, 0.03); assert.ok(next.every(c => c[2] > 1 && c[3] > 1)); } assert.notEqual(pull(tree, bars[0], 0.1), tree);
});
test('prints are packed at their true size', () => {
  assert.deepEqual(pack(Array(6).fill({ w: 100, h: 150 }), 200, 287).map(p => p.length), [3, 3]); assert.equal(pack([{ w: 300, h: 300 }], 200, 287), null); assert.equal(pack([{ w: 280, h: 190 }], 200, 287)[0][0].spin, 1);
  const boxes = Array.from({ length: 40 }, (_, i) => ({ w: 30 + i * 7 % 60, h: 40 + i * 13 % 70 })), pages = pack(boxes, 200, 287, 3); assert.deepEqual(pages.flat().map(b => b.i).sort((a, b) => a - b), boxes.map((_, i) => i)); for (const g of pages) { apart(g.map(b => ({ ...b, w: b.w + 2.99, h: b.h + 2.99 }))); for (const b of g) { assert.ok(b.x + b.w <= 200.001 && b.y + b.h <= 287.001); assert.deepEqual([b.w, b.h].sort(), [boxes[b.i].w, boxes[b.i].h].sort()); } }
  assert.deepEqual(printSize(photo(4, 3), START), [152, 102]); assert.deepEqual(printSize(photo(4, 3, { turn: 1 }), START), [102, 152]);
  const s = { ...START, size: 'id35' }, one = [photo(3, 4)], n = fillCopies(one, 0, s); assert.ok(n >= 30); assert.equal(printPages([{ ...one[0], copies: n }], s).pages.length, 1); assert.equal(printPages([{ ...one[0], copies: n + 1 }], s).pages.length, 2);
  const r = printPages([photo(3, 4, { size: 's20x25' }), photo(3, 4, { size: 'wallet' })], { ...START, sheet: 'p10x15' }); assert.equal(r.tooBig.length, 1); assert.equal(r.pages.length, 1); assert.equal(r.pages[0].items[0].p, 1); assert.deepEqual(printPages([photo(3, 4, { copies: 0 })], START).pages, []);
});
test('contact sheets and borders', () => {
  const g = contactPages(Array.from({ length: 45 }, () => photo(4, 3)), { ...START, contactTitle: 'Trip' }); assert.equal(g.length, 3); assert.deepEqual(g.map(p => p.items.filter(i => i.t === 'photo').length), [20, 20, 5]);
  const b = borderPage(photo(1000, 800), 0, { ...START, width: 10 }); assert.deepEqual([b.w, b.h], [1160, 960]); for (const [shape, v] of [['square', 1], ['tall', 0.8], ['wide', 16 / 9], ['story', 9 / 16], ['print', 1.5]]) for (const frame of ['plain', 'line', 'instant']) { const q = borderPage(photo(1000, 800), 0, { ...START, shape, frame }), i = q.items.find(x => x.t === 'photo'); near(q.w / q.h, v); assert.deepEqual([i.w, i.h], [1000, 800]); assert.ok(i.x >= 0 && i.y >= 0 && i.x + i.w <= q.w + 1e-6 && i.y + i.h <= q.h + 1e-6); } near((g => g.w / g.h)(borderPage(photo(800, 1000), 0, { ...START, shape: 'print' })), 2 / 3);
});
test('page sizes, sharpness and file details', () => {
  assert.deepEqual(pageSize('a4', true), [297, 210, 'mm']); assert.deepEqual(pageSize('screen', false), [1920, 1080, 'px']); assert.deepEqual(pageSize('own', true, [80, 50]), [80, 50, 'mm']); near(saveScale({ w: 210, h: 297, unit: 'mm' }), 300 / 25.4); assert.equal(saveScale({ w: 1080, h: 1920, unit: 'px' }), 1); const a3 = { w: 297, h: 420, unit: 'mm' }, k = saveScale(a3); assert.ok(k * k * 297 * 420 <= 16.7e6 + 1 && k * 25.4 > 280);
  const page = collagePage([photo(4000, 3000), photo(400, 300)], { ...START, tree: layouts([photo(4, 3), photo(4, 3)], 0.7)[0].tree, title: 'Hi' }); assert.deepEqual(soft(page, [photo(4000, 3000), photo(400, 300)]), [1]); assert.equal(page.items[0].t, 'text');
  const j = setDpi(Uint8Array.from([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]), 300); assert.deepEqual([...j.slice(13, 18)], [1, 1, 44, 1, 44]); assert.deepEqual(names(['a.jpg', 'A.png', 'b/c?.jpeg', ''], 'jpg'), ['a.jpg', 'A 2.jpg', 'b c.jpg', 'photo.jpg']);
});
test('damaged saved data is repaired', () => {
  assert.deepEqual(tidy(null), START); assert.deepEqual(tidy({ mode: 'x', paper: 'constructor', gap: NaN, own: [1], back: 'red', tree: { s: 1, k: [] }, cols: 99 }), { ...START, cols: 10 }); assert.equal(tidyPhoto({ id: 'a', w: 0, h: 3 }), null); const p = tidyPhoto({ id: 'a', w: 5, h: 3, turn: 9, zoom: -2, size: 'huge' }); assert.deepEqual([p.turn, p.zoom, p.size, p.copies], [3, 1, '', 1]); const tree = layouts([photo(1, 1), photo(1, 1)], 1)[0].tree; assert.deepEqual(tidy({ tree }).tree, tree);
});
test('every word used exists once, and every module is saved for offline use', () => {
  const list = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'a word key is used twice'); const js = here('app.js'), html = here('index.html');
  for (const m of [...html.matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\bt\((?:[^()']*\? )?'(\w+)'/g), ...js.matchAll(/\bt\([^()]*\? '\w+' : '(\w+)'/g)]) assert.ok(known.has(m[1]), m[1]); for (const m of html.matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(!t(m[1]).includes('{'), `${m[1]} needs a number`);
  for (const k of [...Object.keys(PRINTS), 'collage', 'print', 'contact', 'border', 'aboutCollage', 'aboutPrint', 'aboutContact', 'aboutBorder']) assert.ok(known.has(k), k); for (const k of Object.keys(PAPERS)) assert.ok(html.includes(`value="${k}"`), k); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) assert.ok(sw.includes(`'${f}'`), f);
});
