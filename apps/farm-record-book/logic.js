// The farm's records and what they add up to. Money is whole small units (kobo, cents); amounts of things are numbers with up to four decimals.
import { readNumber, over, decimals, CURRENCIES } from './money.js';
export const KINDS = ['cost', 'sale', 'yield', 'use', 'work', 'treat', 'head', 'measure', 'note'];
export const CATS = ['seed', 'fertiliser', 'spray', 'feed', 'medicine', 'labour', 'animals', 'fuel', 'transport', 'tools', 'rent', 'other'];
const STORED = new Set(['seed', 'fertiliser', 'spray', 'feed', 'medicine', 'fuel', 'other']);     // costs that go into the store when an amount is given
export const WHYS = ['home', 'fed', 'spread', 'given', 'spoiled'];
export const HEADS = ['born', 'came', 'died', 'eaten', 'lost', 'gave', 'count'];
const UP = new Set(['born', 'came']);
export const SHARES = ['no', 'equal', 'size'];
const TYPES = { farm: { name: 120, place: 200, cur: 3, land: 20 }, group: { kind: 8, name: 80, what: 60, field: 40, start: 10, due: 10, end: 10, note: 1000 }, animal: { herd: 40, tag: 40, sex: 1, born: 10, mother: 40, father: 40, note: 500, gone: 10, went: 10 }, entry: { kind: 8, date: 10, animal: 40, what: 80, cat: 12, unit: 30, who: 80, why: 10, until: 10, note: 1000 }, task: { date: 10, what: 120, group: 40 } }, NUMBERS = { group: ['size', 'n'], entry: ['qty', 'money', 'open', 'head'], task: ['every'], farm: [], animal: [] };
const day = s => (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : '');
/** Checks a record from the browser's store or a backup. */
export function clean(r) {
  const T = r && TYPES[r.type]; if (!T || typeof r.id !== 'string' || !r.id) return null; const o = { id: r.id.slice(0, 60), type: r.type, changed: Number(r.changed) || 0 }; for (const [k, n] of Object.entries(T)) o[k] = String(r[k] ?? '').slice(0, n); for (const k of ['date', 'start', 'due', 'end', 'born', 'until', 'went']) if (k in T) o[k] = day(o[k]); for (const k of NUMBERS[r.type]) { const v = Number(r[k]); o[k] = Number.isFinite(v) ? Math.min(1e14, Math.max(-1e14, v)) : 0; }
  if (r.type === 'farm') { o.id = 'farm'; if (!CURRENCIES.includes(o.cur)) o.cur = 'NGN'; } if (r.type === 'group' && !['crop', 'herd'].includes(o.kind)) return null; if (r.type === 'task') { if (!o.date) return null; o.done = !!r.done; } if (r.type === 'entry') { if (!KINDS.includes(o.kind) || !o.date) return null; o.groups = (Array.isArray(r.groups) ? r.groups : []).filter(x => typeof x === 'string').slice(0, 40); o.money = Math.round(Math.max(0, o.money)); o.open = Math.min(o.money, Math.round(Math.max(0, o.open))); if (o.kind === 'cost' && !CATS.includes(o.cat)) o.cat = 'other'; } return o;
}
export const make = (type, id, more = {}) => clean({ type, id, date: '2000-01-01', kind: type === 'group' ? 'crop' : type === 'entry' ? 'note' : '', ...more });

/* ---------- what people type ---------- */
/** An amount such as 1,200.5; null when it is no number, 0 when it is empty. */
export const amount = s => { if (!String(s ?? '').trim()) return 0; const n = readNumber(s); return n === null || n < 0n ? null : Number(n) / 10000; };
export const cash = (s, cur) => { if (!String(s ?? '').trim()) return 0; const n = readNumber(s); return n === null || n < 0n ? null : Number(over(n * 10n ** BigInt(decimals(cur)), 10000n)); };
export const uncash = (n, cur) => { const d = decimals(cur), s = String(Math.round(n)).padStart(d + 1, '0'); return d ? `${s.slice(0, -d)}.${s.slice(-d)}`.replace(/\.0+$/, '') : s; };
const r4 = v => Math.round(v * 10000) / 10000, WEIGHT = { kg: 1, kgs: 1, kilo: 1, kilos: 1, kilogram: 1, kilograms: 1, g: 0.001, gram: 0.001, grams: 0.001, t: 1000, ton: 1000, tons: 1000, tonne: 1000, tonnes: 1000, lb: 0.45359237, lbs: 0.45359237 };
/** What one unit weighs in kg: kg, tonne, "bag (50 kg)", "25kg bag"; 0 when it does not say. */
export function kilos(unit) { const u = unit.trim().toLowerCase(); if (WEIGHT[u]) return WEIGHT[u]; const m = /(\d+(?:[.,]\d+)?)\s*(kg|kilos?|g|t|lbs?)\b/.exec(u); return m ? Number(m[1].replace(',', '.')) * WEIGHT[m[2]] : 0; }
const word = s => s.trim().toLowerCase().replace(/\s+/g, ' '), single = u => word(u).replace(/s$/, '');
export const addDays = (s, n) => new Date(Date.parse(s) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/* ---------- counting ---------- */
export const inTime = (g, d) => (!g.start || g.start <= d) && (!g.end || d <= g.end);
/** Entries of one crop or herd, oldest first. Records made on the same day keep the order they were written in. */
export const inOrder = l => [...l].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
export const change = e => (!e.head ? 0 : e.kind === 'cost' ? e.head : e.kind === 'sale' ? -e.head : e.kind === 'head' ? (UP.has(e.why) ? e.head : e.why === 'count' ? 0 : -e.head) : 0);
/** How many animals a herd has, and what happened: { now, born, came, bought, sold, died, eaten, lost, gave }. */
export function heads(g, entries, until = '9999') { const s = { now: g.n, start: g.n, bought: 0, sold: 0 }; for (const k of HEADS) s[k] = 0; for (const e of inOrder(entries.filter(e => e.groups.includes(g.id) && e.date <= until))) { if (e.kind === 'head' && e.why === 'count') { s.now = e.head; continue; } if (!e.head) continue; s.now += change(e); if (e.kind === 'cost') s.bought += e.head; else if (e.kind === 'sale') s.sold += e.head; else if (e.kind === 'head') s[e.why] += e.head; } s.now = Math.max(0, s.now); return s; }
/** Cuts a sum into parts that add up again exactly. */
export function parts(sum, weights) { const all = weights.reduce((a, b) => a + b, 0); if (!all) return weights.map(() => 0); let left = sum, w = all; return weights.map(x => { const v = w ? Math.round(left * x / w) : 0; left -= v; w -= x; return v; }); }
/** Which crops and herds carry this money: [[id, sum]]; '' is the farm as a whole. */
export function carried(e, groups, share = 'no') {
  const known = e.groups.filter(id => groups.some(g => g.id === id)); if (known.length) return parts(e.money, known.map(() => 1)).map((v, i) => [known[i], v]); if (e.kind !== 'cost' || share === 'no') return [['', e.money]];
  const l = groups.filter(g => inTime(g, e.date) && (share === 'equal' || (g.kind === 'crop' && g.size > 0))); if (!l.length) return [['', e.money]]; return parts(e.money, l.map(g => (share === 'size' ? g.size : 1))).map((v, i) => [l[i].id, v]);
}
/** Money in a stretch of time: { income, cost, profit, cats: Map, months: Map, groups: Map id → { income, cost }, owed, owe }. */
export function totals(entries, groups, { from = '', to = '9999', share = 'no' } = {}) {
  const s = { income: 0, cost: 0, profit: 0, cats: new Map(), months: new Map(), groups: new Map(), owed: 0, owe: 0 }; for (const e of entries) {
    if (e.kind !== 'cost' && e.kind !== 'sale') continue; if (e.date < from || e.date > to) continue; const k = e.kind === 'sale' ? 'income' : 'cost'; s[k] += e.money; if (k === 'cost') { s.cats.set(e.cat, (s.cats.get(e.cat) ?? 0) + e.money); s.owe += e.open; } else s.owed += e.open; const m = e.date.slice(0, 7); if (!s.months.has(m)) s.months.set(m, { income: 0, cost: 0 }); s.months.get(m)[k] += e.money; for (const [id, v] of carried(e, groups, share)) { if (!s.groups.has(id)) s.groups.set(id, { income: 0, cost: 0 }); s.groups.get(id)[k] += v; }
  } s.profit = s.income - s.cost; return s;
}
/** Adds amounts of the same thing: kilograms together, other units each on their own. */
function gather(map, e, sign, field) { if (!e.qty || !e.what.trim()) return; const kg = kilos(e.unit), k = `${word(e.what)}|${kg ? 'kg' : single(e.unit)}`; if (!map.has(k)) map.set(k, { what: e.what.trim(), unit: kg ? 'kg' : e.unit.trim(), in: 0, out: 0, came: 0, bought: 0, sold: 0, used: 0, last: '' }); const x = map.get(k), v = kg ? e.qty * kg : e.qty; x[sign > 0 ? 'in' : 'out'] = r4(x[sign > 0 ? 'in' : 'out'] + v); x[field] = r4(x[field] + v); if (e.date > x.last) x.last = e.date; }
/** What should be in the store: harvested and bought, less sold and used. */
export function store(entries, until = '9999') { const m = new Map(); for (const e of inOrder(entries)) { if (e.date > until) continue; if (e.kind === 'yield') gather(m, e, 1, 'came'); else if (e.kind === 'cost' && STORED.has(e.cat)) gather(m, e, 1, 'bought'); else if (e.kind === 'sale' && !e.head) gather(m, e, -1, 'sold'); else if (e.kind === 'use' || e.kind === 'treat') gather(m, e, -1, 'used'); } return [...m.values()].filter(x => x.in > 0 || x.sold > 0).map(x => ({ ...x, left: r4(x.in - x.out) })).sort((a, b) => a.what.localeCompare(b.what)); }
/** Everything about one crop or herd. */
export function about(g, entries, groups, { share = 'no', today = '9999' } = {}) {
  const mine = entries.filter(e => e.groups.includes(g.id)), money = totals(entries, groups, { share }).groups.get(g.id) ?? { income: 0, cost: 0 }, came = new Map(), cats = new Map(); for (const e of mine) if (e.kind === 'yield') gather(came, e, 1, 'came'); for (const e of entries) if (e.kind === 'cost') for (const [id, v] of carried(e, groups, share)) if (id === g.id) cats.set(e.cat, (cats.get(e.cat) ?? 0) + v);
  const s = { income: money.income, cost: money.cost, profit: money.income - money.cost, cats, yields: [...came.values()].map(x => ({ what: x.what, unit: x.unit, sum: x.in, per: g.kind === 'crop' && g.size ? x.in / g.size : 0 })), count: mine.length, last: mine.reduce((d, e) => (e.date > d ? e.date : d), ''), wait: waits(mine, today) };
  if (s.yields.length === 1 && s.cost) s.each = s.cost / s.yields[0].sum; if (g.kind === 'herd') { s.heads = heads(g, entries); const born = s.heads.start + s.heads.born + s.heads.came + s.heads.bought; s.lossRate = born ? (s.heads.died + s.heads.lost) / born : 0; const from = addDays(today === '9999' ? '2000-01-01' : today, -29), l = mine.filter(e => e.kind === 'yield' && e.date >= from && e.date <= today), days = l.length ? daysBetween(l.reduce((d, e) => (e.date < d ? e.date : d), today), today) + 1 : 0, m = new Map(); for (const e of l) gather(m, e, 1, 'came'); s.daily = days && s.heads.now ? [...m.values()].map(x => ({ what: x.what, unit: x.unit, day: x.in / days, each: x.in / days / s.heads.now, days })) : []; } else if (g.size) s.perSize = s.profit / g.size; return s;
}
/** Treatments whose waiting time is not over yet. */
export const waits = (entries, today) => entries.filter(e => e.kind === 'treat' && e.until && e.until >= today && e.date <= today).sort((a, b) => (a.until < b.until ? 1 : -1));
/** Is something from this crop or herd still in a waiting time on that day? */
export const blocked = (entries, groups, date) => entries.filter(e => e.kind === 'treat' && e.until >= date && e.date <= date && e.until && e.groups.some(id => groups.includes(id)));
/** The last different things written down of some kinds, to write the same again quickly. */
export function again(entries, kinds = ['yield', 'use', 'sale'], most = 6) { const seen = new Set(), out = []; for (const e of inOrder(entries).reverse()) { if (!kinds.includes(e.kind) || !e.what) continue; const k = [e.kind, word(e.what), e.groups.join()].join('|'); if (seen.has(k)) continue; seen.add(k); out.push(e); if (out.length >= most) break; } return out; }
/** Ticks a task: a repeating one moves on to its next day after today. */
export function tick(x, today) { if (!x.every) return { ...x, done: true }; let d = x.date; do d = addDays(d, x.every); while (d <= today); return { ...x, date: d }; }

/* ---------- lists ---------- */
const COLS = { date: /^(date|day|when)/i, kind: /^(kind|type|entry)/i, group: /^(for|crop|herd|crop or herd|field|animals?)$/i, what: /^(what|item|product|description|details)/i, qty: /^(qty|quantity|amount of|number|how much)/i, unit: /^unit/i, income: /^(income|received|money in|sales?|credit)/i, cost: /^(costs?|expen[sc]es?|spent|money out|paid out|debit)/i, money: /^(money|amount|sum|value|price|total)/i, cat: /^(category|group|sort)/i, who: /^(who|buyer|seller|name|customer|supplier)/i, note: /^(note|remark|comment)/i, open: /^(still|open|owed|balance)/i, head: /^(heads?|animals? \+|animals changed)/i, until: /^(wait|until|withdrawal)/i };
/** Reads a table of entries. words: { kinds: { word: kind }, cats: { word: cat }, whys: { word: why } } from the app's own export. date(s) reads a day. Gives { list, bad: [row numbers] }. */
export function readEntries(rows, groups, cur, date, words = { kinds: {}, cats: {}, whys: {} }) {
  const at = rows.findIndex(r => r.filter(c => Object.values(COLS).some(x => x.test(String(c).trim()))).length >= 2); if (at < 0) return { list: [], bad: [] }; const col = {}; rows[at].forEach((c, i) => { for (const [k, x] of Object.entries(COLS)) if (!(k in col) && x.test(String(c).trim())) { col[k] = i; break; } }); const list = [], bad = [];
  rows.slice(at + 1).forEach((r, n) => { const v = k => (k in col ? String(r[col[k]] ?? '').trim() : ''); if (!r.some(c => String(c ?? '').trim())) return; const d = date(v('date')), inc = cash(v('income'), cur), out = cash(v('cost'), cur), said = word(v('kind')), kind = words.kinds[said] ?? (KINDS.includes(said) ? said : /sale|sold|income/.test(said) || inc ? 'sale' : /harvest|yield|produce/.test(said) ? 'yield' : /cost|expens|buy|bought/.test(said) || out || v('money') ? 'cost' : v('qty') ? 'yield' : 'note'), sum = kind === 'sale' && inc ? inc : kind === 'cost' && out ? out : cash(v('money'), cur), qty = amount(v('qty')), head = Math.abs(Math.round(Number(v('head').replace('−', '-')) || 0)), why = words.whys[word(v('cat'))] ?? (kind === 'head' ? 'died' : ''), open = cash(v('open'), cur); if (!d || sum === null || qty === null || open === null || !(v('what') || v('note') || sum || qty || head)) { bad.push(at + n + 2); return; }
    const names = v('group').split(/\s*[+;]\s*/).map(word).filter(Boolean); list.push({ kind, date: d, what: v('what'), qty, unit: v('unit'), money: sum || 0, open: Math.min(open || 0, sum || 0), cat: words.cats[word(v('cat'))] ?? (CATS.includes(word(v('cat'))) ? word(v('cat')) : 'other'), who: v('who'), note: [v('note'), ...names.filter(x => !groups.some(g => word(g.name) === x))].filter(Boolean).join(' · '), head, why, until: date(v('until')) ?? '', groups: groups.filter(g => names.includes(word(g.name))).map(g => g.id) }); }); return { list, bad };
}
