// Sums for loans, debts, rent, pay and prices. Loans and debts count in whole small units (cents, kobo), so every table adds up exactly.
export const EVERY = { month: 12, fortnight: 26, week: 52 };
export const MOST = 2600;
const FAR = 1200, safe = n => Number.isFinite(n) && Math.abs(n) <= 9e14, round = Math.round, share = (i, n) => -Math.expm1(-n * Math.log1p(i));       // share: 1 - (1 + i) ** -n, exact for tiny rates too

/* ---------- loans ---------- */
/** Pays back `sum` with `pay` each time until nothing is left, at most n times. force: the last payment takes whatever is left. */
function run(sum, i, pay, n, force) {
  const rows = []; let left = sum; for (let k = 1; k <= n && left > 0; k++) { const interest = round(left * i), all = left + interest, p = force && k === n ? all : Math.min(pay, all); left = all - p; if (!safe(all)) return null; rows.push({ n: k, pay: p, interest, part: p - interest, left }); } return rows;
}
/** Interest on the whole amount for the whole time, spread evenly. */
function flat(sum, interest, pay, n) { const rows = []; let rest = sum + interest, given = 0, paid = 0; const all = rest; for (let k = 1; k <= n && rest > 0; k++) { const p = k === n ? rest : Math.min(pay, rest); rest -= p; paid += p; const now = round(interest * (paid / all)), part = p - (now - given); given = now; rows.push({ n: k, pay: p, interest: p - part, part, left: round(rest * (sum / all)) }); } return rows; }
const add = (rows, k) => rows.reduce((a, r) => a + r[k], 0);
/** The yearly interest, on what is still owed, at which the payments are worth exactly what was received. Percent, or null. */
export function trueRate(got, pays, times) { if (!(got > 0)) return null; const worth = i => { let s = 0, d = 1; for (const p of pays) { d /= 1 + i; s += p * d; } return s; }; if (worth(0) <= got) return 0; let a = 0, b = 1; while (worth(b) > got) { b *= 2; if (b > 1e6) return null; } for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (worth(m) > got) a = m; else b = m; } return (a + b) / 2 * times * 100; }
/**
 * o: { find: 'pay' | 'amount' | 'length', amount, pay, n, rate: percent a year, kind: 'reducing' | 'flat', every, fee, extra }. Amounts in small units.
 * Returns { amount, pay, rows, plain: rows without extra, interest, total, fee, real } or { bad: 'never' | 'big' | 'long' }.
 */
export function loan(o) {
  const times = EVERY[o.every], i = o.rate / 100 / times, whole = o.kind === 'flat'; let { amount, pay, n } = o, plain;
  if (o.find === 'amount') amount = Math.floor((whole ? n * pay / (1 + i * n) : i ? pay * share(i, n) / i : pay * n) + 1e-6);
  if (o.find === 'length') { if (pay <= amount * i) return { bad: 'never' }; if (whole) { n = Math.ceil(amount / (pay - amount * i) - 1e-9); if (n > MOST) return { bad: 'long' }; } else { plain = run(amount, i, pay, MOST); if (!plain) return { bad: 'big' }; if (plain.at(-1).left) return { bad: 'long' }; n = plain.length; } }
  if (!(amount >= 1) || !safe(amount * (1 + i * n))) return { bad: amount < 1 ? 'small' : 'big' };
  if (whole) { const interest = round(amount * i * n); if (o.find === 'pay') pay = Math.ceil((amount + interest) / n); plain = flat(amount, interest, pay, n); }
  else if (o.find !== 'length') { if (o.find === 'pay') pay = Math.ceil((i ? amount * i / share(i, n) : amount / n) - 1e-6); if (!safe(pay * n)) return { bad: 'big' }; for (let k = 0; k < 4; k++) { plain = run(amount, i, pay, n, true); if (!plain || o.find !== 'pay' || plain.at(-1).pay <= pay) break; pay++; } }
  if (!plain) return { bad: 'big' }; const rows = o.extra > 0 && !whole ? run(amount, i, pay + o.extra, MOST) : plain; if (!rows) return { bad: 'big' }; const interest = add(rows, 'interest'), fee = o.fee || 0; return { amount, pay, rows, plain, interest, fee, total: add(rows, 'pay') + fee, real: trueRate(amount - fee, plain.map(r => r.pay), times) };
}
/** Adds up the table in years (or shows every payment when there are few): [{ from, to, interest, part, left }]. */
export function years(rows, every) { const by = rows.length > 24 || rows.length > EVERY[every] * 2 ? EVERY[every] : 1, out = []; for (let k = 0; k < rows.length; k += by) { const l = rows.slice(k, k + by); out.push({ from: k + 1, to: k + l.length, interest: add(l, 'interest'), part: add(l, 'part'), left: l.at(-1).left }); } return { by, list: out }; }
/** The day of payment k (1 = the first), from a day like 2026-01-31. Short months use their last day. */
export function payDay(first, k, every) { const [y, m, d] = first.split('-').map(Number); if (every !== 'month') return new Date(Date.UTC(y, m - 1, d + (k - 1) * (every === 'week' ? 7 : 14))).toISOString().slice(0, 10); const last = new Date(Date.UTC(y, m - 1 + k, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 2 + k, Math.min(d, last))).toISOString().slice(0, 10); }

/* ---------- several debts ---------- */
/** list: [{ left, rate: percent a year, min }]. order: 'high' (dearest first), 'small' (smallest first) or 'none' (each its own payment, nothing moves on). */
export function payOff(list, extra, order) {
  const d = list.map((x, i) => ({ ...x, i })), budget = d.reduce((a, x) => a + x.min, 0) + extra, done = []; let interest = 0, paid = 0, m = 0; const turn = [...d].sort(order === 'small' ? (a, b) => a.left - b.left || b.rate - a.rate : (a, b) => b.rate - a.rate || a.left - b.left), give = (x, n) => { const p = Math.min(n, x.left); x.left -= p; paid += p; if (!x.left && p) done.push({ i: x.i, month: m }); return p; };
  while (d.some(x => x.left) && m < FAR) { m++; for (const x of d) { const n = round(x.left * x.rate / 1200); x.left += n; interest += n; if (!safe(x.left)) return { never: true, done, grows: d.filter(y => y.left).map(y => y.i) }; } let rest = budget; for (const x of d) if (x.left) rest -= give(x, x.min); if (order !== 'none') for (const x of turn) if (x.left && rest > 0) rest -= give(x, rest); }
  const open = d.filter(x => x.left); return open.length ? { never: true, done, grows: open.map(x => x.i) } : { months: m, interest, paid, done };
}
/** The smallest extra a month that clears everything within so many months. */
export function extraFor(list, months, order = 'high') { const ok = e => { const r = payOff(list, e, order); return !r.never && r.months <= months; }; if (ok(0)) return 0; let a = 0, b = list.reduce((s, x) => s + x.left * (1 + x.rate / 1200) + 1, 0); b = Math.ceil(b); while (b - a > 1) { const m = Math.floor((a + b) / 2); if (ok(m)) b = m; else a = m; } return b; }

/* ---------- rent ---------- */
/** All amounts a month except rent when rentPer is 'year'. agent: percent of a year's rent. */
export function rent(o) {
  const cap = o.income * o.share / 100, room = o.income - o.bills - o.living - o.saving, most = Math.max(0, Math.min(cap, room)), month = (o.rentPer === 'year' ? o.rent / 12 : o.rent), mine = month / o.people, first = (month * o.advance + o.deposit + month * 12 * o.agent / 100 + o.other) / o.people, gap = Math.max(0, first - o.have);
  return { most, by: room < cap ? 'room' : 'cap', mine, part: o.income ? mine / o.income * 100 : 0, left: room - mine, first, gap, monthly: o.months > 0 ? gap / o.months : null };
}

/* ---------- pay ---------- */
/** Nigeria Tax Act 2025, for income from 1 January 2026: [up to, percent] on a year's taxable income. */
export const NIGERIA = [[800000, 0], [3000000, 15], [12000000, 18], [25000000, 21], [50000000, 23], [null, 25]];
/** bands: [{ to: number or null, rate }] in rising order. */
export function tax(bands, sum) { let from = 0, t = 0; for (const b of bands) { const to = b.to ?? Infinity; if (sum <= from) break; t += (Math.min(sum, to) - from) * b.rate / 100; from = to; } return t; }
/** Puts bands in order; null when they can't be right. */
export function order(bands) { const l = [...bands].sort((a, b) => (a.to ?? Infinity) - (b.to ?? Infinity)); return l.every((b, i) => b.rate >= 0 && b.rate <= 100 && (b.to === null || b.to > 0) && (!i || (b.to ?? Infinity) > (l[i - 1].to ?? Infinity))) ? l : null; }
export const yearly = (n, per, hours, days) => n * { hour: hours * 52, day: days * 52, week: 52, month: 12, year: 1 }[per];
/** year: pay a year. cuts: [{ percent } or { sum: a month }, with before: true when taken off before tax]. */
export function pay(year, { bands, free, cuts }) { const each = cuts.map(c => (c.percent !== undefined ? year * c.percent / 100 : c.sum * 12)), add = f => cuts.reduce((a, c, i) => a + (f(c) ? each[i] : 0), 0), taxable = Math.max(0, year - add(c => c.before) - free), t = tax(bands, taxable), off = add(() => true); return { year, each, taxable, tax: t, off, net: year - t - off }; }
/** The pay a year needed to keep `net` a year, or null when no pay is enough. */
export function payFor(net, o) { let a = 0, b = Math.max(1, net); for (let k = 0; pay(b, o).net < net; k++) { b *= 2; if (k > 40) return null; } for (let k = 0; k < 100; k++) { const m = (a + b) / 2; if (pay(m, o).net < net) a = m; else b = m; } return b; }

/* ---------- prices ---------- */
/** How many times higher prices are after so many years. The last rate goes on; part of a year counts in part. */
export function growth(rates, time) { let f = 1; for (let y = 0; y < time; y++) f *= (1 + (rates[y] ?? rates.at(-1)) / 100) ** Math.min(1, time - y); return f; }
export const average = (then, now, time) => ((now / then) ** (1 / time) - 1) * 100;

/* ---------- what is kept ---------- */
export const newDebt = () => ({ name: '', left: '', rate: '', min: '' });
export const newBand = () => ({ to: '', rate: '' });
export const newCut = () => ({ name: '', value: '', before: false });
export const newDoc = (currency = 'USD', yearRent = false) => ({ id: 'loans', changed: 0, currency, loan: { find: 'pay', amount: '', pay: '', rate: '', per: 'year', kind: 'reducing', len: '', unit: 'month', every: 'month', fee: '', extra: '', start: '', name: '' }, kept: [], debts: { per: 'year', list: [newDebt(), newDebt()], extra: '', order: 'high', goal: '' }, rent: { income: '', bills: '', living: '', saving: '', share: '30', rent: '', rentPer: yearRent ? 'year' : 'month', people: '1', advance: yearRent ? '12' : '1', deposit: '', agent: '', other: '', have: '', months: '' }, pay: { gross: '', per: 'month', hours: '40', days: '5', free: '', bands: [], cuts: [], want: '', wantPer: 'month' }, price: { amount: '', rates: '', years: '5', save: '', then: '', now: '', span: '' } });
export const CHOICES = { 'loan.find': ['pay', 'amount', 'length'], 'loan.per': ['year', 'month'], 'loan.kind': ['reducing', 'flat'], 'loan.unit': ['month', 'year', 'week'], 'loan.every': ['month', 'fortnight', 'week'], 'debts.per': ['year', 'month'], 'debts.order': ['high', 'small'], 'rent.rentPer': ['month', 'year'], 'rent.share': ['20', '25', '30', '35', '40', '50'], 'pay.per': ['month', 'year', 'week', 'day', 'hour'], 'pay.wantPer': ['month', 'year'] };
/** Takes over what fits from a saved or opened file; anything odd is left out. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.loan !== 'object' || typeof d.currency !== 'string' || !/^[A-Z]{3}$/.test(d.currency)) return null; const out = newDoc(d.currency), take = (into, from, at) => { if (from && typeof from === 'object') for (const k of Object.keys(into)) { const v = Object.hasOwn(from, k) ? from[k] : undefined; if (typeof v !== typeof into[k] || typeof v === 'object') continue; if (typeof v === 'string') { const c = CHOICES[`${at}.${k}`]; if (c ? c.includes(v) : true) into[k] = v.slice(0, 200); } else into[k] = v; } return into; }, many = (l, make, at, most) => (Array.isArray(l) ? l.slice(0, most).map(x => take(make(), x, at)) : null);
  out.changed = Number.isFinite(d.changed) ? d.changed : 0; for (const k of ['loan', 'debts', 'rent', 'pay', 'price']) take(out[k], d[k], k); if (out.loan.start && !/^\d{4}-\d\d-\d\d$/.test(out.loan.start)) out.loan.start = ''; out.kept = many(d.kept, () => newDoc().loan, 'loan', 8) ?? []; const list = many(d.debts?.list, newDebt, '', 30); if (list?.length) out.debts.list = list; out.pay.bands = many(d.pay?.bands, newBand, '', 20) ?? []; out.pay.cuts = many(d.pay?.cuts, newCut, '', 20) ?? []; return out;
}
export const readBackup = o => (o?.app === 'loan-calculator' ? clean(o.doc) : null);
