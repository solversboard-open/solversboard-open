// Double-entry bookkeeping behind plain words: money in, money out, moved, owed. Everything is worked out from the entries; amounts are whole small units (kobo, cents).
import { CURRENCIES, decimals, over, readNumber } from './money.js';
export const KINDS = ['in', 'out', 'move', 'wear', 'shift'];
/** What a category is: income, cost, something owned, a loan taken, or the owner's own money. */
export const SIDES = ['in', 'out', 'own', 'loan', 'owner'];
export const SORTS = ['cash', 'bank', 'mobile', 'card'];
export const USES = ['business', 'church', 'school', 'group', 'home'];
export const MOST = 50000;
const LIMIT = 1e14, DAY = 86400000;
const str = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000b-\u001f]+/g, ' ').trim().slice(0, n), one = (l, v, other) => (l.includes(v) ? v : other), whole = (v, a, b, other = 0) => (Number.isSafeInteger(v) && v >= a && v <= b ? v : other), list = v => (Array.isArray(v) ? v : []), idOf = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);

/* ---------- days ---------- */
export const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m || +m[1] < 1900 || +m[1] > 2199) return null; const d = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(d).toISOString().slice(0, 10) === s ? d : null; };
export const addDays = (s, n) => new Date(parseDay(s) + n * DAY).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
export const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); };
/** The first and last day of the year a day belongs to; a year may start in any month ("04-01"). */
export function yearOf(day, start = '01-01') { const y = +day.slice(0, 4) - (day.slice(5) < start ? 1 : 0), from = `${y}-${start}`; return [from, addDays(`${y + 1}-${start}`, -1)]; }
/** The span of a choice: month, lastmonth, quarter, year, lastyear, all. */
export function spanOf(kind, today, start = '01-01', first = '') {
  const m = today.slice(0, 7) + '-01', [y] = yearOf(today, start); if (kind === 'month') return [m, addDays(addMonths(m, 1), -1)]; if (kind === 'lastmonth') return [addMonths(m, -1), addDays(m, -1)];
  if (kind === 'quarter') { let q = y; while (addMonths(q, 3) <= today) q = addMonths(q, 3); return [q, addDays(addMonths(q, 3), -1)]; } if (kind === 'lastyear') return yearOf(addDays(y, -1), start); if (kind === 'all') return [first && first < today ? first : y, today]; return yearOf(today, start);
}

/* ---------- money ---------- */
/** Reads "1,200.50" or a sum such as "500+250" into small units; null when it can't be read. */
export function amount(v, cur) { const parts = String(v ?? '').split('+').filter(x => x.trim()); let sum = 0; if (!parts.length) return null; for (const x of parts) { const n = readNumber(x); if (n === null) return null; sum += Number(over(n * 10n ** BigInt(decimals(cur)), 10000n)); } return Math.abs(sum) <= LIMIT ? sum : null; }
/** The way back, for a field: "1200.50". */
export const plain = (n, cur) => { const d = decimals(cur), s = String(Math.abs(n)).padStart(d + 1, '0'), out = d ? s.slice(0, -d) + (n % 10 ** d ? '.' + s.slice(-d) : '') : s; return n < 0 ? '-' + out : out; };
export const major = (n, cur) => n / 10 ** decimals(cur);

/* ---------- records ---------- */
export const newBook = (id, more = {}) => ({ id, type: 'book', name: '', address: '', use: 'business', cur: 'USD', start: '01-01', open: '', lock: '', signs: '', places: [], cats: [], funds: [], ...more });
export const newEntry = (id, b, more = {}) => ({ id, type: 'entry', b, kind: 'in', day: '', no: 0, place: '', to: '', lines: [], sum: 0, who: '', what: '', ref: '', bill: '', off: false, seen: {}, pics: [], ...more });
export const newBill = (id, b, more = {}) => ({ id, type: 'bill', b, side: 'in', day: '', due: '', lines: [], sum: 0, who: '', what: '', ref: '', off: false, pics: [], ...more });
const named = (v, most, more) => { const seen = new Set(); return list(v).filter(x => idOf(x?.id) && str(x.name, 80) && !seen.has(x.id) && seen.add(x.id)).slice(0, most).map(x => ({ id: x.id, name: str(x.name, 80), sum: whole(x.sum, -LIMIT, LIMIT), ...(x.gone === true && { gone: true }), ...more(x) })); };
const linesOf = v => list(v).filter(l => idOf(l?.cat) && Number.isSafeInteger(l.sum) && l.sum !== 0 && Math.abs(l.sum) <= LIMIT).slice(0, 40).map(l => ({ cat: l.cat, fund: idOf(l.fund) ? l.fund : '', sum: l.sum }));
/** One record, checked, or null. */
export function clean(r) {
  if (!r || !idOf(r.id)) return null; const o = { changed: Number.isFinite(r.changed) ? r.changed : 0 }, day = v => (parseDay(v) !== null ? v : ''), pics = () => list(r.pics).filter(idOf).slice(0, 6);
  if (r.type === 'book') return { ...newBook(r.id), ...o, name: str(r.name, 120), address: str(r.address, 300), use: one(USES, r.use, 'business'), cur: one(CURRENCIES, r.cur, 'USD'), start: /^(0[1-9]|1[0-2])-(0[1-9]|1\d|2[0-8])$/.test(r.start) ? r.start : '01-01', open: day(r.open), lock: day(r.lock), signs: str(r.signs, 200), places: named(r.places, 30, x => ({ sort: one(SORTS, x.sort, 'cash') })), cats: named(r.cats, 200, x => ({ side: one(SIDES, x.side, 'out') })), funds: named(r.funds, 60, () => ({})) };
  if (!idOf(r.b)) return null; const words = { who: str(r.who, 120), what: str(r.what, 500), ref: str(r.ref, 60), off: r.off === true };
  if (r.type === 'entry') { const kind = one(KINDS, r.kind, ''), e = newEntry(r.id, r.b, { ...o, ...words, kind, day: day(r.day), no: whole(r.no, 0, 1e9), place: idOf(r.place) ? r.place : '', to: idOf(r.to) ? r.to : '', lines: linesOf(r.lines), sum: whole(r.sum, 1, LIMIT), bill: idOf(r.bill) ? r.bill : '', seen: Object.fromEntries(Object.entries(r.seen && typeof r.seen === 'object' ? r.seen : {}).filter(([k]) => idOf(k)).slice(0, 2).map(([k, v]) => [k, day(v)])), pics: pics() }); if (typeof r.src === 'string') e.src = str(r.src, 60); if (!kind || !e.day || !e.sum) return null; if ((kind === 'in' || kind === 'out') && !(e.place && (e.bill || e.lines.reduce((n, l) => n + l.sum, 0) === e.sum))) return null; if (kind === 'move' && !(e.place && e.to && e.place !== e.to)) return null; if (kind === 'wear' && !(e.lines.length === 1 && e.to)) return null; if (kind === 'shift' && e.place === e.to) return null; return e; }
  if (r.type === 'bill') { const b = newBill(r.id, r.b, { ...o, ...words, side: one(['in', 'out'], r.side, 'in'), day: day(r.day), due: day(r.due), lines: linesOf(r.lines), sum: whole(r.sum, 1, LIMIT), pics: pics() }); if (typeof r.src === 'string') b.src = str(r.src, 60); return b.day && b.sum && b.lines.reduce((n, l) => n + l.sum, 0) === b.sum ? b : null; }
  if (r.type === 'check') return r.place && idOf(r.place) && day(r.day) && Number.isSafeInteger(r.sum) ? { id: r.id, type: 'check', b: r.b, ...o, place: r.place, day: r.day, sum: r.sum } : null;
  if (r.type === 'plan') return /^\d{4}$/.test(r.year) ? { id: r.id, type: 'plan', b: r.b, ...o, year: r.year, sums: Object.fromEntries(Object.entries(r.sums && typeof r.sums === 'object' ? r.sums : {}).filter(([k, v]) => idOf(k) && whole(v, 1, LIMIT)).slice(0, 200)) } : null; return null;
}

/* ---------- double entry ---------- */
/** Shares a payment over the lines of its bill, so that all payments together give exactly the lines. before: paid earlier. */
export function share(lines, total, before, sum) { const cut = p => { const out = []; let used = 0; lines.forEach((l, i) => { const v = i === lines.length - 1 ? p - used : Math.round(l.sum * p / total); out.push(v); used += v; }); return out; }, a = cut(before), b = cut(before + sum); return lines.map((l, i) => ({ cat: l.cat, fund: l.fund, sum: b[i] - a[i] })).filter(l => l.sum); }
/** All records of one book, ready to be counted: { book, entries, bills, paid: Map bill -> sum, parts: Map entry -> lines }. */
export function ready(book, records) {
  const entries = records.filter(r => r.type === 'entry' && r.b === book.id).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.no - b.no)), bills = records.filter(r => r.type === 'bill' && r.b === book.id).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)), byId = new Map(bills.map(b => [b.id, b])), paid = new Map(), parts = new Map();
  for (const e of entries) { if (e.off) continue; const b = e.bill && byId.get(e.bill); if (!b) { parts.set(e.id, e.lines); continue; } const was = paid.get(b.id) ?? 0; parts.set(e.id, share(b.lines, b.sum, was, e.sum)); paid.set(b.id, was + e.sum); }
  return { book, entries, bills, byId, paid, parts, side: new Map(book.cats.map(c => [c.id, c.side])) };
}
/** The two (or more) sides of one entry or bill: { acc, fund, sum }. Plus is money or something owned or a cost; the sum is always 0. acc: p:place, c:category, owed (to us), owing (by us). */
export function postings(r, d) {
  if (r.off) return []; const out = [], put = (acc, fund, sum) => { if (sum) out.push({ acc, fund, sum }); };
  if (r.type === 'bill') { const s = r.side === 'in' ? 1 : -1; for (const l of r.lines) { put(s > 0 ? 'owed' : 'owing', l.fund, s * l.sum); put('c:' + l.cat, l.fund, -s * l.sum); } return out; }
  if (r.kind === 'move') { put('p:' + r.place, '', -r.sum); put('p:' + r.to, '', r.sum); return out; } if (r.kind === 'wear') { const l = r.lines[0]; put('c:' + r.to, l.fund, -r.sum); put('c:' + l.cat, l.fund, r.sum); return out; } if (r.kind === 'shift') return out;
  const s = r.kind === 'in' ? 1 : -1, b = r.bill && d.byId.get(r.bill); for (const l of d.parts.get(r.id) ?? r.lines) { put('p:' + r.place, l.fund, s * l.sum); put(b ? (b.side === 'in' ? 'owed' : 'owing') : 'c:' + l.cat, l.fund, -s * l.sum); } return out;
}
/** What stood in the book on the first day: { acc, fund, sum }, with the capital that balances it. */
export function opening(book) { const out = book.places.filter(p => p.sum).map(p => ({ acc: 'p:' + p.id, fund: '', sum: p.sum })); for (const c of book.cats) if (c.sum && c.side === 'own') out.push({ acc: 'c:' + c.id, fund: '', sum: c.sum }); else if (c.sum && c.side === 'loan') out.push({ acc: 'c:' + c.id, fund: '', sum: -c.sum }); const n = out.reduce((s, x) => s + x.sum, 0); if (n) out.push({ acc: 'start', fund: '', sum: -n }); return out; }
/** Balance of every account at the end of a day: Map acc -> sum. */
export function balances(d, to = '9999-12-31') { const m = new Map(), put = l => { for (const p of l) m.set(p.acc, (m.get(p.acc) ?? 0) + p.sum); }; put(opening(d.book)); for (const r of [...d.entries, ...d.bills]) if (r.day <= to) put(postings(r, d)); return m; }

/* ---------- reports ---------- */
const add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v), inside = (r, from, to) => !r.off && r.day >= from && r.day <= to;
/** Money in and out: what was there, what came and went by category, what is there now. The bills that were paid count under their category. */
export function flow(d, from, to) {
  const ins = new Map(), outs = new Map(), start = balances(d, addDays(from, -1)), end = balances(d, to), places = d.book.places.map(p => ({ id: p.id, name: p.name, gone: p.gone, start: start.get('p:' + p.id) ?? 0, end: end.get('p:' + p.id) ?? 0, ins: 0, outs: 0, moved: 0 })), at = new Map(places.map(p => [p.id, p]));
  for (const e of d.entries) { if (!inside(e, from, to)) continue; if (e.kind === 'move') { const a = at.get(e.place), b = at.get(e.to); if (a) a.moved -= e.sum; if (b) b.moved += e.sum; } if (e.kind !== 'in' && e.kind !== 'out') continue; const p = at.get(e.place); if (p) p[e.kind === 'in' ? 'ins' : 'outs'] += e.sum; for (const l of d.parts.get(e.id) ?? []) add(e.kind === 'in' ? ins : outs, l.cat, l.sum); }
  const sum = (l, k) => l.reduce((n, x) => n + x[k], 0), total = m => [...m.values()].reduce((a, b) => a + b, 0); return { ins, outs, places, start: sum(places, 'start'), end: sum(places, 'end'), came: total(ins), went: total(outs) };
}
/** Income and costs: Map category -> sum for each side, and what is left. basis 'billed' counts bills on their day, 'paid' counts them when the money moves. */
export function result(d, from, to, basis = 'billed') {
  const inc = new Map(), cost = new Map(), put = (cat, plus) => { const s = d.side.get(cat); if (s === 'in') add(inc, cat, -plus); else if (s === 'out') add(cost, cat, plus); };
  if (basis === 'paid') { for (const e of d.entries) { if (!inside(e, from, to)) continue; if (e.kind === 'wear') put(e.lines[0].cat, e.sum); else if (e.kind === 'in' || e.kind === 'out') for (const l of d.parts.get(e.id) ?? []) put(l.cat, e.kind === 'in' ? -l.sum : l.sum); } } else for (const r of [...d.entries, ...d.bills]) if (inside(r, from, to)) for (const p of postings(r, d)) if (p.acc.startsWith('c:')) put(p.acc.slice(2), p.sum);
  const total = m => [...m.values()].reduce((a, b) => a + b, 0), income = total(inc), costs = total(cost); return { inc, cost, income, costs, left: income - costs };
}
/** What is owned and owed on a day: { own, owe, capital, start, owner, before, now, total }. own = owe + capital, always. */
export function position(d, day) {
  const m = balances(d, day), [y] = yearOf(day, d.book.start), own = [], owe = [], owner = []; for (const p of d.book.places) { const v = m.get('p:' + p.id) ?? 0; if (v) own.push([p.name, v]); } if (m.get('owed')) own.push(['owed', m.get('owed')]); let all = 0;
  for (const c of d.book.cats) { const v = m.get('c:' + c.id) ?? 0; if (c.side === 'own' && v) own.push([c.name, v]); else if (c.side === 'loan' && v) owe.push([c.name, -v]); else if (c.side === 'owner' && v) owner.push([c.name, -v]); else if (c.side === 'in' || c.side === 'out') all -= v; } if (m.get('owing')) owe.push(['owing', -m.get('owing')]);
  const now = result(d, y, day).left, sum = l => l.reduce((n, x) => n + x[1], 0), start = -(m.get('start') ?? 0); return { own, owe, owner, start, before: all - now, now, year: y, assets: sum(own), debts: sum(owe), capital: start + sum(owner) + all };
}
/** Funds with a purpose: the money that is there for each: [{ id, name, start, ins, outs, moved, end }]. The first one (id '') is for everything else. Together they are the money in all places, plus what others owe, less what is owed on bills. */
export function funds(d, from, to) {
  const of = new Map([['', { id: '', name: '', start: 0, ins: 0, outs: 0, moved: 0 }], ...d.book.funds.map(f => [f.id, { id: f.id, name: f.name, gone: f.gone, start: f.sum, ins: 0, outs: 0, moved: 0 }])]), at = id => of.get(id) ?? of.get(''); of.get('').start = d.book.places.reduce((n, p) => n + p.sum, 0) - d.book.funds.reduce((n, f) => n + f.sum, 0);
  for (const r of [...d.entries, ...d.bills]) { if (r.off || r.day > to || r.kind === 'wear') continue; const early = r.day < from; if (r.kind === 'shift') { const a = at(r.place), b = at(r.to); if (early) { a.start -= r.sum; b.start += r.sum; } else { a.moved -= r.sum; b.moved += r.sum; } continue; } for (const p of postings(r, d)) { if (!p.acc.startsWith('c:')) continue; const f = at(p.fund); if (early) f.start -= p.sum; else if (['in', 'loan', 'owner'].includes(d.side.get(p.acc.slice(2)))) f.ins -= p.sum; else f.outs += p.sum; } }
  return [...of.values()].map(f => ({ ...f, end: f.start + f.ins - f.outs + f.moved }));
}
/** Every line of one place, category or fund, with what is there after it: { start, lines: [{ r, sum, left }], end }. acc as in postings. Categories count from the first day of the span. */
export function ledger(d, acc, from, to) { const flip = acc.startsWith('c:') && ['in', 'loan', 'owner'].includes(d.side.get(acc.slice(2))) ? -1 : 1, runs = acc.startsWith('c:') && ['in', 'out'].includes(d.side.get(acc.slice(2))), start = runs ? 0 : flip * (balances(d, addDays(from, -1)).get(acc) ?? 0), lines = []; let left = start; for (const r of [...d.entries, ...d.bills].filter(r => inside(r, from, to)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))) { const sum = flip * postings(r, d).reduce((n, p) => n + (p.acc === acc ? p.sum : 0), 0); if (!sum) continue; left += sum; lines.push({ r, sum, left }); } return { start, lines, end: left }; }
/** Bills that are not fully paid on a day, oldest due day first: [{ bill, left, late }]. late: days after the due day. */
export function open(d, side, day) { const paid = new Map(); for (const e of d.entries) if (e.bill && !e.off && e.day <= day) add(paid, e.bill, e.sum); return d.bills.filter(b => b.side === side && !b.off && b.day <= day).map(b => ({ bill: b, left: b.sum - (paid.get(b.id) ?? 0), late: Math.max(0, between(b.due || b.day, day)) })).filter(x => x.left > 0).sort((a, b) => ((a.bill.due || a.bill.day) < (b.bill.due || b.bill.day) ? -1 : 1)); }
/** The same by person: [{ who, sum, parts: [not yet due, 1-30, 31-60, 61-90, over 90 days] }], most first. */
export function byWho(l) { const m = new Map(); for (const x of l) { const k = x.bill.who.toLowerCase(), o = m.get(k) ?? { who: x.bill.who, sum: 0, parts: [0, 0, 0, 0, 0] }; o.sum += x.left; o.parts[x.late <= 0 ? 0 : x.late <= 30 ? 1 : x.late <= 60 ? 2 : x.late <= 90 ? 3 : 4] += x.left; m.set(k, o); } return [...m.values()].sort((a, b) => b.sum - a.sum); }
/** The span before, to compare with: whole months stay whole months. full: the last day when the span is not over yet; then the one before stops at the same day. */
export function earlier(from, to, full = to) { const next = addDays(full, 1); if (from.endsWith('-01') && next.endsWith('-01')) { const n = (+next.slice(0, 4) - +from.slice(0, 4)) * 12 + +next.slice(5, 7) - +from.slice(5, 7); return [addMonths(from, -n), full === to ? addDays(from, -1) : addMonths(to, -n)]; } const n = between(from, full) + 1; return [addDays(from, -n), addDays(to, -n)]; }
/** Income, costs and the rest for each month of a span: [{ from, income, costs, left }]. */
export function months(d, from, to, basis) { const out = []; for (let m = from.slice(0, 7) + '-01'; m <= to && out.length < 60; m = addMonths(m, 1)) { const a = m < from ? from : m, e = addDays(addMonths(m, 1), -1); out.push({ from: m, ...result(d, a, e > to ? to : e, basis) }); } return out; }
/** Planned and real sums of a year: [{ cat, plan, real }], for income and costs. */
export function versus(d, plan, from, to, basis) { const r = result(d, from, to, basis), sums = plan?.sums ?? {}; return d.book.cats.filter(c => c.side === 'in' || c.side === 'out').map(c => ({ cat: c, plan: sums[c.id] ?? 0, real: (c.side === 'in' ? r.inc : r.cost).get(c.id) ?? 0 })).filter(x => x.plan || x.real); }

/* ---------- checking with the bank ---------- */
/** What the bank should say when everything ticked is on the statement: { book, ticked, open: [entries], diff }. */
export function check(d, place, day, sum) { const start = d.book.places.find(p => p.id === place)?.sum ?? 0; let ticked = start, all = start; const waiting = []; for (const e of d.entries) { if (e.off || e.day > day) continue; const v = postings(e, d).reduce((n, p) => n + (p.acc === 'p:' + place ? p.sum : 0), 0); if (!v) continue; all += v; if (place in e.seen) ticked += v; else waiting.push({ e, sum: v }); } return { book: all, ticked, waiting, diff: sum === null ? null : sum - ticked }; }
/** Pairs lines of a statement [{ day, sum, what }] with entries: `done` when the same line was ticked before (same day on the statement, same amount), otherwise `e`: an entry not ticked yet with the same amount, at most `days` apart, the closest first. */
export function pairUp(d, place, lines, days = 7) {
  const old = new Map(), free = new Map(), out = lines.map(l => ({ ...l, e: null, done: false })), mine = (e, k) => { const v = postings(e, d).reduce((n, p) => n + (p.acc === 'p:' + place ? p.sum : 0), 0); return k ? `${k}|${v}` : v; };
  for (const e of d.entries) { if (e.off) continue; if (place in e.seen) { const k = mine(e, e.seen[place] || e.day); old.set(k, (old.get(k) ?? 0) + 1); } else { const v = mine(e); if (!v) continue; const k = `${e.day}|${v}`; if (free.has(k)) free.get(k).push(e); else free.set(k, [e]); } }
  for (const l of out) { const k = `${l.day}|${l.sum}`, n = old.get(k) ?? 0; if (n) { l.done = true; old.set(k, n - 1); } }
  for (let near = 0; near <= days; near++) for (const l of out) { if (l.e || l.done) continue; for (const day of near ? [addDays(l.day, -near), addDays(l.day, near)] : [l.day]) { const e = free.get(`${day}|${l.sum}`)?.shift(); if (e) { l.e = e; break; } } } return out;
}
const tokens = s => str(s, 500).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}]+/u).filter(w => w.length > 2);
/** Guesses the category of a statement line from what similar entries had. Returns { cat, fund } or null. */
export function guesser(d) { const seen = new Map(); for (const e of d.entries) { if (e.off || e.bill || e.lines.length !== 1 || (e.kind !== 'in' && e.kind !== 'out')) continue; for (const w of new Set(tokens(`${e.who} ${e.what}`))) { const k = e.kind + w, m = seen.get(k) ?? new Map(), c = `${e.lines[0].cat} ${e.lines[0].fund}`; m.set(c, (m.get(c) ?? 0) + 1); seen.set(k, m); } } return (kind, text) => { const score = new Map(); for (const w of new Set(tokens(text))) { const m = seen.get(kind + w); if (!m) continue; const all = [...m.values()].reduce((a, b) => a + b, 0); for (const [c, n] of m) score.set(c, (score.get(c) ?? 0) + n / all / Math.sqrt(m.size)); } const best = [...score].sort((a, b) => b[1] - a[1])[0]; if (!best || best[1] < 0.6) return null; const [cat, fund] = best[0].split(' '); return { cat, fund }; }; }

/* ---------- rules for changing ---------- */
export const nextNo = d => d.entries.reduce((n, e) => Math.max(n, e.no), 0) + 1;
/** A closed time can't be changed any more. */
export const closed = (book, ...days) => !!book.lock && days.some(x => x && x <= book.lock);
/** Whether something is used, so it can only be put aside, not removed. */
export function used(d, id) { return d.entries.some(e => e.place === id || e.to === id || e.lines.some(l => l.cat === id || l.fund === id)) || d.bills.some(b => b.lines.some(l => l.cat === id || l.fund === id)); }
