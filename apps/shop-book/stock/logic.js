// Goods in one or several places. Everything is worked out from what was written down: received, out, moved, damaged, counted. Money is whole small units, amounts of goods are whole thousandths.
import { CURRENCIES, decimals, over, readNumber } from '../money.js';
export const KINDS = ['in', 'out', 'move', 'bad', 'count', 'back'];
export const WHYS = { out: ['sold', 'used', 'given'], bad: ['broken', 'old', 'lost', 'stolen'] };
export const UNITS = ['pieces', 'kg', 'g', 'litres', 'metres', 'bags', 'bottles', 'packs', 'boxes', 'rolls', 'pairs', 'sets'];
export const ITEMS = 5000;
export const MOVES = 30000;
export const LINES = 300;
const LIMIT = 1e14, DAY = 86400000;
const str = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000b-\u001f]+/g, ' ').trim().slice(0, n), one = (l, v, other) => (l.includes(v) ? v : other), whole = (v, a, b, other = 0) => (Number.isSafeInteger(v) && v >= a && v <= b ? v : other), list = v => (Array.isArray(v) ? v : []), idOf = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
export const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m || +m[1] < 1900 || +m[1] > 2199) return null; const d = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(d).toISOString().slice(0, 10) === s ? d : null; };
export const addDays = (s, n) => new Date(parseDay(s) + n * DAY).toISOString().slice(0, 10);
export const between = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
const day = v => (parseDay(v) !== null ? v : '');

/* ---------- numbers ---------- */
/** "1,200.50" or "500+250" to small units; null when it can't be read. */
export function amount(v, cur) { const parts = String(v ?? '').split('+').filter(x => x.trim()); let sum = 0; if (!parts.length) return null; for (const x of parts) { const n = readNumber(x); if (n === null) return null; sum += Number(over(n * 10n ** BigInt(decimals(cur)), 10000n)); } return Math.abs(sum) <= LIMIT ? sum : null; }
export const plain = (n, cur) => { const d = decimals(cur), s = String(Math.abs(n)).padStart(d + 1, '0'), out = d ? s.slice(0, -d) + (n % 10 ** d ? '.' + s.slice(-d) : '') : s; return n < 0 ? '-' + out : out; };
export const major = (n, cur) => n / 10 ** decimals(cur);
/** "2.5" or "12+3" pieces to thousandths. */
export function pieces(v) { const parts = String(v ?? '').split('+').filter(x => x.trim()); let sum = 0; if (!parts.length) return null; for (const x of parts) { const n = readNumber(x); if (n === null) return null; sum += Math.round(Number(n) / 10); } return Math.abs(sum) <= 1e12 ? sum : null; }
export const count = n => String(n / 1000);
/** How much one line is, in the item's own unit: 3 cartons of 24 are 72. */
export const sizeOf = l => Math.round(l.q * l.k / 1000);

/* ---------- records ---------- */
export const newShop = (more = {}) => ({ id: 'shop', type: 'shop', name: '', address: '', phone: '', cur: 'USD', soon: 30, places: [{ id: 'p1', name: 'Shop' }], ...more });
export const newItem = (id, more = {}) => ({ id, type: 'item', name: '', code: '', kind: '', unit: 'pieces', packs: [], price: 0, cost: 0, low: 0, want: 0, from: '', dates: false, spot: '', note: '', pics: [], gone: false, ...more });
export const newSupplier = (id, more = {}) => ({ id, type: 'supplier', name: '', phone: '', email: '', address: '', days: 0, lead: 0, old: 0, note: '', gone: false, ...more });
export const newMove = (id, more = {}) => ({ id, type: 'move', kind: 'in', day: '', at: 0, no: 0, place: 'p1', to: '', who: '', name: '', why: '', ref: '', note: '', lines: [], total: 0, paid: 0, due: '', order: '', off: false, ...more });
export const newOrder = (id, more = {}) => ({ id, type: 'order', no: 0, day: '', need: '', who: '', place: 'p1', note: '', lines: [], done: false, off: false, ...more });
const linesOf = v => list(v).filter(l => idOf(l?.item) && whole(l.q, 0, 1e12, -1) >= 0 && whole(l.k, 1, 1e9)).slice(0, LINES).map(l => ({ item: l.item, q: l.q, k: l.k, u: str(l.u, 30), sum: l.sum === null || !Number.isSafeInteger(l.sum) || l.sum < 0 || l.sum > LIMIT ? null : l.sum, lot: day(l.lot) }));
export function clean(r) {
  if (!r || !idOf(r.id)) return null; const o = { changed: Number.isFinite(r.changed) ? r.changed : 0 }, src = typeof r.src === 'string' ? { src: str(r.src, 60) } : {};
  if (r.type === 'shop') { const tie = Number.isSafeInteger(r.till) ? { till: Math.max(-1, r.till) } : {}, seen = new Set(), places = list(r.places).filter(p => idOf(p?.id) && str(p.name, 60) && !seen.has(p.id) && seen.add(p.id)).slice(0, 30).map(p => ({ id: p.id, name: str(p.name, 60), ...(p.gone === true && { gone: true }) })); return { ...newShop(), ...o, name: str(r.name, 120), address: str(r.address, 300), phone: str(r.phone, 60), cur: one(CURRENCIES, r.cur, 'USD'), soon: whole(r.soon, 1, 730, 30), places: places.length ? places : [{ id: 'p1', name: 'Shop' }], ...tie, ...(tie.till >= 0 && idOf(r.tillAt) && { tillAt: r.tillAt }) }; }
  if (r.type === 'item') { const name = str(r.name, 120); return name ? { ...newItem(r.id), ...o, name, code: str(r.code, 60), kind: str(r.kind, 60), unit: str(r.unit, 30) || 'pieces', packs: list(r.packs).filter(p => str(p?.name, 30) && whole(p.n, 1, 1e9)).slice(0, 4).map(p => ({ name: str(p.name, 30), n: p.n })), price: whole(r.price, 0, LIMIT), cost: whole(r.cost, 0, LIMIT), low: whole(r.low, 0, 1e12), want: whole(r.want, 0, 1e12), from: idOf(r.from) ? r.from : '', dates: r.dates === true, spot: str(r.spot, 60), note: str(r.note, 1000), pics: list(r.pics).filter(idOf).slice(0, 3), gone: r.gone === true, ...(idOf(r.till) && { till: r.till }) } : null; }
  if (r.type === 'supplier') { const name = str(r.name, 120); return name ? { ...newSupplier(r.id), ...o, name, phone: str(r.phone, 60), email: str(r.email, 120), address: str(r.address, 300), days: whole(r.days, 0, 400), lead: whole(r.lead, 0, 400), old: whole(r.old, -LIMIT, LIMIT), note: str(r.note, 1000), gone: r.gone === true } : null; }
  if (r.type === 'move') { const lines = linesOf(r.lines); return KINDS.includes(r.kind) && day(r.day) && lines.length && idOf(r.place) && !(r.kind === 'move' && (!idOf(r.to) || r.to === r.place)) ? { ...newMove(r.id), ...o, ...src, kind: r.kind, day: r.day, at: whole(r.at, 0, 1e15), no: whole(r.no, 0, 1e9), place: r.place, to: r.kind === 'move' ? r.to : '', who: idOf(r.who) ? r.who : '', name: str(r.name, 120), why: one(WHYS[r.kind] ?? [], r.why, WHYS[r.kind]?.[0] ?? ''), ref: str(r.ref, 60), note: str(r.note, 500), lines, total: whole(r.total, 0, LIMIT), paid: whole(r.paid, 0, LIMIT), due: day(r.due), order: idOf(r.order) ? r.order : '', off: r.off === true } : null; }
  if (r.type === 'order') { const lines = linesOf(r.lines); return day(r.day) && idOf(r.who) ? { ...newOrder(r.id), ...o, no: whole(r.no, 0, 1e9), day: r.day, need: day(r.need), who: r.who, place: idOf(r.place) ? r.place : 'p1', note: str(r.note, 1000), lines, done: r.done === true, off: r.off === true } : null; }
  if (r.type === 'pay') return day(r.day) && idOf(r.who) && whole(r.sum, 1, LIMIT) ? { id: r.id, type: 'pay', ...o, day: r.day, who: r.who, sum: r.sum, how: str(r.how, 60), note: str(r.note, 300), off: r.off === true } : null; return null;
}

/* ---------- what is there ---------- */
const byTime = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.at - b.at);
/** Takes n away from the lots of a place, those that end first go first; without a date last. Returns [[lot, taken]]. */
function takeFrom(lots, n, lot = '') { const out = [], cut = (k, v) => { lots.set(k, (lots.get(k) ?? 0) - v); out.push([k, v]); if (!lots.get(k)) lots.delete(k); }; let rest = n; if (lot && (lots.get(lot) ?? 0) > 0) { const v = Math.min(rest, lots.get(lot)); cut(lot, v); rest -= v; } for (const k of [...lots.keys()].filter(Boolean).sort()) { if (!rest) break; const v = Math.min(rest, Math.max(0, lots.get(k))); if (v) { cut(k, v); rest -= v; } } if (rest) cut('', rest); return out; }
/** Plays everything from the first day: { items: Map id -> { n, places: Map place -> Map lot -> n, avg, last }, moves: [{ m, lines: [{ item, n, before, cost }] }] }. avg: cost of one unit, the average of what was bought. until: the last day that counts. Entries worked out from the till (`till`, see link.js) don't touch goods nobody has counted or received yet: `quiet` marks these, `any` the known ones, `paid` those with a priced delivery. */
export function replay(records, until = '9999-12-31') {
  const items = new Map(), moves = [], at = id => { let s = items.get(id); if (!s) { const i = records.get(id); if (i?.type !== 'item') return null; s = { n: 0, places: new Map(), avg: i.cost, last: '' }; items.set(id, s); } return s; }, lotsOf = (s, place) => { if (!s.places.has(place)) s.places.set(place, new Map()); return s.places.get(place); }, plus = (s, place, lot, n) => { const lots = lotsOf(s, place), low = lots.get('') ?? 0; if (lot && low < 0) { const v = Math.min(n, -low); if (low + v) lots.set('', low + v); else lots.delete(''); n -= v; } if (n) { lots.set(lot, (lots.get(lot) ?? 0) + n); if (!lots.get(lot)) lots.delete(lot); } };
  for (const r of records.values()) if (r.type === 'item') at(r.id);
  for (const m of [...records.values()].filter(r => r.type === 'move' && !r.off && r.day <= until).sort(byTime)) {
    const lines = []; for (const l of m.lines) { const s = at(l.item); if (!s) continue; const n = sizeOf(l); if (m.till && !s.any && m.kind !== 'count') { if (m.kind === 'out') { s.quiet = true; lines.push({ item: l.item, n: -n, size: n, before: 0, first: false, cost: Math.round(Math.abs(n) * s.avg / 1000), sum: l.sum }); } continue; } const here = lotsOf(s, m.place); let d = n; const before = [...here.values()].reduce((a, b) => a + b, 0);
      if (m.kind === 'in') { if (l.sum !== null && n) { s.paid = true; const have = Math.max(0, s.n); s.avg = (have * s.avg + l.sum * 1000) / (have + n); } plus(s, m.place, l.lot, n); s.n += n; s.last = m.day; } else if (m.kind === 'move') { for (const [lot, v] of takeFrom(here, n, l.lot)) plus(s, m.to, lot, v); d = 0; } else if (m.kind === 'count') { d = n - before; if (l.lot || d > 0) plus(s, m.place, l.lot, Math.max(0, d)); if (d < 0) takeFrom(here, -d); s.n += d; } else { takeFrom(here, n, l.lot); s.n -= n; d = -n; } const first = !s.any; s.any = true;
      lines.push({ item: l.item, n: d, size: n, before, first, cost: Math.round(Math.abs(d || n) * s.avg / 1000), sum: l.sum }); } moves.push({ m, lines }); }
  return { items, moves };
}
/** How many are in one place (or everywhere). */
export const there = (s, place = '') => (!s ? 0 : place ? [...(s.places.get(place)?.values() ?? [])].reduce((a, b) => a + b, 0) : s.n);
export const worth = s => Math.round(Math.max(0, s.n) * s.avg / 1000);
/** Lots with a day, the earliest first: [{ item, place, lot, n, left: days from today }]. */
export function lots(state, today, within = Infinity) { const out = []; for (const [item, s] of state.items) for (const [place, l] of s.places) for (const [lot, n] of l) if (lot && n > 0) { const left = between(today, lot); if (left <= within) out.push({ item, place, lot, n, left }); } return out.sort((a, b) => (a.lot < b.lot ? -1 : a.lot > b.lot ? 1 : 0)); }
/** Goods that left in the last days, by item: thousandths a day. What is broken or lost does not count. */
export function speed(state, today, days = 60) { const from = addDays(today, -days), m = new Map(); let first = today; for (const { m: v } of state.moves) if (v.day < first) first = v.day; const span = Math.max(7, Math.min(days, between(first, today) + 1)); for (const { m: v, lines } of state.moves) if (v.kind === 'out' && v.day > from && v.day <= today) for (const l of lines) m.set(l.item, (m.get(l.item) ?? 0) - l.n); for (const [k, n] of m) m.set(k, n / span); return m; }

/* ---------- orders ---------- */
/** What is still to come on an order, line by line: [{ ...line, got, left }], from the deliveries that name it. */
export function orderState(o, records) { const got = new Map(); for (const m of records.values()) if (m.type === 'move' && m.kind === 'in' && !m.off && m.order === o.id) for (const l of m.lines) got.set(l.item, (got.get(l.item) ?? 0) + sizeOf(l)); return o.lines.map(l => { const n = sizeOf(l), g = Math.min(n, got.get(l.item) ?? 0); got.set(l.item, (got.get(l.item) ?? 0) - g); return { ...l, n, got: g, left: n - g }; }); }
export const isOpen = o => !o.done && !o.off;
/** What is on the way, by item. */
export function coming(records) { const m = new Map(); for (const o of records.values()) if (o.type === 'order' && isOpen(o)) for (const l of orderState(o, records)) if (l.left) m.set(l.item, (m.get(l.item) ?? 0) + l.left); return m; }
/** What should be ordered: below the smallest amount, or, without one, gone before new goods can be here. [{ item, have, way, need, days }]. need is rounded up to whole packs. */
export function short(records, state, today) {
  const way = coming(records), fast = speed(state, today), out = []; for (const i of records.values()) { if (i.type !== 'item' || i.gone) continue; const s = state.items.get(i.id); if (s.quiet && !s.any) continue; const have = s.n, w = way.get(i.id) ?? 0, v = fast.get(i.id) ?? 0, lead = (records.get(i.from)?.lead ?? 0) + 7, days = v > 0 ? Math.max(0, Math.floor(have / v)) : null; const low = i.low ? have + w <= i.low : v > 0 && have + w < v * lead; if (!low) continue; const goal = i.want || (i.low ? Math.max(i.low * 2, v * 30) : v * (lead + 30)); let need = Math.max(0, goal - have - w); const pack = i.packs[0]?.n; if (pack) need = Math.ceil(need / pack) * pack; else need = Math.ceil(need / 1000) * 1000; if (need > 0) out.push({ item: i.id, have, way: w, need, days }); } return out.sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9) || a.have - b.have);
}
export const nextNo = (records, type) => { let n = 0; for (const r of records.values()) if (r.type === type && r.no > n) n = r.no; return n + 1; };

/* ---------- suppliers ---------- */
/** The account of a supplier: { owe, late, lines: [{ day, text: 'old'|'in'|'back'|'pay', plus, minus, left, r }], next }. The oldest deliveries are paid first. */
export function account(id, records, today) {
  const s = records.get(id), l = []; if (s?.old) l.push({ day: '', kind: 'old', plus: Math.max(0, s.old), minus: Math.max(0, -s.old), due: '' }); for (const r of records.values()) { if (r.off || r.who !== id) continue; if (r.type === 'move' && r.kind === 'in' && (r.total || r.paid)) l.push({ day: r.day, at: r.at, kind: 'in', plus: r.total, minus: r.paid, due: r.due || r.day, r }); if (r.type === 'move' && r.kind === 'back' && r.total) l.push({ day: r.day, at: r.at, kind: 'back', plus: 0, minus: r.total, r }); if (r.type === 'pay') l.push({ day: r.day, at: r.changed, kind: 'pay', plus: 0, minus: r.sum, r }); }
  l.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : (a.at ?? 0) - (b.at ?? 0))); let left = 0; for (const x of l) { left += x.plus - x.minus; x.left = left; } let paid = l.reduce((n, x) => n + x.minus, 0), late = 0, next = ''; for (const x of l) { if (!x.plus) continue; const open = Math.max(0, x.plus - paid); paid = Math.max(0, paid - x.plus); if (!open) continue; if (!x.due || x.due < today) late += open; if (!next || (x.due || '0') < next) next = x.due || today; } return { owe: left, late, next, lines: l };
}

/* ---------- results ---------- */
/** What was sold, used and lost from one day to another, by item; the first count of something is only the start: Map id -> { out, sum, cost, bad, badCost, came, paid }. */
export function result(state, from, to) { const m = new Map(), at = id => { if (!m.has(id)) m.set(id, { out: 0, sum: 0, cost: 0, used: 0, bad: 0, badCost: 0, came: 0, paid: 0 }); return m.get(id); }; for (const { m: v, lines } of state.moves) { if (v.day < from || v.day > to) continue; for (const l of lines) { const x = at(l.item); if (v.kind === 'out') { x.out -= l.n; if (v.why === 'sold') { x.sum += l.sum ?? 0; x.cost += l.cost; } else x.used += l.cost; } else if (v.kind === 'bad' || (v.kind === 'count' && l.n && !l.first)) { x.bad -= l.n; x.badCost += l.n < 0 ? l.cost : -l.cost; } else if (v.kind === 'in') { x.came += l.n; x.paid += l.sum ?? 0; } } } return m; }

/* ---------- finding and reading ---------- */
const flats = new Map(), flat = s => { const k = String(s ?? ''); let f = flats.get(k); if (f === undefined) { f = k.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (flats.size > 20000) flats.clear(); flats.set(k, f); } return f; };
/** An item by its code or name; a code from a scanner counts first. */
export function findItem(items, s) { const q = String(s ?? '').trim(); if (!q) return null; const low = q.toLowerCase(), f = flat(q); return items.find(i => i.code && i.code.toLowerCase() === low) ?? items.find(i => /^\d{12,13}$/.test(q) && /^\d{12,13}$/.test(i.code) && i.code.padStart(13, '0') === q.padStart(13, '0')) ?? items.find(i => flat(i.name) === f) ?? null; }
export const matches = (i, q) => { const f = flat(q); return !f || flat(`${i.name} ${i.code} ${i.kind} ${i.spot}`).includes(f); };
/** Sales of a Sales Register backup as goods that left, one record a day: { cur, days: [{ src, day, lines: [{ item, q, k, u, sum, lot }] }], missing: names not in this book }. */
export function fromSales(f, items) {
  if (f?.app !== 'sales-register' || !Array.isArray(f.records)) return null; const products = new Map(f.records.filter(r => r?.t === 'p').map(p => [p.id, p])), days = new Map(), missing = new Map(), known = new Map(), shop = f.records.find(r => r?.t === 'x');
  for (const r of f.records) { if (r?.t !== 's' || r.gone || !day(r.day) || !Array.isArray(r.lines)) continue; const full = r.lines.reduce((a, l) => a + l.price * l.n, 0), part = full > 0 ? Math.max(0, full - (r.off || 0)) / full : 1; for (const l of r.lines) { const key = l.p || l.name; if (!known.has(key)) known.set(key, (l.p && items.find(i => i.till === l.p)) || (findItem(items, products.get(l.p)?.code) ?? findItem(items, l.name))); const i = known.get(key), q = Math.round(l.n * 1000); if (!i) { missing.set(l.name, (missing.get(l.name) ?? 0) + 1); continue; } if (!(q > 0)) continue; if (!days.has(r.day)) days.set(r.day, new Map()); const d = days.get(r.day), x = d.get(i.id) ?? { item: i.id, q: 0, k: 1000, u: i.unit, sum: 0, lot: '' }; x.q += q; x.sum += Math.round(l.price * l.n * part); d.set(i.id, x); } }
  return { cur: shop?.currency ?? 'USD', name: str(shop?.name, 120), days: [...days].sort().flatMap(([d, m]) => { const all = [...m.values()], out = []; for (let i = 0; i < all.length; i += LINES) out.push({ src: `sales:${d}${i ? ':' + i / LINES : ''}`, day: d, lines: all.slice(i, i + LINES) }); return out; }), missing: [...missing].sort((a, b) => b[1] - a[1]).map(x => x[0]) };
}
