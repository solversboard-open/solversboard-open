import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { keepList, sentenceCase, titleCase, swapCase, codeCase, accents, STEPS, FIRST, cleanUp, joinLines, dedupe, tally, sortLines, wrapLines, signs, joinWith, splitAt, filterLines, replaceAll, findAll, words, sentences, count, seconds, mostUsed, sms, tweet, readBytes } from './logic.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), eq = assert.equal, same = assert.deepEqual;
test('sentence case', () => {
  eq(sentenceCase('HELLO WORLD. I AM ADA. DR. OBI LIVES IN LAGOS! what?', keepList('Lagos, Ada')), 'Hello world. I am Ada. Dr. Obi lives in Lagos! What?'); eq(sentenceCase("the NASA team met Mr. Bello at 5 p.m. today. i think i'm ok. see www.Example.com or me@Mail.com"), "The NASA team met Mr. Bello at 5 p.m. today. I think I'm ok. See www.Example.com or me@Mail.com"); eq(sentenceCase('My Trip To Paris'), 'My trip to paris'); eq(sentenceCase('- one\n- two\nẹ kú. ṣé?'), '- One\n- Two\nẸ kú. Ṣé?'); eq(sentenceCase('THE NEW YORK OFFICE', keepList('New York')), 'The New York office');
});
test('title case, swap and styles for programmers', () => {
  eq(titleCase('the lord of the rings: a tale of two cities'), 'The Lord of the Rings: A Tale of Two Cities'); eq(titleCase('THE STATE OF THE NATION', false), 'The State Of The Nation'); eq(titleCase("don't use iPhone or NASA"), "Don't Use iPhone or NASA"); eq(titleCase('a day in lagos', true, keepList('LAGOS')), 'A Day in LAGOS'); eq(swapCase('aBç ß1'), 'AbÇ SS1');
  same(['camel', 'pascal', 'snake', 'kebab', 'constant'].map(k => codeCase("User's first-name XMLFile", k)), ['usersFirstNameXmlFile', 'UsersFirstNameXmlFile', 'users_first_name_xml_file', 'users-first-name-xml-file', 'USERS_FIRST_NAME_XML_FILE']); eq(codeCase('  a b\n\nc d', 'snake'), '  a_b\n\nc_d'); eq(accents('Ṣọlá Łódź हिन्दी ɗan'), 'Sola Lodz हिन्दी dan');
});
test('cleaning', () => {
  const one = (s, k) => STEPS[k](s)[0]; same(cleanUp('  Hello\u00a0 world\u200b!\n\n\n\nBye  ', FIRST), { text: 'Hello world!\n\nBye', done: [['hidden', 1], ['spaces', 3], ['edges', 2], ['blank', 1]] }); eq(one('Hello ,world . Ok ; fine :) 3.5 x,y a@b.c,d http://a.b,c .5', 'punct'), 'Hello, world. Ok; fine :) 3.5 x, y a@b.c,d http://a.b,c .5');
  eq(one('<p>Hi <b>you</b> &amp; me&nbsp;x</p><ul><li>One<li>Two</ul><script>a<b</script> 3 < 4', 'tags'), 'Hi you & me x\n\n- One\n- Two\n\n3 < 4'); eq(one('Hi 👩‍👩‍👧 there 🇳🇬 5️⃣ ok 😀! 3# 👋🏽', 'emoji'), 'Hi there ok ! 3#'); eq(one('"It\'s" said \'he\' in \'99', 'curly'), '“It’s” said ‘he’ in ’99'); eq(one('“It’s” — ok…', 'simple'), '"It\'s" - ok...'); eq(one('- a\n2) b\n• c\n3.5 d', 'bullets'), 'a\nb\nc\n3.5 d'); eq(one('see https://a.b/c?d now www.x.y', 'links'), 'see now'); eq(one('mail a.b@c.co.uk now', 'emails'), 'mail now'); eq(one('می\u200cخواهم a\u200cb', 'hidden'), 'می\u200cخواهم ab'); eq(one('a\n \nb', 'empty'), 'a\nb');
});
test('lines cut by a PDF are joined, paragraphs and lists stay', () => {
  eq(joinLines('This is a long line of text that was cut by the PDF exam-\nple file and goes on here until the line is quite full of\nwords. It ends.\nA new paragraph starts here because the last line was short, so\nwe keep it.\n\n- item one\n- item two')[0], 'This is a long line of text that was cut by the PDF example file and goes on here until the line is quite full of words. It ends.\nA new paragraph starts here because the last line was short, so we keep it.\n\n- item one\n- item two');
});
test('duplicates', () => {
  eq(dedupe('b\na\nB \n\n\na\n').text, 'b\na\n\n\n'); eq(dedupe('b\nB', { fold: false }).removed, 0); eq(dedupe('a\nb\na', { mode: 'last' }).text, 'b\na'); eq(dedupe('a\nb\na', { mode: 'once' }).text, 'b'); eq(dedupe('a\nb\na\n\n', { mode: 'repeated' }).text, 'a\n'); eq(dedupe('a, b, a, c', { unit: 'items' }).text, 'a, b, c'); eq(dedupe('Hi you. Hi you. Bye.\n\nBye. New.', { unit: 'sentences' }).text, 'Hi you. Bye.\n\nNew.'); eq(tally('b\na\nB\n'), '2\tb\n1\ta');
});
test('sorting and changing lines', () => {
  eq(sortLines('x 10\nx 9\n\na\n', 'az'), 'a\nx 9\nx 10\n\n'); eq(sortLines('Name\nb\na', 'az', { head: true }), 'Name\na\nb'); eq(sortLines('N10\n₦1,200 a\n-5\nzz\nno 2.5', 'small'), '-5\nno 2.5\n₦1,200 a\nN10\nzz'); eq(sortLines('N10 5\n7', 'big'), '7\nN10 5'); eq(sortLines('ccc\na\nbb', 'short'), 'a\nbb\nccc'); eq(sortLines('a\nb', 'reverse'), 'b\na'); eq(sortLines('a\nb\nc', 'shuffle', { random: () => 0 }), 'b\nc\na');
  eq(wrapLines('a\n\nb', '{n}. ', ';'), '1. a;\n\n2. b;'); eq(joinWith(' a \n\nb', ', '), 'a, b'); eq(splitAt('a, b,c', ','), 'a\nb\nc'); eq(signs('\\n\\t\\\\n'), '\n\t\\n'); same(filterLines('Ab\ncd\n', 'a', true), { text: 'Ab\n', removed: 1 }); eq(filterLines('Ab\ncd', 'a', false).text, 'cd');
});
test('find and replace takes signs as they are', () => {
  same(replaceAll('Cat cat concat ṣcat', 'cat', '$&', { whole: true }), { text: '$& $& concat ṣcat', n: 2 }); eq(replaceAll('a.b axb', 'a.b', '-').text, '- axb'); eq(replaceAll('Aa', 'a', 'x', { exact: true }).text, 'Ax'); same(findAll('a-b a-b', 'a-b'), [[0, 3], [4, 7]]); same(findAll('abc', ''), []);
});
test('counting', () => {
  const n = count('Hello, world! It’s 3.5 — ok.\n\nNew e.g. this. '); same([n.words, n.sentences, n.paragraphs, n.lines], [8, 3, 2, 3]); eq(count('👨‍👩‍👧é').chars, 2); eq(count('').words, 0); same(words('“Hi,” (you) – and/or'), ['Hi', 'you', 'and', 'or']); ok(words('你好世界').length >= 2); same(sentences('Dr. Obi came. Did he? Yes... ok 3.5'), ['Dr. Obi came.', 'Did he?', 'Yes...', 'ok 3.5']); eq(seconds(480, 240), 120); same(mostUsed('The cat and the Cat, dog'), [['cat', 2], ['dog', 1]]);
});
const ok = assert.ok;
test('SMS parts and X length', () => {
  same([160, 161, 306, 307].map(k => sms('a'.repeat(k)).parts), [1, 2, 2, 3]); eq(sms('€').used, 2); same([sms('₦' + 'a'.repeat(69)).parts, sms('₦' + 'a'.repeat(70)).parts], [1, 2]); same(sms('₦5').odd, ['₦']); eq(sms('😀'.repeat(35)).parts, 1); eq(sms('').parts, 0); eq(tweet('Hi https://example.com/abcdefghijklmnopqrstuvwxyz 😀 你'), 32);
});
test('files: UTF-8, UTF-16 and old Windows letters', () => { eq(readBytes(new Uint8Array([0xef, 0xbb, 0xbf, 0x61, 13, 10, 0xc3, 0xa9])), 'a\né'); eq(readBytes(new Uint8Array([0xff, 0xfe, 0x61, 0])), 'a'); eq(readBytes(new Uint8Array([0x63, 0xe9])), 'cé'); });
test('long hostile text does not hang', () => { for (const s of ['www.', 'a@', '?', ' \n', '<li ', '"', 'a.', '- ', 'a-\n']) { const x = s.repeat(8000) + 'x', from = Date.now(); for (const f of [...Object.values(STEPS), count, sentenceCase, titleCase, tweet, sms, dedupe]) f(x); ok(Date.now() - from < 4000, JSON.stringify(s)); } });
test('every word used exists once, and every module is saved for offline use', () => {
  const list = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list), html = here('index.html'), app = here('app.js'); eq(known.size, list.length, 'a word key is used twice'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...app.matchAll(/\bt\('(\w+)'(?= *[,)])/g)]) ok(known.has(m[1]), m[1]); for (const k of Object.keys(STEPS)) ok(app.includes(`['${k}', 's`), k);
  same(list.filter(k => !new RegExp(`['"]${k}['"]|\\b${k}: s`).test(html + app)), []); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) ok(sw.includes(`'${f}'`), f);
});
