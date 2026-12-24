// What a script means, how long it takes and how fast it moves. No browser features needed, so everything here is tested in Node.

/** Pieces of a line: **strong** or *strong* words, and [notes] that are not read aloud. */
export function pieces(line) {
  const out = [], put = (text, kind) => { if (text) out.push(kind ? { text, [kind]: true } : { text }); }; let at = 0;
  for (const m of line.matchAll(/\[([^\[\]]+)\]|\*\*([^*]+)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*/g)) { put(line.slice(at, m.index)); if (m[1] !== undefined) put(`[${m[1]}]`, 'note'); else put(m[2] ?? m[3], 'strong'); at = m.index + m[0].length; }
  put(line.slice(at)); return out;
}
/** Lines of a script: { t: 'head' | 'line' | 'gap', c: pieces }. "# Title" is a heading: a place to jump to, not read aloud. */
export function readScript(text) {
  const out = []; for (const raw of String(text).replace(/\r\n?/g, '\n').split('\n')) { const line = raw.trim(), head = /^#{1,6}\s+(.+)$/.exec(line); if (!line) { if (out.length && out.at(-1).t !== 'gap') out.push({ t: 'gap', c: [] }); } else out.push(head ? { t: 'head', c: [{ text: head[1] }] } : { t: 'line', c: pieces(line) }); }
  while (out.at(-1)?.t === 'gap') out.pop(); return out;
}
let cutter = null;
/** Words that are read aloud. Works for languages without spaces too, where the browser can split them. */
export function countWords(script) {
  const said = script.filter(b => b.t === 'line').map(b => b.c.filter(p => !p.note).map(p => p.text).join('')).join('\n');
  try { cutter ??= new Intl.Segmenter(undefined, { granularity: 'word' }); let n = 0, joined = false, word = false; for (const s of cutter.segment(said)) { if (s.isWordLike && !joined) n++; joined = word && /^['’-]$/.test(s.segment); word = s.isWordLike; } return n; } catch { return (said.match(/[\p{L}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu) ?? []).length; }
}
export const clampSpeed = n => Math.max(40, Math.min(400, Math.round(n) || 130));
export const seconds = (words, speed) => words / speed * 60;
/** Speed that reads this many words in so many minutes: { speed, ok }. ok is false when nobody could read that fast or slow. */
export function speedFor(words, minutes) { const want = words / minutes, speed = clampSpeed(want); return { speed, ok: Math.abs(want - speed) <= 1 }; }
/** "3" or "3:30" minutes, or null. */
export function readMinutes(v) { const m = /^\s*(\d{1,3})(?:[:](\d{1,2})|[.,](\d+))?\s*$/.exec(v); if (!m) return null; const n = +m[1] + (m[2] ? +m[2] / 60 : 0) + (m[3] ? Number('0.' + m[3]) : 0); return n > 0 ? n : null; }
export function clock(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); }

/** Pixels per second: the whole text passes in the time its words take. */
export const pace = (height, words, speed) => height / Math.max(1, seconds(Math.max(words, 1), speed));
/** Where to jump: tops are the places of the lines, dir -1 or 1. A little past a line, going back returns to its start first. */
export function jump(tops, pos, dir, slack = 8) { if (dir > 0) return tops.find(y => y > pos + slack) ?? null; const before = tops.filter(y => y < pos - slack); return before.length ? before.at(-1) : 0; }
/** Remembers the place in the text while its size changes. */
export function anchor(tops, height, pos) { let i = tops.length - 1; while (i > 0 && tops[i] > pos) i--; const end = tops[i + 1] ?? height; return { i, part: end > tops[i] ? Math.max(0, Math.min(1, (pos - tops[i]) / (end - tops[i]))) : 0 }; }
export function place(tops, height, a) { if (!tops.length) return 0; const i = Math.min(a.i, tops.length - 1), end = tops[i + 1] ?? height; return tops[i] + (end - tops[i]) * a.part; }

/** Listens for a voice by loudness alone. feed(level, seconds) says whether someone is speaking. It learns how loud the room is. */
export function makeEar() {
  let room = 0.004, quiet = 9; return { feed(level, dt) {
    if (level < room) room += (level - room) * Math.min(1, dt * 6); else room *= 1 + 0.07 * dt; room = Math.max(0.0008, Math.min(0.05, room));
    if (level > room * 2.6 + 0.003) quiet = 0; else quiet += dt; return quiet < 0.7;
  }, get room() { return room; } };
}

export const newScript = id => ({ id, title: '', text: '', speed: 130, changed: 0 });
export function clean(d) { return d && typeof d.id === 'string' && d.id && typeof d.text === 'string' ? { id: d.id.slice(0, 60), title: String(d.title ?? '').slice(0, 120), text: d.text.slice(0, 500000), speed: clampSpeed(d.speed), changed: +d.changed || 0 } : null; }
export function readBackup(s) { try { const b = JSON.parse(s); return b?.app === 'teleprompter' && Array.isArray(b.scripts) ? b.scripts.map(clean).filter(Boolean) : null; } catch { return null; } }
/** A name to show: the title, or the first words. */
export function nameOf(d, none) { const first = readScript(d.text)[0]; return d.title.trim() || (first ? first.c.map(p => p.text).join('').slice(0, 40).trim() : '') || none; }
export const fileName = (name, ext) => (name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'script') + '.' + ext;
