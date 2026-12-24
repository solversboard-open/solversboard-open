import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { kindOf, readHidden, makeExif, strip } from './meta.js';
import { bounds, cellSize, coarse, hit, moved, sized, between, tellsDate, cleanNames } from './hide.js';
import { crc32 } from './zip.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), B = (...x) => Uint8Array.from(x.flatMap(v => (typeof v === 'string' ? [...v].map(c => c.charCodeAt(0)) : typeof v === 'number' ? [v] : [...v]))), has = (b, s) => Buffer.from(b).includes(Buffer.from(s, 'latin1')), kinds = r => r.items.map(i => i.k);
const seg = (m, body) => B(0xff, m, body.length + 2 >> 8, body.length + 2 & 255, body), chunk = (n, body) => { const b = B(n, body), c = crc32(b), l = body.length; return B(0, 0, l >> 8, l & 255, b, c >>> 24, c >> 16 & 255, c >> 8 & 255, c & 255); }, riff = (n, body) => B(n, body.length & 255, body.length >> 8, 0, 0, body, body.length % 2 ? 0 : []);
/** Little-endian Exif with a place (south and east), as a phone writes it. */
function phone() { const b = Buffer.alloc(200); b.write('II*\0', 'latin1'); b.writeUInt32LE(8, 4); b.writeUInt16LE(3, 8); const tag = (o, id, type, n, v) => { b.writeUInt16LE(id, o); b.writeUInt16LE(type, o + 2); b.writeUInt32LE(n, o + 4); b.writeUInt32LE(v, o + 8); }; tag(10, 0x10f, 2, 6, 180); b.write('Acme\0', 180); tag(22, 0x112, 3, 1, 6); tag(34, 0x8825, 4, 1, 60); b.writeUInt16LE(4, 60); tag(62, 1, 2, 2, 0x53); tag(74, 2, 5, 3, 120); tag(86, 3, 2, 2, 0x45); tag(98, 4, 5, 3, 144); [33, 1, 30, 1, 0, 1, 151, 1, 12, 1, 3600, 100].forEach((n, i) => b.writeUInt32LE(n, 120 + i * 4)); return b; }
const XMP = '<x:xmpmeta><rdf:Description exif:GPSLatitude="6,27.246N" exif:GPSLongitude="3,23.682E" photoshop:City="Lagos"><dc:creator><rdf:Seq><rdf:li>Ada &amp; Co</rdf:li></rdf:Seq></dc:creator><mwg-rs:Name>Bola</mwg-rs:Name></rdf:Description></x:xmpmeta>';
const SOF = seg(0xc0, B(8, 0, 1, 0, 1, 1, 1, 0x11, 0)), SOS = B(seg(0xda, B(1, 1, 0, 0, 63, 0)), 0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56), DQT = seg(0xdb, B(0, new Uint8Array(64).fill(1))), ICC = seg(0xe2, B('ICC_PROFILE\0', 1, 1, new Uint8Array(140)));
const JPEG = B(0xff, 0xd8, seg(0xe0, B('JFIF\0', 1, 1, 0, 0, 1, 0, 1, 1, 1, 9, 9, 9)), seg(0xe1, B('Exif\0\0', phone())), seg(0xe1, B('http://ns.adobe.com/xap/1.0/\0', XMP)), ICC, seg(0xed, B('Photoshop 3.0\0', '8BIM', 4, 4, 0, 0, 0, 0, 0, 9, 0x1c, 2, 90, 0, 4, 'Kano')), seg(0xee, B('Adobe', 0, 100, 0, 0, 0, 0, 1)), seg(0xef, 'secret'), DQT, SOF, SOS, seg(0xfe, 'between scans'), SOS, 0xff, 0xd9, 'xxxxftypmp42 clip');
const PNG = B('\x89PNG\r\n\x1a\n', chunk('IHDR', new Uint8Array(13)), chunk('tEXt', 'Software\0Snip'), chunk('eXIf', phone()), chunk('prVt', 'secret'), chunk('IDAT', 'pixels'), chunk('tIME', B(7, 234, 3, 15, 9, 5, 0)), chunk('IEND', ''), 'after');
const WEBP = (() => { const body = B('WEBP', riff('VP8X', B(0x0c, new Uint8Array(9))), riff('VP8 ', 'pix'), riff('EXIF', phone()), riff('XMP ', XMP), riff('ABCD', 'secret')); return B('RIFF', body.length & 255, body.length >> 8, 0, 0, body); })();
const GIF = B('GIF89a', 1, 0, 1, 0, 0, 0, 0, 0x21, 0xff, 11, 'NETSCAPE2.0', 3, 1, 0, 0, 0, 0x21, 0xfe, 6, 'secret', 0, 0x2c, new Uint8Array(9), 2, 2, 7, 7, 0, 0x3b);

test('a JPEG tells its secrets', () => {
  const r = readHidden(JPEG); assert.equal(r.kind, 'jpeg'); assert.equal(r.orientation, 6); const place = r.items.filter(i => i.k === 'place').map(i => i.v.map(n => +n.toFixed(4))); assert.deepEqual(place, [[-33.5, 151.21], [6.4541, 3.3947]]); assert.deepEqual(r.items.filter(i => i.k === 'town').map(i => i.v), ['Lagos', 'Kano']); assert.equal(r.items.find(i => i.k === 'people').v, 'Bola'); assert.equal(r.items.find(i => i.k === 'author').v, 'Ada & Co'); for (const k of ['camera', 'thumb', 'comment', 'other', 'notes', 'clip']) assert.ok(kinds(r).includes(k), k);
});
test('a clean JPEG keeps the picture and nothing else', () => {
  const o = strip(JPEG, { exif: makeExif({ orientation: 6 }) }), r = readHidden(o); assert.deepEqual(r.items, []); assert.equal(r.orientation, 6); for (const s of ['secret', 'Lagos', 'Acme', 'clip', 'scans', 'Photoshop', 'xap']) assert.ok(!has(o, s), s); for (const part of [DQT, SOF, SOS, ICC, B('Adobe', 0, 100)]) assert.ok(has(o, Buffer.from(part).toString('latin1'))); assert.deepEqual([...o.slice(-2)], [0xff, 0xd9]);
  assert.ok(!has(strip(JPEG, { color: false }), 'ICC_PROFILE')); const cut = strip(JPEG.slice(0, JPEG.length - 40)); assert.deepEqual([...cut.slice(-2)], [0xff, 0xd9]);
});
test('PNG, WebP and GIF', () => {
  const p = readHidden(PNG); assert.deepEqual(new Set(kinds(p)), new Set(['software', 'camera', 'place', 'other', 'date', 'extra'])); assert.equal(p.items.find(i => i.k === 'date').v, '2026-03-15 09:05:00'); const c = strip(PNG, { exif: makeExif({ orientation: 6 }) }); assert.deepEqual(readHidden(c).items, []); assert.equal(readHidden(c).orientation, 6); assert.ok(has(c, 'pixels') && !has(c, 'secret') && !has(c, 'after'));
  const w = strip(WEBP, { exif: makeExif({ orientation: 3 }) }), wr = readHidden(w); assert.ok(kinds(readHidden(WEBP)).includes('place')); assert.deepEqual(wr.items, []); assert.equal(wr.orientation, 3); assert.equal(w[20], 8); assert.equal(strip(WEBP)[20], 0); assert.equal(Buffer.from(w).readUInt32LE(4), w.length - 8); assert.ok(!has(w, 'secret'));
  assert.deepEqual(kinds(readHidden(GIF)), ['comment']); const g = strip(GIF); assert.ok(!has(g, 'secret') && has(g, 'NETSCAPE2.0')); assert.deepEqual(readHidden(g).items, []); assert.equal(strip(B('BM', new Uint8Array(20))), null); assert.equal(kindOf(B(0, 0, 0, 24, 'ftypheic')), 'heif');
});
test('what is kept is written afresh', () => {
  const e = makeExif({ orientation: 8, date: '2026:03:15 14:25:30', make: 'Apple', model: 'iPhone 15' }), r = readHidden(strip(JPEG, { exif: e })); assert.deepEqual(r.items, [{ k: 'date', v: '2026-03-15 14:25:30' }, { k: 'camera', v: 'Apple iPhone 15' }]); assert.equal(r.orientation, 8); assert.equal(makeExif({}), null);
});
test('damaged files do no harm', () => {
  let seed = 5; const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; }; for (const f of [JPEG, PNG, WEBP, GIF]) for (let i = 0; i < 400; i++) { const b = f.slice(0, 13 + rnd(f.length - 13)); for (let k = 0; k < 6; k++) b[8 + rnd(b.length - 8)] = rnd(256); readHidden(b); const o = strip(b); if (o) assert.ok(o.length <= b.length + 40); }
});
test('covering really removes detail', () => {
  const w = 40, h = 40, px = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const v = i % 2 ? 255 : 0; px.set([v, v, v, 255], i * 4); } const c = coarse(px, w, h, 10); assert.deepEqual([c.w, c.h], [4, 4]); assert.ok([...c.px].every((v, i) => (i % 4 === 3 ? v === 255 : v >= 127 && v <= 128)));
  const e = { t: 'box', x: 0.1, y: 0.1, w: 0.4, h: 0.01, s: 0 }; assert.ok(cellSize(e, 4000, 3000) >= 48, 'thin lines of text still get large squares'); assert.ok(cellSize({ ...e, s: 1 }, 4000, 3000) > cellSize(e, 4000, 3000)); near(cellSize({ ...e, h: 0.4, s: 0.5 }, 4000, 3000) / 4000, cellSize({ ...e, h: 0.4, s: 0.5 }, 400, 300) / 400, 0.003);
});
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} ${b}`);
test('shapes: edges, finding, moving, sizing', () => {
  assert.deepEqual(bounds({ t: 'box', x: 0.5, y: 0.5, w: 0.9, h: 0.1 }, 100, 100), { x: 50, y: 50, w: 50, h: 10 }); const b = bounds({ t: 'brush', pts: [[0.5, 0.5]], r: 0.1 }, 200, 100); assert.deepEqual(b, { x: 80, y: 30, w: 40, h: 40 }); const box = { t: 'box', x: 0, y: 0, w: 0.5, h: 0.5 }, list = [box, { t: 'oval', x: 0, y: 0, w: 0.5, h: 0.5 }, { t: 'brush', pts: [[0.6, 0.9], [0.9, 0.9]], r: 0.05 }, { t: 'crop', x: 0, y: 0, w: 1, h: 1 }];
  assert.deepEqual([[0.25, 0.25], [0.01, 0.01], [0.75, 0.9], [0.75, 0.5]].map(p => hit(list, ...p, 100, 100)), [1, 0, 2, -1]); assert.equal(moved(box, 5, -5).x, 0.5); assert.equal(moved(box, 5, -5).y, 0); near(sized({ ...box, x: 0.8 }, 5, 0).w, 0.2, 1e-9); assert.equal(sized(box, 0.2, -1).h, 0.01); assert.deepEqual(between([0.9, 0.2], [0.5, 2]), { x: 0.5, y: 0.2, w: 0.4, h: 0.8 });
});
test('file names', () => {
  for (const n of ['IMG_20260315_142530.jpg', 'Screenshot 2026-03-15 at 10.png', 'IMG-20260315-WA0001.jpg', '1710512730123.jpg']) assert.ok(tellsDate(n), n); for (const n of ['IMG_1234.jpg', 'party.png', '20269915.jpg']) assert.ok(!tellsDate(n), n);
  assert.deepEqual(cleanNames([{ name: 'a.png', ext: 'png' }, { name: 'a.jpg', ext: 'png' }], false, 'Photo', 'clean'), ['a clean.png', 'a clean 2.png']); assert.equal(cleanNames(Array.from({ length: 10 }, () => ({ name: 'x', ext: 'jpg' })), true, 'Photo', 'clean')[0], 'Photo 01.jpg');
});
test('every word used exists once, and every module is saved for offline use', () => {
  const js = here('app.js'), order = /ORDER = \[([^\]]*)\]/.exec(js)[1].match(/\w+/g), found = [...here('meta.js').matchAll(/add\('(\w+)'/g)].map(m => m[1]).concat([...here('meta.js').matchAll(/0x[0-9a-f]+: '(\w+)'/g)].map(m => m[1])).filter(k => k !== 'make' && k !== 'model'); for (const k of found) assert.ok(order.includes(k), `${k} is never shown`);
  const keys = [...here('index.html').matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'(?= *[,)])/g)].map(m => m[1]).concat(order, ['box', 'oval', 'brush', 'crop'].flatMap(k => [k, 'tip_' + k]), ['pixel', 'blur', 'solid'].flatMap(k => [k, 'h_' + k]), ['sumPlace', 'sumSome', 'sumNone', 'checked', 'checkedKept']); for (const k of keys) assert.notEqual(t(k), k, k);
  const all = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]); assert.equal(new Set(all).size, all.length, 'a word key is used twice'); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) assert.ok(sw.includes(`'${f}'`), f);
});
