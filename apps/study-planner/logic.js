// A study plan: subjects with topics, exams, deadlines, times to study, and the sessions made from them. No browser features, so it can be tested in Node.
// Dates are 'YYYY-MM-DD', times are minutes after midnight, weekday 0 is Monday.

export const LEVELS = { easy: 1, normal: 1.5, hard: 2.2 };
export const KINDS = ['learn', 'review', 'practice', 'final', 'task', 'free'];
const two = n => String(n).padStart(2, '0');
export const dateOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const toTime = m => `${two(Math.floor(m / 60))}:${two(m % 60)}`;
export const toMinutes = s => (/^([01]\d|2[0-3]):[0-5]\d/.test(s ?? '') ? +s.slice(0, 2) * 60 + +s.slice(3, 5) : null);
const stamp = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
export const addDays = (d, n) => new Date((stamp(d) + n) * 864e5).toISOString().slice(0, 10);
export const daysTo = (from, to) => Math.round(stamp(to) - stamp(from));
export const weekday = d => (new Date(stamp(d) * 864e5).getUTCDay() + 6) % 7;
export const monday = d => addDays(d, -weekday(d));
const at = (date, min) => stamp(date) * 1440 + min;

export const newPlan = (id, name = '') => ({ id, name, changed: 0, next: 1, subjects: [], exams: [], tasks: [], sessions: [], week: [[[960, 1140]], [[960, 1140]], [[960, 1140]], [[960, 1140]], [[960, 1140]], [[600, 780]], []], off: [], block: 45, rest: 10, made: '' });
export const newSubject = (p, name) => { const s = { id: 's' + p.next++, name, level: 'normal', topics: [] }; p.subjects.push(s); return s; };
export const newExam = (p, sub, date, time = null, mins = 120, place = '') => { const e = { id: 'e' + p.next++, sub, date, time, mins, place, title: '' }; p.exams.push(e); return e; };
export const newTask = (p, title, date, more = {}) => { const k = { id: 'k' + p.next++, title, sub: '', date, time: null, need: 60, done: false, ...more }; p.tasks.push(k); return k; };
/** One topic per line. Topics that stay keep their progress. */
export function setTopics(p, s, text) { const old = new Map(s.topics.map(t => [t.name.toLowerCase(), t])), seen = new Set(), out = []; for (const line of text.split(/\r?\n/)) { const name = line.replace(/^\s*(?:[-*•]|\d{1,3}[.)])\s+/, '').trim().slice(0, 120), k = name.toLowerCase(); if (!name || seen.has(k) || out.length >= 200) continue; seen.add(k); const o = old.get(k); out.push(o ? { ...o, name } : { id: 't' + p.next++, name, done: false }); } s.topics = out; }

const text = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, lo, hi, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v))) : or), day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(stamp(v)) && addDays(v, 0) === v, clock = v => (v === null || v === undefined ? null : num(v, 0, 1439, null)), arr = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
/** Checks a plan from storage or a backup; damaged parts are left out. */
export function clean(p) {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string') return null; const d = newPlan(p.id, text(p.name)), ids = new Set(); let top = 0; const fresh = (x, c) => typeof x.id === 'string' && new RegExp(`^${c}\\d{1,9}$`).test(x.id) && !ids.has(x.id) && !!ids.add(x.id) && (top = Math.max(top, +x.id.slice(1)), true); d.changed = num(p.changed, 0, 1e14, 0); d.made = text(p.made, 5000);
  for (const s of arr(p.subjects)) if (fresh(s, 's')) d.subjects.push({ id: s.id, name: text(s.name), level: Object.hasOwn(LEVELS, s.level) ? s.level : 'normal', topics: arr(s.topics).filter(t => fresh(t, 't') && text(t.name).trim()).slice(0, 200).map(t => ({ id: t.id, name: text(t.name), done: t.done === true })) });
  const subs = new Set(d.subjects.map(s => s.id)); for (const e of arr(p.exams)) if (subs.has(e.sub) && day(e.date) && fresh(e, 'e')) d.exams.push({ id: e.id, sub: e.sub, date: e.date, time: clock(e.time), mins: num(e.mins, 5, 600, 120), place: text(e.place), title: text(e.title) }); for (const k of arr(p.tasks)) if (day(k.date) && text(k.title).trim() && fresh(k, 'k')) d.tasks.push({ id: k.id, title: text(k.title), sub: subs.has(k.sub) ? k.sub : '', date: k.date, time: clock(k.time), need: num(k.need, 0, 6000, 60), done: k.done === true });
  const known = new Set([...subs, '']), jobs = new Set([...d.tasks.map(k => k.id), '']); for (const x of arr(p.sessions).slice(0, 5000)) if (day(x.date) && KINDS.includes(x.kind) && known.has(x.sub) && jobs.has(x.task ?? '') && fresh(x, 'x')) d.sessions.push({ id: x.id, date: x.date, start: num(x.start, 0, 1439, 0), mins: num(x.mins, 1, 600, 45), sub: x.sub, task: x.task ?? '', kind: x.kind, topics: Array.isArray(x.topics) ? x.topics.filter(t => ids.has(t)) : [], done: x.done === true, pin: x.pin === true, last: x.last === true, spent: num(x.spent, 0, 1440, 0), note: text(x.note) });
  if (Array.isArray(p.week) && p.week.length === 7) d.week = p.week.map(w => (Array.isArray(w) ? w.filter(x => Array.isArray(x) && x.length === 2 && x.every(v => Number.isInteger(v) && v >= 0 && v <= 1440) && x[0] < x[1]).slice(0, 3) : [])); d.off = Array.isArray(p.off) ? [...new Set(p.off.filter(day))].sort().slice(0, 400) : []; d.block = num(p.block, 10, 180, 45); d.rest = num(p.rest, 0, 60, 10); d.next = Math.max(top + 1, num(p.next, 1, 1e9, 1)); return d;
}
export function readBackup(s) { if (s?.app !== 'study-planner' || !Array.isArray(s.plans)) return null; const list = s.plans.map(clean).filter(Boolean); return list.length ? list : null; }

/* ---------- making the plan ---------- */
const examStart = e => at(e.date, e.time ?? 0), examEnd = e => at(e.date, e.time === null ? 1440 : e.time + e.mins), BEFORE = 30;        // half an hour around an exam stays free
export const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start ?? a.time ?? -1) - (b.start ?? b.time ?? -1));
/** All free study slots after `now` ({ date, min }) up to and including the day `last`. taken: sessions that stay. */
export function freeSlots(p, now, last, taken = []) {
  const out = [], off = new Set(p.off), busy = [...p.exams.map(e => [examStart(e) - (e.time === null ? 0 : BEFORE), examEnd(e) + (e.time === null ? 0 : BEFORE)]), ...taken.map(x => [at(x.date, x.start), at(x.date, x.start + x.mins)])];
  for (let d = now.date, n = 0; d <= last && n < 400; d = addDays(d, 1), n++) { if (off.has(d)) continue; for (const [a, b] of [...p.week[weekday(d)]].sort((x, y) => x[0] - y[0])) { let m = a; if (d === now.date) m = Math.max(a, Math.ceil(now.min / 5) * 5); while (m + p.block <= b) { const s = at(d, m), clash = busy.find(([x, y]) => x < s + p.block && y > s); if (clash) { m = Math.max(m + 5, Math.ceil((clash[1] - at(d, 0)) / 5) * 5); continue; } if (!out.length || at(out.at(-1).date, out.at(-1).start + p.block) <= s) out.push({ date: d, start: m }); m += p.block + p.rest; } } } return out;
}
/** Shares the slots out. units: [{ w, end, fixed }], end = number of slots before the unit's deadline. Everyone gets a share by weight, but nobody more than fits before their deadline. */
export function shares(units) {
  const order = units.map((u, i) => i).sort((a, b) => units[a].end - units[b].end), goal = units.map(() => 0); let used = 0; for (const i of order) if (units[i].fixed !== undefined) { const room = Math.max(0, units[i].end - used); goal[i] = Math.min(units[i].fixed, room); used += goal[i]; }
  let open = order.filter(i => units[i].fixed === undefined && units[i].end > 0); const before = end => order.reduce((n, i) => n + (units[i].end <= end && !open.includes(i) ? goal[i] : 0), 0);
  while (open.length) { let best = null, sum = 0; open.forEach((i, k) => { sum += units[i].w; if (k + 1 < open.length && units[open[k + 1]].end === units[i].end) return; const rate = Math.max(0, units[i].end - before(units[i].end)) / sum; if (!best || rate <= best.rate + 1e-9) best = { rate, k }; }); const now = open.slice(0, best.k + 1); open = open.slice(best.k + 1); for (const i of now) goal[i] = best.rate * units[i].w; }
  const whole = goal.map(Math.floor), fits = () => order.every((i, k) => order.slice(0, k + 1).reduce((n, j) => n + whole[j], 0) <= units[i].end); for (const i of units.map((_, j) => j).sort((a, b) => goal[b] - whole[b] - (goal[a] - whole[a]))) if (goal[i] - whole[i] > 1e-6 || (whole[i] === 0 && units[i].end > 0 && units[i].fixed === undefined)) { whole[i]++; if (!fits()) whole[i]--; } return whole;
}
/** Makes all sessions from now on. Finished sessions, and those the student placed, stay. Returns { sessions, notes }. */
export function makePlan(p, now) {
  const start = at(now.date, now.min), stay = p.sessions.filter(x => x.done || (x.pin && at(x.date, x.start + x.mins) > start)), exams = p.exams.filter(e => (e.time === null ? e.date > now.date : examStart(e) > start)).sort(byTime), tasks = p.tasks.filter(k => !k.done && k.need > 0 && at(k.date, k.time ?? 1440) > start), notes = []; let next = p.next;
  const last = [...exams, ...tasks].reduce((d, x) => (x.date > d ? x.date : d), now.date), slots = freeSlots(p, now, last, stay), before = t => slots.filter(s => at(s.date, s.start + p.block) <= t).length, units = [], seen = new Set();
  for (const e of exams) { const s = p.subjects.find(x => x.id === e.sub); units.push({ sub: s.id, exam: e, w: LEVELS[s.level] * (seen.has(s.id) ? 0.5 : 1), end: before(examStart(e) - (e.time === null ? 0 : BEFORE)) }); seen.add(s.id); }
  for (const k of tasks) { const did = stay.filter(x => x.task === k.id).reduce((n, x) => n + (x.done ? x.spent || x.mins : x.mins), 0), fixed = Math.max(0, Math.ceil((k.need - did) / p.block)); if (fixed) units.push({ sub: k.sub, task: k, fixed, w: 0, end: before(at(k.date, k.time ?? 1440)) }); }
  const goal = shares(units), left = [...goal], who = new Array(slots.length).fill(-1), eve = new Set(); units.forEach((u, i) => { if (u.task && goal[i] < u.fixed) notes.push({ kind: 'task', id: u.task.id, short: (u.fixed - goal[i]) * p.block }); if (u.exam && !u.end) notes.push({ kind: 'noTime', id: u.exam.id }); });
  units.forEach((u, i) => { if (!u.exam) return; let n = Math.min(2, left[i]); for (let j = u.end - 1; j >= 0 && n && daysTo(slots[j].date, u.exam.date) <= 2; j--) if (who[j] < 0) { who[j] = i; eve.add(j); left[i]--; n--; } });            // the last sessions before an exam belong to it
  const free = [0]; for (let j = 0; j < slots.length; j++) free.push(free[j] + (who[j] < 0 ? 1 : 0)); const order = units.map((_, i) => i).sort((a, b) => units[a].end - units[b].end), given = goal.map((g, i) => g - left[i]), credit = units.map(() => 0);          // credit: how much study each one is owed, so that all subjects are mixed from the first week
  for (let j = 0; j < slots.length; j++) {
    if (who[j] >= 0) continue; units.forEach((u, i) => { if (left[i] > 0 && u.end > j) credit[i] += left[i] / Math.max(1, free[u.end] - free[j]); }); let pool = order.filter(i => left[i] > 0 && units[i].end > j), sum = 0; for (let k = 0; k < pool.length; k++) { sum += left[pool[k]]; if ((k + 1 === pool.length || units[pool[k + 1]].end > units[pool[k]].end) && sum >= free[units[pool[k]].end] - free[j]) { pool = pool.slice(0, k + 1); break; } }          // no room to wait: only those with the nearest deadlines
    if (!pool.length) { pool = order.filter(i => units[i].exam && units[i].end > j); if (!pool.length) continue; pool.sort((a, b) => (given[a] + 1) / units[a].w - (given[b] + 1) / units[b].w); who[j] = pool[0]; given[pool[0]]++; continue; }
    const same = (i, back) => j >= back && who[j - back] >= 0 && slots[j - back].date === slots[j].date && units[who[j - back]].sub === units[i].sub && units[who[j - back]].task === units[i].task, score = i => credit[i] - (same(i, 1) ? (same(i, 2) ? 2 : 0.7) : 0), pick = pool.reduce((a, b) => (score(b) > score(a) + 1e-9 ? b : a)); who[j] = pick; credit[pick]--; left[pick]--; given[pick]++;
  }
  const made = slots.map((s, j) => (who[j] < 0 ? null : { id: 'x' + next++, date: s.date, start: s.start, mins: p.block, sub: units[who[j]].sub, task: units[who[j]].task?.id ?? '', kind: units[who[j]].task ? 'task' : eve.has(j) ? 'final' : 'learn', topics: [], done: false, pin: false, last: false, spent: 0, note: '' })).filter(Boolean);
  for (const s of p.subjects) { const mine = made.filter(x => x.sub === s.id && x.kind === 'learn'), first = exams.find(e => e.sub === s.id); if (!first) continue; const n = fillTopics(s, mine, mine.filter(x => at(x.date, x.start) < examStart(first)).length, stay); if (n > 1.01) notes.push({ kind: 'crowded', id: s.id, topics: s.topics.filter(t => !t.done).length, sessions: Math.round(s.topics.filter(t => !t.done).length / n) }); }
  return { sessions: [...stay, ...made].sort(byTime), notes, next };
}
const GAPS = [1, 3, 7, 14, 30];
/** Decides what happens in each session of one subject: new topics first, each coming back after 1, 3, 7 ... days, then practice. Returns topics per learning session. */
function fillTopics(s, mine, early, stay) {
  const waiting = stay.filter(x => !x.done && x.sub === s.id && x.kind === 'learn' && x.last), begun = new Set(stay.filter(x => x.done && x.sub === s.id && x.kind === 'learn').flatMap(x => x.topics)), later = new Set(waiting.flatMap(x => x.topics)), fresh = s.topics.filter(t => !t.done && !later.has(t.id)), known = new Map(); for (const x of waiting) for (const id of x.topics) known.set(id, { day: x.date, n: 0 }); for (const t of s.topics) if (t.done) known.set(t.id, { day: null, n: 0 }); for (const x of [...stay].filter(x => x.done && x.sub === s.id).sort(byTime)) for (const id of x.topics) if (known.has(id)) { const k = known.get(id); if (k.day) k.n++; k.day = x.date; }
  if (!s.topics.length) { mine.forEach((x, i) => { if (i >= Math.ceil(mine.length * 0.6)) x.kind = 'practice'; }); return 1; } const room = Math.max(1, Math.round(early * 0.65)), count = Math.min(fresh.length, room), twice = s.level === 'hard' && fresh.length * 2 <= room, groups = Array.from({ length: count }, (_, i) => fresh.slice(Math.floor(i * fresh.length / count), Math.floor((i + 1) * fresh.length / count))).flatMap(g => (twice && !g.some(t => begun.has(t.id)) ? [[g, false], [g, true]] : [[g, true]])); let turn = 0;
  mine.forEach((x, i) => {
    const due = [...known].filter(([, k]) => k.day === null || daysTo(k.day, x.date) >= GAPS[Math.min(k.n, GAPS.length - 1)]).sort((a, b) => (a[1].day ?? '') < (b[1].day ?? '') ? -1 : 1), left = Math.max(1, early - i), must = groups.length >= left;
    if (groups.length && (must || !due.length || turn % 3 !== 2)) { const [g, last] = groups.shift(); x.topics = g.map(t => t.id); x.last = last; turn++; if (last) for (const t of g) known.set(t.id, { day: x.date, n: 0 }); return; }
    turn++; const old = due.length ? due : []; if (!old.length || (!groups.length && turn % 3 === 0)) { x.kind = 'practice'; return; } x.kind = 'review'; x.topics = old.slice(0, 3).map(([id]) => id); for (const id of x.topics) { const k = known.get(id); known.set(id, { day: x.date, n: k.n + (k.day ? 1 : 0) }); }
  }); return count ? fresh.length / count : 1;
}
/** What the plan was made from. When this changes, the plan is out of date. */
export const recipe = p => JSON.stringify([p.week, p.off, p.block, p.rest, p.subjects.map(s => [s.id, s.level, s.topics.map(t => t.id)]), p.exams.map(e => [e.sub, e.date, e.time, e.time === null ? 0 : e.mins]), p.tasks.filter(k => !k.done).map(k => [k.id, k.sub, k.date, k.time, k.need])]).split('').reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36);
/** Ticks a session. Finishing the (last) lesson on a topic marks the topic as learned. */
export function finish(p, x, done, spent = 0) { x.done = done; x.spent = done ? spent : 0; if (x.kind === 'learn' && x.last) for (const t of p.subjects.find(s => s.id === x.sub)?.topics ?? []) if (x.topics.includes(t.id)) t.done = done || p.sessions.some(o => o !== x && o.done && o.last && o.topics.includes(t.id)); }
export const missed = (p, now) => p.sessions.filter(x => !x.done && at(x.date, x.start + x.mins) < at(now.date, now.min));
/** Exams at the same time: pairs of [exam, exam]. */
export function clashes(p) { const l = [...p.exams].filter(e => e.time !== null).sort(byTime), out = []; l.forEach((a, i) => { for (const b of l.slice(i + 1)) if (examStart(b) < examEnd(a)) out.push([a, b]); }); return out; }
/** Minutes per subject: { done, planned } between two dates. */
export function minutes(p, from, to) { const out = {}; for (const x of p.sessions) if (x.date >= from && x.date <= to) { const o = out[x.sub] ??= { done: 0, planned: 0 }; o.planned += x.mins; if (x.done) o.done += x.spent || x.mins; } return out; }

/* ---------- calendar file ---------- */
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&').replace(/[\u0000-\u0008\u000b-\u001f]/g, '');
function fold(line) { const enc = new TextEncoder(); if (enc.encode(line).length <= 75) return line; const out = []; let part = '', size = 0; for (const c of line) { const n = enc.encode(c).length; if (size + n > (out.length ? 74 : 75)) { out.push(part); part = ''; size = 0; } part += c; size += n; } return [...out, part].join('\r\n '); }
/** events: [{ id, title, date, time (or null for the whole day), mins, place, note, alarms: [minutes before] }]. Times are local, as typed. */
export function calendarFile(events, name, now) {
  const utc = now.toISOString().replace(/[-:]|\.\d+/g, ''), D = d => d.replace(/-/g, ''), T = (d, m) => { const e = addDays(d, Math.floor(m / 1440)); return `${D(e)}T${toTime(m % 1440).replace(':', '')}00`; }, out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Study Planner//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`];
  for (const e of events) { out.push('BEGIN:VEVENT', `UID:${e.id}@study-planner`, `DTSTAMP:${utc}`, `SEQUENCE:${Math.floor(now.getTime() / 6e4) % 2147483647}`, ...(e.time === null ? [`DTSTART;VALUE=DATE:${D(e.date)}`, `DTEND;VALUE=DATE:${D(addDays(e.date, 1))}`] : [`DTSTART:${T(e.date, e.time)}`, `DTEND:${T(e.date, e.time + e.mins)}`]), `SUMMARY:${esc(e.title)}`); if (e.place) out.push(`LOCATION:${esc(e.place)}`); if (e.note) out.push(`DESCRIPTION:${esc(e.note)}`); for (const m of e.alarms ?? []) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-PT${m}M`, 'END:VALARM'); out.push('END:VEVENT'); }
  return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
