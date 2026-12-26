// Lists of references: what is kept, what is missing, and what goes to the clipboard and to Word.
import { STYLES, KINDS, plain } from './cite-style.js';
import { blank } from './cite-read.js';
import { TITLES } from './cite-list.js';
export const LISTS = 200;
export const MOST = 1000;
export const newList = (id, more = {}) => ({ id, type: 'list', name: '', style: 'apa', ed17: false, caps: true, us: false, double: false, made: 0, refs: [], ...more });
/** Checks a list from the browser's store or a backup. */
export function clean(x) {
  if (!x || x.type !== 'list' || typeof x.id !== 'string' || !x.id) return null; const seen = new Set(); return { id: x.id.slice(0, 60), type: 'list', name: String(x.name ?? '').slice(0, 200), style: STYLES.includes(x.style) ? x.style : 'apa', ed17: !!x.ed17, caps: x.caps !== false, us: !!x.us, double: !!x.double, made: Number(x.made) || 0, changed: Number(x.changed) || 0, refs: (Array.isArray(x.refs) ? x.refs : []).filter(r => r && KINDS.includes(r.kind) && typeof r.id === 'string' && !seen.has(r.id) && seen.add(r.id)).slice(0, MOST).map(r => ({ id: r.id.slice(0, 60), ...blank(r.kind, r) })) };
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const html = p => p.map(x => (x.i ? `<i>${esc(x.text)}</i>` : esc(x.text))).join('');
/** The whole list for the clipboard: keeps italics and the hanging first line. */
export const listHtml = (list, rows) => `<p style="text-align:center"><b>${TITLES[list.style]}</b></p>` + rows.map(x => `<p style="margin:0 0 8pt 36pt;text-indent:-36pt${list.double ? ';line-height:200%' : ''}">${x.o.no ? `[${x.o.no}]&nbsp;` : ''}${html(x.p)}</p>`).join('');
export const listText = (list, rows) => TITLES[list.style] + '\n\n' + rows.map(x => (x.o.no ? `[${x.o.no}] ` : '') + plain(x.p)).join('\n\n') + '\n';
/** Blocks for docs.js. */
export const listBlocks = (list, rows) => [{ t: 'p', align: 'center', double: list.double, c: [{ text: TITLES[list.style], b: true }] }, ...rows.map(x => ({ t: 'p', hang: 720, double: list.double, c: [...(x.o.no ? [{ text: `[${x.o.no}]\t` }] : []), ...x.p.map(q => ({ text: q.text, i: !!q.i }))] }))];

