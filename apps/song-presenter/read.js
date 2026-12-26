// Turns files into songs: text, ChordPro, Word, PowerPoint (.pptx), OpenLyrics and OpenSong.
import { readSong, newSong, rightsOf } from './logic.js';
import { openZip } from './zip.js';
import { parseXml, kids, kid, all, textOf } from './xml.js';
import { readDocx, plainText } from './docs.js';
const bare = s => s.replace(/<(\/?)[\w.-]+:/g, '<$1'), nameOf = f => f.replace(/^.*[\\/]/, '').replace(/\.[^.]*$/, '').replace(/_/g, ' ').trim();
/** Text of a file in the usual encodings, or null when it is not text. */
export function textIn(b) { const wide = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : null; if (!wide && b.subarray(0, 20000).includes(0)) return null; try { return new TextDecoder(wide ?? 'utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } }
/** Text of one or several songs to song records. Songs are parted by a line of ===. */
export function songsFrom(s, name, newId) { return s.replace(/\r\n?/g, '\n').split(/^\s*={3,}\s*$/m).filter(p => p.trim()).map((p, i) => { const r = readSong(p), num = /^\s*(\d{1,4})[.):\s-]+(\S.*)$/.exec(r.title || (i ? '' : name)); return newSong(newId(), { title: num ? num[2] : r.title || (i ? r.secs[0]?.lines[0] ?? '' : name || r.secs[0]?.lines[0] || ''), number: num ? num[1] : '', author: r.author, rights: r.rights, ccli: r.ccli, text: toText(r) }); }).filter(x => x.text); }
const NAMES = { v: 'Verse', c: 'Chorus', p: 'Pre-chorus', b: 'Bridge', i: 'Intro', e: 'Ending' };
/** A song that was read, written down again neatly. Nothing but the words and headings. */
export function toText(r) { const once = r.secs.length === 1 && r.secs[0].k === 'v'; return r.secs.map((s, i) => { const same = r.secs.filter(x => x.k === s.k).length > 1 || s.k === 'v'; return (once ? '' : `[${s.k === 'x' ? s.name : NAMES[s.k] + (same ? ' ' + s.n : '')}]\n`) + s.lines.join('\n').replace(/\n---\n/g, '\n---\n'); }).join('\n\n'); }
/** Slides of a PowerPoint file as text, one list of lines per slide. */
export async function slidesIn(zip) {
  const pres = parseXml(bare(await zip.text('ppt/presentation.xml') ?? '')), rels = new Map(all(parseXml(bare(await zip.text('ppt/_rels/presentation.xml.rels') ?? '')), 'Relationship').map(r => [r.a.Id, 'ppt/' + r.a.Target.replace(/^\/?ppt\//, '').replace(/^\//, '')])), names = all(pres, 'sldId').map(s => rels.get(s.a['r:id'] ?? Object.entries(s.a).find(([k]) => /:id$/.test(k))?.[1])).filter(Boolean), out = [];
  for (const n of names) { const x = parseXml(bare(await zip.text(n) ?? '')), lines = [], heads = []; if (all(x, 'sld')[0]?.a.show === '0') continue; for (const sp of all(x, 'sp')) { const kind = all(sp, 'ph')[0]?.a.type ?? ''; if (['dt', 'ftr', 'sldNum'].includes(kind)) continue; for (const p of all(sp, 'txBody').flatMap(b => kids(b, 'p'))) { const s = p.c.map(q => (q.n === 'br' ? '\n' : q.n === 'r' || q.n === 'fld' ? textOf(kid(q, 't') ?? { c: [] }) : '')).join('').replace(/[\u000b\u2028]/g, '\n'); for (const l of s.split('\n')) if (l.trim()) (/^(ctrT|t)itle$/.test(kind) ? heads : lines).push(l.trim()); } } out.push({ heads, lines }); } return out;
}
/** PowerPoint words to one text: slides that say the same become one part. A title that repeats on every slide is the title. */
export function fromSlides(slides, name) {
  const count = new Map(); for (const s of slides) for (const l of new Set([...s.heads, ...s.lines])) count.set(l, (count.get(l) ?? 0) + 1); const often = slides.length > 3 ? [...count].filter(([, n]) => n >= slides.length * 0.8).map(([l]) => l) : [], first = slides[0], opens = first && slides.length > 1 && first.heads.length && first.lines.length <= 2, title = opens ? first.heads.join(' ') : often[0] ?? '', body = slides.slice(opens ? 1 : 0).map(s => [...s.heads, ...s.lines].filter(l => !often.includes(l) && l !== title)).filter(l => l.length);
  return { title: title || name, by: opens ? first.lines.join(', ') : '', text: body.map(l => l.join('\n')).join('\n\n') };
}
function openLyrics(x, name, newId) {
  const p = kid(x, 'properties'), of = n => all(p, n).map(textOf).map(s => s.trim()).filter(Boolean), lines = v => kids(v, 'lines').map(l => { const words = n => (typeof n === 'string' ? n.replace(/\s+/g, ' ') : n.n === 'br' ? '\n' : n.n === 'comment' ? '' : n.c.map(words).join('')); const old = kids(l, 'line'); return (old.length ? old.map(words).join('\n') : words(l)).split('\n').map(s => s.trim()).filter(Boolean).join('\n'); }).join('\n---\n'), verses = all(x, 'verse'), langs = [...new Set(verses.map(v => v.a.lang ?? ''))], text = lang => verses.filter(v => (v.a.lang ?? '') === lang).map(v => { const m = /^([a-z])(\d*)/i.exec(v.a.name ?? 'v1'), k = { v: 'v', c: 'c', b: 'b', p: 'p', e: 'e', i: 'i' }[m?.[1].toLowerCase()]; return `[${k ? NAMES[k] : 'Part ' + (v.a.name ?? '')}${k && (m[2] || k === 'v') ? ' ' + (m[2] || 1) : ''}]\n${lines(v)}`; }).join('\n\n'), order = (of('verseOrder')[0] ?? '').split(/\s+/).filter(Boolean).map(o => o.toUpperCase().replace(/^([CBPEI])1$/, '$1').replace(/^(V)$/, 'V1').replace(/[A-Z]$/, (c, i) => (i ? '' : c))).join(' '), book = all(p, 'songbook')[0];
  return [newSong(newId(), { title: of('title')[0] ?? name, other: of('title')[1] ?? '', author: [...new Set(of('author'))].join(', '), rights: rightsOf('© ' + (of('copyright')[0] ?? '')), ccli: of('ccliNo')[0] ?? '', number: book?.a.entry ?? '', text: text(langs[0]), text2: langs.length > 1 ? text(langs[1]) : '', order })];
}
function openSong(x, name, newId) { const of = n => textOf(all(x, n)[0] ?? { c: [] }).trim(), out = []; for (const l of of('lyrics').split(/\r?\n/)) { const m = /^\s*\[([A-Z])?([^\]]*)\]/.exec(l); if (m) { const k = { V: 'v', C: 'c', B: 'b', P: 'p', T: 'e', E: 'e' }[m[1]]; out.push('', `[${k ? `${NAMES[k]} ${m[2]}`.trim() : m[1] + m[2]}]`); } else if (/^[.;]/.test(l)) { /* chords and remarks */ } else if (/^\s*(\|\||---)/.test(l)) out.push('---'); else out.push(l.replace(/^\d(?=\S|\s)/, '').replace(/[|_]/g, '').trim()); } return [newSong(newId(), { title: of('title') || name, author: of('author'), rights: rightsOf('© ' + of('copyright')), ccli: of('ccli'), number: of('hymn_number'), order: of('presentation').toUpperCase().replace(/\bC1\b/g, 'C').replace(/\bT(\d*)\b/g, 'E$1').replace(/\bE1\b/g, 'E'), text: toText(readSong(out.join('\n'))) })]; }
/** Songs in a file. Throws when it can't be read. */
export async function readFile(name, b, newId) {
  const title = nameOf(name);
  if (b[0] === 0x50 && b[1] === 0x4b) {
    const zip = openZip(b); if (!zip) throw new Error('damaged'); if (zip.names.includes('ppt/presentation.xml')) { const s = fromSlides(await slidesIn(zip), title), r = readSong(s.text); if (!r.secs.length) return []; return [newSong(newId(), { title: s.title, author: r.author || s.by.replace(/^by\s+/i, ''), rights: r.rights, ccli: r.ccli, text: toText(r) })].map(x => ({ ...x, order: order(r) })); }
    const blocks = await readDocx(b); if (!blocks) throw new Error('not a document'); const heads = blocks.filter(x => x.t === 'h' && x.level === 1).length, out = []; for (const x of blocks) { if (!x.c) continue; const s = plainText(x.c).trimEnd(); if (x.t === 'h' && x.level === 1 && heads > 1) out.push('===', s, ''); else out.push(s, ''); } return songsFrom(join(out), heads > 1 ? '' : title, newId);
  }
  const s = textIn(b); if (s === null) throw new Error('not text'); if (/^\s*<\?xml|^\s*<song[\s>]/.test(s)) { const x = parseXml(bare(s)), song = all(x, 'song')[0]; if (!song) throw new Error('not a song'); return kid(song, 'properties') ? openLyrics(song, title, newId) : openSong(song, title, newId); }
  return songsFrom(s, title, newId);
}
/** Word paragraphs back to verses: single-line paragraphs belong together when empty ones part the verses. */
function join(l) { const lines = []; for (let i = 0; i < l.length; i += 2) lines.push(l[i], l[i + 1]); const paras = l.filter((x, i) => i % 2 === 0 || x), loose = paras.some((p, i) => !p && i && i < paras.length - 1) && paras.some(p => p && !p.includes('\n')); return loose ? paras.join('\n') : l.join('\n'); }
const order = r => (r.auto || r.order.every((x, i) => x === i) ? '' : r.order.map(i => r.secs[i].code).join(' '));
