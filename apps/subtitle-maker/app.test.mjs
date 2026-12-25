import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readTime, stamp, clock, decode, mend, readSubs, wrap, cut, pieces, width, plain, toSrt, toVtt, toLrc, toText, stretches, cue, move, stretch, respeed, near, at, split, join, add, pair, problems, fix, unroll, replace, CLEAN, newWork, clean, readBackup, fileName, baseName, MOST } from './logic.js';
import { voices, places, spread, guess, snap, meter } from './voice.js';
import { parts } from './paint.js';
import { example } from './starters.js';
import { t, knows } from './words.js';
const here = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, here), 'utf8');

test('times are read and written', () => {
  for (const [s, v] of [['1:02:03,450', 3723450], ['1:02.5', 62500], ['62.5', 62500], ['0:00.05', 50], ['7', 7000], ['1,25', 1250]]) assert.equal(readTime(s), v, s); for (const s of ['', 'abc', '1:2:3:4', '-3', '99:00:00']) assert.equal(readTime(s), null, s);
  assert.equal(stamp(3723450), '01:02:03,450'); assert.equal(stamp(3723450, '.'), '01:02:03.450'); assert.equal(clock(62559), '1:02.55'); assert.equal(clock(3723450, 0), '1:02:03'); assert.equal(readTime(clock(83210)), 83210);
});
test('srt files, also untidy ones', () => {
  const s = '\ufeff1\r\n00:00:01,000 --> 00:00:02,500\r\n{\\an8}<i>Hello</i>\r\nyou\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n1984\r\n\r\n3\r\n0:0:5,0 -> 0:0:6,5\r\n<font color="red">A</font> & B\r\n', r = readSubs(s.slice(1));
  assert.equal(r.kind, 'srt'); assert.deepEqual(r.cues.map(c => [c.from, c.to, c.text, c.top]), [[1000, 2500, '<i>Hello</i>\nyou', true], [3000, 4000, '1984', false], [5000, 6500, 'A & B', false]]); assert.ok(r.lost);
  assert.deepEqual(readSubs('00:01.000 --> 00:02.000\nno number\n00:03.000 --> 00:04.000\nno empty row').cues.map(c => c.text), ['no number', 'no empty row']); assert.equal(readSubs('Just some words.\nAnd more.'), null);
  assert.equal(readSubs('1\n00:00:01,000 --> 00:00:02,000\n<i>open').cues[0].text, '<i>open</i>');
});
test('vtt, ass, sbv, lrc and picture numbers', () => {
  const v = readSubs('WEBVTT - film\n\nNOTE hidden\n\nSTYLE\n::cue{color:red}\n\nfirst\n00:01.000 --> 00:02.000 line:10% align:start\n<v Ada>Tea &amp; bread</v>\n\n00:00:03.000 --> 00:00:04.000\n<c.yellow>Second<00:00:03.500> part</c>\n'); assert.deepEqual(v.cues.map(c => [c.from, c.text, c.top]), [[1000, 'Ada: Tea & bread', true], [3000, 'Second part', false]]);
  const a = readSubs('[Script Info]\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:05.00,0:00:06.00,D,,0,0,0,,later\nDialogue: 0,0:00:01.50,0:00:02.75,D,,0,0,0,,{\\an8\\i1}Hello, you{\\i0}\\Nthere'); assert.deepEqual(a.cues.map(c => [c.from, c.to, c.text, c.top]), [[1500, 2750, '<i>Hello, you</i>\nthere', true], [5000, 6000, 'later', false]]);
  assert.deepEqual(readSubs('0:00:01.000,0:00:02.500\nHi\nthere\n\n0:00:03.000,0:00:04.000\nBye').cues.map(c => [c.from, c.to, c.text]), [[1000, 2500, 'Hi\nthere'], [3000, 4000, 'Bye']]);
  const l = readSubs('[ti:Song]\n[00:10.00]One\n[00:12.50][00:20.00]Two\n[00:15.00]\n').cues; assert.deepEqual(l.map(c => [c.from, c.to, c.text]), [[10000, 12500, 'One'], [12500, 15000, 'Two'], [20000, 25000, 'Two']]);
  const m = readSubs('{1}{1}25\n{25}{75}Hello|{y:i}you\n{100}{150}Bye'); assert.equal(m.fps, 25); assert.deepEqual(m.cues.map(c => [c.from, c.to]), [[1000, 3000], [4000, 6000]]); assert.equal(plain(m.cues[0].text), 'Hello\nyou');
});
test('old and broken letters', () => {
  const as = (s, code) => { const d = new TextDecoder(code), m = new Map(); for (let i = 0; i < 256; i++) m.set(d.decode(Uint8Array.of(i)), i); return Uint8Array.from([...s], c => m.get(c)); };
  for (const [s, code] of [['Привет, как дела? Сегодня хорошая погода, и мы идём домой.', 'windows-1251'], ['Καλημέρα σας, τι κάνετε σήμερα;', 'windows-1253'], ['Où est la clé ? Là-bas, près du café.', 'windows-1252'], ['Zażółć gęślą jaźń, proszę się śmiać', 'windows-1250'], ['Çok güzel bir gün, değil mi? Şimdi ışığı yakıyorum.', 'windows-1254'], ['مرحبا كيف الحال اليوم يا صديقي', 'windows-1256'], ['שלום לכולם, מה שלומכם היום', 'windows-1255']]) { const r = decode(as(s, code)); assert.equal(r.code, code); assert.equal(r.text, s); }
  assert.equal(decode(new TextEncoder().encode('naïve ẹ̀kọ́')).code, 'utf-8'); assert.equal(decode(Uint8Array.of(0xff, 0xfe, 72, 0, 105, 0)).text, 'Hi'); assert.equal(mend('cafÃ© â€“ donâ€™t\nÃcole'), 'café – don’t\nÃcole'); assert.equal(mend('Âme São'), 'Âme São');
});
test('rows and pieces', () => {
  const long = 'Good morning, everyone, and welcome to the bakery where we make fresh bread every day.'; const p = cut(long, 42); assert.ok(p.every(x => x.split('\n').length <= 2 && x.split('\n').every(r => width(r) <= 42))); assert.equal(p.join(' ').replace(/\n/g, ' '), long);
  assert.equal(wrap('- Are you coming?\n- No.'), '- Are you coming?\n- No.'); assert.equal(wrap('short\nrows'), 'short rows'); assert.equal(width('日本'), 4); assert.equal(width('<i>ab</i>'), 2);
  const s = pieces('One. Two! Is this three? ' + long + '\n\nNew part'); assert.equal(s[0], 'One. Two! Is this three?'); assert.equal(s.at(-1), 'New part'); assert.deepEqual(pieces('a b\n\nc', { byRow: true }), ['a b', 'c']);
  const jp = '今日は天気がいいから散歩しましょう公園まで歩いてそれからコーヒーを飲んで家に帰りますそして本を読みます'; assert.ok(cut(jp, 42).every(x => x.split('\n').every(r => width(r) <= 42))); assert.equal(cut(jp, 42).join('').replace(/\n/g, ''), jp);
});
test('writing goes through reading unchanged', () => {
  const l = [cue(1000, 2500, '<i>Hello</i>\nyou', { top: true }), cue(3000, 4000, 'A < B & "C"', { two: 'Deux' })]; for (const f of [toSrt, toVtt]) assert.deepEqual(readSubs(f(l)).cues.map(c => [c.from, c.to, c.text, c.top]), l.map(c => [c.from, c.to, c.text, c.top]));
  assert.equal(readSubs(toSrt(l, 'both')).cues[1].text, 'A < B & "C"\nDeux'); assert.equal(readSubs(toSrt(l, 'two')).cues.length, 1); assert.match(toLrc(l), /^\[00:01\.00\]Hello you\r\n/); assert.match(toLrc(l), /\[00:04\.00\]\r\n$/); assert.equal(toText(l), 'Hello you A < B & "C"\r\n'); assert.match(toText(l, 'one', true), /^0:01 {2}Hello you\r\n0:03/);
  assert.deepEqual(stretches([cue(0, 1000, 'a'), cue(500, 1500, 'b'), cue(3000, 4000, 'c')]), [{ from: 0, to: 500, text: 'a' }, { from: 500, to: 1000, text: 'a\nb' }, { from: 1000, to: 1500, text: 'b' }, { from: 3000, to: 4000, text: 'c' }]);
});
test('moving and stretching times', () => {
  const l = [cue(1000, 2000, 'a'), cue(3000, 4000, 'b'), cue(5000, 6000, 'c')]; assert.deepEqual(move(l, 500, (_, i) => i > 0).map(c => c.from), [1000, 3500, 5500]); assert.ok(move(l, -5000).every(c => c.from >= 0 && c.to > c.from));
  const r = stretch(l, { is: 1000, should: 2000 }, { is: 5000, should: 10000 }); assert.deepEqual(r.cues.map(c => c.from), [2000, 6000, 10000]); assert.equal(stretch(l, { is: 1000, should: 1 }, { is: 1000, should: 2 }), null); assert.equal(respeed([cue(60000, 61000, 'x')], 25, 24)[0].from, 62500);
  assert.equal(near(l, 500), -1); assert.equal(near(l, 3500), 1); assert.deepEqual(at(l, 3500).map(c => c.text), ['b']);
});
test('splitting, joining, adding, pairing', () => {
  const l = [cue(0, 4000, 'One two three, four five six', { two: 'un deux trois quatre' }), cue(5000, 6000, 'seven')]; const s = split(l, 0); assert.equal(s.length, 3); assert.equal(s[0].to, s[1].from); assert.equal(`${s[0].text} ${s[1].text}`, l[0].text); assert.equal(s[0].two + ' ' + s[1].two, l[0].two); assert.equal(split(l, 0, 3)[0].text, 'One'); assert.equal(split(l, 1), null); assert.equal(split([cue(0, 9, '<i>a b</i>')], 0)[1].text, '<i>b</i>');
  const j = join(l, 0); assert.equal(j.length, 1); assert.equal(j[0].to, 6000); assert.equal(j[0].text.replace('\n', ' '), 'One two three, four five six seven'); assert.equal(add(l, cue(4500, 4900, 'x')).i, 1);
  const p = pair(l, [cue(100, 3000, 'A'), cue(3100, 3900, 'B'), cue(9000, 9900, 'C')]); assert.equal(p.cues[0].two, 'A\nB'); assert.equal(p.left, 1);
});
test('problems are found and repaired without losing a word', () => {
  const l = example(), found = new Set(problems(l).map(p => p.kind)); for (const k of ['over', 'fast', 'wide', 'short']) assert.ok(found.has(k), k); const f = fix(l), words = x => x.map(c => plain(c.text)).join(' ').replace(/\s+/g, ' '); assert.equal(words(f), words(l)); const left = problems(f).map(p => p.kind); assert.ok(!left.includes('over') && !left.includes('wide') && !left.includes('back')); assert.ok(left.length < problems(l).length);
  const roll = [cue(0, 2000, 'so today we go'), cue(2000, 2010, 'so today we go'), cue(2010, 4000, 'so today we go\nto the market'), cue(4000, 6000, 'to the market\nand buy bread')]; assert.deepEqual(unroll(roll).map(c => c.text), ['so today we go', 'to the market', 'and buy bread']);
  assert.deepEqual(fix([cue(5000, 4000, 'back'), cue(1000, 2000, ' '), cue(100, 900, 'x')]).map(c => c.text), ['x', 'back']); const same = fix([cue(1000, 3000, 'a'), cue(1000, 3000, 'b')]); assert.equal(same.length, 1); assert.equal(same[0].text, 'a\nb');
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 60; k++) { const m = Array.from({ length: 12 }, () => { const a = rnd() * 30000; return cue(a, a + rnd() * 5000 - 300, Array.from({ length: 1 + Math.floor(rnd() * 24) }, () => 'word'.slice(0, 1 + Math.floor(rnd() * 4))).join(' ')); }), n = fix(m); assert.ok(n.every((c, i) => c.to > c.from && c.from >= 0 && (!i || c.from >= n[i - 1].from)), 'in order'); assert.ok(!problems(n).some(p => ['over', 'back', 'empty'].includes(p.kind)), JSON.stringify(n)); assert.equal(words(n).length, words(m.slice().sort((a, b) => a.from - b.from)).length); }
});
test('cleaning and replacing', () => {
  const l = [cue(0, 1, '[door opens]'), cue(1, 2, '- (sighs) Well.\n- JOHN: No [laughs]'), cue(2, 3, 'Ada Obi: Hello'), cue(3, 4, 'Time: 5:30')]; assert.deepEqual(CLEAN.sounds(l).map(c => c.text), ['- Well.\n- JOHN: No', 'Ada Obi: Hello', 'Time: 5:30']); const n = CLEAN.names(l).map(c => c.text); assert.equal(n[1], '- (sighs) Well.\n- No [laughs]'); assert.equal(n[2], 'Hello'); assert.equal(CLEAN.looks([cue(0, 1, '<b>x</b>')])[0].text, 'x'); assert.equal(CLEAN.ends([cue(0, 1, 'Well...yes ,no 1,000')])[0].text, 'Well…yes, no 1,000');
  assert.equal(replace(l, 'no', 'yes', { whole: true }).n, 1); assert.equal(replace([cue(0, 1, 'a.b axb')], 'a.b', '$&').cues[0].text, '$& axb'); assert.equal(replace(l, 'hello', 'x', { exact: true }).n, 0);
});
test('speech is found, and lines find their place', () => {
  let s = 3; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, truth = []; let at2 = 1000; for (let i = 0; i < 40; i++) { const n = 900 + rnd() * 3200; truth.push({ from: at2, to: at2 + n }); at2 += n + 500 + rnd() ** 2 * 5000; } const loud = new Float32Array(Math.ceil(at2 / 20) + 50).map((_, i) => { const ms = i * 20, on = truth.some(v => ms >= v.from && ms < v.to); return (on ? -22 : -55) + rnd() * 6 - 3; });
  const v = voices(loud); assert.equal(v.length, 40); assert.ok(v.every((x, i) => Math.abs(x.from - truth[i].from) < 60)); const sp = spread(truth.map(x => (x.to - x.from) / 70), v); assert.ok(sp.filter((x, i) => Math.abs(x.from - truth[i].from) < 200).length >= 38);
  for (const [k, off] of [[1, -6300], [1, 25000], [25 / 23.976, 2000]]) { const g = guess(truth.map(x => ({ from: (x.from - off) / k, to: (x.to - off) / k })).filter(x => x.from > 0), loud); assert.ok(Math.abs(g.shift - off) < 100, `${off} ${g.shift}`); assert.equal(g.speed, k); assert.ok(g.sure > 0.5, String(g.sure)); }
  const wrong = truth.map(() => { const a = rnd() * at2; return { from: a, to: a + 2000 }; }); assert.ok(guess(wrong, loud).sure < 0.5); assert.equal(guess([], loud), null); assert.deepEqual(voices(new Float32Array(500).fill(-90)), []); assert.equal(places(loud).length > 25, true); assert.ok(places(loud).every((x, i, l) => x.to > x.from && (!i || x.from >= l[i - 1].to)));
  assert.deepEqual(snap(0, 5000, [{ from: 1000, to: 3000 }]), { from: 920, to: 3200 }); assert.deepEqual(snap(100, 900, []), { from: 100, to: 900 }); assert.equal(spread([], v).length, 0);
  const m = meter(8000); m.add([new Float32Array(8000).map((_, i) => Math.sin(i / 8000 * 2 * Math.PI * 1000) / 2)]); m.add([new Float32Array(4000)]); const r = m.done(); assert.equal(r.loud.length, 75); assert.ok(r.loud[30] > -12 && r.loud[70] < -80); assert.equal(r.peaks[30] > 120, true);
});
test('drawing keeps slanted words apart', () => { assert.deepEqual(parts('a <i>b</i>').map(p => [p.s, p.i]), [['a ', false], ['b', true]]); });
test('kept work and backups are made safe', () => {
  const w = newWork('a', { name: 'Film', cues: example() }); assert.deepEqual(clean(JSON.parse(JSON.stringify(w))), w); assert.equal(clean({ id: 5 }), null); const d = clean({ id: 'x', cues: [{ from: 'a', to: 1e99, text: 5 }, null, { from: 5, to: 3, text: 'k', top: 1 }], cps: 'fast', look: { size: 'huge', colour: 'red;' } }); assert.equal(d.cues.length, 2); assert.equal(d.look.size, 'm'); assert.equal(d.look.colour, '#ffffff'); assert.equal(d.cps, 20);
  assert.equal(readBackup(JSON.stringify({ app: 'subtitle-maker', docs: [w] })).length, 1); assert.equal(readBackup('{}'), null); assert.equal(readBackup('x'), null); assert.equal(fileName('a/b:c?'), 'a b c'); assert.equal(baseName('film.part.mp4'), 'film.part'); assert.equal(MOST, 6000);
});
test('every word is there, used once, and every file is saved for offline use', () => {
  const src = read('words.js'), keys = [...src.matchAll(/(?:^|[{,]) ?\s*(\w+): (?=')/gm)].map(m => m[1]); assert.equal(new Set(keys).size, keys.length, keys.filter((k, i) => keys.indexOf(k) !== i).join()); const code = read('app.js') + read('index.html'), used = new Set([...code.matchAll(/\bt\('(\w+)'/g), ...code.matchAll(/data-(?:t|label)="(\w+)"/g), ...code.matchAll(/'(\w+)'/g)].map(m => m[1])), start = ['c_', 'p_', 's_', 'b_', 'l_', 'cps'];
  for (const m of code.matchAll(/\bt\('(\w+)'[,)]/g)) assert.ok(knows(m[1]) || start.includes(m[1]), m[1]); for (const m of code.matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(knows(m[1]), m[1]); for (const k of keys) assert.ok(used.has(k) || start.some(s => k.startsWith(s)), 'unused: ' + k);
  for (const k of ['empty', 'back', 'again', 'over', 'short', 'fast', 'wide', 'rows', 'long']) assert.ok(knows('c_' + k) && knows('p_' + k)); assert.equal(t('linesN', { n: 3 }), '3 lines'); const files = read('sw.js'); for (const f of readdirSync(here)) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(files.includes(`'${f}'`), f);
});
