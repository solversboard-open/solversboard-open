import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newRegister, clean, readBackup, addPeople, ordered, listFor, whoIs, matches, inOrder, newDay, isEmpty, setMark, fillRest, checkIn, counts, daysBetween, month, stats, report, percent, tableRows, safeName } from './logic.js';
import { t } from './words.js';

const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), make = (...names) => { const r = newRegister('r', 'Class'); addPeople(r, names.map(n => (Array.isArray(n) ? { name: n[0], no: n[1] } : { name: n }))); return r; };
const series = (r, id, marks) => { [...marks].forEach((m, i) => { const d = newDay(r, `2026-01-${String(i + 1).padStart(2, '0')}`); if (m !== '.') setMark(d, id, m); }); return daysBetween(r); };

test('people are added once, and updated by number or name', () => {
  const r = make(['Ada Obi', '007'], 'Bayo'); assert.deepEqual(addPeople(r, [{ name: 'Ada  Obi', no: '007' }, { name: 'bayo', no: '9' }, { name: 'Ada Obi', no: '8' }, { name: ' ' }]), { added: 1, known: 2 }); assert.deepEqual(r.people.map(p => p.no), ['007', '9', '8']); assert.equal(new Set(r.people.map(p => p.id)).size, 3);
  r.people[0].left = true; addPeople(r, [{ name: 'Ada Obi', no: '007' }]); assert.equal(r.people[0].left, false); const big = newRegister('b'); assert.equal(addPeople(big, Array.from({ length: 1200 }, (_, i) => ({ name: 'n' + i }))).added, 1000);
});
test('finding someone from a number, a name or a card', () => {
  const r = make(['Ṣọlá Ade', 'JS/010'], ['Ada Obi', 'JS/001'], ['Ada Obi', 'JS/002'], 'Musa'); const ids = c => whoIs(r, c).map(p => p.id); assert.deepEqual(ids(' js/010 '), ['p1']); assert.deepEqual(ids('Ada Obi'), ['p2', 'p3']); assert.deepEqual(ids('BEGIN:VCARD\r\nFN:Ṣọlá Ade\r\nEND:VCARD'), ['p1']); assert.deepEqual(ids('Name: Ada Obi\nID: JS/002'), ['p3']); assert.deepEqual(ids('https://school.example/card?id=JS%2F1&x=Musa'), ['p4']); assert.deepEqual(ids('JS/01'), []); assert.deepEqual(ids(''), []); r.people[0].left = true; assert.deepEqual(ids('JS/010'), []);
  assert.ok(matches(r.people[0], 'SOLA')); assert.ok(!matches(r.people[0], 'solb')); assert.ok(matches(r.people[0], ''));
});
test('checking in: on time, late, and only once', () => {
  const r = make('A', 'B'), d = newDay(r, '2026-03-02'); r.lateAfter = '08:15'; assert.equal(checkIn(r, d, 'p1', '08:15'), 'p'); assert.equal(checkIn(r, d, 'p2', '08:16'), 'l'); assert.equal(checkIn(r, d, 'p1', '09:00'), 'again'); assert.equal(d.times.p1, '08:15'); setMark(d, 'p1', 'a'); assert.equal(d.times.p1, undefined); assert.equal(checkIn(r, d, 'p1', '08:00'), 'p');
});
test('marks and counts of one day', () => {
  const r = make('A', 'B', 'C', 'D'), d = newDay(r, '2026-03-02'); assert.ok(isEmpty(d)); setMark(d, 'p1', 'a'); setMark(d, 'p2', 'l'); r.people[3].left = true; assert.deepEqual(counts(r, d), { p: 0, l: 1, a: 1, e: 0, open: 1, here: 1, guests: 0 }); assert.equal(fillRest(r, d, 'p'), 1); assert.equal(d.marks.p4, undefined); assert.equal(counts(r, null).open, 3); r.people[0].left = true; assert.equal(listFor(r, d).length, 3); assert.equal(listFor(r, null).length, 2); setMark(d, 'p1', null); assert.equal('p1' in d.marks, false);
});
test('percentages follow the settings', () => {
  const rate = (marks, set) => { const r = Object.assign(make('A'), set), days = series(r, 'p1', marks); return stats(r, 'p1', days).rate; }; assert.equal(rate('ppla'), 75); assert.equal(rate('ppla', { lateAs: 0.5 }), 62.5); assert.equal(rate('ppla', { lateAs: 0 }), 50); assert.equal(rate('pe'), 100); assert.equal(rate('pe', { excused: 'absent' }), 50); assert.equal(rate('ae', { excused: 'present' }), 50); assert.equal(rate('..pa'), 50); assert.equal(rate('..'), null); assert.equal(rate('e'), null);
  assert.equal(percent(74.96, 75), 74.9); assert.equal(percent(75, 75), 75); assert.equal(percent(200 / 3), 66.7); assert.equal(percent(null), '');
});
test('who needs attention', () => {
  const run = marks => { const r = Object.assign(make('A'), { min: 75 }), n = stats(r, 'p1', series(r, 'p1', marks)); return [n.low, n.gone, n.row]; }; assert.deepEqual(run('pppa'), [false, false, 1]); assert.deepEqual(run('ppaa'), [true, false, 2]); assert.deepEqual(run('ppppppppppppaea.a'), [false, true, 3]); assert.deepEqual(run('aaap'), [true, false, 0]);
  const r = make('A', 'B'); r.min = 50; const d = newDay(r, '2026-01-01'); setMark(d, 'p1', 'a'); setMark(d, 'p2', 'p'); d.guests = 3; const x = report(r, daysBetween(r)); assert.equal(x.mean, 4); assert.equal(x.rate, 50); assert.deepEqual(x.watch.map(w => w.who.name), ['A']); r.people[0].left = true; assert.equal(report(r, daysBetween(r)).watch.length, 0); assert.equal(report(r, daysBetween(r)).people.length, 2);
});
test('order, dates and periods', () => {
  const r = make(['Zed', 'S10'], ['ada', 'S9'], 'Élan'); r.order = 'name'; assert.deepEqual(ordered(r).map(p => p.name), ['ada', 'Élan', 'Zed']); r.order = 'no'; assert.deepEqual(ordered(r).map(p => p.name), ['ada', 'Zed', 'Élan']); for (const d of ['2026-02-28', '2026-01-31', '2026-02-01']) setMark(newDay(r, d), 'p1', 'p'); const pm = newDay(r, '2026-02-01', 'PM'); setMark(pm, 'p1', 'a'); newDay(r, '2026-02-10'); assert.deepEqual(inOrder(r).map(d => d.date.slice(5) + d.label), ['01-31', '02-01', '02-01PM', '02-10', '02-28']); assert.deepEqual(month('2026-02-14'), ['2026-02-01', '2026-02-28']); assert.deepEqual(month('2026-01-05', -1), ['2025-12-01', '2025-12-31']); assert.equal(daysBetween(r, ...month('2026-02-14')).length, 3);
});
test('the table for Excel', () => {
  const w = { name: 'Name', no: 'No', p: 'P', l: 'L', a: 'A', e: 'E', here: 'Here', guests: 'Visitors', short: { p: 'P', l: 'L', a: 'A', e: 'E' } }, r = make(['A', '01'], ['B', '02']), d = newDay(r, '2026-01-01', 'AM'), e = newDay(r, '2026-01-01', 'PM'); fillRest(r, d, 'p'); setMark(e, 'p2', 'a'); e.guests = 2; const rows = tableRows(r, daysBetween(r), w); assert.deepEqual(rows, [['Name', 'No', '2026-01-01 AM', '2026-01-01 PM', 'P', 'L', 'A', 'E', '%'], ['A', '01', 'P', '', 1, 0, 0, 0, 100], ['B', '02', 'P', 'A', 1, 0, 1, 0, 50], ['Here', '', 2, 0, '', '', '', '', 75], ['Visitors', '', 0, 2]]); assert.equal(safeName('JSS2/A: "x"', 'r'), 'JSS2 A x'); assert.equal(safeName('//', 'r'), 'r');
});
test('damaged saved data and backups are repaired', () => {
  const r = make(['A', '1'], 'B'), d = newDay(r, '2026-01-01', 'AM'); checkIn(r, d, 'p1', '08:00'); d.notes.p2 = 'sick'; assert.deepEqual(clean(JSON.parse(JSON.stringify(r))), r); assert.equal(clean(null), null); assert.equal(clean({ id: 'x' }), null);
  const bad = clean({ id: 'x', people: [{ id: 'p1', name: 'A' }, { id: 'p1', name: 'twice' }, { id: '__proto__', name: 'x' }, null], days: [{ id: 'd5', date: '2026-02-31' }, { id: 'd6', date: '2026-02-03', marks: { p1: 'z', p9: 'p' }, times: { p1: '99:00' }, guests: -4 }], next: 1, lateAs: 7, min: 'a' }); assert.equal(bad.people.length, 1); assert.equal(bad.days.length, 1); assert.deepEqual(bad.days[0].marks, {}); assert.equal(bad.days[0].guests, 0); assert.equal(bad.next, 7); assert.equal(bad.lateAs, 1); assert.equal(readBackup({ app: 'other', registers: [r] }), null); assert.equal(readBackup({ app: 'attendance-register', registers: [r, 5] }).length, 1);
});
test('every word used exists once, and every module is saved for offline use', () => {
  const list = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'a word key is used twice'); const html = here('index.html');
  for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...here('app.js').matchAll(/\bt\('(\w+)'(?= *[,)])/g)]) assert.ok(known.has(m[1]), m[1]); for (const m of html.matchAll(/data-(?:t|label|hint)="(\w+)"/g)) assert.ok(!t(m[1]).includes('{'), `${m[1]} needs a value`); for (const k of ['take', 'reports', 'people', 'several', 'nobody', 'lateNow', 'inNow', 'copied', 'noCopy', 'sessions', 'mean', 'rate', 'pShort', 'lShort', 'aShort', 'eShort']) assert.ok(known.has(k), k);
  const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of [...readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js'), 'vendor/jsQR.js', 'vendor/noto-sans.js']) assert.ok(sw.includes(`'${f}'`), f);
});
