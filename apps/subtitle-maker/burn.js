// Puts subtitles into a video: drawn into every picture (seen everywhere), or as a track that players can switch on and off.
import { join, int, text } from './bytes.js';
import { box, writeMp4 } from './mp4.js';
import { inspect } from './media.js';
import { compress, repack } from './compress.js';
import { at, near, stretches, plain } from './logic.js';
import { draw } from './paint.js';

/** Lines in the wanted language, ready to draw or write. which: 'one', 'two' or 'both'. */
export const chosen = (cues, which) => (which === 'both' ? cues : cues.map(c => ({ ...c, text: which === 'two' ? c.two : c.text, two: '' })));

/** A new video with the subtitles drawn in. opts: { format, quality, short }. */
export async function burn(m, src, cues, look, opts, hooks) {
  const long = cues.reduce((n, c) => Math.max(n, c.to - c.from), 0), turns = opts.format === 'webm' ? 0 : src.turns;
  const paint = (pen, seconds, w, h) => {
    const ms = seconds * 1000 + 1; let a = near(cues, ms), b = a + 1; while (a > 0 && cues[a].from > ms - long) a--; const now = at(cues.slice(Math.max(0, a), b), ms); if (!now.length) return;
    if (!turns) { draw(pen, w, h, now, look); return; } const W = turns % 2 ? h : w, H = turns % 2 ? w : h;      // the file says how far players turn the pictures: the words have to be turned back
    pen.save(); pen.translate(w / 2, h / 2); pen.rotate(-turns * Math.PI / 2); pen.translate(-W / 2, -H / 2); draw(pen, W, H, now, look); pen.restore();
  };
  return compress(m, src, { fps: 0, mute: false, limit: 0, short: 0, ...opts }, { ...hooks, paint });
}

const utf = new TextEncoder(), full = (type, flags, ...p) => box(type, int(flags, 4), ...p);
/** The track that MP4 players know as "timed text": [{ from, to, text }] becomes pieces without gaps. */
export function track(list, w, h) {
  const say = s => { const b = utf.encode(s); return join([int(b.length, 2), b]); }, packets = [], dur = []; let t = 0; for (const c of list) { if (c.from > t) { packets.push(say('')); dur.push(c.from - t); } packets.push(say(plain(c.text))); dur.push(c.to - Math.max(t, c.from)); t = c.to; } packets.push(say('')); dur.push(100);
  const tall = Math.round(h * 0.2), entry = box('tx3g', int(0, 6), int(1, 2), int(0, 4), int(1, 1), int(255, 1), int(0, 4), int(0, 2), int(0, 2), int(tall, 2), int(w, 2), int(0, 2), int(0, 2), int(1, 2), int(0, 1), int(Math.max(12, Math.round(h * 0.05)) & 255, 1), int(0xffffffff, 4), box('ftab', int(1, 2), int(1, 2), int(5, 1), text('Arial')));
  const place = join([65536, 0, 0, 0, 65536, 0, 0, (h - tall) * 65536, 2 ** 30].map(v => int(v, 4)));
  return { scale: 1000, size: packets.map(p => p.length), dur, key: packets.map(() => true), cts: null, base: 0, edits: [], stsd: join([int(0, 4), int(1, 4), entry]), bytes: i => packets[i],
    tkhd: join([int(3, 4), int(0, 8), int(1, 4), int(0, 4), int(0, 4), int(0, 8), int(0, 2), int(2, 2), int(0, 2), int(0, 2), place, int(w * 65536, 4), int(tall * 65536, 4)]),
    hdlr: join([int(0, 8), text('sbtl'), int(0, 12), text('Subtitles\0')]), minf: [full('nmhd', 0), box('dinf', full('dref', 0, int(1, 4), full('url ', 1)))] };
}
/** The same video, untouched, with a track that can be switched on. Null when this film cannot be put into an MP4 as it is. */
export async function attach(m, src, cues, which, hooks) {
  const list = stretches(cues, which); let film = m; if (m.kind !== 'mp4') { const r = await repack(m, 'mp4', hooks); if (!r) return null; film = await inspect(new File([r.blob], 'film.mp4')); if (!film) return null; }
  const w = src.turns % 2 ? src.h : src.w, h = src.turns % 2 ? src.w : src.h, copy = t => ({ ...t, bytes: i => film.reader.bytes(t.off[i], t.size[i]) });
  return writeMp4({ ftyp: film.ftyp, mvhd: film.mvhd, scale: film.scale, tracks: [film.video[0], film.sound].filter(Boolean).map(copy).concat(track(list, w, h)) }, 'video/mp4', hooks.progress);
}
