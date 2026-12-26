import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LANGS, MARKS, SIGNS } from './langs.js';
import { langOf, board, upper, keyAt, before, withMark, stampOn, turns, nextLetter, bare, uniform, simple, learned, wordsIn, wordAt, suggest, count, clean } from './logic.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'), L = id => langOf(id), { acute: A, grave: G, dot: D, macron: M } = MARKS;

test('every language is complete: single letters, no key twice, capitals, known marks', () => {
  assert.equal(new Set(LANGS.map(l => l.id)).size, LANGS.length); assert.ok(LANGS.length > 60);
  for (const l of LANGS) {
    const b = board(l), keys = [...b.extra, ...b.rows.flat()].map(x => x[0]); assert.ok(keys.length, l.id); assert.equal(new Set(b.extra.map(x => x[0])).size, b.extra.length, l.id); assert.ok(b.marks.every(m => m[1]), l.id); assert.equal(b.digits.length % 10, 0);
    for (const k of keys) { assert.equal(k, k.normalize('NFC')); assert.equal(count(k).signs, k === 'لا' ? 2 : 1, l.id + k); if (/\p{Ll}/u.test(k) && l.id !== 'ka') assert.notEqual(upper(k, l), k, l.id + k); }
    if (l.rows) assert.deepEqual(l.rows.map(r => r.split(' ').length <= 12), [true, true, true]);
  }
  assert.equal(L('ar').rows.flatMap(r => r.split(' ')).length, 33); assert.equal(L('ru').rows.flatMap(r => r.split(' ')).filter(c => /\p{L}/u.test(c)).length, 32); assert.equal(L('uk').rows.flatMap(r => r.split(' ')).filter(c => /\p{L}/u.test(c)).length, 32); assert.equal(L('ka').grid.split(' ').length, 33); assert.equal(L('fa').grid.split(' ').length, 32); assert.equal(L('el').rows.flatMap(r => r.split(' ')).filter(c => /\p{L}/u.test(c)).length, 25); assert.equal(L('hy').grid.split(' ').length, 39); assert.equal(L('he').rows.flatMap(r => r.split(' ')).filter(c => /\p{L}/u.test(c)).length, 27);
  for (const list of Object.values(SIGNS)) assert.equal(new Set(list.map(x => x[0])).size, list.length);
});
test('capitals', () => { assert.equal(upper('ẹ́', L('yo')), 'Ẹ́'); assert.equal(upper('i', L('tr')), 'İ'); assert.equal(upper('ı', L('tr')), 'I'); assert.equal(upper('ß', L('de')), 'ẞ'); assert.equal(upper('ɓ', L('ha')), 'Ɓ'); assert.equal(upper('ა', L('ka')), 'ა'); assert.equal(upper('ŉ', L('af')), 'ʼN'); });
test('marks: one tone takes the place of another, the dot stays, twice takes it off', () => {
  const y = L('yo'); assert.equal(stampOn('ẹ', A, y), 'ẹ́'); assert.equal(stampOn('ẹ́', G, y), 'ẹ̀'); assert.equal(stampOn('ẹ̀', G, y), 'ẹ'); assert.equal(stampOn('ó', D, y), 'ọ́'); assert.equal(stampOn('n', M, y), 'n̄'); assert.equal(stampOn('3', A, y), '3'); assert.equal(stampOn('ê', A, L('vi')), 'ế'); assert.equal(stampOn('ế', MARKS.tilde, L('vi')), 'ễ'); assert.equal(stampOn('ễ', D, L('vi')), 'ệ̃'.normalize('NFC')); assert.equal(stampOn('é', G, L('wo')), 'è'); assert.equal(withMark('a', '\u0304'), 'ā'); assert.equal(stampOn('ü', A, L('pin')), 'ǘ');
});
test('the letter before the cursor, whole with its marks', () => { assert.deepEqual(before('Ọlẹ̀', 5), [2, 'ẹ̀']); assert.deepEqual(before('ab', 0), [0, '']); assert.deepEqual(before('a😀', 3), [1, '😀']); assert.deepEqual(before('x\n', 2), [1, '\n']); });
test('changing the last letter goes round its family', () => {
  const y = L('yo'); let s = 'o'; const seen = []; for (let i = 0; i < 6; i++) { const n = nextLetter(s, s.length, y); s = s.slice(0, n.from) + n.letter; seen.push(s); } assert.deepEqual(seen, ['ọ', 'ó', 'ò', 'ọ́', 'ọ̀', 'o']);
  assert.equal(nextLetter('S', 1, y).letter, 'Ṣ'); assert.equal(nextLetter('k', 1, y), null); assert.equal(nextLetter('', 0, y), null); assert.equal(nextLetter('B', 1, L('ha')).letter, 'Ɓ'); assert.deepEqual(turns('e', L('ee')), ['e', 'ɛ', 'ẽ', 'ɛ̃']); assert.deepEqual(turns('ለ', L('am')), ['ለ', 'ሉ', 'ሊ', 'ላ', 'ሌ', 'ል', 'ሎ']); assert.ok(turns('ሚ', L('am')).includes('ም')); assert.deepEqual(turns('።', L('am')), []); assert.deepEqual(turns('', y), []);
  for (const c of L('am').families.split(' ')) assert.equal(turns(c, L('am'))[0], c, c);
});
test('other scripts by the place of the key', () => { assert.equal(keyAt(L('ru'), 'KeyQ', false), 'й'); assert.equal(keyAt(L('ru'), 'KeyQ', true), 'Й'); assert.equal(keyAt(L('ru'), 'Backquote', false), 'ё'); assert.equal(keyAt(L('ar'), 'KeyB', false), 'لا'); assert.equal(keyAt(L('ar'), 'Slash', false), 'ظ'); assert.equal(keyAt(L('he'), 'Comma', false), 'ת'); assert.equal(keyAt(L('el'), 'KeyW', false), 'ς'); assert.equal(keyAt(L('uk'), 'KeyS', false), 'і'); assert.equal(keyAt(L('el'), 'BracketLeft', false), ''); assert.equal(keyAt(L('yo'), 'KeyA', false), ''); assert.equal(keyAt(L('ru'), 'Digit1', false), ''); });
test('plain letters, and one way of writing', () => {
  assert.equal(simple('Ẹ̀kọ́ ọ̀fẹ́, Ɗan ƙasa, Straße, œuvre, Łódź'), 'Eko ofe, Dan kasa, Strasse, oeuvre, Lodz'); assert.equal(simple('привет й हिन्दी'), 'привет й हिन्दी'); assert.equal(bare('Ŋɔ'), 'No');
  assert.equal(uniform('E\u0329ko\u0329\u0301', L('yo')), 'Ẹkọ́'); assert.equal(uniform('o\u0301\u0323', L('yo')), 'ọ́'); assert.equal(uniform('o\u0331', L('fr')), 'o̱'.normalize('NFC')); assert.equal(uniform('e\u0301', L('fr')), 'é');
});
test('words are learned and offered', () => {
  const text = 'Ọmọ Yorùbá kan ń kọ́ ẹ̀kọ́. Yorùbá dára, YORÙBÁ. The pen'; assert.deepEqual([...wordsIn(text).keys()], ['Ọmọ', 'Yorùbá', 'kọ́', 'ẹ̀kọ́', 'dára', 'yorùbá']); const { list, fresh } = learned([], text); assert.ok(fresh >= 5); assert.equal(list[0][0], 'Yorùbá');
  assert.deepEqual(suggest(list, 'yor').slice(0, 1), ['Yorùbá']); assert.deepEqual(suggest(list, 'Eko'), ['Ẹ̀kọ́']); assert.deepEqual(suggest(list, 'EKO'), ['Ẹ̀KỌ́']); assert.deepEqual(suggest(list, 'o'), []); assert.deepEqual(suggest(list, 'omọ'), ['Ọmọ']); assert.equal(learned(list, text).fresh, 0); assert.deepEqual(wordAt('Mo ń kọ́', 8), [5, 'kọ́'.normalize('NFC')].map((x, i) => (i ? 'kọ́' : x))); assert.deepEqual(wordAt('a ', 2), [2, '']);
});
test('records are cleaned', () => { const me = clean({ type: 'me', id: 'me', lang: 'zz', changer: 'x', large: 9, own: ['a', '', 5], last: ['yo', 'q'] }); assert.equal(me.lang, 'yo'); assert.equal(me.changer, '`'); assert.deepEqual(me.own, ['a', '5']); assert.deepEqual(me.last, ['yo']); assert.equal(me.learn, true); assert.equal(clean({ type: 'me', changer: '' }).changer, ''); assert.deepEqual(clean({ type: 'words', lang: 'ig', list: [['ọ', '2'], 5, [], ['ụ']] }), { id: 'w-ig', type: 'words', lang: 'ig', list: [['ọ', 2], ['ụ', 1]] }); assert.deepEqual(count('Ọ̀ṣun ń'), { signs: 6, words: 2 }); });
test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'langs.js', 'desk.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', ...pre('tab_', ['write', 'mine', 'help']), ...pre('at_', ['africa', 'europe', 'other', 'script']), ...pre('m_', Object.keys(MARKS)), ...pre('g_', Object.keys(SIGNS)), ...pre('z_', ['s', 'm', 'l', 'x']), ...pre('c_', ['back', 'slash', 'hash', 'tilde', 'none'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
