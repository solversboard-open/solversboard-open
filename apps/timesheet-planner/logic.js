// A team: people, kinds of shift, the rota (planned shifts), days off, and hours really worked. No browser features, so it can be tested in Node.
// Dates are 'YYYY-MM-DD', times are minutes after midnight, lengths are minutes. A shift that ends at or before its start ends the next day.
// Weekday lists always begin with Monday, whatever day the week begins on.
import { readNumber, over as divide, decimals, CURRENCIES } from './money.js';

export const MOST = 20000;
export const KINDS = 30;
export const PEOPLE = 200;
export const COLORS = ['#7c3aed', '#0d9488', '#d97706', '#2563eb', '#be185d', '#4d7c0f', '#b91c1c', '#475569'];
const two = n => String(n).padStart(2, '0'), stamp = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
export const dateOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const addDays = (d, n) => new Date((stamp(d) + n) * 864e5).toISOString().slice(0, 10);
export const daysTo = (a, b) => Math.round(stamp(b) - stamp(a));
export const weekday = d => (stamp(d) + 3) % 7;                                                          // 0 = Monday
/** begin: 0 when weeks begin on Monday, 6 on Sunday, 5 on Saturday. */
export const weekOf = (d, begin = 0) => addDays(d, -((weekday(d) - begin + 7) % 7));
export const monthOf = d => [d.slice(0, 8) + '01', new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).toISOString().slice(0, 10)];
export const nextMonth = (d, n) => { const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n; return `${String(Math.floor(m / 12)).padStart(4, '0')}-${two(m % 12 + 1)}-01`; };
export const span = s => (s.end - s.start + 1440) % 1440 || 1440;
export const length = s => Math.max(0, span(s) - s.rest);
export const hhmm = m => `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`;
export const readTime = s => { const m = /^(\d{1,2}):(\d\d)/.exec(s ?? ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
export function readMoney(v, currency) { const n = readNumber(String(v ?? '')); return n === null ? null : Number(divide(n * 10n ** BigInt(decimals(currency)), 10000n)); }
export const plain = (n, currency) => String(n / 10 ** decimals(currency));

/** kinds: [[name, start, end]]. */
export function newTeam(id, kinds, currency = 'NGN') { const t = { id, name: '', changed: 0, currency, next: 1, begin: 0, gap: 11, most: 6, dayOver: 0, weekOver: 0, factor: 1.5, round: 0, people: [], kinds: [], shifts: [], work: [], off: [], on: [] }; for (const [name, start, end] of kinds) t.kinds.push({ id: 'k' + t.next++, name, start, end, rest: 0, color: COLORS[t.kinds.length % COLORS.length], need: Array(7).fill(0) }); return t; }
export const newPerson = (t, name, more = {}) => { const p = { id: 'p' + t.next++, name, rate: 0, max: 2400, days: Array(7).fill(true), not: [], ...more }; t.people.push(p); return p; };
export function addNames(t, text) { const have = new Set(t.people.map(p => p.name.toLowerCase())); let n = 0; for (const x of text.split(/[\r\n,;\t]+/)) { const name = x.replace(/^\s*(?:[-*•]|\d{1,3}[.)])\s+/, '').trim().slice(0, 80); if (!name || have.has(name.toLowerCase()) || t.people.length >= PEOPLE) continue; have.add(name.toLowerCase()); newPerson(t, name); n++; } return n; }
/** Planned shifts from today on become open. The hours already worked go too, so the app asks first. */
export function dropPerson(t, id, today) { t.people = t.people.filter(p => p.id !== id); t.shifts = t.shifts.filter(s => s.person !== id || s.date >= today); for (const s of t.shifts) if (s.person === id) s.person = ''; for (const k of ['work', 'off', 'on']) t[k] = t[k].filter(x => x.person !== id); }
export const kindOf = (t, s) => t.kinds.find(k => k.id === s.kind) ?? null;
export const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start || (a.id < b.id ? -1 : 1));
export const newShift = (t, s) => { const x = { id: 's' + t.next++, date: '', kind: '', start: 480, end: 960, rest: 0, person: '', note: '', ...s }; t.shifts.push(x); return x; };
export const between = (list, from, to) => list.filter(s => s.date >= from && s.date <= to);

/* ---------- may this person work this shift? ---------- */
const begins = s => stamp(s.date) * 1440 + s.start, ends = s => begins(s) + span(s);
export const isOff = (t, id, date) => t.off.find(o => o.person === id && o.from <= date && o.to >= date) ?? null;
/** What speaks against it: '' or 'double', 'off', 'not', 'day', 'gap', 'max', 'days'. mine: the person's other shifts, at least from the days around it. */
export function against(t, p, s, mine) {
  const a = begins(s), z = ends(s), near = mine.filter(x => x !== s); if (near.some(x => begins(x) < z && ends(x) > a)) return 'double'; if (isOff(t, p.id, s.date)) return 'off'; if (p.not.includes(s.kind)) return 'not'; if (!p.days[weekday(s.date)]) return 'day';
  if (t.gap && near.some(x => x.date !== s.date && (begins(x) >= z ? begins(x) - z : a - ends(x)) < t.gap * 60)) return 'gap'; const from = weekOf(s.date, t.begin), week = between(near, from, addDays(from, 6)); if (p.max && week.reduce((n, x) => n + length(x), length(s)) > p.max) return 'max'; if (t.most && new Set([...week.map(x => x.date), s.date]).size > t.most) return 'days'; return '';
}
/** Everything to look at in a stretch of days: [{ why, shift, person }]. 'max' and 'days' come once a week for each person. */
export function problems(t, from, to) { const out = []; for (const p of t.people) { const mine = t.shifts.filter(s => s.person === p.id), said = new Set(); for (const s of between(mine, from, to).sort(byTime)) { const why = against(t, p, s, mine); if (!why) continue; if (why === 'max' || why === 'days') { const k = why + weekOf(s.date, t.begin); if (said.has(k)) continue; said.add(k); } out.push({ why, shift: s, person: p }); } } return out; }

/* ---------- the rota ---------- */
/** Adds the open shifts that are missing: each kind needs so many people on each weekday. */
export function addNeeded(t, from, to) { let n = 0; for (let d = from; d <= to; d = addDays(d, 1)) for (const k of t.kinds) for (let have = t.shifts.filter(s => s.date === d && s.kind === k.id).length; have < k.need[weekday(d)] && t.shifts.length < MOST; have++) { newShift(t, { date: d, kind: k.id, start: k.start, end: k.end, rest: k.rest }); n++; } return n; }
/** Gives open shifts to people, within every limit, at most one a day each. Those with the fewest hours for their size of week come first;
 *  hours of the four weeks before count a little. When nobody is free, others are moved to make room. Returns { placed, open: [shift] }. */
export function assign(t, from, to) {
  const open = between(t.shifts, from, to).filter(s => !s.person), start = weekOf(from, t.begin), size = p => p.max || 2400, mine = new Map(t.people.map(p => [p.id, []])), past = new Map(t.people.map(p => [p.id, 0])), before = addDays(start, -28), a = addDays(start, -2), z = addDays(to, 9), ours = new Set(); let tries = 0;
  for (const s of t.shifts) if (s.person && mine.has(s.person)) { if (s.date >= a && s.date <= z) mine.get(s.person).push(s); if (s.date >= before && s.date < start) past.set(s.person, past.get(s.person) + length(s)); }
  const can = (p, s, list = mine.get(p.id)) => { tries++; return !list.some(x => x !== s && x.date === s.date) && !against(t, p, s, list); }, load = (p, s) => { const w = weekOf(s.date, t.begin); return (between(mine.get(p.id), w, addDays(w, 6)).reduce((n, x) => n + length(x), 0) + past.get(p.id) / 8) / size(p); };
  const give = (p, s) => { s.person = p.id; mine.get(p.id).push(s); ours.add(s); }, take = (p, s) => { s.person = ''; mine.set(p.id, mine.get(p.id).filter(x => x !== s)); }, best = (list, s) => list.map(p => [load(p, s), p]).sort((x, y) => x[0] - y[0])[0][1];
  const free = new Map(open.map(s => [s, new Set(t.people.filter(p => can(p, s)))])), left = new Set(open), stuck = [];
  while (left.size) { let s = null; for (const x of left) if (!s || free.get(x).size < free.get(s).size || (free.get(x).size === free.get(s).size && byTime(x, s) < 0)) s = x; left.delete(s); const list = [...free.get(s)]; if (!list.length) { stuck.push(s); continue; } const p = best(list, s); give(p, s); for (const x of left) if (free.get(x).has(p) && !can(p, x)) free.get(x).delete(p); }
  const squeeze = (s, depth, moved) => { const list = t.people.filter(p => can(p, s)); if (list.length) { give(best(list, s), s); return true; } if (!depth) return false; for (const p of t.people) for (const x of mine.get(p.id)) { if (tries > 400000) return false; if (!ours.has(x) || moved.has(x) || !can(p, s, mine.get(p.id).filter(y => y !== x))) continue; take(p, x); give(p, s); if (squeeze(x, depth - 1, new Set([...moved, x, s]))) return true; take(p, s); give(p, x); } return false; };
  const still = stuck.filter(s => !squeeze(s, 3, new Set([s]))); return { placed: open.length - still.length, open: still.sort(byTime) };
}
/** Copies the week before. People who are off or gone leave their shift open. Shifts already there stay, and are not doubled. */
export function copyWeek(t, from) { const old = between(t.shifts, addDays(from, -7), addDays(from, -1)), same = s => [s.date, s.kind, s.start, s.end, s.person].join('|'), have = new Map(); let n = 0; for (const s of between(t.shifts, from, addDays(from, 6))) have.set(same(s), (have.get(same(s)) ?? 0) + 1); for (const s of old) { if (t.shifts.length >= MOST) break; const date = addDays(s.date, 7), x = { date, kind: s.kind, start: s.start, end: s.end, rest: s.rest, person: s.person && !isOff(t, s.person, date) ? s.person : '', note: s.note }, k = have.get(same(x)) ?? 0; if (k) { have.set(same(x), k - 1); continue; } newShift(t, x); n++; } return n; }

/* ---------- hours worked ---------- */
export const newWork = (t, w) => { const x = { id: 'w' + t.next++, person: '', date: '', start: 0, end: 0, rest: 0, note: '', ...w }; t.work.push(x); return x; };
/** Entries of one person, oldest first, each with its counted minutes and how many of them are overtime: [{ w, mins, over }]. Whole weeks are counted, so a month can begin in the middle of one. */
export function hours(t, id, from, to) {
  const out = [], list = between(t.work, weekOf(from, t.begin), to).filter(w => w.person === id).sort(byTime); let week = '', day = '', inWeek = 0, inDay = 0;
  for (const w of list) { const k = weekOf(w.date, t.begin); if (k !== week) { week = k; inWeek = 0; } if (w.date !== day) { day = w.date; inDay = 0; } const mins = t.round ? Math.round(length(w) / t.round) * t.round : length(w), late = t.dayOver ? Math.min(mins, Math.max(0, inDay + mins - t.dayOver)) : 0, normal = mins - late, extra = t.weekOver ? Math.min(normal, Math.max(0, inWeek + normal - t.weekOver)) : 0; inDay += mins; inWeek += normal - extra; if (w.date >= from) out.push({ w, mins, over: late + extra }); } return out;
}
export function totals(t, p, from, to) { const list = hours(t, p.id, from, to), mins = list.reduce((n, x) => n + x.mins, 0), extra = list.reduce((n, x) => n + x.over, 0), planned = between(t.shifts, from, to).reduce((n, s) => n + (s.person === p.id ? length(s) : 0), 0); return { list, mins, over: extra, planned, days: new Set(list.map(x => x.w.date)).size, pay: Math.round(p.rate * (mins - extra + extra * t.factor) / 60) }; }
/** Writes planned shifts down as worked, up to today, for days on which that person has nothing written yet. id '' = everyone. */
export function fromRota(t, id, from, to) { const has = new Set(t.work.map(w => w.person + w.date)), list = between(t.shifts, from, to).filter(s => s.person && (!id || s.person === id) && !has.has(s.person + s.date)).sort(byTime).slice(0, MOST - t.work.length); for (const s of list) newWork(t, { person: s.person, date: s.date, start: s.start, end: s.end, rest: s.rest, note: s.note }); return list.length; }
/** Two entries of one person at the same time. */
export function doubles(list) { const l = [...list].sort((a, b) => begins(a) - begins(b)), out = []; let last = null; for (const w of l) { if (last && begins(w) < ends(last)) out.push(w); if (!last || ends(w) > ends(last)) last = w; } return out; }
/** The clock: { person, t: when it began, rest: ms of finished breaks, pause: when the break began or 0 }. Times in ms. */
export function clockTo(on, now) { const d = new Date(on.t), start = d.getHours() * 60 + d.getMinutes(), all = Math.max(0, Math.round((now - on.t) / 60000)), rest = Math.round((on.rest + (on.pause ? now - on.pause : 0)) / 60000), mins = Math.min(all, 1439); return { date: dateOf(d), start, end: (start + mins) % 1440, rest: Math.min(rest, mins), all, long: all > 16 * 60 }; }

/* ---------- to take along ---------- */
const ics = s => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'), fold = l => { const out = []; let line = '', n = 0; for (const c of l) { const k = c.codePointAt(0) < 128 ? 1 : c.codePointAt(0) < 2048 ? 2 : c.codePointAt(0) < 65536 ? 3 : 4; if (n + k > 74) { out.push(line); line = ' '; n = 1; } line += c; n += k; } out.push(line); return out.join('\r\n'); };
/** A calendar file. title: shift -> words. now: '20260316T100000Z'. */
export function calendar(t, list, title, now) { const at = m => { const d = new Date(m * 60000).toISOString(); return d.slice(0, 16).replace(/[-:]/g, '') + '00'; }; return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Timesheet and Shift Planner//EN', ...list.flatMap(s => ['BEGIN:VEVENT', `UID:${t.id}-${s.id}@open.solversboard.com`, `DTSTAMP:${now}`, `DTSTART:${at(begins(s))}`, `DTEND:${at(ends(s))}`, `SUMMARY:${ics(title(s))}`, ...(s.note ? [`DESCRIPTION:${ics(s.note)}`] : []), 'END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'; }
const dec = m => Math.round(m / 60 * 100) / 100;
/** w: words. Hours as decimals, for sums in Excel. */
export function hourRows(t, people, from, to, w) { const money = people.some(p => p.rate), rows = [[w.person, w.date, w.start, w.end, w.rest, w.hours, w.over, w.note]], sum = [[w.person, w.days, w.planned, w.hours, w.over, ...(money ? [w.rate, w.pay, w.currency] : [])]]; for (const p of people) { const s = totals(t, p, from, to); for (const x of s.list) rows.push([p.name, x.w.date, hhmm(x.w.start), hhmm(x.w.end), x.w.rest, dec(x.mins), dec(x.over), x.w.note]); const k = 10 ** decimals(t.currency); sum.push([p.name, s.days, dec(s.planned), dec(s.mins), dec(s.over), ...(money ? [p.rate / k, s.pay / k, t.currency] : [])]); } return { rows, sum }; }
export function rotaRows(t, days, label, w) { const cell = (id, d) => t.shifts.filter(s => s.person === id && s.date === d).sort(byTime).map(label).join('; '), rows = [[w.person, ...days, w.hours]]; for (const p of t.people) rows.push([p.name, ...days.map(d => cell(p.id, d)), dec(t.shifts.reduce((n, s) => n + (s.person === p.id && days.includes(s.date) ? length(s) : 0), 0))]); if (days.some(d => cell('', d))) rows.push([w.open, ...days.map(d => cell('', d)), '']); return rows; }

/* ---------- saved data ---------- */
const text = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, lo, hi, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or), whole = (...a) => Math.round(num(...a)), day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(stamp(v)) && addDays(v, 0) === v, arr = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
/** Checks a team from storage or a backup; damaged parts are left out. */
export function clean(b) {
  if (!b || typeof b !== 'object' || typeof b.id !== 'string') return null; const ids = new Set(); let top = 0; const fresh = (x, k) => typeof x.id === 'string' && new RegExp(`^${k}\\d{1,9}$`).test(x.id) && !ids.has(x.id) && !!ids.add(x.id) && (top = Math.max(top, +x.id.slice(1)), true), times = x => ({ start: whole(x.start, 0, 1439, 0), end: whole(x.end, 0, 1439, 0), rest: whole(x.rest, 0, 1440, 0) });
  const d = { id: b.id, name: text(b.name), changed: whole(b.changed, 0, 1e14, 0), currency: CURRENCIES.includes(b.currency) ? b.currency : 'USD', next: 1, begin: [0, 5, 6].includes(b.begin) ? b.begin : 0, gap: num(b.gap, 0, 24, 11), most: whole(b.most, 0, 7, 6), dayOver: whole(b.dayOver, 0, 1440, 0), weekOver: whole(b.weekOver, 0, 10080, 0), factor: num(b.factor, 1, 5, 1.5), round: [0, 5, 6, 10, 15, 30].includes(b.round) ? b.round : 0, people: [], kinds: [], shifts: [], work: [], off: [], on: [] };
  for (const x of arr(b.kinds).slice(0, KINDS)) if (text(x.name).trim() && fresh(x, 'k')) d.kinds.push({ id: x.id, name: text(x.name), ...times(x), color: COLORS.includes(x.color) ? x.color : COLORS[d.kinds.length % COLORS.length], need: Array.from({ length: 7 }, (_, i) => whole(x.need?.[i], 0, 99, 0)) }); const kinds = new Set(d.kinds.map(k => k.id));
  for (const x of arr(b.people).slice(0, PEOPLE)) if (text(x.name).trim() && fresh(x, 'p')) d.people.push({ id: x.id, name: text(x.name, 80), rate: whole(x.rate, 0, 1e12, 0), max: whole(x.max, 0, 10080, 0), days: Array.from({ length: 7 }, (_, i) => x.days?.[i] !== false), not: Array.isArray(x.not) ? x.not.filter(k => kinds.has(k)) : [] }); const who = new Set(d.people.map(p => p.id));
  for (const x of arr(b.shifts).slice(0, MOST)) if (day(x.date) && fresh(x, 's')) d.shifts.push({ id: x.id, date: x.date, kind: kinds.has(x.kind) ? x.kind : '', ...times(x), person: who.has(x.person) ? x.person : '', note: text(x.note, 200) }); for (const x of arr(b.work).slice(0, MOST)) if (day(x.date) && who.has(x.person) && fresh(x, 'w')) d.work.push({ id: x.id, person: x.person, date: x.date, ...times(x), note: text(x.note, 200) });
  for (const x of arr(b.off).slice(0, 2000)) if (day(x.from) && day(x.to) && x.from <= x.to && who.has(x.person) && fresh(x, 'o')) d.off.push({ id: x.id, person: x.person, from: x.from, to: x.to, note: text(x.note) }); for (const x of arr(b.on)) if (who.has(x.person) && !d.on.some(o => o.person === x.person) && num(x.t, 0, 1e14, 0)) d.on.push({ person: x.person, t: num(x.t, 0, 1e14, 0), rest: num(x.rest, 0, 1e14, 0), pause: num(x.pause, 0, 1e14, 0) }); d.next = Math.max(top + 1, whole(b.next, 1, 1e9, 1)); return d;
}
export function readBackup(s) { if (s?.app !== 'timesheet-planner' || !Array.isArray(s.teams)) return null; const list = s.teams.map(clean).filter(Boolean); return list.length ? list : null; }
