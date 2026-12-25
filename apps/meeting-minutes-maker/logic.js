// Meetings as plain data: who came, points, entries, votes, actions over several meetings, calendar file. Nothing here touches the page.
export const STATES = ['present', 'late', 'online', 'guest', 'apologies', 'absent', ''];
export const KINDS = ['note', 'decision', 'action', 'vote', 'private'];
export const RULES = ['most', 'twothirds', 'members'];
export const PEOPLE = 500;
export const ITEMS = 100;
export const ENTRIES = 1500;
const HERE = ['present', 'late', 'online'];

/* ---------- days and times ---------- */
export const parseDay = s => /^(19|20|21)\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
export const addDays = (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10);
export const weekday = s => new Date(s).getUTCDay();
const goodTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const minutesOf = s => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export const timeOf = m => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Minutes a meeting took; past midnight counts on. */
export const length = m => (m.from && m.to ? (minutesOf(m.to) - minutesOf(m.from) + 1440) % 1440 : 0);

/* ---------- a meeting ---------- */
export const fresh = (id, more = {}) => ({ id, series: id, changed: 0, title: '', group: '', date: '', from: '', to: '', place: '', chair: '', secretary: '', quorum: 0, state: 'draft', approved: '', people: [], items: [], before: [], next: { date: '', time: '', place: '' }, end: '', sounds: [], ...more });
export const newItem = (id, title, minutes = 0, more = {}) => ({ id, title, lead: '', minutes, later: false, entries: [], ...more });
export const newEntry = (id, more = {}) => ({ id, kind: 'note', text: '', who: '', due: '', done: false, yes: null, no: null, away: null, rule: 'most', mover: '', second: '', star: false, rec: '', spot: 0, ...more });
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), pick = (v, l, other) => (l.includes(v) ? v : other), whole = (v, hi) => (Number.isInteger(v) && v >= 0 && v <= hi ? v : 0), count = v => (Number.isInteger(v) && v >= 0 && v <= 99999 ? v : null), day = v => (typeof v === 'string' && parseDay(v) ? v : ''), time = v => (typeof v === 'string' && goodTime(v) ? v : '');
/** Makes a saved meeting safe to use, or returns null. */
export function clean(m) {
  if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !m.id) return null; const ids = new Set(), list = (l, most, f) => (Array.isArray(l) ? l : []).filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id && !ids.has(x.id) && ids.add(x.id)).slice(0, most).map(f); let left = ENTRIES;
  return { id: m.id.slice(0, 40), series: text(m.series, 40) || m.id.slice(0, 40), changed: Number.isFinite(m.changed) ? m.changed : 0, title: text(m.title, 160), group: text(m.group, 160), date: day(m.date), from: time(m.from), to: time(m.to), place: text(m.place, 200), chair: text(m.chair, 120), secretary: text(m.secretary, 120), quorum: whole(m.quorum, 99999), state: pick(m.state, ['draft', 'approved'], 'draft'), approved: day(m.approved),
    people: list(m.people, PEOPLE, p => ({ id: p.id, name: text(p.name, 80), role: text(p.role, 80), state: pick(p.state, STATES, ''), note: text(p.note, 200) })).filter(p => p.name.trim()),
    items: list(m.items, ITEMS, i => ({ id: i.id, title: text(i.title, 160), lead: text(i.lead, 120), minutes: whole(i.minutes, 600), later: i.later === true, entries: list(i.entries, left, e => ({ id: e.id, kind: pick(e.kind, KINDS, 'note'), text: text(e.text, 4000), who: text(e.who, 300), due: day(e.due), done: e.done === true, yes: count(e.yes), no: count(e.no), away: count(e.away), rule: pick(e.rule, RULES, 'most'), mover: text(e.mover, 120), second: text(e.second, 120), star: e.star === true, rec: text(e.rec, 40), spot: whole(e.spot, 864e5) })) })).map(i => { left = Math.max(0, left - i.entries.length); return i; }),
    before: list(m.before, 500, b => ({ id: b.id, text: text(b.text, 4000), who: text(b.who, 300), due: day(b.due), done: b.done === true, date: day(b.date), src: text(b.src, 40) })), next: { date: day(m.next?.date), time: time(m.next?.time), place: text(m.next?.place, 200) }, end: text(m.end, 1000), sounds: list(m.sounds, 50, s => ({ id: s.id, name: text(s.name, 120), at: Number.isFinite(s.at) ? s.at : 0, ms: whole(s.ms, 864e5), type: text(s.type, 80) })) };
}
export const readBackup = f => { if (f?.app !== 'meeting-minutes-maker' || !Array.isArray(f.docs)) return null; const l = f.docs.map(clean).filter(Boolean); return l.length ? l : null; };
export const entriesOf = m => m.items.flatMap(i => i.entries);
export const came = m => m.people.filter(p => HERE.includes(p.state));
/** Members (guests don't count), how many came, and whether that is enough. */
export const quorum = m => { const here = came(m).length, all = m.people.filter(p => p.state !== 'guest').length; return { here, all, need: m.quorum, ok: !m.quorum || here >= m.quorum }; };
/** carried, lost, tied, or '' when nothing is counted. most: more yes than no. twothirds: of the votes for and against. members: more than half of all members present. */
export function outcome(e, present) { if (e.yes === null || e.no === null || e.yes + e.no === 0) return ''; if (e.rule === 'twothirds') return e.yes * 3 >= (e.yes + e.no) * 2 ? 'carried' : 'lost'; if (e.rule === 'members') return e.yes * 2 > present ? 'carried' : 'lost'; return e.yes > e.no ? 'carried' : e.yes === e.no ? 'tied' : 'lost'; }
/** Planned start of each point, '' without a start time. */
export function clockOf(m) { let at = m.from ? minutesOf(m.from) : null; return m.items.map(i => { const s = at === null ? '' : timeOf(at); if (at !== null) at = i.minutes ? at + i.minutes : null; return s; }); }
export const planned = m => m.items.reduce((n, i) => n + i.minutes, 0);

/* ---------- actions over several meetings ---------- */
const byDate = (a, b) => (b.date || '0').localeCompare(a.date || '0') || (b.from || '').localeCompare(a.from || '') || b.changed - a.changed;
export const sorted = l => [...l].sort(byDate);
/** Every action once: { id, text, who, due, done, date, meeting }. Actions whose own meeting was removed are taken from later minutes. */
export function actionsOf(meetings) { const out = [], seen = new Set(), l = sorted(meetings); for (const m of l) for (const e of entriesOf(m)) if (e.kind === 'action' && !seen.has(e.id)) { seen.add(e.id); out.push({ id: e.id, text: e.text, who: e.who, due: e.due, done: e.done, date: m.date, meeting: m.id, title: m.title }); } for (const m of l) for (const b of m.before) if (!seen.has(b.src)) { seen.add(b.src); out.push({ id: b.src, text: b.text, who: b.who, due: b.due, done: b.done, date: b.date, meeting: m.id, title: m.title }); } return out; }
/** Ticks an action everywhere except in approved minutes that only repeat it. Returns the meetings that changed. */
export function tick(meetings, id, done) { return meetings.filter(m => { let hit = false; for (const e of entriesOf(m)) if (e.id === id && e.done !== done) { e.done = done; hit = true; } if (m.state !== 'approved') for (const b of m.before) if (b.src === id && b.done !== done) { b.done = done; hit = true; } return hit; }); }
export const due = (a, today) => (a.done ? 'done' : !a.due ? 'nodate' : a.due < today ? 'past' : a.due <= addDays(today, 7) ? 'soon' : 'later');
export const names = who => who.split(',').map(s => s.trim()).filter(Boolean);
/** Everyone with an action: [{ name, list }], those without a name last. */
export function byPerson(actions) { const m = new Map(); for (const a of actions) for (const n of names(a.who).length ? names(a.who) : ['']) { const k = n.toLowerCase(); if (!m.has(k)) m.set(k, { name: n, list: [] }); m.get(k).list.push(a); } return [...m.values()].sort((a, b) => !a.name - !b.name || a.name.localeCompare(b.name)); }
/** The next meeting of the same group: people without marks, points put off, and the actions still open. */
export function nextMeeting(m, id, newId, { points = [] } = {}) {
  const open = [...m.before.filter(b => !b.done).map(b => ({ ...b, id: newId() })), ...entriesOf(m).filter(e => e.kind === 'action' && !e.done).map(e => ({ id: newId(), text: e.text, who: e.who, due: e.due, done: false, date: m.date, src: e.id }))];
  return fresh(id, { series: m.series, title: m.title, group: m.group, date: m.next.date, from: m.next.time || m.from, place: m.next.place || m.place, chair: m.chair, secretary: m.secretary, quorum: m.quorum, people: m.people.filter(p => p.state !== 'guest').map(p => ({ ...p, id: newId(), state: '', note: '' })), before: open, items: [...points.map(s => newItem(newId(), s)), ...m.items.filter(i => i.later).map(i => newItem(newId(), i.title, i.minutes, { lead: i.lead }))] });
}
/** Finds words in titles, points and entries. Returns [{ meeting, item, entry }], newest first; kind limits it to decisions, votes and so on. */
export function find(meetings, q, kind = '') { const flat = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), words = flat(q).split(/\s+/).filter(Boolean), hit = s => { const f = flat(s); return words.every(w => f.includes(w)); }, out = []; for (const m of sorted(meetings)) { if (!kind && words.length && hit(`${m.title} ${m.group} ${m.place}`)) out.push({ meeting: m }); for (const i of m.items) { for (const e of i.entries) if ((!kind || e.kind === kind) && (words.length || kind) && hit(`${i.title} ${e.text} ${e.who}`)) out.push({ meeting: m, item: i, entry: e }); if (!kind && words.length && !i.entries.length && hit(i.title)) out.push({ meeting: m, item: i }); } } return out; }
/** Adds what readNotes found to a meeting. Fields already filled in stay. */
export function takeIn(m, r, newId) {
  for (const k of ['title', 'date', 'from', 'to', 'place', 'chair', 'secretary']) if (!m[k] && r[k]) m[k] = r[k]; for (const p of r.people) { const old = m.people.find(x => x.name.toLowerCase() === p.name.toLowerCase()); if (old) old.state = p.state; else if (m.people.length < PEOPLE) m.people.push({ id: newId(), name: p.name, role: '', state: p.state, note: '' }); }
  let n = 0, left = ENTRIES - entriesOf(m).length; for (const i of r.items) { let to = m.items.find(x => x.title.toLowerCase() === i.title.toLowerCase()); if (!to) { if (m.items.length >= ITEMS) break; m.items.push(to = newItem(newId(), i.title)); } for (const e of i.entries) if (left-- > 0) { to.entries.push(newEntry(newId(), { ...e, text: e.text.slice(0, 4000) })); n++; } } return n;
}
/** Names from a pasted list: one per line, "Name, role" or "Name <tab> role". A single line can hold several names. */
export function readPeople(s) { const lines = s.split(/\r?\n/).map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean), one = lines.length === 1 && !lines[0].includes('\t'); return (one ? lines[0].split(/[,;]/).map(x => [x]) : lines.map(l => (l.includes('\t') ? l.split('\t') : l.split(/\s*[,;–]\s*|\s+-\s+/)))).map(([name = '', ...role]) => ({ name: name.trim().slice(0, 80), role: role.map(x => x.trim()).filter(Boolean).join(', ').slice(0, 80) })).filter(p => p.name); }

/* ---------- files ---------- */
const esc = s => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'), fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(line); line = ' '; n = 1; } line += c; n += b; } out.push(line); return out.join('\r\n'); };
/** The next meeting and the days actions are due. '' when there is nothing to put in. */
export function toIcs(m, { now, action }) { const D = s => s.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = []; if (m.next.date) out.push('BEGIN:VEVENT', `UID:next-${m.id}@meeting-minutes-maker`, `DTSTAMP:${stamp}`, ...(m.next.time ? [`DTSTART:${D(m.next.date)}T${m.next.time.replace(':', '')}00`, `DURATION:PT${length(m) || 60}M`] : [`DTSTART;VALUE=DATE:${D(m.next.date)}`]), `SUMMARY:${esc(m.title)}`, ...(m.next.place || m.place ? [`LOCATION:${esc(m.next.place || m.place)}`] : []), 'END:VEVENT'); for (const e of entriesOf(m)) if (e.kind === 'action' && e.due && !e.done) out.push('BEGIN:VEVENT', `UID:${e.id}@meeting-minutes-maker`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${D(e.due)}`, `SUMMARY:${esc(action(e))}`, 'END:VEVENT'); return out.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//Meeting Minutes Maker//EN', ...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n' : ''; }
export const toCsv = rows => '\ufeff' + rows.map(r => r.map(v => { let s = String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
