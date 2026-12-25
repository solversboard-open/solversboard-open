// The book of a family: readings, medicines, vaccinations, visits. Keeps and counts, never judges: ranges come from the person. No browser features, so it can be tested in Node. Days are "2027-03-15", moments "2027-03-15T08:10", always the clock of the place.
export const PEOPLE = 30;
export const READS = 10000;
export const MEDS = 200;
export const CARE = 1000;
const two = n => String(n).padStart(2, '0'), MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], DAY = 86400000;

/* ---------- days ---------- */
export const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m) return null; const n = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(n).toISOString().slice(0, 10) === s ? n / DAY : null; };
export const dayOf = n => new Date(n * DAY).toISOString().slice(0, 10);
export const addDays = (s, n) => dayOf(parseDay(s) + n);
export const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number), all = y * 12 + m - 1 + n, Y = Math.floor(all / 12), M = all % 12; return `${String(Y).padStart(4, '0')}-${two(M + 1)}-${two(Math.min(d, new Date(Date.UTC(Y, M + 1, 0)).getUTCDate()))}`; };
export const between = (a, b) => parseDay(b) - parseDay(a);
export const weekday = s => (parseDay(s) + 4) % 7;     // 0 is Sunday
/** Age on a day: { y, m, w, d } with whole years, months, weeks and days since birth, or null. */
export function age(born, on) { if (parseDay(born) === null || on < born) return null; let m = (+on.slice(0, 4) - +born.slice(0, 4)) * 12 + +on.slice(5, 7) - +born.slice(5, 7); if (addMonths(born, m) > on) m--; const d = between(born, on); return { y: Math.floor(m / 12), m, w: Math.floor(d / 7), d }; }
/** Finds a day in a text: { day, rest }. mdy: 3/12 is March 12. A day without a year is the last one that is not in the future. */
export function takeDay(s, today, mdy = false) {
  let x, y, m, d; if ((x = /(?<!\d)(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s))) [, y, m, d] = x; else if ((x = /(?<![\d,.])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/.exec(s))) { [, d, , m, y] = x; if (mdy ? +d <= 12 : +m > 12) [d, m] = [m, d]; }
  else if ((x = /(?<![\d,./])(\d{1,2})(?:st|nd|rd|th)?[ -](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:[ ,-]+(\d{4}|\d{2})(?![\d:/]))?/i.exec(s))) { d = x[1]; m = MONTHS.indexOf(x[2].toLowerCase()) + 1; y = x[3]; } else if ((x = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?(?![\d:/])/i.exec(s))) { m = MONTHS.indexOf(x[1].toLowerCase()) + 1; d = x[2]; y = x[3]; } else return { day: '', rest: s };
  const year = y ? (+y < 100 ? 2000 + +y : +y) : +today.slice(0, 4); let day = `${year}-${two(m)}-${two(d)}`; if (!y && day > today) day = `${year - 1}-${two(m)}-${two(d)}`; if (parseDay(day) === null || year < 1900 || year > 2200) return { day: '', rest: s }; return { day, rest: s.slice(0, x.index) + ' ' + s.slice(x.index + x[0].length) };
}
/** Finds a time: "8:05", "20:00:10", "8 pm", "8.30am". { time, rest } */
export function takeTime(s) { const x = /(?<![\d.,/])(\d{1,2})(?:[:.h](\d{2})(?::\d\d(?:\.\d+)?)?)?\s*(am|pm|a\.m\.|p\.m\.)(?![a-z])|(?<![\d.,/])(\d{1,2})[:h](\d{2})(?::\d\d(?:\.\d+)?)?(?![\d])/i.exec(s); if (!x) return { time: '', rest: s }; let h = +(x[1] ?? x[4]); const m = +(x[2] ?? x[5] ?? 0); if (x[3]) { if (h > 12 || !h) return { time: '', rest: s }; h = h % 12 + (/p/i.test(x[3]) ? 12 : 0); } return h < 24 && m < 60 ? { time: `${two(h)}:${two(m)}`, rest: s.slice(0, x.index).replace(/(^|\s)T$/, ' ') + ' ' + s.slice(x.index + x[0].length) } : { time: '', rest: s }; }
/** Several times of a day: "8, 14:00, 8pm" to ['08:00', '14:00', '20:00'], or null when a part can't be read. */
export function readTimes(s) { const out = new Set(); for (const part of s.split(/[,;+]|\band\b/i)) { if (!part.trim()) continue; const x = takeTime(part), plain = /^\s*(\d{1,2})(?:[.:](\d\d))?\s*$/.exec(part), v = x.time && !x.rest.trim() ? x.time : plain && +plain[1] < 24 && +(plain[2] ?? 0) < 60 ? `${two(plain[1])}:${plain[2] ?? '00'}` : ''; if (!v) return null; out.add(v); } return out.size <= 12 ? [...out].sort() : null; }

/* ---------- readings ---------- */
const same = [1, 0], lb = 0.45359237, inch = 2.54;
// units: name to [factor, added, digits]: base = (value + added) * factor. limits: what a measuring device can sensibly show, in the first unit.
export const KINDS = {
  bp: { units: { mmHg: [...same, 0] }, limits: [[50, 300], [25, 200], [25, 250]] },
  sugar: { units: { 'mmol/L': [...same, 1], 'mg/dL': [1 / 18.0182, 0, 0] }, limits: [[1, 45]] },
  weight: { units: { kg: [...same, 1], lb: [lb, 0, 1] }, limits: [[0.4, 350]] },
  temp: { units: { '°C': [...same, 1], '°F': [5 / 9, -32, 1] }, limits: [[30, 43.5]] },
  pulse: { units: { '/min': [...same, 0] }, limits: [[25, 250]] },
  oxygen: { units: { '%': [...same, 0] }, limits: [[50, 100]] },
  height: { units: { cm: [...same, 1], in: [inch, 0, 1] }, limits: [[25, 250]] },
  other: { units: {}, limits: [] }, feel: { units: {}, limits: [] }
};
export const LIST = Object.keys(KINDS);
export const WHEN = ['', 'fasting', 'before', 'after', 'bed'];
export const convert = (k, v, from, to) => { const u = KINDS[k].units; if (from === to || !u[from] || !u[to]) return v; const n = (v + u[from][1]) * u[from][0] / u[to][0] - u[to][1], d = 10 ** u[to][2]; return Math.round(n * d) / d; };
export const digits = (k, u) => KINDS[k].units[u]?.[2] ?? 2;
/** Looks for slips of the finger. '' when it looks right, 'swap' when the lower pressure is not lower, 'odd' when a device would hardly show it. */
export function doubt(k, v, u) { if (k === 'bp' && v[1] >= v[0]) return 'swap'; const first = Object.keys(KINDS[k].units)[0]; return KINDS[k].limits.some(([lo, hi], i) => { if (v[i] === undefined || v[i] === null) return false; const n = convert(k, v[i], u, first); return n < lo || n > hi; }) ? 'odd' : ''; }
/** Is a reading inside the range the person typed? null when there is no range for it, otherwise -1, 0 or 1. goal: { u, r: [low, high, second low, second high] }; the second pair is the lower pressure, or sugar after a meal. */
export function inside(goal, r) { if (!goal || !r.v.length) return null; const [a, b, c, d] = goal.r, test = (v, lo, hi) => (lo === null && hi === null ? null : hi !== null && v > hi ? 1 : lo !== null && v < lo ? -1 : 0), v = r.v.map(x => (x === null ? null : convert(r.k, x, r.u, goal.u))); if (r.k === 'bp') { const l = [test(v[0], a, b), test(v[1], c, d)].filter(x => x !== null); return !l.length ? null : l.includes(1) ? 1 : l.includes(-1) ? -1 : 0; } return r.k === 'sugar' && r.w === 'after' ? test(v[0], c, d) : test(v[0], a, b); }
export const readsOf = (p, k, name = '', from = '', to = '9') => p.reads.filter(r => r.k === k && (k !== 'other' || same1(r.name, name)) && r.at >= from && r.at.slice(0, 10) <= to).sort((a, b) => a.at.localeCompare(b.at)); const same1 = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const othersOf = p => [...new Map(p.reads.filter(r => r.k === 'other').map(r => [r.name.trim().toLowerCase(), r.name.trim()])).values()].sort((a, b) => a.localeCompare(b));
const mean = l => (l.length ? l.reduce((n, x) => n + x, 0) / l.length : null);
/** Numbers for a list of readings of one kind, in unit u. */
export function sums(reads, k, u, goal) {
  const cols = k === 'bp' ? 3 : 1, val = r => r.v.map(x => (x === null || x === undefined ? null : convert(k, x, r.u, k === 'other' ? r.u : u))), avg = l => Array.from({ length: cols }, (_, i) => mean(l.map(r => val(r)[i]).filter(x => x !== null && x !== undefined))), all = i => reads.map(r => val(r)[i]).filter(x => x !== null && x !== undefined), am = reads.filter(r => r.at.slice(11) < '12:00'), pm = reads.filter(r => r.at.slice(11) >= '12:00'), judged = reads.map(r => inside(goal, r)).filter(x => x !== null);
  return { n: reads.length, avg: avg(reads), min: Array.from({ length: cols }, (_, i) => (all(i).length ? Math.min(...all(i)) : null)), max: Array.from({ length: cols }, (_, i) => (all(i).length ? Math.max(...all(i)) : null)), am: am.length && pm.length ? avg(am) : null, pm: am.length && pm.length ? avg(pm) : null, days: new Set(reads.map(r => r.at.slice(0, 10))).size, judged: judged.length, good: judged.filter(x => !x).length, high: judged.filter(x => x > 0).length, low: judged.filter(x => x < 0).length, when: k === 'sugar' ? WHEN.map(w => [w, avg(reads.filter(r => r.w === w))[0], reads.filter(r => r.w === w).length]).filter(x => x[2]) : [] };
}
/** Weight for height (kg/m²) for grown-ups, from the newest weight and height, or null. */
export function bmi(p, today) { const a = age(p.born, today), last = k => readsOf(p, k).at(-1), w = last('weight'), h = last('height'); if (!w || !h || (a && a.y < 18)) return null; return convert('weight', w.v[0], w.u, 'kg') / (convert('height', h.v[0], h.u, 'cm') / 100) ** 2; }
const flat = v => (v === null || v === undefined ? '' : String(v).trim()), HEAD = { date: /^(date|day|datum|fecha|tarehe|measurement date|measured at|timestamp|date.?time)/i, time: /^(time|hour|heure|hora|uhrzeit)/i, a: /^(sys|upper|top|sbp|value|reading|result|glucose|sugar|blood (sugar|glucose)|weight|temp|spo2|oxygen|height|amount)/i, b: /^(dia|lower|bottom|dbp)/i, c: /^(pulse|heart|hr\b|bpm|pr\b)/i, n: /^(note|comment|remark|memo)/i };
/** Reads old readings from a table or from lines such as "12/3/2027 8:10 130/85 72 after a walk". rows: arrays of cells. Returns { list, left: rows that were not understood }. */
export function readReadings(rows, { k, u, name = '', today, mdy = false, newId }) {
  const list = [], left = [], num = s => { const m = /^[^\d-]*(\d+(?:[.,]\d+)?)/.exec(s); return m ? +m[1].replace(',', '.') : NaN; }, start = rows.findIndex(r => r.filter(c => Object.values(HEAD).some(h => h.test(flat(c)))).length >= 2 && r.some(c => HEAD.date.test(flat(c)))), at = {}; if (start >= 0) rows[start].forEach((c, i) => { for (const [key, h] of Object.entries(HEAD)) if (at[key] === undefined && h.test(flat(c))) { at[key] = i; break; } }); const table = start >= 0 && at.a !== undefined; let last = '';
  for (const row of table ? rows.slice(start + 1) : rows) {
    const line = row.map(flat).filter(Boolean).join('  '); if (!line) continue; const from = table ? [at.date, at.time].map(i => flat(row[i])).join(' ') : line, d = takeDay(from, today, mdy), c = takeTime(d.rest); let v = [], note = ''; if (d.day) last = d.day; const day = d.day || (table ? '' : last);
    if (table) { v = [at.a, ...(k === 'bp' ? [at.b, at.c] : [])].map(i => num(flat(row[i]))); note = flat(row[at.n]); const pair = /(\d{2,3})\s*[/\\]\s*(\d{2,3})/.exec(flat(row[at.a])); if (k === 'bp' && pair) v = [+pair[1], +pair[2], v[2]]; }
    else { const m = k === 'bp' ? /(?<!\d)(\d{2,3})\s*(?:\/|\\|-|\bover\b|\s)\s*(\d{2,3})(?!\d)(?:[\s,;/(]*(?:p|pulse|hr|bpm)?[:\s]*(\d{2,3})(?!\d)\s*(?:bpm\b|\/ ?min\b)?\)?)?/i.exec(c.rest) : /(?<![\d.,])(\d+(?:[.,]\d+)?)(?!\d)\s*(?:mmol\/l|mg\/dl|kg|lbs?|°?[cf]\b|%|cm)?/i.exec(c.rest); if (m) { v = k === 'bp' ? [+m[1], +m[2], m[3] ? +m[3] : NaN] : [num(m[1])]; note = (c.rest.slice(0, m.index) + ' ' + c.rest.slice(m.index + m[0].length)).replace(/^[\s,;:.–-]+|[\s,;:–-]+$/g, '').replace(/\s+/g, ' '); } }
    const need = k === 'bp' ? 2 : 1; if (!day || day > today || v.length < need || v.slice(0, need).some(x => !Number.isFinite(x)) || doubt(k, v.slice(0, need), u)) { left.push(line.slice(0, 200)); continue; } if (k === 'bp') v = [v[0], v[1], Number.isFinite(v[2]) && v[2] >= 25 && v[2] <= 250 ? v[2] : null]; else v = [v[0]]; const w = k === 'sugar' ? (/fast/i.test(note) ? 'fasting' : /before/i.test(note) ? 'before' : /after/i.test(note) ? 'after' : /bed/i.test(note) ? 'bed' : '') : ''; list.push({ id: newId(), k, at: `${day}T${c.time || '08:00'}`, v, u, w, n: note.slice(0, 300), name });
  } return { list, left };
}
/** Adds readings that are not there yet. Returns how many. */
export function addReads(p, list) { const key = r => [r.k, r.at, r.v.join('/'), r.name].join('|'), have = new Set(p.reads.map(key)); let n = 0; for (const r of list) { if (p.reads.length >= READS || have.has(key(r))) continue; have.add(key(r)); p.reads.push(r); n++; } return n; }

/* ---------- medicines ---------- */
export const HOWS = ['day', 'n', 'week', 'need'];
export const newMed = (id, more = {}) => ({ id, name: '', strength: '', each: 1, form: '', why: '', note: '', how: 'day', n: 2, days: [1, 3, 5], times: ['08:00'], start: '', end: '', made: '', max: null, left: null, ...more });
export const onDay = (m, day) => m.how !== 'need' && (!m.start || day >= m.start) && (!m.end || day <= m.end) && (m.how === 'day' || (m.how === 'week' ? m.days.includes(weekday(day)) : between(m.start || day, day) % m.n === 0));
export const doseKey = (m, day, time) => `${day} ${time} ${m.id}`;
/** What should be taken on a day: [{ m, time, key, state: '' | '1' | '0', at }] in the order of the day. Doses that were ticked stay, also when the times changed later. */
export function slots(p, day) { const out = new Map(); for (const m of p.meds) if (onDay(m, day)) for (const time of m.times) out.set(doseKey(m, day, time), { m, time, state: '', at: '' }); for (const [key, s] of Object.entries(p.doses)) if (key.startsWith(day)) { const m = p.meds.find(x => x.id === key.slice(17)); if (m) out.set(key, { m, time: key.slice(11, 16), state: s[0], at: s.slice(2) }); } return [...out].map(([key, x]) => ({ key, ...x })).sort((a, b) => a.time.localeCompare(b.time) || a.m.name.localeCompare(b.m.name)); }
/** Ticks a dose: '1' taken, '0' left out, '' neither. What is left of the medicine follows. */
export function tick(p, m, key, state, at = '') { const was = p.doses[key]?.[0] ?? ''; if (state) p.doses[key] = state + (at ? ' ' + at : ''); else delete p.doses[key]; const step = (state === '1') - (was === '1'); if (m.left !== null && step) m.left = Math.max(0, Math.round((m.left - step * m.each) * 1000) / 1000); }
/** The day on which the medicine is not enough for a dose, counting from now, or null when it is not known or more than two years away. */
export function runsOut(p, m, today) { if (m.left === null || !(m.each > 0) || m.how === 'need' || (m.end && m.end < today)) return null; let left = m.left; for (let d = today, i = 0; i < 740; i++, d = addDays(d, 1)) { if (m.end && d > m.end) return null; if (!onDay(m, d)) continue; for (const time of m.times) { if (p.doses[doseKey(m, d, time)]) continue; left -= m.each; if (left < -1e-6) return d; } } return null; }
/** Doses that were due from one day to another, up to the moment `now`: { due, taken, skipped }. Counts from the day the medicine was entered. */
export function kept(p, m, from, now) { const out = { due: 0, taken: 0, skipped: 0 }, to = now.slice(0, 10), a = [from, m.made || from].sort().at(-1); for (let d = a, i = 0; d <= to && i < 400; i++, d = addDays(d, 1)) if (onDay(m, d)) for (const time of m.times) { const s = p.doses[doseKey(m, d, time)]?.[0]; if (!s && `${d}T${time}` > now) continue; out.due++; if (s === '1') out.taken++; if (s === '0') out.skipped++; } return out; }
export const active = (m, day) => !m.end || m.end >= day;
/** Medicines taken when needed: how often on a day, and the last time (at most a month back). */
export function asNeeded(p, m, day) { let n = 0, last = ''; const early = addDays(day, -31); for (const [key, s] of Object.entries(p.doses)) if (key.slice(17) === m.id && s[0] === '1' && key.slice(0, 10) >= early && key.slice(0, 10) <= day) { if (key.startsWith(day)) n++; const at = key.slice(0, 10) + 'T' + key.slice(11, 16); if (at > last) last = at; } return { n, last }; }

/* ---------- vaccinations and visits ---------- */
export const vaxState = (v, today) => (v.given ? 'given' : !v.due ? 'open' : v.due < today ? 'late' : v.due <= addDays(today, 30) ? 'soon' : 'later');
/** Reads a plan as on a clinic card: "6 weeks: this one, that one" or "12/3/2027: this one". Returns { list: [{ name, due }], left }. */
export function readPlan(text, born, today, mdy = false) {
  const list = [], left = []; for (const line of text.split(/\n/)) { if (!line.trim()) continue; const m = /^\s*(?:at |after )?(birth|\d+(?:[.,]\d+)?\s*(?:days?|weeks?|wks?|months?|mths?|years?|yrs?)(?:\s*(?:and\s*)?\d+\s*months?)?)\b(?:\s+old)?\s*[:–=-]?\s*(.+)$/i.exec(line); let due = '', names = ''; if (m && parseDay(born) !== null) { const n = m[1].toLowerCase() === 'birth' ? 0 : parseFloat(m[1].replace(',', '.')), more = +(/(\d+)\s*months?$/i.exec(m[1].replace(/^\S+\s*(?:years?|yrs?)/i, ''))?.[1] ?? 0); due = !n ? born : /day/i.test(m[1]) ? addDays(born, Math.round(n)) : /^\S+\s*w/i.test(m[1]) ? addDays(born, Math.round(n * 7)) : /^\S+\s*m/i.test(m[1]) ? addMonths(born, Math.round(n)) : addMonths(born, Math.round(n * 12) + more); names = m[2]; } else if (!m) { const x = takeDay(line, today, mdy); due = x.day; names = x.rest.replace(/^[\s:–=-]+|[\s:–=-]+$/g, ''); }
    const l = due ? names.split(/[,;](?![^(]*\))/).map(s => s.trim().slice(0, 120)).filter(s => /[\p{L}\d]/u.test(s)) : []; if (!l.length) { left.push(line.trim().slice(0, 200)); continue; } for (const name of l) list.push({ name, due }); } return { list, left };
}
/** What needs attention for a person: visits to come, vaccinations due, medicines running out. */
export function ahead(p, today, { visits = 60, supply = 10 } = {}) { const out = []; for (const v of p.visits) if (v.date >= today && v.date <= addDays(today, visits)) out.push({ kind: 'visit', day: v.date, time: v.time, x: v }); for (const v of p.vax) if (['late', 'soon'].includes(vaxState(v, today))) out.push({ kind: 'vax', day: v.due, x: v, late: v.due < today }); for (const m of p.meds) if (active(m, today)) { const d = runsOut(p, m, today); if (d && d <= addDays(today, supply)) out.push({ kind: 'supply', day: d, x: m, late: d <= today }); } return out.sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '').localeCompare(b.time ?? '')); }

/* ---------- calendar file ---------- */
const esc = s => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const w = new TextEncoder().encode(c).length; if (n + w > 73) { out.push(line); line = ' '; n = 1; } line += c; n += w; } return [...out, line].join('\r\n'); };
/** Reminders for medicines (repeating), visits and vaccinations to come. words(kind, x, person) gives { title, note }. what: { meds, care }. */
export function toIcs(people, today, now, words, what = { meds: true, care: true }) {
  const D = s => s.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = [], event = (id, w, start, more, alarms, place = '') => out.push('BEGIN:VEVENT', `UID:${id}@health-record-book`, `DTSTAMP:${stamp}`, start, ...more, `SUMMARY:${esc(w.title)}`, ...(place ? [`LOCATION:${esc(place)}`] : []), ...(w.note ? [`DESCRIPTION:${esc(w.note)}`] : []), ...alarms.flatMap(a => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(w.title)}`, `TRIGGER:${a}`, 'END:VALARM']), 'END:VEVENT'), exact = (d, t) => `DTSTART:${D(d)}T${t.replace(':', '')}00`, whole = d => `DTSTART;VALUE=DATE:${D(d)}`;
  for (const p of people) { if (what.meds) for (const m of p.meds) if (m.how !== 'need' && active(m, today)) { let first = m.start > today ? m.start : today; for (let i = 0; i < 400 && !onDay(m, first); i++) first = addDays(first, 1); if (!onDay(m, first)) continue; const rule = `RRULE:${m.how === 'week' ? `FREQ=WEEKLY;BYDAY=${m.days.map(d => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]).join(',')}` : `FREQ=DAILY${m.how === 'n' ? ';INTERVAL=' + m.n : ''}`}${m.end ? `;UNTIL=${D(m.end)}T235959` : ''}`; for (const t of m.times) event(`${p.id}-${m.id}-${t.replace(':', '')}`, words('med', m, p), exact(first, t), ['DURATION:PT5M', rule], ['PT0M']); }
    if (what.care) { for (const v of p.visits) if (v.date >= today) event(v.id, words('visit', v, p), v.time ? exact(v.date, v.time) : whole(v.date), v.time ? ['DURATION:PT1H'] : [], v.time ? ['-P1D', '-PT2H'] : ['PT8H'], ''); for (const v of p.vax) if (!v.given && v.due >= today) event(v.id, words('vax', v, p), whole(v.due), [], ['-P2D', 'PT8H']); } }
  return out.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Health Record Book//EN', ...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n' : '';
}

/* ---------- saved data ---------- */
export const newPerson = (id, more = {}) => ({ id, name: '', born: '', blood: '', geno: '', allergies: '', conditions: '', contact: '', doctor: '', notes: '', ask: '', changed: 0, goal: {}, reads: [], meds: [], doses: {}, vax: [], visits: [], ...more });
/** Units for a country. */
export const newUnits = land => ({ sugar: ['US', 'IN', 'BD', 'PK', 'JP', 'EG', 'BR', 'MX', 'DE', 'FR', 'IT', 'ES', 'PT', 'AT', 'BE', 'PL', 'TR', 'SA', 'AE', 'NG', 'GH', 'PH', 'ID', 'TH', 'KR', 'CO', 'AR', 'IL'].includes(land) ? 'mg/dL' : 'mmol/L', weight: land === 'US' || land === 'LR' ? 'lb' : 'kg', temp: land === 'US' || land === 'LR' ? '°F' : '°C', height: land === 'US' ? 'in' : 'cm' });
export const unitOf = (units, k) => units[k] ?? Object.keys(KINDS[k].units)[0] ?? '';
const text = (s, n) => (typeof s === 'string' ? s.slice(0, n) : ''), day = s => (parseDay(s) !== null ? s : ''), clock = s => (typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : ''), num = v => (Number.isFinite(v) ? v : null), arr = (l, n) => (Array.isArray(l) ? l.slice(0, n) : []), ids = l => { const seen = new Set(); return l.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id.length < 40 && !/[^\w-]/.test(x.id) && !seen.has(x.id) && seen.add(x.id)); };
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || d.id === 'me' || !Array.isArray(d.reads)) return null; const p = newPerson(d.id); for (const [k, n] of [['name', 80], ['blood', 20], ['geno', 20], ['allergies', 500], ['conditions', 500], ['contact', 200], ['doctor', 200], ['notes', 2000], ['ask', 2000]]) p[k] = text(d[k], n); p.born = day(d.born); p.changed = num(d.changed) ?? 0;
  for (const k of LIST) { const g = d.goal?.[k]; if (g && Array.isArray(g.r) && (KINDS[k].units[g.u] || k === 'other')) { const r = [0, 1, 2, 3].map(i => num(g.r[i])); if (k !== 'other' && r.some(x => x !== null)) p.goal[k] = { u: g.u, r }; } }
  for (const r of ids(arr(d.reads, READS))) { if (!KINDS[r.k] || parseDay(text(r.at, 10)) === null || !clock(text(r.at, 16).slice(11))) continue; const v = arr(r.v, 3).map(num); if (r.k !== 'feel' && (v[0] === undefined || v[0] === null || (r.k === 'bp' && (v[1] ?? null) === null)) || (KINDS[r.k].units && !KINDS[r.k].units[r.u] && !['other', 'feel'].includes(r.k))) continue; if (r.k === 'bp' && v.length < 3) v.push(null); p.reads.push({ id: r.id, k: r.k, at: r.at.slice(0, 16), v: r.k === 'feel' ? v.filter(x => x !== null).slice(0, 1) : r.k === 'bp' ? v : [v[0]], u: text(r.u, 20), w: WHEN.includes(r.w) ? r.w : '', n: text(r.n, 1000), name: text(r.name, 60) }); }
  for (const m of ids(arr(d.meds, MEDS))) p.meds.push({ id: m.id, name: text(m.name, 100), strength: text(m.strength, 60), each: num(m.each) > 0 ? m.each : 1, form: text(m.form, 40), why: text(m.why, 200), note: text(m.note, 300), how: HOWS.includes(m.how) ? m.how : 'day', n: Number.isInteger(m.n) && m.n > 1 && m.n <= 365 ? m.n : 2, days: arr(m.days, 7).filter(x => Number.isInteger(x) && x >= 0 && x < 7), times: arr(m.times, 12).filter(clock), start: day(m.start), end: day(m.end), made: day(m.made), max: num(m.max) > 0 ? m.max : null, left: num(m.left) !== null && m.left >= 0 ? m.left : null });
  const known = new Set(p.meds.map(m => m.id)); if (d.doses && typeof d.doses === 'object') for (const [k, s] of Object.entries(d.doses).slice(-60000)) if (known.has(k.slice(17)) && parseDay(k.slice(0, 10)) !== null && clock(k.slice(11, 16)) && typeof s === 'string' && /^[01]( \d\d:\d\d)?$/.test(s)) p.doses[k] = s;
  for (const v of ids(arr(d.vax, CARE))) p.vax.push({ id: v.id, name: text(v.name, 120), due: day(v.due), given: day(v.given), place: text(v.place, 120), batch: text(v.batch, 60), note: text(v.note, 300) }); for (const v of ids(arr(d.visits, CARE))) if (day(v.date)) p.visits.push({ id: v.id, date: v.date, time: clock(v.time), who: text(v.who, 120), why: text(v.why, 300), said: text(v.said, 4000) }); return p;
}
export const readBackup = o => (o?.app === 'health-record-book' && Array.isArray(o.docs) ? o.docs.map(clean).filter(Boolean) : null);
export const cleanUnits = (d, land) => { const n = newUnits(land); for (const k of Object.keys(n)) if (KINDS[k].units[d?.units?.[k]]) n[k] = d.units[k]; return n; };
