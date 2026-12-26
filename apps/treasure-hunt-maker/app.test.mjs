import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KINDS, SECRETS, clean, norm, sumOf, sequence, answersOf, optionsOf, secret, sign, keyOf, check, dataOf, newCode, readLines } from './logic.js';
import { play, WORDS } from './play.js';
import { playerFile } from './page.js';
import { HUNTS, huntOf } from './starters.js';
import { t } from './words.js';
const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'); let n = 0; const id = () => 's' + ++n, made = x => clean(huntOf(x, t(x.k), id)), step = (kind, answer) => ({ id: 'a', kind, answer, code: 'AC34' });

test('answers are read as people type them', () => {
  assert.equal(norm('The  Piano!'), 'piano'); assert.equal(norm('Émile Zola'), 'emilezola'); assert.equal(norm('a'), 'a'); assert.equal(norm('Ọ̀ṣun'), 'osun'); assert.equal(sequence('up up right down', 'arrows'), 'UURD'); assert.equal(sequence('UURD', 'arrows'), 'UURD'); assert.equal(sequence('↑↑→ 2x left', 'arrows'), ''); assert.equal(sequence('2up, right', 'arrows'), 'UUR'); assert.equal(sequence('red, Blue - green', 'colors'), 'RBG'); assert.equal(sequence('red pink', 'colors'), '');
  assert.deepEqual(answersOf(step('digits', '20:45')), ['2045']); assert.deepEqual(answersOf(step('digits', 'ten')), []); assert.deepEqual(answersOf(step('word', 'piano | grand piano')), ['piano', 'grand piano']); assert.deepEqual(answersOf(step('pick', 'one')), []); assert.deepEqual(answersOf(step('card', '')), ['AC34']); const p = { id: 'q1', kind: 'pick', answer: 'yes\nno\nperhaps\nno' }; assert.deepEqual([...optionsOf(p)].sort(), ['no', 'perhaps', 'yes']); assert.deepEqual(optionsOf(p), optionsOf(p)); assert.equal(sumOf('The PIANO', 'x'), sumOf('piano', 'x')); assert.notEqual(sumOf('piano', 'x'), sumOf('piano', 'y'));
});

test('secret writing and its keys fit together', () => {
  assert.equal(secret('Look é z', 'shift').text, 'ORRN H C'); assert.equal(secret('Abc z', 'numbers').text, '1-2-3   26'); assert.equal(secret('abc', 'back').text, 'cba'); assert.equal(secret('SOS', 'morse').text, '· · ·'.replace(/ /g, '') + '   –––   ···'); assert.equal(new Set([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(sign)).size, 26); for (const how of ['shift', 'numbers', 'morse']) for (const [a, b] of keyOf(how)) assert.equal(secret(b, how).text, a); for (const [a, b] of keyOf('signs')) assert.equal(secret(b, 'signs').words[0][0], a); assert.equal(keyOf('shift').length, 26);
});

test('ready-made hunts are complete, and gaps are found', () => {
  for (const x of HUNTS) { const h = made(x), c = check(h); if (x.k === 'x_outside') { assert.ok(c.some(q => q[1] === 'c_brackets')); assert.ok(c.some(q => q[2])); } else assert.deepEqual(c, [], x.k); assert.equal(new Set(h.steps.map(s => s.code)).size, h.steps.length); }
  const h = clean({ id: 'h', type: 'hunt', name: 'x', steps: [{ id: 'a', kind: 'word', clue: 'Is it the piano?', answer: 'piano' }, { id: 'b', kind: 'arrows', answer: 'jump' }, { id: 'c', kind: 'card', clue: 'k', place: 'Bed' }, { id: 'd', kind: 'card', clue: 'k', place: 'bed' }] }), k = check(h).map(c => c[0] + c[1]); for (const w of ['1c_inClue', '2c_noClue', '2c_noOrder', '4c_samePlace', '1c_noHint', '0c_noEnding']) assert.ok(k.includes(w), w); assert.equal(clean({ ...h, steps: [h.steps[0], { ...h.steps[1], code: h.steps[0].code }] }).steps[1].code === h.steps[0].code, false); assert.match(newCode(), /^[A-Z0-9]{4}$/);
  assert.deepEqual(readLines('1. Legs of a spider? | 8 | more\nBig animal = whale / blue whale', false).map(s => [s.kind, s.answer, s.hints.length]), [['digits', '8', 1], ['word', 'whale | blue whale', 0]]); assert.equal(readLines('It is cold | Fridge', true)[0].place, 'Fridge');
});

test('the players’ file is complete in itself and shows no answers', () => {
  const h = made(HUNTS[1]); h.name = 'A </script><b>'; const f = playerFile(h, () => '', t); assert.equal(f.match(/<script>/g).length, 1); assert.equal(f.match(/<\/script>/g).length, 1); for (const w of ['2045', 'BEHIND', 'grand piano', 'right down']) assert.ok(!f.includes(w), w); assert.ok(f.includes('ORRN')); assert.ok(!/https?:\/\//.test(f.replace('http://www.w3.org/2000/svg', ''))); const code = play.toString(); for (const w of ['norm(', ' sumOf(', ' t(', 'LOOK', 'WORDS']) assert.ok(!code.includes(w), w); for (const m of code.matchAll(/say\('(\w+)'/g)) if (m[1] !== 'c_') assert.ok(WORDS.includes(m[1]), m[1]); const d = dataOf(h, () => ''); assert.equal(d.steps[2].len, 4); assert.equal(d.steps[4].opts.length, 3); assert.equal(JSON.stringify(d).includes('"answer"'), false);
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'logic.js', 'play.js', 'page.js', 'sheet.js', 'starters.js', 'desk.js', 'photos.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', ...WORDS, ...KINDS.map(k => 'k_' + k), ...SECRETS.map(k => 'w_' + k), ...pre('tab_', ['play', 'hunts', 'edit', 'more']), ...pre('a_', ['digits', 'word', 'pick', 'arrows', 'colors']), ...pre('sheet_', ['cards', 'places', 'list', 'keys']), ...pre('where_', ['answer', 'place']), ...pre('c_', ['noSteps', 'noClue', 'noAnswer', 'noPick', 'noOrder', 'brackets', 'inClue', 'noPlace', 'samePlace', 'noHint', 'noEnding'])]; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
