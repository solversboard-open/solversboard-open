// A song on paper: words with chords over them, in one or two columns.
import { wordsOf } from './song.js';
import { onPaper } from './draw.js';
export const SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
/** p: Paper; wide(s, bold): width at size 1; song: as shown(); o: { title, artist, facts, paper, z, two, chords, pictures }. Gives the number of pages. */
export function drawSong(p, wide, song, o) {
  const [W, H] = SIZES[o.paper] ?? SIZES.a4, m = 44, gap = 24, cols = o.two ? 2 : 1, cw = (W - 2 * m - gap * (cols - 1)) / cols, z = o.z, cz = z * 0.95, high = z * 1.28, up = o.chords ? cz * 1.15 : 0; let col = 0, y = 0, top = 0;
  const page = () => { p.page([W, H]); y = m; top = m; col = 0; }, X = () => m + col * (cw + gap), room = h => { if (y + h <= H - m) return; if (col < cols - 1) { col++; y = top; } else page(); };
  page(); let tz = 20; while (tz > 11 && wide(o.title, 'bold') * tz > W - 2 * m) tz--; if (o.title) { p.text(o.title, m, y + tz * 0.9, { size: tz, bold: true }); y += tz * 1.3; } for (const s of [o.artist, o.facts].filter(Boolean)) { p.text(s, m, y + 9, { size: 10, color: '#444444' }); y += 15; } y += 6;
  if (o.pictures?.length) { let x = m; const k = 0.82, tall = Math.max(...o.pictures.map(a => a.h)) * k; for (const a of o.pictures) { if (x + a.w * k > W - m) { x = m; y += tall + 6; } onPaper(p, a, x, y, k); x += a.w * k + 8; } y += tall + 14; } top = y;
  const lines = song.lines, heightOf = l => (l.type === 'gap' ? z * 0.8 : l.type === 'head' ? high * 1.15 : l.type === 'chords' ? (o.chords ? cz * 1.5 : 0) : l.type === 'line' ? rows(l).reduce((a, r) => a + high + (r.some(w => w.some(b => b.chord)) ? up : 0), 0) : high);
  /** Words set in rows that fit the column: every piece knows its place. */
  function rows(l) { if (l.rows?.z === z && l.rows.cw === cw) return l.rows; const out = [[]]; let x = 0; for (const word of wordsOf(l.parts)) { let w = 0; const bits = word.map(b => { const tw = wide(b.text) * z, c = o.chords ? b.chord : '', need = c ? wide(c, 'bold') * cz + z * 0.35 : 0, me = { text: b.text, chord: c, at: w }; w += Math.max(tw, need); return me; }); if (x && x + w - wide(' ') * z > cw) { out.push([]); x = 0; } for (const b of bits) b.at += x; out.at(-1).push(bits); x += w; } out.z = z; out.cw = cw; l.rows = out; return out; }
  lines.forEach((l, i) => {
    if (l.type === 'gap') { if (y > top) y += z * 0.8; return; } if (l.type === 'chords' && !o.chords) return; if (l.type === 'head') room(high * 1.15 + (lines[i + 1] ? Math.min(heightOf(lines[i + 1]), 90) : 0));
    if (l.type === 'head') { p.text(l.text, X(), y + z, { size: z, bold: true, color: '#4c1d95' }); y += high * 1.15; } else if (l.type === 'note') { room(high); p.text(l.text, X(), y + z, { size: z * 0.92, color: '#555555' }); y += high; }
    else if (l.type === 'chords') { let x = 0; room(cz * 1.5); for (const b of l.parts) { const w = wide(b.chord, 'bold') * cz; if (x && x + w > cw) { x = 0; y += cz * 1.4; room(cz * 1.5); } p.text(b.chord, X() + x, y + cz, { size: cz, bold: true }); x += w + cz * 0.7; } y += cz * 1.5; }
    else if (l.type === 'tab') { const size = Math.min(z * 0.85, cw / (l.text.length * 0.62 + 1)); room(high); [...l.text].forEach((c, n) => c !== ' ' && p.text(c, X() + (n + 0.5) * size * 0.62, y + z, { size, align: 'center' })); y += high; }
    else for (const r of rows(l)) { const has = r.some(w => w.some(b => b.chord)), h = high + (has ? up : 0); room(h); for (const w of r) for (const b of w) { if (b.chord) p.text(b.chord, X() + b.at, y + cz * 0.92, { size: cz, bold: true }); if (b.text.trim()) p.text(b.text.trimEnd(), X() + b.at, y + (has ? up : 0) + z, { size: z }); } y += h; }
  }); const n = p.pages.length; if (n > 1) for (let i = 0; i < n; i++) p.text(`${o.title ? o.title + ' · ' : ''}${i + 1} / ${n}`, W - m, H - 22, { size: 8, color: '#666666', align: 'right', page: i }); return n;
}
