// Written documents: Word, web pages, Markdown and plain text. All are turned into one simple list of blocks first:
// { t: 'h' | 'p' | 'li' | 'quote' | 'code' | 'table' | 'hr', c: [pieces], level, ordered, rows, text, align: 'center' | 'right' }, piece: { text, b, i, code, href, img, br }.
// Pictures read from Word also have w and h in points. For writing Word: pieces can have u, size (points) and color, pictures with w and h (PNG or JPEG) are put in, and a block with next: true starts a new page. Tables can have cols (widths, any numbers) and bare: true (no lines); wide: true turns the paper.
import { parseXml, kid, kids, all, textOf, escape } from './xml.js';
import { openZip, makeZip } from './zip.js';

const safeLink = h => (/^(https?:|mailto:|tel:|#)/i.test((h ?? '').trim()) ? h.trim() : null);
/** Joins neighbours that look the same and drops empty ones. */
export function tidy(list) {
  const out = []; for (const x of list) { const p = out.at(-1); if (!x.img && !x.br && !x.text) continue; if (p && !x.img && !x.br && !p.img && !p.br && ['b', 'i', 'u', 'code', 'href'].every(k => (p[k] || '') === (x[k] || ''))) p.text += x.text; else out.push({ ...x }); }
  return out;
}
export const plainText = list => list.map(x => (x.br ? '\n' : x.img ? '' : x.text)).join('');

/* ---------- Word in ---------- */
const on = n => !!n && !['0', 'false', 'none', 'off'].includes(n.a['w:val'] ?? '1');
const KIND = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };
const base64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export async function readDocx(bytes) {
  const zip = openZip(bytes), main = zip && await zip.text('word/document.xml'); if (!main) return null; const get = async n => parseXml(await zip.text(n) ?? '');
  const rels = Object.fromEntries(all(await get('word/_rels/document.xml.rels'), 'Relationship').map(r => [r.a.Id, r.a])), styles = {}, lists = {}, pictures = {};
  for (const s of all(await get('word/styles.xml'), 'w:style')) { const p = kid(s, 'w:pPr'); styles[s.a['w:styleId']] = { name: (kid(s, 'w:name')?.a['w:val'] ?? '').toLowerCase(), base: kid(s, 'w:basedOn')?.a['w:val'], outline: kid(p, 'w:outlineLvl')?.a['w:val'], num: kid(p, 'w:numPr'), look: kid(s, 'w:rPr') }; }
  const numbering = await get('word/numbering.xml'), shapes = {}; for (const a of all(numbering, 'w:abstractNum')) shapes[a.a['w:abstractNumId']] = Object.fromEntries(kids(a, 'w:lvl').map(l => [l.a['w:ilvl'], kid(l, 'w:numFmt')?.a['w:val'] ?? 'decimal'])); for (const n of kids(kid(numbering, 'w:numbering'), 'w:num')) lists[n.a['w:numId']] = shapes[kid(n, 'w:abstractNumId')?.a['w:val']] ?? {};
  for (const id of new Set([...main.matchAll(/r:(?:embed|id)="([^"]+)"/g)].map(m => m[1]))) { const t = rels[id]; if (!/\/image$/.test(t?.Type ?? '') || t.TargetMode === 'External') continue; const kind = KIND[t.Target.split('.').pop().toLowerCase()], data = kind && await zip.read(t.Target.startsWith('/') ? t.Target.slice(1) : 'word/' + t.Target); if (data) pictures[id] = `data:${kind};base64,${base64(data)}`; }
  const chain = id => { const out = []; for (let s = styles[id]; s && out.length < 12; s = styles[s.base]) out.push(s); return out; };
  const runs = (node, href, out) => {
    for (const x of node.c) {
      if (['w:del', 'w:moveFrom', 'mc:Fallback', 'w:txbxContent'].includes(x.n)) continue;
      if (x.n === 'w:hyperlink') runs(x, safeLink(rels[x.a['r:id']]?.Target) ?? href, out);
      else if (x.n === 'w:r') {
        const p = kid(x, 'w:rPr'), named = chain(kid(p, 'w:rStyle')?.a['w:val']), is = k => on(kid(p, k) ?? named.map(s => kid(s.look, k)).find(Boolean)), look = { b: is('w:b'), i: is('w:i'), href }; if (on(kid(p, 'w:vanish'))) continue;
        for (const y of x.c) { if (y.n === 'w:t') out.push({ text: textOf(y), ...look }); else if (y.n === 'w:tab') out.push({ text: '\t', ...look }); else if (y.n === 'w:noBreakHyphen') out.push({ text: '-', ...look }); else if (y.n === 'w:br' || y.n === 'w:cr') { if (!y.a['w:type'] || y.a['w:type'] === 'textWrapping') out.push({ br: true }); } else if (y.n) for (const z of [...all({ c: [y] }, 'a:blip').map(q => q.a['r:embed']), ...all({ c: [y] }, 'v:imagedata').map(q => q.a['r:id'])]) if (pictures[z]) { const far = all({ c: [y] }, 'wp:extent')[0]?.a; out.push({ img: pictures[z], text: '', ...(far && { w: far.cx / 12700, h: far.cy / 12700 }) }); } }
      } else if (x.n && !x.n.endsWith('Pr')) runs(x, href, out);
    }
    return out;
  };
  const block = node => {
    const out = [];
    for (const x of node.c) {
      if (x.n === 'w:p') {
        const p = kid(x, 'w:pPr'), line = chain(kid(p, 'w:pStyle')?.a['w:val']), c = tidy(runs(x, undefined, [])), num = kid(p, 'w:numPr') ?? line.find(s => s.num)?.num, id = kid(num, 'w:numId')?.a['w:val'], depth = +(kid(num, 'w:ilvl')?.a['w:val'] ?? 0); const side = { center: 'center', right: 'right', end: 'right' }[kid(p, 'w:jc')?.a['w:val']], put = b => out.push(side ? { ...b, align: side } : b); if (!c.length) continue;
        const named = line.map(s => s.name.match(/^heading (\d)/)?.[1]).find(Boolean), outline = kid(p, 'w:outlineLvl')?.a['w:val'] ?? line.find(s => s.outline !== undefined)?.outline, level = line[0]?.name === 'title' ? 1 : named ? +named : outline !== undefined && +outline < 9 ? +outline + 1 : 0;
        if (level) put({ t: 'h', level: Math.min(6, level), c: c.map(y => ({ ...y, b: false })) }); else if (id && id !== '0') put({ t: 'li', level: depth, ordered: !['bullet', 'none'].includes(lists[id]?.[depth] ?? 'bullet'), c }); else put({ t: /quot|block text/.test(line[0]?.name ?? '') ? 'quote' : 'p', c });
      } else if (x.n === 'w:tbl') { const rows = kids(x, 'w:tr').map(r => r.c.flatMap(y => (y.n === 'w:sdt' ? kids(kid(y, 'w:sdtContent'), 'w:tc') : y.n === 'w:tc' ? [y] : [])).flatMap(cell => [block(cell).flatMap((b, i) => [...(i ? [{ br: true }] : []), ...(b.c ?? (b.rows ?? []).flat(2))]), ...Array(Math.min(50, Math.max(0, +(kid(kid(cell, 'w:tcPr'), 'w:gridSpan')?.a['w:val'] ?? 1) - 1))).fill([])])); const head = !!all({ c: kids(kids(x, 'w:tr')[0], 'w:trPr') }, 'w:tblHeader').length; if (head) rows[0] = rows[0].map(c => c.map(y => ({ ...y, b: false }))); if (rows.length) out.push({ t: 'table', rows, head }); }
      else if (['w:sdt', 'w:sdtContent', 'w:ins', 'w:customXml', 'w:smartTag'].includes(x.n)) out.push(...block(x));
    }
    return out;
  };
  return block(all(parseXml(main), 'w:body')[0] ?? { c: [] });
}

/* ---------- Markdown and text in ---------- */
export function readInline(s, look = {}) {
  const out = [], re = /\\([\\`*_{}[\]()#+\-.!|>~])|(`+)([\s\S]*?[^`])\2(?!`)|!\[([^\]]*)\]\(([^)\s]*)[^)]*\)|\[((?:[^\][]|\[[^\]]*\])*)\]\(<?([^)\s>]*)>?[^)]*\)|<(https?:[^>\s]+)>|(\*\*|__)(?=\S)([\s\S]*?\S)\9|(\*|_)(?=\S)([\s\S]*?\S)\11(?![\w])| {2,}\n|\\\n|<br\s*\/?>/g; let at = 0;
  const say = (text, more) => { if (text) out.push({ text, ...look, ...more }); };
  for (const m of s.matchAll(re)) {
    if (m[11] === '_' && /\w/.test(s[m.index - 1] ?? '')) continue; if (m.index < at) continue; say(s.slice(at, m.index).replace(/\n/g, ' ')); at = m.index + m[0].length;
    if (m[1]) say(m[1]); else if (m[2]) say(m[3].trim(), { code: true }); else if (m[5] !== undefined) say(m[4]); else if (m[7] !== undefined) out.push(...readInline(m[6], { ...look, href: safeLink(m[7]) ?? undefined })); else if (m[8]) say(m[8], { href: m[8] });
    else if (m[9]) out.push(...readInline(m[10], { ...look, b: true })); else if (m[11]) out.push(...readInline(m[12], { ...look, i: true })); else out.push({ br: true });
  }
  say(s.slice(at).replace(/\n/g, ' ')); return tidy(out);
}
const cells = l => l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(x => readInline(x.trim().replace(/\\\|/g, '|')));
export function readMarkdown(s) {
  const L = s.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').split('\n'), out = []; let para = [], open = false;
  const flush = () => { if (para.length) out.push({ t: 'p', c: readInline(para.join('\n')) }); para = []; };
  for (let i = 0; i < L.length; i++) {
    const l = L[i], fence = l.match(/^\s*(```+|~~~+)/), head = l.match(/^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/), item = l.match(/^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/);
    if (fence) { flush(); const body = []; for (i++; i < L.length && !L[i].trim().startsWith(fence[1]); i++) body.push(L[i]); out.push({ t: 'code', text: body.join('\n') }); open = false; }
    else if (!l.trim()) { flush(); open = false; }
    else if (head) { flush(); out.push({ t: 'h', level: head[1].length, c: readInline(head[2]) }); open = false; }
    else if (para.length === 1 && /^\s*(=+|-+)\s*$/.test(l)) { out.push({ t: 'h', level: l.includes('=') ? 1 : 2, c: readInline(para[0]) }); para = []; }
    else if (/^ {0,3}([-*_])\s*(\1\s*){2,}$/.test(l)) { flush(); out.push({ t: 'hr' }); open = false; }
    else if (l.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(L[i + 1] ?? '') && L[i + 1].includes('|')) { flush(); const rows = [cells(l)]; for (i += 2; i < L.length && L[i].includes('|'); i++) rows.push(cells(L[i])); i--; out.push({ t: 'table', rows, head: true }); }
    else if (item && !para.length) { const wide = item[1].replace(/\t/g, '    ').length; out.push({ t: 'li', level: Math.min(8, Math.floor(wide / 2)), wide, ordered: /\d/.test(item[2]), c: readInline(item[3].replace(/^\[ \]/, '☐').replace(/^\[x\]/i, '☑')) }); open = true; }
    else if (open && /^\s/.test(l)) out.at(-1).c = tidy([...out.at(-1).c, { text: ' ' }, ...readInline(l.trim())]);
    else if (/^\s*>/.test(l)) { flush(); const q = readInline(l.replace(/^\s*>\s?/, '')), last = out.at(-1); if (last?.t === 'quote' && /^\s*>/.test(L[i - 1] ?? '')) last.c = tidy([...last.c, { text: ' ' }, ...q]); else out.push({ t: 'quote', c: q }); }
    else para.push(l);
  }
  flush(); let steps = []; for (const b of out) { if (b.t !== 'li') { steps = []; continue; } while (steps.length && steps.at(-1) > b.wide) steps.pop(); if (steps.at(-1) !== b.wide) steps.push(b.wide); b.level = steps.length - 1; delete b.wide; }   // nesting follows the indents really used
  return out;
}
export const readText = s => s.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).filter(p => p.trim()).map(p => ({ t: 'p', c: tidy(p.replace(/^\n+|\s+$/g, '').split('\n').flatMap((l, i) => (i ? [{ br: true }, { text: l }] : [{ text: l }]))) }));

/* ---------- web page in (a parsed page from the browser, so nothing in it can run) ---------- */
const BLOCKS = 'ADDRESS ARTICLE ASIDE BLOCKQUOTE BODY CENTER DD DETAILS DIV DL DT FIELDSET FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN NAV OL P PRE SECTION SUMMARY TABLE UL'.split(' ');
export function readPage(body) {
  const out = []; let now = [];
  const flush = (make = c => ({ t: 'p', c })) => { let c = tidy(now); now = []; while (c.length && (c[0].br || (c[0].text !== undefined && !c[0].img && !c[0].text.trim()))) c.shift(); while (c.length && (c.at(-1).br || (!c.at(-1).img && !c.at(-1).text.trim()))) c.pop(); if (!c.length) return; if (!c[0].img) c[0].text = c[0].text.trimStart(); if (!c.at(-1).img) c.at(-1).text = c.at(-1).text.trimEnd(); out.push(make(c)); };
  const walk = (node, look, make, depth) => {
    for (const x of node.childNodes) {
      if (x.nodeType === 3) { let s = x.data.replace(/[ \t\r\n\f]+/g, ' '); if (s[0] === ' ' && (!now.length || now.at(-1).br || /\s$/.test(now.at(-1).text ?? ''))) s = s.slice(1); if (s) now.push({ text: s, ...look }); continue; }
      if (x.nodeType !== 1) continue; const n = x.nodeName.toUpperCase();
      if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'SVG', 'IFRAME', 'OBJECT', 'BUTTON', 'SELECT', 'INPUT', 'TEXTAREA', 'TITLE'].includes(n) || x.hasAttribute('hidden')) continue;
      if (n === 'BR') now.push({ br: true }); else if (n === 'IMG') { const s = x.getAttribute('src') ?? ''; if (/^data:image\//.test(s)) now.push({ img: s, text: x.getAttribute('alt') ?? '' }); else if (x.getAttribute('alt')) now.push({ text: x.getAttribute('alt'), ...look }); }
      else if (n === 'HR') { flush(make); out.push({ t: 'hr' }); } else if (n === 'PRE') { flush(make); out.push({ t: 'code', text: x.textContent.replace(/\n$/, '') }); }
      else if (n === 'TABLE') { flush(make); const rows = [...x.querySelectorAll('tr')].filter(r => r.closest('table') === x).map(r => [...r.children].map(c => readPage(c).flatMap((b, i) => [...(i ? [{ br: true }] : []), ...(b.c ?? (b.rows ?? []).flat(2))]))); if (rows.length) out.push({ t: 'table', rows, head: !!x.querySelector('th') }); }
      else if (BLOCKS.includes(n)) { flush(make); const h = n.match(/^H([1-6])$/), list = n === 'UL' || n === 'OL'; let used = false; const mk = h ? c => ({ t: 'h', level: +h[1], c }) : n === 'BLOCKQUOTE' ? c => ({ t: 'quote', c }) : n === 'LI' ? c => { const first = !used; used = true; return first ? { t: 'li', level: Math.max(0, depth - 1), ordered: x.parentNode?.nodeName.toUpperCase() === 'OL', c } : { t: 'p', c }; } : n === 'P' || n === 'DIV' ? make : make; walk(x, look, mk, list ? depth + 1 : depth); flush(mk); }
      else walk(x, { ...look, ...(['B', 'STRONG', 'TH'].includes(n) && { b: true }), ...(['I', 'EM', 'CITE'].includes(n) && { i: true }), ...(['CODE', 'KBD', 'SAMP', 'TT'].includes(n) && { code: true }), ...(n === 'A' && safeLink(x.getAttribute('href')) && { href: safeLink(x.getAttribute('href')) }) }, make, depth);
    }
  };
  walk(body, {}, undefined, 0); flush(); return out;
}

/* ---------- out ---------- */
const inlineHtml = list => list.map(x => { if (x.br) return '<br>'; if (x.img) return `<img src="${escape(x.img)}" alt="${escape(x.text)}">`; let s = escape(x.text); if (x.code) s = `<code>${s}</code>`; if (x.i) s = `<em>${s}</em>`; if (x.b) s = `<strong>${s}</strong>`; return x.href ? `<a href="${escape(x.href)}">${s}</a>` : s; }).join('');
export function toHtml(blocks, title) {
  let s = ''; const open = [], close = to => { while (open.length > to) s += `</li></${open.pop()}>`; };
  for (const b of blocks) {
    if (b.t === 'li') { const tag = b.ordered ? 'ol' : 'ul', d = Math.min(b.level, open.length) + 1; close(d); if (open.length === d && open[d - 1] !== tag) close(d - 1); if (open.length === d) s += '</li>'; else { s += `\n<${tag}>`; open.push(tag); } s += `\n<li>${inlineHtml(b.c)}`; continue; }
    close(0); s += '\n' + (b.t === 'h' ? `<h${b.level}>${inlineHtml(b.c)}</h${b.level}>` : b.t === 'quote' ? `<blockquote><p>${inlineHtml(b.c)}</p></blockquote>` : b.t === 'code' ? `<pre><code>${escape(b.text)}</code></pre>` : b.t === 'hr' ? '<hr>' : b.t === 'table' ? `<table>\n${b.rows.map((r, i) => `<tr>${r.map(c => (b.head && !i ? `<th>${inlineHtml(c)}</th>` : `<td>${inlineHtml(c)}</td>`)).join('')}</tr>`).join('\n')}\n</table>` : `<p>${inlineHtml(b.c)}</p>`);
  }
  close(0);
  return `<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escape(title)}</title>\n<style>body{max-width:44rem;margin:2rem auto;padding:0 1rem;font:17px/1.6 system-ui,sans-serif;color:#1a1a1a}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:.4em .7em;text-align:left;vertical-align:top}pre{overflow:auto;background:#f4f4f4;padding:1em}blockquote{margin-left:0;padding-left:1em;border-left:3px solid #bbb}</style>\n</head>\n<body>${s}\n</body>\n</html>\n`;
}
/** Counts numbered lists: each level on its own, starting again when the list changes or ends. */
function counter() {
  let at = []; return b => { if (!b) { at = []; return 0; } at.length = Math.min(at.length, b.level + 1); const x = at[b.level]; at[b.level] = x && x.ordered === b.ordered ? { n: x.n + 1, ordered: b.ordered } : { n: 1, ordered: b.ordered }; return at[b.level].n; };
}
const mdText = s => s.replace(/([\\`*_[\]<|])/g, '\\$1');
const inlineMd = list => list.map(x => { if (x.br) return '  \n'; if (x.img) return ''; if (x.code) return '`' + x.text + '`'; const [, a, body, z] = x.text.match(/^(\s*)([\s\S]*?)(\s*)$/); if (!body) return x.text; const k = (x.b ? '**' : '') + (x.i ? '*' : ''); let s = k + mdText(body) + [...k].reverse().join(''); if (x.href) s = `[${s}](${x.href.replace(/[()\s]/g, encodeURIComponent)})`; return a + s + z; }).join('');
export function toMarkdown(blocks) {
  let s = '', last = null; const number = counter();
  for (const b of blocks) {
    let line = b.c ? inlineMd(b.c).trim() : ''; if (b.c && !line) continue; if (b.t === 'h') line = '#'.repeat(b.level) + ' ' + line.replace(/\s*\n\s*/g, ' '); else if (b.t === 'quote') line = '> ' + line.replace(/\n/g, '\n> '); else if (b.t === 'code') line = '```\n' + b.text + '\n```'; else if (b.t === 'hr') line = '---';
    else if (b.t === 'li') { const n = number(b); line = '    '.repeat(b.level) + (b.ordered ? n + '. ' : '- ') + line.replace(/\n/g, '\n' + '    '.repeat(b.level + 1)); }
    else if (b.t === 'table') { const w = Math.max(...b.rows.map(r => r.length)), row = r => '| ' + Array.from({ length: w }, (_, i) => inlineMd(r[i] ?? []).replace(/\s*\n\s*/g, ' ').trim()).join(' | ') + ' |'; line = [row(b.rows[0]), '|' + ' --- |'.repeat(w), ...b.rows.slice(1).map(row)].join('\n'); }
    else line = line.replace(/^(\s*)(#{1,6}\s|[-+]\s|>|\d+[.)]\s)/, (_, a, x) => a + (/\d/.test(x) ? x.replace(/([.)])/, '\\$1') : '\\' + x));
    s += (s ? (b.t === 'li' && last?.t === 'li' && (b.level || last.level || b.ordered === last.ordered) ? '\n' : '\n\n') : '') + line; last = b; if (b.t !== 'li') number(null);
  }
  return s + '\n';
}
export function toText(blocks) {
  let s = '', last = null; const number = counter();
  for (const b of blocks) {
    let line = b.c ? plainText(b.c).trim() : b.t === 'code' ? b.text : b.t === 'hr' ? '----------' : b.rows.map(r => r.map(c => plainText(c).replace(/\s*\n\s*/g, ' ')).join('\t')).join('\n'); if (!line) continue;
    if (b.t === 'li') { const n = number(b); line = '  '.repeat(b.level) + (b.ordered ? n + '. ' : '- ') + line; }
    s += (s ? (b.t === 'li' && last?.t === 'li' && (b.level || last.level || b.ordered === last.ordered) ? '\n' : '\n\n') : '') + line; last = b; if (b.t !== 'li') number(null);
  }
  return s + '\n';
}
const W = 'http://schemas.openxmlformats.org/', DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
const mediaName = (s, i) => `p${i + 1}.${/^data:image\/(\w+)/.exec(s)[1]}`;
/** A picture for a run in Word: rel is its id in the list of links, w and h in points. */
export const drawing = (rel, id, w, h) => { const cx = Math.round(w * 12700), cy = Math.round(h * 12700), D = 'http://schemas.openxmlformats.org/drawingml/2006/'; return `<w:drawing><wp:inline xmlns:wp="${D}wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Picture ${id}"/><a:graphic xmlns:a="${D}main"><a:graphicData uri="${D}picture"><pic:pic xmlns:pic="${D}picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="${W}officeDocument/2006/relationships" r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`; };
/** letter: US Letter paper instead of A4. margin: in twentieths of a point. tight: no space between bullet points. size: letters in points, gap: space after each paragraph in points. A block with hang (twentieths of a point) starts its first line further left, double: twice the space between lines. A piece with ins or del is written as a tracked change, a paragraph with mark: 'ins' | 'del' as a whole added or removed one. */
export function writeDocx(blocks, { letter = false, margin = 1440, tight = false, author = 'Document', size = 11, gap = 8, wide = false } = {}) {
  const file = (name, s) => ({ name, data: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + s) }), links = [], starts = [], pics = [];
  let edits = 0; const edit = (x, s) => (x.ins || x.del ? `<w:${x.ins ? 'ins' : 'del'} w:id="${++edits}" w:author="${escape(author)}">${x.del ? s.replace(/<(\/?)w:t(?=[ >])/g, '<$1w:delText') : s}</w:${x.ins ? 'ins' : 'del'}>` : s), run = x => edit(x, plainRun(x));     // pieces with ins or del become tracked changes
  const plainRun = x => (x.br ? '<w:r><w:br/></w:r>' : x.img ? picture(x) : `<w:r><w:rPr>${x.href ? '<w:rStyle w:val="Hyperlink"/>' : ''}${x.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>' : ''}${x.b ? '<w:b/>' : ''}${x.i ? '<w:i/>' : ''}${x.color ? `<w:color w:val="${x.color.slice(1)}"/>` : ''}${x.size ? `<w:sz w:val="${Math.round(x.size * 2)}"/>` : ''}${x.u ? '<w:u w:val="single"/>' : ''}</w:rPr>${x.text.split('\t').map(t => `<w:t xml:space="preserve">${escape(t)}</w:t>`).join('<w:tab/>')}</w:r>`);
  const picture = x => { if (!x.w || !/^data:image\/(png|jpeg);base64,/.test(x.img)) return ''; let i = pics.indexOf(x.img); if (i < 0) i = pics.push(x.img) - 1; return `<w:r>${drawing(`pic${i + 1}`, ++edits, x.w, x.h)}</w:r>`; };
  const line = (c, look = '', mark) => `<w:p>${(look || mark || '') && `<w:pPr>${look}${mark ? `<w:rPr><w:${mark} w:id="${++edits}" w:author="${escape(author)}"/></w:rPr>` : ''}</w:pPr>`}${c.map(x => { if (!x.href || x.href[0] === '#') return run({ ...x, href: null }); links.push(x.href); return `<w:hyperlink r:id="link${links.length}">${run(x)}</w:hyperlink>`; }).join('')}</w:p>`; let last = null;
  const body = blocks.map(b => {
    const before = last; last = b; const lead = b.next ? '<w:pageBreakBefore/>' : '', side = `${b.double ? '<w:spacing w:after="0" w:line="480" w:lineRule="auto"/>' : ''}${b.hang ? `<w:ind w:left="${b.hang}" w:hanging="${b.hang}"/>` : ''}${b.align ? `<w:jc w:val="${b.align}"/>` : ''}`;
    if (b.t === 'h') return line(b.c, `<w:pStyle w:val="Heading${b.level}"/>${lead}${side}`, b.mark); if (b.t === 'quote') return line(b.c, '<w:pStyle w:val="Quote"/>'); if (b.t === 'hr') return line([], '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="AAAAAA"/></w:pBdr>'); if (b.t === 'code') return line(b.text.split('\n').flatMap((t, i) => [...(i ? [{ br: true }] : []), { text: t, code: true }]));
    if (b.t === 'li') { if (b.ordered && (before?.t !== 'li' || (before.level === b.level && !before.ordered) || !starts.length)) starts.push(1); return line(b.c, `${lead}<w:numPr><w:ilvl w:val="${Math.min(8, b.level)}"/><w:numId w:val="${b.ordered ? starts.length + 1 : 1}"/></w:numPr>${tight ? '<w:contextualSpacing/>' : ''}${side}`, b.mark); }
    if (b.t === 'table') { const w = Math.max(1, ...b.rows.map(r => r.length)), all = b.cols?.length === w ? (wide ? (letter ? 15840 : 16838) : letter ? 12240 : 11906) - 2 * margin : 9000, sum = b.cols?.length === w ? b.cols.reduce((a, c) => a + c, 0) : w, each = k => Math.floor(all * (b.cols?.length === w ? b.cols[k] : 1) / sum); return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="${b.bare ? 'nil' : 'single'}" w:sz="4" w:space="0" w:color="999999"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${Array.from({ length: w }, (_, k) => `<w:gridCol w:w="${each(k)}"/>`).join('')}</w:tblGrid>${b.rows.map((r, i) => `<w:tr>${b.head && !i ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${Array.from({ length: w }, (_, k) => `<w:tc><w:tcPr><w:tcW w:w="${each(k)}" w:type="dxa"/></w:tcPr>${line((r[k] ?? []).map(x => (b.head && !i ? { ...x, b: true } : x)))}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl><w:p/>`; }
    return line(b.c, lead + side, b.mark);
  }).join('');
  const level = (n, bullet) => `<w:lvl w:ilvl="${n}"><w:start w:val="1"/><w:numFmt w:val="${bullet ? 'bullet' : 'decimal'}"/><w:lvlText w:val="${bullet ? '•' : `%${n + 1}.`}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (n + 1)}" w:hanging="360"/></w:pPr></w:lvl>`, nine = b => Array.from({ length: 9 }, (_, n) => level(n, b)).join(''), ns = `xmlns:w="${W}wordprocessingml/2006/main" xmlns:r="${W}officeDocument/2006/relationships"`, T = W + 'officeDocument/2006/relationships/';
  return makeZip([
    file('[Content_Types].xml', `<Types xmlns="${W}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${pics.length ? '<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>' : ''}<Override PartName="/word/document.xml" ContentType="${DOCX}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${DOCX}styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${DOCX}numbering+xml"/></Types>`),
    file('_rels/.rels', `<Relationships xmlns="${W}package/2006/relationships"><Relationship Id="rId1" Type="${T}officeDocument" Target="word/document.xml"/></Relationships>`),
    file('word/document.xml', `<w:document ${ns}><w:body>${body}<w:sectPr><w:pgSz ${wide ? `w:w="${letter ? 15840 : 16838}" w:h="${letter ? 12240 : 11906}" w:orient="landscape"` : `w:w="${letter ? 12240 : 11906}" w:h="${letter ? 15840 : 16838}"`}/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`),
    file('word/_rels/document.xml.rels', `<Relationships xmlns="${W}package/2006/relationships"><Relationship Id="rId1" Type="${T}styles" Target="styles.xml"/><Relationship Id="rId2" Type="${T}numbering" Target="numbering.xml"/>${links.map((h, i) => `<Relationship Id="link${i + 1}" Type="${T}hyperlink" Target="${escape(h)}" TargetMode="External"/>`).join('')}${pics.map((s, i) => `<Relationship Id="pic${i + 1}" Type="${T}image" Target="media/${mediaName(s, i)}"/>`).join('')}</Relationships>`),
    ...pics.map((s, i) => ({ name: `word/media/${mediaName(s, i)}`, data: Uint8Array.from(atob(s.slice(s.indexOf(',') + 1)), c => c.charCodeAt(0)) })),
    file('word/styles.xml', `<w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="${Math.round(size * 2)}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="${Math.round(gap * 20)}" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${[36, 30, 26, 24, 22, 22].map((z, i) => `<w:style w:type="paragraph" w:styleId="Heading${i + 1}"><w:name w:val="heading ${i + 1}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${i}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${z}"/></w:rPr></w:style>`).join('')}<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="567"/></w:pPr><w:rPr><w:i/></w:rPr></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`),
    file('word/numbering.xml', `<w:numbering ${ns}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${nine(true)}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="multilevel"/>${nine(false)}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${starts.map((_, i) => `<w:num w:numId="${i + 2}"><w:abstractNumId w:val="1"/>${Array.from({ length: 9 }, (_, n) => `<w:lvlOverride w:ilvl="${n}"><w:startOverride w:val="1"/></w:lvlOverride>`).join('')}</w:num>`).join('')}</w:numbering>`),
  ], DOCX + 'document');
}
