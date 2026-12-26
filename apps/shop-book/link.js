// What joins the till (first page) and the stock book (stock/). Both keep their own records, as before; nothing here changes a sale or an entry.
// Sales, counts and arrivals written at the till are worked out again as entries of the stock book each time ("out" moves with `till`), never saved there. Goods are one list: an item names its product in `till`.
import { dayOf, stock as countedAt } from './logic.js';
import { LINES, clean, findItem, fromSales, newItem, newMove, newShop, nextNo, replay } from './stock/logic.js';

const HOME = { NG: 'NGN', GH: 'GHS', KE: 'KES', ZA: 'ZAR', UG: 'UGX', TZ: 'TZS', RW: 'RWF', EG: 'EGP', ET: 'ETB', GB: 'GBP', IN: 'INR', PK: 'PKR', BD: 'BDT', PH: 'PHP', ID: 'IDR', MY: 'MYR', SG: 'SGD', JP: 'JPY', CA: 'CAD', AU: 'AUD', NZ: 'NZD', BR: 'BRL', MX: 'MXN', AE: 'AED', SA: 'SAR', TR: 'TRY', PL: 'PLN', CH: 'CHF', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', PT: 'EUR', BE: 'EUR', AT: 'EUR', SN: 'XOF', CI: 'XOF', BJ: 'XOF', TG: 'XOF', CM: 'XAF' };
/** The money the till counts in before anybody chose one. */
export const homeMoney = locale => HOME[/-([A-Z]{2})\b/.exec(locale)?.[1]] ?? 'USD';
const dayAt = ms => dayOf(new Date(ms)), isNo = v => Number.isFinite(v), listOf = (stock, type) => [...stock.values()].filter(r => r.type === type);
/** Joined with the till, so that sales count here. */
export const isJoined = stock => stock.get('shop')?.till >= 0;
export const tillShop = till => till.find(r => r.t === 'x');
const firstPlace = shop => (shop.places.find(p => !p.gone) ?? shop.places[0]).id;
/** Where the till sells from. */
export const tillPlace = shop => (shop.places.some(p => p.id === shop.tillAt) ? shop.tillAt : firstPlace(shop));

/**
 * How the two belong together. till: list of the till's records, stock: Map of the stock book's records, money: what the till counts in when nothing was chosen.
 * 'on' joined, 'apart' kept apart on purpose, 'none' no goods anywhere, 'stock' only the till has goods, 'till' only the stock book has, 'ask' both have, 'money' they count in different money.
 */
export function joined(till, stock, money) {
  const shop = stock.get('shop'); if (isNo(shop?.till)) return shop.till < 0 ? 'apart' : 'on'; const products = till.some(r => r.t === 'p' && !r.gone), items = listOf(stock, 'item').length > 0; if (!products && !items) return 'none';
  if (shop && till.some(r => r.t !== 'x' && r.t !== 'k') && stock.size > 1 && (tillShop(till)?.currency ?? money) !== shop.cur) return 'money'; return products && items ? 'ask' : products ? 'stock' : 'till';
}

/* ---------- the till's sales as entries ---------- */
/** Everything from the till as entries of the stock book, sorted into days and between the counts of a day. Only what happened since the two were joined (`shop.till`, 0: always) counts. */
export function fromTill(till, stock, words = '') {
  const shop = stock.get('shop'), from = shop?.till; if (!(from >= 0)) return []; const place = tillPlace(shop), items = new Map(), cuts = new Map(), days = new Map(), out = [], cut = (day, at) => { if (!cuts.has(day)) cuts.set(day, []); cuts.get(day).push(at); };
  for (const r of stock.values()) { if (r.type === 'item' && r.till && !items.has(r.till)) items.set(r.till, r); if (r.type === 'move' && !r.off) cut(r.day, r.at); }
  const line = (i, n, sum) => ({ item: i.id, q: Math.round(n * 1000), k: 1000, u: i.unit, sum, lot: '' }), move = (id, more) => newMove(`till-${id}`, { place, note: words, ...more, till: true });
  for (const r of till) if (r.t === 'k' && !r.gone && r.at >= from && items.has(r.p)) { const day = dayAt(r.at); cut(day, r.at); out.push(move(r.id, { kind: r.set ? 'count' : 'in', day, at: r.at, lines: [line(items.get(r.p), r.n, null)] })); }
  for (const l of cuts.values()) l.sort((a, b) => a - b);
  for (const r of till) {
    if (r.t !== 's' || r.gone || r.at < from) continue; const c = cuts.get(r.day) ?? [], full = r.total + r.off, part = full > 0 ? r.total / full : 1; let n = 0; while (n < c.length && c[n] < r.at) n++;
    for (const l of r.lines) { const i = items.get(l.p); if (!i) continue; const key = `${r.day}-${n}`, d = days.get(key) ?? { day: r.day, at: r.at, lines: new Map() }; days.set(key, d); d.at = Math.max(d.at, r.at); const x = d.lines.get(i.id) ?? line(i, 0, 0); x.q += Math.round(l.n * 1000); x.sum += Math.round(l.price * l.n * part); d.lines.set(i.id, x); }
  }
  for (const [key, d] of days) out.push(move(key, { kind: 'out', why: 'sold', day: d.day, at: d.at - 0.5, lines: [...d.lines.values()] })); return out;
}
/** The stock book worked out with the till's part. */
export const play = (stock, moves) => replay(moves.length ? new Map([...stock, ...moves.map(m => [m.id, m])]) : stock);
/** What is left at the till's place by product, as the till shows it. Goods nobody ever counted or received are left out. */
export function leftAt(stock, state) { const place = tillPlace(stock.get('shop')), m = new Map(); for (const i of stock.values()) if (i.type === 'item' && i.till) { const s = state.items.get(i.id); if (s?.any) m.set(i.till, [...(s.places.get(place)?.values() ?? [])].reduce((a, b) => a + b, 0) / 1000); } return m; }

/* ---------- one list of goods ---------- */
const flat = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const ofProduct = p => ({ name: flat(p.name, 120), code: flat(p.code, 60), price: p.price, cost: p.cost ?? 0, low: Math.max(0, Math.round((p.low ?? 0) * 1000)), gone: !!p.gone }), ofItem = i => ({ name: i.name, code: i.code, price: i.price, cost: i.cost, low: i.low, gone: i.gone });
const itemWith = (i, p) => ({ ...i, ...ofProduct(p) }), productWith = (p, i) => { const o = { ...p, name: i.name, price: i.price, cost: i.cost || null, code: i.code, low: i.low ? i.low / 1000 : null }; if (i.gone) o.gone = true; else delete o.gone; return o; }, same = (a, b, but) => Object.keys(a).every(k => k === but || a[k] === b[k]);
const newProduct = i => productWith({ id: i.id, t: 'p', e: i.changed ?? 0 }, i);
/** What has to be saved so that both sides show the same goods: { items, products }. The later change counts. The cost of goods with a paid delivery is their average cost. Goods without a price stay in the stock book only. */
export function even(till, stock, state) {
  const products = new Map(till.filter(r => r.t === 'p').map(p => [p.id, p])), by = new Map(), free = [], items = [], out = []; for (const i of listOf(stock, 'item')) if (i.till && !by.has(i.till)) by.set(i.till, i); else if (!i.till) free.push(i);
  for (const p of products.values()) {
    let i = by.get(p.id); if (!i) { if (p.gone || !ofProduct(p).name) continue; const old = free.length ? free.find(y => y.id === p.id) ?? findItem(free, p.code) ?? findItem(free, p.name) : null; if (old) free.splice(free.indexOf(old), 1); i = { ...itemWith(old ?? newItem(p.id), p), till: p.id, changed: Math.max(p.e ?? 0, old?.changed ?? 0) }; if (old) { i.code ||= old.code; i.low ||= old.low; i.cost ||= old.cost; } items.push(i); }
    const s = state.items.get(i.id), paid = !!s?.paid, a = ofProduct(p), b = ofItem(i); let q = p; if (!a.name) continue;
    if (!same(a, b, paid ? 'cost' : '')) { if ((p.e ?? 0) >= (i.changed ?? 0) && !items.includes(i)) items.push({ ...itemWith(i, p), ...(paid && { cost: i.cost }), changed: Math.max(p.e ?? 0, i.changed ?? 0) }); else q = { ...productWith(p, i), ...(paid && { cost: p.cost }), e: Math.max(i.changed ?? 0, p.e ?? 0) }; }
    if (paid && q.cost !== Math.round(s.avg)) q = { ...q, cost: Math.round(s.avg) }; if (q !== p) out.push(q);
  }
  for (const i of [...free, ...[...by.values()].filter(i => !products.has(i.till))]) { if (i.gone || !i.price) continue; const s = state.items.get(i.id), p = newProduct(i); if (i.till) p.id = i.till; else items.push({ ...i, till: i.id }); if (s?.paid) p.cost = Math.round(s.avg); out.push(p); }
  return { items, products: out };
}
const merged = (map, list, key = 'id') => { const m = new Map(map); for (const r of list) m.set(r[key], r); return m; };
/** For the first time, when only one side has goods (way: 'stock' or 'till', the empty one): { stock, till } to be saved. */
export function begin(till, stock, money, way, now) {
  const x = tillShop(till), old = stock.get('shop'), cur = way === 'stock' ? x?.currency ?? money : old?.cur ?? money, base = old ?? newShop({ changed: 0 }), shop = { ...base, cur, name: base.name || flat(x?.name, 120), address: base.address || flat(x?.about, 300), till: way === 'stock' ? 0 : now, tillAt: firstPlace(base), changed: now }, map = merged(stock, [shop]), e = even(till, map, play(map, []));
  return { stock: [shop, ...e.items], till: [{ id: 'shop', t: 'x', foot: '', saved: 0, ...x, e: now, currency: cur, name: x?.name || shop.name, about: x?.about || shop.address }, ...e.products] };
}
/** Joins two books that both have goods: { stock, till } to be saved. Amounts of the stock book stay; where it has none, the till's amount is written down as a count. Sales count from now on; when the till's sales were taken over by file before, what is new since then is taken over first. */
export function join(till, stock, { now, place, newId }) {
  const shop = { ...stock.get('shop'), till: now, tillAt: place, changed: now }, before = merged(stock, [shop]), first = play(before, []), e = even(till.map(r => (r.t === 'p' ? { ...r, e: now } : r)), before, first), items = e.items.map(i => ({ ...i, changed: now })), after = merged(before, items);
  const moves = [], imported = listOf(stock, 'move').filter(m => m.src?.startsWith('sales:')); let no = nextNo(stock, 'move'); const by = m => (m.no ? m : { ...m, no: no++ }); if (imported.length) for (const m of takeOver(till, after, { words: imported.at(-1).note, place: imported.at(-1).place, newId, now })) moves.push(by(m));
  const left = countedAt(till), known = play(merged(after, moves), []), start = [...after.values()].filter(i => i.type === 'item' && i.till && left.has(i.till) && !known.items.get(i.id)?.any).map(i => ({ item: i.id, q: Math.round(Math.max(0, left.get(i.till)) * 1000), k: 1000, u: i.unit, sum: null, lot: '' })); for (let a = 0; a < start.length; a += LINES) moves.push(newMove(newId(), { kind: 'count', day: dayAt(now), at: now, no: no++, place, lines: start.slice(a, a + LINES), src: 'till:start', changed: now }));
  return { stock: [shop, ...items, ...moves], till: [...(tillShop(till) ? [] : [{ id: 'shop', t: 'x', e: now, name: shop.name, about: shop.address, foot: '', currency: shop.cur, saved: 0 }]), ...e.products] };
}
/** The days of sales of a till that are new or have changed, as entries to save. */
export function takeOver(till, stock, { words = '', place, newId, now }) { const f = fromSales({ app: 'sales-register', records: till }, listOf(stock, 'item')), by = new Map(listOf(stock, 'move').filter(m => m.src).map(m => [m.src, m])), key = l => l.map(y => `${y.item}:${Math.round(y.q * y.k / 1000)}:${y.sum}`).sort().join(); return f.days.map(d => { const o = by.get(d.src); if (!o) return newMove(newId(), { kind: 'out', why: 'sold', day: d.day, at: now, place, lines: d.lines, note: words, src: d.src, changed: now }); return o.off || key(o.lines) === key(d.lines) ? null : { ...o, lines: d.lines, changed: now }; }).filter(Boolean); }

/* ---------- backups ---------- */
/** Only made by joining, nothing written in it by hand: such a side gives way when an older backup of its own is opened. */
export const mirrorStock = stock => [...stock.values()].every(r => r.type === 'shop' || (r.type === 'item' && r.till));
export const mirrorTill = (till, stock) => { const ids = new Set(listOf(stock, 'item').map(i => i.till)); return till.every(r => r.t === 'x' || (r.t === 'p' && ids.has(r.id))); };
/** The records that name the till, without that: the two are apart again and undecided. */
export const loose = stock => [...stock.values()].filter(r => r.type === 'shop' || (r.type === 'item' && r.till)).map(r => { const o = { ...r }; delete o.till; delete o.tillAt; return o; });
/** Records of a stock book from a file, checked. A book that is joined already stays joined the way it is. */
export function fitting(list, stock) { const mine = stock.get('shop'); return list.map(clean).filter(Boolean).map(r => { if (r.type !== 'shop' || !isNo(mine?.till)) return r; const o = { ...r, till: mine.till, cur: mine.cur }; if (mine.tillAt) o.tillAt = mine.tillAt; if (!o.places.some(p => p.id === o.tillAt)) o.places = [...o.places, ...mine.places.filter(p => p.id === o.tillAt)]; return o; }); }
