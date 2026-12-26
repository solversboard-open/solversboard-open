import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRanges, rangesToText, chunkPages, moveItem, fitImage, watermarkPlacement, fitFontSize, formatBytes, hexToRgb01, baseName, filesOf, movePages, onTurned, pageNumber } from './logic.js';
import { t } from './words.js';
import { usable, partsOf } from './shrink.js';
import { readFileSync } from 'node:fs';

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
});
test('pages go into files', () => {
  assert.deepEqual(filesOf(3, 'all'), [[0, 1, 2]]); assert.deepEqual(filesOf(3, 'each'), [[0], [1], [2]]); assert.deepEqual(filesOf(5, 'every', [], 2), [[0, 1], [2, 3], [4]]); assert.deepEqual(filesOf(5, 'chosen', [3, 1, 9]), [[1, 3]]); assert.deepEqual(filesOf(5, 'chosen'), []); assert.deepEqual(filesOf(5, 'parts', [1, 4]), [[0, 1], [2, 3, 4]]); assert.deepEqual(filesOf(0, 'all'), []);
});
test('chosen pages move together', () => {
  assert.deepEqual(movePages(5, [1, 2], { by: 1 }), [0, 3, 1, 2, 4]); assert.deepEqual(movePages(5, [0, 2], { by: -1 }), [0, 2, 1, 3, 4]); assert.deepEqual(movePages(5, [3, 4], { by: 1 }), [0, 1, 2, 3, 4]); assert.deepEqual(movePages(5, [0, 4], { to: 2 }), [1, 0, 4, 2, 3]); assert.deepEqual(movePages(4, [0], { to: 4 }), [1, 2, 3, 0]);
});
test('words stand where they are seen on turned pages', () => {
  // A page of 200 × 100 shown turned: seen as 100 × 200 at 90 and 270 degrees.
  assert.deepEqual(onTurned(10, 20, 0, 0, 200, 100), { x: 10, y: 20, deg: 0 }); assert.deepEqual(onTurned(10, 20, 0, 90, 200, 100), { x: 180, y: 10, deg: 90 }); assert.deepEqual(onTurned(10, 20, 0, 180, 200, 100), { x: 190, y: 80, deg: 180 }); assert.deepEqual(onTurned(10, 20, 0, 270, 200, 100), { x: 20, y: 90, deg: 270 }); assert.equal(pageNumber('pageof', 2, 9), 'Page 2 of 9');
});
test('every word used exists once', () => {
  const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), list = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]); assert.equal(new Set(list).size, list.length); const used = [...here('index.html').matchAll(/data-(?:t|label)="(\w+)"/g), ...here('app.js').matchAll(/\bt\('(\w+)'/g), ...here('app.js').matchAll(/friendly\('(\w+)'/g)].map(m => m[1]); for (const k of used) if (!k.endsWith('_')) assert.notEqual(t(k), k, k); const all = here('app.js') + here('index.html'); assert.deepEqual(list.filter(k => !all.includes(`'${k}'`) && !all.includes(`"${k}"`) && !/^(c|cn|about)_/.test(k)), []);
  assert.ok(here('sw.js').includes(`-v${JSON.parse(here('app.json')).version}'`));
});
test('only ordinary photos inside a PDF are made smaller', () => {
  const m = { exports: {} }; new Function('module', 'exports', readFileSync(new URL('vendor/pdf-lib.min.js', import.meta.url), 'utf8'))(m, m.exports); const { PDFContext, PDFName } = m.exports, ctx = PDFContext.create();
  const see = o => { const d = ctx.obj({ Subtype: 'Image', Filter: 'DCTDecode', ColorSpace: 'DeviceRGB', Width: 40, Height: 30, ...o }); return usable(k => d.get(PDFName.of(k))); };
  assert.deepEqual(see({}), { w: 40, h: 30, kind: 'DeviceRGB' }); assert.ok(see({ Filter: ['DCTDecode'] })); assert.ok(see({ ColorSpace: ['ICCBased', 5] })); for (const o of [{ Filter: 'FlateDecode' }, { Filter: ['FlateDecode', 'DCTDecode'] }, { ColorSpace: 'DeviceCMYK' }, { ColorSpace: ['Indexed', 'DeviceRGB', 3] }, { Decode: [1, 0] }, { Subtype: 'Form' }, { ImageMask: true }]) assert.equal(see(o), null, JSON.stringify(o));
  assert.equal(partsOf(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc2, 0, 17, 8, 0, 1, 0, 1, 4, 0])), 4); assert.equal(partsOf(new Uint8Array(20)), 0);
});
