// An event with its kinds of ticket and its tickets, the secret signature in each code, and what happens at the door. No browser features, so it can be tested in Node.
// Ticket: { n: number, type, name, seat, contact, owes, void, at: ms of the last change, in: [ms of each person let in], undone: [ms taken back] }.
import { CURRENCIES } from './money.js';
import { readPeople } from './people.js';

export const MOST = 5000;
export const TYPES = 20;
export const DESIGNS = ['bold', 'poster', 'light'];
export const SIZES = ['strip', 'small'];
const DIGITS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';                                                          // no I, L, O or U, so nobody misreads a code

/* ---------- SHA-256, so that codes also work where the browser hides its own ---------- */
const PRIMES = (() => { const out = []; for (let n = 2; out.length < 64; n++) if (out.every(p => n % p)) out.push(n); return out; })(), bits = x => Math.floor((x - Math.floor(x)) * 2 ** 32) | 0, K = PRIMES.map(p => bits(Math.cbrt(p))), START = PRIMES.slice(0, 8).map(p => bits(Math.sqrt(p)));
export function sha256(b) {
  const size = b.length, all = new Uint8Array(((size + 72) >> 6) << 6), h = [...START], w = new Int32Array(64), r = (x, n) => (x >>> n) | (x << (32 - n)); all.set(b); all[size] = 128; const v = new DataView(all.buffer); v.setUint32(all.length - 4, size * 8); v.setUint32(all.length - 8, Math.floor(size / 2 ** 29));
  for (let p = 0; p < all.length; p += 64) { for (let i = 0; i < 64; i++) { if (i < 16) { w[i] = v.getInt32(p + i * 4); continue; } const a = w[i - 15], c = w[i - 2]; w[i] = w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10)); } let [a, b2, c, d, e, f, g, z] = h; for (let i = 0; i < 64; i++) { const x = (z + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, y = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) | 0; z = g; g = f; f = e; e = (d + x) | 0; d = c; c = b2; b2 = a; a = (x + y) | 0; } [a, b2, c, d, e, f, g, z].forEach((x, i) => { h[i] = (h[i] + x) | 0; }); }
  const out = new Uint8Array(32), o = new DataView(out.buffer); h.forEach((x, i) => o.setInt32(i * 4, x)); return out;
}
export function hmac(key, text) { const k = new Uint8Array(64); k.set(key.length > 64 ? sha256(key) : key); const run = (pad, m) => { const b = new Uint8Array(64 + m.length); b.set(k.map(x => x ^ pad)); b.set(m, 64); return sha256(b); }; return run(0x5c, run(0x36, new TextEncoder().encode(text))); }

/* ---------- the code in a ticket ---------- */
const base32 = (b, n) => { let v = 0n; for (const x of b.slice(0, 8)) v = v * 256n + BigInt(x); let s = ''; for (let i = 0; i < n; i++) s += DIGITS[Number((v >> BigInt(59 - i * 5)) & 31n)]; return s; }, unhex = s => Uint8Array.from(s.match(/../g) ?? [], x => parseInt(x, 16)), hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
/** Eight signs that only someone with the event's secret can work out. */
export const seal = (ev, n) => base32(hmac(unhex(ev.secret), `${ev.tag}.${n}`), 8);
export const codeOf = (ev, n) => `SBT.${ev.tag}.${n}.${seal(ev, n)}`;
export const number = (ev, n) => String(n).padStart(Math.max(3, String(Math.max(ev.first - 1 + ev.tickets.length, n)).length), '0');
/** Reads what the camera or a person gives. { tag, n, seal }; tag is '' for a typed number and seal. Null when it is not a ticket code. */
export function readCode(text) { const s = String(text).trim().toUpperCase(), q = /^SBT\.([0-9A-Z]{4})\.(\d{1,7})\.([0-9A-Z]{8})$/.exec(s); if (q) return { tag: q[1], n: +q[2], seal: q[3] }; const m = /^#?(\d{1,7})[\s\-./]+([0-9A-Z]{4})[\s-]?([0-9A-Z]{4})$/.exec(s); return m ? { tag: '', n: +m[1], seal: (m[2] + m[3]).replace(/O/g, '0').replace(/[IL]/g, '1') } : null; }

/* ---------- an event ---------- */
/** random: n -> that many random bytes. names: kinds of ticket. */
export function newEvent(id, random, names, more = {}) { const ev = { id, tag: base32(random(8), 4), secret: hex(random(16)), changed: 0, edited: 0, name: '', date: '', time: '', doors: '', place: '', host: '', note: '', currency: 'NGN', first: 1, design: 'bold', size: 'strip', color: '#6d28d9', picture: '', logo: '', last: 0, next: 1, types: [], tickets: [], ...more }; for (const n of names) newType(ev, n); return ev; }
export function newType(ev, name, more = {}) { const t = { id: 't' + ev.next++, name, price: 0, admits: 1, ...more }; ev.types.push(t); return t; }
export const typeOf = (ev, t) => ev.types.find(x => x.id === t.type) ?? ev.types[0];
export const nextNumber = ev => ev.tickets.reduce((n, t) => Math.max(n, t.n), Math.max(ev.last, ev.first - 1)) + 1;                 // a number is never given twice, even after deleting
export function newTicket(ev, more, now = 0) { const t = { n: nextNumber(ev), type: ev.types[0].id, name: '', seat: '', contact: '', owes: false, void: false, at: now, in: [], undone: [], ...more }; ev.tickets.push(t); ev.last = Math.max(ev.last, t.n); return t; }
/** 'A1-A20, B1-20, Table 4' -> every seat. Null when a range makes no sense or there are too many. */
export function readSeats(text) { const out = []; for (const part of text.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)) { const m = /^(.*?)(\d{1,5})\s*(?:-|–|to)\s*(.*?)(\d{1,5})$/i.exec(part); if (!m) { out.push(part.slice(0, 40)); continue; } const [, a, from, b, to] = m; if ((b && b.trim().toLowerCase() !== a.trim().toLowerCase()) || +to < +from || +to - +from >= MOST) return null; for (let i = +from; i <= +to; i++) out.push((a + (from[0] === '0' ? String(i).padStart(from.length, '0') : i)).slice(0, 40)); if (out.length > MOST) return null; } return out; }
/** Adds many at once. Returns how many. */
export function addTickets(ev, { type, count, seats = [], owes = false }, now) { const n = Math.min(seats.length || count, MOST - ev.tickets.length); let k = nextNumber(ev); for (let i = 0; i < n; i++) newTicket(ev, { n: k++, type, seat: seats[i] ?? '', owes }, now); return Math.max(0, n); }
const COLUMNS = { type: /^(ticket )?(type|class|category|kind|level|ticket)$/i, seat: /seat|table/i, contact: /phone|mobile|whats ?app|e-?mail|contact/i, count: /^(qty|quantity|how many|tickets|number of tickets|no\.? of tickets)$/i };
/** A guest list from text or a file: { people: [{ name, type, seat, contact, times }], columns, total }. */
export function readGuests(text, head) { const r = readPeople({ list: text, head, nameCol: -1, tidy: false }, MOST), at = Object.fromEntries(Object.entries(COLUMNS).map(([k, re]) => [k, head ? r.columns.find((c, i) => i !== r.col && re.test(c.trim())) : undefined])), get = (p, k) => (at[k] === undefined ? '' : (p.row[at[k].toLowerCase()] ?? '').trim()); const people = r.people.map(p => ({ name: p.name.slice(0, 80), type: get(p, 'type').slice(0, 60), seat: get(p, 'seat').slice(0, 40), contact: get(p, 'contact').slice(0, 80), times: Math.max(1, Math.min(100, Math.round(Number(get(p, 'count'))) || 1)) })); return { people, columns: at, total: people.reduce((n, p) => n + p.times, 0), blank: r.blank }; }
/** Adds guests who are not there yet. New kinds of ticket on the list are made. Returns { added, known, types }. */
export function addGuests(ev, people, type, now) {
  const have = new Map(), k = (name, id, seat) => [name.toLowerCase(), id, seat.toLowerCase()].join('|'); for (const t of ev.tickets) { const x = k(t.name, t.type, t.seat); have.set(x, (have.get(x) ?? 0) + 1); } let added = 0, known = 0, types = 0, n = nextNumber(ev);
  for (const p of people) { let id = type; if (p.type) { let o = ev.types.find(x => x.name.toLowerCase() === p.type.toLowerCase()); if (!o && ev.types.length < TYPES) { o = newType(ev, p.type); types++; } if (o) id = o.id; } for (let i = 0; i < p.times; i++) { const x = k(p.name, id, p.seat), c = have.get(x) ?? 0; if (c) { have.set(x, c - 1); known++; continue; } if (ev.tickets.length >= MOST) return { added, known, types }; newTicket(ev, { n: n++, type: id, name: p.name, seat: p.seat, contact: p.contact }, now); added++; } } return { added, known, types };
}
export function dropType(ev, id) { if (ev.types.length < 2) return false; ev.types = ev.types.filter(t => t.id !== id); for (const t of ev.tickets) if (t.type === id) t.type = ev.types[0].id; return true; }
export const inside = t => t.in.length;
/** Words, a number, or a stretch of numbers such as 101-150. */
export function find(ev, words) { const w = words.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean), names = new Map(ev.types.map(t => [t.id, t.name])); return ev.tickets.filter(t => { const no = number(ev, t.n), s = `${t.name} ${t.seat} ${t.contact} ${names.get(t.type)}`.toLowerCase().normalize('NFC'); return w.every(x => { const r = /^(\d+)-(\d+)$/.exec(x); if (r) return t.n >= +r[1] && t.n <= +r[2]; const d = x.replace(/^#/, ''); return s.includes(x) || (/^\d+$/.test(d) && (no.endsWith(d) || t.n === +d)); }); }); }

/* ---------- the door ---------- */
/** What to do with a code: { why, ticket }. why: 'not' (no ticket code), 'other' (another event), 'fake', 'missing' (genuine, but not on this list), 'void', 'used', 'owes', 'ok'. */
export function check(ev, text) { const c = readCode(text); if (!c) return { why: 'not', ticket: null }; if (c.tag && c.tag !== ev.tag) return { why: 'other', ticket: null }; if (seal(ev, c.n) !== c.seal) return { why: 'fake', ticket: null }; const ticket = ev.tickets.find(t => t.n === c.n) ?? null; return ticket ? { why: state(ev, ticket), ticket } : { why: 'missing', ticket: null, n: c.n }; }
export const state = (ev, t) => (t.void ? 'void' : inside(t) >= typeOf(ev, t).admits ? 'used' : t.owes ? 'owes' : 'ok');
/** Lets people in on one ticket. Returns how many. */
export function letIn(ev, t, now, people = 1) { const n = Math.max(0, Math.min(people, typeOf(ev, t).admits - inside(t))); let at = now; for (let i = 0; i < n; i++) { while (t.in.includes(at) || t.undone.includes(at)) at++; t.in.push(at); } return n; }
export function takeBack(t, count = 1) { for (let i = 0; i < count && t.in.length; i++) t.undone.push(t.in.pop()); }
export function counts(ev) { const list = ev.types.map(type => ({ type, tickets: 0, all: 0, in: 0, owes: 0 })), by = new Map(list.map(x => [x.type.id, x])); let gone = 0; for (const t of ev.tickets) { const x = by.get(t.type) ?? list[0]; if (t.void) { gone++; continue; } x.tickets++; x.all += x.type.admits; x.in += inside(t); if (t.owes) x.owes++; } const sum = k => list.reduce((n, x) => n + x[k], 0); return { list, tickets: sum('tickets'), all: sum('all'), in: sum('in'), gone, paid: list.reduce((n, x) => n + (x.tickets - x.owes) * x.type.price, 0), open: list.reduce((n, x) => n + x.owes * x.type.price, 0) }; }
/** Joins two copies of the same event, such as from two doors: everyone let in at either is in, and the later change of each ticket counts. */
export function join(a, b) {
  const [base, more] = b.edited > a.edited ? [b, a] : [a, b], out = structuredClone(base), by = new Map(out.tickets.map(t => [t.n, t])); out.changed = Math.max(a.changed, b.changed); out.next = Math.max(a.next, b.next); out.last = Math.max(a.last, b.last); for (const t of more.types) if (!out.types.some(x => x.id === t.id) && more.tickets.some(x => x.type === t.id)) out.types.push(structuredClone(t));
  for (const t of more.tickets) { const o = by.get(t.n); if (!o) { out.tickets.push(structuredClone(t)); continue; } const undone = [...new Set([...o.undone, ...t.undone])], all = [...new Set([...o.in, ...t.in])].filter(x => !undone.includes(x)).sort((x, y) => x - y); if (t.at > o.at) Object.assign(o, structuredClone(t)); o.in = all; o.undone = undone; } out.tickets.sort((x, y) => x.n - y.n); return out;
}
/** Tickets on which more people came in than allowed, seen after joining two doors. */
export const crowded = ev => ev.tickets.filter(t => inside(t) > typeOf(ev, t).admits);

/* ---------- saved data ---------- */
const text = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, lo, hi, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v))) : or), arr = v => (Array.isArray(v) ? v : []), pic = v => (typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : ''), stamps = v => [...new Set(arr(v).filter(x => Number.isFinite(x) && x > 0))].slice(0, 200);
export function clean(b) {
  if (!b || typeof b !== 'object' || typeof b.id !== 'string' || !/^[0-9A-HJKMNP-TV-Z]{4}$/.test(b.tag) || !/^[0-9a-f]{32}$/.test(b.secret)) return null; const ev = { id: b.id, tag: b.tag, secret: b.secret, changed: num(b.changed, 0, 1e14, 0), edited: num(b.edited, 0, 1e14, 0), name: text(b.name), date: /^\d{4}-\d\d-\d\d$/.test(b.date) ? b.date : '', time: /^\d\d:\d\d$/.test(b.time) ? b.time : '', doors: /^\d\d:\d\d$/.test(b.doors) ? b.doors : '', place: text(b.place, 160), host: text(b.host), note: text(b.note, 400), currency: CURRENCIES.includes(b.currency) ? b.currency : 'USD', first: num(b.first, 1, 1e6, 1), design: DESIGNS.includes(b.design) ? b.design : 'bold', size: SIZES.includes(b.size) ? b.size : 'strip', color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#6d28d9', picture: pic(b.picture), logo: pic(b.logo), last: num(b.last, 0, 9999999, 0), next: 1, types: [], tickets: [] };
  const ids = new Set(), seen = new Set(); let top = 0; for (const t of arr(b.types).slice(0, TYPES)) if (t && /^t\d{1,9}$/.test(t.id) && !ids.has(t.id) && text(t.name).trim()) { ids.add(t.id); top = Math.max(top, +t.id.slice(1)); ev.types.push({ id: t.id, name: text(t.name, 60), price: num(t.price, 0, 1e12, 0), admits: num(t.admits, 1, 100, 1) }); } ev.next = Math.max(top + 1, num(b.next, 1, 1e9, 1)); if (!ev.types.length) newType(ev, 'Ticket');
  for (const t of arr(b.tickets).slice(0, MOST)) { if (!t || !Number.isInteger(t.n) || t.n < 1 || t.n > 9999999 || seen.has(t.n)) continue; seen.add(t.n); ev.tickets.push({ n: t.n, type: ids.has(t.type) ? t.type : ev.types[0].id, name: text(t.name, 80), seat: text(t.seat, 40), contact: text(t.contact, 80), owes: t.owes === true, void: t.void === true, at: num(t.at, 0, 1e14, 0), in: stamps(t.in), undone: stamps(t.undone) }); } return ev;
}
export function readBackup(s) { if (s?.app !== 'event-ticket-maker' || !Array.isArray(s.events)) return null; const list = s.events.map(clean).filter(Boolean); return list.length ? list : null; }
/** For Excel and CSV. w: words; time: ms -> text. */
export function rows(ev, w, time) { return [[w.number, w.name, w.type, w.seat, w.contact, w.paid, w.state, w.cameIn, w.at], ...ev.tickets.map(t => [number(ev, t.n), t.name, typeOf(ev, t).name, t.seat, t.contact, t.owes ? w.no : w.yes, t.void ? w.void : w.valid, inside(t), t.in.map(time).join(', ')])]; }
