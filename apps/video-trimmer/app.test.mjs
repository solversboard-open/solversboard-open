import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { showTime, readTime, frameAt, snap, line, total, copyRange, packetRange, turned, windowOf, fromWindow, outSize, placement, plain, turnNumbers, goodRate, newName, shift } from './cut.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

test('times are written and read', () => {
  assert.equal(showTime(83.456), '1:23.46'); assert.equal(showTime(59.999), '1:00.00'); assert.equal(showTime(3723, true), '1:02:03'); for (const [s, v] of [['1:23.4', 83.4], ['83,4', 83.4], ['1:02:03', 3723], [' 5 ', 5]]) near(readTime(s), v); for (const s of ['', 'abc', '1:2:3:4', '-3', '1:', '1.5:20']) assert.equal(readTime(s), null, s);
});
test('cuts land on pictures', () => {
  const shown = [0, 0.1, 0.2, 0.3]; assert.equal(frameAt(shown, 0.25), 2); assert.equal(frameAt(shown, 0.2), 2); assert.equal(frameAt(shown, -1), 0); assert.equal(snap(shown, 0.4, 0.16), 0.2); assert.equal(snap(shown, 0.4, 0.39), 0.4); assert.deepEqual(line([{ from: 1, to: 3 }, { from: 5, to: 6 }]).map(c => c.at), [0, 2]); assert.equal(total([{ from: 1, to: 3 }, { from: 5, to: 6 }]), 3); assert.deepEqual(shift(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
});
test('copying begins at a complete picture and ends where nothing is missing', () => {
  const order = [0, 3, 1, 2, 6, 4, 5, 9, 7, 8, 12, 10, 11], times = order.map(v => v / 10), keys = order.map(v => v === 0 || v === 6);     // 4 and 5 are stored after the complete picture 6
  assert.deepEqual(copyRange(times, keys, 1.3, 0.6, 1.3), { first: 4, last: 13, from: 0.6, to: 1.3 }); const a = copyRange(times, keys, 1.3, 0.8, 1.05); assert.equal(a.from, 0.6); near(a.to, 1); assert.equal(copyRange(times, keys, 1.3, 0, 0.5).last, 4);
  assert.equal(copyRange(times.map((v, i) => (i ? v : -1)), keys.map((v, i) => i === 0), 1.3, 0.2, 1), null, 'no complete picture that may be shown');
  for (let from = 0; from < 1.2; from += 0.1) for (let to = from + 0.1; to < 1.35; to += 0.1) { const r = copyRange(times, keys, 1.3, from, to), used = times.slice(r.first, r.last).filter(v => v >= r.from).sort((x, y) => x - y); used.forEach((v, i) => near(v, r.from + i / 10)); near(r.to, r.from + used.length / 10); }
});
test('sound packets cover the stretch and stay on the grid', () => {
  const s = Array.from({ length: 1000 }, (_, i) => i * 0.02), [a, b] = packetRange(s, 7, 5, 6); assert.equal(a % 7, 0); assert.ok(s[a] <= 4.7 && s[b - 1] >= 6.1 && s[a] > 4.4); assert.deepEqual(packetRange(s, 7, 0, 0.1)[0], 0); assert.equal(packetRange(s, 1, 19.9, 30)[1], 1000);
});
test('the crop frame', () => {
  assert.deepEqual(windowOf(1600, 900, 1, {}), { x: 350, y: 0, w: 900, h: 900 }); assert.equal(windowOf(1600, 900, 1, { cx: 5 }).x, 700); for (const r of [{ x: 10, y: 20, w: 300, h: 500 }, { x: 0, y: 0, w: 1600, h: 900 }]) { const f = fromWindow(1600, 900, r), b = windowOf(1600, 900, f.ratio, f); for (const k of 'xywh') near(b[k], r[k], 1e-6); }
});
test('size of the new video', () => {
  assert.deepEqual(outSize([{ w: 1920, h: 1080 }], 16 / 9, false, 0), { w: 1920, h: 1080 }); assert.deepEqual(outSize([{ w: 1920, h: 1080 }], 16 / 9, false, 720), { w: 1280, h: 720 }); assert.deepEqual(outSize([{ w: 1920, h: 1080 }], 9 / 16, false, 0), { w: 608, h: 1080 }); assert.deepEqual(outSize([{ w: 720, h: 1280 }, { w: 1280, h: 720 }], 9 / 16, true, 0), { w: 720, h: 1280 }, 'bars do not blow the video up'); const big = outSize([{ w: 7680, h: 4320 }], 16 / 9, false, 0); assert.deepEqual(big, { w: 3840, h: 2160 });
});
test('every turn puts corners where they belong', () => {
  const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]].map(v => Math.round(v * 1000) / 1000 + 0);
  assert.deepEqual(at(placement(1280, 720, 1, { w: 720, h: 1280 }, {}, false, 0), 0, 0), [720, 0], 'a quarter turn right moves top left to top right'); assert.deepEqual(at(placement(1280, 720, 3, { w: 720, h: 1280 }, {}, false, 0), 0, 0), [0, 1280]);
  for (const n of [0, 1, 2, 3]) { const o = turned(1280, 720, n); assert.ok(plain(placement(1280, 720, n, o, {}, false, n), 1280, 720, { w: 1280, h: 720 }), 'noted in the file: nothing to redraw ' + n); }
  assert.deepEqual(at(placement(1280, 720, 0, { w: 720, h: 1280 }, {}, true, 0), 0, 0), [0, 437.5]); assert.ok(!plain(placement(1280, 720, 0, { w: 1280, h: 720 }, { z: 0.5 }, false, 0), 1280, 720, { w: 1280, h: 720 })); assert.deepEqual(turnNumbers(1, 1280, 720), [0, 65536, 0, -65536, 0, 0, 720 * 65536, 0, 2 ** 30]);
});
test('quality and names', () => {
  const s = { rate: 20e6, area: 2073600, used: 2073600, label: 'H.264' }; near(goodRate(1920, 1080, 30, [s], 'mp4'), 11e6, 1); near(goodRate(1920, 1080, 30, [{ ...s, rate: 2e6 }], 'mp4'), 2.6e6, 1); assert.ok(goodRate(1080, 1080, 30, [{ ...s, rate: 2e6, used: 1166400 }], 'mp4') < 2e6); assert.equal(newName(['a.b.mov', 'a.b.mov'], 'mp4'), 'a.b-cut.mp4'); assert.equal(newName(['a.mov', 'b.mov'], 'mp4'), 'a-joined.mp4');
});
test('every word used exists once, and every module is saved for offline use', () => {
  const html = here('index.html'), js = here('app.js'), keys = [...html.matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'(?= *[,)])/g), ...js.matchAll(/act\('(\w+)'/g)].map(m => m[1]).concat(['sum', 'sum1', 'do_sound', 'do_pictures', 'do_writing']); for (const k of keys) assert.notEqual(t(k), k, k);
  const all = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]); assert.equal(new Set(all).size, all.length, 'a word key is used twice'); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) assert.ok(sw.includes(`'${f}'`), f);
});
