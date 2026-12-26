// Songs with chords: reading what people type or paste, moving to another key, writing back. No browser features.
import { readChord, moveChord, numberOf, guessKey, readKey, moveKey, keyName } from './notes.js';
const ALONE = /^(?:N\.?C\.?|%|\|+:?|:?\|+|[-–/.]+|[x×]\d+|\d+[x×]|\(|\)|\*+)$/i, HEAD = /^\s*\[?\(?((?:verse|chorus|bridge|intro|outro|refrain|pre-?chorus|tag|ending|interlude|instrumental|solo|coda|vamp|hook|call|response|leader|all|turnaround|strophe|couplet|coro|estribillo)\b[^\]\n]{0,24})\)?\]?\s*:?\s*$/i;
const TAB = /^\s*[A-Ge]?[#b]?\s*\|[-\dhpbrsx/\\~|() ^v=*.]{6,}$/, strip = s => s.replace(/^[(|]+(?=[A-G])|[)|,]+$/g, '');
/** Is this line only chords? */
export function isChords(line) { const l = line.trim().split(/\s+/).filter(Boolean); if (!l.length) return false; const n = l.filter(x => readChord(strip(x))).length; return n > 0 && l.every(x => ALONE.test(x) || readChord(strip(x))) && !(l.length === 1 && /^(A|a|Am|I)$/.test(l[0]) && line.trim() === 'a'); }
/** [C]words → [{ chord, text }]. */
function inline(line) { const out = [], bits = line.split(/\[([^\]\n]{1,14})\]/); if (bits[0]) out.push({ chord: '', text: bits[0] }); for (let i = 1; i < bits.length; i += 2) out.push({ chord: bits[i].trim(), text: bits[i + 1] }); return out; }
/** Chords in the line above, put over the words by their place. */
function over(chords, words) { const w = words.replace(/\t/g, '    '), all = [...chords.replace(/\t/g, '    ').matchAll(/\S+/g)], out = []; if (!all.length) return [{ chord: '', text: w }]; if (all[0].index > 0) out.push({ chord: '', text: w.slice(0, all[0].index).padEnd(w.length < all[0].index ? all[0].index : 0) }); all.forEach((m, i) => { const end = all[i + 1]?.index ?? Infinity, text = w.slice(m.index, end); out.push({ chord: m[0], text: end === Infinity ? text : text.padEnd(end - m.index) }); }); return out; }
/** The song as data: { info: {title, artist, key, capo, tempo}, lines: [{ type: head|line|chords|note|tab|gap, … }] }. */
export function readSong(text) {
  const raw = text.replace(/\r\n?/g, '\n').split('\n'), info = {}, lines = []; let tab = false;
  for (let i = 0; i < raw.length; i++) {
    const s = raw[i].trimEnd(), d = /^\s*\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}\s*$/.exec(s);
    if (d) { const k = d[1].toLowerCase(), v = d[2] ?? ''; if (/^(title|t)$/.test(k)) info.title = v; else if (/^(artist|composer|subtitle|st)$/.test(k)) info.artist ??= v; else if (k === 'key') info.key = v; else if (k === 'capo') info.capo = parseInt(v, 10) || 0; else if (k === 'tempo') info.tempo = parseInt(v, 10) || 0; else if (/^(start_of_tab|sot)$/.test(k)) tab = true; else if (/^(end_of_tab|eot)$/.test(k)) tab = false; else if (/^(c|comment|ci|comment_italic|cb)$/.test(k)) lines.push(HEAD.test(v) ? { type: 'head', text: v.replace(/:$/, '') } : { type: 'note', text: v }); else if (/^(soc|start_of_chorus)$/.test(k)) lines.push({ type: 'head', text: v || 'Chorus' }); else if (/^(sov|start_of_verse)$/.test(k)) lines.push({ type: 'head', text: v || 'Verse' }); else if (/^(sob|start_of_bridge)$/.test(k)) lines.push({ type: 'head', text: v || 'Bridge' }); else if (k === 'chorus') lines.push({ type: 'head', text: v || 'Chorus' }); continue; }
    if (/^\s*#/.test(s) && !isChords(s)) continue; if (!s.trim()) { if (lines.length && lines.at(-1).type !== 'gap') lines.push({ type: 'gap' }); continue; }
    const about = /^\s*(title|artist|by|key|capo|tempo|bpm)\s*[:=]\s*(.+)$/i.exec(s); if (about && lines.filter(l => l.type !== 'gap').length < 3) { const k = about[1].toLowerCase(), v = about[2].trim(); if (k === 'title') info.title = v; else if (/artist|by/.test(k)) info.artist = v; else if (k === 'key') info.key = v; else if (k === 'capo') info.capo = parseInt(v.replace(/\D*/, ''), 10) || 0; else info.tempo = parseInt(v, 10) || 0; continue; }
    if (tab || TAB.test(s)) { lines.push({ type: 'tab', text: s }); continue; } const h = HEAD.exec(s); if (h && !isChords(s)) { lines.push({ type: 'head', text: h[1].trim().replace(/[:\])]+$/, '') }); continue; }
    if (/\[[^\]\n]{1,14}\]/.test(s) && inline(s).some(x => readChord(x.chord) || ALONE.test(x.chord))) { const parts = inline(s); lines.push(parts.some(x => x.text.trim()) ? { type: 'line', parts } : { type: 'chords', parts }); continue; }
    if (isChords(s)) { const next = raw[i + 1]?.trimEnd() ?? ''; if (next.trim() && !isChords(next) && !HEAD.test(next) && !TAB.test(next) && !/^\s*[{[]/.test(next) && !/\[[^\]\n]{1,14}\]/.test(next)) { lines.push({ type: 'line', parts: over(raw[i], next) }); i++; } else lines.push({ type: 'chords', parts: s.trim().split(/\s+/).map(chord => ({ chord, text: ' ' })) }); continue; }
    lines.push({ type: 'line', parts: [{ chord: '', text: s.trim() }] });
  }
  while (lines.at(-1)?.type === 'gap') lines.pop(); return { info, lines };
}
const CORE = /^([(|]*)(.*?)([)|,]*)$/, each = (s, f) => { const [, a, c, b] = CORE.exec(s); return readChord(s) ? f(s) : readChord(c) ? a + f(c) + b : s; };
/** All chords of a song, each time they are played. */
export const chordsOf = song => song.lines.flatMap(l => (l.parts ?? []).map(p => p.chord)).filter(Boolean).map(s => strip(s)).filter(s => readChord(s));
/** The key of a song: typed, else guessed from the chords. */
export const keyOf = (song, typed) => readKey(typed) ?? readKey(song.info.key) ?? guessKey(chordsOf(song));
/** The song as it is shown: `by` half steps higher, chords as shapes for a capo, or as numbers. */
export function shown(song, key, { by = 0, capo = 0, numbers = false } = {}) {
  if (!key) return song; const to = moveKey(key, by - capo), f = numbers ? s => numberOf(s, key) : by - capo ? s => moveChord(s, by - capo, to) : s => s; return { ...song, lines: song.lines.map(l => (l.parts ? { ...l, parts: l.parts.map(p => ({ ...p, chord: p.chord && each(p.chord, f) })) } : l)) };
}
/** Different chords in the order they come. */
export const used = song => [...new Set(chordsOf(song))];
/** A song as text, chords in [brackets] before the syllable. */
export function toText(song, { title, artist, key, capo, tempo } = {}) {
  const head = [['title', title], ['artist', artist], ['key', key], ['capo', capo || ''], ['tempo', tempo || '']].filter(x => x[1]).map(([k, v]) => `{${k}: ${v}}`), body = song.lines.map(l => (l.type === 'gap' ? '' : l.type === 'head' ? `{comment: ${l.text}}` : l.type === 'note' ? `{comment: ${l.text}}` : l.type === 'tab' ? l.text : l.parts.map(p => (p.chord ? `[${p.chord}]` : '') + p.text).join('').trimEnd())); return [...head, ...(head.length ? [''] : []), ...body].join('\n') + '\n';
}
/** Pieces that must not be parted at the end of a line: [[{chord, text}, …], …]. Every piece is a word with the chords over it. */
export function wordsOf(parts) { const out = []; let now = []; for (const { chord, text } of parts) { const bits = text.match(/\s+|\S+/g) ?? ['']; bits.forEach((b, i) => { const c = i ? '' : chord; if (/^\s/.test(b)) { if (c) now.push({ chord: c, text: '' }); if (now.length) { now.at(-1).text += ' '; out.push(now); now = []; } } else now.push({ chord: c, text: b }); }); } if (now.length) out.push(now); return out; }
export const keyText = (key, by) => (key ? keyName(moveKey(key, by)) : '');
