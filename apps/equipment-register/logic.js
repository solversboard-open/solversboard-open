// What somebody owns: things, who has them, services and counts, and what is due. Money is whole small units.
import { readNumber, over, decimals, CURRENCIES } from './money.js';
export const STATES = ['good', 'worn', 'broken', 'lost'];
export const GONE = ['sold', 'given', 'thrown', 'stolen'];
export const PICS = 6;
export const MOST = 20000;
const TYPES = { owner: { name: 120, address: 300, phone: 60, cur: 3, prefix: 12 }, item: { no: 30, name: 120, kind: 60, place: 80, maker: 80, model: 80, serial: 80, from: 120, bought: 10, sure: 10, state: 8, keeper: 80, gone: 8, went: 10, note: 2000 }, loan: { item: 60, who: 120, phone: 60, out: 10, due: 10, back: 10, note: 500 }, service: { item: 60, date: 10, what: 200, who: 120 }, check: { name: 120, date: 10, place: 80, ended: 10 } }, NUMBERS = { item: ['count', 'price', 'worth', 'life', 'every'], loan: ['count'], service: ['cost'], owner: [], check: [] };
const day = s => (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : '');
/** Checks a record from the browser's store or a backup. */
export function clean(r) {
  const T = r && TYPES[r.type]; if (!T || typeof r.id !== 'string' || !r.id) return null; const o = { id: r.id.slice(0, 60), type: r.type, changed: Number(r.changed) || 0 }; for (const [k, n] of Object.entries(T)) o[k] = String(r[k] ?? '').slice(0, n); for (const k of ['bought', 'sure', 'went', 'out', 'due', 'back', 'date', 'ended']) if (k in T) o[k] = day(o[k]); for (const k of NUMBERS[r.type]) o[k] = Math.min(1e14, Math.max(0, Math.round(Number(r[k])) || 0));
  if (r.type === 'owner') { o.id = 'owner'; if (!CURRENCIES.includes(o.cur)) o.cur = 'NGN'; } if (r.type === 'item') { if (!o.name) return null; o.count ||= 1; if (!STATES.includes(o.state)) o.state = 'good'; if (!GONE.includes(o.gone)) o.gone = ''; o.pics = (Array.isArray(r.pics) ? r.pics : []).filter(x => typeof x === 'string' && /^[\w-]{1,60}$/.test(x)).slice(0, PICS); } if (r.type === 'loan') { if (!o.item || !o.out) return null; o.count ||= 1; } if (r.type === 'service' && (!o.item || !o.date)) return null;
  if (r.type === 'check') { if (!o.date) return null; o.seen = {}; for (const [k, v] of Object.entries(r.seen ?? {})) if (/^[\w-]{1,60}$/.test(k)) o.seen[k] = String(v).slice(0, 80); } return o;
}
export const make = (type, id, more = {}) => clean({ type, id, name: type === 'item' ? '?' : '', item: type === 'loan' || type === 'service' ? '?' : '', out: '2000-01-01', date: '2000-01-01', ...more });

export const cash = (s, cur) => { if (!String(s ?? '').trim()) return 0; const n = readNumber(s); return n === null || n < 0n ? null : Number(over(n * 10n ** BigInt(decimals(cur)), 10000n)); };
export const uncash = (n, cur) => { const d = decimals(cur), s = String(Math.round(n)).padStart(d + 1, '0'); return d ? `${s.slice(0, -d)}.${s.slice(-d)}`.replace(/\.0+$/, '') : s; };
export const whole = s => { if (!String(s ?? '').trim()) return 0; const n = readNumber(s); return n === null || n < 0n || n % 10000n ? null : Number(n / 10000n); };
export const addDays = (s, n) => new Date(Date.parse(s) + n * 86400000).toISOString().slice(0, 10);
/** The same day some months later, or the last day of a shorter month. */
export function addMonths(s, n) { const [y, m, d] = s.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); }
/** The next free number after the highest one: E-0012 → E-0013. */
export function nextNo(items, prefix, by = 0) { const p = prefix.trim(); let most = 0; for (const x of items) if (x.no.toLowerCase().startsWith(p.toLowerCase())) { const m = /^\D*(\d{1,9})$/.exec(x.no.slice(p.length)); if (m) most = Math.max(most, Number(m[1])); } return p + String(most + 1 + by).padStart(4, '0'); }
/** What one piece is worth: what was typed; or the price, less an even part for each month when a life in years is given. */
export function pieceWorth(x, today) { if (x.worth) return x.worth; if (!x.price || !x.life || !x.bought) return x.price; const [a, b] = [x.bought, today].map(s => s.split('-').map(Number)), months = Math.max(0, (b[0] - a[0]) * 12 + b[1] - a[1] - (b[2] < a[2] ? 1 : 0)); return Math.max(0, Math.round(x.price * (1 - months / (x.life * 12)))); }
export const worth = (x, today) => pieceWorth(x, today) * x.count;
/** How many pieces are lent out now. */
export const away = (x, loans) => loans.reduce((n, l) => n + (l.item === x.id && !l.back ? l.count : 0), 0);
export function lastService(x, services) { let d = ''; for (const s of services) if (s.item === x.id && s.date > d) d = s.date; return d; }
export const nextService = (x, services) => { const from = lastService(x, services) || x.bought; return x.every && from && !x.gone ? addMonths(from, x.every) : ''; };
/** What comes up until a day: loans to come back, services, guarantees that end. Late ones first. */
export function due({ items, loans, services }, today, days = 30) {
  const end = addDays(today, days), by = new Map(items.map(x => [x.id, x])), last = new Map(), out = []; for (const s of services) if (s.date > (last.get(s.item) ?? '')) last.set(s.item, s.date); const put = (kind, item, date, loan) => { if (date && date <= end) out.push({ kind, item, date, loan, late: kind !== 'sure' && date < today }); };
  for (const l of loans) if (!l.back && l.due && by.has(l.item)) put('loan', by.get(l.item), l.due, l); for (const x of items) { if (x.gone) continue; const from = last.get(x.id) || x.bought; if (x.every && from) put('service', x, addMonths(from, x.every)); if (x.sure >= today) put('sure', x, x.sure); } return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.item.name.localeCompare(b.item.name)));
}
/** Counts and worth by place, kind or person: [[name, pieces, worth]], dearest first. */
export function sums(items, by, today) { const m = new Map(); for (const x of items) { const k = x[by].trim(), a = m.get(k.toLowerCase()) ?? [k, 0, 0]; a[1] += x.count; a[2] += worth(x, today); m.set(k.toLowerCase(), a); } return [...m.values()].sort((a, b) => b[2] - a[2] || a[0].localeCompare(b[0])); }
/** Finds a thing by its code: the first line of what a label says, its number or its serial number. */
export function byCode(text, items) { const s = String(text).split('\n')[0].trim().toLowerCase(); return (s && (items.find(x => x.no.toLowerCase() === s) ?? items.find(x => x.serial && x.serial.trim().toLowerCase() === s))) || null; }
/** What the code on a label says. */
export const codeOf = (x, owner) => [x.no, owner.name.trim(), owner.phone.trim()].filter(Boolean).join('\n');
/** A count of everything (or of one place): { list, seen, missing, moved: [[item, where it was found]] }. */
export function counted(c, items, loans = []) { const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase(), list = items.filter(x => (!x.gone && (!c.place || same(x.place, c.place))) || c.seen[x.id] !== undefined), seen = list.filter(x => c.seen[x.id] !== undefined), gone = list.filter(x => c.seen[x.id] === undefined); return { list, seen, out: gone.filter(x => away(x, loans) >= x.count), missing: gone.filter(x => away(x, loans) < x.count), moved: seen.filter(x => c.seen[x.id] && !same(c.seen[x.id], x.place)).map(x => [x, c.seen[x.id]]) }; }
/** Looks for words in everything that is known about a thing. */
export const has = (x, s) => { const all = [x.no, x.name, x.kind, x.place, x.maker, x.model, x.serial, x.keeper, x.from, x.note].join(' ').toLowerCase(); return s.toLowerCase().split(/\s+/).every(w => all.includes(w)); };

/* ---------- lists ---------- */
const COLS = { no: /^(no\.?|number|code|tag|asset|asset (no|tag|number|id)|id|inventory (no|number))$/i, name: /^(name|item|thing|what|description|article|equipment|asset name)/i, kind: /^(kind|category|type|class|group)/i, place: /^(place|location|room|where|department|office|store)/i, count: /^(count|qty|quantity|pieces|how many|units?$|number of)/i, maker: /^(maker|brand|make|manufacturer)/i, model: /^model/i, serial: /^(serial|s\/n|sn)/i, price: /^((unit )?(price|cost)|amount|purchase (price|cost)|value when)/i, worth: /^(worth|value|current value|value now)/i, bought: /^(bought|purchase date|date|acquired|year)/i, from: /^(from|supplier|shop|seller|vendor|bought from)/i, sure: /^(guarantee|warranty)/i, keeper: /^(keeper|responsible|person|owner|assigned|user)/i, state: /^(state|condition|status)/i, note: /^(note|remark|comment)/i };
/** Reads a table of things: { list, bad: [row numbers] }. date(s) reads a day, states: { word: state }. */
export function readItems(rows, cur, date, states = {}) {
  const hits = r => r.filter(c => Object.values(COLS).some(x => x.test(String(c).trim()))).length, at = rows.findIndex(r => hits(r) >= 2 || (hits(r) === 1 && r.filter(c => String(c).trim()).length === 1)), col = {}; if (at >= 0) { const order = Object.keys(COLS); rows[at].forEach((c, i) => { const s = String(c).trim(); for (const k of order) if (!(k in col) && COLS[k].test(s)) { col[k] = i; break; } }); } if (!('name' in col)) return { list: [], bad: [] };
  const list = [], bad = []; rows.slice(at + 1).forEach((r, n) => { const v = k => (k in col ? String(r[col[k]] ?? '').trim() : ''); if (!r.some(c => String(c ?? '').trim())) return; const price = cash(v('price'), cur), worthN = cash(v('worth'), cur), count = whole(v('count')), b = v('bought'), bought = /^\d{4}$/.test(b) ? b + '-01-01' : date(b); if (!v('name') || price === null || worthN === null || count === null) { bad.push(at + n + 2); return; } const said = v('state').toLowerCase(), state = states[said] ?? (STATES.includes(said) ? said : /broken|bad|faulty|not work/.test(said) ? 'broken' : /worn|fair|old|used/.test(said) ? 'worn' : /lost|missing/.test(said) ? 'lost' : 'good'); list.push({ no: v('no'), name: v('name'), kind: v('kind'), place: v('place'), maker: v('maker'), model: v('model'), serial: v('serial'), from: v('from'), keeper: v('keeper'), note: v('note'), price, worth: worthN, count: count || 1, bought: bought ?? '', sure: date(v('sure')) ?? '', state }); }); return { list, bad };
}
