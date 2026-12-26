// The shop's book: small records that are never changed behind each other's back. Amounts are whole small units (kobo, cents). No screen code here.
import { readNumber, over, decimals } from './money.js';
/** Ways to pay. "owed" is not paid yet. */
export const WAYS = ['cash', 'transfer', 'card', 'owed'];
/** Money in and out of the shop that is not a sale: a cost, money the owner takes, money put in. */
export const MOVES = ['cost', 'take', 'put'];

export function amount(v, currency) { const parts = String(v ?? '').split('+').filter(x => x.trim()); let sum = 0; if (!parts.length) return null; for (const x of parts) { const n = readNumber(x); if (n === null) return null; sum += Number(over(n * 10n ** BigInt(decimals(currency)), 10000n)); } return Math.abs(sum) <= 1e13 ? sum : null; }
/** As typed again in a box: 120050 -> "1200.50". */
export function plain(n, currency) { const d = decimals(currency), s = String(Math.abs(n)).padStart(d + 1, '0'); return (n < 0 ? '-' : '') + (d ? (s.slice(0, -d) + '.' + s.slice(-d)).replace(/\.0+$/, '') : s); }
/** How many: up to three decimals, for goods by weight. */
export function count(v) { const n = readNumber(v); return n === null ? null : Math.round(Number(n) / 10) / 1000; }
const two = n => String(n).padStart(2, '0'), at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const dayOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return dayOf(d); };
export function span(kind, today) { const d = at(today), y = d.getFullYear(), m = d.getMonth(); if (kind === 'week') return [addDays(today, -6), today]; if (kind === 'last') return [dayOf(new Date(y, m - 1, 1, 12)), dayOf(new Date(y, m, 0, 12))]; if (kind === 'year') return [`${y}-01-01`, today]; return [`${y}-${two(m + 1)}-01`, today]; }

/* ---------- one sale ---------- */
export const lineSum = l => Math.round(l.price * l.n);
export const gross = lines => lines.reduce((a, l) => a + lineSum(l), 0);
/** "200" or "10%" off. Null when it can't be read or is more than the sale. */
export function discount(v, sum, currency) { const s = String(v ?? '').trim(); if (!s) return 0; const pct = /%$/.test(s), n = pct ? count(s.slice(0, -1)) : amount(s, currency); if (n === null || n < 0) return null; const off = pct ? Math.round(sum * n / 100) : n; return off <= sum ? off : null; }
/** How a sale is paid: all in one way, or part now and the rest owed. */
export const pays = (total, way, now = 0, nowWay = 'cash') => (way !== 'owed' || !now ? [{ way, n: total }] : [{ way: nowWay, n: now }, { way: 'owed', n: total - now }]);
export const nextNo = all => { let n = 0; for (const r of all) if (r.t === 's' && r.no > n) n = r.no; return n + 1; };

/* ---------- sums ---------- */
const blank = () => ({ cash: 0, transfer: 0, card: 0, owed: 0 });
/** Everything that happened from one day to another. Discounts are shared over the lines. Profit counts only goods with a known cost; `missing` names the others. */
export function report(all, from, to) {
  const r = { total: 0, count: 0, off: 0, profit: 0, known: 0, missing: new Set(), ways: blank(), paid: blank(), cost: 0, take: 0, put: 0, days: new Map(), goods: [] }, goods = new Map();
  for (const x of all) {
    if (x.gone || !x.day || x.day < from || x.day > to) continue; if (x.t === 'd') r.paid[x.way] += x.n; else if (x.t === 'o') r[x.kind] += x.n; if (x.t !== 's') continue;
    r.total += x.total; r.count++; r.off += x.off; r.days.set(x.day, (r.days.get(x.day) ?? 0) + x.total); for (const p of x.pays) r.ways[p.way] += p.n; const sum = x.total + x.off, k = sum ? x.total / sum : 0;
    for (const l of x.lines) { const got = lineSum(l) * k, key = l.p || l.name.toLowerCase(), g = goods.get(key) ?? { name: l.name, n: 0, total: 0, profit: 0, known: true }; goods.set(key, g); g.name = l.name; g.n += l.n; g.total += got; if (l.cost === null) { g.known = false; r.missing.add(l.name); } else { g.profit += got - l.cost * l.n; r.profit += got - l.cost * l.n; r.known += got; } }
  }
  r.profit = Math.round(r.profit); r.goods = [...goods.values()].map(g => ({ ...g, n: Math.round(g.n * 1000) / 1000, total: Math.round(g.total), profit: g.known ? Math.round(g.profit) : null })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)); return r;
}
/** Bars for the chart: days, or weeks or months when there are too many. */
export function bars(days, from, to) { const long = Math.round((at(to) - at(from)) / 864e5) + 1, by = long <= 31 ? 'day' : long <= 120 ? 'week' : 'month', out = []; for (let d = from; d <= to && out.length < 400;) { let end = by === 'day' ? d : by === 'week' ? addDays(d, 6) : span('last', dayOf(new Date(at(d).getFullYear(), at(d).getMonth() + 1, 15, 12)))[1]; if (end > to) end = to; let total = 0; for (let x = d; x <= end; x = addDays(x, 1)) total += days.get(x) ?? 0; out.push({ from: d, to: end, total }); d = addDays(end, 1); } return { by, list: out }; }
/** The cash drawer of a day: what should be in it, what was counted and the difference. Without a start, the last count before that day is used. */
export function drawer(all, day) {
  let last = null, c = null, sales = 0, paid = 0, out = 0, put = 0; for (const x of all) { if (x.gone) continue; if (x.t === 'c') { if (x.day === day) c = x; else if (x.day < day && x.count !== null && (!last || x.day > last.day)) last = x; } if (x.day !== day) continue; if (x.t === 's') { for (const p of x.pays) if (p.way === 'cash') sales += p.n; } else if (x.t === 'd' && x.way === 'cash') paid += x.n; else if (x.t === 'o' && x.way === 'cash') { if (x.kind === 'put') put += x.n; else out += x.n; } }
  const open = c?.open ?? last?.count ?? 0, should = open + sales + paid + put - out, counted = c?.count ?? null; return { open, sales, paid, put, out, should, counted, diff: counted === null ? null : counted - should };
}
const same = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
/** Who owes what: [{ who, n, since, list }], biggest first. People who paid everything come last. */
export function debts(all) { const m = new Map(), of = who => { const k = same(who); if (!m.has(k)) m.set(k, { who, n: 0, list: [] }); return m.get(k); }; for (const x of all) { if (x.gone) continue; if (x.t === 's') { const o = x.pays.find(p => p.way === 'owed'); if (o && x.who) { const c = of(x.who); c.n += o.n; c.list.push({ day: x.day, at: x.at, n: o.n, sale: x }); } } else if (x.t === 'd') { const c = of(x.who); c.n -= x.n; c.list.push({ day: x.day, at: x.at, n: -x.n, paid: x }); } } for (const c of m.values()) { c.list.sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at); let run = 0; c.since = ''; for (const e of c.list) { if (run <= 0) c.since = e.day; run += e.n; } } return [...m.values()].sort((a, b) => b.n - a.n || a.who.localeCompare(b.who)); }
/** What is left of each product that was counted: last count, plus what arrived, minus what was sold since. */
export function stock(all) { const m = new Map(); for (const x of all) if (x.t === 'k' && x.set && !x.gone && !(m.get(x.p)?.at > x.at)) m.set(x.p, { at: x.at, n: x.n }); for (const x of all) { if (x.gone) continue; if (x.t === 'k' && !x.set) { const s = m.get(x.p); if (s && x.at >= s.at) s.n += x.n; } else if (x.t === 's') for (const l of x.lines) { const s = m.get(l.p); if (s && x.at > s.at) s.n -= l.n; } } return new Map([...m].map(([p, s]) => [p, Math.round(s.n * 1000) / 1000])); }
/** Products as people need them: most sold since a day first, then by name. */
export function shelf(all, since) { const n = new Map(); for (const x of all) if (x.t === 's' && !x.gone && x.day >= since) for (const l of x.lines) n.set(l.p, (n.get(l.p) ?? 0) + 1); return all.filter(x => x.t === 'p' && !x.gone).sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0) || a.name.localeCompare(b.name)); }

/* ---------- backups ---------- */
const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), whole = v => Number.isSafeInteger(v) && Math.abs(v) <= 1e15, day = v => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v), some = v => Number.isFinite(v) && Math.abs(v) <= 1e9;
/** One record from a file, checked, or null. */
export function clean(x) {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id)) return null; const o = { id: x.id, t: x.t, e: Number.isFinite(x.e) ? x.e : 0 }; if (x.gone === true) o.gone = true; const dated = () => { if (!day(x.day) || !Number.isFinite(x.at)) return false; o.day = x.day; o.at = x.at; return true; };
  if (x.t === 'x') return { ...o, id: 'shop', name: text(x.name, 120), about: text(x.about, 200), foot: text(x.foot, 200), currency: /^[A-Z]{3}$/.test(x.currency) ? x.currency : 'USD', saved: Number.isFinite(x.saved) ? x.saved : 0 };
  if (x.t === 'p') return x.name && whole(x.price) && x.price >= 0 ? { ...o, name: text(x.name, 120), price: x.price, cost: whole(x.cost) && x.cost >= 0 ? x.cost : null, code: text(x.code, 60), low: some(x.low) ? x.low : null } : null;
  if (x.t === 'k') return typeof x.p === 'string' && some(x.n) && Number.isFinite(x.at) ? { ...o, p: x.p.slice(0, 40), at: x.at, n: x.n, set: x.set === true } : null;
  if (x.t === 'c') return day(x.day) && x.id === 'c' + x.day ? { ...o, day: x.day, open: whole(x.open) ? x.open : null, count: whole(x.count) ? x.count : null } : null; if (!dated()) return null;
  if (x.t === 'd') return whole(x.n) && text(x.who, 120).trim() && WAYS.slice(0, 3).includes(x.way) ? { ...o, who: text(x.who, 120), n: x.n, way: x.way } : null;
  if (x.t === 'o') return whole(x.n) && MOVES.includes(x.kind) && WAYS.slice(0, 3).includes(x.way) ? { ...o, what: text(x.what, 120), n: x.n, kind: x.kind, way: x.way } : null; if (x.t !== 's') return null;
  const lines = (Array.isArray(x.lines) ? x.lines : []).filter(l => l && some(l.n) && whole(l.price)).slice(0, 500).map(l => ({ p: text(l.p, 40), name: text(l.name, 120), n: l.n, price: l.price, cost: whole(l.cost) ? l.cost : null })), list = (Array.isArray(x.pays) ? x.pays : []).filter(p => p && WAYS.includes(p.way) && whole(p.n)).slice(0, 4).map(p => ({ way: p.way, n: p.n })), off = whole(x.off) ? x.off : 0, total = gross(lines) - off; if (!lines.length || list.reduce((a, p) => a + p.n, 0) !== total) return null; return { ...o, no: whole(x.no) ? x.no : 0, lines, off, total, pays: list, who: text(x.who, 120), note: text(x.note, 200), got: whole(x.got) ? x.got : null };
}
/** The records of a backup file, or null when it is another file. */
export const readBackup = x => (x?.app === 'sales-register' && Array.isArray(x.records) ? x.records.map(clean).filter(Boolean) : null);
/** What a backup brings: records that are new, or changed later than ours. */
export const news = (mine, list) => { const by = new Map(mine.map(r => [r.id, r])); return list.filter(r => !by.has(r.id) || by.get(r.id).e < r.e); };
