import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitPixels, toModelInput, normaliseMask, resizeMask, boxMean, edgeCoefficients, level, applyCutout, visibleBounds, blurBackdrop, coverRect, clampView, outputName } from './logic.js';

test('fitPixels only shrinks photos over the limit and keeps their shape', () => {
  assert.deepEqual(fitPixels(800, 600, 1e6), { w: 800, h: 600, scaled: false });
  const r = fitPixels(8000, 6000, 12e6);
  assert.ok(r.scaled && r.w * r.h <= 12e6 && Math.abs(r.w / r.h - 4 / 3) < 0.01);
});

test('model input is planar and normalised by the brightest value', () => {
  const x = toModelInput(new Uint8ClampedArray([200, 100, 0, 255]), 1);
  assert.ok(Math.abs(x[0] - (1 - 0.485) / 0.229) < 1e-5);
  assert.ok(Math.abs(x[1] - (0.5 - 0.456) / 0.224) < 1e-5);
  assert.ok(Math.abs(x[2] - (0 - 0.406) / 0.225) < 1e-5);
  assert.ok(toModelInput(new Uint8ClampedArray(4), 1).every(Number.isFinite));
});

test('mask is stretched to 0..1, and a faint mask means no clear subject', () => {
  const r = normaliseMask(new Float32Array([0.1, 0.5, 0.9]));
  assert.ok(r.confident); assert.equal(r.mask[0], 0); assert.equal(r.mask[2], 1);
  const none = normaliseMask(new Float32Array([0.01, 0.05]));
  assert.equal(none.confident, false); assert.ok(none.mask.every(v => v === 0));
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
