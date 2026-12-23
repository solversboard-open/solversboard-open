import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mmToPx, cropRect, clampCenter, layoutSheet, setJpegDpi, fitQuality, outputPixels, sizeLimit, STANDARDS, SHEETS } from './logic.js';

test('mm to pixels at 300 dpi', () => {
  assert.equal(mmToPx(50.8), 600);
  assert.equal(mmToPx(35), 413);
  assert.equal(mmToPx(45), 531);
});
test('every preset and sheet has positive sizes', () => {
  for (const s of [...STANDARDS, ...SHEETS]) assert.ok(s.px ? s.px[0] > 0 && s.px[1] > 0 : s.w > 0 && s.h > 0, s.id);
});
test('the Nigeria upload photo is more than 600 x 800, the same shape, and under 2 MB', () => {
  const s = STANDARDS.find(x => x.id === 'nigeria-online'), o = outputPixels(s);
  assert.ok(o.w > 600 && o.h > 800); assert.equal(o.w / o.h, 600 / 800); assert.ok(s.maxKB * 1024 < 2e6);
  assert.deepEqual(outputPixels({ w: 35, h: 45 }), { w: 413, h: 531 });
});
test('the smaller size limit wins', () => {
  assert.equal(sizeLimit(0, undefined), Infinity); assert.equal(sizeLimit(200, 1900), 200); assert.equal(sizeLimit(0, 1900), 1900); assert.equal(sizeLimit(5000, 1900), 1900);
});
test('cropRect covers the frame and keeps its aspect ratio', () => {
  const r = cropRect(4000, 3000, 35, 45);
  assert.ok(Math.abs(r.sw / r.sh - 35 / 45) < 1e-9);
  assert.ok(r.sh <= 3000 && r.sw <= 4000);
  const z = cropRect(4000, 3000, 35, 45, 2);
  assert.ok(Math.abs(z.sw - r.sw / 2) < 1e-6);
});
test('cropRect stays inside the image at the edges', () => {
  const r = cropRect(1000, 1000, 1, 1, 2, 0, 0);
  assert.equal(r.sx, 0); assert.equal(r.sy, 0);
  const e = cropRect(1000, 1000, 1, 1, 2, 1, 1);
  assert.ok(e.sx + e.sw <= 1000 + 1e-9 && e.sy + e.sh <= 1000 + 1e-9);
});
test('clampCenter pulls a centre back into range', () => {
  const c = clampCenter(1000, 1000, 1, 1, 2, 0, 1);
  assert.ok(c.cx >= 0.25 - 1e-9 && c.cy <= 0.75 + 1e-9);
});
test('sheet layout fits 2x2 inch photos on a 4x6 print', () => {
  const L = layoutSheet(101.6, 152.4, 50.8, 50.8, { gap: 0, margin: 0 });
  assert.equal(L.spots.length, 6);   // 2 across x 3 down
});
test('sheet layout fits 35x45 photos on A4 and may rotate the sheet', () => {
  const L = layoutSheet(210, 297, 35, 45);
  assert.ok(L.spots.length >= 24);
  for (const s of L.spots) assert.ok(s.x >= 0 && s.y >= 0 && s.x + 35 <= L.width && s.y + 45 <= L.height);
});
test('sheet layout is empty when the photo is too big', () => {
  assert.equal(layoutSheet(50, 50, 51, 51).spots.length, 0);
});
test('setJpegDpi patches an existing JFIF header', () => {
  const j = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
  const o = setJpegDpi(j, 300);
  assert.equal(o[13], 1); assert.equal((o[14] << 8) | o[15], 300); assert.equal((o[16] << 8) | o[17], 300);
  assert.equal(o.length, j.length);
});
test('setJpegDpi inserts a header when missing', () => {
  const j = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 2, 0xff, 0xd9]);
  const o = setJpegDpi(j, 300);
  assert.equal(o.length, j.length + 18);
  assert.equal(o[2], 0xff); assert.equal(o[3], 0xe0); assert.equal((o[14] << 8) | o[15], 300);
});
test('fitQuality finds the best quality under a size limit', async () => {
  const encode = async q => ({ size: Math.round(q * 1000) });
  const r = await fitQuality(encode, 500);
  assert.ok(r.result.size <= 500 && r.quality > 0.45);
  assert.equal((await fitQuality(encode, 10000)).quality, 0.95);
  assert.equal(await fitQuality(encode, 100), null);
});
