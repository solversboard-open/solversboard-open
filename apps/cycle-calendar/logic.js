// Cycles and weeks. A book is plain data; dates are texts such as 2027-04-20. All dates ahead are estimates.
export const FLOWS = ['spot', 'light', 'medium', 'heavy'];
export const SIGNS = ['cramps', 'head', 'back', 'breasts', 'tired', 'bloated', 'nausea', 'spots', 'low', 'cross', 'good', 'sleep', 'craving', 'burn', 'swollen'];
export const ENDS = ['birth', 'ended'];
/** The eight contacts the WHO suggests during a pregnancy (2016), in weeks. */
export const CONTACTS = [12, 20, 26, 30, 34, 36, 38, 40];
export const addDays = (s, n) => new Date(Date.parse(s) + n * 86400000).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const day = s => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s ? s : ''), str = (s, n) => String(s ?? '').slice(0, n), int = (v, a, b, other) => { const n = Math.round(Number(v)); return n >= a && n <= b ? n : other; }, list = v => (Array.isArray(v) ? v : []), byDate = k => (a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0);
/** Checks a book from the browser or a file and puts it in order. */
export function clean(b) {
  const s = b?.set ?? {}, out = { set: { len: int(s.len, 15, 60, 0), days: int(s.days, 1, 14, 0), likely: s.likely === true, plain: s.plain !== false, own: [...new Set(list(s.own).map(x => str(x, 40).trim()).filter(Boolean))].slice(0, 30), week: [0, 1, 6].includes(s.week) ? s.week : 1 }, periods: [], days: {}, visits: [], preg: [], waves: [], kicks: [] };
  for (const p of list(b?.periods)) { const start = day(p?.start); if (!start || out.periods.some(q => q.start === start)) continue; const end = day(p.end); out.periods.push({ start, end: end >= start && between(start, end) < 60 ? end : '', skip: p.skip === true }); } out.periods.sort(byDate('start')); out.periods = out.periods.slice(-600);
  for (const [k, d] of Object.entries(b?.days ?? {})) { if (!day(k) || !d) continue; const x = { flow: FLOWS.includes(d.flow) ? d.flow : '', pain: int(d.pain, 0, 3, 0), signs: [...new Set(list(d.signs).map(q => str(q, 40)))].filter(Boolean).slice(0, 40), temp: /^\d{2,3}([.,]\d{1,2})?$/.test(d.temp ?? '') ? d.temp : '', weight: /^\d{2,3}([.,]\d{1,2})?$/.test(d.weight ?? '') ? d.weight : '', note: str(d.note, 1000) }; if (x.flow || x.pain || x.signs.length || x.temp || x.weight || x.note.trim()) out.days[k] = x; }
  for (const v of list(b?.visits)) if (day(v?.date)) out.visits.push({ id: str(v.id, 40) || v.date, date: v.date, time: /^\d\d:\d\d$/.test(v.time ?? '') ? v.time : '', what: str(v.what, 120), who: str(v.who, 120), note: str(v.note, 1000), done: v.done === true }); out.visits.sort((x, y) => byDate('date')(x, y) || byDate('time')(x, y));
  for (const p of list(b?.preg)) { const due = day(p?.due); if (!due) continue; out.preg.push({ due, end: day(p.end), how: ENDS.includes(p.how) ? p.how : '' }); } out.preg.sort(byDate('due')); for (const w of list(b?.waves)) if (Number(w?.from) > 0) out.waves.push({ from: Number(w.from), to: Number(w.to) >= Number(w.from) ? Number(w.to) : 0 }); out.waves = out.waves.slice(-300); for (const k of list(b?.kicks)) if (Number(k?.from) > 0) out.kicks.push({ from: Number(k.from), to: Number(k.to) || 0, n: int(k.n, 0, 999, 0) }); out.kicks = out.kicks.slice(-300); return out;
}
const middle = l => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2); };
export const daysOf = p => (p.end ? between(p.start, p.end) + 1 : 0);
/** The first day of a pregnancy as it is counted: 280 days before the date of birth. */
export const pregStart = p => addDays(p.due, -280);
export const pregnant = (b, on) => b.preg.find(p => pregStart(p) <= on && (!p.end || p.end > on)) ?? null;
/** The last day with bleeding that was written down for a period nobody ended. */
const bled = (b, p, before) => Object.keys(b.days).filter(d => d >= p.start && d < before && between(p.start, d) < 15 && b.days[d].flow && b.days[d].flow !== 'spot').sort().at(-1) ?? '';
/** Every period with the length of the cycle it began. use: counts for the guess. why: 'skip', 'preg' or 'off' (a period is probably missing) when not. */
export function cycles(b) { return b.periods.map((q, i) => { const n = b.periods[i + 1], p = q.end || !n ? q : { ...q, end: bled(b, q, n.start) }, len = n ? between(p.start, n.start) : 0, why = !len ? '' : p.skip ? 'skip' : b.preg.some(g => pregStart(g) < n.start && (g.end || g.due) > p.start) ? 'preg' : len < 15 || len > 60 ? 'off' : ''; return { ...p, len, days: daysOf(p), why, use: len > 0 && !why }; }); }
/** What is usual, from the last six cycles that count: { len, min, max, days, n, rough }. With fewer than three it is only a rough guess. */
export function usual(b) {
  const c = cycles(b), l = c.filter(x => x.use).slice(-6).map(x => x.len), d = c.filter(x => x.days && x.days <= 14).slice(-6).map(x => x.days), days = d.length ? middle(d) : b.set.days || 5; if (l.length < 3) { const len = b.set.len || (l.length ? middle(l) : 28); return { len, min: Math.min(len - 4, ...l), max: Math.max(len + 4, ...l), days, n: l.length, rough: true }; }
  const len = middle(l); return { len, min: Math.min(len - 1, ...l), max: Math.max(len + 1, ...l), days, n: l.length, rough: false };
}
/** The next periods: [{ first, likely, last, days }], the range grows with every step. Nothing during a pregnancy, or when the last period is long ago. */
export function ahead(b, today, n = 6) {
  const last = b.periods.at(-1); if (!last || last.start > today || pregnant(b, today) || b.preg.some(p => (p.end || p.due) > last.start)) return []; const u = usual(b); if (between(last.start, today) > u.max + 45) return []; const out = []; for (let k = 1; k <= n; k++) { const w = Math.sqrt(k), likely = addDays(last.start, k * u.len); out.push({ first: addDays(likely, -Math.round((u.len - u.min) * w)), likely, last: addDays(likely, Math.round((u.max - u.len) * w)), days: u.days }); } return out;
}
/** Days when pregnancy is more likely, a wide guess: the egg comes about 14 days before a period, and seed lives up to 5 days. */
export const fertile = e => ({ from: addDays(e.first, -19), to: addDays(e.last, -13) });
/** Where somebody is today. */
export function now(b, today) {
  const p = pregnant(b, today); if (p) return { is: 'preg', p, ...weeks(p, today) }; const last = b.periods.filter(q => q.start <= today).at(-1); if (!last) return { is: 'empty' }; const e = ahead(b, today), born = b.preg.filter(q => q.end && q.end <= today && q.end > last.start).at(-1); if (born) return { is: 'after', p: born, days: between(born.end, today) }; const on = !last.end && between(last.start, today) < 15; return { is: 'cycle', day: between(last.start, today) + 1, on, last, next: e[0] ?? null, late: e[0] && today > e[0].last ? between(e[0].last, today) : 0 };
}
/** Weeks and days, as a clinic counts them. */
export function weeks(p, on) { const n = 280 - between(on, p.due), w = Math.floor(n / 7); return { n, w, d: n - w * 7, left: between(on, p.due), third: w < 14 ? 1 : w < 28 ? 2 : 3 }; }
export const weekDays = (p, w) => ({ from: addDays(pregStart(p), w * 7), to: addDays(pregStart(p), w * 7 + 6) });
/** The date of birth from what somebody knows: first day of the last period, the day it began, or the clinic's own date. */
export const dueFrom = (by, s) => (by === 'last' ? addDays(s, 280) : by === 'began' ? addDays(s, 266) : s);
/** What stands on each day of a stretch: { 'date': { period, open, maybe, likely, fertile, visit, flow, wrote } }. */
export function marks(b, from, to, today) {
  const m = {}, at = (d, k, v = true) => { if (d >= from && d <= to) (m[d] ??= {})[k] = v; }, fill = (a, z, k) => { for (let d = a < from ? from : a; d <= z && d <= to; d = addDays(d, 1)) at(d, k); }, u = usual(b);
  for (const p of b.periods) { fill(p.start, p.end || p.start, 'period'); if (!p.end && between(p.start, today) < 15) fill(addDays(p.start, 1), addDays(p.start, Math.max(u.days - 1, between(p.start, today))), 'open'); } for (const e of ahead(b, today, 14)) { fill(e.likely, addDays(e.likely, e.days - 1), 'likely'); fill(e.first, addDays(e.last, e.days - 1), 'maybe'); if (b.set.likely) { const f = fertile(e); fill(f.from, f.to, 'fertile'); } } for (const v of b.visits) at(v.date, 'visit'); for (const p of b.preg) if (!p.end) at(p.due, 'due'); for (const [d, x] of Object.entries(b.days)) { if (x.flow) at(d, 'flow', x.flow); if (x.flow && x.flow !== 'spot' && !pregnant(b, d)) at(d, 'period'); if (x.pain || x.signs.length || x.note || x.temp || x.weight) at(d, 'wrote'); } return m;
}
const near = (b, d) => b.periods.find(p => d >= addDays(p.start, -2) && d <= addDays(p.end || (between(p.start, d) < 15 ? d : p.start), 2));
/** Writes a day down. Bleeding (more than spots) also begins or stretches a period, except in a pregnancy. Changes the book. */
export function writeDay(b, d, x) { b.days[d] = x; if (!x.flow || x.flow === 'spot' || pregnant(b, d)) return; const p = near(b, d); if (!p) b.periods.push({ start: d, end: '', skip: false }); else if (d < p.start) p.start = d; else if (p.end && d > p.end) p.end = d; b.periods.sort(byDate('start')); }
/** Does a new period run into one that is there? Returns that one. */
export const clash = (b, start, end, but) => b.periods.find(p => p !== but && start <= addDays(p.end || p.start, 5) && (end || start) >= addDays(p.start, -5)) ?? null;
/** When signs come: [{ sign, days, cycles, when: 'first' (days 1 to 5), 'before' (the 7 days before) or '' }]. */
export function patterns(b) { const c = cycles(b).filter(x => x.len && x.why !== 'preg' && x.why !== 'off'), m = new Map(); for (const [d, x] of Object.entries(b.days)) { const y = c.find(q => q.start <= d && between(q.start, d) < q.len); if (!y) continue; for (const s of [...x.signs, ...(x.pain ? ['pain'] : [])]) { const a = m.get(s) ?? { sign: s, days: 0, in: new Set(), first: 0, before: 0 }, k = between(y.start, d); a.days++; a.in.add(y.start); if (k < 5) a.first++; else if (y.len - k <= 7) a.before++; m.set(s, a); } } return [...m.values()].map(a => ({ sign: a.sign, days: a.days, cycles: a.in.size, when: a.in.size < 2 ? '' : a.first / a.days >= 0.6 ? 'first' : a.before / a.days >= 0.6 ? 'before' : '' })).sort((x, y) => y.cycles - x.cycles || y.days - x.days); }
/** Contractions of the last hours: [{ from, to, long, gap }] in seconds, newest first, and what is usual for the last six. */
export function waves(b, at, hours = 6) { const l = b.waves.filter(w => w.from > at - hours * 3600000), rows = l.map((w, i) => ({ ...w, long: w.to ? Math.round((w.to - w.from) / 1000) : 0, gap: i ? Math.round((w.from - l[i - 1].from) / 1000) : 0 })), six = rows.slice(-6), mean = v => (v.length ? Math.round(v.reduce((a, c) => a + c, 0) / v.length) : 0); return { rows: rows.reverse(), long: mean(six.filter(w => w.long).map(w => w.long)), gap: mean(six.filter(w => w.gap).map(w => w.gap)) }; }
/** What goes into a calendar file. */
export function dates(b, today, words) { const out = b.visits.filter(v => v.date >= today && !v.done).map(v => ({ id: v.id, date: v.date, time: v.time, text: b.set.plain ? words.plain : v.what || words.visit, note: b.set.plain ? '' : [v.who, v.note].filter(Boolean).join('\n'), ring: v.time ? 120 : -480 })); if (words.next) for (const e of ahead(b, today, 6)) if (e.likely >= today) out.push({ id: 'p' + e.likely, date: addDays(e.likely, -1), text: b.set.plain ? words.plain : words.next, ring: -480 }); const p = pregnant(b, today); if (p && !b.set.plain) out.push({ id: 'due', date: p.due, text: words.due }); return out; }
/** Joins a backup with what is there; what is there wins on the same day. */
export function join(a, b) { return clean({ ...a, set: { ...a.set, own: [...a.set.own, ...b.set.own] }, periods: [...a.periods, ...b.periods.filter(p => !clash(a, p.start, p.end))], days: { ...b.days, ...a.days }, visits: [...a.visits, ...b.visits.filter(v => !a.visits.some(q => q.id === v.id))], preg: [...a.preg, ...b.preg.filter(p => !a.preg.some(q => Math.abs(between(q.due, p.due)) < 200))], waves: a.waves.length ? a.waves : b.waves, kicks: a.kicks.length ? a.kicks : b.kicks }); }
/** A made-up book to look around in. */
export function example(today) { const lens = [28, 30, 27, 29, 28, 31, 29], b = clean({}); let d = addDays(today, -lens.reduce((a, c) => a + c, 0) - 11); for (const [i, l] of [...lens, 0].entries()) { b.periods.push({ start: d, end: addDays(d, 3 + (i % 3)), skip: false }); b.days[d] = { flow: 'medium', pain: 1 + (i % 2), signs: ['cramps'], temp: '', weight: '', note: '' }; if (l) b.days[addDays(d, l - 2)] = { flow: '', pain: 0, signs: ['tired', ...(i % 2 ? ['head'] : [])], temp: '', weight: '', note: '' }; d = addDays(d, l); } b.visits.push({ id: 'ex', date: addDays(today, 12), time: '10:30', what: 'Check-up', who: 'Clinic', note: '', done: false }); return clean(b); }
