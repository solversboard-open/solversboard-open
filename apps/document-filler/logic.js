// Words in {brackets}, conditions, lists and checks. No browser features, so everything here can be tested in Node.
import { readList, looksLikeHeading } from './people.js';

export const MOST = 2000;
export const SHOWS = ['', 'upper', 'lower', 'title', 'first', 'last', 'money', 'say', 'day', 'mdy'];
export const FROMS = ['col', 'same', 'today', 'number', 'empty'];
export const ALIGNS = ['center', 'right'];
export const HEADS = ['none', 'made', 'paper'];
export const TALL = [36, 50, 70];
/** "First_Name" and "first name" are the same word. */
export const keyOf = s => String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const near = s => s.replace(/ /g, '');

/* ---------- words in a text ---------- */
const CURLY = /\{([^{}\n\t]{1,80})\}|<<([^<>\n\t]{1,60})>>/g, SQUARE = /\{([^{}\n\t]{1,80})\}|<<([^<>\n\t]{1,60})>>|\[([^[\]\n\t]{1,60})\]/g;
export const tokens = (s, square) => [...s.matchAll(square ? SQUARE : CURLY)].map(m => ({ at: m.index, end: m.index + m[0].length, all: m[0], ...readTag(m[1] ?? m[2] ?? m[3]) }));
const OPS = { '=': '=', is: '=', '!=': '!=', '≠': '!=', 'is not': '!=', '>': '>', '<': '<', '>=': '>=', '≥': '>=', '<=': '<=', '≤': '<=', has: 'has' };
/** What stands inside the brackets: { if: {...} } | { else } | { stop } | { word }. */
export function readTag(s) {
  s = s.replace(/\u00a0/g, ' ').trim(); if (/^(else|otherwise)$/i.test(s)) return { else: true }; if (/^(end|end ?if)$/i.test(s)) return { stop: true }; const m = /^if\s+(.+)$/i.exec(s); if (!m) return { word: keyOf(s), name: s };
  let c = m[1], not = false; if (/^not\s+/i.test(c)) { not = true; c = c.replace(/^not\s+/i, ''); } const o = /^(.+?)\s*(>=|<=|!=|≠|≥|≤|=|>|<)\s*(.*)$/.exec(c) ?? /^(.+?)\s+(is not|is|has)\s+(.+)$/i.exec(c); return { if: o ? { word: keyOf(o[1]), name: o[1].trim(), op: OPS[o[2].toLowerCase()], to: o[3].trim().replace(/^["'“”‘’](.*)["'“”‘’]$/, '$1'), not } : { word: keyOf(c), name: c.trim(), op: '', to: '', not } };
}
/** A number in words people use: "₦45,000.50" -> 45000.5; null when there is none or more is written. */
export function toNumber(s) { const m = /^[^\d\-−.]{0,3}\s*([-−]?[^\d\-−.\s]?\d[\d, \u00a0\u202f']*(?:\.\d+)?|\.\d+)\s*[^\d]{0,4}$/.exec(String(s).trim()); if (!m) return null; const n = Number(m[1].replace(/−/g, '-').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : null; }
export function holds(c, value) {
  const v = String(value ?? '').trim(), a = toNumber(v), b = toNumber(c.to), both = a !== null && b !== null, same = both ? a === b : v.toLowerCase() === c.to.toLowerCase(); let r;
  if (!c.op) r = v !== '' && !/^(no|false|0+([.,]0+)?|-|none|nil)$/i.test(v); else if (c.op === '=') r = same; else if (c.op === '!=') r = !same; else if (c.op === 'has') r = v.toLowerCase().includes(c.to.toLowerCase()); else r = both && (c.op === '>' ? a > b : c.op === '<' ? a < b : c.op === '>=' ? a >= b : a <= b); return c.not ? !r : r;
}
/** Keeps track of {if} ... {else} ... {end}. */
export class Gate {
  constructor(test) { this.test = test; this.stack = []; this.odd = 0; }
  get open() { return this.stack.every(Boolean); }
  take(k) { if (k.if) this.stack.push(this.open ? this.test(k.if) : false); else if (k.else) { if (this.stack.length) { const own = this.stack.pop(), out = this.open; this.stack.push(out && !own); } else this.odd++; } else if (this.stack.length) this.stack.pop(); else this.odd++; }
}
const SOLID = /[^\s,;.\-–—|/()]/, CLOSES = /^[ \u00a0]*([,.;:!?)]|$)/;
/** Fills one stretch of text. x: { gate, value(word, name), square, line: { touched, full } }. Gives [{ text, f: filled }]. A word without a value is kept as it stands, with miss: true. */
export function fillText(s, x) {
  const out = []; let at = 0, cut = !!x.line.cut; const plain = t => { if (cut) { const last = out.at(-1)?.text ?? x.line.last ?? ''; if (!last || /\s$/.test(last)) t = t.replace(/^[ \u00a0]/, ''); if (CLOSES.test(t) && t.trim()) { const p = out.at(-1); if (p) p.text = p.text.replace(/[ \u00a0]$/, ''); } } if (!t) return; cut = false; if (!x.gate.open) { x.line.touched = true; return; } if (SOLID.test(t)) x.line.full = true; out.push({ text: t }); };
  for (const k of tokens(s, x.square)) {
    plain(s.slice(at, k.at)); at = k.end; if (!('word' in k)) { x.gate.take(k); x.line.touched = true; cut = true; continue; } if (!x.gate.open) { x.line.touched = true; continue; }
    const v = x.value(k.word, k.name); if (v === null) { x.line.full = true; out.push({ text: k.all, f: true, miss: true }); } else if (typeof v === 'object') { x.line.full = true; out.push(v); } else if (v === '') { x.line.touched = true; cut = true; } else { x.line.full = true; cut = false; out.push({ text: v, f: true }); }
  }
  plain(s.slice(at)); x.line.cut = cut; if (out.length) x.line.last = out.at(-1).text; return out.filter(p => p.text !== '' || p.img);
}
/** Words split over several pieces ({na + me}) move into the first of them. list: strings; a break between two is '\n'. Gives the new strings. */
export function joinWords(list, square) {
  const all = list.join(''), out = list.map(() => ''), start = []; let n = 0; for (const s of list) { start.push(n); n += s.length; } const holder = new Map(); for (const k of tokens(all, square)) for (let i = k.at; i < k.end; i++) holder.set(i, k.at);
  let j = 0; const at = i => { while (j + 1 < start.length && start[j + 1] <= i) j++; return j; }, own = []; for (let i = 0; i < all.length; i++) own[i] = at(i); for (let i = 0; i < all.length; i++) out[own[holder.get(i) ?? i]] += all[i]; return out;
}

/* ---------- blocks (see docs.js) ---------- */
const joinPieces = (c, square) => { const s = joinWords(c.map(p => (p.br || p.img ? '\n' : p.text)), square); return c.map((p, i) => (p.br || p.img ? p : { ...p, text: s[i] })).filter(p => p.br || p.img || p.text); };
export const prepare = (blocks, square) => blocks.map(b => (b.t === 'table' ? { ...b, rows: b.rows.map(r => r.map(c => joinPieces(c, square))) } : b.c ? { ...b, c: joinPieces(b.c, square) } : b));
/** One line-broken list of pieces, filled in. Lines that only had words without a value are left out. */
function fillPieces(c, x) {
  const lines = [{ out: [], touched: !x.gate.open, full: false }];
  for (const p of c) { const line = lines.at(-1); if (p.br) { if (!x.gate.open) { line.touched = true; continue; } lines.push({ out: [], touched: false, full: false }); continue; } if (p.img) { if (x.gate.open) { line.full = true; line.out.push(p); } else line.touched = true; continue; } x.line = line; for (const q of fillText(p.text, x)) { if (q.img) { line.out.push(q); continue; } q.text.split('\n').forEach((s, i) => { if (i) line.out.push({ br: true }); if (s) line.out.push({ ...p, ...q, text: s }); }); } }
  const kept = lines.filter(l => !l.touched || l.full); return { c: kept.flatMap((l, i) => [...(i ? [{ br: true }] : []), ...l.out]), gone: !kept.length, touched: lines.some(l => l.touched), full: lines.some(l => l.full) };
}
export function fillBlocks(blocks, x) {
  const out = [], blank = b => b.t === 'p' && !b.c.length; let cut = false;                       // a line that is left out takes one of the empty lines around it along
  for (const b of blocks) {
    if (b.t === 'table') { const rows = []; for (const r of b.rows) { const cells = r.map(c => fillPieces(c, x)); if (cells.some(c => c.touched) && !cells.some(c => c.full)) continue; rows.push(cells.map(c => c.c)); } if (rows.length) out.push({ ...b, rows }); continue; }
    if (!b.c) { if (x.gate.open) out.push(b); continue; } const r = fillPieces(b.c, x); if (r.gone) { cut = true; continue; } const next = { ...b, c: r.c }; if (cut && blank(next) && (!out.length || blank(out.at(-1)))) continue; cut = false; out.push(next);
  } return out;
}
export const textsOf = blocks => blocks.flatMap(b => (b.t === 'table' ? b.rows.flat() : [b.c ?? []])).map(c => c.map(p => (p.br || p.img ? '\n' : p.text)).join(''));
/** Every word used: [{ key, name, test: only used in conditions }]. */
export function wordsIn(texts, square) { const m = new Map(); for (const s of texts) for (const k of tokens(s, square)) { const w = k.if ?? ('word' in k ? k : null); if (!w || !w.word) continue; const o = m.get(w.word); if (!o) m.set(w.word, { key: w.word, name: w.name, test: !!k.if }); else if (!k.if) { if (o.test) o.name = w.name; o.test = false; } } return [...m.values()]; }
/** Leftover [brackets], and whether every {if} has its {end}. */
export function oddities(texts, square) { const g = new Gate(() => true); let ends = 0; for (const s of texts) for (const k of tokens(s, square)) if (!('word' in k)) g.take(k); ends = g.stack.length; return { open: ends, extra: g.odd, brackets: square ? [] : [...new Set(texts.flatMap(s => s.match(/\[[^[\]\n]{1,60}\]/g) ?? []))] }; }

/* ---------- how a value is shown ---------- */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export function inWords(n) { n = Math.floor(n); if (n < 20) return ONES[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''); if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + inWords(n % 100) : ''); for (const [u, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (n >= u) { const r = n % u; return inWords(n / u) + ' ' + w + (r ? (r < 100 ? ' and ' : ', ') + inWords(r) : ''); } return ''; }
const day = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t : null; };
/** A date from a list: 2027-05-20, 20/5/2027 or 5/20/2027 (as told), 20 May 2027. */
export function readDay(s, monthFirst = false) {
  s = String(s).trim().replace(/[ T]\d{1,2}:\d{2}(:\d{2})?$/, ''); let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s); if (m) return day(+m[1], +m[2], +m[3]); m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/.exec(s); if (m) { let [a, b] = [+m[1], +m[2]]; const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; if (monthFirst) [a, b] = [b, a]; return day(y, b, a) ?? day(y, a, b); }
  m = /^(\d{1,2})(?:st|nd|rd|th)?[ -]([A-Za-z]{3,9})\.?,?[ -](\d{4})$/.exec(s) ?? /^([A-Za-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/.exec(s); if (!m) return null; const [d, w] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]], i = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(w.slice(0, 3).toLowerCase()); return i < 0 ? null : day(+m[3], i + 1, +d);
}
export const longDay = (t, locale = 'en-GB') => t.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const cap = w => (w ? [...w][0].toUpperCase() + [...w].slice(1).join('') : ''), TITLES = /^(mr|mrs|ms|miss|dr|prof|chief|alhaji|alhaja|hajia|engr|barr|rev|pastor|sir|madam|mallam|mazi|otunba|deacon|deaconess|elder|bishop|imam)\.?$/i;
export function show(v, as, locale = 'en-GB') {
  v = String(v ?? '').trim(); if (!v || !as) return v; if (as === 'upper') return v.toUpperCase(); if (as === 'lower') return v.toLowerCase(); if (as === 'title') return v.toLowerCase().replace(/(^|[\s\-'’.(])(\p{L}[\p{L}\p{M}]*)/gu, (_, a, b) => a + cap(b));
  if (as === 'first' || as === 'last') { if (v.includes(',')) { const [l, f] = v.split(','); v = `${f.trim()} ${l.trim()}`; } const l = v.split(/\s+/), k = l.length > 1 ? l.findIndex(w => !TITLES.test(w)) : 0; return as === 'last' ? l.at(-1) : l[Math.max(0, k)]; }
  if (as === 'money') return /\d,\d/.test(v) ? v : v.replace(/\d+(\.\d+)?/, m => { const [a, b] = m.split('.'); return a.replace(/\B(?=(\d{3})+$)/g, ',') + (b && +b ? '.' + (b.length < 2 ? b + '0' : b.length > 2 ? Number('0.' + b).toFixed(2).slice(2) : b) : ''); });
  if (as === 'say') { const n = toNumber(v); if (n === null || Math.abs(n) >= 1e15) return v; const whole = Math.floor(Math.abs(n) + 1e-9), part = Math.round((Math.abs(n) - whole) * 100); return cap((n < 0 ? 'minus ' : '') + inWords(whole)) + (part ? ` and ${part}/100` : ''); }
  const t = readDay(v, as === 'mdy'); return t ? longDay(t, locale) : v;
}

/* ---------- lists ---------- */
export const newList = () => ({ cols: [], rows: [], head: true });
const cell = v => (v === null || v === undefined ? '' : v === true ? 'yes' : v === false ? 'no' : String(v).replace(/\r\n?/g, '\n').trim()), unique = names => { const used = new Set(); return names.map((n, i) => { const base = n.replace(/\s+/g, ' ').trim().slice(0, 60) || `column ${i + 1}`; let x = base; for (let k = 2; used.has(keyOf(x)); k++) x = `${base} ${k}`; used.add(keyOf(x)); return x; }); };
/** Rows from a file or pasted text. words: words of the letter, which help to notice headings. */
export function listFrom(rows, words = [], head) {
  let l = rows.map(r => r.map(cell)).filter(r => r.some(Boolean)); if (!l.length) return newList(); const w = Math.max(...l.map(r => r.length)); l = l.map(r => [...r, ...Array(w - r.length).fill('')]); const keep = Array.from({ length: w }, (_, i) => i).filter(i => l.some(r => r[i])); l = l.map(r => keep.map(i => r[i]));
  const known = new Set(words.map(near)), first = l[0], texty = first.every(c => c && c.length < 40 && toNumber(c) === null && !readDay(c) && !c.includes('@')) && new Set(first.map(keyOf)).size === first.length; head ??= l.length > 1 && (looksLikeHeading(l) || first.some(c => known.has(near(keyOf(c)))) || (texty && l.slice(1).some(r => r.some((c, i) => i && (toNumber(c) !== null || readDay(c) || c.includes('@')))))); const cols = unique(head ? first : first.map((_, i) => (i ? '' : 'Name'))); return { cols, rows: (head ? l.slice(1) : l).slice(0, MOST).map(v => ({ v })), head, more: Math.max(0, l.length - (head ? 1 : 0) - MOST) };
}
export const listFromText = (s, words) => listFrom(readList(s), words);
/** The first line changes between headings and a person. */
export function turnHead(list) { if (list.head) return { ...list, head: false, cols: unique(list.cols.map((_, i) => (i ? '' : 'Name'))), rows: [{ v: list.cols }, ...list.rows] }; if (!list.rows.length) return list; return { ...list, head: true, cols: unique(list.rows[0].v), rows: list.rows.slice(1) }; }
/** Adds rows of another list; columns with the same heading go together. */
export function addList(a, b) { if (!a.cols.length) return b; const cols = [...a.cols], keys = cols.map(keyOf), to = b.cols.map((c, i) => { let k = b.head || b.cols.length !== a.cols.length ? keys.indexOf(keyOf(c)) : i; if (k < 0) { k = cols.push(c) - 1; keys.push(keyOf(c)); } return k; }); return { ...a, cols: unique(cols), rows: [...a.rows, ...b.rows.map(r => { const v = Array(cols.length).fill(''); to.forEach((k, i) => { v[k] = r.v[i]; }); return { ...r, v }; })].slice(0, MOST).map(r => ({ ...r, v: [...r.v, ...Array(cols.length - r.v.length).fill('')] })) }; }
const NAMES = [/^(full )?names?$/, /name|nom|nombre|nome|jina|orúkọ|suna|aha/, /student|customer|client|member|tenant|guest|staff|employee|parent|company|business/], FIRST = /^(first|given|other) ?names?$/, LAST = /^(last|family|sur) ?names?$/;
/** Which column says who somebody is. */
export function nameCols(cols) { const k = cols.map(keyOf), f = k.findIndex(c => FIRST.test(c)), l = k.findIndex(c => LAST.test(c)), whole = k.findIndex(c => NAMES[0].test(c)); if (whole >= 0) return [whole]; if (f >= 0 && l >= 0) return [f, l]; for (const re of NAMES.slice(1)) { const i = k.findIndex(c => re.test(c)); if (i >= 0) return [i]; } return cols.length ? [0] : []; }
export const labelOf = (list, row, cols = nameCols(list.cols)) => cols.map(i => row.v[i]).filter(Boolean).join(' ').replace(/\s+/g, ' ');
export const chosen = d => d.list.rows.filter(r => !r.off);
export const colLike = (cols, re) => cols.findIndex(c => re.test(keyOf(c)));
export const PHONE = /phone|whats ?app|mobile|gsm|tel\b|telephone|number to call/;
export const MAIL = /e ?mail/;

/* ---------- where the words come from ---------- */
const MONEY = /\b(amount|balance|price|total|fees?|paid|owed|owing|salary|rent|cost|due|debt|payment|deposit|sum)\b/;
/** What is used for a word: { from, col, text, as, none }, with guesses where nothing was chosen. */
export function sourceOf(d, key) {
  const s = d.words[key] ?? {}, cols = d.list.cols, keys = cols.map(keyOf), out = { from: 'same', col: -1, text: s.text ?? '', as: s.as, none: s.none ?? '' }; let as = '';
  if (s.from === 'col' && s.col !== undefined && keys.includes(keyOf(s.col))) { out.from = 'col'; out.col = keys.indexOf(keyOf(s.col)); } else if (s.from && s.from !== 'col') out.from = s.from;
  else { let i = keys.indexOf(key); if (i < 0) i = keys.findIndex(k => near(k) === near(key)); const name = nameCols(cols); if (i < 0 && FIRST.test(key) && name.length === 1) { i = name[0]; as = 'first'; } else if (i < 0 && LAST.test(key) && name.length === 1) { i = name[0]; as = 'last'; } else if (i < 0 && /^(full )?name$/.test(key)) { if (name.length === 2) return { ...out, from: 'both', as: s.as ?? '' }; if (name.length) i = name[0]; } if (i >= 0) { out.from = 'col'; out.col = i; } else if (key === 'today' || key === 'date' || key === 'todays date') out.from = 'today'; }
  if (out.as === undefined && out.from === 'col') { const l = d.list.rows.slice(0, 50).map(r => r.v[out.col]).filter(Boolean); if (as) out.as = as; else if (l.length && l.every(v => /^\d{4}-\d{2}-\d{2}$/.test(v))) out.as = 'day'; else if (l.length && MONEY.test(keys[out.col]) && l.every(v => /^\d+(\.\d+)?$/.test(v))) out.as = 'money'; } out.as ??= ''; return out;
}
/** ABC/009 counts on to ABC/010. */
export function countOn(first, by) { const m = /^([\s\S]*?)(\d+)(\D*)$/.exec(first); if (!m) return `${first}${by + 1}`; return m[1] + String(BigInt(m[2]) + BigInt(by)).padStart(m[2].length, '0') + m[3]; }
/** Gives value(word, name) for one person. n: the place among those chosen, now: a date. null: nothing was given for this word. */
export function valuesFor(d, row, n, { today, locale } = {}) {
  const cache = new Map(), signature = d.sign?.id && d.sign.w ? { img: 'sign', text: '', w: d.sign.w / d.sign.h * d.sign.tall, h: d.sign.tall } : null;
  const one = key => { if (key === 'signature' && !d.words[key]?.from) return signature ?? '\n\n'; const s = sourceOf(d, key); let v = ''; if (s.from === 'col') v = row?.v[s.col] ?? ''; else if (s.from === 'both') v = row ? labelOf(d.list, row) : ''; else if (s.from === 'today') return today ?? ''; else if (s.from === 'number') return countOn(d.serial || '1', n); else if (s.from === 'same') { v = s.text; if (!v.trim()) return s.none || null; } return show(v, s.as, locale) || s.none; }, get = key => { if (!cache.has(key)) cache.set(key, one(key)); return cache.get(key); };
  /** For conditions the plain value counts, not how it is shown. */
  const raw = key => { const s = sourceOf(d, key); return s.from === 'col' ? row?.v[s.col] ?? '' : s.from === 'same' ? s.text : s.from === 'both' && row ? labelOf(d.list, row) : s.from === 'number' ? countOn(d.serial || '1', n) : s.from === 'today' ? today ?? '' : ''; }; return { value: get, test: c => holds(c, raw(c.word)) };
}
export const gateFor = (d, row, n, o) => { const v = valuesFor(d, row, n, o); return { gate: new Gate(v.test), value: v.value, square: d.square, line: null }; };

/* ---------- before saving ---------- */
/** Things to look at: [{ k, x, n, rows: places in d.list.rows, bad }]. */
export function check(d, texts, today) {
  const out = [], add = (k, more = {}) => out.push({ k, ...more }), words = wordsIn(texts, d.square), odd = oddities(texts, d.square), rows = d.list.rows; if (!texts.some(s => s.trim())) return [{ k: 'blank', bad: true }];
  if (odd.open) add('open', { n: odd.open, bad: true }); if (odd.extra) add('extra', { n: odd.extra, bad: true }); 
  if (rows.length && !chosen(d).length) add('nobody', { bad: true }); if (!words.length && rows.length > 1) add('noWords'); for (const w of words) { const s = sourceOf(d, w.key); if (w.key === 'signature' && !d.words.signature?.from) continue; if (s.from === 'same' && !s.text.trim() && !s.none && !w.test) add('unfilled', { x: w.name, bad: true }); else if ((s.from === 'col') && !s.none && !w.test) { const l = rows.flatMap((r, i) => (!r.off && !r.v[s.col] ? [i] : [])); if (l.length) add('empty', { x: w.name, n: l.length, rows: l }); } }
  const left = [...new Set([...odd.brackets, ...words.filter(w => sourceOf(d, w.key).from === 'same').flatMap(w => oddities([sourceOf(d, w.key).text], false).brackets)])]; if (left.length) add('brackets', { x: left.slice(0, 3).join(' ') });
  const seen = new Map(), twice = []; rows.forEach((r, i) => { if (r.off) return; const k = r.v.map(keyOf).join('|'); if (seen.has(k)) twice.push(i); else seen.set(k, i); }); if (twice.length) add('twice', { n: twice.length, rows: twice }); return out;
}
export const safeName = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 100);
/** File names for everybody, never the same twice. */
export function fileNames(d, rows, word, o) { const used = new Set(); return rows.map((r, n) => { const who = r ? labelOf(d.list, r) : '', x = { ...gateFor(d, r, n, o), square: false, line: {} }, base = safeName(d.fileName.trim() ? fillText(d.fileName, x).map(p => (p.miss || p.img ? '' : p.text)).join('') : [who, safeName(d.name)].filter(Boolean).join(' - ')) || `${word} ${n + 1}`; let s = base; for (let i = 2; used.has(s.toLowerCase()); i++) s = `${base} (${i})`; used.add(s.toLowerCase()); return s; }); }

/* ---------- messages ---------- */
/** A number as WhatsApp wants it. code: the country's, for numbers that start with 0. */
export function waNumber(s, code = '') { const plus = /^\s*(\+|00)/.test(s); let n = String(s).replace(/\D/g, '').replace(/^00/, ''); code = code.replace(/\D/g, ''); if (!plus && code) { if (n.startsWith('0')) n = code + n.replace(/^0+/, ''); else if (!n.startsWith(code) || n.length <= 10) n = code + n; } return n.length < 8 || n.length > 15 || n.startsWith('0') ? '' : n; }
export const mailOf = s => { const v = String(s).trim(); return /^[^\s@<>"'?&:/]+@[^\s@<>"'?&:/]+\.[^\s@<>"'?&.]{2,}$/.test(v) ? v : ''; };
export function plain(blocks) { let n = 0, last = null; return blocks.map(b => { const s = c => c.map(p => (p.br ? '\n' : p.img ? '' : p.text)).join(''); n = b.t === 'li' && b.ordered ? (last?.t === 'li' && last.ordered ? n + 1 : 1) : 0; last = b; return b.t === 'table' ? b.rows.map(r => r.map(c => s(c).replace(/\n/g, ' ')).join(' | ')).join('\n') : b.t === 'li' ? '  '.repeat(b.level ?? 0) + (b.ordered ? n + '. ' : '• ') + s(b.c) : b.c ? s(b.c) : ''; }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }

/* ---------- typed text to blocks ---------- */
export function fromText(s) { return s.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n').map(l => { const m = /^\s*(?:([•‣▪·*–-])|(\d{1,3})[.)])\s+(.+)$/.exec(l); return m ? { t: 'li', level: 0, ordered: !!m[2], c: [{ text: m[3] }] } : { t: 'p', c: l.trim() ? [{ text: l.replace(/\t/g, ' ') }] : [] }; }); }

/* ---------- what is kept ---------- */
export const newDoc = (id, more = {}) => ({ id, name: '', kind: 'typed', blocks: [], file: null, square: false, list: newList(), words: {}, serial: '', look: { paper: 'a4', size: 11, side: 'normal', head: 'none', align: 'left', name: '', lines: '', color: '#6d28d9', room: 4, logo: '', logoW: 0, logoH: 0, numbers: true, sheets: false }, sign: null, fileName: '', msg: { code: '', subject: '', phone: null, mail: null }, changed: 0, ...more });
const str = (v, n = 300) => (typeof v === 'string' ? v.slice(0, n) : ''), ID = /^[a-z0-9-]{1,40}$/i, num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), pick = (v, l, d) => (l.includes(v) ? v : d);
const piece = p => (p?.br ? { br: true } : typeof p?.text === 'string' ? { text: p.text.slice(0, 20000).replace(/\n/g, ' '), ...(p.b && { b: true }), ...(p.u && { u: true }) } : null);
export const cleanBlocks = l => (Array.isArray(l) ? l : []).slice(0, 5000).map(b => (['p', 'h', 'li'].includes(b?.t) && Array.isArray(b.c) ? { t: b.t, ...(b.t === 'h' && { level: b.level === 1 ? 1 : 2 }), ...(b.t === 'li' && { level: num(b.level, 0, 4, 0), ordered: !!b.ordered }), ...(ALIGNS.includes(b.align) && { align: b.align }), c: b.c.map(piece).filter(p => p && (p.br || p.text)) } : null)).filter(Boolean);
/** A saved or opened letter, made safe; null when it isn't one. */
export function clean(o) {
  if (!o || typeof o !== 'object' || !ID.test(o.id ?? '')) return null; const d = newDoc(o.id), k = o.look ?? {}, L = d.look; d.name = str(o.name, 120); d.blocks = cleanBlocks(o.blocks); d.square = !!o.square; d.serial = str(o.serial, 40); d.fileName = str(o.fileName, 200); d.changed = num(o.changed, 0, 1e15, 0); if (o.kind === 'word' && ID.test(o.file?.id ?? '')) { d.kind = 'word'; d.file = { id: o.file.id, name: str(o.file.name, 200) }; }
  const cols = Array.isArray(o.list?.cols) ? unique(o.list.cols.slice(0, 100).map(c => str(c, 60))) : []; d.list = { cols, head: o.list?.head !== false, rows: cols.length && Array.isArray(o.list.rows) ? o.list.rows.slice(0, MOST).filter(r => Array.isArray(r?.v)).map(r => ({ v: cols.map((_, i) => str(r.v[i], 5000)), ...(r.off && { off: 1 }), ...(r.sent && { sent: 1 }) })) : [] };
  for (const [key, s] of Object.entries(o.words ?? {}).slice(0, 300)) if (keyOf(key) === key && key && s && typeof s === 'object') d.words[key] = { ...(FROMS.includes(s.from) && { from: s.from }), ...(typeof s.col === 'string' && { col: str(s.col, 60) }), ...(typeof s.text === 'string' && { text: str(s.text, 5000) }), ...(SHOWS.includes(s.as) && { as: s.as }), ...(typeof s.none === 'string' && { none: str(s.none, 500) }) };
  L.paper = pick(k.paper, ['a4', 'letter'], 'a4'); L.size = num(k.size, 9, 14, 11); L.side = pick(k.side, ['narrow', 'normal', 'wide'], 'normal'); L.head = pick(k.head, HEADS, 'none'); L.align = pick(k.align, ['left', ...ALIGNS], 'left'); L.name = str(k.name, 120); L.lines = str(k.lines, 600); L.color = /^#[\da-f]{6}$/i.test(k.color) ? k.color : L.color; L.room = num(k.room, 0, 12, 4); if (ID.test(k.logo ?? '') && k.logoW > 0 && k.logoH > 0) { L.logo = k.logo; L.logoW = num(k.logoW, 1, 1e4, 1); L.logoH = num(k.logoH, 1, 1e4, 1); } L.numbers = k.numbers !== false; L.sheets = !!k.sheets;
  if (ID.test(o.sign?.id ?? '') && o.sign.w > 0 && o.sign.h > 0) d.sign = { id: o.sign.id, w: num(o.sign.w, 1, 1e4, 1), h: num(o.sign.h, 1, 1e4, 1), tall: pick(o.sign.tall, TALL, 50) }; const m = o.msg ?? {}; d.msg = { code: str(m.code, 6), subject: str(m.subject, 200), phone: typeof m.phone === 'string' ? str(m.phone, 60) : null, mail: typeof m.mail === 'string' ? str(m.mail, 60) : null }; return d;
}
export const filesOf = d => [d.file?.id, d.look.logo, d.sign?.id].filter(Boolean);
export const readBackup = o => (o?.app === 'document-filler' && Array.isArray(o.docs) ? { docs: o.docs.map(clean).filter(Boolean), files: Object.fromEntries(Object.entries(o.files ?? {}).filter(([k, v]) => ID.test(k) && /^data:(image\/(png|jpeg)|application\/[\w.+-]+);base64,/.test(v))) } : null);
