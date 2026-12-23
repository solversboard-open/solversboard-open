import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { segment } from './cut.js';
import { fitPixels, centreGuess, buildMarks, holdMap, acceptChanges, tidy, looksRight, resizeMask, boxMean, edgeCoefficients, level, applyCutout, visibleBounds, blurBackdrop, coverRect, clampView, saveSize, formatBytes, outputName } from './logic.js';

test('fitPixels only shrinks photos over the limit and keeps their shape', () => {
  assert.deepEqual(fitPixels(800, 600, 1e6), { w: 800, h: 600, scaled: false });
  const r = fitPixels(8000, 6000, 12e6);
  assert.ok(r.scaled && r.w * r.h <= 12e6 && Math.abs(r.w / r.h - 4 / 3) < 0.01);
});

// A red disc on a mottled green background, w x h pixels.
function scene(w, h) {
  const rgba = new Uint8ClampedArray(w * h * 4), truth = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = Math.floor(i / w), noise = (x * 7 + y * 13) % 17; truth[i] = (x - w / 2) ** 2 + (y - h / 2) ** 2 < (h * 0.3) ** 2 ? 1 : 0;
    rgba.set(truth[i] ? [200 + noise, 40 + noise, 40, 255] : [40, 120 + noise * 3, 60 + noise, 255], i * 4);
  }
  return { rgba, truth };
}
test('finds a clear subject with no help', () => {
  const w = 60, h = 48, { rgba, truth } = scene(w, h), marks = buildMarks(w, h, []);
  const label = segment(rgba, w, h, marks, centreGuess(w, h));
  assert.equal(label.reduce((n, v, i) => n + (v !== truth[i]), 0), 0); assert.ok(looksRight(label));
});
test('marks always win over what the colours suggest', () => {
  const w = 60, h = 48, { rgba } = scene(w, h), marks = buildMarks(w, h, [{ keep: false, r: 2, pts: [[30, 24]] }, { keep: true, r: 2, pts: [[8, 40]] }]);
  const label = segment(rgba, w, h, marks, centreGuess(w, h));
  assert.equal(label[24 * w + 30], 0); assert.equal(label[40 * w + 8], 1);
});
test('a plain photo has no subject, and does not crash', () => {
  const label = segment(new Uint8ClampedArray(20 * 20 * 4).fill(128), 20, 20, buildMarks(20, 20, []), centreGuess(20, 20));
  assert.equal(looksRight(label), false);
});
test('segment still works when rebuilt from its source, as the worker does', () => {
  const { rgba, truth } = scene(40, 32), copy = runInNewContext(`(${segment.toString()})`, { Math, Infinity });
  const label = copy(rgba, 40, 32, buildMarks(40, 32, []), centreGuess(40, 32));
  assert.deepEqual([...label], [...truth]);
});
test('marks: edges are background unless the user keeps something there', () => {
  assert.equal(buildMarks(100, 100, [])[50 * 100], 1);
  const m = buildMarks(100, 100, [{ keep: true, r: 3, pts: [[4, 50]] }]);
  assert.equal(m[50 * 100 + 4], 2); assert.equal(m[45 * 100], 0); assert.equal(m[5 * 100], 1);
});
test('holdMap: near or same-coloured pixels change easily, far ones stay', () => {
  const w = 50, h = 10, rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) rgba.set(i % w < 5 || i % w === 45 ? [200, 30, 30, 255] : [30, 30, 200, 255], i * 4);
  const d = holdMap(rgba, w, h, [[2, 5]]), at = x => d[5 * w + x];
  assert.ok(at(2) < 0); assert.ok(at(6) > 0 && at(6) < at(40)); assert.ok(at(45) < at(44));
});
test('a scribble only changes what is connected to it, in its own direction', () => {
  const prev = Uint8Array.from([1, 1, 1, 0, 1, 1]), next = Uint8Array.from([0, 0, 1, 1, 0, 0]), marks = new Uint8Array(6);
  assert.deepEqual([...acceptChanges(prev, next, marks, false, [[0, 0]], 6, 1)], [0, 0, 1, 0, 1, 1]);
  assert.deepEqual([...acceptChanges(prev, next, marks, true, [[3, 0]], 6, 1)], [1, 1, 1, 1, 1, 1]);
});
test('tidy drops strays and fills pinholes, but respects marks', () => {
  const w = 40, h = 40, label = new Uint8Array(w * h), marks = new Uint8Array(w * h);
  for (let y = 8; y < 36; y++) for (let x = 8; x < 36; x++) label[y * w + x] = 1;
  label[20 * w + 20] = 0; label[2 * w + 2] = 1; label[25 * w + 25] = 0; marks[25 * w + 25] = 1;
  tidy(label, marks, w, h);
  assert.equal(label[20 * w + 20], 1); assert.equal(label[2 * w + 2], 0); assert.equal(label[25 * w + 25], 0);
});

test('resizeMask and boxMean keep flat areas flat, including at the borders', () => {
  assert.ok(resizeMask(new Float32Array(9).fill(0.5), 3, 3, 7, 5).every(v => Math.abs(v - 0.5) < 1e-6));
  for (const [w, h, r] of [[6, 4, 1], [3, 2, 9]]) assert.ok(boxMean(new Float32Array(w * h).fill(0.25), w, h, r).every(v => Math.abs(v - 0.25) < 1e-6));
});

test('edge refinement snaps a blurry mask to the real edge', () => {
  const w = 60, h = 20, gray = new Float32Array(w * h), mask = new Float32Array(w * h), rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = x < 30 ? 1 : 0; gray[i] = v; mask[i] = Math.min(1, Math.max(0, (36 - x) / 12));
    rgba.set([v * 255, v * 255, v * 255, 255], i * 4);
  }
  const { a, b } = edgeCoefficients(gray, mask, w, h, 6, 0.0015);
  applyCutout(rgba, w, h, a, b, w, h);
  const alpha = x => rgba[(10 * w + x) * 4 + 3];
  assert.equal(alpha(2), 255); assert.equal(alpha(57), 0);
  assert.ok(alpha(28) > 200, `inside edge ${alpha(28)}`); assert.ok(alpha(32) < 55, `outside edge ${alpha(32)}`);
});

test('level removes haze and keeps solid areas', () => { assert.equal(level(0.1), 0); assert.equal(level(0.9), 1); assert.ok(level(0.5) > 0 && level(0.5) < 1); });

test('visibleBounds finds the subject, or nothing', () => {
  const d = new Uint8ClampedArray(5 * 4 * 4); d[(1 * 5 + 2) * 4 + 3] = 255; d[(2 * 5 + 3) * 4 + 3] = 255;
  assert.deepEqual(visibleBounds(d, 5, 4), { x: 2, y: 1, w: 2, h: 2 });
  assert.equal(visibleBounds(new Uint8ClampedArray(16), 2, 2), null);
});

test('blurred background does not pick up the subject colour', () => {
  const w = 20, h = 20, px = new Uint8ClampedArray(w * h * 4), alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const s = i % w >= 8 && i % w < 12; alpha[i] = s ? 1 : 0; px.set(s ? [255, 0, 0, 255] : [0, 0, 200, 255], i * 4); }
  const out = blurBackdrop(px, alpha, w, h, 2), i = (10 * w + 7) * 4;
  assert.ok(out[i] < 5 && out[i + 2] > 190);
});

test('coverRect fills without stretching; clampView stays inside the photo', () => {
  assert.deepEqual(coverRect(200, 100, 50, 50), { x: 50, y: 0, w: 100, h: 100 });
  assert.deepEqual(clampView({ zoom: 2, x: 900, y: -5 }, 100, 60), { zoom: 2, x: 50, y: 0 });
  assert.equal(clampView({ zoom: 99, x: 0, y: 0 }, 10, 10).zoom, 8);
});

test('output name is safe and descriptive', () => {
  assert.equal(outputName('my.cat.jpg', 'png'), 'my.cat-no-background.png');
  assert.equal(outputName('', 'jpg'), 'photo-no-background.jpg');
});

test('saveSize keeps the shape and never enlarges', () => {
  assert.deepEqual(saveSize(4000, 3000, 0), { w: 4000, h: 3000 }); assert.deepEqual(saveSize(4000, 3000, 2048), { w: 2048, h: 1536 });
  assert.deepEqual(saveSize(300, 400, 1080), { w: 300, h: 400 }); assert.deepEqual(saveSize(5000, 1, 512), { w: 512, h: 1 }); assert.equal(formatBytes(2.5e6), '2.5 MB');
});
