// Lessons, exercises, measuring and progress. Nothing here touches the page, so it can all be tested.
import { LAYOUTS, signs } from './layouts.js';
import { LANGS, WORDS, SENTENCES } from './texts.js';
export const PART = 420;
export const PAUSE = 10000;
export const TIMES = [0.5, 1, 2, 3, 5, 10];
export const WHATS = ['words', 'marks', 'sentences', 'numbers'];
export const RESULTS = 3000;
const LETTER = /\p{L}/u, text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), pick = (v, l, other) => (l.includes(v) ? v : other), whole = (v, lo, hi, other) => (Number.isInteger(v) && v >= lo && v <= hi ? v : other), some = l => l.filter(x => x && typeof x === 'object');

/* ---------- the saved learner ---------- */
export const fresh = (id, more) => ({ id, changed: 0, name: '', lang: 'en', layout: 'us', emulate: false, stop: true, unit: 'wpm', keys: true, sound: false, size: 2, goal: 10, aim: 30, minutes: 1, what: 'words', stars: {}, signs: {}, results: [], texts: [], ...more });
/** Makes a saved learner safe to use, or returns null. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id) return null; const stars = {}, marks = {}; for (const [k, v] of Object.entries(d.stars ?? {}).slice(0, 1000)) if (/^[\w:]{1,40}$/.test(k) && [1, 2, 3].includes(v)) stars[k] = v; for (const [k, v] of Object.entries(d.signs ?? {}).slice(0, 500)) if ([...k].length === 1 && v && [v.n, v.e, v.ms, v.k].every(x => Number.isFinite(x) && x >= 0) && v.e <= v.n) marks[k] = { n: v.n, e: v.e, ms: v.ms, k: v.k }; const ids = new Set();
  return { ...fresh(d.id.slice(0, 40)), changed: Number.isFinite(d.changed) ? d.changed : 0, name: text(d.name, 60), lang: pick(d.lang, Object.keys(LANGS), 'en'), layout: pick(d.layout, Object.keys(LAYOUTS), 'us'), emulate: d.emulate === true, stop: d.stop !== false, unit: pick(d.unit, ['wpm', 'cpm'], 'wpm'), keys: d.keys !== false, sound: d.sound === true, size: pick(d.size, [1, 2, 3], 2), goal: whole(d.goal, 1, 240, 10), aim: whole(d.aim, 5, 200, 30), minutes: pick(d.minutes, TIMES, 1), what: pick(d.what, WHATS, 'words'), stars, signs: marks,
    results: some(Array.isArray(d.results) ? d.results : []).filter(r => [r.at, r.ms, r.chars, r.wpm, r.acc].every(x => Number.isFinite(x) && x >= 0) && r.acc <= 1 && r.at < 8e15).map(r => ({ at: r.at, kind: pick(r.kind, ['lesson', 'test', 'text', 'weak', 'pad'], 'text'), what: text(r.what, 120), wpm: r.wpm, acc: r.acc, ms: r.ms, chars: r.chars })).slice(-RESULTS),
    texts: some(Array.isArray(d.texts) ? d.texts : []).filter(x => typeof x.id === 'string' && !ids.has(x.id) && ids.add(x.id) && text(x.text, 1).trim()).map(x => ({ id: x.id.slice(0, 40), name: text(x.name, 80), text: text(x.text, 60000), part: whole(x.part, 0, 1000, 0) })).slice(0, 200) };
}
export const readBackup = f => { if (f?.app !== 'typing-trainer' || !Array.isArray(f.docs)) return null; const l = f.docs.map(clean).filter(Boolean); return l.length ? l : null; };

/* ---------- texts people can type ---------- */
const PLAIN = { '’': "'", '‘': "'", '‚': "'", '“': '"', '”': '"', '„': '"', '–': '-', '—': '-', '‑': '-', '−': '-', '…': '...', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '•': '-', '\t': '  ' };
/** Curly quotes, long dashes and other signs without a key become the ones on the keyboard. */
export const tidy = s => s.replace(/\r\n?/g, '\n').normalize('NFC').replace(/[’‘‚“”„–—‑−…\u00a0\u202f\u2009•\t]/g, c => PLAIN[c]).replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u2060\ufeff]/g, '').replace(/[ ]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
/** Signs of a text that this keyboard can't write. */
export const missing = (s, layout) => { const l = signs(layout); return [...new Set(s)].filter(c => !l.has(c)); };
/** The text without the signs the keyboard lacks: accents are left out, other signs dropped. */
export function fit(s, layout) { const l = signs(layout), more = { ß: 'ss', œ: 'oe', Œ: 'Oe', æ: 'ae', Æ: 'Ae', ø: 'o', Ø: 'O', '«': '"', '»': '"', '¿': '', '¡': '' }; return [...s].map(c => { if (l.has(c)) return c; const x = more[c] ?? c.normalize('NFD').replace(/\p{M}/gu, ''); return [...x].every(q => l.has(q)) ? x : ''; }).join('').replace(/ {2,}/g, ' '); }
/** Cuts a long text into parts at the end of a sentence, a line or a word. */
export function parts(s, size = PART) { const out = []; while (s.length > size * 1.35) { const w = s.slice(0, Math.round(size * 1.25)), from = Math.round(size * 0.6), at = [...w.matchAll(/\n|[.!?]["')]* /g)].map(m => m.index + m[0].length).filter(i => i > from).pop() ?? (w.lastIndexOf(' ') > 0 ? w.lastIndexOf(' ') + 1 : w.length); out.push(s.slice(0, at).trim()); s = s.slice(at).trim(); } if (s) out.push(s); return out; }

/* ---------- lessons ---------- */
const PLACES = [[[2, 3], [2, 6]], [[2, 2], [2, 7]], [[2, 1], [2, 8]], [[2, 0], [2, 9]], [[2, 4], [2, 5]], [[1, 2], [1, 7]], [[1, 3], [1, 6]], [[1, 4], [1, 5]], [[1, 1], [1, 8]], [[1, 0], [1, 9]], [[3, 3], [3, 6]], [[3, 4], [3, 5]], [[3, 2], [3, 7]], [[3, 1], [3, 8]], [[3, 0], [3, 9]]], MARKS = [...`.,?!'":;-()`];
const cache = new Map();
/** The lessons for a keyboard and language: [{ id, kind, fresh: new signs, known: all signs so far }]. */
export function lessons(layout, lang) {
  const at = layout + lang; if (cache.has(at)) return cache.get(at); const l = LAYOUTS[layout], can = signs(layout), out = [], known = new Set(), add = (id, kind, list) => { const n = list.filter(c => can.has(c) && !known.has(c)); if (!n.length) return; for (const c of n) known.add(c); out.push({ id, kind, fresh: n, known: [...known] }); };
  PLACES.forEach((p, i) => add('k' + i, 'keys', p.map(([r, c]) => [...l.base[r]][c + (r === 3 && l.iso ? 1 : 0)]))); const used = {}; for (const w of WORDS[lang]) for (const c of w.toLowerCase()) if (LETTER.test(c)) used[c] = (used[c] ?? 0) + 1; const special = Object.keys(used).filter(c => can.has(c) && !known.has(c)).sort((a, b) => used[b] - used[a]); for (let i = 0; i < special.length; i += 4) add('s' + i / 4, 'special', special.slice(i, i + 4));
  add('caps', 'caps', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...special.map(c => c.toUpperCase()).filter(c => [...c].length === 1)]); add('n1', 'numbers', [...'12345']); add('n2', 'numbers', [...'67890']); add('marks', 'marks', MARKS); out.push({ id: 'all', kind: 'all', fresh: [], known: [...known] }); add('code', 'code', [...'@#$%&*+=/_[]{}<>']); cache.set(at, out); return out;
}
export const PADS = [{ id: 'p0', kind: 'pad', fresh: [...'456'] }, { id: 'p1', kind: 'pad', fresh: [...'789'] }, { id: 'p2', kind: 'pad', fresh: [...'123'] }, { id: 'p3', kind: 'pad', fresh: [...'0.'] }, { id: 'p4', kind: 'pad', fresh: [] }].map((x, i, l) => ({ ...x, known: l.slice(0, i + 1).flatMap(q => q.fresh) }));
export const starKey = (layout, lesson) => (lesson.kind === 'pad' ? 'pad' : layout) + ':' + lesson.id;
const one = (l, random) => l[Math.floor(random() * l.length)], times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), cap = w => w.charAt(0).toUpperCase() + w.slice(1), up = (w, layout) => fit(cap(w), layout);
/** A made-up word from known signs, mostly with a new one in it. */
const makeUp = (list, own, random) => { const n = 2 + Math.floor(random() * 4), w = times(n, () => one(list, random)); if (own.length) w[Math.floor(random() * n)] = one(own, random); return w.join(''); };
export function lessonText(layout, lang, lesson, random = Math.random) {
  const f = lesson.fresh, out = [], words = WORDS[lang].map(w => fit(w, layout)); let last = ''; const push = w => { if (w && w !== last) out.push(last = w); };
  if (lesson.kind === 'pad') { const l = lesson.known; for (const c of f) push(c.repeat(3)); while (out.length < 40) { let s = times(2 + Math.floor(random() * 4), () => one(l.filter(c => c !== '.'), random)).join(''); if (l.includes('.') && random() < 0.4) s += '.' + times(2, () => one(l.filter(c => c !== '.'), random)).join(''); else if (f.length && ![...s].some(c => f.includes(c))) s = one(f.filter(c => c !== '.'), random) + s; push(s); } return out.join('\n'); }
  if (lesson.kind === 'all') return sentenceText(layout, lang, 330, random);
  if (lesson.kind === 'caps') { while (out.join(' ').length < 230) push(random() < 0.75 ? up(one(words.filter(w => w.length > 1), random), layout) : one(words, random)); return out.join(' '); }
  if (lesson.kind === 'numbers') { const own = lesson.known.filter(c => /\d/.test(c)); for (const c of f) push(c.repeat(3)); while (out.join(' ').length < 200) push(random() < 0.6 ? times(1 + Math.floor(random() * 4), () => one(own, random)).join('') : one(words, random)); return out.join(' '); }
  if (lesson.kind === 'marks') { while (out.join(' ').length < 230) { const w = one(words, random), v = one(words, random); push(one([w + ',', w + '.', up(w, layout) + '?', up(w, layout) + '!', `"${w}"`, `(${w})`, w + ';', w + ':', `${w}-${v}`, `'${w}'`].filter(s => !missing(s, layout).length), random)); } return out.join(' '); }
  if (lesson.kind === 'code') { while (out.join(' ').length < 200) { const w = one(words.filter(x => /^[a-z]+$/.test(x)), random), n = Math.floor(random() * 90) + 10; push(one([`${w}@${one(words, random)}`, `#${w}`, `$${n}`, `${n}%`, `${w} & ${w}`, `${n} * ${n}`, `${n} + ${n}`, `${w} = ${n}`, `${w}/${w}`, `${w}_${n}`, `[${n}]`, `{${w}}`, `<${w}>`].filter(s => !missing(s, layout).length), random)); } return out.join(' '); }
  const [a, b = lesson.known.find(c => c !== a) ?? a] = f, letters = lesson.known.filter(c => LETTER.test(c)), set = new Set(lesson.known), real = words.filter(w => [...w].every(c => set.has(c)) && w.length > 1), withNew = real.filter(w => [...w].some(c => f.includes(c)));
  for (const w of [a.repeat(3), b.repeat(3), a + b + a, b + a + b, a + a + b, b + b + a, ...f.slice(2).flatMap(c => [c.repeat(3), a + c + a, c + b + c])]) push(w); const mix = letters.length > 3 ? letters : lesson.known; while (out.join(' ').length < 190) { const r = random(); push(withNew.length > 5 && r < 0.6 ? one(withNew, random) : real.length > 12 && r < 0.8 ? one(real, random) : makeUp(mix, f, random)); } return out.join(' ');
}
const sentenceText = (layout, lang, size, random) => { const l = [...SENTENCES[lang]], out = []; while (out.join(' ').length < size) { if (!l.length) l.push(...SENTENCES[lang]); out.push(l.splice(Math.floor(random() * l.length), 1)[0]); } return fit(out.join(' '), layout); };
/** Text for a speed test, at least `size` signs. */
export function testText(layout, lang, what, size, random = Math.random) {
  if (what === 'sentences') return sentenceText(layout, lang, size, random); const words = WORDS[lang].map(w => fit(w, layout)), out = []; let last = '', n = 0, start = true; while (n < size) { let w = one(words, random); if (w === last) continue; last = w; if (what === 'numbers' && random() < 0.35) w = String(Math.floor(random() * 10 ** (1 + Math.floor(random() * 4)))); if (what === 'marks') { if (start) w = up(w, layout); const r = random(); start = r < 0.12; if (start) w += one(['.', '.', '?', '!'], random); else if (r < 0.22) w += ','; } out.push(w); n += w.length + 1; } return out.join(' ');
}

/* ---------- typing ---------- */
/** An exercise. stop: a wrong key does not go on. */
export const begin = (s, { stop = true, limit = 0, pad = false } = {}) => ({ text: [...s], pos: 0, wrong: [], missed: new Set(), stop, limit, pad, first: 0, last: 0, idle: 0, signs: {}, over: false });
const alike = (run, c, want) => c === want || PLAIN[c] === want || (run.pad && ((want === '\n' && c === ' ') || (want === '.' && c === ',')));
/** One typed sign. Returns true when it was right. */
export function press(run, c, now) {
  if (run.over) return false; if (!run.first) run.first = run.last = now; if (run.limit && now - run.first >= run.limit) { run.over = true; return false; } const gap = now - run.last, want = run.text[run.pos], ok = alike(run, c, want), again = run.missed.has(run.pos), s = run.signs[want] ??= { n: 0, e: 0, ms: 0, k: 0 }; if (!run.limit && gap > PAUSE) run.idle += gap - 1000; run.last = now;
  if (!again && run.wrong[run.pos] === undefined) { s.n++; if (!ok) { s.e++; run.missed.add(run.pos); } else if (run.pos && gap < 3000) { s.ms += gap; s.k++; } } if (!ok && run.stop) return false; run.wrong[run.pos] = !ok; run.pos++; if (run.pos >= run.text.length) run.over = true; return ok;
}
/** Backspace. Only needed when mistakes don't stop the exercise. */
export function back(run, now) { if (run.over || !run.pos || run.stop) return; run.pos--; run.last = now; }
export const spent = (run, now) => (!run.first ? 0 : Math.max(0, run.limit ? Math.min(run.limit, now - run.first) : (run.over ? run.last : now) - run.first - run.idle));
/** Speed in words (five signs) a minute, and the share of signs that were right the first time. */
export function result(run, now) { const ms = spent(run, now), right = run.wrong.slice(0, run.pos).filter(x => !x).length, tried = Math.max(run.pos, ...[...run.missed].map(i => i + 1), 0); return { ms, chars: right, wpm: ms > 0 ? right / 5 / (ms / 60000) : 0, acc: tried ? 1 - [...run.missed].length / tried : 1 }; }
/** 0 to 3 stars: careful comes before fast. */
export const starsFor = (r, aim) => (r.acc < 0.9 ? 0 : r.acc < 0.95 ? 1 : r.acc >= 0.97 && r.wpm >= aim ? 3 : 2);
/** Adds a finished exercise to a learner. Older counts fade, so progress shows. */
export function record(doc, run, r, about) { for (const [c, s] of Object.entries(run.signs)) { const x = doc.signs[c] ??= { n: 0, e: 0, ms: 0, k: 0 }; for (const k of ['n', 'e', 'ms', 'k']) x[k] += s[k]; if (x.n > 300) for (const k of ['n', 'e', 'ms', 'k']) x[k] /= 2; } doc.results.push({ at: about.at, kind: about.kind, what: about.what, wpm: Math.round(r.wpm * 10) / 10, acc: Math.round(r.acc * 1000) / 1000, ms: Math.round(r.ms), chars: r.chars }); if (doc.results.length > RESULTS) doc.results.shift(); }

/* ---------- progress ---------- */
/** Signs from the hardest to the easiest: { c, n, wrong: share missed, ms: usual time, score }. */
export function weak(doc) { const l = Object.entries(doc.signs).filter(([c, s]) => c !== ' ' && c !== '\n' && s.n >= 8).map(([c, s]) => ({ c, n: s.n, wrong: s.e / s.n, ms: s.k ? s.ms / s.k : 0 })), timed = l.filter(x => x.ms).map(x => x.ms).sort((a, b) => a - b), mid = timed[timed.length >> 1] ?? 1; return l.map(x => ({ ...x, score: x.wrong * 6 + Math.max(0, x.ms / mid - 1) })).sort((a, b) => b.score - a.score); }
/** Practice for the signs a learner misses or finds slowly. '' when there is too little to go on. */
export function weakText(doc, random = Math.random) {
  const can = signs(doc.layout), hard = weak(doc).filter(x => can.has(x.c) && x.score > 0.2).slice(0, 5).map(x => x.c); if (!hard.length) return ''; const words = WORDS[doc.lang].map(w => fit(w, doc.layout)), low = hard.map(c => c.toLowerCase()), hit = words.filter(w => w.length > 1 && [...w.toLowerCase()].some(c => low.includes(c))), out = []; let last = ''; while (out.join(' ').length < 240) { const c = one(hard, random), own = hit.filter(w => w.toLowerCase().includes(c.toLowerCase())); let w = own.length > 2 && random() < 0.85 ? one(own, random) : LETTER.test(c) ? makeUp([...'aeinorst'], [c], random) : one(words, random) + c; if (c !== c.toLowerCase()) { const first = own.filter(x => x.toLowerCase().startsWith(c.toLowerCase())); w = up(first.length > 2 && random() < 0.8 ? one(first, random) : c + one(words, random), doc.layout); }; if (w !== last) out.push(last = w); } return out.join(' ');
}
const dayOf = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, before = s => { const d = new Date(Date.parse(s) - 864e5); return d.toISOString().slice(0, 10); };
export function summary(doc, now) { const l = doc.results, days = new Set(l.map(r => dayOf(r.at))), today = dayOf(now); let d = days.has(today) ? today : before(today), streak = 0; while (days.has(d)) { streak++; d = before(d); } const tests = l.filter(r => r.kind === 'test' && r.acc >= 0.9), last = l.filter(r => r.kind !== 'pad' && r.kind !== 'lesson').slice(-10), avg = f => (last.length ? last.reduce((n, r) => n + f(r), 0) / last.length : 0); return { best: Math.max(0, ...tests.map(r => r.wpm)), wpm: avg(r => r.wpm), acc: avg(r => r.acc), ms: l.reduce((n, r) => n + r.ms, 0), today: l.filter(r => dayOf(r.at) === today).reduce((n, r) => n + r.ms, 0), streak, count: l.length }; }
export const toCsv = rows => '\ufeff' + rows.map(r => r.map(v => { let s = String(v); if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
/** What was added and taken away between two states of the hidden text box. */
export function changes(was, now) { const a = [...was], b = [...now]; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return { gone: a.length - i, added: b.slice(i) }; }
