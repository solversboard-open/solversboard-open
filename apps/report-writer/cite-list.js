// Lists of references: what is missing in a source, sources that are the same, the finished list, several sources in one pair of brackets.
// Shared: edit only packages/cite/cite-list.js.
import { arrange, reference, citation } from './cite-style.js';
import { when, doi } from './cite-parts.js';
/** Which details this kind of source should have but does not. */
export function lacks(r, us = false) { const l = []; if (!r.title) l.push('title'); if (!r.authors && !(r.kind === 'book' && r.editors)) l.push('authors'); const d = when(r.date, us); if (!d) l.push('date'); else if (!/^\d{4}$/.test(d.y) && !/press|forthcoming|n\.d|accepted|\d{4}\s*[-–]\s*\d{2,4}|\d{4}\s*\/\s*\d{2,4}/i.test(d.y)) l.push('oddDate'); if (['article', 'chapter', 'paper', 'news'].includes(r.kind) && !r.inside) l.push('inside'); if (['book', 'chapter', 'thesis', 'report'].includes(r.kind) && !r.publisher) l.push('publisher'); if (['web', 'video'].includes(r.kind) && !r.url) l.push('url'); if (r.kind === 'article' && !r.volume && !r.issue && !r.doi) l.push('volume'); if (r.doi && !doi(r.doi)) l.push('oddDoi'); return l; }
const fold = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
/** The same source twice: same DOI, or same title and year. */
export const alike = (a, b) => (doi(a.doi) && doi(a.doi).toLowerCase() === doi(b.doi).toLowerCase()) || (!!fold(a.title) && a.kind === b.kind && fold(a.title) === fold(b.title) && (when(a.date)?.y ?? '') === (when(b.date)?.y ?? '') && fold(a.authors.split(/[\n,]/)[0]) === fold(b.authors.split(/[\n,]/)[0]));
/** Adds references that are not in the list yet. */
export function join(list, more) { const refs = [...list.refs]; let twice = 0, full = 0; for (const r of more) { if (refs.some(x => alike(x, r))) twice++; else if (refs.length >= 1000) full++; else refs.push(r); } return { refs, added: refs.length - list.refs.length, twice, full }; }
/** The list in its order: [{ r, o, p, low }], p: the finished entry in pieces. */
export const finished = list => arrange(list.refs, list.style, list).map(x => ({ ...x, ...reference(x.r, list.style, x.o) }));
export const TITLES = { apa: 'References', mla: 'Works Cited', notes: 'Bibliography', chicago: 'References', harvard: 'Reference list', vancouver: 'References', ieee: 'References' };
/** Several sources in one pair of brackets. l: [{ r, o, page }]. */
export function together(l, style) { const c = l.map(x => citation(x.r, style, { ...x.o, page: x.page })); if (c.length === 1) return c[0]; if (style === 'ieee' || (style === 'vancouver' && l.some(x => x.page))) return { inside: c.flatMap((x, i) => (i ? [{ text: ', ' }, ...x.inside] : x.inside)) }; if (style === 'vancouver') return { inside: [{ text: `[${l.map(x => x.o.no).sort((a, b) => a - b).join(',')}]` }] }; const cut = (p, last) => p.map((x, i) => ({ ...x, text: style === 'notes' ? (i === p.length - 1 && !last ? x.text.replace(/\.$/, '') : x.text) : (i ? x.text : x.text.replace(/^\(/, '')).replace(i === p.length - 1 ? /\)$/ : /$^/, '') })), s = c.flatMap((x, i) => [...(i ? [{ text: '; ' }] : []), ...cut(x.inside, i === c.length - 1)]); return { inside: style === 'notes' ? s : [{ text: '(' }, ...s, { text: ')' }] }; }
