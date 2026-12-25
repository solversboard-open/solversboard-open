// Trips as plain data: days, what is still missing, money in several currencies, papers that run out, calendar file. Dates are 'YYYY-MM-DD', times are the clock of the place.
import { readNumber, over, decimals, CURRENCIES } from './money.js';
export const KINDS = ['flight', 'train', 'bus', 'car', 'boat', 'stay', 'see', 'food', 'meet', 'other'];
export const MOVES = ['flight', 'train', 'bus', 'car', 'boat'];
export const COSTS = ['travel', 'stay', 'food', 'local', 'fun', 'shop', 'papers', 'other'];
export const PER = ['once', 'day', 'night', 'person', 'personday', 'personnight'];
export const PAPERS = ['passport', 'visa', 'id', 'licence', 'health', 'insurance', 'other'];
export const GROUPS = ['papers', 'clothes', 'wash', 'health', 'tech', 'extra', 'child', 'home'];
export const TRIPS = 200;
export const LINES = 1000;
export const LONGEST = 366;
const DAY = 864e5, text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), one = (l, v, or) => (l.includes(v) ? v : or), whole = (v, min, max, or) => (Number.isInteger(v) && v >= min && v <= max ? v : or);
export const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m || +m[1] < 1900 || +m[1] > 2199) return null; const d = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(d).toISOString().slice(0, 10) === s ? d : null; };
export const addDays = (s, n) => new Date(parseDay(s) + n * DAY).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
/** The same day some months later, or the last day of that month. */
export const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); };
const dayOr = v => (parseDay(v) !== null ? v : ''), timeOr = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v ?? '') ? v : ''), list = (v, max, f) => (Array.isArray(v) ? v : []).filter(x => x && typeof x.id === 'string').map(f).filter(Boolean).slice(0, max), unique = l => { const seen = new Set(); return l.filter(x => !seen.has(x.id) && seen.add(x.id)); };

/* ---------- the documents ---------- */
export const freshTrip = (id, more = {}) => ({ id, type: 'trip', made: 0, changed: 0, name: '', start: '', end: '', people: [], home: 'USD', budget: 0, rates: {}, help: '', notes: '', valid: 6, plan: [], pack: [], bags: [], est: [], spent: [], todo: [], ...more });
export const freshMe = () => ({ id: 'me', type: 'me', changed: 0, papers: [] });
export function cleanTrip(d) {
  if (d?.type !== 'trip' || typeof d.id !== 'string' || d.id === 'me') return null; const o = freshTrip(d.id), cur = v => one(CURRENCIES, v, o.home), sum = v => whole(v, 0, 9e14, 0); o.made = +d.made || 0; o.changed = +d.changed || 0; o.name = text(d.name, 200); o.start = dayOr(d.start); o.end = o.start && dayOr(d.end) >= o.start ? dayOr(d.end) : o.start; if (o.start && between(o.start, o.end) >= LONGEST) o.end = addDays(o.start, LONGEST - 1);
  o.home = one(CURRENCIES, d.home, 'USD'); o.budget = sum(d.budget); o.help = text(d.help, 5000); o.notes = text(d.notes, 10000); o.valid = one([0, 3, 6], d.valid, 6); for (const [k, r] of Object.entries(d.rates && typeof d.rates === 'object' ? d.rates : {})) if (CURRENCIES.includes(k) && readRate(r?.v)) o.rates[k] = { v: text(r.v, 30), flip: r.flip === true };
  o.people = (Array.isArray(d.people) ? d.people : []).filter(s => typeof s === 'string' && s.trim()).map(s => s.trim().slice(0, 80)).slice(0, 30); o.plan = unique(list(d.plan, LINES, e => (parseDay(e.date) === null ? null : { id: e.id, kind: one(KINDS, e.kind, 'other'), date: e.date, time: timeOr(e.time), to: dayOr(e.to) >= e.date ? dayOr(e.to) : '', until: timeOr(e.until), title: text(e.title, 200), place: text(e.place, 300), ref: text(e.ref, 100), note: text(e.note, 2000) })));
  o.bags = unique(list(d.bags, 20, b => ({ id: b.id, name: text(b.name, 60), limit: whole(b.limit, 0, 2e5, 0), own: whole(b.own, 0, 5e4, 0), hand: b.hand === true }))); const bags = new Set(o.bags.map(b => b.id)); o.pack = unique(list(d.pack, LINES, i => ({ id: i.id, text: text(i.text, 200), group: one(GROUPS, i.group, 'extra'), n: whole(i.n, 1, 999, 1), g: whole(i.g, 0, 1e5, 0), done: i.done === true, bag: bags.has(i.bag) ? i.bag : '', rule: one(['', 'hand', 'hold'], i.rule, '') })));
  const cost = e => ({ id: e.id, kind: one(COSTS, e.kind, 'other'), text: text(e.text, 200), sum: sum(e.sum), cur: cur(e.cur) }); o.est = unique(list(d.est, LINES, e => ({ ...cost(e), per: one(PER, e.per, 'once') }))); o.spent = unique(list(d.spent, LINES, e => (parseDay(e.date) === null ? null : { ...cost(e), date: e.date }))); o.todo = unique(list(d.todo, 300, x => ({ id: x.id, text: text(x.text, 300), days: whole(x.days, 0, 730, 7), done: x.done === true }))); return o;
}
export function cleanMe(m) { const o = freshMe(); if (m?.type !== 'me') return o; o.changed = +m.changed || 0; o.papers = unique(list(m.papers, 300, p => ({ id: p.id, who: text(p.who, 80), kind: one(PAPERS, p.kind, 'other'), name: text(p.name, 200), number: text(p.number, 60), ends: dayOr(p.ends), note: text(p.note, 1000) }))); return o; }
/** Documents of a backup or trip file, or null when it is something else. */
export const readBackup = f => { if (f?.app !== 'travel-planner' || !Array.isArray(f.docs)) return null; const l = f.docs.map(d => (d?.type === 'me' ? cleanMe(d) : cleanTrip(d))).filter(Boolean); return l.length ? l : null; };
/** The same trip again: everything but dates, spending and ticks. Kept days move to the new start. */
export function again(t, id, newId, start) { const by = start && t.start ? between(t.start, start) : 0, bags = new Map(t.bags.map(b => [b.id, newId()])), move = d => (d ? addDays(d, by) : ''); return { ...structuredClone(t), id, start: move(t.start), end: move(t.end), plan: t.plan.map(e => ({ ...e, id: newId(), date: move(e.date), to: move(e.to), ref: '' })), bags: t.bags.map(b => ({ ...b, id: bags.get(b.id) })), pack: t.pack.map(i => ({ ...i, id: newId(), done: false, bag: bags.get(i.bag) ?? '' })), est: t.est.map(e => ({ ...e, id: newId() })), spent: [], todo: t.todo.map(x => ({ ...x, id: newId(), done: false })) }; }

/* ---------- days ---------- */
export const nights = t => (t.start ? between(t.start, t.end) : 0);
export const days = t => (t.start ? Array.from({ length: nights(t) + 1 }, (_, i) => addDays(t.start, i)) : []);
export const phase = (t, today) => (!t.start ? 'open' : t.end < today ? 'past' : t.start > today ? 'ahead' : 'now');
const at = e => e.date + (e.time || (e.kind === 'stay' ? '24:00' : '00:00'));
export const ordered = plan => [...plan].sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0));
/** The plan by day, also days with nothing yet and days outside the trip: [{ date, out, list, bed }]. bed: where you sleep that night. */
export function byDay(t) { const all = [...new Set([...days(t), ...t.plan.map(e => e.date)])].sort(); return all.map(date => ({ date, out: !!t.start && (date < t.start || date > t.end), list: ordered(t.plan.filter(e => e.date === date)), bed: t.plan.find(e => e.kind === 'stay' && e.date <= date && date < (e.to || addDays(e.date, 1))) ?? null })); }
/** Nights of the trip without a place to sleep. A journey through the night counts as one. */
export const noBed = t => days(t).slice(0, -1).filter(d => !t.plan.some(e => (e.kind === 'stay' ? e.date <= d && d < (e.to || addDays(e.date, 1)) : MOVES.includes(e.kind) && e.to > e.date && e.date <= d && d < e.to)));
/** Pairs of entries at the same time. Stays are left out, and entries without an end only clash with the same minute. */
export function clashes(plan) { const l = ordered(plan.filter(e => e.kind !== 'stay' && e.time)), out = [], end = e => (e.until ? (e.to || e.date) + e.until : e.date + e.time); for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length && l[k].date <= end(l[i]).slice(0, 10); k++) { const a = l[i], b = l[k]; if (b.date + b.time < end(a) || b.date + b.time === a.date + a.time) out.push([a, b]); } return out.slice(0, 50); }

/* ---------- money ---------- */
export const units = (v, cur) => { const n = readNumber(v); return n === null || n < 0n ? null : Number(over(n * 10n ** BigInt(decimals(cur)), 10000n)); };
export function readRate(v) { const s = String(v ?? '').trim(); let n = /^\d*[.,]\d+$/.test(s) && !/^[1-9]\d{0,2},\d{3}$/.test(s) ? Number(s.replace(',', '.')) : /^\d+$/.test(s) ? Number(s) : Number(readNumber(s) ?? 0n) / 10000; return Number.isFinite(n) && n > 0 && n < 1e9 ? n : null; }
/** An amount in the money of the trip, or null without a rate. A rate says what 1 of the other money is worth, or the other way round. */
export function toHome(sum, cur, t) { if (cur === t.home) return sum; const r = t.rates[cur], n = r && readRate(r.v); return n ? Math.round((sum / 10 ** decimals(cur)) * (r.flip ? 1 / n : n) * 10 ** decimals(t.home)) : null; }
export const times = (per, t) => { const p = Math.max(1, t.people.length), d = Math.max(1, days(t).length), n = nights(t); return { once: 1, day: d, night: n, person: p, personday: p * d, personnight: p * n }[per]; };
/** Everything added up in the money of the trip. missing: currencies without a rate, whose amounts are left out. */
export function money(t, today) {
  const by = Object.fromEntries(COSTS.map(k => [k, { est: 0, spent: 0 }])), missing = new Set(), add = (e, k, n) => { const v = toHome(e.sum * n, e.cur, t); if (v === null) missing.add(e.cur); else by[e.kind][k] += v; }; for (const e of t.est) add(e, 'est', times(e.per, t)); for (const e of t.spent) add(e, 'spent', 1);
  const sum = k => COSTS.reduce((n, c) => n + by[c][k], 0), est = sum('est'), spent = sum('spent'), limit = t.budget || est, left = limit - spent, still = !t.start ? 0 : today > t.end ? 0 : between(today < t.start ? t.start : today, t.end) + 1; return { by, est, spent, limit, left, still, aDay: still && left > 0 ? Math.floor(left / still) : 0, missing: [...missing] };
}

/* ---------- papers ---------- */
/** What is wrong with a paper: 'out' (run out), 'before' (runs out before the trip ends), 'short' (too few months left after it), 'soon' (within 9 months from today), 'none' (no date), 'ok'. */
export function check(p, today, t = null) { if (!p.ends) return 'none'; if (p.ends < today) return 'out'; if (t?.end && t.end >= today) { if (p.ends < t.end) return 'before'; if (p.kind === 'passport' && t.valid && p.ends < addMonths(t.end, t.valid)) return 'short'; } return p.ends < addMonths(today, 9) ? 'soon' : 'ok'; }
const flat = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();
/** Papers of the people on a trip that need a look, and people without a passport or identity card in the list. */
export function paperCheck(t, papers, today) { const names = t.people.map(flat), mine = papers.filter(p => !names.length || !p.who.trim() || names.includes(flat(p.who))); return { bad: mine.map(p => ({ paper: p, state: check(p, today, t) })).filter(x => ['out', 'before', 'short'].includes(x.state)), without: t.people.filter(n => !papers.some(p => ['passport', 'id'].includes(p.kind) && flat(p.who) === flat(n))) }; }

/* ---------- things to do before ---------- */
export const dueOn = (x, t) => (t.start ? addDays(t.start, -x.days) : '');
export const byDue = t => [...t.todo].sort((a, b) => b.days - a.days);

/* ---------- packing ---------- */
export const weightOf = i => i.n * i.g;
/** Weight of every bag in grams, and of things without a bag. */
export const weigh = t => ({ bags: t.bags.map(b => { const g = b.own + t.pack.filter(i => i.bag === b.id).reduce((n, i) => n + weightOf(i), 0); return { bag: b, g, over: b.limit ? Math.max(0, g - b.limit) : 0 }; }), loose: t.pack.filter(i => !i.bag).reduce((n, i) => n + weightOf(i), 0) });
/** Puts things without a bag into bags: what must stay with you into hand luggage, the rest where most room is left. Things worn or left at home stay out. Returns { id: bag id }. */
export function shareOut(t) {
  const out = {}, room = new Map(weigh(t).bags.map(x => [x.bag.id, (x.bag.limit || 1e9) - x.g])), hand = t.bags.filter(b => b.hand), hold = t.bags.filter(b => !b.hand); if (!t.bags.length) return out;
  const order = i => (i.rule === 'hand' ? 0 : i.rule === 'hold' ? 1 : 2); for (const i of [...t.pack].filter(x => !x.bag && x.group !== 'home').sort((a, b) => order(a) - order(b) || weightOf(b) - weightOf(a))) { const fits = l => l.filter(b => room.get(b.id) >= weightOf(i)).sort((a, b) => room.get(b.id) - room.get(a.id))[0], b = i.rule === 'hand' ? fits(hand) ?? (hand.length ? null : fits(hold)) : i.rule === 'hold' ? fits(hold) : fits(hold) ?? fits(hand); if (!b) continue; out[i.id] = b.id; room.set(b.id, room.get(b.id) - weightOf(i)); } return out;
}
/** Adds suggested things that are not on the list yet. Returns how many. */
export function takeIn(t, items, newId) { const have = new Set(t.pack.map(i => flat(i.text))); let n = 0; for (const i of items) { const k = flat(i.text); if (!k || have.has(k) || t.pack.length >= LINES) continue; have.add(k); t.pack.push({ id: newId(), text: i.text.slice(0, 200), group: i.group ?? 'extra', n: i.n ?? 1, g: i.g ?? 0, done: false, bag: '', rule: i.rule ?? '' }); n++; } return n; }

/* ---------- reading typed plans ---------- */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?', WEEK = '(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?,?\\s+)?', p2 = n => String(n).padStart(2, '0');
const HOW = [['flight', /\b(?:flight|fly|plane|airport|boarding)\b/i], ['train', /\btrain\b/i], ['bus', /\b(?:bus|coach)\b/i], ['boat', /\b(?:boat|ferry|ship|cruise)\b/i], ['car', /\b(?:drive|taxi|cab|uber|bolt|car|pick[- ]?up|transfer)\b/i], ['stay', /\b(?:hotel|hostel|check[- ]?in|guest ?house|airbnb|apartment|lodge)\b/i], ['food', /\b(?:breakfast|lunch|dinner|restaurant|cafe|eat)\b/i], ['meet', /\b(?:meet(?:ing)?|visit (?:aunt|uncle|mum|dad|family|friends?)|conference|wedding|appointment)\b/i], ['see', /\b(?:museum|tour|beach|market|park|castle|church|mosque|temple|visit|see|walk|show|concert|zoo)\b/i]];
export const guessKind = s => HOW.find(x => x[1].test(s))?.[0] ?? 'other';
/** Lines such as "10 March 09:30 Flight to Accra", "Day 2: museum", or a day followed by lines with times. Returns { list, left }. */
export function readPlan(s, t, newId, { mdy = false } = {}) {
  const out = [], left = []; let day = ''; const year = +(t.start || '2000').slice(0, 4), near = (m, d) => { const q = y => { const r = `${y}-${p2(m)}-${p2(d)}`; return parseDay(r) !== null ? r : ''; }; const a = q(year); return t.start && a && a < addDays(t.start, -60) ? q(year + 1) : a; };
  for (const raw of s.split(/\r?\n/)) { let hit = false, l = raw.replace(/^[\s*•·>#-]+/, '').trim(), x, date = '', time = '', until = ''; if (!l) continue; const cut = () => { hit = true; l = l.slice(x[0].length).replace(/^[\s:,.–—-]+/, ''); };
    if ((x = /^day\s+(\d{1,3})\b/i.exec(l)) && t.start && +x[1] > 0) { date = addDays(t.start, +x[1] - 1); cut(); } else if ((x = new RegExp(`^${WEEK}(\\d{4})-(\\d{2})-(\\d{2})\\b`, 'i').exec(l))) { date = `${x[1]}-${x[2]}-${x[3]}`; cut(); } else if ((x = new RegExp(`^${WEEK}(\\d{1,2})[/.](\\d{1,2})(?:[/.](\\d{4}))?(?=[\\s:,]|$)`, 'i').exec(l))) { let [a, b] = [+x[1], +x[2]]; if (mdy ? a <= 12 : b > 12) [a, b] = [b, a]; date = x[3] ? `${x[3]}-${p2(b)}-${p2(a)}` : near(b, a); cut(); } else if ((x = new RegExp(`^${WEEK}(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MON}(?:,? (\\d{4}))?\\b`, 'i').exec(l)) || (x = new RegExp(`^${WEEK}${MON} (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b`, 'i').exec(l))) { const word = /\d/.test(x[1]) ? 2 : 1, m = MONTHS.indexOf(x[word].slice(0, 3).toLowerCase()) + 1, d = +x[3 - word]; date = x[3] ? `${x[3]}-${p2(m)}-${p2(d)}` : near(m, d); cut(); }
    if (hit) { if (parseDay(date) === null) { left.push(raw.trim()); continue; } day = date; } const clock = (h, m, ap) => { h = +h; if (ap) h = (h % 12) + (/p/i.test(ap) ? 12 : 0); return h < 24 && +(m || 0) < 60 ? `${p2(h)}:${p2(+(m || 0))}` : ''; };
    if ((x = /^(?:at |from )?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?(?:\s*(?:-|–|to|until)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?)?(?=[\s,:–-]|$)/i.exec(l)) && (x[2] || x[3])) { time = clock(x[1], x[2], x[3]); if (x[4] && (x[5] || x[6])) until = clock(x[4], x[5], x[6]); if (time) cut(); } if (!l) { if (!date) left.push(raw.trim()); continue; } if (!day) { left.push(raw.trim()); continue; } out.push({ id: newId(), kind: guessKind(l), date: day, time, to: until && until < time ? addDays(day, 1) : '', until, title: l.slice(0, 200), place: '', ref: '', note: '' }); } return { list: out, left };
}

/* ---------- calendar ---------- */
const esc = s => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const w = new TextEncoder().encode(c).length; if (n + w > 73) { out.push(line); line = ' '; n = 1; } line += c; n += w; } return [...out, line].join('\r\n'); };
/** The trip as calendar entries: the plan (times without a zone, so they show as the clock of the place), tasks before it. */
export function toIcs(t, now, word) {
  const D = s => s.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = [], event = (id, title, start, end, more = {}) => out.push('BEGIN:VEVENT', `UID:${id}@travel-planner`, `DTSTAMP:${stamp}`, start, ...(end ? [end] : []), `SUMMARY:${esc(title)}`, ...(more.place ? [`LOCATION:${esc(more.place)}`] : []), ...(more.note ? [`DESCRIPTION:${esc(more.note)}`] : []), ...(more.alarm ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:${more.alarm}`, 'END:VALARM'] : []), 'END:VEVENT'), whole = d => `DTSTART;VALUE=DATE:${D(d)}`, till = d => `DTEND;VALUE=DATE:${D(addDays(d, 1))}`, exact = (k, d, h) => `${k}:${D(d)}T${h.replace(':', '')}00`;
  if (t.start) event('t-' + t.id, t.name || word('trip'), whole(t.start), till(t.end)); for (const e of t.plan) { const title = e.title || word(e.kind), more = { place: e.place, note: [e.ref, e.note].filter(Boolean).join('\n') }; if (e.kind === 'stay' || !e.time) { event(e.id, title, whole(e.date), e.to > e.date ? (e.kind === 'stay' ? `DTEND;VALUE=DATE:${D(e.to)}` : till(e.to)) : '', more); continue; } const last = e.until && (e.to || e.date) + e.until > e.date + e.time ? exact('DTEND', e.to || e.date, e.until) : 'DURATION:PT1H'; event(e.id, title, exact('DTSTART', e.date, e.time), last, { ...more, alarm: MOVES.includes(e.kind) ? '-PT3H' : '-PT1H' }); }
  if (t.start) for (const x of t.todo) if (!x.done) event(x.id, x.text, whole(dueOn(x, t)), '', { note: t.name, alarm: 'PT9H' }); return out.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Travel Planner//EN', ...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n' : '';
}
/** Reminders to renew papers, six months before they run out (or a month before, for those with less time left). */
export function papersIcs(papers, today, now, title) { const D = s => s.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), l = papers.filter(p => p.ends > today); return l.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Travel Planner//EN', ...l.flatMap(p => { const d = [addMonths(p.ends, -9), addMonths(p.ends, -6), addMonths(p.ends, -1), p.ends].find(x => x > today) ?? p.ends; return ['BEGIN:VEVENT', `UID:p-${p.id}@travel-planner`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${D(d)}`, `SUMMARY:${esc(title(p))}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title(p))}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n' : ''; }
