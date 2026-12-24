// Turns files into paragraphs to compare: { k: 'p' | 'h' | 'li' | 'row' | 'note', level, lead, text, page }.
import { readDocx, readMarkdown, readPage, plainText } from './docs.js';
import { readXlsx, parseCsv } from './sheets.js';
import { openZip } from './zip.js';
import { parseXml, all, kids } from './xml.js';

const clean = s => s.replace(/[\u200b\u2060\ufeff\u00ad]/g, '').replace(/[ \u00a0\u2000-\u200a\u202f\u3000]+/g, ' ').trim();
export function decodeText(b) { const kind = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8'; let s; try { s = new TextDecoder(kind, { fatal: kind === 'utf-8' }).decode(b); } catch { s = new TextDecoder('windows-1252').decode(b); } return s.replace(/^\ufeff/, ''); }
export const fromText = s => s.replace(/\r\n?/g, '\n').split('\n').map(l => ({ k: 'p', text: clean(l) })).filter(p => p.text);
/** Blocks from docs.js. Table rows become one line each, with a tab between cells. */
export function fromBlocks(blocks) {
  const out = []; let at = []; const put = (k, text, more) => { for (const [i, l] of text.split('\n').entries()) if (clean(l)) out.push({ k, text: clean(l), ...(i ? {} : more) }); };
  for (const b of blocks) { if (b.t !== 'li') { if (b.t !== 'p') at = []; } if (b.t === 'table') { for (const r of b.rows) { const s = r.map(c => clean(plainText(c).replace(/\s*\n\s*/g, ' '))); if (s.some(Boolean)) out.push({ k: 'row', text: s.join('\t').trim() }); } } else if (b.t === 'code') put('p', b.text); else if (b.t === 'li') { at.length = b.level + 1; at[b.level] = (at[b.level] ?? 0) + 1; put('li', plainText(b.c), { lead: b.ordered ? `${at[b.level]}.` : '•' }); } else if (b.c) put(b.t === 'h' ? 'h' : 'p', plainText(b.c), b.t === 'h' ? { level: b.level } : {}); }
  return out;
}
const SKIP = ['w:del', 'w:moveFrom', 'mc:Fallback', 'w:pPr', 'w:rPr', 'w:delText', 'w:instrText'], wordText = n => { let s = ''; for (const x of n.c) if (x.n === 'w:t') s += x.c.join(''); else if (x.n === 'w:tab') s += '\t'; else if (x.n === 'w:br' || x.n === 'w:cr') s += ' '; else if (x.n && !SKIP.includes(x.n)) s += wordText(x); return s; };
/** Word: the text, and after it text boxes, footnotes, and the lines at the top and bottom of pages. notes: 'tracked', 'comments', 'pictures'. */
export async function fromWord(bytes) {
  const blocks = await readDocx(bytes); if (!blocks) return null; const paras = fromBlocks(blocks), notes = [], zip = openZip(bytes), main = await zip.text('word/document.xml'), names = zip.names ?? zip.list ?? []; if (/<w:(ins|del|moveFrom)[ >]/.test(main)) notes.push('tracked'); if (await zip.text('word/comments.xml')) notes.push('comments'); if (/<(pic:pic|v:imagedata|c:chart)[ >]/.test(main)) notes.push('pictures');
  const add = (node, seen) => { for (const p of all(node, 'w:p')) { const s = clean(wordText(p)); if (s && !seen?.has(s)) { paras.push({ k: 'note', text: s }); seen?.add(s); } } }, boxes = n => { for (const x of n.c) if (x.n === 'w:txbxContent') add(x); else if (x.n && x.n !== 'mc:Fallback') boxes(x); }; if (main.includes('w:txbxContent')) boxes(parseXml(main));
  for (const f of ['word/footnotes.xml', 'word/endnotes.xml']) { const s = await zip.text(f); if (s) add(parseXml(s)); } const seen = new Set(); for (const kind of ['header', 'footer']) for (let i = 1; i < 12; i++) { const s = await zip.text(`word/${kind}${i}.xml`); if (s) add(parseXml(s), seen); } return { paras, notes };
}
/** OpenDocument text (LibreOffice). */
export async function fromOdt(bytes) {
  const zip = openZip(bytes), s = zip && await zip.text('content.xml'), body = s && all(parseXml(s), 'office:text')[0]; if (!body) return null; const paras = [], text = n => n.c.map(x => (typeof x === 'string' ? x.replace(/\s+/g, ' ') : x.n === 'text:s' ? ' ' : x.n === 'text:tab' ? '\t' : x.n === 'text:line-break' ? ' ' : /^(office:annotation|text:note-citation|draw:|text:tracked)/.test(x.n) ? '' : text(x))).join('');
  const walk = (n, item) => { let first = item; for (const x of n.c) { if (!x.n || x.n === 'text:tracked-changes') continue; if (x.n === 'text:p' || x.n === 'text:h') { const v = clean(text(x)); if (v) { paras.push(x.n === 'text:h' ? { k: 'h', level: Math.min(6, +(x.a['text:outline-level'] ?? 1) || 1), text: v } : { k: first ? 'li' : 'p', text: v, ...(first && { lead: '•' }) }); first = false; } } else if (x.n === 'table:table-row') { const v = kids(x, 'table:table-cell').map(c => clean(all(c, 'text:p').map(text).join(' '))); if (v.some(Boolean)) paras.push({ k: 'row', text: v.join('\t').trim() }); } else walk(x, x.n === 'text:list-item'); } }; walk(body, false); return { paras, notes: [] };
}
export async function fromExcel(bytes) { const sheets = await readXlsx(bytes); if (!sheets) return null; return { paras: sheets.flatMap(s => [...(sheets.length > 1 ? [{ k: 'h', level: 2, text: s.name }] : []), ...rows(s.rows)]), notes: ['cells'] }; }
const rows = list => list.map(r => ({ k: 'row', text: r.map(v => clean(v === null ? '' : String(v))).join('\t').replace(/\t+$/, '') })).filter(p => p.text.trim()).map(p => ({ ...p, text: p.text.trim() }));
export const fromCsv = s => rows(parseCsv(s));
export const fromMarkdown = s => fromBlocks(readMarkdown(s));
export const fromPage = body => fromBlocks(readPage(body));

/* ---------- PDF ---------- */
/** Loose pieces of a page, [{ str, x, y, w, h }] with y upwards, to lines: { text, x, y, end, h }. */
export function linesOf(items) {
  const groups = []; for (const t of items) { if (!t.str.trim()) continue; const l = groups.at(-1); if (l && Math.abs(l[0].y - t.y) <= Math.max(4, l[0].h, t.h) * 0.5) l.push(t); else groups.push([t]); }
  return groups.map(l => { if (!l.some(t => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(t.str))) l.sort((a, b) => a.x - b.x); let s = '', last = null; for (const t of l) { if (last) { const size = Math.max(4, last.h || t.h), gap = t.x - (last.x + last.w); if (gap > size * 0.15 && !/\s$/.test(s) && !/^\s/.test(t.str)) s += gap > size * 1.5 ? '\t' : ' '; } s += t.str; last = t; } return { text: s.trim(), x: Math.min(...l.map(t => t.x)), end: Math.max(...l.map(t => t.x + t.w)), y: l[0].y, h: Math.max(...l.map(t => t.h)) }; });
}
const NUMBERED = /^[-–\s]*(page|seite|p\.?)?\s*\d+(\s*(\/|of|von|de|sur)\s*\d+)?[-–\s]*$/i;
/** Page numbers and lines that come back at the edge of most pages. Returns { pages, cut: [example texts] }. */
export function trimEdges(pages) {
  const full = pages.filter(p => p.length).length, need = Math.max(3, Math.ceil(full * 0.4)), times = new Map(), edge = p => { const s = [...p].sort((a, b) => b.y - a.y); return [...new Set([...s.slice(0, 2), ...s.slice(-2)])]; };
  const names = (l, n) => { const at = Math.round(l.y / 5) + ' ', nums = [...l.text.matchAll(/\d+/g)].slice(0, 4); return [at + l.text, ...nums.map(m => `${at}${l.text.slice(0, m.index)}<${+m[0] - n}>${l.text.slice(m.index + m[0].length)}`)]; };          // the same words, or with one number that counts on with the pages
  pages.forEach((p, n) => { for (const k of new Set(edge(p).flatMap(l => names(l, n)))) times.set(k, (times.get(k) ?? 0) + 1); }); const cut = new Set(), out = pages.map((p, n) => { const s = edge(p), ends = [s[0], s.at(-1)], drop = new Set(s.filter(l => names(l, n).some(k => times.get(k) >= need) || (full > 1 && NUMBERED.test(l.text) && ends.includes(l)))); for (const l of drop) if (!NUMBERED.test(l.text)) cut.add(l.text); return p.filter(l => !drop.has(l)); }); return { pages: out, cut: [...cut].filter((s, i, l) => l.findIndex(q => q.replace(/\d+/g, '#') === s.replace(/\d+/g, '#')) === i) };
}
/** Lines of all pages to paragraphs. A word cut at the end of a line is joined with \u00ad, see mend() in diff.js. */
export function fromLines(pages) {
  const out = []; for (const [n, lines] of pages.entries()) { const wide = Math.max(0, ...lines.map(l => l.end)), steps = lines.slice(1).map((l, i) => lines[i].y - l.y).filter(d => d > 0).sort((a, b) => a - b), step = steps[Math.floor(steps.length / 4)] ?? 0; lines.forEach((l, i) => {
    const up = lines[i - 1], last = out.at(-1), text = clean(l.text), mark = /^([•◦▪‣●○■□–-]|\(?(\d+(\.\d+)*|[a-z]|[ivx]+)[.)])\s/i.test(text), tab = l.text.includes('\t'); if (!text) return; const near = up ? up.y - l.y > 0 && up.y - l.y < Math.max(step * 1.35, l.h * 1.25) && Math.abs(up.h - l.h) < 1.5 : last && !/[.!?:]$/.test(last.text) && /^\p{Ll}/u.test(text), full = up ? up.end > l.x + (wide - l.x) * 0.8 : true;
    if (last && !last.tab && !tab && !mark && near && full && (!up || l.x - up.x < l.h * 1.2)) last.text = /\p{L}-$/u.test(last.text) && /^\p{Ll}/u.test(text) ? last.text.slice(0, -1) + '\u00ad' + text : last.text + ' ' + text; else out.push({ k: tab ? 'row' : 'p', text, page: n + 1, tab }); }); }
  return out.map(({ tab, ...p }) => p);
}
