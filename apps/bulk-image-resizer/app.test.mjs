import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeSize, resolveFormat, outputName, formatBytes, savedPercent, crc32, makeZip } from './logic.js';

test('fit never enlarges and keeps aspect ratio', () => {
  assert.deepEqual(computeSize(4000, 3000, { maxW: 1000 }), { width: 1000, height: 750 });
  assert.deepEqual(computeSize(4000, 3000, { maxW: 1000, maxH: 300 }), { width: 400, height: 300 });
  assert.deepEqual(computeSize(500, 400, { maxW: 1000 }), { width: 500, height: 400 });
  assert.deepEqual(computeSize(500, 400, {}), { width: 500, height: 400 });
});
test('percent scaling is clamped to 1..100', () => {
  assert.deepEqual(computeSize(1000, 500, { mode: 'percent', percent: 50 }), { width: 500, height: 250 });
  assert.deepEqual(computeSize(1000, 500, { mode: 'percent', percent: 500 }), { width: 1000, height: 500 });
  assert.deepEqual(computeSize(10, 10, { mode: 'percent', percent: 1 }), { width: 1, height: 1 });
});
test('format resolution', () => {
  assert.equal(resolveFormat('same', 'image/png'), 'image/png');
  assert.equal(resolveFormat('same', 'image/gif'), 'image/jpeg');
  assert.equal(resolveFormat('webp', 'image/png'), 'image/webp');
});
test('output names are unique', () => {
  const used = new Set();
  assert.equal(outputName('a.PNG', 'image/jpeg', used), 'a-resized.jpg');
  assert.equal(outputName('a.jpeg', 'image/jpeg', used), 'a-resized-2.jpg');
  assert.equal(outputName('noext', 'image/webp', used), 'noext-resized.webp');
});
test('formatting helpers', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB');
  assert.equal(savedPercent(1000, 250), 75);
  assert.equal(savedPercent(0, 0), 0);
});
test('crc32 matches the standard check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});
test('zip has valid structure', async () => {
  const z = makeZip([{ name: 'a.txt', data: new TextEncoder().encode('hi') }]);
  const b = new Uint8Array(await z.arrayBuffer());
  assert.equal(b[0], 0x50); assert.equal(b[1], 0x4b);
  assert.equal(b.length, 30 + 5 + 2 + 46 + 5 + 22);
});
