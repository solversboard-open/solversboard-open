import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pieces, readScript, countWords, seconds, speedFor, readMinutes, clock, pace, jump, anchor, place, makeEar, newScript, clean, readBackup, nameOf, fileName } from './script.js';
import { pickFormat, addWebmDuration } from './camera.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), words = s => countWords(readScript(s));

test('a script is read line by line', () => {
  assert.deepEqual(readScript('\n# Hello\r\n\r\n\r\nOne **two** [wait] *three*\n\n').map(b => b.t), ['head', 'gap', 'line']); assert.deepEqual(pieces('One **two** [wait] *three*'), [{ text: 'One ' }, { text: 'two', strong: true }, { text: ' ' }, { text: '[wait]', note: true }, { text: ' ' }, { text: 'three', strong: true }]);
  assert.deepEqual(pieces('2 * 3 * 4 and #1'), [{ text: '2 * 3 * 4 and #1' }]); assert.deepEqual(readScript('#hashtag')[0].t, 'line'); assert.deepEqual(readScript(' \n '), []);
});
test('only words that are said are counted', () => {
  assert.equal(words('# A title\nOne two [a note here] three'), 3); assert.equal(words("Don't stop. It’s well-known"), 4); assert.equal(words('Ọlá ń lọ sí ọjà'), 5); assert.ok(words('今天天气很好') >= 2); assert.equal(words('5 apples cost 3.50'), 4); assert.equal(words('a **bold** move'), 3); assert.equal(words('— … !'), 0); assert.equal(words("- one\n'two' three"), 3);
});
test('time and speed', () => {
  assert.equal(seconds(260, 130), 120); assert.deepEqual(speedFor(300, 2), { speed: 150, ok: true }); assert.deepEqual(speedFor(3000, 2), { speed: 400, ok: false }); assert.deepEqual(speedFor(10, 5), { speed: 40, ok: false }); near(pace(1200, 260, 130), 10); for (const [s, v] of [['3', 3], ['3:30', 3.5], ['1.5', 1.5], ['0,5', 0.5]]) near(readMinutes(s), v); for (const s of ['', 'x', '0', '-1']) assert.equal(readMinutes(s), null); assert.equal(clock(3723), '1:02:03'); assert.equal(clock(59.6), '1:00');
});
test('jumping and keeping the place', () => {
  const tops = [0, 100, 250, 400]; assert.equal(jump(tops, 0, 1), 100); assert.equal(jump(tops, 130, -1), 100); assert.equal(jump(tops, 101, -1), 0); assert.equal(jump(tops, 0, -1), 0); assert.equal(jump(tops, 420, 1), null); const a = anchor(tops, 500, 175); assert.deepEqual(a, { i: 1, part: 0.5 }); assert.equal(place([0, 200, 500, 800], 1000, a), 350); assert.equal(place(tops, 500, anchor(tops, 500, 500)), 500);
});
test('the ear hears speech over noise, in quiet and loud rooms', () => {
  for (const room of [0.0005, 0.004, 0.015]) { const ear = makeEar(), heard = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 60 * 40; i++) { const s = i / 60, talk = s % 8 > 3, level = room * (0.8 + 0.4 * rnd()) + (talk && rnd() > 0.25 ? 0.05 + 0.08 * rnd() : 0); heard.push([s, talk, ear.feed(level, 1 / 60)]); }
    const later = heard.filter(h => h[0] > 8), talk = later.filter(h => h[1] && h[0] % 8 > 3.2), quiet = later.filter(h => !h[1] && h[0] % 8 > 0.9); assert.ok(talk.filter(h => h[2]).length / talk.length > 0.98, `speech in room ${room}`); assert.ok(quiet.filter(h => h[2]).length / quiet.length < 0.02, `silence in room ${room}`); }
});
test('saved scripts and backups', () => {
  const d = { ...newScript('a'), text: '# Hi **there**\nline', speed: 9999 }; assert.equal(clean(d).speed, 400); assert.equal(clean({ id: 5, text: '' }), null); assert.equal(nameOf(d, 'none'), 'Hi **there**'); assert.equal(nameOf(newScript('b'), 'none'), 'none'); assert.equal(readBackup(JSON.stringify({ app: 'teleprompter', scripts: [d, null, { id: 'x' }] })).length, 1); assert.equal(readBackup('{}'), null); assert.equal(readBackup('nope'), null); assert.equal(fileName('a/b: c?', 'txt'), 'a b c.txt');
});
test('recordings', () => {
  assert.equal(pickFormat(() => true).ext, 'mp4'); assert.equal(pickFormat(s => s.includes('webm')).ext, 'webm'); assert.equal(pickFormat(() => false), null);
  const head = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x80, 0x18, 0x53, 0x80, 0x67, 0x01, 255, 255, 255, 255, 255, 255, 255, 0x15, 0x49, 0xa9, 0x66, 0x87, 0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40, 9, 9]), out = addWebmDuration(head, 4000), at = out.findIndex((v, i) => v === 0x44 && out[i + 1] === 0x89); assert.equal(new DataView(out.buffer).getFloat64(at + 3), 4000); assert.deepEqual([...out.slice(-2)], [9, 9]); assert.equal(addWebmDuration(new Uint8Array(40), 5), null);
});
test('every word used exists once, and every module is saved for offline use', () => {
  const js = here('app.js'), keys = [...here('index.html').matchAll(/data-(?:t|label)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'(?= *[,)])/g)].map(m => m[1]).concat([...js.matchAll(/\? '(\w+)' : '(\w+)'(?=[,)])/g)].flatMap(m => [m[1], m[2]]).filter(k => /^(noteWord|strongWord|tooFast|tooSlow|noDevice|noCamera)$/.test(k)), ['helpSection', 'helpNote', 'helpStrong']); const known = new Set([...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1])); for (const k of keys) assert.ok(known.has(k), k); for (const m of here('index.html').matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(!t(m[1]).includes('{'), `${m[1]} needs a number`);
  const all = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]); assert.equal(new Set(all).size, all.length, 'a word key is used twice'); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) assert.ok(sw.includes(`'${f}'`), f);
});
