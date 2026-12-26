import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { COLORS, TINTS, FACES, SIZES, clean, cleanKey, sentence, parts, sentences, pagesOf, wordsOf, titleOf, Scan, trim, wav } from './logic.js';
import { GROUPS, SAMPLE } from './starters.js';
import { drawBoard, drawText } from './sheet.js';
import { openFonts } from './paper.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8');

test('ready-made boards are complete and records are cleaned', () => {
  const ids = new Set(); for (const g of GROUPS) { assert.ok(!ids.has(g.id)); ids.add(g.id); const seen = new Set(); for (const k of g.keys) { assert.ok(k.sym && k.label && !seen.has(k.label), k.label); seen.add(k.label); assert.ok(!/[A-Za-z]/.test(k.sym), k.sym); } const c = clean({ id: 'g-' + g.id, type: 'group', name: g.name, color: g.color, keys: g.keys.map((k, i) => ({ id: 'k' + i, ...k })) }); assert.equal(c.keys.length, g.keys.length); assert.equal(c.color, g.color); }
  assert.equal(clean({ id: 'x', type: 'group', name: ' ' }), null); assert.equal(clean({ id: '../x', type: 'group', name: 'a' }), null); assert.equal(cleanKey({ id: 'a', label: '' }), null); const me = clean({ id: 'q', type: 'me', rate: 99, read: { size: 'a', tint: 'x' } }); assert.equal(me.id, 'me'); assert.equal(me.rate, 1.6); assert.equal(me.read.size, 24); assert.equal(me.read.tint, 'cream'); assert.deepEqual(clean(structuredClone(me)), me); assert.equal(clean({ id: 'g', type: 'group', name: 'a', keys: [{ id: 'k', label: 'a' }, { id: 'k', label: 'b' }] }).keys.length, 1);
});

test('one key says its sentence, several become one line; recordings are kept apart', () => {
  const w = { label: 'water', say: 'I would like some water, please.', sound: '' }, i = { label: 'I want', say: '', sound: '' }, r = { label: 'omi', say: '', sound: 's1' }; assert.equal(sentence([w]), w.say); assert.equal(sentence([i, w]), 'I want water'); assert.equal(sentence([{ label: 'you' }, { label: 'here' }]), 'You here'); assert.equal(sentence([]), ''); assert.deepEqual(parts([i, w, r, i]), [{ text: 'I want water' }, { sound: 's1', text: 'omi' }, { text: 'I want' }]); assert.deepEqual(parts([r]), [{ sound: 's1', text: 'omi' }]);
});

test('texts are cut into sentences and pages without losing a word', () => {
  const p = sentences('Dr. Bello came at 3.30. He said: “Wait!” Then he left.\n\nSecond part\nover two lines. Mr. A. Obi, e.g. a man, stayed.\n- one\n- two'); assert.deepEqual(p.map(x => x.length), [3, 2, 1, 1]); assert.equal(p[0][0].text, 'Dr. Bello came at 3.30.'); assert.equal(p[1][0].text, 'Second part over two lines.'); assert.deepEqual(p.flat().map(x => x.no), p.flat().map((_, i) => i));
  const long = sentences(Array.from({ length: 300 }, (_, i) => `This is sentence ${i} of a long text. `.repeat(12)).join('\n\n')), pages = pagesOf(long, 5000); assert.ok(pages.length > 10); assert.deepEqual(pages.flat(2).map(x => x.no), long.flat().map(x => x.no)); assert.ok(pages.every(q => q.flat().reduce((n, x) => n + x.text.length, 0) < 5200)); const one = pagesOf(sentences('Word '.repeat(9000) + '.\n\nEnd.'), 4000); assert.deepEqual(one.flat(2).map(x => x.no), [0, 1]); assert.deepEqual(pagesOf([]), []);
  assert.deepEqual(wordsOf('A big  dog'), [{ text: 'A', at: 0 }, { text: 'big', at: 2 }, { text: 'dog', at: 7 }]); assert.equal(titleOf(SAMPLE), 'The tortoise and the hare'); assert.equal(sentences('你好。再见。').flat().length, 2);
});

test('one-button mode: rows, then things, and back to the rows after two rounds', () => {
  const s = new Scan([2, 3, 1]); assert.equal(s.press(), null); assert.equal(s.item, 0); s.next(); assert.deepEqual(s.press(), [0, 1]); s.next(); assert.equal(s.row, 1); s.press(); for (let i = 0; i < 6; i++) s.next(); assert.equal(s.item, -1); s.next(); assert.equal(s.row, 2); assert.deepEqual(s.press(), [2, 0]); s.next(); assert.equal(s.row, 0);
});

test('recordings lose the silence, become louder and are proper WAV files', () => {
  const rate = 22050, x = new Float32Array(rate * 3); for (let i = rate; i < rate * 2; i++) x[i] = 0.1 * Math.sin(i / 8); const y = trim(x, rate); assert.ok(y.length > rate && y.length < rate * 1.35); assert.ok(Math.max(...y) > 0.7); assert.equal(trim(new Float32Array(5000), rate), null); const w = wav(y, rate), d = new DataView(w.buffer); assert.equal(String.fromCharCode(...w.slice(0, 4)), 'RIFF'); assert.equal(d.getUint32(40, true), y.length * 2); assert.equal(d.getUint32(24, true), rate);
});

test('boards and texts fit on paper', async () => {
  const window = {}; new Function('window', here1('vendor/noto-sans.js') + ';window.F=SB_FONT')(window); const fonts = await openFonts(window.F), inside = p => p.pages.forEach(l => l.forEach(o => { if (o.t !== 'text') return; const w = o.runs.reduce((a, r) => a + r.w, 0) * o.size / 1000; assert.ok(o.x > 0 && o.x + w < p.w + 1 && o.y > 0 && o.y < p.h, JSON.stringify([o.x, w, o.y])); }));
  const g = GROUPS.map(x => ({ ...x, keys: x.keys.map((k, i) => ({ id: String(i), color: '', ...k })) })); g[1].keys.push({ id: 'z', label: 'Averyveryverylongwordwithoutanyspace and more words that go on', color: 'red' }); const pics = new Map([['0', { width: 200, height: 100 }], ['1', { width: 50, height: 200 }]]); for (const cols of [3, 4, 6, 7]) for (const paper of ['a4', 'letter']) { const p = drawBoard(fonts, g, pics, { cols, paper, words: { point: 'Point' } }); inside(p); assert.ok(p.pages.length >= g.length); }
  for (const size of [14, 24, 32]) { const p = drawText(fonts, 'The tortoise and the hare', SAMPLE.repeat(3), { size }); inside(p); assert.ok(p.pages.length >= 2); }
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'desk.js', 'photos.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', ...pre('tab_', ['speak', 'read', 'change', 'more']), ...pre('c_', Object.keys(COLORS)), ...pre('ti_', Object.keys(TINTS)), ...pre('fa_', Object.keys(FACES)), ...pre('s_', Object.keys(SIZES)), ...pre('h_', [0, 1, 2, 3]), ...pre('mo_', ['all', 'line', 'one'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
