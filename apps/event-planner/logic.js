// What an event is made of: guests, tables, costs, tasks and the order of the day. Adds everything up, reads lists, writes calendar files. No browser features beyond Intl.
import { readNumber, over, decimals } from './money.js';

export const KINDS = ['wedding', 'birthday', 'funeral', 'conference', 'party'];
export const REPLIES = ['none', 'yes', 'maybe', 'no'];
export const SHAPES = ['round', 'long', 'row'];
export const FIXED = ['stage', 'dance', 'buffet', 'door', 'music', 'gifts', 'other'];
export const MOST = 2000;
export const TABLES = 300;
const word = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').slice(0, n) : ''), long = (v, n) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]+/g, ' ').slice(0, n) : ''), one = (v, l, d) => (l.includes(v) ? v : d), whole = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d), size = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), sum = v => (Number.isSafeInteger(v) && v >= 0 && v <= 1e15 ? v : null), pad = n => String(n).padStart(2, '0');
export const goodDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); return !!m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toISOString().slice(0, 10) === s; };
const dayOf = s => Date.parse(s + 'T00:00:00Z') / 864e5, isoOf = n => new Date(n * 864e5).toISOString().slice(0, 10), date = v => (goodDate(v) ? v : ''), time = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v ?? '') ? v : '');
export const addDays = (s, n) => isoOf(dayOf(s) + n);
export const between = (a, b) => dayOf(b) - dayOf(a);

export const newGuest = (id, more = {}) => ({ id, name: '', group: '', n: 1, reply: 'none', got: 1, phone: '', food: '', note: '', table: '', here: 0, gift: '', thanked: false, asked: false, ...more });          // n: people invited under this name; got: how many of them come; here: how many arrived
export const newTable = (id, more = {}) => ({ id, name: '', seats: 10, shape: 'round', x: 0, y: 0, turn: false, ...more });
export const newCost = (id, more = {}) => ({ id, name: '', vendor: '', phone: '', plan: null, price: null, per: false, due: '', note: '', paid: [], ...more });
export const newTask = (id, more = {}) => ({ id, name: '', due: '', before: null, who: '', done: false, ...more });
export const fresh = (id, more = {}) => ({ id, changed: 0, name: '', kind: 'wedding', date: '', time: '', until: '', place: '', currency: 'USD', budget: null, expected: null, invite: '', guests: [], tables: [], rules: [], fixed: [], room: [20, 15], costs: [], income: [], tasks: [], plan: [], ...more });
/** Makes any saved or opened event safe to use. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id) return null; const o = fresh(d.id.slice(0, 60)), list = (v, most, f) => { const seen = new Set(); return (Array.isArray(v) ? v : []).slice(0, most).map((x, i) => (x && typeof x === 'object' ? f(x, word(x.id, 60) || `${i}`) : null)).filter(x => x && !seen.has(x.id) && seen.add(x.id)); };
  if (Number.isFinite(d.changed)) o.changed = d.changed; o.name = word(d.name, 100); o.kind = one(d.kind, KINDS, 'party'); o.date = date(d.date); o.time = time(d.time); o.until = time(d.until); o.place = word(d.place, 200); if (/^[A-Z]{3}$/.test(d.currency ?? '')) o.currency = d.currency; o.budget = sum(d.budget); o.expected = whole(d.expected, 1, 100000, null); o.invite = long(d.invite, 2000);
  o.tables = list(d.tables, TABLES, (x, id) => newTable(id, { name: word(x.name, 60), seats: whole(x.seats, 1, 100, 10), shape: one(x.shape, SHAPES, 'round'), x: size(x.x, 0, 200, 0), y: size(x.y, 0, 200, 0), turn: x.turn === true })); const has = new Set(o.tables.map(x => x.id));
  o.guests = list(d.guests, MOST, (x, id) => { const n = whole(x.n, 1, 50, 1), reply = one(x.reply, REPLIES, 'none'); return newGuest(id, { name: word(x.name, 120), group: word(x.group, 60).trim(), n, reply, got: whole(x.got, 1, n, n), phone: word(x.phone, 40), food: word(x.food, 120), note: word(x.note, 300), table: reply !== 'no' && has.has(x.table) ? x.table : '', here: whole(x.here, 0, 50, 0), gift: word(x.gift, 200), thanked: x.thanked === true, asked: x.asked === true }); }); const known = new Set(o.guests.map(x => x.id));
  const pairs = new Set(); o.rules = (Array.isArray(d.rules) ? d.rules : []).slice(0, 500).filter(r => { const k = [r?.a, r?.b].sort().join('|'); return r && known.has(r.a) && known.has(r.b) && r.a !== r.b && !pairs.has(k) && pairs.add(k); }).map(r => ({ a: r.a, b: r.b, kind: r.kind === 'apart' ? 'apart' : 'near' })); o.fixed = list(d.fixed, 40, (x, id) => ({ id, kind: one(x.kind, FIXED, 'other'), name: word(x.name, 40), w: size(x.w, 0.5, 60, 2), h: size(x.h, 0.5, 60, 2), x: size(x.x, 0, 200, 0), y: size(x.y, 0, 200, 0) })); o.room = [0, 1].map(i => size(d.room?.[i], 3, 200, [20, 15][i]));
  o.costs = list(d.costs, 400, (x, id) => newCost(id, { name: word(x.name, 100), vendor: word(x.vendor, 100), phone: word(x.phone, 40), plan: sum(x.plan), price: sum(x.price), per: x.per === true, due: date(x.due), note: word(x.note, 400), paid: list(x.paid, 100, (p, id) => (sum(p.amount) ? { id, amount: p.amount, date: date(p.date) } : null)) })); o.income = list(d.income, 1000, (x, id) => ({ id, name: word(x.name, 100), amount: sum(x.amount) ?? 0, got: x.got === true }));
  o.tasks = list(d.tasks, 500, (x, id) => newTask(id, { name: word(x.name, 200), due: date(x.due), before: whole(x.before, -400, 2000, null), who: word(x.who, 80), done: x.done === true })); o.plan = list(d.plan, 300, (x, id) => ({ id, name: word(x.name, 200), time: time(x.time), who: word(x.who, 100) })); return o;
}
export function readBackup(b) { if (b?.app !== 'event-planner' || !Array.isArray(b.docs)) return null; const docs = b.docs.map(clean).filter(Boolean); return docs.length ? docs : null; }

/* ---------- people ---------- */
/** How many people a guest brings, or may bring. */
export const heads = g => (g.reply === 'no' ? 0 : g.reply === 'yes' ? g.got : g.n);
export function count(d) { const c = { names: d.guests.length, invited: 0, yes: 0, maybe: 0, none: 0, no: 0, most: 0, seated: 0, here: 0, seats: d.tables.reduce((n, x) => n + x.seats, 0) }; for (const g of d.guests) { c.invited += g.n; if (g.reply === 'yes') { c.yes += g.got; c.no += g.n - g.got; } else c[g.reply] += g.n; c.most += heads(g); if (g.table) c.seated += heads(g); c.here += g.here; } return c; }
/** People to buy for: the number typed, or everyone who has not said no. */
export const expected = d => d.expected ?? count(d).most;
export const groups = d => [...new Set(d.guests.map(g => g.group).filter(Boolean))].sort((a, b) => a.localeCompare(b));
export function foods(d) { const m = new Map(); for (const g of d.guests) if (g.food.trim() && g.reply !== 'no') { const k = g.food.trim().toLowerCase(), e = m.get(k) ?? { name: g.food.trim(), who: [] }; e.who.push(g.name); m.set(k, e); } return [...m.values()].sort((a, b) => b.who.length - a.who.length); }
/** Lower case without accents, so "Ola" finds "Ọlá". */
export const plain = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
export const find = (l, q) => { const w = plain(q).split(/\s+/).filter(Boolean); return w.length ? l.filter(g => { const s = plain(`${g.name} ${g.group} ${g.phone} ${g.food} ${g.note}`); return w.every(x => s.includes(x)); }) : l; };

/* ---------- money ---------- */
/** Typed money as whole small units (kobo, cents), or null when it can't be read. */
export function toSmall(text, currency) { const n = readNumber(text); if (n === null || n < 0n) return null; const v = Number(over(n * 10n ** BigInt(decimals(currency)), 10000n)); return sum(v); }
export const fromSmall = (n, currency) => { const d = decimals(currency); return n === null ? '' : (n / 10 ** d).toFixed(n % 10 ** d ? d : 0); };
/** One cost: { cost: what it comes to now, paid, owed, over: paid too much }. The agreed price counts, or the plan while there is none. */
export function costOf(c, people) { const each = c.price ?? c.plan ?? 0, cost = c.per ? each * people : each, paid = c.paid.reduce((n, p) => n + p.amount, 0); return { cost, paid, owed: Math.max(0, cost - paid), over: Math.max(0, paid - cost), agreed: c.price !== null }; }
export function sums(d) { const n = expected(d), s = { cost: 0, agreed: 0, paid: 0, owed: 0, got: 0, promised: 0, left: null }; for (const c of d.costs) { const x = costOf(c, n); s.cost += x.cost; if (x.agreed) s.agreed += x.cost; s.paid += x.paid; s.owed += x.owed; } for (const i of d.income) s[i.got ? 'got' : 'promised'] += i.amount; if (d.budget !== null) s.left = d.budget - s.cost; return s; }

/* ---------- tasks and the day ---------- */
/** The day a task is due: a fixed day, or so many days before the event. */
export const dueOf = (x, d) => (x.due ? x.due : x.before !== null && d.date ? addDays(d.date, -x.before) : '');
export const sortTasks = d => d.tasks.map((x, i) => ({ x, i, due: dueOf(x, d) })).sort((a, b) => a.x.done - b.x.done || (a.due || (a.x.before === null ? '9999' : '9998')).localeCompare(b.due || (b.x.before === null ? '9999' : '9998')) || (b.x.before ?? 0) - (a.x.before ?? 0) || a.i - b.i);
/** Ready-made tasks fitted to the time that is left: 100 days of tasks fit into 50 days by halving them. */
export function fitTasks(list, d, now) { const most = Math.max(...list.map(x => x[0])), left = d.date ? between(now, d.date) : most, k = left >= most ? 1 : Math.max(0, left) / most; return list.map(([before, name]) => ({ name, before: before > 0 ? Math.floor(before * k) : before })); }
/** The order of the day. After midnight comes last, unless the event starts then. */
export const sortPlan = d => { const at = s => { if (!s) return 1e9; const n = +s.slice(0, 2) * 60 + +s.slice(3), start = d.time ? +d.time.slice(0, 2) : 12; return n < 300 && start >= 5 ? n + 1440 : n; }; return d.plan.map((x, i) => ({ x, i })).sort((a, b) => at(a.x.time) - at(b.x.time) || a.i - b.i).map(e => e.x); };
/** Payments that are still open, soonest first; those without a day last. */
export const duePayments = d => { const n = expected(d); return d.costs.map(c => ({ c, owed: costOf(c, n).owed })).filter(x => x.owed > 0).sort((a, b) => (a.c.due || '9999').localeCompare(b.c.due || '9999')); };

/* ---------- reading guests ---------- */
const HEAD = { first: /^(first|given|other)( ?names?)?$/i, last: /^(last|family|sur) ?names?$/i, name: /^((full|guest|display) ?)?names?$|^guests?$|^invitees?$/i, group: /^(group|side|family|category|relation(ship)?|from|company|organi[sz]ation)$/i, n: /^(people|persons?|number( of (people|guests|persons))?|no\.?( of (people|guests|persons))?|seats?|pax|party( size)?|invited|qty|count|guests)$/i, got: /^(coming|attending( number)?)$/i, reply: /^(reply|rsvp|response|status|answer)$/i, phone: /^(phone|mobile|tel(ephone)?|whats ?app|contact)( ?(number|no\.?|1 - value))?$/i, food: /^(food|diet(ary)?( needs?| requirements?)?|meal|allerg(y|ies))$/i, table: /^table( ?(number|name|no\.?))?$/i, note: /^(notes?|comments?|remarks?)$/i, plus: /^(plus ?ones?|\+1|extra)$/i };
const YES = /^(y|yes|coming|accept(s|ed)?|attending|confirmed|will attend|true|1)$/i, NO = /^(n|no|not coming|declined?|declines|regrets?|can'?t|cannot|false|0)$/i, MAY = /^(maybe|perhaps|not sure|tentative|\?)$/i, replyOf = s => (YES.test(s) ? 'yes' : NO.test(s) ? 'no' : MAY.test(s) ? 'maybe' : 'none'), tidy = s => String(s ?? '').replace(/[\t\r\n]+/g, ' ').replace(/ {2,}/g, ' ').trim(), few = v => { const n = parseInt(v, 10); return Number.isInteger(n) && n >= 1 ? Math.min(50, n) : null; };
/** "Ada Obi +1", "Bello family (4)", "Obi family x 3" -> { name, n }. */
export function readName(s) {
  let name = tidy(s).replace(/^(?:[-•*–·]|\d{1,4}[.)])\s+/, ''), n = 1, m; if ((m = /^(.*\S)\s*\+\s*(\d{1,2})$/.exec(name))) { name = m[1]; n = 1 + +m[2]; } else if ((m = /^(.*\S)\s*[([]\s*(?:x|×)?\s*(\d{1,2})\s*(?:people|persons|pax|guests|seats)?\s*[)\]]$/i.exec(name)) || (m = /^(.*\S)\s*[x×]\s*(\d{1,2})$/i.exec(name)) || (m = /^(.*\S)\s*[-–:,]\s*(\d{1,2})(?:\s*(?:people|persons|pax|guests|seats))?$/i.exec(name)) || (m = /^(.*\S)\s+(\d{1,2})\s*(?:people|persons|pax|guests|seats)$/i.exec(name))) { name = m[1]; n = +m[2]; }
  else if ((m = /^(.*\S)\s*(?:\+|and|&|plus)\s*(?:1|one|guest|partner)$/i.exec(name))) { name = m[1]; n = 2; } else if (/^(mr\.? ?(and|&) ?mrs\.?|(dr|chief|rev|pastor|prof|engr|alhaji)\.? ?(and|&) ?(mrs|dr|chief|alhaja)\.?)\s/i.test(name)) n = 2; return { name: name.replace(/[\s,;:–-]+$/, ''), n: Math.min(50, Math.max(1, n)) };
}
/** rows: a table, or lines as rows with one cell. A line that ends with ":" names the group of the lines after it. Returns { items: [guest, with `at`: name of a table], bad: lines without a name }. */
export function readGuests(rows) {
  const t = rows.map(r => r.map(tidy)), items = []; let bad = 0; const top = t.findIndex(r => r.some(Boolean)), head = t[top] ?? [], col = {}; for (const [k, re] of Object.entries(HEAD)) { const i = head.findIndex((h, j) => re.test(h) && !(k === 'name' && /^guests$/i.test(h) && t.slice(top + 1).every(x => !x[j] || /^\d+$/.test(x[j]))) && !Object.values(col).includes(j)); if (i >= 0) col[k] = i; } const isHead = (col.name !== undefined || col.first !== undefined) && (head.filter(Boolean).length > 1 || t.length > 1 && /^(full |guest )?names?$/i.test(head[top] ?? head[0])); let group = '';
  t.forEach((r, i) => { if (!r.some(Boolean) || (isHead && i === top)) return; const at = k => (col[k] === undefined ? '' : r[col[k]] ?? ''); let g; if (isHead) { const base = readName(at('name') || [at('first'), at('last')].filter(Boolean).join(' ')), n = few(at('n')) ?? (at('plus') ? 1 + (few(at('plus')) ?? (YES.test(at('plus')) ? 1 : 0)) : base.n), got = few(at('got')), reply = col.reply === undefined && got ? 'yes' : replyOf(at('reply')); g = { name: base.name, n: Math.max(n, got ?? 1), got: got ?? n, reply, group: at('group'), phone: at('phone'), food: at('food'), note: at('note'), at: at('table') }; }
    else { const l = r.filter(Boolean); if (l.length === 1 && /[:：]$/.test(l[0]) && l[0].length <= 61) { group = l[0].replace(/\s*[:：]$/, ''); return; } let phone = '', rest = l; const p = l.findIndex((x, j) => j > 0 && /^\+?[\d\s()-]{7,20}$/.test(x)); if (p > 0) { phone = l[p]; rest = l.filter((_, j) => j !== p); } let s = rest[0]; const m = /^(.*?\S)[\s,;:–-]+(\+?\d[\d\s()-]{6,18}\d)$/.exec(s); if (!phone && m) { phone = m[2]; s = m[1]; } const base = readName(s), n = rest[1] && /^\d{1,2}$/.test(rest[1]) ? few(rest[1]) ?? 1 : base.n; g = { name: base.name, n, got: n, reply: 'none', group: rest[1] && !/^\d{1,2}$/.test(rest[1]) ? rest[1] : group, phone, food: '', note: rest.slice(2).join(' '), at: '' }; }
    if (!/[\p{L}\p{N}]/u.test(g.name)) { bad++; return; } items.push(g); }); return { items: items.slice(0, MOST), bad };
}
/** Names and phone numbers from a contacts file (.vcf). */
export function readContacts(text) { const items = []; let g = null, bad = 0; const free = s => tidy(s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1')); for (const l of text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')) { const m = /^(?:item\d+\.)?([A-Za-z-]+)(?:;[^:"]*(?:"[^"]*")?[^:"]*)*:(.*)$/.exec(l); if (!m) continue; const k = m[1].toUpperCase(); if (k === 'BEGIN') g = {}; else if (k === 'END' && g) { const name = free(g.FN ?? '') || free((g.N ?? '').split(';').slice(0, 2).reverse().join(' ')); if (name) items.push({ name, n: 1, got: 1, reply: 'none', group: '', phone: free(g.TEL ?? '').replace(/^tel:/i, ''), food: '', note: '', at: '' }); else bad++; g = null; } else if (g) g[k] ??= m[2]; } return { items: items.slice(0, MOST), bad }; }
/** Puts read guests into the event. Names that are there already (with the same phone or none) are left out. Tables they name are found or made. */
export function addGuests(d, items, id) {
  const key = g => `${plain(g.name)}|${g.phone.replace(/\D/g, '').slice(-9)}`, have = new Map(d.guests.map(g => [key(g), g])), names = new Set(d.guests.map(g => plain(g.name))); let added = 0, twice = 0, full = 0; const table = new Map(d.tables.map(x => [plain(x.name), x.id])); for (const { at, ...g } of items) { const k = key(g); if (have.has(k) || (!g.phone && names.has(plain(g.name)))) { twice++; continue; } if (d.guests.length >= MOST) { full++; continue; } let t = ''; if (at && g.reply !== 'no') { t = table.get(plain(at)) ?? ''; if (!t && d.tables.length < TABLES) { t = id(); d.tables.push(newTable(t, { name: at.slice(0, 60) })); table.set(plain(at), t); } } const x = newGuest(id(), { ...g, table: t }); d.guests.push(x); have.set(k, x); names.add(plain(g.name)); added++; } return { added, twice, full };
}

/* ---------- files ---------- */
/** Sheets for Excel; the first can be read back by readGuests. say: words. */
export function toSheets(d, say) {
  const table = new Map(d.tables.map(x => [x.id, x.name])), n = expected(d), cash = v => (v === null ? '' : v / 10 ** decimals(d.currency)); return [
    { name: say('guests'), rows: [['colName', 'colGroup', 'colPeople', 'colReply', 'colComing', 'colPhone', 'colFood', 'colTable', 'colNote', 'colHere', 'colGift', 'colThanked'].map(say), ...d.guests.map(g => [g.name, g.group, g.n, g.reply === 'none' ? '' : say(g.reply), g.reply === 'yes' ? g.got : '', g.phone, g.food, table.get(g.table) ?? '', g.note, g.here || '', g.gift, g.thanked ? say('yes') : ''])] },
    { name: say('tables'), rows: [['colTable', 'colSeats', 'colSeated'].map(say), ...d.tables.map(x => [x.name, x.seats, d.guests.filter(g => g.table === x.id).reduce((k, g) => k + heads(g), 0)])] },
    { name: say('money'), rows: [['colCost', 'colVendor', 'colPhone', 'colPlan', 'colPrice', 'colPer', 'colTotal', 'colPaid', 'colOwed', 'colDue', 'colNote'].map(say), ...d.costs.map(c => { const x = costOf(c, n); return [c.name, c.vendor, c.phone, cash(c.plan), cash(c.price), c.per ? say('yes') : '', cash(x.cost), cash(x.paid), cash(x.owed), c.due, c.note]; })] },
    { name: say('income'), rows: [['colName', 'colAmount', 'colGot'].map(say), ...d.income.map(i => [i.name, cash(i.amount), say(i.got ? 'yes' : 'no')])] },
    { name: say('tasks'), rows: [['colTask', 'colDue', 'colWho', 'colDone'].map(say), ...sortTasks(d).map(({ x, due }) => [x.name, due, x.who, x.done ? say('yes') : ''])] },
    { name: say('plan'), rows: [['colTime', 'colWhat', 'colWho'].map(say), ...sortPlan(d).map(x => [x.time, x.name, x.who])] },
  ].filter(s => s.rows.length > 1);
}
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&').replace(/[\u0000-\u0008\u000b-\u001f]/g, '');
function fold(line) { const enc = new TextEncoder(); if (enc.encode(line).length <= 75) return line; const out = []; let part = '', size = 0; for (const c of line) { const n = enc.encode(c).length; if (size + n > (out.length ? 74 : 75)) { out.push(part); part = ''; size = 0; } part += c; size += n; } return [...out, part].join('\r\n '); }
/** The event, open tasks and open payments as a calendar file. title: event name; pay: cost => text. */
export function toIcs(d, { title, pay, now }) {
  const D = s => s.replace(/-/g, ''), utc = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Event Planner//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(title)}`], put = (id, when, text, ring, more = []) => out.push('BEGIN:VEVENT', `UID:${id}@event-planner`, `DTSTAMP:${utc}`, ...when, `SUMMARY:${esc(text)}`, ...more, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(text)}`, `TRIGGER:${ring}`, 'END:VALARM', 'END:VEVENT'), all = s => [`DTSTART;VALUE=DATE:${D(s)}`, `DTEND;VALUE=DATE:${D(addDays(s, 1))}`]; let n = 0;
  if (d.date) { const T = (s, h) => `${D(s)}T${h.replace(':', '')}00`, late = d.until && d.until <= d.time; put(d.id, d.time ? [`DTSTART:${T(d.date, d.time)}`, ...(d.until ? [`DTEND:${T(late ? addDays(d.date, 1) : d.date, d.until)}`] : [])] : all(d.date), title, '-P1D', d.place.trim() ? [`LOCATION:${esc(d.place.trim())}`] : []); n++; }
  for (const { x, due } of sortTasks(d)) if (!x.done && due && x.name.trim()) { put(`${d.id}-${x.id}`, all(due), x.who ? `${x.name} (${x.who})` : x.name, 'PT9H'); n++; } for (const { c } of duePayments(d)) if (c.due) { put(`${d.id}-${c.id}`, all(c.due), pay(c), 'PT9H'); n++; } return { n, text: [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n' };
}
/** Digits for a wa.me link; only numbers written with their country code (+ or 00) can be used. */
export const waNumber = s => { const m = s.trim().replace(/[\s().-]/g, ''); const n = m.startsWith('+') ? m.slice(1) : m.startsWith('00') ? m.slice(2) : ''; return /^[1-9]\d{7,14}$/.test(n) ? n : ''; };
