import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SIZES, layout, encode, decode, sizeOf, tagOf } from './form.js';
import { grayOf, find, flat, read } from './see.js';
import { fresh, newMark, addItems, questions, written, makeSets, setsOf, orderOf, keyOf, lockIt, unlock, tagNow, tagsOf, sheetOf, fits, check, lopsided, readKey, readTyped, readPeople, addPeople, numbers, byNumber, sorted, pack, unpack, score, gradeOf, readGrades, results, absent, summary, spread, analyse, topics, open, takeMark, clean, readBackup, copyOf, pieces, bare, loose, dice } from './logic.js';
import { readQuestions, readTable, readWord, takePictures } from './read.js';
import { example } from './starters.js';
import { makeZip } from './zip.js';
import { t } from './words.js';
const at = f => readFileSync(new URL(f, import.meta.url), 'utf8'), Q = (n, more = {}) => Array.from({ length: n }, (_, i) => ({ k: 'q', q: 'Question ' + (i + 1), o: ['one', 'two', 'three', 'four'], right: [i % 4], ...more })), made = (n, more = {}) => { const e = fresh('e1', more); addItems(e, Q(n)); return e; };

/** A picture of a filled-in sheet lying on a desk, at an angle. */
function picture(L, code, fills, nums, { w = 1000, h = 1300, turn = 0, tilt = 0, shade = 0, curl = 0, seed = 1 } = {}) {
  const k = 2.5, W = Math.round(L.w * k), H = Math.round(L.h * k), g = new Uint8Array(W * H).fill(248), r = dice(String(seed)), dot = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = Math.min(g[y * W + x], v); };
  const box = (x, y, s) => { for (let j = Math.round((y - s / 2) * k); j < (y + s / 2) * k; j++) for (let i = Math.round((x - s / 2) * k); i < (x + s / 2) * k; i++) dot(i, j, 20); }, ring = (x, y, q, on) => { for (let j = Math.floor((y - q - 1) * k); j < (y + q + 1) * k; j++) for (let i = Math.floor((x - q - 1) * k); i < (x + q + 1) * k; i++) { const d = Math.hypot(i / k - x, j / k - y); if (Math.abs(d - q) < 0.4) dot(i, j, 140); if (on && d < q * 0.85) dot(i, j, on); } };
  L.marks.forEach(([x, y]) => box(x, y, L.side)); L.cells.forEach(([x, y], i) => code[i] && box(x, y, 7)); L.q.forEach((row, n) => row.forEach(([x, y], i) => ring(x, y, L.r, fills[n]?.[i]))); L.d.forEach((c, n) => c.forEach(([x, y], v) => ring(x, y, L.dr, nums?.[n] === v ? 60 : 0)));
  const px = new Uint8ClampedArray(w * h * 4), c = Math.cos(turn), s = Math.sin(turn), wide = Math.abs(c) * L.w + Math.abs(s) * L.h, high = Math.abs(s) * L.w + Math.abs(c) * L.h, z = Math.min(w * 0.88 / wide, h * 0.88 / high);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = 1 + tilt * (y / h - 0.5), a = (x - w / 2) / z * f, b = (y - h / 2) / z * f, u = a * c + b * s + L.w / 2, v = -a * s + b * c + L.h / 2 + curl * Math.sin(Math.PI * (a * c + b * s + L.w / 2) / L.w); const paper = u >= 0 && v >= 0 && u < L.w && v < L.h, l = (paper ? g[Math.min(H - 1, v * k | 0) * W + Math.min(W - 1, u * k | 0)] : 95) * (1 - shade * x / w) + (r() - 0.5) * 14, p = (y * w + x) * 4; px[p] = px[p + 1] = px[p + 2] = l; px[p + 3] = 255; }
  return grayOf(px, w, h);
}

test('places on the answer sheet', () => {
  for (const size of SIZES) for (const letter of [false, true]) for (const digits of [0, 3, 4]) for (const n of [1, 10, 40, 60, 100]) for (const o of [2, 4, 6]) {
    const L = layout({ size, letter, digits, counts: Array(n).fill(o) }); if (!L) continue; const [w, h] = sizeOf(size, letter), all = [...L.q.flat(), ...L.d.flat()], r = L.r;
    assert.equal(L.q.length, n); for (const [x, y] of all) assert.ok(x > r && y > r && x < w - r && y < h - r); const near = L.q.flat(); for (let i = 1; i < near.length; i++) assert.ok(Math.hypot(near[i][0] - near[i - 1][0], near[i][1] - near[i - 1][1]) > r * 2, `${size} ${n} ${o}`);
    for (const [x, y] of all) for (const [a, b] of L.marks) assert.ok(Math.hypot(x - a, y - b) > r + L.side / 2, 'on a corner square');
  }
  assert.ok(layout({ size: 'full', counts: Array(120).fill(4) })); assert.equal(layout({ size: 'quarter', counts: Array(120).fill(4) }), null);
  const c = { tag: 51234, v: 5, who: 1999, size: 'half', letter: true, digits: 4 }, b = encode(c); assert.deepEqual(decode(b), c); for (let i = 0; i < b.length; i++) { const x = [...b]; x[i] = x[i] ? 0 : 1; assert.equal(decode(x), null); }
});
test('reading a photo of a sheet', () => {
  const r = dice('sheets'); for (const [size, n, digits, look] of [['full', 60, 4, { turn: 0.1, tilt: 0.12, shade: 0.5 }], ['half', 30, 0, { w: 1300, h: 1000, turn: Math.PI + 0.06, curl: 6 }], ['quarter', 20, 3, { turn: -0.08, shade: 0.3 }], ['quarter', 25, 0, { turn: Math.PI / 2, w: 1300, h: 1000 }]]) {
    const L = layout({ size, digits, counts: Array(n).fill(4) }), c = { tag: 77, v: 2, who: digits ? 0 : 12, size, letter: false, digits }, a = Array.from({ length: n }, () => (r() < 0.1 ? -1 : r() * 4 | 0)), nums = Array.from({ length: digits }, () => r() * 10 | 0), w = look.w ?? 1000, h = look.h ?? 1300, g = picture(L, encode(c), a.map(x => (x < 0 ? {} : { [x]: 70 })), nums, look);
    const f = find(g, w, h); assert.equal(f.length, 1, size); assert.deepEqual(f[0].code, c); const got = read(flat(g, w, h, f[0].map, L, 2.2), L, f[0].curl); assert.deepEqual(got.a, a.map(x => (x < 0 ? 0 : 1 << x)), size); assert.deepEqual(got.doubt, []); assert.equal(got.number, nums.join('')); assert.ok(got.clear > 20);
    assert.deepEqual(find(g, w, h, { good: x => x.tag === 78 }), []);
  }
  const L = layout({ size: 'quarter', counts: Array(10).fill(4) }), two = picture(L, encode({ tag: 1, size: 'quarter' }), [{ 0: 60, 1: 60 }, { 2: 60, 3: 215 }], [], {}), f = find(two, 1000, 1300)[0], got = read(flat(two, 1000, 1300, f.map, L, 2.2), L, f.curl); assert.deepEqual(got.a.slice(0, 3), [3, 4, 0]); assert.deepEqual(got.doubt, [0]);
  assert.deepEqual(find(new Uint8Array(400 * 300).fill(200), 400, 300), []);
});
test('typed questions', () => {
  const l = readQuestions('SECTION A\n1. Largest organ?\nA. Heart\nB. Skin*\n2) Plants take in\na) oxygen b) carbon dioxide c) none of the above\n3. Water is\n(A) H_2O (B) CO_2\nAnswer: A\n4. Explain rain. (6 marks)\n\nAnswers\n2. B'); assert.deepEqual(l.map(x => x.k), ['text', 'q', 'q', 'q', 'write']); assert.deepEqual(l.filter(x => x.k === 'q').map(x => x.right), [[1], [1], [0]]); assert.deepEqual(l[1].o, ['Heart', 'Skin']); assert.equal(l[2].o[2], 'none of the above'); assert.equal(l[4].pts, 6);
  const p = readQuestions('Read this and answer questions 1 to 2.\nAda went out.\n1. Who?\nA. Ada B. Obi\n2. Where?\nA. Out B. In'); assert.equal(p[0].k, 'text'); assert.equal(p[0].n, 2);
  const r = readTable([['Question', 'A', 'B', 'C', 'Answer', 'Topic'], ['2 + 2', '3', '4', '5', 'B', 'Sums'], ['Sky', 'red', 'blue', '', 'blue', '']]); assert.deepEqual(r.map(x => [x.q, x.right, x.o.length]), [['2 + 2', [1], 3], ['Sky', [1], 2]]); assert.equal(r[0].topic, 'Sums'); assert.deepEqual(readQuestions(''), []);
});
test('questions from Word', async () => {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', p = (l, s) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="${l}"/><w:numId w:val="1"/></w:numPr></w:pPr>${s}</w:p>`, r = (s, more = '') => `<w:r><w:rPr>${more}</w:rPr><w:t xml:space="preserve">${s}</w:t></w:r>`, lvl = (i, f) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${f}"/><w:lvlText w:val="%${i + 1}."/></w:lvl>`, enc = s => new TextEncoder().encode(s);
  const z = await makeZip([{ name: 'word/document.xml', data: enc(`<w:document ${W}><w:body>${p(0, r('H') + r('2', '<w:vertAlign w:val="subscript"/>') + r('O is ') + r('wet', '<w:u w:val="single"/>'))}${p(1, r('yes*'))}${p(1, r('no'))}${p(0, r('Next'))}${p(1, r('a'))}${p(1, r('b'))}</w:body></w:document>`) }, { name: 'word/numbering.xml', data: enc(`<w:numbering ${W}><w:abstractNum w:abstractNumId="0">${lvl(0, 'decimal')}${lvl(1, 'upperLetter')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`) }]);
  const d = await readWord(new Uint8Array(await z.arrayBuffer())), l = takePictures(readQuestions(d.text)).items; assert.deepEqual(l.map(x => [x.q, x.o, x.right]), [['H_{2}O is __wet__', ['yes', 'no'], [0]], ['Next', ['a', 'b'], []]]);
});
test('raised, lowered, bold', () => { assert.equal(bare('H_2O, 10^-3, **big** and x^{10}'), 'H₂O, 10⁻³, big and x¹⁰'); assert.equal(bare('snake_case ____ gap'), 'snake_case ____ gap'); assert.deepEqual(pieces('x^2').map(p => p.k), [undefined, 'sup'].map((k, i) => (i ? k : pieces('x')[0].k))); });
test('mixed versions', () => {
  const e = fresh('mix', { vs: 4 }); addItems(e, [...Q(3), { k: 'text', q: 'Passage', n: 2 }, ...Q(2), { k: 'q', q: 'Last', o: ['x', 'y', 'z', 'None of the above'], right: [3] }, { k: 'q', q: 'Pair', o: ['x', 'y', 'Both A and B'], right: [2] }, { k: 'write', q: 'Write', pts: 5 }]); const sets = makeSets(e); assert.equal(sets.length, 4); assert.deepEqual(sets[0].flow, e.items.map(x => x.id)); assert.deepEqual(makeSets(e), sets);
  assert.notDeepEqual(sets[1].flow, sets[0].flow); const last = questions(e)[5], pair = questions(e)[6]; assert.deepEqual(loose(pair), []);
  for (const s of sets) { assert.deepEqual([...s.flow].sort(), [...sets[0].flow].sort()); assert.equal(s.os[last.id].at(-1), 3); assert.deepEqual(s.os[pair.id], [0, 1, 2]); const i = s.flow.indexOf(e.items[3].id); assert.deepEqual(s.flow.slice(i + 1, i + 3).sort(), [e.items[4].id, e.items[5].id]); keyOf(e, s).forEach((k, n) => { const q = orderOf(e, s)[n]; assert.deepEqual([...k].map(c => s.os[q.id][c.charCodeAt(0) - 65]), q.right); }); }
  lockIt(e); const was = setsOf(e), tag = tagNow(e); addItems(e, Q(1)); assert.equal(setsOf(e), was); unlock(e); assert.equal(setsOf(e)[0].flow.length, e.items.length); assert.notEqual(tagNow(e), tag); assert.ok(tagsOf([e], e).has(tag)); assert.equal(tagNow(e), tagOf('mix#2'));
  const f = made(3); f.items[1].right = []; assert.equal(check(f).length > 0, true); assert.equal(lopsided(made(12)), null); const g = made(20); for (const q of questions(g)) q.right = [1]; assert.ok(lopsided(g)); assert.ok(fits(made(20), 'quarter')); assert.equal(fits(made(120), 'quarter'), false);
  const u = fresh('u', { vs: 2 }); addItems(u, [...Q(4), { k: 'q', q: 'T', o: ['a', 'b'], right: [0] }]); lockIt(u); for (const v of [0, 1]) assert.deepEqual(sheetOf(u, 'half', 0, false, v).q.map(r => r.length), orderOf(u, setsOf(u)[v]).map(q => q.o.length));
});
test('students and their numbers', () => {
  const e = made(5); let l = readPeople([['SCHOOL'], ['S/N', 'Name', 'Admission No', 'Class'], ['1', 'Ada Obi', 'GF/101', '2A'], ['2', 'Ben Eze', 'GF/102', '2A']]); assert.deepEqual(l.map(p => [p.name, p.no, p.group]), [['Ada Obi', 'GF/101', '2A'], ['Ben Eze', 'GF/102', '2A']]); assert.equal(addPeople(e, l), 2); assert.equal(addPeople(e, l), 0);
  l = readPeople([['Chidi Okoro', 'GF/103', '2B'], ['Ada Obi', 'GF/101', '2B']]); assert.deepEqual([l[0].no, l[0].group], ['GF/103', '2B']); assert.equal(addPeople(e, l), 1); assert.equal(e.people.length, 3); l = readPeople([['1', 'Ada Obi', 'S1'], ['2', 'Ben Eze', 'S2']]); assert.deepEqual([l[1].no, l[1].group], ['S2', '']); assert.equal(readPeople([['Ola Ade']])[0].name, 'Ola Ade');
  assert.equal(numbers(e, 3).get(e.people[0].n), '101'); assert.equal(byNumber(e, '103', 3).name, 'Chidi Okoro'); assert.equal(byNumber(e, '9?3', 3), null); assert.equal(byNumber(e, '999', 3), null); addPeople(e, [{ name: 'Same', no: 'X/101', group: '' }]); assert.equal(new Set(numbers(e, 3).values()).size, 4);
});
test('marks and results', () => {
  const e = made(4, { minus: 0.5, pts: 2, vs: 2 }); addItems(e, [{ k: 'write', q: 'W', pts: 4 }]); lockIt(e); const set = setsOf(e)[1], right = keyOf(e, set).map(k => 1 << (k.charCodeAt(0) - 65)); let m = newMark('m', { v: 1, a: pack(right), p: 1, w: 3 }); assert.deepEqual(unpack(m.a), right); let s = score(e, m); assert.equal(s.total, 11); assert.equal(s.max, 12);
  m = newMark('n', { v: 1, a: pack([right[0], right[1] === 1 ? 2 : 1, 0, 15]), p: 2, w: null }); s = score(e, m); assert.equal(s.total, 1); const q = orderOf(e, set)[1]; q.count = 'all'; assert.equal(score(e, m).total, 3.5); q.count = 'none'; assert.equal(score(e, m).max, 10); q.count = ''; assert.equal(score(e, newMark('z', { a: pack([0, 0, 0, 0]) })).total, 0);
  assert.deepEqual(readKey('1. A 2) b C-D'), [0, 1, 2, -1, 3]); assert.deepEqual(readKey('ABCD'), [0, 1, 2, 3]); assert.equal(readKey('AX'), null); assert.deepEqual(readTyped('AC', 3), [1, 4, 0]); assert.equal(readTyped('ABCD', 3), null);
  assert.deepEqual(readGrades('70 A, 50-69 B\n0 F'), [[70, 'A'], [50, 'B'], [0, 'F']]); assert.equal(gradeOf({ grades: [[70, 'A'], [0, 'F']] }, 69.96), 'A');
  const x = made(10); lockIt(x); addPeople(x, Array.from({ length: 21 }, (_, i) => ({ name: 'S' + i, no: '', group: '' }))); const key = keyOf(x, setsOf(x)[0]).map(k => 1 << (k.charCodeAt(0) - 65)); x.people.slice(0, 20).forEach((p, i) => takeMark(x, newMark('k' + i, { p: p.n, a: pack(key.map((k, n) => (n === 0 ? (i > 9 ? 4 : 1) : n * 2 < i + 1 ? k : 0))) }))); const r = results(x); assert.equal(r.length, 20); assert.equal(absent(x).length, 1); const sum = summary(r); assert.ok(sum.low < sum.mean && sum.mean < sum.high); assert.equal(spread(r).reduce((a, b) => a + b, 0), 20); assert.ok(analyse(x, r).some(a => a.flag)); assert.deepEqual(topics(x, r), []);
  assert.equal(takeMark(x, newMark('new', { p: x.people[0].n, a: pack(key) })) === 'full', false); assert.equal(x.marks.length, 20); assert.equal(open(x, newMark('q', { p: 0 })), 'who'); assert.equal(open(x, newMark('q', { p: 1, doubt: [2] })), 'doubt'); assert.equal(open(x, newMark('q', { p: 1, doubt: [2], seen: true })), '');
});
test('backup, repair and copies', () => {
  let n = 0; const e = example('ex', () => 'i' + ++n, 1e12), all = JSON.parse(JSON.stringify(e)); assert.deepEqual(clean(structuredClone(all)), all); assert.ok(results(e).length > 5); assert.equal(written(e).length, 1); const b = readBackup({ app: 'exam-maker', docs: [all], pictures: { ab: 'data:image/png;base64,AAAA', bad: 'http://x' } }); assert.equal(b.docs.length, 1); assert.deepEqual(Object.keys(b.pictures), ['ab']); assert.equal(readBackup({ app: 'other', docs: [] }), null);
  const j = clean({ id: 'x', items: [{ k: 'q', id: 1, q: 5, o: 'no', right: [99] }, null], marks: [{ a: '???' }], people: 7, lock: { sets: [{ flow: ['zz'] }] }, vs: 99 }); assert.ok(j === null || (Array.isArray(j.items) && Array.isArray(j.marks) && j.vs <= 6)); const c = copyOf(e, 'c2', 'Copy', 5); assert.deepEqual([c.marks.length, c.lock, c.items.length], [0, null, e.items.length]);
  const s = sorted(e).map(p => p.name); assert.equal(s.length, e.people.length);
});
test('words, and everything saved for offline use', () => {
  const w = at('words.js'), code = at('app.js') + at('index.html') + at('sheet.js') + at('starters.js'), keys = [...w.matchAll(/(?:^|[ {])([a-zA-Z]\w*): ['"`]/gm)].map(m => m[1]), kinds = [...new Set([...code.matchAll(/t\('(\w+_)' \+/g)].map(m => m[1]))], made = k => kinds.some(x => k.startsWith(x)) || ['who', 'doubt', 'code', 'none'].includes(k);
  assert.equal(new Set(keys).size, keys.length, keys.filter((k, i) => keys.indexOf(k) !== i).join()); assert.deepEqual(keys.filter(k => !made(k) && !new RegExp(`['"\`]${k}['"\`]`).test(code + at('logic.js'))), []);
  for (const m of [...code.matchAll(/\bt\('(\w+)'[,)]/g), ...code.matchAll(/data-(?:t|label|hint)="(\w+)"/g)].map(m => m[1])) assert.ok(keys.includes(m), `missing word: ${m}`); for (const x of kinds) assert.ok(keys.some(k => k.startsWith(x)), x);
  for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(at('sw.js').includes(`'${f}'`), f); for (const f of readdirSync(new URL('vendor', import.meta.url))) if (f.endsWith('.js')) assert.ok(at('sw.js').includes(f), f); assert.equal(t('nope'), 'nope');
});
