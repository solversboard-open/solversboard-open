// Surveys as plain data: questions, answers, reading questions and tables that people already have, counting. No browser features, so it can be tested in Node.
import { describe, welch, paired, mannWhitney, wilcoxon, anova, kruskal, holm, chiSquare, fisher, pearson, spearman, cronbach } from './stats.js';
export const KINDS = ['one', 'many', 'scale', 'grid', 'number', 'text', 'date', 'head'];
export const SURVEYS = 100;
export const QUESTIONS = 150;
export const ANSWERS = 5000;
const OPTS = 60, ROWS = 40;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), whole = (v, lo, hi, other) => (Number.isInteger(v) && v >= lo && v <= hi ? v : other), okId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), list = v => (Array.isArray(v) ? v : []);
export const flat = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

export const newSurvey = (id, more = {}) => ({ type: 'survey', id, name: '', intro: '', thanks: '', made: 0, all: 0, phone: '', mail: '', next: 1, qs: [], tests: [], ...more });
/** Short ids, never used twice in a survey: they travel in every answer. */
export const nextId = s => (s.next++).toString(36);
export const newQuestion = (s, kind, more = {}) => ({ id: 'q' + nextId(s), kind, text: '', note: '', must: false, ...(['one', 'many'].includes(kind) && { opts: [], other: false }), ...(kind === 'scale' && { low: 1, high: 5, lowWord: '', highWord: '' }), ...(kind === 'grid' && { opts: [], rows: [], down: false }), ...(kind === 'number' && { unit: '', cuts: '' }), ...more });
export const newAnswer = (id, survey, more = {}) => ({ type: 'answer', id, survey, at: '', from: 'here', a: {}, ...more });
/** Lines of text become options; those that were there before keep their id, so answers stay right. */
export function optionsFrom(s, text, old = []) { const left = [...old], lines = text.split('\n').map(l => l.trim()).filter(Boolean).slice(0, OPTS), out = lines.map(l => { const i = left.findIndex(o => o.text === l); return i < 0 ? { id: '', text: l.slice(0, 300) } : left.splice(i, 1)[0]; }); out.forEach((o, i) => { if (o.id) return; const same = lines.length === old.length && left.includes(old[i]) ? left.splice(left.indexOf(old[i]), 1)[0].id : ''; out[i] = { ...o, id: same || 'o' + nextId(s) }; }); return out; }

function cleanQuestion(q) {
  if (!q || !okId(q.id) || !KINDS.includes(q.kind)) return null; const items = (l, most) => { const seen = new Set(); return list(l).filter(o => o && okId(o.id) && !seen.has(o.id) && seen.add(o.id)).slice(0, most).map(o => ({ id: o.id, text: str(o.text, 300), ...(o.back === true && { back: true }) })); }, out = { id: q.id, kind: q.kind, text: str(q.text, 600), note: str(q.note, 600), must: q.must === true };
  if (q.kind === 'one' || q.kind === 'many') { out.opts = items(q.opts, OPTS); out.other = q.other === true; } if (q.kind === 'scale') { out.low = whole(q.low, 0, 1, 1); out.high = whole(q.high, 2, 10, 5); out.lowWord = str(q.lowWord, 60); out.highWord = str(q.highWord, 60); } if (q.kind === 'grid') { out.opts = items(q.opts, 10); out.rows = items(q.rows, ROWS); out.down = q.down === true; } if (q.kind === 'number') { out.unit = str(q.unit, 20); out.cuts = str(q.cuts, 100); }
  if (q.when && okId(q.when.q) && list(q.when.o).length) out.when = { q: q.when.q, o: list(q.when.o).filter(x => typeof x === 'string').slice(0, OPTS).map(x => x.slice(0, 40)) }; return out;
}
/** Checks a saved record; null when it is not one of ours. */
export function clean(r) {
  if (!r || typeof r !== 'object' || !okId(r.id)) return null; const changed = Number.isFinite(r.changed) ? { changed: r.changed } : {};
  if (r.type === 'survey') { const seen = new Set(), qs = list(r.qs).map(cleanQuestion).filter(q => q && !seen.has(q.id) && seen.add(q.id)).slice(0, QUESTIONS); return { type: 'survey', id: r.id, name: str(r.name, 200), intro: str(r.intro, 3000), thanks: str(r.thanks, 1000), made: Number.isFinite(r.made) ? r.made : 0, all: whole(r.all, 0, 1e9, 0), phone: str(r.phone, 40), mail: str(r.mail, 200), next: whole(r.next, 1, 1e9, 1e6), qs, tests: list(r.tests).filter(x => x && ['two', 'twice', 'alpha'].includes(x.m) && typeof x.a === 'string').slice(0, 60).map(x => ({ m: x.m, a: x.a.slice(0, 100), b: str(x.b, 100) })), ...changed }; }
  if (r.type === 'answer' && okId(r.survey)) { const a = {}; for (const [k, v] of Object.entries(r.a ?? {}).slice(0, 400)) { if (!okId(k)) continue; if (typeof v === 'string') a[k] = v.slice(0, 5000); else if (Number.isFinite(v)) a[k] = v; else if (Array.isArray(v)) a[k] = v.filter(x => typeof x === 'string').slice(0, OPTS + 1).map(x => x.slice(0, 1000)); else if (v && typeof v === 'object') a[k] = Object.fromEntries(Object.entries(v).filter(([i, x]) => okId(i) && okId(x)).slice(0, ROWS)); } return { type: 'answer', id: r.id, survey: r.survey, at: /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(r.at) ? r.at : '', from: ['here', 'paper', 'file', 'sent'].includes(r.from) ? r.from : 'here', a, ...changed }; }
  return null;
}

/* ---------- reading what people type into an answer ---------- */
export const isEmpty = v => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
export function toNumber(s) { let x = String(s ?? '').trim().replace(/[\s\u00a0\u202f]/g, ''); if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(x)) x = x.replace(/,/g, ''); else x = x.replace(/^(-?\d+),(\d+)$/, '$1.$2'); return /^-?\d*\.?\d+$/.test(x) ? Number(x) : null; }
export function toDate(s, us = false) { const v = String(s ?? '').trim(); let m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(v), y, a, b; if (m) [, y, a, b] = m; else { m = /^(\d\d?)[/.-](\d\d?)[/.-](\d{4})/.exec(v); if (!m) return null; [, b, a, y] = m; if (us || +a > 12) [a, b] = [b, a]; } const d = new Date(Date.UTC(+y, a - 1, +b)); return d.getUTCMonth() === a - 1 && d.getUTCDate() === +b ? d.toISOString().slice(0, 10) : null; }
const WORDS = { yes: ['y', 'yes', 'true'], no: ['n', 'no', 'false'] };
/** Which option is meant: its number, its words, or their beginning. */
function findOption(opts, s, byNumber = true) { const k = flat(s); if (!k) return null; const exact = opts.find(o => flat(o.text) === k); if (exact) return exact.id; if (byNumber && /^\d{1,2}$/.test(k) && opts[+k - 1]) return opts[+k - 1].id; for (const l of Object.values(WORDS)) if (l.includes(k)) { const o = opts.find(x => l.includes(flat(x.text))); if (o) return o.id; } const start = opts.filter(o => flat(o.text).startsWith(k)); return start.length === 1 ? start[0].id : null; }
/** One typed answer as it is saved, or undefined when it can't be understood. Empty text is null. */
export function readCell(q, s, us) {
  const v = String(s ?? '').trim(); if (!v) return null;
  if (q.kind === 'text') return v.slice(0, 5000); if (q.kind === 'number') return toNumber(v) ?? undefined; if (q.kind === 'date') return toDate(v, us) ?? undefined; if (q.kind === 'scale') { const n = toNumber(v); return n !== null && Number.isInteger(n) && n >= q.low && n <= q.high ? n : undefined; }
  if (q.kind === 'one') return findOption(q.opts, v) ?? (q.other ? '~' + v.slice(0, 900) : undefined);
  if (q.kind === 'many') { const all = findOption(q.opts, v, !/^\d{2}$/.test(v) || q.opts.length > 9); if (all) return [all]; const parts = v.split(/[;|\n]/).length > 1 ? v.split(/[;|\n]/) : /^[\d\s,]+$/.test(v) ? v.split(/[\s,]+/) : splitCommas(v, q.opts), out = []; for (const p of parts.map(x => x.trim()).filter(Boolean)) { const id = findOption(q.opts, p) ?? (q.other ? '~' + p.slice(0, 900) : undefined); if (id === undefined) return undefined; if (!out.includes(id)) out.push(id); } return out; }
  if (q.kind === 'grid') { const parts = v.split(/[\s,;]+/), out = {}; if (parts.length === 1 && v.length === q.rows.length && q.opts.length < 10) parts.splice(0, 1, ...v); if (parts.length > q.rows.length) return undefined; for (const [i, p] of parts.entries()) { if (p === '-' || p === '0' || p === 'x') continue; const id = findOption(q.opts, p); if (!id) return undefined; out[q.rows[i].id] = id; } return out; } return undefined;
}
/** "Bread, milk, Rice, beans" with an option called "Rice, beans" is three answers. */
function splitCommas(v, opts) { let rest = v; const held = []; for (const o of [...opts].filter(x => x.text.includes(',')).sort((a, b) => b.text.length - a.text.length)) { const i = rest.toLowerCase().indexOf(o.text.toLowerCase()); if (i >= 0) { held.push(o.text); rest = rest.slice(0, i) + rest.slice(i + o.text.length); } } return [...rest.split(','), ...held]; }
/** An answer in words. */
export function showCell(q, v) { if (isEmpty(v)) return ''; const word = (l, id) => (id[0] === '~' ? id.slice(1) : l.find(o => o.id === id)?.text ?? ''); return q.kind === 'one' ? word(q.opts, v) : q.kind === 'many' ? v.map(x => word(q.opts, x)).join('; ') : q.kind === 'grid' ? q.rows.map(r => word(q.opts, v[r.id] ?? '')).join(', ') : String(v); }
/** An answer the way it is typed in: numbers of the options. */
export function typedCell(q, v) { if (isEmpty(v)) return ''; const no = id => (id === undefined ? '-' : id[0] === '~' ? id.slice(1) : String(q.opts.findIndex(o => o.id === id) + 1)); return q.kind === 'one' ? no(v) : q.kind === 'many' ? v.map(no).join('; ') : q.kind === 'grid' ? q.rows.map(r => no(v[r.id])).join(' ') : String(v); }
/** Is this question asked, given the answers before it? */
export function asked(s, q, a) { if (!q.when) return true; const other = s.qs.find(x => x.id === q.when.q); if (!other || !asked(s, { when: other.when }, a)) return !other; const v = a[q.when.q]; return !isEmpty(v) && (Array.isArray(v) ? v : [String(v)]).some(x => q.when.o.includes(x[0] === '~' ? '~' : x)); }

/* ---------- reading questions ---------- */
const SHORT = { sa: 'Strongly agree', a: 'Agree', u: 'Undecided', n: 'Neutral', d: 'Disagree', sd: 'Strongly disagree', vhe: 'Very high extent', he: 'High extent', le: 'Low extent', vle: 'Very low extent' }, YES = ['Yes', 'No'];
const OPTION = /^\s*(?:\(?([a-z]|[ivx]{1,4}|\d{1,2})[).]\s+|([-•*○◯◦▢☐□❏]|\[\s?\]|\(\s?\))\s*)(\S.*)$/i, NUMBERED = /^\s*(?:q(?:uestion)?\s*)?\(?(\d{1,3})\s*[).:]\s*(\S.*)$/i, BOX = /^(\[\s?\]|[▢☐□❏])$/;
/** Questions typed or copied from a document: numbered lines, options under them, statements in a table (parted by tabs). Returns questions made for survey s. */
export function readQuestions(text, s) {
  const out = [], lines = text.replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/ +$/, '')); let q = null, grid = null, blank = true;
  const start = words => { let w = words.trim(); const must = /\*\s*$/.test(w) || /\((required|must)\)/i.test(w); w = w.replace(/\s*\*\s*$/, '').replace(/\s*\((required|must)\)/i, ''); const range = /\(?\b([01])\s*(?:-|–|to)\s*([2-9]|10)\b\)?\s*$/.exec(w), many = /\b(all that apply|more than one|several|tick all|select all)\b/i.test(w); q = { kind: 'text', text: w, must, opts: [], many, range: range ? [+range[1], +range[2]] : null, sign: '' }; if (range) q.text = w.slice(0, range.index).trim() || w; out.push(q); };
  for (const raw of lines) {
    if (!raw.trim()) { blank = true; grid = null; continue; } const cells = raw.split('\t').map(c => c.trim());
    if (cells.length > 2 || (grid && cells.length > 1)) { const heads = cells.slice(cells.findIndex((c, i) => i > 0 && c && c.length < 26 && !/^(statements?|items?|questions?|variables?)$/i.test(c))), words = heads.map(c => SHORT[c.toLowerCase().replace(/[.\s]/g, '')] ?? c); if (!grid && heads.length > 1 && heads.every(Boolean) && heads.every(c => c.length < 26) && !NUMBERED.test(raw)) { q = { kind: 'grid', text: cells.slice(0, cells.length - heads.length).filter(c => c && !/^(s\/?n|no\.?|#|statements?|items?|questions?)$/i.test(c)).join(' ') || (out.at(-1)?.kind === 'text' && !out.at(-1).opts.length && (!blank || /\b(boxe?s?|table|statements?|agree|tick|mark|rate|following|below|each)\b/i.test(out.at(-1).text)) ? out.pop().text : ''), opts: words, rows: [], must: false }; grid = q; out.push(q); blank = false; continue; } if (grid) { const word = cells.filter(c => c && !/^\d{1,3}[.)]?$/.test(c)).sort((a, b) => b.length - a.length)[0]; if (word) grid.rows.push(word); continue; } }
    grid = null; const line = cells.filter(Boolean).join(' '), number = NUMBERED.exec(line), opt = OPTION.exec(raw.replace(/\t/g, ' ')), inside = /^\s/.test(raw);
    const plainOption = opt && (opt[2] || /[a-z]/i.test(opt[1] ?? '') || inside);
    if (plainOption && q && q.kind !== 'grid') { q.opts.push(opt[3].trim()); if (opt[2] && BOX.test(opt[2])) q.many = true; q.sign ||= opt[2] ?? ''; blank = false; continue; }
    if (number) { start(number[2]); blank = false; continue; }
    if (/^(section|part)\s+([a-z]|\d{1,2}|[ivx]+)\b/i.test(line) || /^#+\s/.test(line)) { out.push({ kind: 'head', text: line.replace(/^#+\s*/, ''), opts: [] }); q = null; blank = false; continue; }
    if (!blank && q && q.kind !== 'grid' && !/\?\s*\*?$/.test(line) && !/_{3,}/.test(line) && line.length < 90 && q.sign !== '·') { if (/\s{0,}[/|]\s{0,}/.test(line) && !q.opts.length) q.opts.push(...line.split(/\s*[/|]\s*/)); else q.opts.push(line); blank = false; continue; }
    start(line); blank = false;
  }
  return out.slice(0, QUESTIONS).map(x => {
    let words = x.text.replace(/[_.…]{3,}\s*$/, '').trim(); const own = (kind, more) => newQuestion(s, kind, { text: words.slice(0, 600), must: !!x.must, ...more }), opts = l => l.map(o => ({ id: 'o' + nextId(s), text: o.replace(/[_.…]{3,}\s*$/, '').trim().slice(0, 300) })).filter(o => o.text);
    if (x.kind === 'head') return newQuestion(s, 'head', { text: words }); if (x.kind === 'grid') return own('grid', { opts: opts(x.opts.slice(0, 10)), rows: opts(x.rows.slice(0, ROWS)), down: startsHigh(x.opts[0]) }); if (x.range && !x.opts.length) return own('scale', { low: x.range[0], high: x.range[1] });
    const yes = /\(?\s*yes\s*(?:\/|or)\s*no\s*\)?\s*$/i.exec(words); if (yes && !x.opts.length) { words = words.slice(0, yes.index).trim() || words; return own('one', { opts: opts(YES) }); }
    if (x.opts.length > 1) { const other = x.opts.findIndex(o => /^others?\b/i.test(o) && /specify|please|_{2,}|\.{3,}|:$|^others?$/i.test(o)), l = x.opts.filter((_, i) => i !== other); return own(x.many ? 'many' : 'one', { opts: opts(l.slice(0, OPTS)), other: other >= 0 }); }
    if (/^(age|weight|height|number|how (many|old|much|long|far)|income|salary)\b/i.test(words)) return own('number'); if (/\b(date|birthday)\b.{0,20}$/i.test(words)) return own('date'); return own('text');
  }).filter(q => q.text || q.kind === 'grid');
}
/** What still needs work before a survey can be used: [{ q, k }]. */
export function problems(s) { const out = []; if (!s.qs.some(q => q.kind !== 'head')) return [{ q: null, k: 'none' }]; for (const q of s.qs) { if (!q.text.trim() && q.kind !== 'grid') out.push({ q, k: 'noText' }); if (['one', 'many'].includes(q.kind) && q.opts.length + q.other < 2) out.push({ q, k: 'fewOpts' }); if (q.kind === 'grid' && (q.opts.length < 2 || !q.rows.length)) out.push({ q, k: 'fewOpts' }); if (q.opts && new Set(q.opts.map(o => flat(o.text))).size < q.opts.length) out.push({ q, k: 'twice' }); } return out; }

/* ---------- tables ---------- */
/** All answers as a table. how: 'words' or 'codes' (numbers for other programs). */
export function toTable(s, answers, how, words) {
  const cols = [{ name: words.no, get: (x, i) => i + 1 }, { name: words.when, get: x => x.at.replace('T', ' ') }]; let n = 0;
  for (const q of s.qs) { if (q.kind === 'head') continue; n++; const name = how === 'codes' ? `Q${n}` : q.text || `Q${n}`, at = (l, id) => (isEmpty(id) ? '' : id[0] === '~' ? l.length + 1 : l.findIndex(o => o.id === id) + 1 || ''); if (q.kind === 'grid') q.rows.forEach((r, i) => cols.push({ name: how === 'codes' ? `${name}_${i + 1}` : q.text ? `${q.text}: ${r.text}` : r.text, get: x => { const v = x.a[q.id]?.[r.id] ?? ''; return how === 'codes' ? pointOf(q, r, placeOf(q, x, r)) ?? '' : q.opts.find(o => o.id === v)?.text ?? ''; } })); else if (how === 'codes' && q.kind === 'many') [...q.opts, ...(q.other ? [{ id: '~' }] : [])].forEach((o, i) => cols.push({ name: `${name}_${i + 1}`, get: x => (isEmpty(x.a[q.id]) ? '' : x.a[q.id].some(v => (v[0] === '~' ? '~' : v) === o.id) ? 1 : 0) })); else cols.push({ name, get: x => { const v = x.a[q.id]; if (isEmpty(v)) return ''; if (how === 'codes' && q.kind === 'one') return at(q.opts, v); return typeof v === 'number' ? v : showCell(q, v); } }); }
  return [cols.map(c => c.name), ...answers.map((x, i) => cols.map(c => c.get(x, i)))];
}
/** What the codes mean, for the second sheet. */
export function codeBook(s, words) { const out = [[words.code, words.question, words.value, words.meaning]]; let n = 0; for (const q of s.qs) { if (q.kind === 'head') continue; n++; if (q.kind === 'grid') q.rows.forEach((r, i) => q.opts.forEach((o, k) => out.push([i || k ? (k ? '' : `Q${n}_${i + 1}`) : `Q${n}_1`, k ? '' : `${q.text ? q.text + ': ' : ''}${r.text}`, pointOf(q, r, k), o.text]))); else if (q.kind === 'many') [...q.opts, ...(q.other ? [{ text: words.other }] : [])].forEach((o, i) => out.push([`Q${n}_${i + 1}`, i ? '' : q.text, 1, o.text])); else if (q.kind === 'one') [...q.opts, ...(q.other ? [{ text: words.other }] : [])].forEach((o, i) => out.push([i ? '' : `Q${n}`, i ? '' : q.text, i + 1, o.text])); else out.push([`Q${n}`, q.text, '', q.kind === 'scale' ? `${q.low}–${q.high}` : q.unit ?? '']); } return out; }
/** Are the days of a column written month first, as in the USA? */
const monthFirst = l => { const p = l.map(v => /^(\d\d?)[/.-](\d\d?)[/.-]\d{4}/.exec(String(v ?? '').trim())).filter(Boolean); return p.some(m => +m[2] > 12) && !p.some(m => +m[1] > 12); };
const STAMP = /^(timestamp|date|time|submitted|submission date|start time|completion time|when)$/i, COUNTER = /^(no\.?|s\/?n|#|id|number)$/i;
/** Rows of a table as answers to survey s. The heading must hold the questions (or Q1, Q2 …). Returns { answers: [a and at], known: columns understood, unknown: headings, bad: [{ row, name, value }] }. */
export function readAnswers(s, rows) {
  const head = (rows[0] ?? []).map(c => String(c ?? '').trim()), slots = []; let n = 0; for (const q of s.qs) { if (q.kind === 'head') continue; n++; if (q.kind === 'grid') q.rows.forEach((r, i) => slots.push({ q, r, names: [`${q.text}: ${r.text}`, `${q.text} [${r.text}]`, r.text, `Q${n}_${i + 1}`] })); else { slots.push({ q, names: [q.text, `Q${n}`] }); if (q.kind === 'many') q.opts.forEach((o, i) => slots.push({ q, o, names: [`Q${n}_${i + 1}`] })); } }
  const free = new Set(slots), cols = head.map(h => { const k = flat(h); if (!k) return null; const x = [...free].find(y => y.names.some(v => flat(v) === k)); if (x) free.delete(x); return x ?? null; }), when = head.findIndex((h, i) => !cols[i] && STAMP.test(h)), bad = [], answers = [], us = head.map((_, c) => monthFirst(rows.slice(1).map(r => r[c])));
  rows.slice(1).forEach((r, i) => { if (!r.some((v, c) => cols[c] && !isEmpty(v) && String(v).trim())) return; const a = {}; cols.forEach((x, c) => { if (!x) return; const raw = r[c]; if (x.o) { if (['1', 'yes', 'true', 'x'].includes(flat(raw))) (a[x.q.id] ??= []).push(x.o.id); return; } const v = x.r ? findOption(x.q.opts, raw) ?? (isEmpty(raw) || !String(raw).trim() ? null : undefined) : readCell(x.q, raw, us[c]); if (v === undefined) { bad.push({ row: i + 2, name: head[c], value: String(raw).slice(0, 60) }); return; } if (v === null) return; if (x.r) (a[x.q.id] ??= {})[x.r.id] = v; else a[x.q.id] = v; }); answers.push({ a, at: when >= 0 ? toDate(r[when], us[when]) ?? '' : '' }); });
  return { answers, known: cols.filter(Boolean).length, unknown: head.filter((h, i) => h && !cols[i] && i !== when && !COUNTER.test(h)), bad };
}
/** Makes a survey out of any table: guesses what kind of question each column is. */
export function surveyFrom(rows, id, name) {
  const s = newSurvey(id, { name }), head = (rows[0] ?? []).map(c => String(c ?? '').trim()), body = rows.slice(1).filter(r => r.some(v => !isEmpty(v))), taken = new Map(); head.forEach((h, c) => {
    const vals = body.map(r => String(r[c] ?? '').trim()).filter(Boolean); if (!h && !vals.length) return; if (STAMP.test(h) || (COUNTER.test(h) && new Set(vals).size === vals.length)) return; if (s.qs.length >= QUESTIONS) return;
    let text = h || `Column ${c + 1}`; const no = (taken.get(text) ?? 0) + 1; taken.set(text, no); if (no > 1) text = `${text} (${no})`; const nums = vals.map(toNumber), kinds = new Map(vals.map(v => [flat(v), v])), few = kinds.size <= Math.max(6, Math.min(15, vals.length / 4)), opts = l => l.map(x => ({ id: 'o' + nextId(s), text: x.slice(0, 300) }));
    if (vals.length && nums.every(v => v !== null)) { const whole2 = nums.every(Number.isInteger), lo = Math.min(...nums), hi = Math.max(...nums); s.qs.push(whole2 && lo >= 0 && hi <= 10 && hi > 1 && kinds.size <= 11 && kinds.size > 1 && !/\b(how many|number of|age|children|hours|years|times)\b/i.test(h) ? newQuestion(s, 'scale', { text, low: Math.min(1, lo), high: hi <= 5 ? 5 : hi <= 7 ? 7 : 10 }) : newQuestion(s, 'number', { text })); return; }
    if (vals.length > 1 && vals.every(toDate)) { s.qs.push(newQuestion(s, 'date', { text })); return; }
    for (const mark of [/\s*;\s*/, /\s*,\s*/]) { const parts = vals.flatMap(v => v.split(mark)).filter(Boolean), set = new Map(parts.map(v => [flat(v), v])); if (vals.some(v => mark.test(v)) && set.size <= 25 && parts.length > set.size * 1.6 && set.size < kinds.size + 6 && kinds.size > 2 && parts.every(v => v.length < 60)) { s.qs.push(newQuestion(s, 'many', { text, opts: opts(inOrder([...set.values()])) })); return; } }
    if (vals.length && few && (kinds.size < vals.length || kinds.size === 1) && vals.every(v => v.length < 80)) { s.qs.push(newQuestion(s, 'one', { text, opts: opts(inOrder([...kinds.values()])) })); return; } s.qs.push(newQuestion(s, 'text', { text }));
  }); return s;
}
/** "Strongly agree" first means that the first answer gets the most points. */
export const startsHigh = word => /^(strongly agree|agree|always|very|excellent|high|yes)\b/i.test(word ?? '') && !/^very (low|poor|bad|dis|un|rare|seldom)/i.test(word);
const SCALES = ['strongly agree|agree|neutral|disagree|strongly disagree', 'strongly agree|agree|undecided|disagree|strongly disagree', 'very satisfied|satisfied|neutral|dissatisfied|very dissatisfied', 'always|often|sometimes|rarely|never', 'very good|good|fair|poor|very poor', 'excellent|very good|good|fair|poor', 'yes|no|not sure', 'male|female', 'high|medium|low'];
/** Agreement and frequency words in their usual order; ages by number; everything else by the alphabet. */
function inOrder(l) { const k = l.map(flat); for (const s of SCALES) { const w = s.split('|'); if (k.every(x => w.includes(x))) return [...l].sort((a, b) => w.indexOf(flat(a)) - w.indexOf(flat(b))); } return [...l].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); }

/* ---------- answers sent as a message ---------- */
/** The answers as one long word that survives messengers. It is also written into the form that is sent around, so it must stay self-contained. */
export function packAnswer(list2) { const b = new TextEncoder().encode(JSON.stringify(list2)); let s = '', h = 7; for (const x of b) { s += String.fromCharCode(x); h = (h * 31 + x) % 1679616; } return `SBS1.${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.${h.toString(36).padStart(4, '0')}`; }
/** All answers found in pasted messages. Returns { list: [[survey, id, at, a]], broken }. */
export function unpackAnswers(text) { const list2 = []; let broken = 0; for (const m of text.matchAll(/SBS1\.([\w-]+)(?:\.([a-z0-9]{4}))?/g)) { try { const raw = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), b = Uint8Array.from(raw, c => c.charCodeAt(0)); let h = 7; for (const x of b) h = (h * 31 + x) % 1679616; if (h.toString(36).padStart(4, '0') !== m[2]) throw new Error('cut'); list2.push(JSON.parse(new TextDecoder().decode(b))); } catch { broken++; } } return { list: list2, broken }; }

/* ---------- counting ---------- */
/** Where groups of a number question start: "18, 25, 35" is under 18, 18–24, 25–34, 35 and over. */
export function groupsOf(q) { const l = [...new Set((q.cuts ?? '').split(/[,;\s]+/).map(toNumber).filter(v => v !== null))].sort((a, b) => a - b).slice(0, 12); if (!l.length) return []; const w = l.every(Number.isInteger); return [{ id: 'g0', to: l[0], text: `< ${l[0]}` }, ...l.map((v, i) => ({ id: 'g' + (i + 1), from: v, to: l[i + 1] ?? Infinity, text: i === l.length - 1 ? `${v}+` : `${v}–${w ? l[i + 1] - 1 : l[i + 1]}` }))]; }
/** Points for the option at place i of a statement, or null. */
const pointOf = (q, r, i) => (i < 0 ? null : q.down !== !!r.back ? q.opts.length - i : i + 1), placeOf = (q, x, r) => q.opts.findIndex(o => o.id === x.a[q.id]?.[r.id]);
/** Everything that can be compared. A number has get(answer) → number | null, a group has cats and pick(answer) → id | null. */
export function variables(s, words) {
  const out = []; let n = 0; for (const q of s.qs) {
    if (q.kind === 'head') continue; n++; const name = `${n}. ${q.text}`, v = x => x.a[q.id];
    if (q.kind === 'one') out.push({ id: q.id, name, q, cats: [...q.opts, ...(q.other ? [{ id: '~', text: words.other }] : [])], pick: x => (isEmpty(v(x)) ? null : v(x)[0] === '~' ? '~' : v(x)) });
    if (q.kind === 'many') for (const o of [...q.opts, ...(q.other ? [{ id: '~', text: words.other }] : [])]) out.push({ id: `${q.id}#${o.id}`, name: `${name}: ${o.text}`, q, cats: [{ id: 'y', text: words.yes }, { id: 'n', text: words.no }], pick: x => (isEmpty(v(x)) ? null : v(x).some(y => (y[0] === '~' ? '~' : y) === o.id) ? 'y' : 'n') });
    if (q.kind === 'scale') out.push({ id: q.id, name, q, order: true, get: x => (typeof v(x) === 'number' ? v(x) : null), cats: Array.from({ length: q.high - q.low + 1 }, (_, i) => ({ id: String(q.low + i), text: String(q.low + i) })), pick: x => (typeof v(x) === 'number' ? String(v(x)) : null) });
    if (q.kind === 'number') { const g = groupsOf(q); out.push({ id: q.id, name, q, get: x => (typeof v(x) === 'number' ? v(x) : null), ...(g.length && { cats: g, pick: x => { const y = v(x); return typeof y === 'number' ? g.find((z, i) => y < z.to && (i === 0 || y >= z.from)).id : null; } }) }); }
    if (q.kind === 'grid') { const point = (x, r) => pointOf(q, r, placeOf(q, x, r)); if (q.rows.length > 1) out.push({ id: q.id, name: `${name} (${words.score})`, q, get: x => { const l = q.rows.map(r => point(x, r)); return l.some(y => y === null) ? null : l.reduce((a, b) => a + b, 0) / l.length; } }); q.rows.forEach((r, i) => out.push({ id: `${q.id}.${r.id}`, name: `${n}.${i + 1} ${r.text}`, q, r, order: true, get: x => point(x, r), cats: q.opts, pick: x => q.opts.find(o => o.id === v(x)?.[r.id])?.id ?? null })); }
  } return out;
}
/** Only the answers where variable v has the value o. */
export const only = (answers, v, o) => (v && o ? answers.filter(x => v.pick(x) === o) : answers);
const STOP = new Set('the a an and or of to in is it i we you they he she that this for on with was were be are as at by not no my our your their have has had so but if from very more can will there which would should all them me us'.split(' '));
/** Results of one question. */
export function resultOf(s, q, answers) {
  const could = answers.filter(x => asked(s, q, x.a)), l = could.map(x => x.a[q.id]).filter(v => !isEmpty(v)), n = l.length, base = { q, n, miss: could.length - n, skipped: answers.length - could.length }, share = c => (n ? c / n : 0);
  if (q.kind === 'one' || q.kind === 'many') { const count = new Map(), others = []; for (const v of l) for (const x of Array.isArray(v) ? v : [v]) { const k = x[0] === '~' ? '~' : x; if (k === '~') others.push(x.slice(1)); count.set(k, (count.get(k) ?? 0) + 1); } return { ...base, rows: [...q.opts, ...(q.other ? [{ id: '~', text: '' }] : [])].map(o => ({ id: o.id, text: o.text, n: count.get(o.id) ?? 0, share: share(count.get(o.id) ?? 0) })), others }; }
  if (q.kind === 'scale') return { ...base, rows: Array.from({ length: q.high - q.low + 1 }, (_, i) => { const v = q.low + i, c = l.filter(x => x === v).length; return { id: String(v), text: String(v), n: c, share: share(c) }; }), stats: describe(l) };
  if (q.kind === 'number') { const g = groupsOf(q), st = describe(l), rows = g.length ? g.map(z => ({ text: z.text, n: l.filter(y => y < z.to && y >= (z.from ?? -Infinity)).length })) : bins(l, st); return { ...base, stats: st, rows: rows.map(r => ({ ...r, share: share(r.n) })) }; }
  if (q.kind === 'grid') return { ...base, rows: q.rows.map(r => { const p = l.map(v => q.opts.findIndex(o => o.id === v[r.id])).filter(i => i >= 0), st = describe(p.map(i => pointOf(q, r, i))); return { id: r.id, text: r.text, back: !!r.back, n: p.length, counts: q.opts.map((_, i) => p.filter(x => x === i).length), mean: st.mean ?? null, sd: st.sd ?? null }; }) };
  if (q.kind === 'date') { const st = [...l].sort(); return { ...base, first: st[0], last: st.at(-1), list: st }; } const words = new Map(); for (const v of l) for (const w of new Set(v.toLowerCase().match(/[\p{L}\p{M}'’]{2,}/gu) ?? [])) if (!STOP.has(w)) words.set(w, (words.get(w) ?? 0) + 1); return { ...base, list: l, words: [...words].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12) };
}
function bins(l, st) { if (!l.length) return []; const w = l.every(Number.isInteger), span = st.max - st.min; if (w && span <= 12) return Array.from({ length: span + 1 }, (_, i) => ({ text: String(st.min + i), n: l.filter(v => v === st.min + i).length })); const raw = span / 8 || 1, p = 10 ** Math.floor(Math.log10(raw)); let step = [1, 2, 5, 10].map(k => k * p).find(x => x >= raw - 1e-9); if (w) step = Math.max(1, Math.round(step)); const from = Math.floor(st.min / step + 1e-9), out = []; for (let k = from; k * step <= st.max + 1e-9 * step && out.length < 20; k++) { const a = Number((k * step).toPrecision(12)), b = Number(((k + 1) * step).toPrecision(12)); out.push({ text: w && step === 1 ? String(a) : `${a}–${w ? b - 1 : b}`, n: l.filter(v => v >= a && v < b).length }); } return out; }

/* ---------- comparing ---------- */
/** Chooses the right test for two variables and does it. kind: groups2, groups, table, line, or few (with why). */
export function compare(a, b, answers) {
  if (a.id === b.id) return { kind: 'few', why: 'same' }; const numA = !!a.get, numB = !!b.get;
  if (numA && numB) { const l = answers.map(x => [a.get(x), b.get(x)]).filter(p => p[0] !== null && p[1] !== null); if (l.length < 4) return { kind: 'few', why: 'few', n: l.length }; const x = l.map(p => p[0]), y = l.map(p => p[1]), r = pearson(x, y); if (!r) return { kind: 'few', why: 'equal', n: l.length }; return { kind: 'line', a, b, n: l.length, points: l, r, order: spearman(x, y) }; }
  if (numA || numB) { const [num, cat] = numA ? [a, b] : [b, a], every = cat.cats.map(c => ({ ...c, l: answers.filter(x => cat.pick(x) === c.id).map(num.get).filter(v => v !== null) })), groups = every.filter(g => g.l.length > 1).map(g => ({ id: g.id, text: g.text, l: g.l, ...describe(g.l) })), left = every.filter(g => g.l.length === 1).map(g => g.text), base = { num, cat, groups, left, n: groups.reduce((n, g) => n + g.n, 0) }; if (groups.length < 2) return { kind: 'few', why: 'groups', n: base.n }; if (groups.length === 2) return { kind: 'groups2', ...base, t: welch(groups[0].l, groups[1].l), order: mannWhitney(groups[0].l, groups[1].l) }; const l = groups.map(g => g.l), pairs = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const t = welch(l[i], l[j]); pairs.push({ i, j, diff: t.diff, p: t.p }); } holm(pairs.map(p => p.p)).forEach((p, i) => { pairs[i].p = p; }); return { kind: 'groups', ...base, f: anova(l), order: kruskal(l), pairs }; }
  [a, b] = [b, a];      // the second question makes the groups
  const rows = a.cats.map(c => ({ ...c, l: b.cats.map(d => answers.filter(x => a.pick(x) === c.id && b.pick(x) === d.id).length) })).filter(r => r.l.some(Boolean)), keep = b.cats.map((_, j) => rows.some(r => r.l[j])), cols = b.cats.filter((_, j) => keep[j]), table = rows.map(r => r.l.filter((_, j) => keep[j])), n = table.flat().reduce((x, y) => x + y, 0); if (table.length < 2 || cols.length < 2) return { kind: 'few', why: 'groups', n }; const chi = chiSquare(table); return { kind: 'table', a, b, n, rows: rows.map((r, i) => ({ id: r.id, text: r.text, l: table[i], n: table[i].reduce((x, y) => x + y, 0) })), cols: cols.map((c, j) => ({ id: c.id, text: c.text, n: table.reduce((x, r) => x + r[j], 0) })), chi, ...(table.length === 2 && cols.length === 2 && { exact: fisher(table) }) };
}
/** The same people asked twice: two number questions. */
export function change(a, b, answers) { const l = answers.map(x => [a.get(x), b.get(x)]).filter(p => p[0] !== null && p[1] !== null); if (a.id === b.id) return { kind: 'few', why: 'same' }; if (l.length < 3) return { kind: 'few', why: 'few', n: l.length }; const x = l.map(p => p[0]), y = l.map(p => p[1]); return { kind: 'twice', a, b, n: l.length, before: describe(x), after: describe(y), t: paired(y, x), order: wilcoxon(y, x) }; }
/** Do the statements of a table belong together? */
export function reliability(q, answers) { const rows = answers.map(x => q.rows.map(r => pointOf(q, r, placeOf(q, x, r)))).filter(l => l.every(v => v !== null)), c = cronbach(rows); return c && rows.length > 2 ? { kind: 'alpha', q, ...c } : { kind: 'few', why: 'few', n: rows.length }; }
/** Which statement should be turned round: those that go against the sum of the others. */
export function against(q, answers) { const rows = answers.map(x => q.rows.map(r => pointOf(q, r, placeOf(q, x, r)))).filter(l => l.every(v => v !== null)); if (rows.length < 5 || q.rows.length < 3) return []; return q.rows.filter((_, j) => { const r = pearson(rows.map(l => l[j]), rows.map(l => l.reduce((a, v, i) => a + (i === j ? 0 : v), 0))); return r && r.r < -0.15; }); }
