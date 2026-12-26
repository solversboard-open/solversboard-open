// Lists of references: what is kept, what is missing, and what goes to the clipboard and to Word.
import { STYLES, KINDS, arrange, reference, citation, plain } from './style.js';
import { blank } from './read.js';
import { when, doi } from './parts.js';
export const LISTS = 200;
export const MOST = 1000;
export const newList = (id, more = {}) => ({ id, type: 'list', name: '', style: 'apa', ed17: false, caps: true, us: false, double: false, made: 0, refs: [], ...more });
/** Checks a list from the browser's store or a backup. */
export function clean(x) {
  if (!x || x.type !== 'list' || typeof x.id !== 'string' || !x.id) return null; const seen = new Set(); return { id: x.id.slice(0, 60), type: 'list', name: String(x.name ?? '').slice(0, 200), style: STYLES.includes(x.style) ? x.style : 'apa', ed17: !!x.ed17, caps: x.caps !== false, us: !!x.us, double: !!x.double, made: Number(x.made) || 0, changed: Number(x.changed) || 0, refs: (Array.isArray(x.refs) ? x.refs : []).filter(r => r && KINDS.includes(r.kind) && typeof r.id === 'string' && !seen.has(r.id) && seen.add(r.id)).slice(0, MOST).map(r => ({ id: r.id.slice(0, 60), ...blank(r.kind, r) })) };
}
/** Which details this kind of source should have but does not. */
export function lacks(r, us = false) { const l = []; if (!r.title) l.push('title'); if (!r.authors && !(r.kind === 'book' && r.editors)) l.push('authors'); const d = when(r.date, us); if (!d) l.push('date'); else if (!/^\d{4}$/.test(d.y) && !/press|forthcoming|n\.d|accepted|\d{4}\s*[-–]\s*\d{2,4}|\d{4}\s*\/\s*\d{2,4}/i.test(d.y)) l.push('oddDate'); if (['article', 'chapter', 'paper', 'news'].includes(r.kind) && !r.inside) l.push('inside'); if (['book', 'chapter', 'thesis', 'report'].includes(r.kind) && !r.publisher) l.push('publisher'); if (['web', 'video'].includes(r.kind) && !r.url) l.push('url'); if (r.kind === 'article' && !r.volume && !r.issue && !r.doi) l.push('volume'); if (r.doi && !doi(r.doi)) l.push('oddDoi'); return l; }
const fold = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
/** The same source twice: same DOI, or same title and year. */
export const alike = (a, b) => (doi(a.doi) && doi(a.doi).toLowerCase() === doi(b.doi).toLowerCase()) || (!!fold(a.title) && a.kind === b.kind && fold(a.title) === fold(b.title) && (when(a.date)?.y ?? '') === (when(b.date)?.y ?? '') && fold(a.authors.split(/[\n,]/)[0]) === fold(b.authors.split(/[\n,]/)[0]));
/** Adds references that are not in the list yet. */
export function join(list, more) { const refs = [...list.refs]; let twice = 0, full = 0; for (const r of more) { if (refs.some(x => alike(x, r))) twice++; else if (refs.length >= MOST) full++; else refs.push(r); } return { refs, added: refs.length - list.refs.length, twice, full }; }
/** The list in its order: [{ r, o, p, low }], p: the finished entry in pieces. */
export const finished = list => arrange(list.refs, list.style, list).map(x => ({ ...x, ...reference(x.r, list.style, x.o) }));
export const TITLES = { apa: 'References', mla: 'Works Cited', notes: 'Bibliography', chicago: 'References', harvard: 'Reference list', vancouver: 'References', ieee: 'References' };
/** Several sources in one pair of brackets. l: [{ r, o, page }]. */
export function together(l, style) { const c = l.map(x => citation(x.r, style, { ...x.o, page: x.page })); if (c.length === 1) return c[0]; if (style === 'ieee' || (style === 'vancouver' && l.some(x => x.page))) return { inside: c.flatMap((x, i) => (i ? [{ text: ', ' }, ...x.inside] : x.inside)) }; if (style === 'vancouver') return { inside: [{ text: `[${l.map(x => x.o.no).sort((a, b) => a - b).join(',')}]` }] }; const cut = (p, last) => p.map((x, i) => ({ ...x, text: style === 'notes' ? (i === p.length - 1 && !last ? x.text.replace(/\.$/, '') : x.text) : (i ? x.text : x.text.replace(/^\(/, '')).replace(i === p.length - 1 ? /\)$/ : /$^/, '') })), s = c.flatMap((x, i) => [...(i ? [{ text: '; ' }] : []), ...cut(x.inside, i === c.length - 1)]); return { inside: style === 'notes' ? s : [{ text: '(' }, ...s, { text: ')' }] }; }
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const html = p => p.map(x => (x.i ? `<i>${esc(x.text)}</i>` : esc(x.text))).join('');
/** The whole list for the clipboard: keeps italics and the hanging first line. */
export const listHtml = (list, rows) => `<p style="text-align:center"><b>${TITLES[list.style]}</b></p>` + rows.map(x => `<p style="margin:0 0 8pt 36pt;text-indent:-36pt${list.double ? ';line-height:200%' : ''}">${x.o.no ? `[${x.o.no}]&nbsp;` : ''}${html(x.p)}</p>`).join('');
export const listText = (list, rows) => TITLES[list.style] + '\n\n' + rows.map(x => (x.o.no ? `[${x.o.no}] ` : '') + plain(x.p)).join('\n\n') + '\n';
/** Blocks for docs.js. */
export const listBlocks = (list, rows) => [{ t: 'p', align: 'center', double: list.double, c: [{ text: TITLES[list.style], b: true }] }, ...rows.map(x => ({ t: 'p', hang: 720, double: list.double, c: [...(x.o.no ? [{ text: `[${x.o.no}]\t` }] : []), ...x.p.map(q => ({ text: q.text, i: !!q.i }))] }))];

