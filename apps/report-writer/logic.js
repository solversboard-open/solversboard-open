// A report as plain data: title page, rules of the school, parts with blocks, sources. compose() turns it into the finished document that pages.js draws and word.js writes.
import { STYLES, KINDS, NUMBERED, citation } from './cite-style.js';
import { blank } from './cite-read.js';
import { finished, together } from './cite-list.js';

export const PARTS = ['front', 'chapter', 'end', 'appendix'];
export const HEADS = ['word', 'digit', 'plain', 'none'];
export const NAMES = ['chapter', 'appendix', 'contents', 'tables', 'figures', 'table', 'figure', 'section', 'source', 'by', 'refs', 'date'];
export const MOST = 120;
export const LINES = [1, 1.15, 1.5, 2];
export const SIZES = [10, 11, 12, 13, 14];
export const newId = () => Math.random().toString(36).slice(2, 9);
const text = (v, n) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n) : ''), line = (v, n) => text(v, n).replace(/\s+/g, ' ').trim(), pick = (v, l, d = l[0]) => (l.includes(v) ? v : d), num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), key = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : '');

/** Pieces of a line: { text, b, i, u, v }, { br }, { cite: [[source, page]], said }, { ref: id of a table, picture or heading }, { note: words of a footnote }. */
export function pieces(l) {
  const out = []; for (const x of Array.isArray(l) ? l : []) {
    if (!x || typeof x !== 'object') continue; if (x.br) { out.push({ br: true }); continue; } if (Array.isArray(x.cite)) { const c = x.cite.filter(q => Array.isArray(q) && key(q[0])).slice(0, 12).map(q => [key(q[0]), line(q[1], 60)]); if (c.length) out.push({ cite: c, ...(x.said && { said: true }) }); continue; }
    if (x.ref !== undefined) { if (key(x.ref)) out.push({ ref: key(x.ref) }); continue; } if (x.note !== undefined) { const n = line(x.note, 1500); if (n) out.push({ note: n }); continue; }
    const s = text(x.text, 60000).replace(/\n/g, ' '); if (!s) continue; const look = { ...(x.b && { b: true }), ...(x.i && { i: true }), ...(x.u && { u: true }), ...(['sup', 'sub'].includes(x.v) && { v: x.v }) }, p = out.at(-1); if (p?.text !== undefined && ['b', 'i', 'u', 'v'].every(k => p[k] === look[k])) p.text += s; else out.push({ text: s, ...look });
  } return out;
}
export const cells = l => (Array.isArray(l) ? l : []).slice(0, 400).map(r => (Array.isArray(r) ? r : []).slice(0, 16).map(c => text(String(c ?? ''), 2000).trim()));
export function block(b) {
  if (!b || typeof b !== 'object') return null; const id = key(b.id) || newId();
  if (b.t === 'table') { const rows = cells(b.rows); return { t: 'table', id, name: line(b.name, 300), rows, head: b.head !== false, source: line(b.source, 400) }; }
  if (b.t === 'pic') return { t: 'pic', id, pic: key(b.pic), name: line(b.name, 300), source: line(b.source, 400), size: pick(b.size, ['m', 's', 'l']) };
  if (b.t === 'sign') return { t: 'sign', rows: (Array.isArray(b.rows) ? b.rows : []).slice(0, 12).map(r => line(r, 120)).filter(Boolean) }; if (b.t === 'next') return { t: 'next' };
  const c = pieces(b.c); if (b.t === 'h') return { t: 'h', id, level: b.level === 2 ? 2 : 1, c: pieces(c.filter(x => x.text).map(x => ({ text: x.text, i: x.i, v: x.v }))) };
  if (b.t === 'li') return { t: 'li', level: Math.round(num(b.level, 0, 2, 0)), ordered: b.ordered === true, c }; return { t: b.t === 'quote' ? 'quote' : 'p', c, ...(b.align === 'center' || b.align === 'right' ? { align: b.align } : {}) };
}
export const RULE = { paper: 'a4', font: 'serif', size: 12, line: 1.5, left: 38, side: 25, indent: false, head: 'word', caps: true, fresh: true, sections: true, roman: true, at: 'center', toc: true, tocAt: 'end', tables: true, figures: true, grid: true, style: 'apa', all: false, refs: true };
/** Checks what comes from the browser's store or a file. */
export function clean(d) {
  if (!d || typeof d !== 'object' || !key(d.id)) return null; if (d.id === 'me') return { id: 'me', type: 'me', paper: pick(d.paper, ['', 'a4', 'letter']), ...(d.changed && { changed: d.changed }) }; if (d.type !== 'work') return null;
  const f = d.front ?? {}, r = d.rule ?? {}, yes = k => (typeof r[k] === 'boolean' ? r[k] : RULE[k]), used = new Set(), own = b => { if (b?.id) { while (used.has(b.id)) b.id = newId(); used.add(b.id); } return b; }, seen = new Set();
  return { id: d.id, type: 'work', name: line(d.name, 200), made: Number(d.made) || 0, goal: Math.round(num(d.goal, 0, 1e6, 0)), front: { on: f.on !== false, title: text(f.title, 500), sub: text(f.sub, 500), by: text(f.by, 1500), number: text(f.number, 300), place: text(f.place, 800), text: text(f.text, 1500), guide: text(f.guide, 500), date: text(f.date, 100), logo: key(f.logo) },
    rule: { ...Object.fromEntries(Object.keys(RULE).filter(k => typeof RULE[k] === 'boolean').map(k => [k, yes(k)])), paper: pick(r.paper, ['a4', 'letter']), font: pick(r.font, ['serif', 'sans']), size: pick(r.size, SIZES, 12), line: pick(r.line, LINES, 1.5), left: Math.round(num(r.left, 15, 60, 38)), side: Math.round(num(r.side, 15, 50, 25)), head: pick(r.head, HEADS), at: pick(r.at, ['center', 'right']), tocAt: pick(r.tocAt, ['end', 'start']), style: pick(r.style, STYLES) },
    words: Object.fromEntries(NAMES.map(k => [k, line(d.words?.[k], 60)]).filter(q => q[1])),
    parts: (Array.isArray(d.parts) ? d.parts : []).slice(0, MOST).filter(p => p && typeof p === 'object').map(p => own({ id: key(p.id) || newId(), kind: pick(p.kind, PARTS, 'chapter'), name: line(p.name, 300), tip: line(p.tip, 600), blocks: (Array.isArray(p.blocks) ? p.blocks : []).slice(0, 6000).map(block).filter(Boolean).map(own) })),
    refs: (Array.isArray(d.refs) ? d.refs : []).filter(q => q && KINDS.includes(q.kind) && key(q.id) && !seen.has(q.id) && seen.add(q.id)).slice(0, 1000).map(q => ({ id: q.id, ...blank(q.kind, q) })) };
}
export const pictures = d => [...new Set([d.front.logo, ...d.parts.flatMap(p => p.blocks.map(b => b.pic))].filter(Boolean))];
export const plainOf = c => c.map(x => (x.br ? ' ' : x.text ?? '')).join('');
const count = s => (s.match(/[\p{L}\p{N}][^\s]*/gu) ?? []).length;
/** Words in the text of a part. Tables and footnotes are not counted, as most schools do it. */
export const wordsIn = p => p.blocks.reduce((n, b) => n + (b.c ? count(plainOf(b.c)) : 0), 0);
export const wordsOf = d => d.parts.filter(p => p.kind === 'chapter' || p.kind === 'end').reduce((n, p) => n + wordsIn(p), 0);
export const isEmpty = p => !p.blocks.some(b => (b.c ? plainOf(b.c).trim() || b.c.some(x => x.cite) : b.t !== 'next'));

const COUNT = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' ');
export const roman = n => [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const letter = n => (n > 26 ? letter(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26);
/** Numbers for all parts, headings, tables and pictures: Map id → { no, label, name, kind, part }. */
export function numbers(d, W) {
  const m = new Map(), r = d.rule; let chapter = 0, extra = 0; const all = { table: 0, figure: 0 };
  for (const p of d.parts) {
    const no = p.kind === 'chapter' && r.head !== 'none' ? String(++chapter) : p.kind === 'appendix' ? letter(++extra) : '', word = p.kind === 'chapter' && r.head === 'word' && !d.words.chapter ? COUNT[chapter] ?? no : no; m.set(p.id, { no, kind: p.kind, part: p.id, name: p.name, label: no ? `${p.kind === 'appendix' ? W.appendix : W.chapter} ${word}` : `“${p.name}”` }); const in1 = { table: 0, figure: 0 }; let a = 0, b = 0;
    for (const q of p.blocks) { if (q.t === 'h') { if (q.level === 1) { a++; b = 0; } else b++; const n = no && r.sections ? `${no}.${q.level === 1 ? a : `${a}.${b}`}` : '', name = plainOf(q.c).trim(); m.set(q.id, { no: n, kind: 'h', level: q.level, part: p.id, name, label: n ? `${W.section} ${n}` : `“${name}”` }); } if (q.t === 'table' || q.t === 'pic') { const k = q.t === 'table' ? 'table' : 'figure', n = no ? `${no}.${++in1[k]}` : String(++all[k]); m.set(q.id, { no: n, kind: k, part: p.id, name: q.name, label: `${W[k]} ${n}` }); } }
  } return m;
}
/** Sources in the order of their first citation. */
export const cited = d => { const s = new Set(); for (const p of inOrder(d)) for (const b of p.blocks) for (const x of b.c ?? []) for (const [id] of x.cite ?? []) s.add(id); return s; };
/** Parts as they stand in the finished report: front pages, chapters, other parts, appendices. */
export const inOrder = d => ['front', 'chapter', 'end', 'appendix'].flatMap(k => d.parts.filter(p => p.kind === k));
/** The list of sources: [{ r, o, p }], and Map id → entry. */
export function sources(d) { const c = cited(d), have = new Map(d.refs.map(r => [r.id, r])), l = [...c].map(id => have.get(id)).filter(Boolean), refs = d.rule.all ? [...l, ...d.refs.filter(r => !c.has(r.id))] : l, rows = finished({ refs, style: d.rule.style, caps: true, ed17: false, us: d.rule.paper === 'letter' }); return { rows, by: new Map(rows.map(x => [x.r.id, x])), cited: c }; }

/** What a citation says. before: Set of sources already named in a note. */
export function citing(x, S, style, before) {
  const l = x.cite.map(([id, page]) => ({ ...(S.by.get(id) ?? {}), page })).filter(q => q.r); if (!l.length) return null;
  if (style === 'notes') { const c = l.map((q, i) => { const one = citation(q.r, style, { ...q.o, page: q.page }), p = before?.has(q.r.id) ? one.again : one.inside; before?.add(q.r.id); return i < l.length - 1 ? p.map((z, k) => (k === p.length - 1 ? { ...z, text: z.text.replace(/\.$/, '; ') } : z)) : p; }); return { note: c.flat() }; }
  if (x.said) { const c = l.map(q => citation(q.r, style, { ...q.o, page: q.page }).said ?? []); return { text: c.flatMap((p, i) => [...(i ? [{ text: i === c.length - 1 ? ' and ' : ', ' }] : []), ...p]) }; }
  if (!NUMBERED.includes(style)) l.sort((a, b) => S.rows.findIndex(q => q.r === a.r) - S.rows.findIndex(q => q.r === b.r)); return { text: together(l, style).inside };
}
/** The finished document: a list of things to draw, one after another. W: words such as “Chapter”. */
export function compose(d, W) {
  W = { ...W, ...d.words }; const r = d.rule, N = numbers(d, W), S = sources(d), out = [], notes = [], before = new Set(), heads = [], lists = { table: [], figure: [] }, wrong = []; let part = null;
  const say = (c, look = {}) => c.flatMap(x => {
    if (x.cite) { const q = citing(x, S, r.style, before); if (!q || x.cite.some(([id]) => !S.by.has(id))) wrong.push({ k: 'lost', part: part.id }); if (!q) return [{ text: '[?]' }]; if (q.note) { notes.push(q.note); return [{ note: notes.length }]; } return q.text.map(z => ({ ...look, text: z.text, ...(z.i && { i: true }) })); }
    if (x.ref) { const q = N.get(x.ref); if (!q) { wrong.push({ k: 'lostRef', part: part.id }); return [{ text: '[?]' }]; } return [{ ...look, text: q.label, to: x.ref }]; } if (x.note) { notes.push([{ text: x.note }]); return [{ note: notes.length }]; } return [{ ...look, ...x }];
  });
  const big = s => (r.caps ? s.toLocaleUpperCase() : s), head = p => { const n = N.get(p.id), num = n.no && r.head !== 'plain' ? big(n.label) : '', name = big(p.name), over = p.kind === 'appendix' ? big(n.label) : num; const h = { t: 'head', level: 0, id: p.id, over: over && name ? over : '', no: !over && n.no ? n.no : '', text: name || over, center: p.kind !== 'chapter' || r.head !== 'plain', fresh: p.kind === 'front' || r.fresh }; heads.push({ id: p.id, level: 0, text: h.over ? `${h.over}: ${h.text}` : h.text, no: h.no }); return h; };
  const body = p => { part = p; for (const b of p.blocks) {
    if (b.t === 'h') { const n = N.get(b.id), name = plainOf(b.c).trim(); if (!name) continue; heads.push({ id: b.id, level: b.level, text: name, no: n.no, part: p.kind }); out.push({ t: 'head', level: b.level, id: b.id, no: n.no, text: name, c: b.c }); continue; }
    if (b.t === 'table' || b.t === 'pic') { const k = b.t === 'table' ? 'table' : 'figure', n = N.get(b.id); if (b.t === 'table' ? !b.rows.length : !b.pic) continue; lists[k].push({ id: b.id, text: `${n.label}${b.name ? ': ' + b.name : ''}` }); out.push({ ...b, label: n.label, source: b.source ? `${W.source}: ${b.source}` : '' }); continue; }
    if (b.t === 'sign' || b.t === 'next') { out.push({ ...b, date: W.date }); continue; } const c = say(b.c); if (!c.length || !(plainOf(c).trim() || c.some(x => x.note))) continue; out.push({ ...b, c });
  } };
  const front = d.parts.filter(p => p.kind === 'front'), contents = () => { if (r.toc) out.push({ t: 'head', level: 0, text: big(W.contents), center: true, fresh: true }, { t: 'toc', list: 'heads' }); for (const k of ['table', 'figure']) if (r[k + 's'] && lists[k].length) out.push({ t: 'head', level: 0, id: 'list-' + k, text: big(W[k + 's']), center: true, fresh: true }, { t: 'toc', list: k }); };
  if (d.front.on) out.push({ t: 'cover' }); if (front.length || r.toc) out.push({ t: 'section', k: 'front' }); const at = out.length; for (const p of front) { out.push(head(p)); body(p); } const after = out.length; out.push({ t: 'section', k: 'main' });
  for (const p of d.parts.filter(q => q.kind === 'chapter')) { out.push(head(p)); body(p); } for (const p of d.parts.filter(q => q.kind === 'end')) { out.push(head(p)); body(p); }
  if (r.refs && S.rows.length) { const h = { t: 'head', level: 0, id: 'refs', text: big(d.words.refs || W.refs), center: r.head !== 'plain', fresh: r.fresh }; heads.push({ id: 'refs', level: 0, text: h.text, no: '' }); out.push(h, ...S.rows.map(x => ({ t: 'entry', no: x.o.no, c: x.p }))); } for (const p of d.parts.filter(q => q.kind === 'appendix')) { out.push(head(p)); body(p); }
  const tail = out.splice(r.tocAt === 'start' ? at : after); contents(); out.push(...tail); return { list: out, notes, heads, lists, wrong, sources: S, W };
}

/* ---------- what may be missing ---------- */
/** l: [{ k: what, part, id, n }]. */
export function check(d, W) {
  const D = compose(d, W), out = [], add = (k, part, more = {}) => out.push({ k, part, ...more }); if (d.front.on && (!d.front.title.trim() || BRACKET.test(Object.values(d.front).join('\n')))) add('front', '');
  for (const p of d.parts) {
    if (!p.name) add('noName', p.id); if (isEmpty(p)) { add('empty', p.id); continue; } let left = 0, bare = 0, prev = null; const told = new Set();
    for (const b of p.blocks) { const s = b.c ? plainOf(b.c) : ''; if (BRACKET.test(s) || (b.rows ?? []).some(r => (Array.isArray(r) ? r : [r]).some(c => BRACKET.test(c)))) left++; if (b.t === 'h' && prev?.t === 'h' && b.level <= prev.level) bare++; if (b.t === 'p' && s.length > 60) { if (told.has(s)) add('twice', p.id, { s: s.slice(0, 50) }); told.add(s); } if ((b.t === 'table' || b.t === 'pic') && !b.name) add(b.t === 'table' ? 'noTitle' : 'noCaption', p.id, { id: b.id }); prev = b; } if (left) add('left', p.id, { n: left }); if (bare || prev?.t === 'h') add('bare', p.id);
    const long = p.kind === 'front' && /abstract|summary|résumé/i.test(p.name) ? wordsIn(p) : 0; if (long > 300) add('abstract', p.id, { n: long });
  }
  const named = new Set(d.parts.flatMap(p => p.blocks.flatMap(b => (b.c ?? []).map(x => x.ref).filter(Boolean)))), words = d.parts.flatMap(p => p.blocks.filter(b => b.c).map(b => plainOf(b.c))).join('\n').toLowerCase(), N = numbers(d, D.W); for (const p of d.parts) if (p.kind === 'chapter') for (const b of p.blocks) if ((b.t === 'table' || b.t === 'pic') && !named.has(b.id) && !new RegExp(N.get(b.id).label.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\d)').test(words)) add('unnamed', p.id, { id: b.id, s: N.get(b.id).label });
  for (const w of D.wrong) add(w.k, w.part); const idle = d.refs.filter(r => !D.sources.cited.has(r.id)).length; if (idle && d.rule.refs) add('idle', 'refs', { n: idle }); return out;
}
const BRACKET = /\[[^\]\n]{2,}\]/;
/** Tables typed or pasted as lines: | or tabs between the columns. */
export const toLines = rows => rows.map(r => r.join(' | ').replace(/( \| )+$/, '')).join('\n');
export const fromLines = s => { const l = s.replace(/\r\n?/g, '\n').split('\n').filter(x => x.trim()), m = l.some(x => x.includes('\t')) ? '\t' : '|', rows = l.map(x => x.split(m).map(c => c.trim())), w = Math.max(0, ...rows.map(r => r.length)); return rows.map(r => [...r, ...Array(w - r.length).fill('')]); };
export const moved = (l, i, by) => { const to = Math.max(0, Math.min(l.length - 1, i + by)), q = [...l], [x] = q.splice(i, 1); q.splice(to, 0, x); return q; };
