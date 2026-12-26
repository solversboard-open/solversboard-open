// Takes over totals from backup files of our other apps: sales by day, fees by day, finished pay runs. Each line has a source name (`src`), so nothing is counted twice.
import { parseDay } from './logic.js';
const whole = v => Number.isSafeInteger(v), list = v => (Array.isArray(v) ? v : []), okDay = v => parseDay(v) !== null, word = v => (typeof v === 'string' ? v.trim().slice(0, 120) : '');
/** Adds sums under one key; the order stays as they came. */
class Pile { constructor() { this.m = new Map(); } put(src, more, sum) { if (!whole(sum) || !sum) return; const x = this.m.get(src); if (x) x.sum += sum; else this.m.set(src, { src, sum, ...more }); } out() { return [...this.m.values()].flatMap(x => (x.sum ? [x.sum < 0 ? { ...x, sum: -x.sum, kind: x.kind === 'in' ? 'out' : 'in' } : x] : [])).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)); } }
function sales(f) {
  const p = new Pile(), shop = f.records.find(r => r?.t === 'x');
  for (const r of f.records) { if (!r || r.gone || !okDay(r.day)) continue; if (r.t === 's') for (const x of list(r.pays)) { if (x?.way !== 'owed') p.put(`sales:${r.day}:${x?.way}`, { day: r.day, kind: 'in', key: 'sales', way: word(x?.way) }, x?.n); } if (r.t === 'd') p.put(`sales:${r.day}:${r.way}`, { day: r.day, kind: 'in', key: 'sales', way: word(r.way) }, r.n); if (r.t === 'o') p.put(`sales:o:${word(r.id).slice(0, 40)}`, { day: r.day, kind: r.kind === 'put' ? 'in' : 'out', key: r.kind === 'cost' ? 'costs' : r.kind === 'put' ? 'put' : 'take', way: word(r.way), what: word(r.what) }, r.n); }
  return { app: 'sales-register', name: word(shop?.name), cur: shop?.currency ?? 'USD', items: p.out() };
}
function fees(f, d) { const p = new Pile(), id = word(d.id).slice(0, 20); for (const e of list(d.entries)) if (e && !e.off && okDay(e.date) && (e.type === 'in' || e.type === 'back')) p.put(`fees:${id}:${e.date}:${e.how}:${e.type}`, { day: e.date, kind: e.type === 'in' ? 'in' : 'out', key: 'fees', way: word(e.how), what: word(d.name) }, e.sum); return { app: 'fees-dues-register', name: word(d.name), cur: d.cur, items: p.out() }; }
function pay(f, d) {
  const p = new Pile(), id = word(d.id).slice(0, 20); for (const r of list(d.runs)) { if (!r?.shut || !okDay(r.to)) continue; const day = okDay(r.day) ? r.day : r.to, run = word(r.id).slice(0, 20), what = `${r.from} – ${r.to}`; let rest = 0;
    for (const s of list(r.slips)) { let plus = 0, cuts = 0, loans = 0, firm = 0; for (const [k, v] of Object.entries(s?.l ?? {})) { if (!whole(v)) continue; const side = k === 'basic' ? 'add' : r.names?.[k]?.s; if (side === 'add' || side === 'round') plus += v; else if (side === 'cut') cuts += v; else if (side === 'loan') loans += v; else if (side === 'firm') firm += v; } p.put(`pay:${id}:${run}:${s?.way}`, { day, kind: 'out', key: 'staff', way: word(s?.way), what }, plus - cuts - loans); rest += cuts + firm; }
    p.put(`pay:${id}:${run}:rest`, { day, kind: 'out', key: 'rest', way: '', bill: true, what }, rest); }
  return { app: 'payroll-maker', name: word(d.name), cur: d.cur, items: p.out() };
}
/** The books found in a backup file of another app: [{ app, name, cur, items: [{ src, day, kind, key, way, what, sum, bill }] }], or null when it is another file. */
export function readOther(f) {
  if (f?.app === 'sales-register' && Array.isArray(f.records)) return [sales(f)]; if (f?.app === 'fees-dues-register' && Array.isArray(f.docs)) return f.docs.filter(d => d?.type === 'book').map(d => fees(f, d)); if (f?.app === 'payroll-maker' && Array.isArray(f.docs)) return f.docs.filter(d => d?.type === 'pay').map(d => pay(f, d)); return null;
}
/** What is new and what has another sum than before: { fresh, changed: [{ item, r }], known }. records: entries and bills of the book. */
export function sift(items, records) { const by = new Map(records.filter(r => r.src).map(r => [r.src, r])), fresh = [], changed = []; let known = 0; for (const i of items) { const r = by.get(i.src); if (!r) fresh.push(i); else if (r.sum !== i.sum && !r.off) changed.push({ item: i, r }); else known++; } return { fresh, changed, known }; }

/* ---------- more columns of an old cash book ---------- */
const MORE = { cat: /categor|account|\bhead\b|ledger|\btype\b/i, who: /\bname\b|payee|payer|customer|supplier|\bfrom\b|\bto\b/i, ref: /\bref|receipt|voucher|cheque/i, fund: /\bfund\b/i };
/** Finds category, name, reference and fund among the columns bank.js did not use. */
export function moreColumns(rows, col) { const h = (rows[col.head] ?? []).map(c => String(c ?? '')), used = new Set([col.date, col.what, col.amount, col.out, col.in, col.sign]), out = {}; for (const [k, re] of Object.entries(MORE)) { const i = col.head < 0 ? -1 : h.findIndex((c, j) => !used.has(j) && !/balance|\bno\b|number/i.test(c) && re.test(c)); out[k] = i; if (i >= 0) used.add(i); } return out; }
