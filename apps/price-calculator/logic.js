// Prices, profit, break-even and offers. Amounts are in whole money (naira, dollars); d is how many decimals the currency has. No screen code here.
export const MOST = 2000;
export const AIMS = ['margin', 'markup', 'profit', 'price'];
/** Rounding of prices, always up: a step, or an ending. */
export const STEPS = ['', '0.05', '0.1', '0.5', '1', '5', '10', '50', '100', '500', '1000', 'x.99', 'x9', 'x99'];
const near = (v, d) => { const k = 10 ** d; return Math.round(v * k + (v < 0 ? -1e-6 : 1e-6)) / k; };
export const roundTo = near;
export function roundUp(v, step, d) { const k = 10 ** d, up = (x, s) => Math.ceil(x / s - 1e-7) * s; if (!step) return Math.ceil(v * k - 1e-4) / k; if (step === 'x.99') return d === 2 ? (up(v * 100 + 1, 100) - 1) / 100 : Math.ceil(v - 1e-7); if (step === 'x9') return up(v + 1, 10) - 1; if (step === 'x99') return up(v + 1, 100) - 1; const s = Math.max(1, Math.round(+step * k)); return up(v * k, s) / k; }

/* ---------- one price ---------- */
/** What is left of a price the customer pays. rule: { tax, fee: percent of what the customer pays, fixed: fee for each sale }. */
export function judge(cost, shown, rule, d) { const net = near(shown / (1 + rule.tax / 100), d), fees = near(shown * rule.fee / 100 + (shown > 0 ? rule.fixed : 0), d), profit = near(net - fees - cost, d); return { shown, net, tax: near(shown - net, d), fees, cost, profit, margin: net ? profit / net * 100 : null, markup: cost ? profit / cost * 100 : null }; }
/** The price for a goal, or null when no price can reach it (margin and fees together eat everything). */
export function solve(cost, rule, d) {
  if (rule.aim === 'price') return judge(cost, rule.value, rule, d); const m = rule.aim === 'margin' ? rule.value / 100 : 0, part = (1 - m) / (1 + rule.tax / 100) - rule.fee / 100, need = cost + rule.fixed + (rule.aim === 'markup' ? cost * rule.value / 100 : rule.aim === 'profit' ? rule.value : 0); if (part < 1e-6) return null; let shown = roundUp(need / part, rule.step, d); if (!(shown < 1e12)) return null;
  for (let i = 0; i < 3 && !rule.step; i++) { const r = judge(cost, shown, rule, d); if (rule.aim !== 'profit' || r.profit >= near(rule.value, d)) break; shown = near(shown + 10 ** -d, d); } return judge(cost, shown, rule, d);
}
/** The lowest price without a loss. */
export const lowest = (cost, rule, d) => { const part = 1 / (1 + rule.tax / 100) - rule.fee / 100; return part < 1e-6 ? null : roundUp((cost + rule.fixed) / part, '', d); };
/** What discounts leave, and how much more must be sold for the same profit (percent, or null when nothing is left). */
export function discounts(cost, shown, rule, d, list = [5, 10, 15, 20, 25, 30, 40, 50]) { const now = judge(cost, shown, rule, d); return list.map(off => { const r = judge(cost, near(shown * (1 - off / 100), d), rule, d); return { off, ...r, more: now.profit > 0 && r.profit > 0 ? (now.profit / r.profit - 1) * 100 : null }; }); }

/* ---------- a list of products ---------- */
export const newItem = (doc, more) => { const i = { id: doc.next++, name: '', cost: 0, now: null, ...more }; doc.items.push(i); return i; };
/** now: today's price, or null. Tells the suggested price and whether today's is a loss, below the goal, or fine. */
export function look(item, rule, d) { const best = solve(item.cost, rule, d), have = item.now === null ? null : judge(item.cost, item.now, rule, d); return { best, have, state: !have ? 'new' : have.profit < 0 ? 'loss' : best && item.now < best.shown - 1e-9 ? 'low' : 'fine' }; }
const NAME = /name|product|item|description|goods|article/i, COST = /cost|buy|bought|purchase|wholesale|supplier/i, PRICE = /price|sell|retail|sale/i, CUR = String.raw`(?:[^\w\s.,;:=|\-]{1,3}|[NR]|KSh|Rs\.?|GH.|USD|NGN|EUR|GBP|GHS|KES|ZAR|INR)`, SUM = new RegExp(String.raw`[\s,;:=|–\-]${CUR}?\s?(\d{1,3}(?:([,.\u00a0\u202f])\d{3})(?:\2\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?:\s?${CUR})?$`), EDGE = /^[\s,;:=|–\-]+|[\s,;:=|–\-]+$/g;
/** Takes the amounts off the end of a line, at most two: "Beans 1 kg 1400" is Beans 1 kg for 1400. */
function readLine(s, read) { const sums = []; let rest = s.replace(EDGE, ''); while (sums.length < 2) { const m = SUM.exec(rest); if (!m) break; const left = rest.slice(0, m.index).replace(EDGE, ''); if (!left) break; sums.unshift(read(m[1])); rest = left; } return { name: rest, sums }; }
/** rows: a table, or lines of text as rows with one cell. read: text to number or null. Returns { items: [{ name, cost, now }], bad: line numbers }. */
export function readItems(rows, read) {
  const t = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean)), items = [], bad = []; if (!t.length) return { items, bad }; const num = s => (/\d/.test(s ?? '') && !/[a-z]{4}/i.test(s) ? read(s) : null), put = (n, name, cost, now) => { if (name && cost !== null && cost >= 0 && cost < 1e11) items.push({ name: name.slice(0, 120), cost, now: now !== null && now > 0 && now < 1e11 ? now : null }); else bad.push(n + 1); };
  const head = t[0].map(h => (/\d/.test(h) ? '' : COST.test(h) ? 'c' : PRICE.test(h) ? 'p' : NAME.test(h) ? 'n' : '')), at = k => head.indexOf(k);
  if (t[0].length > 1 && at('c') >= 0) { const n = at('n') >= 0 ? at('n') : head.findIndex((h, i) => !h && t.slice(1, 6).some(r => r[i] && num(r[i]) === null)); t.slice(1).forEach((r, i) => put(i + 1, r[n] ?? '', num(r[at('c')]), at('p') < 0 ? null : num(r[at('p')]))); return { items, bad }; }
  t.forEach((r, i) => { const full = r.filter(Boolean); if (full.length > 1) { const k = r.findIndex(c => c && num(c) === null), n = k < 0 ? 0 : k, l = r.filter((c, j) => j > n && num(c) !== null).map(num); if (l.length || i || t.length === 1) put(i, r[n], l[0] ?? null, l[1] ?? null); return; } const { name, sums } = readLine(full[0].slice(0, 300), read); if (sums.length || i || t.length === 1) put(i, name, sums[0] ?? null, sums[1] ?? null); }); return { items, bad };
}
export const toRows = (items, rule, d, w) => [[w.name, w.cost, w.now, w.best, w.profit, w.margin, w.markup, w.net, w.tax], ...items.map(i => { const { best, have } = look(i, rule, d), r = have ?? best, one = v => (v === null || v === undefined ? '' : Math.round(v * 10) / 10); return [i.name, near(i.cost, 4), i.now ?? '', best?.shown ?? '', r?.profit ?? '', one(r?.margin), one(r?.markup), r?.net ?? '', r?.tax ?? '']; })];

/* ---------- break-even ---------- */
/** How many must be sold to cover the fixed costs and a goal. null when each sale brings nothing. */
export function evenOut({ fixed, price, cost, goal = 0 }) { const each = price - cost; if (!(each > 1e-9)) return null; const units = Math.ceil((fixed + goal) / each - 1e-9); return { each, units: Math.max(0, units), sales: Math.max(0, units) * price }; }

/* ---------- offers ---------- */
/** [kind, how many base units]. Base units: gram, millilitre, metre, square metre, piece. */
export const UNITS = { g: ['g', 1], kg: ['g', 1000], lb: ['g', 453.59237], oz: ['g', 28.349523125], ml: ['ml', 1], cl: ['ml', 10], l: ['ml', 1000], floz: ['ml', 29.5735295625], gal: ['ml', 3785.411784], pcs: ['pcs', 1], m: ['m', 1], cm: ['m', 0.01], ft: ['m', 0.3048], m2: ['m2', 1] };
export const DEALS = ['', 'pct', 'less', 'get', 'second', 'multi'];
/** o: { price, count: packs or pieces inside, size, unit, deal, a, b }. deal: a% off, a money off, buy a get b free, second one a% off, a for the price of b. Returns { pay, packs, amount, kind, each } or null. */
export function offer(o) {
  const count = o.count || 1, size = o.unit === 'pcs' ? o.size || 1 : o.size, unit = UNITS[o.unit]; if (!(o.price > 0) || !(size > 0) || !(count > 0) || !unit) return null; let pay = o.price, packs = 1; const whole = v => Number.isInteger(v) && v > 0;
  if (o.deal === 'pct') pay *= 1 - o.a / 100; else if (o.deal === 'less') pay -= o.a; else if (o.deal === 'get') { if (!whole(o.a) || !whole(o.b)) return null; packs = o.a + o.b; pay *= o.a; } else if (o.deal === 'second') { packs = 2; pay *= 2 - o.a / 100; } else if (o.deal === 'multi') { if (!whole(o.a) || !(o.b > 0)) return null; packs = o.a; pay = o.b; }
  if (!Number.isFinite(pay) || pay < 0 || ((o.deal === 'pct' || o.deal === 'second') && o.a > 100)) return null; const amount = packs * count * size * unit[1]; return { pay, packs, amount, kind: unit[0], each: pay / amount };
}
/** Ranks offers of the same kind: { kind, per: shown for how many base units, best, list: [offer or null] }. mixed: weights and litres can't be compared. */
export function compare(list) { const l = list.map(offer), good = l.filter(Boolean), kinds = new Set(good.map(o => o.kind)); if (!good.length || kinds.size > 1) return { mixed: kinds.size > 1, list: l, best: -1, per: 1, kind: '' }; const [kind] = kinds, small = Math.max(...good.map(o => o.amount / o.packs)) < 1000, per = kind === 'g' || kind === 'ml' ? (small ? 100 : 1000) : 1, low = Math.min(...good.map(o => o.each)); return { mixed: false, kind, per, list: l.map(o => o && { ...o, over: low ? (o.each / low - 1) * 100 : 0 }), best: l.findIndex(o => o && o.each === low) }; }
/** Discounts one after the other. back: the price given is what was paid, and the price before is looked for. */
export function deal({ price, a, b, less, back }, d) { const k = (1 - a / 100) * (1 - b / 100); if (a > 100 || b > 100) return null; if (back) { if (k <= 0) return null; const before = near((price + less) / k, d); return { before, pay: price, saved: near(before - price, d), total: before ? (1 - price / before) * 100 : 0 }; } const pay = near(Math.max(0, price * k - less), d); return { before: price, pay, saved: near(price - pay, d), total: price ? (1 - pay / price) * 100 : 0 }; }

/* ---------- saved work ---------- */
const text = (v, n = 60) => (typeof v === 'string' ? v.slice(0, n) : ''), oneOf = (v, l) => (l.includes(v) ? v : l[0]), sum = v => (Number.isFinite(v) && v >= 0 && v < 1e11 ? v : null);
const newRule = (value = '30') => ({ aim: 'margin', value, tax: '', fee: '', fixed: '', step: '' }), rule = (r, aims) => ({ aim: oneOf(r?.aim, aims), value: text(r?.value), tax: text(r?.tax), fee: text(r?.fee), fixed: text(r?.fixed), step: oneOf(r?.step, STEPS) });
export const newOffer = () => ({ name: '', price: '', count: '', size: '', unit: 'kg', deal: '', a: '', b: '' });
export const newDoc = currency => ({ id: 'main', changed: 0, currency, next: 1, one: { name: '', cost: '', made: '', parts: [], rule: newRule() }, rule: newRule(), items: [], even: { fixed: '', price: '', cost: '', goal: '', days: '' }, offers: [newOffer(), newOffer()], deal: { way: 'after', price: '', a: '', b: '', less: '' } });
export function clean(x) {
  if (!x || typeof x !== 'object') return null; const o = newDoc(/^[A-Z]{3}$/.test(x.currency) ? x.currency : 'USD'); o.changed = sum(x.changed / 1000) === null ? 0 : x.changed; for (const k of ['name', 'cost', 'made']) o.one[k] = text(x.one?.[k], 120); o.one.parts = (Array.isArray(x.one?.parts) ? x.one.parts : []).slice(0, 50).map(p => ({ what: text(p?.what), sum: text(p?.sum) })); o.one.rule = rule(x.one?.rule ?? newRule(), AIMS); o.rule = rule(x.rule ?? newRule(), AIMS.slice(0, 3)); for (const k of Object.keys(o.even)) o.even[k] = text(x.even?.[k]); for (const k of ['price', 'a', 'b', 'less']) o.deal[k] = text(x.deal?.[k]); o.deal.way = oneOf(x.deal?.way, ['after', 'before']);
  if (Array.isArray(x.offers) && x.offers.length) o.offers = x.offers.slice(0, 20).map(f => ({ ...Object.fromEntries(Object.keys(newOffer()).map(k => [k, text(f?.[k])])), unit: Object.hasOwn(UNITS, f?.unit ?? '') ? f.unit : 'kg', deal: oneOf(f?.deal, DEALS) })); for (const i of Array.isArray(x.items) ? x.items : []) if (i && text(i.name) && sum(i.cost) !== null && o.items.length < MOST) newItem(o, { name: text(i.name, 120), cost: i.cost, now: i.now > 0 ? sum(i.now) : null }); return o;
}
export const readBackup = x => (x?.app === 'price-calculator' ? clean(x.doc) : null);
