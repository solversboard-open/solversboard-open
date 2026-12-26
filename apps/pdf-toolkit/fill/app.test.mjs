import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toPage, fitField, wrap, fieldsOf, mayFill, outName } from './logic.js';
import { liftInk } from './ink.js';
import { drawPage } from './overlay.js';
import { stamp, hasSignature } from './stamp.js';
import { openFonts, Paper } from '../paper.js';
import { t, placeHint } from './words.js';

const here = f => new URL(f, import.meta.url), text = f => readFileSync(here(f), 'utf8');
const lib = (() => { const m = { exports: {} }; new Function('module', 'exports', text('../vendor/pdf-lib.min.js'))(m, m.exports); return m.exports; })();
const fonts = await openFonts(new Function(text('../vendor/noto-sans.js') + ';return SB_FONT')());
const measure = (s, at) => [...s].length * at * 0.5, at = ([a, b, c, d, e, f], x, y) => [a * x + c * y + e, b * x + d * y + f].map(v => Math.round(v * 1000) / 1000 + 0);

test('places on straight, turned and cut pages land where people see them', () => {
  assert.deepEqual(at(toPage([1, 0, 0, -1, 0, 800], 800), 10, 790), [10, 790]);
  assert.deepEqual(at(toPage([0, 1, 1, 0, 0, 0], 600), 0, 600), [0, 0]);                    // turned 90°: the seen top left is the page's own bottom left
  assert.deepEqual(at(toPage([-1, 0, 0, 1, 600, 0], 800), 0, 800), [600, 0]); assert.deepEqual(at(toPage([0, -1, -1, 0, 800, 600], 600), 0, 600), [600, 800]);
  assert.deepEqual(at(toPage([1, 0, 0, -1, -60, 700], 600), 0, 600), [60, 700]);
});
test('text shrinks to fit its box and says when it cannot', () => {
  const box = { w: 100, h: 20 }; assert.equal(fitField('Hi', box, measure).size, 12); const long = fitField('x'.repeat(30), box, measure); assert.ok(long.size < 7 && long.fits); assert.equal(fitField('x'.repeat(30), { ...box, size: 14 }, measure).fits, true);
  assert.equal(fitField('Hi', { ...box, align: 2 }, measure).lines[0].x, 100 - 2 - 12); const comb = fitField('ABC', { ...box, cells: 5 }, measure); assert.deepEqual(comb.lines.map(l => Math.round(l.x + 3)), [10, 30, 50]); assert.equal(fitField('ABCDEF', { ...box, cells: 5 }, measure).fits, false);
  const many = fitField('word '.repeat(12), { w: 100, h: 60, multi: true }, measure); assert.ok(many.lines.length > 1 && many.fits); assert.equal(fitField('word '.repeat(300), { w: 100, h: 60, multi: true }, measure).fits, false);
});
test('lines break at spaces, and inside words that are too long', () => { const w = s => [...s].length; assert.deepEqual(wrap('one two three', 7, w), ['one two', 'three']); assert.deepEqual(wrap('abcdefghij', 4, w), ['abcd', 'efgh', 'ij']); assert.deepEqual(wrap('a\n\nb', 4, w), ['a', '', 'b']); });
test('form boxes are read, hidden ones and buttons are not', () => {
  const base = { subtype: 'Widget', rect: [10, 10, 60, 30], annotationFlags: 4, id: '5R' }, view = r => r;
  const [a, b, c] = fieldsOf([{ ...base, fieldType: 'Tx', fieldName: 'n', fieldValue: 'x', maxLen: 8, comb: true, defaultAppearanceData: { fontSize: 9, fontColor: new Uint8ClampedArray([255, 0, 0]) } }, { ...base, fieldType: 'Btn', checkBox: true, fieldName: 'c', fieldValue: 'Off', exportValue: 'On' }, { ...base, fieldType: 'Ch', fieldName: 'l', fieldValue: ['b'], options: [{ exportValue: 'b', displayValue: 'Bee' }] }, { ...base, fieldType: 'Tx', annotationFlags: 2 }, { ...base, fieldType: 'Btn', pushButton: true }, { ...base, subtype: 'Link' }], view);
  assert.deepEqual([a.kind, a.cells, a.size, a.color, a.box], ['text', 8, 9, '#ff0000', [10, 10, 50, 20]]); assert.deepEqual([b.kind, b.on], ['check', 'On']); assert.deepEqual([c.kind, c.value], ['choice', ['b']]); assert.equal(fieldsOf([{ ...base, fieldType: 'Btn', pushButton: true }], view).length, 0);
});
test('limits set by the maker are respected', () => { assert.ok(mayFill(null)); assert.ok(mayFill([4])); assert.ok(mayFill([256])); assert.ok(!mayFill([16])); assert.equal(outName('Form A.PDF'), 'Form A-filled.pdf'); });
test('a signature is lifted from paper with a shadow, without specks', () => {
  const w = 200, h = 100, px = new Uint8ClampedArray(w * h * 4).fill(255); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ink = (y >= 48 && y <= 51 && x > 40 && x < 160) || (x === 5 && y === 5), v = (240 - x * 0.6) * (ink ? 0.25 : 1); px.fill(v, (y * w + x) * 4, (y * w + x) * 4 + 3); }
  const r = liftInk(px, w, h, { color: [0, 0, 200] }); assert.ok(Math.abs(r.w - 125) <= 2 && Math.abs(r.h - 10) <= 2, `${r.w}x${r.h}`); const mid = (5 * r.w + 60) * 4; assert.deepEqual([...r.rgba.slice(mid, mid + 4)], [0, 0, 200, 255]); assert.equal(r.rgba[3], 0);
  assert.equal(liftInk(new Uint8ClampedArray(w * h * 4).fill(230), w, h), null);
});
test('filling makes a final copy: boxes gone, ticks and text drawn, the rest untouched', async () => {
  const doc = await lib.PDFDocument.create(), page = doc.addPage([300, 200]); page.setRotation(lib.degrees(90)); page.drawText('Printed'); const form = doc.getForm(), f = form.createTextField('name'), c = form.createCheckBox('ok'); f.addToPage(page, { x: 20, y: 100, width: 100, height: 20 }); c.addToPage(page, { x: 20, y: 60, width: 15, height: 15 }); page.node.addAnnot(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 9, 9] })));
  const bytes = await doc.save(), id = x => { const r = doc.context.getObjectRef(x.acroField.getWidgets()[0].dict); return r.objectNumber + 'R'; }, on = c.acroField.getWidgets()[0].getOnValue().decodeText(), pages = [{ matrix: toPage([0, 1, 1, 0, 0, 0], 300), used: true }];
  const field = { id: id(f), name: 'name', kind: 'text', box: [100, 20, 20, 100], size: 0, color: '#000000', options: [] }, drawn = []; const out = await stamp(lib, bytes, { pages, taken: new Set([id(f)]), states: new Map([[id(c), on]]), overlay: async missing => { drawn.push(...missing); const paper = new Paper(fonts); paper.page([200, 300]); drawPage(paper, { fields: [field], values: new Map([['name', 'Ọlá ₦5']]), items: [{ type: 'text', x: 5, y: 5, text: 'Hi\nyou', size: 10, color: '#000000', gap: 0 }], own: new Set([id(f)]), missing, mark: () => null }); return new Uint8Array(await (await paper.pdf()).arrayBuffer()); } });
  const back = await lib.PDFDocument.load(out), p = back.getPage(0), N = lib.PDFName.of; assert.equal(back.catalog.get(N('AcroForm')), undefined); assert.equal(p.node.Annots().size(), 1); assert.equal(p.node.Resources().lookup(N('XObject')).keys().length, 2); assert.deepEqual(drawn, []); assert.equal(p.getRotation().angle, 90);
});
test('pages of one PDF can differ in size', async () => { const p = new Paper(fonts); p.page([100, 50]); p.page([300, 400]); const doc = await lib.PDFDocument.load(new Uint8Array(await (await p.pdf()).arrayBuffer())); assert.deepEqual(doc.getPages().map(x => [x.getWidth(), x.getHeight()]), [[100, 50], [300, 400]]); });
test('an existing digital signature is noticed', () => { const e = s => new TextEncoder().encode(s); assert.ok(hasSignature(e('<</Type /Sig /ByteRange [0 1 2 3]>>'))); assert.ok(!hasSignature(e('<</Type /Page>>'))); });
test('every word used in the app exists', () => {
  const html = text('index.html'), js = text('app.js') + text('sign.js'), keys = [...html.matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'/g), ...js.matchAll(/key: '(\w+)'/g)].map(m => m[1]); assert.ok(keys.length > 50); for (const k of [...keys, 'asPictures', 'done', 'bad', 'draw', 'type', 'photo']) assert.notEqual(t(k), k, k); for (const k of ['text', 'tick', 'cross', 'date', 'sign']) { assert.notEqual(t(k), k); assert.ok(placeHint(k)); }
});
