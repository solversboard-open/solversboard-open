import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, targets, outputName, uniqueNames, readable, pageText } from './logic.js';
import { openZip, makeZip, crc32 } from './zip.js';
import { parseXml, all, textOf } from './xml.js';
import { parseCsv, toCsv, asNumber, rowsToObjects, objectsToRows, readXlsx, writeXlsx, excelDate } from './sheets.js';
import { readMarkdown, readText, readDocx, writeDocx, toHtml, toMarkdown, toText } from './docs.js';
import { writeBmp, writeIco, writePdf, writeWav, pickColors, lzw, Gif } from './formats.js';

const bytes = async b => new Uint8Array(await b.arrayBuffer());
test('knows kinds and what they can become', () => {
  assert.equal(kindOf('a.JPEG'), 'image'); assert.equal(kindOf('x.y.MOV'), 'video'); assert.equal(kindOf('noname', 'application/pdf'), 'pdf'); assert.equal(kindOf('a.exe'), null); assert.equal(kindOf('v.webm', 'audio/webm'), 'audio');
  assert.ok(!targets('a.jpeg', 'image').includes('jpg')); assert.ok(targets('a.mov', 'video').includes('mp4')); assert.ok(!targets('a.mp4', 'video').includes('mp4')); assert.deepEqual(targets('a.htm', 'html'), ['docx', 'md', 'txt']);
  assert.equal(outputName('my.trip.mov', 'mp4'), 'my.trip.mp4'); assert.equal(outputName('a.pdf', 'png', 'page-2'), 'a-page-2.png'); assert.deepEqual(uniqueNames(['a.jpg', 'A.jpg', 'a.jpg', 'b']), ['a.jpg', 'A (2).jpg', 'a (3).jpg', 'b']);
});
test('reads old and new text', () => { assert.equal(readable(new TextEncoder().encode('é')), 'é'); assert.equal(readable(Uint8Array.of(0xe9)), 'é'); assert.equal(readable(Uint8Array.of(0xff, 0xfe, 0x41, 0)), '\ufeffA'.replace('\ufeff', '')); });
test('PDF pieces become lines, words and paragraphs', () => {
  const t = (str, x, y, w) => ({ str, x, y, w, h: 10 }); assert.equal(pageText([t('Hel', 0, 100, 15), t('lo', 15, 100, 10), t('you', 30, 100, 15), t('next', 0, 88, 20), t('far', 0, 50, 15)]), 'Hello you\nnext\n\nfar'); assert.equal(pageText([t('j', 5, 9, 4), t('b', 9, 9, 4), t('Ọ', 0, 9, 5)]), 'Ọjb');
});
test('zip round trip, and refuses other files', async () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926); const z = openZip(await bytes(await makeZip([{ name: 'é.txt', data: new TextEncoder().encode('hi') }, { name: 'b', data: new Blob(['xyz']) }])));
  assert.deepEqual(z.names, ['é.txt', 'b']); assert.equal(await z.text('é.txt'), 'hi'); assert.equal(await z.text('b'), 'xyz'); assert.equal(await z.text('no'), null); assert.equal(openZip(new Uint8Array(100)), null);
});
test('xml', () => { const x = parseXml('<?xml version="1.0"?><a b="1 &amp; 2"><!-- <c/> --><c>x&#233;</c><c/><![CDATA[<z>]]></a>'); assert.equal(x.c[0].a.b, '1 & 2'); assert.equal(all(x, 'c').length, 2); assert.equal(textOf(x), 'xé<z>'); });

test('CSV: quotes, line breaks, other separators', () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, ""y""","1\n2"\r\n'), [['a', 'b'], ['x, "y"', '1\n2']]); assert.deepEqual(parseCsv('\ufeffa;b\n1,5;2\n'), [['a', 'b'], ['1,5', '2']]); assert.deepEqual(parseCsv('a\tb\n\t'), [['a', 'b'], ['', '']]);
  const rows = [['a "q"', 'x,y', ''], [' s', '1\n2', 'z']]; assert.deepEqual(parseCsv(toCsv(rows)), rows);
});
test('only real numbers become numbers', () => { for (const v of ['007', '+2348012345678', '1234567890123456789', '1,000', '', '1-2']) assert.equal(asNumber(v), v); assert.equal(asNumber('-12.50'), -12.5); assert.equal(asNumber('0'), 0); });
test('JSON and tables', () => {
  assert.deepEqual(objectsToRows([{ a: 1, b: { c: 2 } }, { a: 3, d: [1] }]), [['a', 'b.c', 'd'], [1, 2, null], [3, null, '[1]']]); assert.deepEqual(objectsToRows({ items: [{ x: 1 }] }), [['x'], [1]]); assert.deepEqual(objectsToRows({ x: 1, y: 2 }), [['x', 'y'], [1, 2]]);
  assert.deepEqual(rowsToObjects([['n', 'n', ''], ['1', 'a', 'b'], ['', '', '']]), [{ n: 1, 'n 2': 'a', 'column 3': 'b' }]);
});
test('Excel round trip and dates', async () => {
  const back = await readXlsx(await bytes(await writeXlsx([{ name: 'A/B', rows: [['name', 'n', 'ok'], ['<é> & "x"', '12.5', true], ['007', null, false]] }, { name: 'a b', rows: [[1]] }])));
  assert.deepEqual(back, [{ name: 'A B', rows: [['name', 'n', 'ok'], ['<é> & "x"', 12.5, true], ['007', null, false]] }, { name: 'a b 2', rows: [[1]] }]);
  assert.equal(excelDate(45292), '2024-01-01'); assert.equal(excelDate(45292.5), '2024-01-01 12:00:00'); assert.equal(excelDate(0.25), '06:00:00'); assert.equal(excelDate(43830, true), '2024-01-01'); assert.equal(await readXlsx(new Uint8Array(50)), null);
});

const MD = '# Title\n\nSome **bold**, *it* and `co*de` with [link](https://x.y/a) snake_case_name.\n\n- one\n    - two\n- three\n\n1. first\n2. second\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n> quote\n\n```\nx < 1\n```\n\n---\n';
test('Markdown comes back the same', () => { const b = readMarkdown(MD); assert.deepEqual(b.map(x => x.t), ['h', 'p', 'li', 'li', 'li', 'li', 'li', 'table', 'quote', 'code', 'hr']); assert.equal(toMarkdown(b), MD.replace('snake_case_name', 'snake\\_case\\_name')); });
test('web page output is nested correctly and safe', () => {
  const h = toHtml(readMarkdown(MD + '\n[bad](javascript:alert(1)) <script>x</script>'), 'T<'); assert.match(h, /<ul>\s*<li>one\s*<ul>\s*<li>two<\/li><\/ul><\/li>\s*<li>three<\/li><\/ul>\s*<ol>/); assert.ok(!/<script|javascript:/.test(h)); assert.match(h, /<title>T&lt;/);
});
test('Word round trip keeps headings, looks, lists, links and tables', async () => {
  const b = readMarkdown(MD), back = await readDocx(await bytes(await writeDocx(b))); assert.equal(toMarkdown(back.filter(x => !['quote', 'p'].includes(x.t))), toMarkdown(b.filter(x => ['h', 'li', 'table'].includes(x.t)))); const p = back.find(x => x.t === 'p').c; assert.ok(p.find(x => x.b && x.text === 'bold')); assert.ok(p.find(x => x.href === 'https://x.y/a')); assert.equal(await readDocx(new Uint8Array(9)), null);
});
test('plain text', () => { assert.equal(toText(readText('a\nb\r\n\r\nc')), 'a\nb\n\nc\n'); assert.equal(toText(readMarkdown('- a\n- b\n\n1. c')), '- a\n- b\n\n1. c\n'); });

test('picture files have the right shape', () => {
  const px = new Uint8Array(3 * 2 * 4).fill(255), b = writeBmp(px, 3, 2); assert.equal(b.length, 54 + 12 * 2); assert.equal(new DataView(b.buffer).getUint32(2, true), b.length);
  const i = writeIco([{ size: 16, png: Uint8Array.of(1, 2) }, { size: 256, png: Uint8Array.of(3) }]); assert.equal(i.length, 6 + 32 + 3); assert.equal(i[22], 0); const pdf = new TextDecoder('latin1').decode(writePdf(Uint8Array.of(1, 2, 3), 40, 20)), at = +pdf.match(/startxref\n(\d+)/)[1]; assert.equal(pdf.slice(at, at + 4), 'xref'); assert.match(pdf, /MediaBox\[0 0 30 15\]/);
  const w = writeWav([Float32Array.of(0, 1, -1, 2)], 8000); assert.deepEqual([...new Int16Array(w.buffer, 44)], [0, 32767, -32768, 32767]);
});
function unlzw(d) { const flat = []; for (let p = 0; d[p]; p += d[p] + 1) flat.push(...d.subarray(p + 1, p + 1 + d[p])); let bit = 0, w = 9, t, prev = null; const out = [], reset = () => { t = Array.from({ length: 258 }, (_, i) => [i]); w = 9; prev = null; }; reset(); for (;;) { let c = 0; for (let i = 0; i < w; i++, bit++) c |= (flat[bit >> 3] >> (bit & 7) & 1) << i; if (c === 257) return out; if (c === 256) { reset(); continue; } const e = c < t.length ? t[c] : [...prev, prev[0]]; for (const v of e) out.push(v); if (prev && t.length < 4096) t.push([...prev, e[0]]); if (t.length === 1 << w && w < 12) w++; prev = e; } }
test('GIF packing can be unpacked', () => { let s = 7; const rnd = n => (s = (s * 16807) % 2147483647) % n; for (const n of [1, 300, 5000, 60000]) for (const k of [2, 250]) { const px = Uint8Array.from({ length: n }, () => rnd(k)); assert.deepEqual(unlzw(lzw(px)), [...px]); } });
test('GIF colours', async () => { const d = Uint8ClampedArray.from([255, 0, 0, 255, 0, 0, 255, 255, 255, 0, 0, 255, 0, 0, 0, 0]), c = pickColors([d]); assert.deepEqual(new Set(c.map(String)), new Set(['255,0,0', '0,0,255'])); const g = new Gif(2, 2, c); g.add(d); const b = await bytes(g.done()); assert.equal(String.fromCharCode(...b.subarray(0, 6)), 'GIF89a'); assert.equal(b.at(-1), 0x3b); });
test('Word files hold no loose words between their tags', async () => { const s = await openZip(await bytes(await writeDocx(readMarkdown(MD)))).text('word/document.xml'); assert.ok(!/undefined|null|NaN/.test(s)); assert.ok(!/<w:p>[^<]|<\/w:r>[^<]/.test(s)); });
