// Makes the new video: copies the pictures as they are, or draws them again when they need another shape, size or an exact cut.
import { Reader, Sink, join, int, text } from './bytes.js';
import { box, writeMp4, soundEntry, placeMp4 } from './mp4.js';
import { writeWebm, el, opusEntry } from './webm.js';
import { soundOnly, layout, arrange } from './media.js';
import { pickCodec, encode } from './encode.js';
import { describeVideo, timing, toVideoColor } from './plan.js';
import { Friendly, Stopped, bell, chooseEncoder, pictureEntry, toStereo, VIDEO_COLOR } from './compress.js';
import { line, total, copyRange, packetRange, placement, plain, turned, turnNumbers } from './cut.js';

const RATE = 48000, STRETCH = 40;
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const bytesOf = (m, t) => i => m.reader.bytes(t.off[i], t.size[i]);

/* ---------- sound ---------- */
/** Decodes a stretch of a file's sound at a time, so a long film never has to fit in memory. */
class Tape {
  constructor(m) {
    this.m = m; this.at = 0; this.ch = null; const t = m.sound; this.whole = m.kind === 'webm' && t.lace.some(Boolean);
    if (m.kind === 'mp4') { const p = placeMp4(m, t); let c = 0; this.starts = t.dur.map(d => { const v = c / t.scale + p.delay - p.skip; c += d; return v; }); const gcd = (a, b) => (b ? gcd(b, a % b) : a), unit = t.dur[0] || 1; this.step = t.lumps ? 1 : Math.max(1, t.scale / gcd(t.scale, unit * RATE)); }
    else { this.starts = t.time.map(v => v / 1000); this.step = 1; }
  }
  /** Loads the stretch from..to (seconds). */
  async load(from, to) {
    const { m } = this, t = m.sound, [a, b] = this.whole ? [0, t.size.length] : packetRange(this.starts, Math.round(this.step), from, to); this.at = Math.round(from * RATE); this.ch = [new Float32Array(0)]; if (a >= b) return;
    const pick = k => (t[k] ? t[k].slice(a, b) : t[k]), part = { ...m, sound: { ...t, off: pick('off'), size: pick('size'), key: pick('key'), ...(m.kind === 'mp4' ? { dur: pick('dur'), cts: null, base: 0, edits: [] } : { time: pick('time'), lace: pick('lace'), frames: this.whole ? t.frames : b - a }) } };
    const d = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await (await soundOnly(part)).arrayBuffer()), start = (m.kind === 'mp4' ? Math.round(this.starts[a] * RATE) : 0) - this.at, n = Math.ceil((to - from) * RATE) + 1;
    const pieces = layout(part, d.length, RATE).map(p => ({ ...p, at: p.at + start })); this.ch = (await toStereo(d)).map(c => arrange(c, pieces).slice(0, n));
  }
  /** Sound at whole sample `s`, up to n samples: [lists]. */
  async take(s, n, end) {
    if (!this.ch || s < this.at || s >= this.until) { const from = s / RATE, to = Math.min(end, from + STRETCH); await this.load(from, Math.max(to, from + 0.01)); this.at = s; this.until = s + Math.max(1, Math.round((to - from) * RATE)); }
    const k = Math.min(n, this.until - s); return { n: k, ch: this.ch.map(c => c.subarray(s - this.at, s - this.at + k)) };
  }
}

/** The sound of the whole new film, made piece by piece. Null when there is none. */
async function mixer(clips, stopped) {
  const tapes = new Map(), heard = clips.filter(c => c.src.m.sound && c.vol > 0); if (!heard.length) return null; let channels = 1;
  for (const c of heard) if (!tapes.has(c.src)) try { const t = new Tape(c.src.m); await t.load(c.from, Math.min(c.to, c.from + 1)); if (t.ch.length > 1) channels = 2; t.ch = null; tapes.set(c.src, t); } catch (e) { console.warn(e); throw new Friendly(`This browser cannot read the sound of ${c.src.name}. Set its sound to 0, or try the latest Chrome or Edge.`); }
  const parts = clips.map(c => ({ ...c, a: Math.round(c.at * RATE), b: Math.round((c.at + c.to - c.from) * RATE), s: Math.round(c.from * RATE) })), all = parts.at(-1).b, FADE = 240;
  const joined = (p, q) => p && q && p.src === q.src && Math.abs(p.to - q.from) < 1e-4 && p.vol === q.vol;
  return { channels, total: all, async read(at, n) {
    const out = Array.from({ length: channels }, () => new Float32Array(n));
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k]; if (p.b <= at || p.a >= at + n || !tapes.has(p.src) || !p.vol) continue; const soft0 = !joined(parts[k - 1], p) && k > 0, soft1 = !joined(p, parts[k + 1]) && k < parts.length - 1;
      for (let x = Math.max(at, p.a), stop = Math.min(at + n, p.b); x < stop;) {
        if (stopped()) throw new Stopped(); const got = await tapes.get(p.src).take(p.s + x - p.a, stop - x, p.to + 0.01);
        out.forEach((o, c) => { const from = got.ch[c] ?? got.ch[0]; for (let i = 0; i < from.length; i++) { let v = from[i] * p.vol; if (soft0 && x + i - p.a < FADE) v *= (x + i - p.a) / FADE; if (soft1 && p.b - x - i < FADE) v *= (p.b - x - i) / FADE; o[x - at + i] = v > 1 ? 1 : v < -1 ? -1 : v; } }); x += got.n;
      }
    }
    return out;
  } };
}
async function makeSound(clips, format, hooks) {
  const mix = await mixer(clips, hooks.stopped); if (!mix) return null; const codec = await pickCodec(format === 'webm' ? ['opus'] : ['aac', 'opus'], mix.channels);
  if (!codec) throw new Friendly('This browser cannot write sound. Turn the sound of every part to 0, or try the latest Chrome or Edge.');
  return encode(mix, codec, x => hooks.progress(x, 'sound'));
}

/* ---------- writing ---------- */
/** v: { size, bytes(i), us (times), keys, setup, color, last (length of the last picture, microseconds) }. entry: a ready description to copy. turns: noted in the file. */
async function save(v, o, turns, sound, format, seconds) {
  if (format === 'webm') {
    const entry = v.entry ?? join([el(0x83, int(1, 1)), el(0x86, text(v.codec === 'vp8' ? 'V_VP8' : 'V_VP9')), el(0xe0, el(0xb0, int(o.w, 2)), el(0xba, int(o.h, 2)))]), tracks = [{ entry, size: v.size, time: v.us.map(t => t / 1000), key: v.keys, bytes: v.bytes }];
    if (sound) tracks.push({ entry: opusEntry(sound.channels, sound.skip), size: sound.packets.map(b => b.length), key: sound.packets.map(() => true), time: sound.packets.map((_, i) => i * sound.frame / sound.rate * 1000), bytes: i => sound.packets[i] });
    return writeWebm({ doc: 'webm', duration: seconds * 1000, tracks }, 'video/webm');
  }
  const S = 90000, scale = 1000, w = timing(v.us, S, v.last), tkhd = join([int(3, 4), int(0, 8), int(1, 4), int(0, 4), int(0, 4), int(0, 8), int(0, 8), ...turnNumbers(turns, o.w, o.h).map(n => int(n < 0 ? n + 2 ** 32 : n, 4)), int(o.w * 65536, 4), int(o.h * 65536, 4)]);
  const tracks = [{ scale: S, size: v.size, key: v.keys, dur: w.dur, cts: w.cts, base: 0, edits: w.shift ? [{ dur: Math.round(w.length / S * scale), media: w.shift, rate: 65536 }] : [], stsd: v.entry ?? pictureEntry(o, v.setup, v.color), tkhd,
    hdlr: join([int(0, 8), text('vide'), int(0, 12), text('Video\0')]), minf: [box('vmhd', int(1, 4), int(0, 8)), box('dinf', box('dref', int(0, 4), int(1, 4), box('url ', int(1, 4))))], bytes: v.bytes }];
  if (sound) tracks.push({ scale: sound.rate, size: sound.packets.map(b => b.length), dur: sound.packets.map(() => sound.frame), key: sound.packets.map(() => true), stsd: soundEntry(sound.codec, sound.channels, sound.rate, sound.config, sound.skip), sound: { skip: sound.skip, total: sound.total }, bytes: i => sound.packets[i] });
  return writeMp4({ mvhd: null, scale, tracks }, 'video/mp4');
}

/* ---------- copying the pictures ---------- */
/** Can the pictures be copied? Returns { clips (with the real cuts), bytes, early (seconds of extra film before the cuts), format }, or null. */
export function copyPlan(clips) {
  const first = clips[0]?.src; if (!first) return null; const what = s => (s.what ??= describeVideo(s.m.kind, s.info.t)), a = what(first), t0 = first.info.t, mp4 = first.m.kind === 'mp4', format = mp4 || a.label === 'H.264' ? 'mp4' : /^V_(VP8|VP9|AV1)$/.test(t0.codec) ? 'webm' : null;
  if (!format) return null; const turns = c => (c.src.info.turns + c.turn) % 4;
  for (const c of clips) {
    const s = c.src, w = what(s); if (s.m.kind !== first.m.kind || w.codec !== a.codec || s.info.w !== first.info.w || s.info.h !== first.info.h || turns(c) !== turns(clips[0]) || !same(w.description ?? [], a.description ?? [])) return null;
    if (mp4 && s.info.t.stsd[7] !== 1) return null;                                                            // several descriptions in one track
  }
  if (format === 'webm' && turns(clips[0])) return null;
  const out = []; for (const c of clips) { const key = c.from + ':' + c.to; (c.src.copies ??= new Map()).has(key) || c.src.copies.set(key, copyRange(c.src.info.times, c.src.info.t.key, c.src.info.seconds, c.from, c.to)); const r = c.src.copies.get(key); if (!r) return null; out.push({ ...c, from: r.from, to: r.to, range: r, early: c.from - r.from, late: r.to - c.to }); }
  let bytes = 0; for (const c of out) for (let i = c.range.first; i < c.range.last; i++) bytes += c.src.info.t.size[i];
  return { clips: out, bytes, early: Math.max(...out.map(c => c.early)), off: Math.max(...out.map(c => Math.max(Math.abs(c.early), Math.abs(c.late)))), format, turns: turns(clips[0]) };
}
export async function copyFilm(p, hooks) {
  const clips = line(p.clips), sound = await makeSound(clips, p.format, hooks), list = [];
  for (const c of clips) for (let i = c.range.first; i < c.range.last; i++) { const s = c.src.info.times[i]; if (s >= c.from - 1e-6) list.push({ c, i, us: Math.round((c.at + s - c.from) * 1e6) }); }
  const f = clips[0].src, what = f.what, all = total(clips), v = { size: list.map(x => x.c.src.info.t.size[x.i]), us: list.map(x => x.us), keys: list.map(x => x.c.src.info.t.key[x.i]), bytes: n => bytesOf(list[n].c.src.m, list[n].c.src.info.t)(list[n].i), setup: what.description, entry: p.format === 'webm' ? f.info.t.entry : f.m.kind === 'mp4' ? f.info.t.stsd : null };
  v.last = Math.max(1000, all * 1e6 - v.us.reduce((a, b) => Math.max(a, b))); hooks.progress(1, 'writing');
  return { blob: await save(v, { w: f.info.w, h: f.info.h }, p.turns, sound, p.format, all), opus: p.format === 'mp4' && sound?.codec === 'opus', format: p.format };
}

/* ---------- drawing the pictures again ---------- */
/** Which file kinds this browser can make: 'mp4' when possible. */
export async function outFormat(w, h, fps) { for (const f of ['mp4', 'webm']) if ((await chooseEncoder({ w, h, fps, rate: 4e6 }, f)).length) return f; return null; }

async function redraw(clips, out, fit, kept, config, hooks) {
  const store = new Sink(), v = { size: [], us: [], keys: [], setup: null, color: null }, note = bell(), all = total(clips), stored = turned(out.w, out.h, kept), alone = new Set(clips.map(c => c.src)).size === 1; let failed = null, canvas = null, pen = null;
  const enc = new VideoEncoder({ error: e => { failed ??= e; note.ring(); }, output: (chunk, meta) => {
    const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); store.add(b); v.size.push(b.length); v.us.push(chunk.timestamp); v.keys.push(chunk.type === 'key'); const c = meta?.decoderConfig;
    if (c && !v.setup) { const d = c.description; v.setup = d ? new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)) : null; v.color = c.colorSpace ?? null; } note.ring();
  } }); enc.ondequeue = () => note.ring(); let dec = null;
  const waitFor = async full => { while (!failed && !hooks.stopped() && full()) await note.wait(); if (hooks.stopped()) throw new Stopped(); if (failed) throw failed; };
  try {
    enc.configure(config);
    for (const c of clips) {
      const { m, info } = c.src, t = info.t, wanted = new Map(); let start = 0, last = -1, cover = -1;
      for (let i = 0; i < t.size.length; i++) { const s = info.times[i]; if (s >= 0 && s <= c.from + 1e-4 && (cover < 0 || s > info.times[cover])) cover = i; if (t.key[i] && s >= 0 && s <= c.from + 1e-4) start = i; }
      while (start < t.key.length && !t.key[start]) start++;
      for (let i = start; i < t.size.length; i++) { const s = info.times[i]; if (i === cover || (s > c.from + 1e-4 && s < c.to - 1e-4)) { wanted.set(Math.round(s * 1e6), Math.round((c.at + Math.max(0, s - c.from)) * 1e6)); last = i; } }
      const m6 = placement(info.w, info.h, (info.turns + c.turn) % 4, out, c, fit, kept), simple = plain(m6, info.w, info.h, stored), bars = fit; let lastKey = -Infinity;
      dec = new VideoDecoder({ error: e => { failed ??= e; note.ring(); }, output: f => {
        try {
          const at = wanted.get(f.timestamp); if (at === undefined || failed || hooks.stopped()) return; const cs = f.colorSpace, hdr = ['pq', 'hlg', 'smpte2084', 'arib-std-b67'].includes(cs?.transfer) || /P1[02]/.test(f.format ?? ''); let g;
          if (simple && !hdr && f.visibleRect.width === stored.w && f.visibleRect.height === stored.h && (alone || (cs?.matrix === 'bt709' && !cs.fullRange))) g = new VideoFrame(f, { timestamp: at });
          else {
            if (!canvas) { canvas = new OffscreenCanvas(stored.w, stored.h); pen = canvas.getContext('2d', { alpha: false }); pen.imageSmoothingQuality = 'high'; }
            if (bars) { pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = '#000'; pen.fillRect(0, 0, stored.w, stored.h); }
            pen.setTransform(...m6); pen.drawImage(f, 0, 0, info.w, info.h);
            g = new VideoFrame(toVideoColor(pen.getImageData(0, 0, stored.w, stored.h).data, stored.w, stored.h), { format: 'I420', codedWidth: stored.w, codedHeight: stored.h, timestamp: at, colorSpace: VIDEO_COLOR });
          }
          const key = at - lastKey >= 5e6; if (key) lastKey = at; enc.encode(g, { keyFrame: key }); g.close(); hooks.progress(Math.min(1, at / 1e6 / all), 'pictures');
        } catch (e) { failed ??= e; } finally { f.close(); note.ring(); }
      } }); dec.ondequeue = () => note.ring(); dec.configure(info.config);
      for (let i = start; i <= last; i++) { await waitFor(() => dec.decodeQueueSize > 6 || enc.encodeQueueSize > 6); const s = info.times[i]; dec.decode(new EncodedVideoChunk({ type: t.key[i] ? 'key' : 'delta', timestamp: s < 0 ? -1e6 - i : Math.round(s * 1e6), data: await m.reader.bytes(t.off[i], t.size[i]) })); }
      await dec.flush(); if (hooks.stopped()) throw new Stopped(); if (failed) throw failed; dec.close();
    }
    await enc.flush(); if (failed) throw failed; if (!v.size.length) throw new Error('no pictures came out');
  } finally { for (const c of [dec, enc]) if (c && c.state !== 'closed') c.close(); }
  const kept2 = new Reader(store.done('')); let p = 0; const off = v.size.map(n => { const o = p; p += n; return o; }); v.bytes = i => kept2.bytes(off[i], v.size[i]); v.last = Math.max(1000, all * 1e6 - v.us.reduce((a, b) => Math.max(a, b))); return v;
}

/** film: { clips, out: { w, h }, fit, fps, rate, format }. */
export async function drawFilm(film, hooks) {
  const clips = line(film.clips), all = total(clips), ways = new Set(clips.map(c => (c.src.info.turns + c.turn) % 4)), kept = film.format === 'mp4' && ways.size === 1 ? [...ways][0] : 0, stored = turned(film.out.w, film.out.h, kept);
  hooks.progress(0, 'sound'); const sound = await makeSound(clips, film.format, hooks), choices = await chooseEncoder({ ...stored, fps: film.fps, rate: film.rate }, film.format);
  if (!choices.length) throw new Friendly('This browser cannot make a video of this size. Choose a smaller size, or try the latest Chrome or Edge.');
  for (let k = 0; ; k++) {
    let v; try { v = await redraw(clips, film.out, film.fit, kept, choices[k], hooks); } catch (e) { if (e instanceof Stopped || k + 1 >= choices.length) throw e; console.warn(e); continue; }        // some hardware says yes and then fails
    hooks.progress(1, 'writing'); v.codec = choices[k].codec; return { blob: await save(v, stored, kept, sound, film.format, all), opus: film.format === 'mp4' && sound?.codec === 'opus', format: film.format };
  }
}

/** Small pictures along a video, from its complete pictures. each(index, canvas) is called for every one. */
export async function stills(src, count, height, each, stopped) {
  const { m, info } = src, t = info.t, keys = t.key.flatMap((k, i) => (k && info.times[i] >= 0 ? [i] : [])); if (!keys.length) return; const up = turned(info.w, info.h, info.turns), scale = height / up.h, W = Math.max(1, Math.round(up.w * scale)); let shot = null, bad = null, before = -1;
  const dec = new VideoDecoder({ error: e => { bad = e; }, output: f => { shot?.close(); shot = f; } });
  try {
    dec.configure(info.config);
    for (let n = 0; n < count; n++) {
      const at = info.start + (n + 0.3) / count * (info.seconds - info.start), i = keys.reduce((a, b) => (Math.abs(info.times[b] - at) < Math.abs(info.times[a] - at) ? b : a));
      if (i !== before) { dec.decode(new EncodedVideoChunk({ type: 'key', timestamp: 0, data: await m.reader.bytes(t.off[i], t.size[i]) })); await dec.flush(); before = i; } if (stopped() || bad) return; if (!shot) continue;
      const c = Object.assign(document.createElement('canvas'), { width: W, height }), g = c.getContext('2d'); g.setTransform(...placement(info.w, info.h, info.turns, { w: W, h: height }, {}, true, 0)); g.drawImage(shot, 0, 0, info.w, info.h); each(n, c, info.times[i]);
    }
  } finally { shot?.close(); if (dec.state !== 'closed') dec.close(); }
}
