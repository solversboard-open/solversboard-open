import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { toTime, toMinutes, addDays, daysTo, weekday, monday, newPlan, newSubject, newExam, newTask, setTopics, clean, readBackup, freeSlots, shares, makePlan, recipe, finish, missed, clashes, minutes, calendarFile } from './logic.js';
import { t } from './words.js';

const NOW = { date: '2026-04-20', min: 600 }, here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), topics = (n, w = 't') => Array.from({ length: n }, (_, i) => w + i).join('\n');
const make = (...list) => { const p = newPlan('a'); for (const [name, level, n, date, time = 540] of list) { const s = newSubject(p, name); s.level = level; setTopics(p, s, topics(n, name)); if (date) newExam(p, s.id, date, time); } return p; }, apply = (p, now = NOW) => { const r = makePlan(p, now); p.sessions = r.sessions; p.next = r.next; return r; };

test('dates and times', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01'); assert.equal(daysTo('2026-03-28', '2026-03-30'), 2); assert.equal(weekday('2026-04-20'), 0); assert.equal(monday('2026-04-26'), '2026-04-20'); assert.equal(toMinutes('09:05'), 545); assert.equal(toMinutes('24:00'), null); assert.equal(toMinutes(''), null); assert.equal(toTime(545), '09:05');
});
test('topics: list marks are removed, progress stays', () => {
  const p = newPlan('a'), s = newSubject(p, 'M'); setTopics(p, s, '1. Algebra\n- Sets\n\n sets \n3D shapes'); assert.deepEqual(s.topics.map(x => x.name), ['Algebra', 'Sets', '3D shapes']); s.topics[1].done = true; const id = s.topics[1].id; setTopics(p, s, 'SETS\nNew'); assert.deepEqual(s.topics.map(x => [x.name, x.done]), [['SETS', true], ['New', false]]); assert.equal(s.topics[0].id, id);
});
test('free slots keep away from exams, days off and the past', () => {
  const p = make(['A', 'normal', 0, '2026-04-21', 1020]); p.off = ['2026-04-22']; const s = freeSlots(p, { date: '2026-04-20', min: 981 }, '2026-04-23'); assert.deepEqual(s.map(x => x.date.slice(8) + ' ' + toTime(x.start)), ['20 16:25', '20 17:20', '20 18:15', '23 16:00', '23 16:55', '23 17:50']);
});
test('sharing: nobody gets more than fits before the deadline', () => {
  assert.deepEqual(shares([{ w: 1, end: 10 }, { w: 1, end: 10 }]), [5, 5]); assert.deepEqual(shares([{ w: 1, end: 2 }, { w: 1, end: 10 }]), [2, 8]); assert.deepEqual(shares([{ w: 2, end: 9 }, { w: 1, end: 9 }]), [6, 3]); assert.deepEqual(shares([{ w: 0, fixed: 4, end: 3 }, { w: 1, end: 5 }]), [3, 2]); assert.deepEqual(shares([{ w: 1, end: 0 }, { w: 1, end: 4 }]), [0, 4]);
});
test('a plan: every subject from the first week, every topic, review later, the exam last', () => {
  const p = make(['A', 'hard', 10, '2026-05-18'], ['B', 'easy', 4, '2026-05-11'], ['C', 'normal', 6, '2026-05-20', null]), r = apply(p); assert.deepEqual(r.notes, []); const first = new Set(p.sessions.filter(x => x.date < '2026-04-27').map(x => x.sub)); assert.equal(first.size, 3);
  for (const s of p.subjects) { const mine = p.sessions.filter(x => x.sub === s.id), e = p.exams.find(x => x.sub === s.id); assert.ok(mine.every(x => x.date < e.date || (x.date === e.date && e.time !== null))); assert.equal(mine.at(-1).kind, 'final'); assert.deepEqual(new Set(mine.filter(x => x.kind === 'learn').flatMap(x => x.topics)).size, s.topics.length); const learned = new Map(); for (const x of mine) for (const id of x.topics) { if (x.kind === 'review') assert.ok(learned.has(id) && x.date > learned.get(id)); learned.set(id, x.date); } }
  const n = id => p.sessions.filter(x => x.sub === id).length; assert.ok(n(p.subjects[0].id) > n(p.subjects[1].id) * 1.7);
});
test('400 random plans keep the rules', () => {
  let seed = 7; const rnd = n => { seed = seed * 16807 % 2147483647; return seed % n; };
  for (let k = 0; k < 400; k++) {
    const p = make(...Array.from({ length: 1 + rnd(6) }, (_, i) => ['S' + i, ['easy', 'normal', 'hard'][rnd(3)], rnd(14), addDays('2026-04-22', rnd(40)), rnd(5) ? 480 + rnd(10) * 60 : null])); p.block = [25, 45, 60][k % 3]; if (rnd(2)) newTask(p, 'essay', addDays('2026-04-21', rnd(20)), { need: 240 }); apply(p); let end = -1;
    for (const x of p.sessions) { const a = daysTo('2026-01-01', x.date) * 1440 + x.start; assert.ok(a >= end, 'two at once'); end = a + x.mins; const limit = x.task ? p.tasks.filter(o => o.id === x.task) : p.exams.filter(e => e.sub === x.sub); assert.ok(limit.some(e => daysTo('2026-01-01', e.date) * 1440 + (e.time ?? (x.task ? 1440 : 0)) >= end), 'after the deadline'); }
  }
});
test('work that does not fit is reported', () => {
  const p = make(['A', 'normal', 30, '2026-04-22']); const e = newExam(p, p.subjects[0].id, '2026-04-20', 660), k = newTask(p, 'Essay', '2026-04-20', { need: 600 }), r = apply(p); assert.ok(r.notes.some(n => n.kind === 'noTime' && n.id === e.id)); assert.equal(r.notes.find(n => n.kind === 'task').id, k.id); assert.equal(r.notes.find(n => n.kind === 'task').short, 11 * 45); assert.ok(r.notes.some(n => n.kind === 'crowded'));
});
test('planning again keeps finished and self-placed sessions and drops missed ones', () => {
  const p = make(['A', 'normal', 6, '2026-05-10'], ['B', 'normal', 6, '2026-05-12']); apply(p); const done = p.sessions.find(x => x.kind === 'learn'), moved = p.sessions.find(x => x.date === '2026-04-23'); finish(p, done, true, 40); assert.ok(p.subjects.find(s => s.id === done.sub).topics.find(o => o.id === done.topics[0]).done); Object.assign(moved, { date: '2026-04-25', start: 1200, pin: true }); const later = { date: '2026-04-22', min: 0 }; assert.equal(missed(p, later).length, 5); apply(p, later); assert.equal(missed(p, later).length, 0); assert.ok(p.sessions.includes(done) && p.sessions.includes(moved)); assert.ok(!p.sessions.some(x => !x.done && x.kind === 'learn' && x.topics.includes(done.topics[0]))); if (moved.kind === 'learn') assert.equal(p.sessions.filter(x => x.kind === 'learn' && x.topics.includes(moved.topics[0])).length, 1); assert.equal(new Set(p.sessions.map(x => x.id)).size, p.sessions.length); finish(p, done, false); assert.equal(done.spent, 0);
});
test('the plan knows when it is out of date', () => {
  const p = make(['A', 'normal', 2, '2026-05-10']), was = recipe(p); p.subjects[0].name = 'Other'; p.exams[0].place = 'Hall'; assert.equal(recipe(p), was); p.exams[0].date = '2026-05-11'; assert.notEqual(recipe(p), was);
});
test('exams at the same time, and minutes studied', () => {
  const p = make(['A', 'normal', 0, '2026-05-10', 540], ['B', 'normal', 0, '2026-05-10', 600], ['C', 'normal', 0, '2026-05-10', 720]); assert.equal(clashes(p).length, 1); p.sessions = [{ date: '2026-04-20', mins: 45, spent: 30, done: true, sub: 's1' }, { date: '2026-04-26', mins: 45, done: false, sub: 's1' }, { date: '2026-04-27', mins: 45, done: true, sub: 's1' }]; assert.deepEqual(minutes(p, '2026-04-20', '2026-04-26'), { s1: { done: 30, planned: 90 } });
});
test('the calendar file', () => {
  const s = calendarFile([{ id: 'a', title: 'Yorùbá, oral; part 1', date: '2026-05-10', time: 1410, mins: 60, place: 'Hall\nB', alarms: [120] }, { id: 'b', title: 'x'.repeat(200), date: '2026-12-31', time: null }], 'P', new Date('2026-04-20T10:00:00Z')); for (const l of s.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75); const flat = s.replace(/\r\n /g, ''); for (const x of ['DTSTART:20260510T233000', 'DTEND:20260511T003000', 'SUMMARY:Yorùbá\\, oral\\; part 1', 'LOCATION:Hall\\nB', 'TRIGGER:-PT120M', 'DTSTART;VALUE=DATE:20261231', 'DTEND;VALUE=DATE:20270101', 'DTSTAMP:20260420T100000Z']) assert.ok(flat.includes(x + '\r\n'), x); assert.ok(flat.includes('x'.repeat(200)));
});
test('damaged saved data and backups are repaired', () => {
  const p = make(['A', 'hard', 5, '2026-05-10']); newTask(p, 'Essay', '2026-05-01'); apply(p); assert.deepEqual(clean(JSON.parse(JSON.stringify(p))), p); assert.equal(clean(null), null); const bad = clean({ id: 'x', subjects: [{ id: 's9', name: 'A', level: 'constructor' }, { id: 's9' }, 4], exams: [{ id: 'e1', sub: 's9', date: '2026-02-30' }, { id: 'e2', sub: 'no', date: '2026-02-03' }], week: [[[9, 3]], 1, [], [], [], [], [[60, 120]]], block: 'x', next: 1 }); assert.equal(bad.subjects.length, 1); assert.equal(bad.subjects[0].level, 'normal'); assert.equal(bad.exams.length, 0); assert.deepEqual(bad.week, [[], [], [], [], [], [], [[60, 120]]]); assert.equal(bad.next, 10); assert.equal(readBackup({ app: 'other', plans: [p] }), null); assert.equal(readBackup({ app: 'study-planner', plans: [p, 1] }).length, 1);
});
test('every word used exists once, and every module is saved for offline use', () => {
  const list = [...here('words.js').matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list), html = here('index.html'), app = here('app.js'); assert.equal(known.size, list.length, 'a word key is used twice'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...app.matchAll(/\bt\('(\w+)'(?= *[,)])/g)]) assert.ok(known.has(m[1]), m[1]); for (const m of html.matchAll(/data-(?:t|label|hint)="(\w+)"/g)) assert.ok(!t(m[1]).includes('{'), `${m[1]} needs a value`); for (const k of ['today', 'plan', 'dates', 'setup', 'easy', 'normal', 'hard', 'practice', 'final', 'resume', 'pause', 'endBreak', 'cancelTimer', 'editExam', 'addExam', 'editTask', 'addTask', 'begins', 'ends', 'noExam', 'needSubject']) assert.ok(known.has(k), k);
  const unused = list.filter(k => !new RegExp(`['"]${k}['"]`).test(html + app)); assert.deepEqual(unused.filter(k => !['easy', 'normal', 'hard', 'practice', 'final'].includes(k)), []); const sw = here('sw.js'), { version } = JSON.parse(here('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of [...readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js'), 'vendor/noto-sans.js']) assert.ok(sw.includes(`'${f}'`), f);
});
