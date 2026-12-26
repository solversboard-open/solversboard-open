// A Word document (blocks of docs.js) becomes parts of a report: chapters are found by headings, by lines such as “CHAPTER ONE” and by numbers such as 1.1.
import { newId, pieces, plainOf } from './logic.js';

const COUNT = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d{1,2}|[ivx]{1,5}', CHAPTER = new RegExp(`^(?:chapter|kapitel|chapitre|cap[ií]tulo)\\s+(?:${COUNT})\\b[\\s:.–—-]*(.*)$`, 'i');
const FRONT = /^(certification|certificate|declaration|approval( page)?|dedication|acknowledge?ments?|abstract|executive summary|summary|preface|foreword|(list of )?(abbreviations|acronyms|symbols)|glossary)\s*:?$/i, SKIP = /^((table of )?contents|list of (tables|figures|plates|charts))\s*:?$/i, REFS = /^(references?|bibliography|works cited|reference list|list of references)\s*:?$/i, EXTRA = /^appendi(?:x|ces)\b\s*([a-z]|\d{1,2}|[ivx]+)?\b[\s:.–—-]*(.*)$/i, LINE = /(\.{3,}|\t|…)\s*([ivxlc]+|\d+)\s*$/i, NUMBER = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?\.?[\s\t]+(\S.{1,110})$/;
const neat = s => { s = s.replace(/\s+/g, ' ').trim(); return s.length > 3 && s === s.toUpperCase() && /[A-Z]/.test(s) ? s.toLowerCase().replace(/^(\W*)(\p{L})/u, (_, a, b) => a + b.toUpperCase()) : s; };
const words = c => pieces((c ?? []).flatMap(x => (x.br ? [{ br: true }] : x.img ? [] : [{ text: (x.text ?? '').replace(/\t/g, ' '), b: x.b, i: x.i, u: x.u, v: x.v }]))), cellOf = c => plainOf(words(c)).replace(/\s+/g, ' ').trim(), solid = c => { const l = c.filter(x => x.text?.trim()); return l.length > 0 && l.every(x => x.b); };
/** Blocks of docs.js as blocks of a report, without splitting them. savePic(address) gives the id of the kept picture. base: the heading level that becomes the larger heading. */
export async function toBlocks(list, savePic, base = 1) {
  const out = []; for (const b of list) {
    if (b.t === 'table') { const rows = b.rows.map(r => r.map(cellOf)); if (rows[0]?.length === 1 && rows.length === 1) { out.push({ t: 'p', c: words(b.rows[0][0]) }); continue; } const p = out.at(-1), m = p?.t === 'p' && /^table\s*[\dA-Z.]*\s*[:.–—-]*\s*(.*)$/i.exec(plainOf(p.c).trim()), named = m && plainOf(p.c).length < 200; if (named) out.pop(); out.push({ t: 'table', id: newId(), name: named ? m[1] : '', rows, head: b.head || rows.length > 1, source: '' }); continue; }
    if (b.t === 'hr') continue; if (b.t === 'code') { for (const l of b.text.split('\n')) if (l.trim()) out.push({ t: 'p', c: [{ text: l }] }); continue; }
    for (const x of b.c ?? []) if (x.img) { const id = await savePic(x.img); if (id) out.push({ t: 'pic', id: newId(), pic: id, name: '', source: '', size: x.w > 330 ? 'l' : x.w > 0 && x.w < 180 ? 's' : 'm' }); }
    const c = words(b.c), s = plainOf(c).trim(), before = out.at(-1); if (!s) continue; if (b.t === 'h') { out.push({ t: 'h', id: newId(), level: b.level <= base ? 1 : 2, c: [{ text: s.replace(/^\d+(\.\d+)*\.?\s+/, '') }] }); continue; } const n = b.t === 'p' && s.length < 120 && NUMBER.exec(s); if (n && (solid(c) || !/[.;,:]$/.test(n[4])) && !/^\d/.test(n[4])) { out.push({ t: 'h', id: newId(), level: n[3] ? 2 : 1, c: [{ text: neat(n[4]) }] }); continue; }
    const fig = b.t === 'p' && s.length < 220 && /^fig(?:ure|\.)?\s*[\dA-Z.]+\s*[:.–—-]*\s*(.*)$/i.exec(s); if (fig && before?.t === 'pic' && !before.name) { before.name = fig[1].trim(); continue; } const src = s.length < 220 && /^source\s*:\s*(.+)$/i.exec(s); if (src && (before?.t === 'pic' || before?.t === 'table') && !before.source) { before.source = src[1]; continue; }
    out.push(b.t === 'li' ? { t: 'li', level: Math.min(2, b.level ?? 0), ordered: !!b.ordered, c } : { t: b.t === 'quote' ? 'quote' : 'p', c, ...(b.align ? { align: b.align } : {}) });
  } return out;
}
/** The whole document: { parts, first: words that stood before the first part }. */
export async function fromWord(blocks, savePic) {
  const heads = blocks.filter(b => b.t === 'h').map(b => b.level), typed = blocks.some(b => b.c && CHAPTER.test(plainOf(words(b.c)).trim())), many = l => heads.filter(x => x === l).length, top = heads.length ? Math.min(...heads) : 0, L = !top ? 0 : many(top) === 1 && !typed && heads.length > 2 && plainOf(words(blocks.find(b => b.t === 'h' && b.level === top).c)).length > 0 && blocks.findIndex(b => b.t === 'h') < 3 && heads.some(x => x > top) ? Math.min(...heads.filter(x => x > top)) : top;
  const parts = [], first = []; let now = null, skip = false, waiting = false; const begin = (kind, name) => { now = { id: newId(), kind, name: neat(name).slice(0, 300), tip: '', raw: [] }; parts.push(now); skip = false; waiting = !name.trim(); };
  for (const b of blocks) {
    const c = b.c ? words(b.c) : null, s = c ? plainOf(c).trim() : '', short = s.length > 0 && s.length < 110, bold = c && (b.t === 'h' || solid(c) || (s === s.toUpperCase() && /[A-Z]{3}/.test(s))), had = b.c?.some(x => x.img);
    if (short && !had) {
      const raw = (b.c ?? []).map(x => (x.br ? '\n' : x.text ?? '')).join(''); if (LINE.test(raw.trim()) && (skip || !now)) continue; if (SKIP.test(s) && (bold || b.t === 'h')) { skip = true; now = null; waiting = false; continue; } const ch = CHAPTER.exec(s); if (ch && !/[.;]$/.test(ch[1])) { begin('chapter', ch[1]); continue; }
      if (waiting && now && !NUMBER.test(s)) { now.name = neat(s.replace(/^\d+(\.\d+)*\.?\s+/, '')).slice(0, 300); waiting = false; continue; } if (FRONT.test(s) && (bold || b.align === 'center') && !parts.some(p => p.kind === 'chapter')) { begin('front', s.replace(/:$/, '')); continue; } if (REFS.test(s) && (bold || b.align === 'center')) { begin('end', s.replace(/:$/, '')); continue; } const ex = EXTRA.exec(s); if (ex && (bold || b.align === 'center')) { begin('appendix', ex[2] || (ex[1] ? '' : 'Appendix')); continue; }
      if (b.t === 'h' && b.level <= L && !typed) { begin('chapter', s.replace(/^\d+(\.\d+)*\.?\s+/, '')); continue; }
    }
    if (s) waiting = false; if (skip) { if (!s || LINE.test(s) || short) continue; skip = false; } if (!now) { if (s || had || b.t === 'table') first.push(b); continue; } now.raw.push(b);
  }
  if (!parts.length && first.length) { parts.push({ id: newId(), kind: 'chapter', name: '', tip: '', raw: first.splice(0) }); } const under = Math.min(...parts.flatMap(p => p.raw.filter(b => b.t === 'h').map(b => b.level)), 9); for (const p of parts) { p.blocks = await toBlocks(p.raw, savePic, under); delete p.raw; if (p.kind === 'chapter' && !p.name && p.blocks[0]?.t === 'h') p.name = plainOf(p.blocks.shift().c); }
  return { parts, first: first.map(b => (b.c ? plainOf(words(b.c)).trim() : '')).filter(Boolean) };
}
