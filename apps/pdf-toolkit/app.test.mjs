import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRanges, rangesToText, chunkPages, moveItem, fitImage, watermarkPlacement, fitFontSize, formatBytes, hexToRgb01, baseName, crc32, makeZip } from './logic.js';

test('parseRanges handles ranges, singles, open ends and order', () => {
  assert.deepEqual(parseRanges('1-3, 5', 10), [0, 1, 2, 4]);
  assert.deepEqual(parseRanges('3,1-2', 10), [2, 0, 1]);
  assert.deepEqual(parseRanges('8-', 10), [7, 8, 9]);
  assert.deepEqual(parseRanges('-3', 10), [0, 1, 2]);
  assert.deepEqual(parseRanges('2 2 2-3', 5), [1, 2]);
  assert.deepEqual(parseRanges('4-2', 5), [1, 2, 3]);
});
test('parseRanges gives friendly errors', () => {
  assert.throws(() => parseRanges('', 5), /Enter the pages/);
  assert.throws(() => parseRanges('abc', 5), /not a page/);
  assert.throws(() => parseRanges('9', 5), /does not exist/);
  assert.throws(() => parseRanges('0', 5), /does not exist|not a page/);
});
test('rangesToText compresses runs', () => {
  assert.equal(rangesToText([0, 1, 2, 4, 7]), '1-3, 5, 8');
  assert.equal(rangesToText([]), '');
  assert.deepEqual(parseRanges(rangesToText([0, 1, 5]), 9), [0, 1, 5]);
});
test('chunkPages', () => {
  assert.deepEqual(chunkPages(5, 2), [[0, 1], [2, 3], [4]]);
  assert.deepEqual(chunkPages(3, 10), [[0, 1, 2]]);
  assert.deepEqual(chunkPages(0, 2), []);
});
test('moveItem moves and clamps without mutating', () => {
  const a = [1, 2, 3];
  assert.deepEqual(moveItem(a, 0, 1), [2, 1, 3]);
  assert.deepEqual(moveItem(a, 2, -2), [3, 1, 2]);
  assert.deepEqual(moveItem(a, 0, -1), [1, 2, 3]);
  assert.deepEqual(a, [1, 2, 3]);
});
test('fitImage centres and never distorts', () => {
  const r = fitImage(2000, 1000, 595, 842, 20);
  assert.ok(Math.abs(r.w / r.h - 2) < 1e-9);
  assert.ok(r.x >= 20 - 1e-9 && r.x + r.w <= 595 - 20 + 1e-9);
  assert.ok(Math.abs(r.y + r.h / 2 - 421) < 1e-9);
});
test('watermark text is centred on the page', () => {
  for (const mode of ['center', 'diagonal']) {
    const w = 200, fs = 40, p = watermarkPlacement(600, 800, w, fs, mode), t = (p.deg * Math.PI) / 180;
    const cx = p.x + (w / 2) * Math.cos(t) - fs * 0.35 * Math.sin(t), cy = p.y + (w / 2) * Math.sin(t) + fs * 0.35 * Math.cos(t);
    assert.ok(Math.abs(cx - 300) < 1e-6 && Math.abs(cy - 400) < 1e-6, mode);
  }
  assert.equal(watermarkPlacement(600, 800, 100, 20, 'top').deg, 0);
  assert.ok(watermarkPlacement(600, 800, 100, 20, 'top').y > 700);
});
test('fitFontSize shrinks long text', () => {
  assert.equal(fitFontSize(0.5, 40, 1000), 40);
  assert.equal(fitFontSize(10, 40, 100), 10);
});
test('helpers', () => {
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.deepEqual(hexToRgb01('#ff0000'), [1, 0, 0]);
  assert.equal(baseName('Report.final.pdf'), 'Report.final');
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});
test('zip has valid structure', async () => {
  const b = new Uint8Array(await makeZip([{ name: 'a.pdf', data: new Uint8Array([1, 2, 3]) }]).arrayBuffer());
  assert.equal(b[0], 0x50); assert.equal(b.length, 30 + 5 + 3 + 46 + 5 + 22);
});
