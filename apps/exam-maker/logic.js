// The exam in numbers: questions, mixed versions, students, marks and what they show. No browser features, so it can be tested in Node.
import { layout, tagOf, SIZES, MOST_Q, MOST_O } from './form.js';

export const MOST = { docs: 60, items: 200, q: MOST_Q, o: MOST_O, people: 2000, marks: 2500, versions: 6 };
export const letterOf = i => String.fromCharCode(65 + i);
export const round = v => Math.round(v * 100) / 100;
export const GRADES = [[70, 'A'], [60, 'B'], [50, 'C'], [45, 'D'], [40, 'E'], [0, 'F']];
export const fresh = (id, more = {}) => ({ id, made: 0, changed: 0, name: '', school: '', subject: '', who: '', date: '', minutes: '', intro: '', items: [], next: 1, pts: 1, minus: 0, pass: 50, grades: GRADES.map(g => [...g]), vs: 1, mixQ: true, mixO: true, seed: 1, look: { cols: 2, size: 10.5, letter: false }, sheet: { size: 'full', digits: 0 }, people: [], lastP: 0, ed: 1, lock: null, marks: [], ...more });
export const newQ = (id, more = {}) => ({ id, k: 'q', q: '', o: ['', '', '', ''], right: [], every: false, keep: false, pts: 0, topic: '', pic: '', count: '', ...more });
export const newText = (id, more = {}) => ({ id, k: 'text', q: '', n: 0, pic: '', ...more });
export const newWrite = (id, more = {}) => ({ id, k: 'write', q: '', pts: 5, lines: 4, pic: '', ...more });
/** Adds questions, giving each its own number that is never used again. */
export function addItems(e, list, at = e.items.length) { let q = questions(e).length; const out = []; for (const x of list) { if (e.items.length + out.length >= MOST.items || (x.k === 'q' && q >= MOST.q)) break; if (x.k === 'q') q++; out.push({ ...(x.k === 'text' ? newText : x.k === 'write' ? newWrite : newQ)(0), ...x, id: 'q' + e.next++ }); } e.items.splice(at, 0, ...out); return out; }
export const questions = e => e.items.filter(x => x.k === 'q');
export const written = e => e.items.filter(x => x.k === 'write');
export const ptsOf = (e, q) => q.pts || (q.k === 'q' ? e.pts : 0);

/* ---------- mixed versions ---------- */
/** The same numbers every time for the same seed. */
export const dice = seed => { let s = tagOf(seed) * 65537 + 1 | 0; return () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (l, r) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const LAST = /^\W*(all|none|both|neither|any)\b.{0,12}\b(above|these|those|them|options?)\b/i, SAY = /\b(both |either |neither |only |options? )?\(?[A-F]\)? ?(and|&|or|nor|,) ?\(?[A-F]\)?\b|^\W*[A-F] only\b/, PAIR = /^(true|false|yes|no|correct|incorrect|right|wrong)\W*$/i;
/** Which choices may change places: "None of the above" stays last; "Both A and B", true and false, and choices without words stay as they are. */
export function loose(q) { if (q.keep || q.o.every(s => !s.trim()) || q.o.some(s => SAY.test(s)) || q.o.filter(Boolean).every(s => PAIR.test(s.trim()))) return []; return q.o.flatMap((s, i) => (LAST.test(s) ? [] : [i])); }
/** The order of everything in every version. Version A keeps the order as written. A passage stays with its questions; a heading keeps its part together. */
export function makeSets(e) {
  return Array.from({ length: e.vs }, (_, v) => {
    const r = dice(`${e.id}/${e.seed}/${v}`), flow = [], os = {}; let part = []; const close = () => { flow.push(...(v && e.mixQ ? shuffle(part, r) : part).flatMap(u => (v && e.mixQ && u.length > 1 ? [u[0], ...shuffle(u.slice(1), r)] : u))); part = []; }, list = e.items.filter(x => x.k !== 'write');
    for (let i = 0; i < list.length; i++) { const x = list[i]; if (x.k === 'q') { part.push([x.id]); continue; } if (!x.n) { close(); flow.push(x.id); continue; } const u = [x.id]; while (u.length <= x.n && list[i + 1]?.k === 'q') u.push(list[++i].id); part.push(u); } close(); flow.push(...written(e).map(x => x.id));
    for (const q of questions(e)) { const free = loose(q), o = q.o.map((_, i) => i); if (v && e.mixO && free.length > 1) { const to = shuffle(free, r); free.forEach((p, i) => { o[p] = to[i]; }); } os[q.id] = o; } return { flow, os };
  });
}
export const setsOf = e => e.lock?.sets ?? makeSets(e);
/** The questions with choices, in the order of one version. */
export function orderOf(e, set) { const by = new Map(e.items.map(x => [x.id, x])); return set.flow.map(id => by.get(id)).filter(x => x?.k === 'q'); }
/** The right answers of one version as printed letters. */
export const keyOf = (e, set) => orderOf(e, set).map(q => q.right.map(i => set.os[q.id].indexOf(i)).filter(i => i >= 0).sort().map(letterOf).join(''));
/** After printing, the order must never change again: the sheets out there depend on it. */
export function lockIt(e) { if (!e.lock) e.lock = { sets: makeSets(e) }; return e; }
export function unlock(e) { e.lock = null; e.ed++; return e; }
export const tagNow = e => tagOf(`${e.id}#${e.ed}`);
/** Which exam a sheet belongs to: tag -> { e, old }. The open exam wins when two have the same tag. */
export function tagsOf(docs, now) { const m = new Map(); for (const e of [...docs.filter(x => x !== now), now]) { for (let i = Math.max(1, e.ed - 20); i < e.ed; i++) if (!m.has(tagOf(`${e.id}#${i}`))) m.set(tagOf(`${e.id}#${i}`), { e, old: true }); m.set(tagNow(e), { e, old: false }); } return m; }
/** Where everything is on the answer sheet, or null when it does not fit. */
export const sheetOf = (e, size = e.sheet.size, digits = e.sheet.digits, letter = e.look.letter, v = 0) => { const l = orderOf(e, setsOf(e)[v]); return l.length && l.length <= MOST.q ? layout({ size, letter, digits, counts: l.map(q => q.o.length) }) : null; };
export const fits = (e, size, digits = e.sheet.digits) => !!sheetOf(e, size, digits);
/** What should be put right before printing: [{ kind, n: [question numbers] }]. */
export function check(e) {
  const l = questions(e), num = f => l.flatMap((q, i) => (f(q) ? [i + 1] : [])), out = [], add = (kind, n) => n.length && out.push({ kind, n }), some = l.filter(q => q.q.trim() || q.pic).length;
  add('noKey', num(q => !q.right.length)); if (some) { add('noText', num(q => !q.q.trim() && !q.pic)); add('emptyO', num(q => q.o.some(s => !s.trim()) && q.o.some(s => s.trim()))); } add('sameO', num(q => { const t = q.o.map(s => s.trim().toLowerCase()).filter(Boolean); return new Set(t).size < t.length; })); const seen = new Map(), twice = []; l.forEach((q, i) => { const k = q.q.trim().toLowerCase().replace(/\s+/g, ' '); if (k.length > 12) { if (seen.has(k)) twice.push(i + 1); else seen.set(k, i); } }); add('twice', twice); return out;
}
/** How often each letter is the right one, when one letter is much too common or missing. */
export function lopsided(e) { const l = questions(e).filter(q => q.right.length === 1), o = Math.max(0, ...l.map(q => q.o.length)); if (l.length < 12 || o < 3) return null; const n = Array(o).fill(0); for (const q of l) n[q.right[0]]++; const top = Math.max(...n); return top > l.length * 0.45 ? { letter: letterOf(n.indexOf(top)), n: top, all: l.length } : null; }
/** Right answers typed in a row: "ABCD A,C" or "1. A 2. B". Returns null when something else is in it. A dash leaves a question out. */
export function readKey(s) { const t = s.toUpperCase().replace(/\d+\s*[.):=\-–]?\s*(?=\(?[A-F])/g, ' ').replace(/[\s,;.()]+/g, ''); return /^[A-F\-–?]*$/.test(t) && t ? [...t].map(c => (c >= 'A' && c <= 'F' ? c.charCodeAt(0) - 65 : -1)) : null; }

/* ---------- students ---------- */
const NAME = /\b(names?|student|pupil|learner|candidate|nom|nombre|jina|suna)\b/i, NO = /\b(no|nos|number|num|nr|id|roll|reg|adm|admission|matric|index|code|numéro|número)\b|№|#/i, GROUP = /\b(class|group|arm|form|stream|section|grade|classe|darasa)\b/i, SERIAL = /^(s\/?n|s\.? ?n(o|r)?\.?|serial.*|#|no\.?)$/i, cellOf = v => String(v ?? '').replace(/\s+/g, ' ').trim();
/** Students from pasted lines or a table: [{ name, no, group }]. */
export function readPeople(rows) {
  const t = rows.map(r => r.map(cellOf)).filter(r => r.some(Boolean)); if (!t.length) return []; const w = Math.max(...t.map(r => r.length)); let at = t.slice(0, 6).findIndex(r => r.some(c => c.length < 32 && NAME.test(c)) && (r.filter(Boolean).length > 1 || /^(full |student )?names?$/i.test(r.find(Boolean)))), col = {};
  if (at >= 0) { const h = t[at], f = h.findIndex(c => /^(first|given|other) ?names?/i.test(c)), l = h.findIndex(c => /^(last|family|sur) ?names?/i.test(c)); if (f >= 0 && l >= 0) col.two = [f, l]; col.name = h.findIndex(c => /^(full |student'?s? )?names?$/i.test(c)); if (col.name < 0) col.name = h.findIndex(c => NAME.test(c) && !NO.test(c)); const nos = h.flatMap((c, i) => (NO.test(c) && i !== col.name ? [i] : [])); col.no = nos.find(i => !SERIAL.test(h[i])) ?? nos[0] ?? -1; col.group = h.findIndex((c, i) => GROUP.test(c) && i !== col.name && i !== col.no); }
  else { const share = i => t.filter(r => /^[\w/.-]*\d[\w/.-]*$/.test(r[i] ?? '')).length / t.length; const nums = Array.from({ length: w }, (_, i) => i).filter(i => share(i) > 0.7); const last = nums.at(-1), vals = t.map(r => r[last]).filter(Boolean), before = nums.at(-2), kl = nums.length > 1 && vals.every(v => /^(\d{1,2}[a-z]{1,3}|[a-z]{1,4}\d{1,2}[a-z]?)$/i.test(v)) && (new Set(vals).size < vals.length || !t.every((r, i) => Number(r[before]) === i + 1)); if (kl) nums.pop(); /* 2A is a class, not a number */ col = { no: nums.at(-1) ?? -1, name: -1, group: -1 }; col.name = Array.from({ length: w }, (_, i) => i).find(i => !nums.includes(i) && t.filter(r => /\p{L}{2}/u.test(r[i] ?? '')).length > t.length * 0.6) ?? 0; if (w > 1 && col.no === col.name) col.no = -1; if (kl) col.group = last; else if (w > 2) col.group = Array.from({ length: w }, (_, i) => i).findIndex(i => i !== col.name && !nums.includes(i) && t.filter(r => r[i]).length > t.length * 0.6); }
  return t.slice(at + 1).map(r => ({ name: (col.two ? `${r[col.two[1]] ?? ''} ${r[col.two[0]] ?? ''}`.trim() : r[col.name] ?? '').slice(0, 80), no: (col.no >= 0 ? r[col.no] ?? '' : '').slice(0, 30), group: (col.group >= 0 ? r[col.group] ?? '' : '').slice(0, 40) })).filter(p => p.name);
}
export const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Adds students; those already on the list are only completed. Returns how many are new. */
export function addPeople(e, list) { let n = 0; const by = new Map(), key = p => plain(p.name) + '|' + (p.no ? plain(p.no) : ''); for (const p of e.people) { by.set(key(p), p); by.set(plain(p.name) + '|', by.get(plain(p.name) + '|') ?? p); } for (const x of list) { const old = by.get(key(x)) ?? (x.no && by.get(plain(x.name) + '|')?.no === '' ? by.get(plain(x.name) + '|') : null); if (old) { old.no ||= x.no; old.group ||= x.group; continue; } if (e.people.length >= MOST.people) break; const p = { n: ++e.lastP, name: x.name, no: x.no ?? '', group: x.group ?? '' }; e.people.push(p); by.set(key(p), p); n++; } return n; }
export const person = (e, n) => (n ? e.people.find(p => p.n === n) ?? null : null);
/** The number a student fills in on an empty sheet: from their own number when that has digits, otherwise their place on the list. */
export function numbers(e, digits = e.sheet.digits) { const own = e.people.map(p => (p.no.match(/\d/g) ?? []).join('').slice(-digits).replace(/^0+(?=\d)/, '')), n = new Map(); for (const x of own) n.set(x, (n.get(x) ?? 0) + 1); const good = digits > 0 && own.every(x => x !== '' && n.get(x) === 1); return new Map(e.people.map((p, i) => [p.n, (good ? own[i] : String(p.n)).padStart(digits, '0')])); }
/** Who filled in this number? */
export function byNumber(e, s, digits = e.sheet.digits) { const d = s.replace(/_/g, ''); if (!d || /\D/.test(d)) return null; const want = Number(d); for (const [n, x] of numbers(e, digits)) if (Number(x) === want) return person(e, n); return null; }
export const sorted = e => [...e.people].sort((a, b) => a.group.localeCompare(b.group, undefined, { numeric: true }) || a.name.localeCompare(b.name, undefined, { numeric: true }));
/** Neighbours get different versions: the version of each student by the order in which sheets are printed. */
export const versionOf = (e, i) => i % e.vs;

/* ---------- marks ---------- */
export const pack = a => a.map(m => String.fromCharCode(48 + m)).join('');
export const unpack = s => [...s].map(c => c.charCodeAt(0) - 48);
export const newMark = (id, more = {}) => ({ id, at: 0, p: 0, name: '', v: 0, a: '', doubt: [], seen: false, w: null, no: '', pic: false, ...more });
/** Letters typed for a sheet: "ABD-C" (a dash for no answer). Returns bits per question or null. */
export function readTyped(s, n) { const l = readKey(s); return l && l.length <= n ? [...l.map(i => (i < 0 ? 0 : 1 << i)), ...Array(n - l.length).fill(0)] : null; }
export const lettersOf = m => Array.from({ length: MOST_O }, (_, i) => (m & (1 << i) ? letterOf(i) : '')).join('');
/** One sheet marked: every question with 'right', 'wrong', 'blank' or 'out' (not counted). */
export function score(e, m, set = setsOf(e)[m.v] ?? setsOf(e)[0], list = orderOf(e, set)) {
  const given = unpack(m.a), per = []; let right = 0, wrong = 0, blank = 0, got = 0, out = 0;
  for (const [i, q] of list.entries()) { const bits = given[i] ?? 0, o = set.os[q.id], mine = o.flatMap((from, at) => (bits & (1 << at) ? [from] : [])), p = ptsOf(e, q); let is; if (q.count === 'none' || !q.right.length) is = 'out'; else if (q.count === 'all') is = 'right'; else if (!mine.length) is = 'blank'; else is = q.every ? mine.length === q.right.length && mine.every(x => q.right.includes(x)) : mine.length === 1 && q.right.includes(mine[0]); if (is === true) is = 'right'; else if (is === false) is = 'wrong'; if (is !== 'out') out += p; if (is === 'right') { right++; got += p; } else if (is === 'wrong') { wrong++; got -= e.minus; } else if (is === 'blank') blank++; per.push({ q, is, mine, bits }); }
  const wOut = written(e).reduce((n, x) => n + x.pts, 0), base = Math.max(0, round(got)), total = round(base + (m.w ?? 0)), max = round(out + wOut), pct = max ? total / max * 100 : 0; return { right, wrong, blank, got: base, out: round(out), w: m.w, wOut, total, max, pct, grade: gradeOf(e, pct), pass: Math.round(pct * 10) / 10 >= e.pass, per };
}
export const gradeOf = (e, pct) => e.grades.find(([at]) => Math.round(pct * 10) / 10 >= at)?.[1] ?? '';
/** "70 A, 60 B" or one on each line. Returns null when it can't be read. */
export function readGrades(s) { const out = []; for (const l of s.split(/[\n,;]+/).map(x => x.trim()).filter(Boolean)) { const m = /^(\d{1,3}(?:\.\d)?)\s*%?\s*(?:[-–—]\s*\d{1,3}\s*%?)?\s*[:=]?\s*(.{1,20})$/.exec(l) ?? /^(.{1,20}?)\s*[:=]?\s+(\d{1,3}(?:\.\d)?)\s*%?$/.exec(l); if (!m) return null; const [at, g] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; if (+at > 100) return null; out.push([+at, g.trim()]); } return out.length ? out.sort((a, b) => b[0] - a[0]).slice(0, 15) : []; }
export const nameOf = (e, m) => person(e, m.p)?.name ?? m.name ?? '';
/** Everyone marked, with places (the same marks share a place). */
export function results(e) { const sets = setsOf(e), orders = sets.map(s => orderOf(e, s)), list = e.marks.map(m => { const v = m.v < sets.length ? m.v : 0; return { m, who: person(e, m.p), name: nameOf(e, m), s: score(e, m, sets[v], orders[v]) }; }).sort((a, b) => b.s.pct - a.s.pct || a.name.localeCompare(b.name, undefined, { numeric: true })); list.forEach((x, i) => { x.place = i && Math.abs(list[i - 1].s.pct - x.s.pct) < 1e-9 ? list[i - 1].place : i + 1; }); return list; }
export const absent = e => { const seen = new Set(e.marks.map(m => m.p)); return sorted(e).filter(p => !seen.has(p.n)); };
export function summary(list) { const v = list.map(x => x.s.pct).sort((a, b) => a - b), n = v.length; if (!n) return null; return { n, mean: v.reduce((a, b) => a + b, 0) / n, low: v[0], high: v[n - 1], middle: n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2, pass: list.filter(x => x.s.pass).length }; }
/** How many scored 0 to 9, 10 to 19 and so on per cent. */
export const spread = list => { const b = Array(10).fill(0); for (const x of list) b[Math.min(9, Math.floor(x.s.pct / 10 + 1e-9))]++; return b; };
/** Every question over all sheets: { q, n, right, blank, picks: per choice as written, share, gap: how much better the best third did than the weakest third, flag }. */
export function analyse(e, list = results(e)) {
  const by = new Map(questions(e).map(q => [q.id, { q, n: 0, right: 0, blank: 0, picks: q.o.map(() => 0), top: 0, low: 0, tops: q.o.map(() => 0) }])), third = Math.max(1, Math.round(list.length / 3)), best = new Set(list.slice(0, third)), last = new Set(list.slice(-third));
  for (const x of list) for (const p of x.s.per) { const r = by.get(p.q.id), good = p.is === 'right'; r.n++; if (good) r.right++; if (!p.mine.length) r.blank++; for (const i of p.mine) { r.picks[i]++; if (best.has(x)) r.tops[i]++; } if (good && best.has(x)) r.top++; if (good && last.has(x)) r.low++; }
  return [...by.values()].map(r => { const share = r.n ? r.right / r.n : 0, gap = list.length >= 6 ? (r.top - r.low) / third : null; let flag = ''; if (r.q.count) flag = 'off'; else if (r.q.right.length && r.n >= 5) { const wrongTop = Math.max(0, ...r.tops.filter((_, i) => !r.q.right.includes(i))); if (!r.q.every && list.length >= 9 && wrongTop > r.top && wrongTop >= third * 0.5) flag = 'key'; else if (gap !== null && gap < -0.1) flag = 'odd'; else if (share < 0.3) flag = 'hard'; else if (share > 0.95) flag = 'easy'; } return { ...r, share, gap, flag }; });
}
/** Right answers by topic, for everyone or for one student. */
export function topics(e, list) { const by = new Map(); for (const x of list) for (const p of x.s.per) { if (!p.q.topic || p.is === 'out') continue; const t = by.get(p.q.topic) ?? [0, 0]; t[1]++; if (p.is === 'right') t[0]++; by.set(p.q.topic, t); } return [...by].map(([topic, [right, n]]) => ({ topic, right, n, share: right / n })).sort((a, b) => a.share - b.share); }
/** What still needs a look. */
export const open = (e, m) => (!m.p && !m.name ? 'who' : m.doubt.length && !m.seen ? 'doubt' : '');
/** Puts a marked sheet in the list. The same student again replaces the earlier sheet; written marks and a check by hand are kept when the answers are the same. Returns 'new' or 'again'. */
export function takeMark(e, m) { const i = e.marks.findIndex(x => (m.p ? x.p === m.p : !x.p && x.v === m.v && x.a === m.a)); if (i < 0) { if (e.marks.length >= MOST.marks) return 'full'; e.marks.push(m); return 'new'; } const old = e.marks[i]; m.w ??= old.w; if (old.a === m.a && old.v === m.v) { m.seen ||= old.seen; m.name ||= old.name; } e.marks[i] = m; m.was = old.id; return 'again'; }

/* ---------- kept exams ---------- */
const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d), whole = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d), idOf = v => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : '');
/** Only what the app understands, whatever a file holds. */
export function clean(d) {
  if (!d || typeof d !== 'object' || !idOf(d.id)) return null; const e = fresh(d.id), seen = new Set(); for (const [k, n] of [['name', 120], ['school', 120], ['subject', 120], ['who', 80], ['date', 40], ['minutes', 40], ['intro', 1500]]) e[k] = text(d[k], n); e.made = num(d.made, 0, 1e14, 0); e.changed = num(d.changed, 0, 1e14, 0);
  for (const x of Array.isArray(d.items) ? d.items : []) { if (!x || !idOf(x.id) || seen.has(x.id) || e.items.length >= MOST.items) continue; const base = { id: x.id, q: text(x.q, x.k === 'text' ? 12000 : 3000), pic: idOf(x.pic) }; if (x.k === 'text') e.items.push(newText(x.id, { ...base, n: whole(x.n, 0, 100, 0) })); else if (x.k === 'write') e.items.push(newWrite(x.id, { ...base, pts: num(x.pts, 0, 1000, 5), lines: whole(x.lines, 0, 40, 4) })); else { if (questions(e).length >= MOST.q) continue; const o = (Array.isArray(x.o) ? x.o : []).slice(0, MOST.o).map(s => text(s, 1000)); while (o.length < 2) o.push(''); e.items.push(newQ(x.id, { ...base, o, right: [...new Set((Array.isArray(x.right) ? x.right : []).filter(i => Number.isInteger(i) && i >= 0 && i < o.length))].sort(), every: !!x.every, keep: !!x.keep, pts: num(x.pts, 0, 1000, 0), topic: text(x.topic, 60), count: ['none', 'all'].includes(x.count) ? x.count : '' })); } seen.add(x.id); }
  e.next = Math.max(whole(d.next, 1, 1e9, 1), 1 + Math.max(0, ...e.items.map(x => Number(/^q(\d+)$/.exec(x.id)?.[1] ?? 0)))); e.pts = num(d.pts, 0.01, 1000, 1); e.minus = num(d.minus, 0, 1000, 0); e.pass = num(d.pass, 0, 100, 50); if (Array.isArray(d.grades)) e.grades = d.grades.filter(g => Array.isArray(g) && num(g[0], 0, 100, null) !== null && typeof g[1] === 'string').map(g => [g[0], g[1].slice(0, 20)]).sort((a, b) => b[0] - a[0]).slice(0, 15);
  e.vs = whole(d.vs, 1, MOST.versions, 1); e.mixQ = d.mixQ !== false; e.mixO = d.mixO !== false; e.seed = whole(d.seed, 1, 1e9, 1); e.look = { cols: d.look?.cols === 1 ? 1 : 2, size: num(d.look?.size, 8, 16, 10.5), letter: !!d.look?.letter }; e.sheet = { size: SIZES.includes(d.sheet?.size) ? d.sheet.size : 'full', digits: whole(d.sheet?.digits, 0, 8, 0) }; e.ed = whole(d.ed, 1, 1e6, 1);
  const nums = new Set(); for (const p of Array.isArray(d.people) ? d.people : []) if (p && whole(p.n, 1, 16000, 0) && !nums.has(p.n) && text(p.name, 80).trim() && e.people.length < MOST.people) { nums.add(p.n); e.people.push({ n: p.n, name: text(p.name, 80), no: text(p.no, 30), group: text(p.group, 40) }); } e.lastP = Math.max(whole(d.lastP, 0, 16000, 0), 0, ...nums);
  if (Array.isArray(d.lock?.sets) && d.lock.sets.length === e.vs) { const qs = questions(e), sets = d.lock.sets.map(s => ({ flow: (Array.isArray(s?.flow) ? s.flow : []).filter(id => seen.has(id)), os: Object.fromEntries(qs.map(q => { const o = s?.os?.[q.id]; return [q.id, Array.isArray(o) && o.length === q.o.length && [...o].sort((a, b) => a - b).every((x, i) => x === i) ? [...o] : null]; })) })); if (sets.every(s => new Set(s.flow).size === s.flow.length && qs.every(q => s.flow.includes(q.id) && s.os[q.id]))) e.lock = { sets }; }
  const marks = new Set(), who = new Set(), n = questions(e).length; for (const m of Array.isArray(d.marks) ? d.marks : []) { if (!m || !idOf(m.id) || marks.has(m.id) || typeof m.a !== 'string' || !/^[0-o]*$/.test(m.a) || e.marks.length >= MOST.marks) continue; const p = nums.has(m.p) && !who.has(m.p) ? m.p : 0; if (p) who.add(p); marks.add(m.id); e.marks.push(newMark(m.id, { at: num(m.at, 0, 1e14, 0), p, name: text(m.name, 80), v: whole(m.v, 0, e.vs - 1, 0), a: m.a.slice(0, n).padEnd(n, '0'), doubt: (Array.isArray(m.doubt) ? m.doubt : []).filter(i => whole(i, 0, n - 1, -1) >= 0).slice(0, n), seen: !!m.seen, w: m.w === null ? null : num(m.w, 0, 100000, null), no: text(m.no, 12), pic: !!m.pic })); }
  if (e.marks.length && !e.lock) lockIt(e); return e;
}
export function readBackup(x) { if (x?.app !== 'exam-maker' || !Array.isArray(x.docs)) return null; const pictures = {}; for (const [k, v] of Object.entries(x.pictures ?? {})) if (idOf(k) && typeof v === 'string' && v.length < 6e6 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) pictures[k] = v; return { docs: x.docs.slice(0, MOST.docs).map(clean).filter(Boolean), pictures }; }
/** The same exam again, for another class or to change it: without students' marks. */
export const copyOf = (e, id, name, now) => ({ ...structuredClone(e), id, name, made: now, changed: now, lock: null, ed: 1, marks: [] });

/* ---------- small signs in a text ---------- */
/** Splits "H_2O is **not** __red__, 10^{-3}" into [{ s, k }], k: '', 'sub', 'sup', 'b' or 'u'. A gap written as ____ stays a gap. */
export function pieces(s) { const out = [], r = /\*\*([^*\n]+)\*\*|(?<!_)__(?!_)([^_\n]+)__(?!_)|\^(?:\{([^{}\n]{1,40})\}|([+-]?\d+|[+-]|[a-zA-Z](?![a-zA-Z])))|(?<=[\p{L}\p{N})\]}])_(?:\{([^{}\n]{1,40})\}|(\d+)(?![\w]*_))/gu; let i = 0; for (const m of s.matchAll(r)) { if (m.index > i) out.push({ s: s.slice(i, m.index), k: '' }); out.push(m[1] ? { s: m[1], k: 'b' } : m[2] ? { s: m[2], k: 'u' } : m[3] ?? m[4] ? { s: m[3] ?? m[4], k: 'sup' } : { s: m[5] ?? m[6], k: 'sub' }); i = m.index + m[0].length; } if (i < s.length) out.push({ s: s.slice(i), k: '' }); return out; }
const UP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ' }, DOWN = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋' };
/** The same in ordinary letters: H₂O, 10⁻³. */
export const bare = s => pieces(s).map(p => { const m = p.k === 'sup' ? UP : p.k === 'sub' ? DOWN : null; return !m ? p.s : [...p.s].every(c => m[c]) ? [...p.s].map(c => m[c]).join('') : (p.k === 'sup' ? '^' : '_') + p.s; }).join('');
