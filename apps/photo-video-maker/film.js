// Makes a video from pictures that are drawn one after another, with sound made while it is needed. No other video is needed for it.
import { Reader, Sink, join, int, text } from './bytes.js';
import { box, writeMp4, soundEntry } from './mp4.js';
import { writeWebm, el, opusEntry } from './webm.js';
import { pickCodec, encode } from './encode.js';
import { timing, toVideoColor } from './plan.js';
import { Stopped, bell, chooseEncoder, pictureEntry, VIDEO_COLOR } from './compress.js';

/** Which kinds this browser can make at this size: 'mp4', 'webm' or null. */
export async function filmFormat(w, h, fps, rate = 4e6) { if (typeof VideoEncoder === 'undefined') return null; for (const f of ['mp4', 'webm']) if ((await chooseEncoder({ w, h, fps, rate }, f)).length) return f; return null; }

/**
 * film: { w, h, fps, seconds, rate (bits per second), format, sound: null or { channels, total, read(at, n) } at 48000,
 * draw(pen, seconds): may be async and returns a word for what is seen; the same word as before means that nothing has changed, and the picture is not stored again }.
 * hooks: { progress(0..1, 'sound' | 'pictures' | 'writing'), stopped() }. Gives { blob, format, opus }.
 */
export async function makeFilm(film, hooks) {
  const { w, h, fps, seconds, format } = film, choices = await chooseEncoder({ w, h, fps, rate: film.rate }, format); if (!choices.length) throw new Error('no encoder'); let sound = null; hooks.progress(0, 'sound');
  if (film.sound) { const codec = await pickCodec(format === 'webm' ? ['opus'] : ['aac', 'opus'], film.sound.channels); if (!codec) throw new Error('no sound encoder'); const s = film.sound; sound = await encode({ ...s, read: async (at, n) => { if (hooks.stopped()) throw new Stopped(); return s.read(at, n); } }, codec, x => hooks.progress(x, 'sound')); }
  for (let k = 0; ; k++) { try { const v = await pictures(film, choices[k], hooks); hooks.progress(1, 'writing'); return { blob: await store(film, v, sound, choices[k].codec), format, opus: format === 'mp4' && sound?.codec === 'opus' }; } catch (e) { if (e instanceof Stopped || k + 1 >= choices.length) throw e; console.warn(e?.message); } }        // some hardware says yes and then fails: try the next way
}
async function pictures({ w, h, fps, seconds, draw }, config, hooks) {
  const kept = new Sink(), v = { size: [], us: [], keys: [], setup: null, color: null }, note = bell(), n = Math.max(1, Math.round(seconds * fps)); let failed = null, last = null, lastAt = -9, lastKey = -9;
  const canvas = new OffscreenCanvas(w, h), pen = canvas.getContext('2d', { alpha: false, willReadFrequently: true }), enc = new VideoEncoder({ error: e => { failed ??= e; note.ring(); }, output: (chunk, meta) => {
    const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); kept.add(b); v.size.push(b.length); v.us.push(chunk.timestamp); v.keys.push(chunk.type === 'key'); const c = meta?.decoderConfig;
    if (c && !v.setup) { const d = c.description; v.setup = d ? new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)) : null; v.color = c.colorSpace ?? null; } note.ring();
  } }); enc.ondequeue = () => note.ring();
  try {
    enc.configure(config); let rest = performance.now();
    for (let i = 0; i < n; i++) {
      const at = i / fps; if (hooks.stopped()) throw new Stopped(); if (failed) throw failed; pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; const seen = await draw(pen, at, last, at - lastAt >= 0.96); if (seen === last && at - lastAt < 0.96 && i < n - 1) continue; last = seen; lastAt = at;
      const f = new VideoFrame(toVideoColor(pen.getImageData(0, 0, w, h).data, w, h), { format: 'I420', codedWidth: w, codedHeight: h, timestamp: Math.round(at * 1e6), colorSpace: VIDEO_COLOR }), key = at - lastKey >= 4; if (key) lastKey = at; enc.encode(f, { keyFrame: key }); f.close(); hooks.progress(at / seconds, 'pictures');
      while (!failed && !hooks.stopped() && enc.encodeQueueSize > 4) await note.wait(); if (performance.now() - rest > 60) { await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); rest = performance.now(); }          // lets the page breathe; timers would be slow in a hidden tab
    }
    await enc.flush(); if (failed) throw failed; if (!v.size.length) throw new Error('no pictures came out');
  } finally { if (enc.state !== 'closed') enc.close(); }
  const r = new Reader(kept.done('')); let p = 0; const off = v.size.map(s => { const o = p; p += s; return o; }); v.bytes = i => r.bytes(off[i], v.size[i]); v.last = Math.max(1000, seconds * 1e6 - v.us.reduce((a, b) => Math.max(a, b))); return v;
}
async function store({ w, h, seconds, format }, v, a, codec) {
  if (format === 'webm') { const entry = join([el(0x83, int(1, 1)), el(0x86, text(codec === 'vp8' ? 'V_VP8' : 'V_VP9')), el(0xe0, el(0xb0, int(w, 2)), el(0xba, int(h, 2)))]), tracks = [{ entry, size: v.size, time: v.us.map(t => t / 1000), key: v.keys, bytes: v.bytes }]; if (a) tracks.push({ entry: opusEntry(a.channels, a.skip), size: a.packets.map(b => b.length), key: a.packets.map(() => true), time: a.packets.map((_, i) => i * a.frame / a.rate * 1000), bytes: i => a.packets[i] }); return writeWebm({ doc: 'webm', duration: seconds * 1000, tracks }, 'video/webm'); }
  const S = 90000, scale = 1000, q = timing(v.us, S, v.last), tkhd = join([int(3, 4), int(0, 8), int(1, 4), int(0, 4), int(0, 4), int(0, 8), int(0, 8), ...[65536, 0, 0, 0, 65536, 0, 0, 0, 2 ** 30].map(x => int(x, 4)), int(w * 65536, 4), int(h * 65536, 4)]);
  const tracks = [{ scale: S, size: v.size, key: v.keys, dur: q.dur, cts: q.cts, base: 0, edits: q.shift ? [{ dur: Math.round(q.length / S * scale), media: q.shift, rate: 65536 }] : [], stsd: pictureEntry({ w, h }, v.setup, v.color), tkhd, hdlr: join([int(0, 8), text('vide'), int(0, 12), text('Video\0')]), minf: [box('vmhd', int(1, 4), int(0, 8)), box('dinf', box('dref', int(0, 4), int(1, 4), box('url ', int(1, 4))))], bytes: v.bytes }];
  if (a) tracks.push({ scale: a.rate, size: a.packets.map(b => b.length), dur: a.packets.map(() => a.frame), key: a.packets.map(() => true), stsd: soundEntry(a.codec, a.channels, a.rate, a.config, a.skip), sound: { skip: a.skip, total: a.total }, bytes: i => a.packets[i] }); return writeMp4({ mvhd: null, scale, tracks }, 'video/mp4');
}
