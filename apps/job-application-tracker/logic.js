// Job applications as plain data: steps, what to do today, numbers, work experience, calendar and Excel. Dates are 'YYYY-MM-DD'.
export const STAGES = ['wish', 'applied', 'talk', 'offer', 'taken', 'refused', 'quiet', 'left'];
export const OPEN = ['wish', 'applied', 'talk', 'offer'];
export const KINDS = ['applied', 'asked', 'reply', 'call', 'test', 'interview', 'offer', 'refused', 'note'];
export const MEET = ['call', 'test', 'interview'];
export const TYPES = ['', 'full', 'part', 'contract', 'shift', 'intern', 'volunteer'];
export const WAYS = ['', 'site', 'hybrid', 'home'];
export const APPS = 2000;
export const STEPS = 200;
export const JOBS = 100;
const ANSWERS = ['reply', 'call', 'test', 'interview', 'offer', 'refused'], DAY = 864e5;
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), pad = (n, w = 2) => String(n).padStart(w, '0');
export const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m || +m[1] < 1900 || +m[1] > 2199) return null; const d = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(d).toISOString().slice(0, 10) === s ? d : null; };
export const addDays = (s, n) => new Date(parseDay(s) + n * DAY).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
const dayOr = v => (parseDay(v) !== null ? v : ''), timeOr = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v ?? '') ? v : ''), one = (l, v, other) => (l.includes(v) ? v : other);

export const freshApp = (id, more = {}) => ({ id, type: 'app', made: 0, changed: 0, title: '', company: '', place: '', way: '', hours: '', link: '', source: '', pay: '', ref: '', person: '', email: '', phone: '', stage: 'wish', closes: '', next: { date: '', text: '' }, sent: '', advert: '', notes: '', log: [], ...more });
export const freshMe = () => ({ id: 'me', type: 'me', changed: 0, name: '', goal: 5, ask: 10, full: 40, jobs: [], answers: {}, own: [] });
const entry = e => (e && typeof e.id === 'string' && parseDay(e.date) !== null ? { id: e.id, kind: one(KINDS, e.kind, 'note'), date: e.date, time: timeOr(e.time), text: text(e.text, 2000), place: text(e.place, 300), made: dayOr(e.made) || e.date } : null);
export function cleanApp(a) {
  if (a?.type !== 'app' || typeof a.id !== 'string' || a.id === 'me') return null; const o = freshApp(a.id); o.made = +a.made || 0; o.changed = +a.changed || 0;
  for (const [k, n] of [['title', 200], ['company', 200], ['place', 200], ['link', 2000], ['source', 100], ['pay', 200], ['ref', 100], ['person', 200], ['email', 200], ['phone', 60], ['sent', 300], ['advert', 30000], ['notes', 10000]]) o[k] = text(a[k], n);
  o.way = one(WAYS, a.way, ''); o.hours = one(TYPES, a.hours, ''); o.stage = one(STAGES, a.stage, 'wish'); o.closes = dayOr(a.closes); o.next = { date: dayOr(a.next?.date), text: text(a.next?.text, 300) }; o.log = (Array.isArray(a.log) ? a.log : []).map(entry).filter(Boolean).slice(0, STEPS); return o;
}
const whole = (v, min, max, other) => (Number.isInteger(v) && v >= min && v <= max ? v : other);
const cleanJob = j => (j && typeof j.id === 'string' && parseDay(j.from) !== null ? { id: j.id, title: text(j.title, 200), org: text(j.org, 200), field: text(j.field, 100), from: j.from, to: dayOr(j.to) >= j.from ? dayOr(j.to) : '', hours: Number.isFinite(j.hours) && j.hours > 0 && j.hours <= 100 ? j.hours : 0, text: text(j.text, 3000) } : null);
export function cleanMe(m) {
  const o = freshMe(); if (m?.type !== 'me') return o; o.changed = +m.changed || 0; o.name = text(m.name, 200); o.goal = whole(m.goal, 0, 200, 5); o.ask = whole(m.ask, 2, 90, 10); o.full = whole(m.full, 1, 100, 40); o.jobs = (Array.isArray(m.jobs) ? m.jobs : []).map(cleanJob).filter(Boolean).slice(0, JOBS);
  o.own = (Array.isArray(m.own) ? m.own : []).filter(q => q && typeof q.id === 'string').slice(0, 100).map(q => ({ id: q.id, text: text(q.text, 300) })); for (const [k, v] of Object.entries(m.answers && typeof m.answers === 'object' ? m.answers : {}).slice(0, 200)) if (/^\w{1,40}$/.test(k) && typeof v === 'string' && v) o.answers[k] = v.slice(0, 5000); return o;
}
/** Documents of a backup file, or null when it is something else. */
export const readBackup = f => { if (f?.app !== 'job-application-tracker' || !Array.isArray(f.docs)) return null; const l = f.docs.map(d => (d?.type === 'me' ? cleanMe(d) : cleanApp(d))).filter(Boolean); return l.length ? l : null; };

/* ---------- steps ---------- */
export const steps = a => [...a.log].sort((x, y) => (x.date + (x.time || '00:00') < y.date + (y.time || '00:00') ? -1 : x.date + (x.time || '00:00') > y.date + (y.time || '00:00') ? 1 : 0));
const heard = e => (e.made < e.date ? e.made : e.date); // an interview next week was agreed today
export const appliedOn = a => a.log.filter(e => e.kind === 'applied').map(e => e.date).sort()[0] ?? '';
export const answeredOn = a => { const from = appliedOn(a); return a.log.filter(e => ANSWERS.includes(e.kind)).map(heard).filter(d => d >= from).sort()[0] ?? ''; };
export const lastDay = a => a.log.filter(e => e.kind !== 'note').map(heard).sort().at(-1) ?? '';
/** Adds a step; the state of the application follows it. */
export function addStep(a, e, today) {
  a.log.push({ id: e.id, kind: e.kind, date: e.date, time: e.time ?? '', text: e.text ?? '', place: e.place ?? '', made: today }); const s = a.stage;
  if (e.kind === 'applied' && (s === 'wish' || s === 'left')) a.stage = 'applied'; if (e.kind === 'reply' && s === 'quiet') a.stage = 'applied'; if (MEET.includes(e.kind) && ['wish', 'applied', 'quiet'].includes(s)) a.stage = 'talk'; if (e.kind === 'offer' && s !== 'taken') a.stage = 'offer'; if (e.kind === 'refused') a.stage = 'refused'; return a;
}
/** Sets the state by hand and writes down the step that belongs to it, once. */
export function setStage(a, stage, id, today) { a.stage = stage; const kind = { applied: 'applied', offer: 'offer', refused: 'refused' }[stage]; if (kind && !a.log.some(e => e.kind === kind)) a.log.push({ id, kind, date: today, time: '', text: '', place: '', made: today }); return a; }
export const name = a => [a.title, a.company].map(s => s.trim()).filter(Boolean).join(', ');
const plain = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\b(ltd|limited|plc|inc|llc|gmbh|company|co)\b\.?/g, '').replace(/[^\p{L}\d]+/gu, ' ').trim();
/** Another application for the same job at the same company. */
export const twin = (a, apps) => (a.title.trim() && a.company.trim() ? apps.find(b => b.id !== a.id && plain(b.title) === plain(a.title) && plain(b.company) === plain(a.company)) ?? null : null);
export function search(apps, q) { const w = plain(q).split(' ').filter(Boolean); return !w.length ? apps : apps.filter(a => { const s = plain([a.title, a.company, a.place, a.source, a.person, a.ref, a.notes, a.email, ...a.log.map(e => e.text)].join(' ')); return w.every(x => s.includes(x)); }); }
export const newest = apps => [...apps].sort((a, b) => { const x = lastDay(a) || new Date(a.made).toISOString().slice(0, 10), y = lastDay(b) || new Date(b.made).toISOString().slice(0, 10); return x < y ? 1 : x > y ? -1 : b.made - a.made; });

/** What needs doing, oldest first: { app, what, date, time, text, late }. what: call, test, interview, remind, closes, thank, ask, quiet. */
export function todo(apps, today, wait = 10) {
  const out = []; for (const a of apps) {
    if (!OPEN.includes(a.stage)) continue; const add = (what, date, more = {}) => out.push({ app: a, what, date, time: '', text: '', late: date < today, ...more }), meets = a.log.filter(e => MEET.includes(e.kind)), coming = meets.filter(e => e.date >= today); for (const e of coming) add(e.kind, e.date, { time: e.time, text: [e.text, e.place].filter(Boolean).join(', ') });
    if (a.next.date) add('remind', a.next.date, { text: a.next.text }); if ((a.stage === 'wish' || a.stage === 'offer') && a.closes) add('closes', a.closes);
    const after = (e, k) => a.log.some(x => k.includes(x.kind) && x !== e && x.date >= e.date), seen = meets.filter(e => e.kind === 'interview' && e.date < today && between(e.date, today) <= 3 && !after(e, ['asked', 'reply', 'offer', 'refused', 'interview'])).at(-1); if (seen) add('thank', addDays(seen.date, 1), { late: false });
    if ((a.stage === 'applied' || a.stage === 'talk') && !coming.length && !a.next.date && !seen) { const last = lastDay(a); if (last && between(last, today) >= wait) { let asks = 0; for (const e of steps(a)) { if (e.kind === 'asked') asks++; else if (ANSWERS.includes(e.kind)) asks = 0; } add(asks >= 2 || between(last, today) >= 60 ? 'quiet' : 'ask', addDays(last, wait), { late: false }); } }
  } return out.sort((x, y) => (x.date + x.time < y.date + y.time ? -1 : x.date + x.time > y.date + y.time ? 1 : 0));
}

/* ---------- numbers ---------- */
export const monday = s => addDays(s, -((new Date(parseDay(s)).getUTCDay() + 6) % 7));
const got = a => { const has = l => a.log.some(e => l.includes(e.kind)), offer = has(['offer']) || a.stage === 'offer' || a.stage === 'taken', talk = offer || has(MEET) || a.stage === 'talk'; return { offer, talk, answer: talk || has(ANSWERS) || a.stage === 'refused' }; };
export const median = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
const count = l => { const r = { sent: l.length, answer: 0, talk: 0, offer: 0 }; for (const a of l) { const g = got(a); for (const k of ['answer', 'talk', 'offer']) if (g[k]) r[k]++; } return r; };
/** Counts applications sent from `from` to `to`; each later step includes the ones before it. */
export function numbers(apps, from = '', to = '9999') {
  const l = apps.filter(a => { const d = appliedOn(a); return d && d >= from && d <= to; }), by = new Map(); for (const a of l) { const k = a.source.trim().toLowerCase(); if (!by.has(k)) by.set(k, { name: a.source.trim(), list: [] }); by.get(k).list.push(a); }
  return { ...count(l), days: median(l.map(a => [appliedOn(a), answeredOn(a)]).filter(x => x[1]).map(x => between(...x))), sources: [...by.values()].map(s => ({ name: s.name, ...count(s.list) })).sort((a, b) => b.sent - a.sent || b.talk - a.talk) };
}
/** Applications sent in each of the last n weeks, Monday to Sunday. */
export const weeks = (apps, today, n = 8) => { const d = apps.map(appliedOn).filter(Boolean); return Array.from({ length: n }, (_, i) => { const from = addDays(monday(today), -7 * (n - 1 - i)), to = addDays(from, 6); return { from, to, n: d.filter(x => x >= from && x <= to).length }; }); };
/** Every step in a period, for a job centre or yourself. Steps still to come are left out. */
export const diary = (apps, from, to) => apps.flatMap(a => steps(a).filter(e => e.kind !== 'note' && e.date >= from && e.date <= to).map(e => ({ app: a, e }))).sort((x, y) => (x.e.date + x.e.time < y.e.date + y.e.time ? -1 : x.e.date + x.e.time > y.e.date + y.e.time ? 1 : 0));

/* ---------- work experience ---------- */
/** Years, months and days from a to b, both days included. */
export function span(a, b) { const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = addDays(b, 1).split('-').map(Number); let m = (y2 - y1) * 12 + m2 - m1, d = d2 - d1; if (d < 0) { m--; const last = new Date(Date.UTC(y2, m2 - 1, 0)).getUTCDate(); d = Math.max(0, last - d1) + d2; } return { y: Math.floor(m / 12), m: m % 12, d }; }
const sum = l => { let d = l.reduce((n, x) => n + x.d, 0), m = l.reduce((n, x) => n + x.y * 12 + x.m, 0) + Math.floor(d / 30); d %= 30; return { y: Math.floor(m / 12), m: m % 12, d }; };
const ends = (j, today) => (j.to && j.to < today ? j.to : today);
/** Time worked, with jobs held at the same time counted once. A month is 30 days when single days are added up. Also as full-time work, from the hours a week. */
export function experience(jobs, today, { field = '', full = 40 } = {}) {
  const l = jobs.filter(j => j.from <= today && (!field || plain(j.field) === plain(field))).map(j => ({ from: j.from, to: ends(j, today), part: Math.min(1, (j.hours || full) / full) })).sort((a, b) => (a.from < b.from ? -1 : 1)), runs = [];
  for (const x of l) { const r = runs.at(-1); if (r && x.from <= addDays(r.to, 1)) { if (x.to > r.to) r.to = x.to; } else runs.push({ from: x.from, to: x.to }); }
  const cuts = [...new Set(l.flatMap(x => [x.from, addDays(x.to, 1)]))].sort(); let days = 0; for (let i = 0; i + 1 < cuts.length; i++) days += between(cuts[i], cuts[i + 1]) * Math.min(1, l.filter(x => x.from <= cuts[i] && x.to >= cuts[i]).reduce((n, x) => n + x.part, 0));
  const months = Math.round(days / 30.4375); return { total: sum(runs.map(r => span(r.from, r.to))), full: { y: Math.floor(months / 12), m: months % 12, d: 0 }, part: l.some(x => x.part < 1), gaps: runs.slice(1).map((r, i) => ({ from: addDays(runs[i].to, 1), to: addDays(r.from, -1) })).filter(g => between(g.from, g.to) >= 30), overlap: l.length > 1 && l.some((x, i) => l.some((y, k) => k > i && y.from <= x.to && x.from <= y.to)) };
}
/** The first day on which `years` are reached, '' when they never are with the jobs as they stand. */
export function reach(jobs, years, today, o = {}) { const ok = d => { const t = experience(jobs, d, o).total; return t.y * 12 + t.m >= years * 12; }; if (ok(today)) return today; let a = 0, b = Math.ceil(years * 366) + 31; if (!ok(addDays(today, b))) return ''; while (b - a > 1) { const m = (a + b) >> 1; if (ok(addDays(today, m))) b = m; else a = m; } return addDays(today, b); }
export const fields = jobs => { const seen = new Map(); for (const j of jobs) if (j.field.trim() && !seen.has(plain(j.field))) seen.set(plain(j.field), j.field.trim()); return [...seen.values()]; };
export const latest = jobs => [...jobs].sort((a, b) => ((b.to || '9999') + b.from > (a.to || '9999') + a.from ? 1 : -1));

/* ---------- calendar ---------- */
const esc = s => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), fold = s => { const b = [...s], out = []; let line = '', n = 0; for (const c of b) { const w = new TextEncoder().encode(c).length; if (n + w > 73) { out.push(line); line = ' '; n = 1; } line += c; n += w; } return [...out, line].join('\r\n'); };
/** Interviews, reminders and closing days still to come. word(what) names each. */
export function toIcs(apps, today, now, word) {
  const D = s => s.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = []; for (const a of apps) { if (!OPEN.includes(a.stage)) continue; const add = (id, what, date, time, note, place) => { if (date < today) return; out.push('BEGIN:VEVENT', `UID:${id}@job-application-tracker`, `DTSTAMP:${stamp}`, ...(time ? [`DTSTART:${D(date)}T${time.replace(':', '')}00`, 'DURATION:PT1H'] : [`DTSTART;VALUE=DATE:${D(date)}`]), `SUMMARY:${esc([word(what), name(a)].filter(Boolean).join(': '))}`, ...(place ? [`LOCATION:${esc(place)}`] : []), ...(note ? [`DESCRIPTION:${esc(note)}`] : []), ...(time ? ['-P1D', '-PT2H'] : ['-PT12H']).flatMap(x => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(name(a) || word(what))}`, `TRIGGER:${x}`, 'END:VALARM']), 'END:VEVENT'); };
    for (const e of a.log) if (MEET.includes(e.kind)) add(e.id, e.kind, e.date, e.time, e.text, e.place); if (a.next.date) add('r-' + a.id, 'remind', a.next.date, '', a.next.text); if (a.closes && (a.stage === 'wish' || a.stage === 'offer')) add('c-' + a.id, 'closes', a.closes, '', a.link); }
  return out.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Job Application Tracker//EN', ...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n' : '';
}
