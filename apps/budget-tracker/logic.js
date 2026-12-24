// A money book: categories with limits, entries, regular payments and savings goals. No browser features, so it can be tested in Node.
// Amounts are whole small units (kobo, cents) in ordinary numbers, always positive; `out` says if money went out. Dates are 'YYYY-MM-DD'.
import { readNumber, over, decimals, CURRENCIES } from './money.js';

export const MOST = 20000, EVERY = { week: 52, two: 26, month: 12, quarter: 4, year: 1 };
const two = n => String(n).padStart(2, '0'), stamp = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
export const dateOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const addDays = (d, n) => new Date((stamp(d) + n) * 864e5).toISOString().slice(0, 10);
export const daysTo = (a, b) => Math.round(stamp(b) - stamp(a));
/** Months later on the same day, or on the last day of a shorter month. */
export function addMonths(d, n) { const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n, y = Math.floor(m / 12), k = m % 12, last = new Date(Date.UTC(y, k + 1, 0)).getUTCDate(); return `${String(y).padStart(4, '0')}-${two(k + 1)}-${two(Math.min(last, +d.slice(8, 10)))}`; }
/** The budget month a date is in: [first day, last day]. start: day of the month on which it begins (1 to 28), such as payday. */
export function period(date, start = 1) { let from = date.slice(0, 8) + two(start); if (from > date) from = addMonths(from, -1); return [from, addDays(addMonths(from, 1), -1)]; }

/** Reads an amount, also a small sum such as "300+250". Returns small units, or null. */
export function amount(v, currency) { const parts = String(v ?? '').split('+').filter(x => x.trim()); let sum = 0; if (!parts.length) return null; for (const x of parts) { const n = readNumber(x); if (n === null) return null; sum += Number(over(n * 10n ** BigInt(decimals(currency)), 10000n)); } return Math.abs(sum) <= 1e14 ? sum : null; }
/** As typed again in a box: 120050 -> "1200.50". */
export function plain(n, currency) { const d = decimals(currency), s = String(Math.abs(n)).padStart(d + 1, '0'); return (n < 0 ? '-' : '') + (d ? (s.slice(0, -d) + '.' + s.slice(-d)).replace(/\.0+$/, '') : s); }

/** names: { out: [...], in: [...] }; the last of each is where things go that fit nowhere. */
export function newBook(id, names, currency = 'NGN') { const b = { id, name: '', changed: 0, currency, start: 1, next: 1, cats: [], entries: [], rules: [], goals: [] }; for (const n of names.out) newCat(b, n, true); for (const n of names.in) newCat(b, n, false); return b; }
export function newCat(b, name, out) { const c = { id: 'c' + b.next++, name, out, limit: 0 }; b.cats.push(c); return c; }
export const other = (b, out) => b.cats.filter(c => c.out === out).at(-1);
export function dropCat(b, c) { if (b.cats.filter(x => x.out === c.out).length < 2) return false; b.cats = b.cats.filter(x => x !== c); const to = other(b, c.out).id; for (const e of [...b.entries, ...b.rules]) if (e.cat === c.id) e.cat = to; return true; }
export const sorted = list => list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : +b.id.slice(1) - +a.id.slice(1) || (a.id < b.id ? 1 : -1)));
export function newEntry(b, e) { const x = { id: 'e' + b.next++, date: '', n: 0, out: true, cat: '', what: '', rule: '', ...e }; b.entries.push(x); sorted(b.entries); return x; }
export function setCurrency(b, c) { const k = 10 ** (decimals(c) - decimals(b.currency)), f = n => Math.round(n * k); b.currency = c; if (k === 1) return; for (const x of b.cats) x.limit = f(x.limit); for (const x of [...b.entries, ...b.rules]) x.n = Math.max(1, f(x.n)); for (const g of b.goals) { g.target = f(g.target); for (const m of [...g.moves, ...g.plan]) m.n = f(m.n); } }

/* ---------- regular payments ---------- */
const turn = (from, every, k) => (every === 'week' ? addDays(from, 7 * k) : every === 'two' ? addDays(from, 14 * k) : addMonths(from, k * { month: 1, quarter: 3, year: 12 }[every]));
/** All dates of a rule after `after`, up to and including `to`. */
export function dues(r, after, to) { const out = [], size = { week: 7, two: 14, month: 31, quarter: 92, year: 366 }[r.every]; for (let k = Math.max(0, Math.floor(daysTo(r.from, after) / size) - 1), n = 0; n < 3000; k++, n++) { const d = turn(r.from, r.every, k); if (d > to || (r.until && d > r.until)) break; if (d > after) out.push(d); } return out; }
export const nextDue = r => dues(r, r.made, addMonths(r.made > r.from ? r.made : r.from, 13))[0] ?? null;
/** Writes down everything that fell due up to today. Returns the new entries. */
export function runRules(b, today) { const made = []; for (const r of b.rules) { if (r.made >= today) continue; for (const d of dues(r, r.made, today)) if (b.entries.length < MOST) made.push(newEntry(b, { date: d, n: r.n, out: r.out, cat: r.cat, what: r.what, rule: r.id })); r.made = today; } return made; }
export const yearly = r => r.n * EVERY[r.every];
export const active = (r, today) => !r.until || r.until >= today;
/** Payments still to come after today, up to `to`: [{ date, rule }]. */
export const coming = (b, today, to) => b.rules.flatMap(r => dues(r, r.made > today ? r.made : today, to).map(date => ({ date, rule: r }))).sort((x, y) => (x.date < y.date ? -1 : 1));

/* ---------- a month ---------- */
export const saved = g => g.moves.reduce((n, m) => n + m.n, 0) + g.plan.reduce((n, s) => n + (s.on ? s.n : 0), 0);
const savedIn = (b, from, to) => b.goals.reduce((n, g) => n + g.moves.reduce((k, m) => k + (m.date >= from && m.date <= to ? m.n : 0), 0) + g.plan.reduce((k, s) => k + (s.on && s.on >= from && s.on <= to ? s.n : 0), 0), 0);
export function sums(b, from, to) { let income = 0, spent = 0; for (const e of b.entries) if (e.date >= from && e.date <= to) { if (e.out) spent += e.n; else income += e.n; } const put = savedIn(b, from, to); return { income, spent, saved: put, left: income - spent - put }; }
export function month(b, [from, to], today) {
  const s = sums(b, from, to), by = new Map(); for (const e of b.entries) if (e.date >= from && e.date <= to) by.set(e.cat, (by.get(e.cat) ?? 0) + e.n); const now = today >= from && today <= to, days = now ? daysTo(today, to) + 1 : 0, due = now ? coming(b, today, to) : [], toPay = due.reduce((n, x) => n + (x.rule.out ? x.rule.n : 0), 0), toGet = due.reduce((n, x) => n + (x.rule.out ? 0 : x.rule.n), 0);
  const cats = b.cats.filter(c => c.out).map(c => ({ cat: c, n: by.get(c.id) ?? 0, limit: c.limit, over: c.limit > 0 && (by.get(c.id) ?? 0) > c.limit })).filter(c => c.n || c.limit).sort((x, y) => y.n - x.n), limits = cats.reduce((n, c) => n + c.limit, 0);
  const was = addMonths(from, -1), then = now ? addDays(was, Math.min(daysTo(from, today), daysTo(was, addDays(from, -1)))) : addDays(from, -1); return { ...s, now, days, toPay, toGet, perDay: now && s.income ? Math.floor((s.left - toPay) / days) : null, cats, limits, before: sums(b, was, then).spent, income: s.income };
}
/** The last `count` budget months: [{ from, to, income, spent, saved }], oldest first. */
export function trend(b, from, count = 6) { return Array.from({ length: count }, (_, i) => { const a = addMonths(from, i - count + 1), z = addDays(addMonths(a, 1), -1); return { from: a, to: z, ...sums(b, a, z) }; }); }

/* ---------- typing less ---------- */
/** The same shop again: capitals, numbers and signs don't matter. */
export const key = s => s.toLowerCase().normalize('NFC').replace(/[\d\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();
/** The category last used for this name, or null. */
export function guess(b, what, out) { const k = key(what); return k ? b.entries.find(e => e.out === out && key(e.what) === k)?.cat ?? null : null; }
/** Entries written often in the last 90 days, for one-tap buttons. */
export function favourites(b, today, most = 6) { const from = addDays(today, -90), m = new Map(); for (const e of b.entries) if (e.out && !e.rule && e.date >= from && e.date <= today) { const k = `${key(e.what)}|${e.cat}|${e.n}`, o = m.get(k); if (o) o.times++; else m.set(k, { what: e.what, cat: e.cat, n: e.n, times: 1 }); } return [...m.values()].filter(o => o.times > 1).sort((a, b) => b.times - a.times).slice(0, most); }
export const find = (b, words, cat = '') => { const w = words.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean), names = new Map(b.cats.map(c => [c.id, c.name])); return b.entries.filter(e => { if (cat && e.cat !== cat) return false; const s = `${e.what} ${names.get(e.cat)} ${e.date} ${plain(e.n, b.currency)}`.toLowerCase().normalize('NFC'); return w.every(x => s.includes(x)); }); };

/* ---------- savings ---------- */
export function goalState(g, today) { const have = saved(g), left = Math.max(0, g.target - have), days = g.by ? daysTo(today, g.by) : null; return { have, left, share: g.target ? Math.min(1, Math.max(0, have / g.target)) : 0, days, week: left && days > 0 ? Math.ceil(left / Math.max(1, days / 7)) : null, month: left && days > 0 ? Math.ceil(left / Math.max(1, days / 30.44)) : null }; }
/** A savings challenge: `count` amounts that add up to exactly `target`. kind: same, up (a little more each time), down, mixed. */
export function challenge(target, count, kind, currency, random = Math.random) {
  const one = 10 ** decimals(currency), avg = target / count, step = [...Array(9)].map((_, i) => one * 10 ** (8 - i)).flatMap(x => [x * 5, x]).sort((a, b) => b - a).find(x => x <= avg / (kind === 'same' ? 20 : 8)) ?? (avg >= one ? one : 1), weight = Array.from({ length: count }, (_, i) => (kind === 'same' ? 1 : kind === 'down' ? count - i : i + 1)), sum = weight.reduce((a, b) => a + b, 0);
  const list = weight.map(w => Math.max(step <= target / count ? step : 1, Math.floor(target * w / sum / step) * step)); let rest = target - list.reduce((a, b) => a + b, 0); const order = list.map((_, i) => i).sort((a, b) => weight[b] - weight[a] || b - a);
  for (let i = 0; rest >= step; i++) { list[order[i % count]] += step; rest -= step; } for (let i = 0; rest < 0; i = (i + 1) % count) { const k = order[i], cut = Math.min(-rest, step, list[k] - 1); if (cut > 0) { list[k] -= cut; rest += cut; } } list[order[0]] += rest;
  if (kind === 'mixed') for (let i = count - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list;
}
/** Bus or train: single tickets or a pass? trips a week; pass for `passDays` days. Everything per month. */
export function fares(fare, trips, pass, passDays) { const month = Math.round(fare * trips * 52 / 12), year = fare * trips * 52, withPass = pass && passDays ? Math.round(pass * 365 / passDays / 12) : null; return { month, year, withPass, better: withPass === null ? null : withPass < month, saves: withPass === null ? 0 : Math.abs(month - withPass), from: pass && passDays && fare ? Math.ceil(pass / fare / (passDays / 7)) : null }; }

/* ---------- saved data ---------- */
const text = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, lo, hi, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v))) : or), day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(stamp(v)) && addDays(v, 0) === v, arr = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
/** Checks a book from storage or a backup; damaged parts are left out. */
export function clean(b) {
  if (!b || typeof b !== 'object' || typeof b.id !== 'string') return null; const ids = new Set(), c = CURRENCIES.includes(b.currency) ? b.currency : 'USD', d = { id: b.id, name: text(b.name), changed: num(b.changed, 0, 1e14, 0), currency: c, start: num(b.start, 1, 28, 1), next: 1, cats: [], entries: [], rules: [], goals: [] }; let top = 0; const fresh = (x, k) => typeof x.id === 'string' && new RegExp(`^${k}\\d{1,9}$`).test(x.id) && !ids.has(x.id) && !!ids.add(x.id) && (top = Math.max(top, +x.id.slice(1)), true);
  for (const x of arr(b.cats).slice(0, 200)) if (text(x.name).trim() && fresh(x, 'c')) d.cats.push({ id: x.id, name: text(x.name), out: x.out !== false, limit: num(x.limit, 0, 1e14, 0) }); d.next = Math.max(top + 1, num(b.next, 1, 1e9, 1)); for (const out of [true, false]) if (!d.cats.some(x => x.out === out)) newCat(d, out ? 'Other' : 'Other income', out); top = d.next - 1; const cat = x => (d.cats.some(k => k.id === x.cat && k.out === (x.out !== false)) ? x.cat : other(d, x.out !== false).id), good = x => typeof x.n === 'number' && x.n > 0 && x.n <= 1e14;
  for (const x of arr(b.rules).slice(0, 500)) if (good(x) && day(x.from) && Object.hasOwn(EVERY, x.every) && fresh(x, 'r')) d.rules.push({ id: x.id, what: text(x.what), n: num(x.n, 1, 1e14, 1), out: x.out !== false, cat: cat(x), every: x.every, from: x.from, until: day(x.until) ? x.until : '', made: day(x.made) ? x.made : addDays(x.from, -1), stop: x.stop === true }); const rules = new Set(d.rules.map(r => r.id));
  for (const x of arr(b.entries).slice(0, MOST)) if (good(x) && day(x.date) && fresh(x, 'e')) d.entries.push({ id: x.id, date: x.date, n: num(x.n, 1, 1e14, 1), out: x.out !== false, cat: cat(x), what: text(x.what, 200), rule: rules.has(x.rule) ? x.rule : '' }); sorted(d.entries);
  for (const x of arr(b.goals).slice(0, 200)) if (fresh(x, 'g') && num(x.target, 1, 1e14, 0)) d.goals.push({ id: x.id, name: text(x.name), target: num(x.target, 1, 1e14, 1), by: day(x.by) ? x.by : '', moves: arr(x.moves).filter(m => day(m.date) && num(m.n, -1e14, 1e14, 0)).map(m => ({ date: m.date, n: num(m.n, -1e14, 1e14, 0) })), plan: arr(x.plan).filter(s => day(s.date) && good(s)).slice(0, 366).map(s => ({ date: s.date, n: num(s.n, 1, 1e14, 1), on: day(s.on) ? s.on : '' })) });
  d.next = Math.max(top + 1, d.next); return d;
}
export function readBackup(s) { if (s?.app !== 'budget-tracker' || !Array.isArray(s.books)) return null; const list = s.books.map(clean).filter(Boolean); return list.length ? list : null; }

/* ---------- tables ---------- */
const major = (n, b) => n / 10 ** decimals(b.currency);
/** w: { date, type, what, category, amount, currency, spent, received, saved, left, month }. Money out is negative. */
export function entryRows(b, w, list = b.entries) { const names = new Map(b.cats.map(c => [c.id, c.name])); return [[w.date, w.type, w.what, w.category, w.amount, w.currency], ...[...list].reverse().map(e => [e.date, e.out ? w.spent : w.received, e.what, names.get(e.cat), major(e.out ? -e.n : e.n, b), b.currency])]; }
export function monthRows(b, w, today) { const dates = b.entries.map(e => e.date), first = dates.at(-1) ?? today, last = dates[0] > today ? dates[0] : today, cats = b.cats.filter(c => c.out), out = [[w.month, w.received, w.spent, w.saved, w.left, ...cats.map(c => c.name)]]; for (let [from] = period(first, b.start), n = 0; from <= last && n < 600; from = addMonths(from, 1), n++) { const to = addDays(addMonths(from, 1), -1), s = sums(b, from, to), by = new Map(); for (const e of b.entries) if (e.out && e.date >= from && e.date <= to) by.set(e.cat, (by.get(e.cat) ?? 0) + e.n); out.push([from, s.income, s.spent, s.saved, s.left].map((x, i) => (i ? major(x, b) : x)).concat(cats.map(c => major(by.get(c.id) ?? 0, b)))); } return out; }

/* ---------- bank statements ---------- */
const KINDS = { date: /\bdate\b|\bday\b|^datum|^fecha|^data\b/i, what: /descr|narrat|detail|remark|particular|payee|merchant|reference|memo|libell|concept|transaction(?! (date|id|type|amount))|\bname\b|to ?\/ ?from/i, out: /debit|withdraw|paid out|money out|\bout\b|spent|\bdr\b|charge/i, in: /credit|deposit|paid in|money in|\bin\b|received|\bcr\b|lodg/i, amount: /amount|value|\bsum\b|betrag|montant|importe/i };
const SIGN = /^(dr|cr|d|c|debit|credit)\.?$/i;                                               // some banks have a column that only says DR or CR
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
/** order: 'dmy' or 'mdy' for dates such as 03/04/2026. Returns 'YYYY-MM-DD' or null. */
export function readDate(v, order = 'dmy') { const s = String(v ?? '').trim().slice(0, 40); let y, m, d, x; if ((x = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s))) [, y, m, d] = x; else if ((x = /^(?:[a-z]{3,9},? )?(\d{1,2})[-/. ]+(\d{1,2})[-/. ]+(\d{4}|\d{2})(?!\d)/i.exec(s))) [, d, m, y] = order === 'mdy' ? [0, x[2], x[1], x[3]] : x; else if ((x = /^(?:[a-z]{3,9},? )?(\d{1,2})(?:st|nd|rd|th)?[-/. ]*([a-z]{3,9})[-/., ]*(\d{4}|\d{2})(?!\d)/i.exec(s))) [, d, m, y] = x; else if ((x = /^([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})/i.exec(s))) [, m, d, y] = x; else return null; if (!/\d/.test(m)) m = MONTHS.indexOf(m.slice(0, 3).toLowerCase()) + 1; y = +y < 100 ? 2000 + +y : +y; const r = `${y}-${two(m)}-${two(d)}`; return y > 1900 && y < 2200 && day(r) ? r : null; }
/** Finds the heading line and what each column holds. -1 = not there. */
export function guessColumns(rows) {
  let head = -1, best = 1; rows.slice(0, 30).forEach((r, i) => { const n = Object.values(KINDS).filter(k => r.some(c => k.test(String(c ?? '')) && String(c).length < 40)).length; if (n > best && r.filter(c => String(c ?? '').trim()).length > 2) { best = n; head = i; } });
  const col = { head, date: -1, what: -1, amount: -1, out: -1, in: -1, sign: -1 }, h = (rows[head] ?? []).map(c => String(c ?? '')), body = rows.slice(head + 1).filter(r => r.some(c => String(c ?? '').trim())), taken = new Set(), take = (k, i) => { if (i >= 0) { col[k] = i; taken.add(i); } };
  const sample = body.slice(0, 200), width = Math.max(0, ...rows.slice(0, 50).map(r => r.length)), like = f => { let top = 0, at = -1; for (let i = 0; i < width; i++) if (!taken.has(i)) { const n = sample.filter(r => f(String(r[i] ?? '').trim())).length; if (n > top) { top = n; at = i; } } return top > sample.length * 0.3 ? at : -1; };
  take('sign', like(s => SIGN.test(s))); if (head >= 0) { for (const k of ['date', 'out', 'in', 'amount', 'what']) take(k, h.findIndex((c, i) => !taken.has(i) && !/balance|saldo/i.test(c) && (k === 'date' || !/date/i.test(c)) && KINDS[k].test(c))); if (col.out < 0 || col.in < 0) { taken.delete(col.out); taken.delete(col.in); if (col.amount < 0) col.amount = Math.max(col.out, col.in); col.out = col.in = -1; } else col.amount = -1; }
  if (col.date < 0) take('date', like(s => readDate(s) || readDate(s, 'mdy'))); if (col.amount < 0 && col.out < 0) take('amount', like(s => s.length < 30 && /\d/.test(s) && /^[^a-z]*[\d.,() -]+[^a-z]*(cr|dr)?$/i.test(s))); if (col.what < 0) take('what', like(s => (s.match(/\p{L}/gu)?.length ?? 0) > 2)); const dates = body.map(r => /^\s*(\d{1,2})[-/. ](\d{1,2})[-/. ]\d{2,4}/.exec(String(r[col.date] ?? ''))).filter(Boolean); return { ...col, order: dates.some(x => +x[1] > 12) ? 'dmy' : dates.some(x => +x[2] > 12) ? 'mdy' : null };
}
/** Turns bank rows into entries: { list: [{ date, n, out, what, cat, known }], skipped }. flip: in the amount column, plus means money out. */
export function readBank(b, rows, col, { order = 'dmy', flip = false } = {}) {
  const have = new Map(), list = []; let skipped = 0; for (const e of b.entries) { const k = `${e.date}|${e.n}|${e.out}`; have.set(k, (have.get(k) ?? 0) + 1); } const cash = v => { const s = String(v ?? '').trim(); if (!/\d/.test(s)) return 0; const n = amount(s.replace(/\+/g, '').replace(/\b(cr|dr)\b\.?/i, ''), b.currency); return n === null ? null : /^\(.*\)$/.test(s) || /\bdr\b/i.test(s) ? -Math.abs(n) : n; };
  for (const r of rows.slice(col.head + 1)) { if (!r.some(c => String(c ?? '').trim())) continue; const date = readDate(r[col.date], order); let n; if (col.amount >= 0) { const mark = col.sign >= 0 ? String(r[col.sign] ?? '').trim() : ''; n = cash(r[col.amount]) * (flip ? -1 : 1); if (SIGN.test(mark)) n = Math.abs(n) * (/^d/i.test(mark) ? -1 : 1); } else { const o = cash(r[col.out]), i = cash(r[col.in]); n = o === null || i === null ? null : Math.abs(i) - Math.abs(o); } if (!date || !n) { skipped++; continue; } const out = n < 0, what = String(r[col.what] ?? '').replace(/\s+/g, ' ').trim().slice(0, 200), k = `${date}|${Math.abs(n)}|${out}`, seen = have.get(k) ?? 0; if (seen) have.set(k, seen - 1); list.push({ date, n: Math.abs(n), out, what, cat: guess(b, what, out) ?? other(b, out).id, known: seen > 0 }); } return { list, skipped };
}
