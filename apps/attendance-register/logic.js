// Registers, marks and percentages. No browser features, so it can be tested in Node.

export const MARKS = ['p', 'l', 'a', 'e'];                       // present, late, absent, excused
export const MOST = 1000;
const two = n => String(n).padStart(2, '0');
export const dateOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const timeOf = d => `${two(d.getHours())}:${two(d.getMinutes())}`;
export const newRegister = (id, name = '') => ({ id, name, changed: 0, next: 1, people: [], days: [], order: 'list', min: 0, lateAs: 1, excused: 'skip', lateAfter: '', miss: 3, visitors: false });
const text = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, lo, hi, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or), own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k), realDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s, realTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
/** Checks a register from storage or a backup; damaged parts are left out. */
export function clean(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !Array.isArray(r.people) || !Array.isArray(r.days)) return null; const d = newRegister(r.id, text(r.name)), ids = new Set(); let top = 0; const fresh = id => typeof id === 'string' && /^[pd]\d{1,9}$/.test(id) && !ids.has(id) && ids.add(id) && (top = Math.max(top, +id.slice(1)), true);
  d.changed = num(r.changed, 0, 1e14, 0); d.order = ['list', 'name', 'no'].includes(r.order) ? r.order : 'list'; d.min = num(r.min, 0, 100, 0); d.lateAs = [0, 0.5, 1].includes(r.lateAs) ? r.lateAs : 1; d.excused = ['skip', 'present', 'absent'].includes(r.excused) ? r.excused : 'skip'; d.lateAfter = realTime(r.lateAfter) ? r.lateAfter : ''; d.miss = Math.round(num(r.miss, 2, 20, 3)); d.visitors = r.visitors === true;
  for (const p of r.people) if (p && fresh(p.id) && text(p.name).trim()) d.people.push({ id: p.id, name: text(p.name), no: text(p.no, 60), left: p.left === true }); const known = new Set(d.people.map(p => p.id));
  for (const x of r.days) if (x && realDate(x.date) && fresh(x.id)) { const day = { id: x.id, date: x.date, label: text(x.label, 60), guests: Math.round(num(x.guests, 0, 1e6, 0)), marks: {}, times: {}, notes: {} }; for (const id of known) { if (own(x.marks, id) && MARKS.includes(x.marks[id])) day.marks[id] = x.marks[id]; if (own(x.times, id) && realTime(x.times[id])) day.times[id] = x.times[id]; if (own(x.notes, id) && text(x.notes[id])) day.notes[id] = text(x.notes[id], 200); } d.days.push(day); }
  d.next = Math.max(top + 1, Math.round(num(r.next, 1, 1e9, 1))); return d;
}
export function readBackup(s) { if (s?.app !== 'attendance-register' || !Array.isArray(s.registers)) return null; const list = s.registers.map(clean).filter(Boolean); return list.length ? list : null; }

/* ---------- people ---------- */
const same = s => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
/** Adds [{ name, no }]. Someone with the same number, or the same name and no other number, is updated instead of added twice. */
export function addPeople(r, list) {
  let added = 0, known = 0; const byNo = new Map(r.people.filter(p => p.no).map(p => [same(p.no), p])), byName = new Map(); for (const p of r.people) byName.set(same(p.name), [...(byName.get(same(p.name)) ?? []), p]);
  for (const x of list) { const name = x.name.trim().slice(0, 120), no = (x.no ?? '').trim().slice(0, 60); if (!name) continue; const namesakes = byName.get(same(name)) ?? [], old = no ? byNo.get(same(no)) ?? namesakes.find(p => !p.no) : namesakes[0]; if (old) { known++; old.left = false; if (no) { old.no = no; old.name = name; byNo.set(same(no), old); } continue; } if (r.people.length >= MOST) break; const p = { id: 'p' + r.next++, name, no, left: false }; r.people.push(p); added++; if (no) byNo.set(same(no), p); byName.set(same(name), [...namesakes, p]); }
  return { added, known };
}
const sorter = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
export function ordered(r, people = r.people) { const l = [...people]; if (r.order === 'name') l.sort((a, b) => sorter.compare(a.name, b.name)); if (r.order === 'no') l.sort((a, b) => !a.no - !b.no || sorter.compare(a.no, b.no) || sorter.compare(a.name, b.name)); return l; }
/** Who to show on a day: everyone who has not left, and anyone who was marked that day. */
export const listFor = (r, day) => ordered(r, r.people.filter(p => !p.left || day?.marks[p.id]));
/** Finds a person from a typed or scanned text: their number, their name, or a card code with one of them on a line. Returns a list, usually with one person. */
export function whoIs(r, code) {
  const live = r.people.filter(p => !p.left), c = same(code); if (!c) return []; const exact = s => { const n = live.filter(p => p.no && same(p.no) === s); return n.length ? n : live.filter(p => same(p.name) === s); }; let hit = exact(c); if (hit.length) return hit;
  const parts = code.split(/[\r\n;|]+/).flatMap(l => [l, l.replace(/^[^:=]{1,20}[:=]\s*/, '')]).concat(code.split(/[?&=/]/)).map(same).filter(Boolean); for (const s of parts) if (live.some(p => p.no && same(p.no) === s)) return live.filter(p => p.no && same(p.no) === s); for (const s of parts) { hit = live.filter(p => same(p.name) === s); if (hit.length) return hit; } return [];
}
const bare = s => same(s).normalize('NFD').replace(/\p{M}/gu, '');
/** Search that ignores accents: "sola" finds "Ṣọlá". */
export const matches = (p, q) => { const n = bare(q); return !n || bare(p.name).includes(n) || bare(p.no).includes(n); };

/* ---------- days and marks ---------- */
export const inOrder = r => r.days.map((d, i) => [d, i]).sort((a, b) => (a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1])).map(x => x[0]);
export function newDay(r, date, label = '') { const d = { id: 'd' + r.next++, date, label, guests: 0, marks: {}, times: {}, notes: {} }; r.days.push(d); return d; }
export const isEmpty = d => !Object.keys(d.marks).length && !Object.keys(d.notes).length && !d.guests && !d.label;
export function setMark(day, id, mark) { if (mark) day.marks[id] = mark; else delete day.marks[id]; delete day.times[id]; }
export function fillRest(r, day, mark) { let n = 0; for (const p of r.people) if (!p.left && !day.marks[p.id]) { day.marks[p.id] = mark; n++; } return n; }
/** Someone arrives at the door. Returns 'p', 'l', or 'again' when they were already in. */
export function checkIn(r, day, id, time) { if (day.marks[id] === 'p' || day.marks[id] === 'l') return 'again'; const mark = r.lateAfter && time > r.lateAfter ? 'l' : 'p'; day.marks[id] = mark; day.times[id] = time; return mark; }
export function counts(r, day) { const n = { p: 0, l: 0, a: 0, e: 0, open: 0 }; for (const p of listFor(r, day)) { const m = day?.marks[p.id]; if (m) n[m]++; else n.open++; } n.here = n.p + n.l; n.guests = day?.guests ?? 0; return n; }

/* ---------- reports ---------- */
export function daysBetween(r, from, to) { return inOrder(r).filter(d => (!from || d.date >= from) && (!to || d.date <= to) && (Object.keys(d.marks).length || d.guests)); }
export function month(date, by = 0) { const [y, m] = date.split('-').map(Number), a = new Date(Date.UTC(y, m - 1 + by, 1)), b = new Date(Date.UTC(y, m + by, 0)); return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]; }
/** One person's numbers. rate is null when there is nothing to count. row = absences in a row up to the last marked day; excused days are skipped. */
export function stats(r, id, days) {
  const n = { p: 0, l: 0, a: 0, e: 0, row: 0 }; for (const d of days) { const m = d.marks[id]; if (!m) continue; n[m]++; if (m === 'a') n.row++; else if (m !== 'e') n.row = 0; }
  const of = n.p + n.l + n.a + (r.excused === 'skip' ? 0 : n.e), got = n.p + n.l * r.lateAs + (r.excused === 'present' ? n.e : 0); n.rate = of ? got / of * 100 : null; n.low = r.min > 0 && n.rate !== null && n.rate < r.min - 1e-9; n.gone = n.row >= r.miss; return n;
}
/** Everything a report shows for these days. */
export function report(r, days) { const people = ordered(r, r.people.filter(p => !p.left || days.some(d => d.marks[p.id]))).map(p => ({ who: p, ...stats(r, p.id, days) })), rates = people.filter(x => x.rate !== null), here = days.map(d => counts(r, d).here + d.guests); return { people, sessions: days.length, mean: days.length ? here.reduce((a, b) => a + b, 0) / days.length : 0, rate: rates.length ? rates.reduce((s, x) => s + x.rate, 0) / rates.length : null, watch: people.filter(x => !x.who.left && (x.low || x.gone)).sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101) || b.row - a.row) }; }
/** Rounded so that a value under the limit never looks like it reached it. */
export const percent = (v, min = 0) => { if (v === null) return ''; const r = Math.round(v * 10) / 10; return min && v < min - 1e-9 && r >= min ? Math.floor(v * 10) / 10 : r; };
/** Rows for Excel and CSV. w: the words for the headings. Numbers like 007 are kept as text by sheets.js. */
export function tableRows(r, days, w) {
  const rep = report(r, days), no = r.people.some(p => p.no), multi = days.some((d, i) => d.label || days[i - 1]?.date === d.date || days[i + 1]?.date === d.date), head = [w.name, ...(no ? [w.no] : []), ...days.map(d => d.date + (multi && d.label ? ' ' + d.label : '')), w.p, w.l, w.a, w.e, '%'];
  const rows = rep.people.map(x => [x.who.name, ...(no ? [x.who.no] : []), ...days.map(d => (d.marks[x.who.id] ? w.short[d.marks[x.who.id]] : '')), x.p, x.l, x.a, x.e, percent(x.rate, r.min)]);
  const total = [w.here, ...(no ? [''] : []), ...days.map(d => counts(r, d).here), '', '', '', '', percent(rep.rate)], out = [head, ...rows, total]; if (days.some(d => d.guests)) out.push([w.guests, ...(no ? [''] : []), ...days.map(d => d.guests)]); return out;
}
export const safeName = (s, or) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || or;
