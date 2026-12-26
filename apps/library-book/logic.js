// The library: books with numbered copies, readers, loans, books kept for somebody, and checks of the shelves. No browser features, so it can be tested in Node.
import { readNumber, over, decimals } from './money.js';

export const STATES = ['ok', 'worn', 'repair', 'lost', 'gone'];
export const MOST = { book: 15000, reader: 10000, copies: 500 };
const str = (v, n) => String(v ?? '').slice(0, n), whole = (v, low, high, or) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(high, Math.max(low, n)) : or; };
export const dayOf = s => (/^\d{4}-\d\d-\d\d$/.test(s ?? '') && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s ? s : '');
export const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const weekDay = d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
export const noOf = s => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, 40);
export const plain = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Amounts are whole small units (kobo, cents). null: not a number. */
export const cash = (s, cur) => { if (!String(s ?? '').trim()) return 0; const n = readNumber(s); return n === null || n < 0n ? null : Number(over(n * 10n ** BigInt(decimals(cur)), 10000n)); };
export const uncash = (n, cur) => { const d = decimals(cur), s = String(Math.round(n)).padStart(d + 1, '0'); return d ? `${s.slice(0, -d)}.${s.slice(-d)}`.replace(/\.0+$/, '') : s; };

/** Makes any record whole, whatever a file says. */
export function clean(r) {
  if (!r?.id || typeof r.id !== 'string') return null; const o = { id: r.id, type: r.type, changed: Number(r.changed) || 0 };
  if (r.type === 'lib') return { ...o, name: str(r.name, 120), address: str(r.address, 300), days: whole(r.days ?? 14, 1, 730, 14), most: whole(r.most ?? 3, 1, 200, 3), again: whole(r.again ?? 1, 0, 50, 1), fine: whole(r.fine ?? 0, 0, 1e12, 0), cap: whole(r.cap ?? 0, 0, 1e13, 0), currency: /^[A-Z]{3}$/.test(r.currency) ? r.currency : 'NGN', open: Array.from({ length: 7 }, (_, i) => Boolean((r.open ?? [1, 1, 1, 1, 1, 1, 1])[i])), forget: Boolean(r.forget), paper: r.paper === 'letter' ? 'letter' : 'a4', saved: Number(r.saved) || 0 };
  if (r.type === 'book') return { ...o, title: str(r.title, 300).trim(), author: str(r.author, 200).trim(), kind: str(r.kind, 80).trim(), shelf: str(r.shelf, 60).trim(), isbn: str(r.isbn, 20).replace(/[^\dXx]/g, '').toUpperCase(), year: str(r.year, 10).trim(), publisher: str(r.publisher, 120).trim(), note: str(r.note, 2000), stay: Boolean(r.stay), added: dayOf(r.added), copies: (Array.isArray(r.copies) ? r.copies : []).slice(0, MOST.copies).filter(c => c?.id && noOf(c.no)).map(c => ({ id: str(c.id, 60), no: noOf(c.no), state: STATES.includes(c.state) ? c.state : 'ok', note: str(c.note, 200) })) };
  if (r.type === 'reader') return { ...o, no: noOf(r.no), name: str(r.name, 120).trim(), group: str(r.group, 60).trim(), phone: str(r.phone, 60).trim(), until: dayOf(r.until), note: str(r.note, 1000), off: Boolean(r.off) };
  if (r.type === 'loan') { if (!dayOf(r.out) || !dayOf(r.due)) return null; const back = dayOf(r.back); return { ...o, book: str(r.book, 60), copy: str(r.copy, 60), reader: str(r.reader, 60), group: str(r.group, 60), out: r.out, due: r.due, back: back && back < r.out ? r.out : back, again: whole(r.again, 0, 999, 0), fine: whole(r.fine, 0, 1e13, 0), paid: whole(r.paid, 0, 1e13, 0), at: Number(r.at) || 0 }; }
  if (r.type === 'hold') return { ...o, book: str(r.book, 60), reader: str(r.reader, 60), day: dayOf(r.day) || '2000-01-01', at: Number(r.at) || 0 };
  if (r.type === 'count') return { ...o, day: dayOf(r.day) || '2000-01-01', shelf: str(r.shelf, 60), kind: str(r.kind, 80), seen: [...new Set((Array.isArray(r.seen) ? r.seen : []).slice(0, 60000).map(s => str(s, 60)))], odd: [...new Set((Array.isArray(r.odd) ? r.odd : []).slice(0, 2000).map(s => str(s, 60)))], ended: Boolean(r.ended) };
  return null;
}
/** Everything ready to look up. of(type) gives the records of a type. */
export function open(of) {
  const lib = of('lib')[0] ?? clean({ id: 'lib', type: 'lib' }), books = new Map(of('book').map(b => [b.id, b])), readers = new Map(of('reader').map(r => [r.id, r])), loans = of('loan'), no = new Map(), out = new Map(), has = new Map(), owed = new Map(), holds = new Map();
  for (const r of readers.values()) if (r.no) no.set(r.no, { reader: r }); for (const b of books.values()) for (const c of b.copies) no.set(c.no, { book: b, copy: c });
  for (const l of loans) { if (!l.back) { out.set(l.copy, l); has.set(l.reader, [...(has.get(l.reader) ?? []), l]); } if (l.fine > l.paid) owed.set(l.reader, (owed.get(l.reader) ?? 0) + l.fine - l.paid); } for (const l of has.values()) l.sort((a, b) => a.due.localeCompare(b.due));
  for (const h of of('hold').sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at)) holds.set(h.book, [...(holds.get(h.book) ?? []), h]);
  return { lib, books, readers, loans, no, out, has: id => has.get(id) ?? [], owes: id => owed.get(id) ?? 0, holds: id => holds.get(id) ?? [], copy: l => books.get(l.book)?.copies.find(c => c.id === l.copy) };
}
export const inHouse = c => c.state !== 'gone' && c.state !== 'lost', canGo = c => c.state === 'ok' || c.state === 'worn';
export const free = (v, b) => b.copies.filter(c => canGo(c) && !v.out.has(c.id));
/** The day a book lent today must be back: on a closed day it moves to the next open one. */
export function dueDay(lib, day, days = lib.days) { let d = addDays(day, days); if (lib.open.some(Boolean)) while (!lib.open[weekDay(d)]) d = addDays(d, 1); return d; }
/** Open days between the due day and now. */
export function lateDays(lib, due, day) { if (day <= due) return 0; const all = lib.open.every(x => !x), n = Math.round((Date.parse(day) - Date.parse(due)) / 86400000), each = all ? 7 : lib.open.filter(Boolean).length; let late = Math.floor(n / 7) * each; for (let i = Math.floor(n / 7) * 7 + 1; i <= n; i++) if (all || lib.open[weekDay(addDays(due, i))]) late++; return late; }
export const fineFor = (lib, due, day) => { const f = lateDays(lib, due, day) * lib.fine; return lib.cap ? Math.min(lib.cap, f) : f; };
/** What speaks against lending. stop: it can't be done; the others are for the librarian to decide. */
export function against(v, reader, book, copy, day) {
  const out = [], mine = v.has(reader.id), wait = v.holds(book.id), place = wait.findIndex(h => h.reader === reader.id), others = place < 0 ? wait.length : place; if (v.out.has(copy.id)) out.push({ k: 'isOut', stop: true }); if (!canGo(copy)) out.push({ k: 'cant_' + copy.state, stop: true }); if (book.stay) out.push({ k: 'stays' }); if (reader.off) out.push({ k: 'readerOff' }); if (reader.until && reader.until < day) out.push({ k: 'ended', day: reader.until });
  if (mine.length >= v.lib.most) out.push({ k: 'tooMany', n: mine.length }); const late = mine.filter(l => l.due < day).length; if (late) out.push({ k: 'hasLate', n: late }); if (v.owes(reader.id)) out.push({ k: 'owes', amount: v.owes(reader.id) }); if (mine.some(l => l.book === book.id)) out.push({ k: 'hasSame' }); if (others && free(v, book).length <= others) out.push({ k: 'keptFor', who: v.readers.get(wait[0].reader)?.name ?? '' }); return out;
}
export const lend = (v, reader, book, copy, day, id, more = {}) => clean({ id, type: 'loan', book: book.id, copy: copy.id, reader: reader.id, group: reader.group, out: day, due: dueDay(v.lib, day), at: Date.now(), ...more });
export const giveBack = (v, loan, day) => ({ ...loan, back: day < loan.out ? loan.out : day, fine: fineFor(v.lib, loan.due, day), reader: v.lib.forget && !fineFor(v.lib, loan.due, day) ? '' : loan.reader });
/** Keeps a book longer, or says why not: 'again' (often enough), 'kept' (somebody waits for it). */
export function longer(v, loan, day) { if (loan.again >= v.lib.again) return 'again'; if (v.holds(loan.book).some(h => h.reader !== loan.reader) && free(v, v.books.get(loan.book)).length < v.holds(loan.book).length) return 'kept'; const due = dueDay(v.lib, day); return { ...loan, due: due > loan.due ? due : loan.due, again: loan.again + 1 }; }
/** Books and readers for what was typed or scanned: an exact number first, then a unique ISBN, else everything with these words. */
export function find(v, text, most = 30) {
  const n = noOf(text); if (!n) return { list: [] }; if (v.no.has(n)) return { hit: v.no.get(n) }; const isbn = n.replace(/[^\dX]/g, ''); if (isbn.length >= 8 && /^[\dX\s-]+$/.test(n)) { const l = [...v.books.values()].filter(b => b.isbn && (b.isbn === isbn || tail(b.isbn) === tail(isbn))); if (l.length) return { list: l.map(book => ({ book })) }; }
  const words = plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean), score = s => { const p = ' ' + plain(s).replace(/[^\p{L}\p{N}]+/gu, ' '); let k = 0; for (const w of words) { const i = p.indexOf(w); if (i < 0) return 0; k += p.includes(' ' + w) ? 2 : 1; } return k + (p.startsWith(' ' + words.join(' ')) ? 3 : 0); }, list = []; if (!words.length) return { list };
  for (const r of v.readers.values()) { const k = score(`${r.name} ${r.group} ${r.no}`); if (k) list.push({ reader: r, k: k + (r.off ? 0 : 0.5) }); } for (const b of v.books.values()) { const k = score(`${b.title} ${b.author} ${b.kind} ${b.copies.map(c => c.no).join(' ')}`); if (k) list.push({ book: b, k }); } list.sort((a, b) => b.k - a.k || (a.reader?.name ?? a.book.title).localeCompare(b.reader?.name ?? b.book.title)); return { list: list.slice(0, most), more: Math.max(0, list.length - most) };
}
const tail = s => (s.length === 13 ? s.slice(3, 12) : s.slice(0, 9));                                                              // ISBN-10 and ISBN-13 of one book share nine digits
/** The next free numbers: B0001 for books, R001 for readers, going on from the highest there is. */
export function nextNos(v, kind, n = 1, taken = []) {
  const used = new Set([...v.no.keys(), ...taken]), mine = kind === 'book' ? [...v.books.values()].flatMap(b => b.copies.map(c => c.no)) : [...v.readers.values()].map(r => r.no); let head = kind === 'book' ? 'B' : 'R', wide = kind === 'book' ? 4 : 3, top = 0; for (const s of mine) { const m = /^(.*?)(\d{1,12})$/.exec(s); if (m && +m[2] >= top && (m[1] === head || !top)) { head = m[1]; top = +m[2]; wide = m[2].length; } }
  const out = []; while (out.length < n) { const s = head + String(++top).padStart(wide, '0'); if (!used.has(s)) out.push(s); } return out;
}
/** One title for a whole class: pairs of reader and free copy, in the order of the numbers. */
export function forAll(v, book, readers) { const copies = free(v, book), who = readers.filter(r => !r.off && !v.has(r.id).some(l => l.book === book.id)), pairs = who.slice(0, copies.length).map((reader, i) => ({ reader, copy: copies[i] })); return { pairs, without: who.slice(copies.length), had: readers.filter(r => !r.off).length - who.length }; }
/** Loans that are over their day, the longest first. */
export const late = (v, day) => v.loans.filter(l => !l.back && l.due < day).sort((a, b) => a.due.localeCompare(b.due));

/** What a check of the shelves found. */
export function counted(v, c) {
  const seen = new Set(c.seen), mine = [...v.books.values()].filter(b => (!c.shelf || b.shelf === c.shelf) && (!c.kind || b.kind === c.kind)), all = mine.flatMap(book => book.copies.map(copy => ({ book, copy }))), any = new Map([...v.books.values()].flatMap(book => book.copies.map(copy => [copy.id, { book, copy }])));
  return { seen: all.filter(x => seen.has(x.copy.id)).length, missing: all.filter(x => inHouse(x.copy) && !seen.has(x.copy.id) && !v.out.has(x.copy.id)), out: all.filter(x => inHouse(x.copy) && !seen.has(x.copy.id) && v.out.has(x.copy.id)).length, back: c.seen.map(id => any.get(id)).filter(x => x && v.out.has(x.copy.id)), found: c.seen.map(id => any.get(id)).filter(x => x && !inHouse(x.copy)), other: c.seen.map(id => any.get(id)).filter(x => x && !mine.includes(x.book)), odd: c.odd };
}
/** Numbers for a time: loans by month, what was read most, by whom, and what nobody took. */
export function numbers(v, from, to) {
  const l = v.loans.filter(x => x.out >= from && x.out <= to), add = (m, k, n = 1) => m.set(k, (m.get(k) ?? 0) + n), months = new Map(), books = new Map(), groups = new Map(), readers = new Map(), kinds = new Map(); for (let m = from.slice(0, 7), i = 0; m <= to.slice(0, 7) && i < 240; i++) { months.set(m, 0); m = addDays(m + '-28', 7).slice(0, 7); }
  for (const x of l) { add(months, x.out.slice(0, 7)); add(books, x.book); add(kinds, v.books.get(x.book)?.kind ?? ''); add(groups, x.group); if (x.reader) add(readers, x.reader); } const top = (m, f) => [...m].map(([k, n]) => [f(k), n]).filter(x => x[0]).sort((a, b) => b[1] - a[1]), copies = [...v.books.values()].flatMap(b => b.copies);
  return { loans: l.length, titles: v.books.size, copies: copies.filter(inHouse).length, lost: copies.filter(c => c.state === 'lost').length, readers: [...v.readers.values()].filter(r => !r.off).length, active: readers.size, fines: v.loans.filter(x => x.back >= from && x.back <= to).reduce((n, x) => n + x.paid, 0), months: [...months], books: top(books, k => v.books.get(k)), groups: top(groups, k => k), people: top(readers, k => v.readers.get(k)), kinds: top(kinds, k => k), never: [...v.books.values()].filter(b => !books.has(b.id) && b.copies.some(inHouse)) };
}

/* ---------- lists from files ---------- */
const HEADS = { title: /^(titles?|book( ?title| ?name)?|books|name of book|titre|título|titel)$/, author: /^(authors?|writer|by|auteur|autor)$/, no: /^(no|nos|number|book ?(no|number|id)|accession( ?(no|number))?|acc\.? ?no|barcode|copy ?(no|number)|code|id|numéro)$/, copies: /^(copies|quantity|qty|count|how many|number of copies|no\.? of copies|total)$/, kind: /^(kind|subject|category|genre|class|classification|section|type|department)$/, shelf: /^(shelf|shelves|shelf ?mark|call ?(no|number)|location|place|rack)$/, isbn: /^isbn(-?1[03])?$/, year: /^(year|year of publication|published|pub\.? ?year|date)$/, publisher: /^(publisher|press|éditeur)$/, state: /^(state|condition|status)$/, note: /^(notes?|remarks?|comments?)$/ };
const PEOPLE = { name: /^(names?|full ?names?|reader|student|student'?s? ?names?|member|pupil|nom|nombre)$/, first: /^(first|given|other) ?names?$/, last: /^(last|family|sur) ?names?$/, no: /^(no|number|id|reader ?(no|number|id)|(student|member|admission|adm|reg(istration)?|matric)\.? ?(no|number|id)|card ?(no|number)|code)$/, group: /^(class|group|form|grade|level|department|dept|section|classe)$/, phone: /^(phone|telephone|tel|mobile|whatsapp|phone ?(no|number)|contact)$/, until: /^(until|member until|expires|expiry( ?date)?|valid until)$/, note: /^(notes?|remarks?|comments?)$/ };
const S = v => (v === null || v === undefined ? '' : typeof v === 'number' ? String(v) : String(v).trim());
function columns(rows, heads, need) { for (let i = 0; i < Math.min(10, rows.length); i++) { const col = {}; rows[i].forEach((c, k) => { const w = S(c).toLowerCase().replace(/[.:#*]+$/, '').trim(); for (const [n, re] of Object.entries(heads)) if (!(n in col) && re.test(w)) { col[n] = k; break; } }); if (need(col)) return { col, at: i + 1 }; } return null; }
/** A list of books: with headings in any order, or without: title, author, number of copies. Lines with the same title and author are copies of one book. v: what is there already. */
export function readBooks(rows, v, newId, day) {
  const c = columns(rows, HEADS, x => 'title' in x) ?? { col: { title: 0, author: 1, copies: 2 }, at: 0 }, by = new Map([...v.books.values()].map(b => [plain(b.title + '|' + b.author), b])), changed = new Map(), taken = new Set(), short = [], out = { copies: 0, titles: 0, skipped: 0, clash: 0 };
  for (const r of rows.slice(c.at)) {
    const g = k => (k in c.col ? S(r[c.col[k]]) : ''), title = g('title'); if (!title) { if (r.some(x => S(x))) out.skipped++; continue; } const key = plain(title + '|' + g('author')); let b = by.get(key); if (!b) { if (v.books.size + out.titles >= MOST.book) { out.skipped++; continue; } b = clean({ id: newId(), type: 'book', title, author: g('author'), kind: g('kind'), shelf: g('shelf'), isbn: g('isbn'), year: g('year'), publisher: g('publisher'), note: g('note'), added: day, copies: [] }); by.set(key, b); out.titles++; } else if (!changed.has(b.id)) { b = { ...b, copies: [...b.copies] }; by.set(key, b); } changed.set(b.id, b);
    const nos = g('no').split(/[,;\n]+|\s{2,}/).map(noOf).filter(Boolean), typed = Number(g('copies').replace(/[^\d.]/g, '')), n = Math.min(MOST.copies, 'copies' in c.col && g('copies') !== '' && Number.isFinite(typed) ? Math.round(typed) : 1), w = plain(g('state')), state = STATES.find(s => s === w) ?? (/lost|missing/.test(w) ? 'lost' : /repair|broken|damag/.test(w) ? 'repair' : /worn|poor|fair|old/.test(w) ? 'worn' : 'ok');
    for (const no of nos) { if (v.no.has(no) || taken.has(no)) { out.clash++; continue; } taken.add(no); b.copies.push({ id: newId(), no, state, note: '' }); out.copies++; } for (let i = nos.length; i < n; i++) { const x = { id: newId(), no: '', state, note: '' }; b.copies.push(x); short.push(x); out.copies++; }
  }
  const nos = nextNos({ ...v, books: new Map([...v.books, ...changed]) }, 'book', short.length, taken); short.forEach((x, i) => { x.no = nos[i]; }); return { ...out, records: [...changed.values()].map(clean) };
}
/** A list of readers: with headings, or without: name, class, phone. Somebody with the same number, or the same name and class, is brought up to date. */
export function readReaders(rows, v, newId, dayFrom = dayOf) {
  const c = columns(rows, PEOPLE, x => 'name' in x || ('first' in x && 'last' in x)) ?? { col: { name: 0, group: 1, phone: 2 }, at: 0 }, there = [...v.readers.values()], byName = new Map(there.map(r => [plain(r.name + '|' + r.group), r])), taken = new Set(), l = [], wait = [], out = { fresh: 0, same: 0, skipped: 0, clash: 0 };
  for (const r of rows.slice(c.at)) {
    const g = k => (k in c.col ? S(r[c.col[k]]) : ''), name = g('name') || `${g('first')} ${g('last')}`.trim(); if (!name) { if (r.some(x => S(x))) out.skipped++; continue; } let no = noOf(g('no')), at = no && v.no.get(no); if (no && ((at && !at.reader) || taken.has(no))) { no = ''; at = null; out.clash++; }
    const old = at?.reader ?? (no ? null : byName.get(plain(name + '|' + g('group')))); if (no) taken.add(no); if (!old && there.length + out.fresh >= MOST.reader) { out.skipped++; continue; } const x = { ...(old ?? { id: newId(), type: 'reader', no }), name, ...(g('group') && { group: g('group') }), ...(g('phone') && { phone: g('phone') }), ...(g('note') && { note: g('note') }), ...(dayFrom(g('until')) && { until: dayFrom(g('until')) }) }; if (old) out.same++; else { out.fresh++; if (!no) wait.push(x); } l.push(x);
  }
  const nos = nextNos({ ...v, readers: new Map([...v.readers, ...l.filter(x => x.no).map(x => [x.id, x])]) }, 'reader', wait.length, taken); wait.forEach((x, i) => { x.no = nos[i]; }); return { ...out, records: l.map(clean) };
}
