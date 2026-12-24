import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { findPage, order } from './find.js';
import { flatten, clean, realShape } from './flatten.js';
import { LOOKS, SHAPES, STEPS, START, wholePhoto, turned, inset, pageShape, pixels, layout, fileName, sizeText, tidyPage } from './logic.js';
import { Paper } from './paper.js';
import { t } from './words.js';

const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not near ${b}`), here = f => readFileSync(new URL(f, import.meta.url), 'utf8');
/** A photo: light sheet with dark lines on a darker, slightly noisy table, darker towards one side. */
function photo(w, h, q, table = [90, 70, 60]) {
  const px = new Uint8ClampedArray(w * h * 4); let seed = 7; const noise = () => { seed = (seed * 16807) % 2147483647; return seed % 9 - 4; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = true; for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) inside = false; } const n = noise(), l = 1 - 0.35 * x / w, i = (y * w + x) * 4; for (let c = 0; c < 3; c++) px[i + c] = (inside ? 235 : table[c] + n) * l; px[i + 3] = 255; }
  return px;
}
const Q = [[120, 90], [480, 130], [455, 690], [90, 640]];

test('the page is found, and nothing is made up on an empty table', () => {
  const r = findPage(photo(600, 800, Q), 600, 800); assert.ok(r.sure > 0.5); r.corners.forEach((c, i) => { near(c[0], Q[i][0], 2.5); near(c[1], Q[i][1], 2.5); });
  const light = findPage(photo(600, 800, Q, [208, 205, 200]), 600, 800); light.corners.forEach((c, i) => near(c[0], Q[i][0], 4)); assert.equal(findPage(new Uint8ClampedArray(600 * 800 * 4).fill(120), 600, 800), null);
});
test('corners come out clockwise from the top left', () => { assert.deepEqual(order([[9, 9], [0, 0], [0, 9], [9, 0]]), [[0, 0], [9, 0], [9, 9], [0, 9]]); });
test('the real shape of a tilted sheet is measured', () => {
  const f = 950, W = 210, H = 297, a = 0.35, b = 0.2, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const x = u * W / 2, y = v * H / 2, y1 = y * Math.cos(a), z1 = y * Math.sin(a), x2 = x * Math.cos(b) + z1 * Math.sin(b), z2 = -x * Math.sin(b) + z1 * Math.cos(b) + 420; return [x2 / z2 * f + 500, y1 / z2 * f + 500]; });
  near(realShape(q, 1000, 1000), W / H, 0.01); near(realShape([[100, 100], [310, 100], [310, 397], [100, 397]], 1000, 1000), 210 / 297, 0.001); near(pageShape({ corners: q, w: 1000, h: 1000 }), SHAPES.a4, 1e-9);
});
test('straightening puts each corner in its place', () => {
  const w = 100, h = 100, px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { px[(y * w + x) * 4] = x * 2; px[(y * w + x) * 4 + 1] = y * 2; }
  const o = flatten(px, w, h, [[20, 10], [80, 20], [90, 90], [10, 80]], 200, 200), at = (x, y) => [o[(y * 200 + x) * 4] / 2, o[(y * 200 + x) * 4 + 1] / 2]; [[0, 0, 20, 10], [199, 0, 80, 20], [199, 199, 90, 90], [0, 199, 10, 80]].forEach(([x, y, a, b]) => { near(at(x, y)[0], a, 1.2); near(at(x, y)[1], b, 1.2); });
});
test('shadows go, writing and coloured pictures stay', () => {
  const w = 400, h = 560, draw = () => { const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = 1 - 0.55 * x / w, text = y % 24 < 3 && x > 40 && x < 360 && y < 300, box = x > 60 && x < 300 && y > 340 && y < 500, c = text ? [40, 40, 50] : box ? [60, 110, 170] : [240, 236, 225]; for (let k = 0; k < 3; k++) px[(y * w + x) * 4 + k] = c[k] * l; px[(y * w + x) * 4 + 3] = 255; } return px; }, at = (p, x, y) => [...p.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
  const c = draw(); clean(c, w, h, 'clean'); for (const x of [20, 200, 385]) assert.ok(Math.min(...at(c, x, 12)) > 245, `paper at ${x}: ${at(c, x, 12)}`); assert.ok(Math.max(...at(c, 350, 25)) < 70);
  const m = at(c, 180, 420), e = at(c, 70, 350); assert.ok(m[2] > m[0] + 60, `blue stays blue: ${m}`); near(m[0], e[0], 40);
  const b = draw(), bits = clean(b, w, h, 'bw'), dot = (x, y) => bits[y * 50 + (x >> 3)] >> (7 - (x & 7)) & 1; assert.equal(bits.length, 50 * h); assert.deepEqual([dot(20, 12), dot(200, 25), dot(385, 12), dot(180, 420)], [1, 0, 1, 0]); assert.equal(at(b, 200, 25)[0], 0); const p = draw(); assert.equal(clean(p, w, h, 'photo'), null); assert.deepEqual(p, draw());
});
test('a sliver of table at the edge goes, a band that belongs to the page stays', () => {
  const w = 400, h = 400, px = new Uint8ClampedArray(w * h * 4).fill(240); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 3 || y > 350) px.fill(30, (y * w + x) * 4, (y * w + x) * 4 + 3); clean(px, w, h, 'gray'); assert.equal(px[(200 * w + 1) * 4], 255); assert.ok(px[(380 * w + 200) * 4] < 60);
});
test('turning, shape and size', () => {
  const whole = wholePhoto(300, 400), page = { corners: whole, w: 300, h: 400 }; assert.deepEqual(turned([1, 2, 3, 4], 1), [4, 1, 2, 3]); assert.equal(pageShape(page), 0.75); near(pageShape({ ...page, turns: 1 }), 4 / 3, 1e-9); near(pageShape({ ...page, shape: 'card' }), 54 / 85.6, 1e-9);
  assert.equal(inset(whole, 300, 400), whole); const i = inset([[10, 10], [210, 10], [210, 310], [10, 310]], 300, 400); assert.ok(i[0][0] > 10 && i[2][1] < 310); assert.ok(pixels(page, 300)[1] <= 460, 'never blown up much'); assert.ok(pixels({ ...page, corners: wholePhoto(3000, 4000), w: 3000, h: 4000 }, 200)[1] === 2339);
  assert.ok(STEPS.every((s, n) => !n || s[0] < STEPS[n - 1][0])); assert.ok(Object.values(START).every(n => STEPS[n]));
});
test('sheets: same size, A4, two to a sheet, cards life size', () => {
  const a4 = SHAPES.a4; near(layout([a4], 'match', 1)[0].size[0], 595.28, 0.1); assert.deepEqual(layout([SHAPES.letter], 'match', 1)[0].size, [612, 792]); assert.deepEqual(layout([1.5], 'a4', 1)[0].size, [841.89, 595.28]);
  const two = layout([SHAPES.card, SHAPES.card, a4], 'a4', 2); assert.equal(two.length, 2); assert.deepEqual(two[0].items.map(o => o.i), [0, 1]); near(two[0].items[0].w, 242.6, 0.1); assert.ok(two[0].items[1].y > two[0].items[0].y + two[0].items[0].h); for (const s of two) for (const o of s.items) assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.w <= s.size[0] && o.y + o.h <= s.size[1]);
});
test('black and white pages are stored as single bits', async () => {
  const paper = new Paper({}, [100, 100]); paper.page([100, 100]); paper.picture({ width: 16, height: 40, bits: new Uint8Array(80).fill(0xf0) }, 0, 0, 100, 100); const text = Buffer.from(await (await paper.pdf({ title: 'x' })).arrayBuffer()).toString('latin1'); assert.match(text, /BitsPerComponent 1\/ColorSpace\/DeviceGray/);
});
test('names, sizes and saved pages are checked', () => {
  assert.equal(fileName('a/b: c?', 'x'), 'a b c'); assert.equal(fileName(' .. ', 'Scan'), 'Scan'); assert.equal(sizeText(1.25e6), '1.3 MB'); assert.equal(tidyPage({ id: 'a' }), null); const p = tidyPage({ id: 'a', w: 9, h: 9, blob: {}, corners: wholePhoto(9, 9), look: 'odd', turns: 5, dark: 9 }); assert.deepEqual([p.look, p.turns, p.dark, p.shape], ['clean', 1, 1, 'auto']);
});
test('every word used exists once, and every module is saved for offline use', () => {
  const html = here('index.html'), js = here('app.js') + here('camera.js'), words = here('words.js'), keys = [...html.matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'/g), ...js.matchAll(/say\((?:good \? )?'(\w+)'/g)].map(m => m[1]).concat(LOOKS, ['seen', 'aim', 'corner0', 'corner1', 'corner2', 'corner3', 'unsure', 'dragHint', 'result', 'corners']); for (const k of keys.filter(k => k !== 'corner')) assert.notEqual(t(k), k, k);
  const all = [...words.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]); assert.equal(new Set(all).size, all.length, 'a word key is used twice'); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) assert.ok(sw.includes(`'${f}'`), f);
});
