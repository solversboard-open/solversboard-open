// The work itself: read a picture, make it smaller, write it again, using the video hardware or software of the browser (WebCodecs).
import { join, int, text } from './bytes.js';
import { box, writeMp4 } from './mp4.js';
import { writeWebm, el, opusEntry } from './webm.js';
import { soundOnly, layout, arrange } from './media.js';
import { soundEntry } from './mp4.js';
import { pickCodec, encode } from './encode.js';
import { describeVideo, shape, showTimes, plan, h264Names, makePicker, timing, toVideoColor } from './logic.js';

export class Friendly extends Error {}
export class Stopped extends Error {}
export const canCompress = typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined';
const RATE = 48000, MAX_SOUND = 2 * 3600;

/** Facts about a video, or a friendly error. */
export async function examine(m, fileSize) {
  const t = m.video[0]; if (!t) throw new Friendly('There is no video in this file.');
  const what = describeVideo(m.kind, t), s = shape(m.kind, t), times = showTimes(m.kind, t, m.scale), seen = times.filter(v => v >= 0);
  if (!seen.length || !s.w || !s.h) throw new Friendly('This video could not be read. It may be damaged.');
  const start = seen.reduce((a, b) => Math.min(a, b)), end = seen.reduce((a, b) => Math.max(a, b)), bytes = t.size.reduce((a, b) => a + b, 0), fps = seen.length > 1 ? Math.min(240, (seen.length - 1) / Math.max(0.001, end - start)) : 30, seconds = end + 1 / fps;
  const config = { codec: what.codec, ...(what.description && { description: what.description }), codedWidth: s.w, codedHeight: s.h };
  let readable = false; try { readable = !!what.codec && (await VideoDecoder.isConfigSupported(config)).supported; } catch { /* unknown kind */ }
  if (!readable) throw new Friendly(`This browser cannot read ${what.label} video. ${what.label === 'HEVC' ? 'Recent iPhones record in it. Try Safari, or Chrome or Edge on a newer computer. On the iPhone you can also choose Settings, Camera, Formats, Most Compatible for new videos.' : 'Try the latest Chrome or Edge.'}`);
  const sound = m.sound ? { rate: m.sound.size.reduce((a, b) => a + b, 0) * 8 / Math.max(1, m.soundSeconds) } : null;
  return { t, config, times, start, seconds, fps, turns: s.turns, matrix: s.matrix, w: s.w, h: s.h, label: what.label, videoRate: bytes * 8 / seconds, sound, size: fileSize };
}
/** Bits per second the sound will take: never more than it takes now. */
export const soundRate = (src, opts) => (!src.sound || opts.mute ? 0 : Math.min(128000, Math.max(24000, src.sound.rate)));

/** Waits for the decoder or encoder without timers, because browsers slow timers down in hidden tabs. */
function bell() { let ring = null; return { ring() { ring?.(); ring = null; }, wait: () => new Promise(r => { ring = r; }) }; }

async function chooseEncoder(p, format) {
  const base = { width: p.w, height: p.h, bitrate: p.rate, framerate: Math.max(1, Math.round(p.fps)), bitrateMode: 'variable', latencyMode: 'quality' };
  const names = format === 'webm' ? ['vp09.00.51.08', 'vp8'] : h264Names(p.w, p.h, p.fps);
  const out = []; for (const hardwareAcceleration of ['no-preference', 'prefer-software']) for (const codec of names) { const c = { ...base, codec, hardwareAcceleration, ...(codec.startsWith('avc1') && { avc: { format: 'avc' } }) }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) out.push(c); } catch { /* try the next */ } }
  return out;
}

const VIDEO_COLOR = { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false };
/** One run through the whole film. Returns { packets, times, keys, setup, color }. */
async function recode(m, src, p, config, turns, { progress, stopped }) {
  const out = { packets: [], times: [], keys: [], setup: null, color: null, last: 0 }, note = bell(), keep = makePicker(p.fps < src.fps * 0.98 ? p.fps : 0, src.fps), shown = new Map(); let failed = null, lastKey = -Infinity, canvas = null, pen = null;
  const enc = new VideoEncoder({ error: e => { failed ??= e; note.ring(); }, output: (chunk, meta) => {
    const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); out.packets.push(b); out.times.push(chunk.timestamp); out.keys.push(chunk.type === 'key'); const c = meta?.decoderConfig;
    if (c && !out.setup) { out.setup = c.description ? new Uint8Array(ArrayBuffer.isView(c.description) ? c.description.buffer.slice(c.description.byteOffset, c.description.byteOffset + c.description.byteLength) : c.description.slice(0)) : null; out.color = c.colorSpace ?? null; } note.ring();
  } });
  const dec = new VideoDecoder({ error: e => { failed ??= e; note.ring(); }, output: f => {
    try {
      const at = f.timestamp / 1e6; if (failed || !shown.has(f.timestamp) || !keep(at)) return;
      const hdr = ['pq', 'hlg', 'smpte2084', 'arib-std-b67'].includes(f.colorSpace?.transfer) || /P1[02]/.test(f.format ?? '');
      let g = f;
      if (hdr || turns || f.visibleRect.width !== p.w || f.visibleRect.height !== p.h) {
        if (!canvas) { canvas = new OffscreenCanvas(p.w, p.h); pen = canvas.getContext('2d', { alpha: false }); pen.imageSmoothingQuality = 'high'; }
        pen.setTransform(1, 0, 0, 1, 0, 0); if (turns) { pen.translate(p.w / 2, p.h / 2); pen.rotate(turns * Math.PI / 2); pen.translate(-(turns % 2 ? p.h : p.w) / 2, -(turns % 2 ? p.w : p.h) / 2); }
        pen.drawImage(f, 0, 0, turns % 2 ? p.h : p.w, turns % 2 ? p.w : p.h); // Converted here, because browsers disagree about the colour range of a canvas.
        g = new VideoFrame(toVideoColor(pen.getImageData(0, 0, p.w, p.h).data, p.w, p.h), { format: 'I420', codedWidth: p.w, codedHeight: p.h, timestamp: f.timestamp, colorSpace: VIDEO_COLOR });
      }
      const key = at - lastKey >= 5; if (key) lastKey = at;
      enc.encode(g, { keyFrame: key }); if (g !== f) g.close(); progress(Math.min(1, (at - src.start) / Math.max(0.1, src.seconds - src.start)));
    } catch (e) { failed ??= e; } finally { f.close(); note.ring(); }
  } });
  dec.ondequeue = enc.ondequeue = () => note.ring();
  try {
    enc.configure(config); dec.configure(src.config);
    const t = src.t; let i = t.key.indexOf(true); if (i < 0) i = 0;
    for (; i < t.size.length; i++) {
      while (!failed && !stopped() && (dec.decodeQueueSize > 6 || enc.encodeQueueSize > 6)) await note.wait();
      if (stopped()) throw new Stopped(); if (failed) throw failed;
      const data = await m.reader.bytes(t.off[i], t.size[i]), us = src.times[i] < 0 ? -1e6 - i : Math.round(src.times[i] * 1e6); if (us >= 0) shown.set(us, 1);
      dec.decode(new EncodedVideoChunk({ type: t.key[i] ? 'key' : 'delta', timestamp: us, data }));
    }
    const all = dec.flush().then(() => enc.flush()); all.catch(() => {}); await all; if (stopped()) throw new Stopped(); if (failed) throw failed;
    if (!out.packets.length) throw new Error('no pictures came out');
  } finally { for (const c of [dec, enc]) if (c.state !== 'closed') c.close(); }
  return out;
}

/* ---------- sound ---------- */
async function prepareSound(m, src, opts, rate, stopped) {
  if (!src.sound || opts.mute) return null;
  const t = m.sound, same = opts.format === 'webm' ? m.kind === 'webm' && t.codec === 'A_OPUS' : m.kind === 'mp4' && t.codec === 'mp4a', light = src.sound.rate <= rate * 1.15, copy = same && { copy: t, bits: src.sound.rate };
  if (copy && light) return copy;
  if (m.soundSeconds <= MAX_SOUND) try {
    const d = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await (await soundOnly(m)).arrayBuffer()); if (stopped()) throw new Stopped();
    const n = Math.min(2, d.numberOfChannels), pieces = layout(m, d.length, RATE); let ch = [];
    if (d.numberOfChannels > 2) { const mix = new OfflineAudioContext(2, d.length, RATE), s = mix.createBufferSource(); s.buffer = d; s.connect(mix.destination); s.start(); const r = await mix.startRendering(); ch = [r.getChannelData(0), r.getChannelData(1)]; } else for (let i = 0; i < n; i++) ch.push(d.getChannelData(i));
    ch = ch.map(c => arrange(c, pieces)); const max = Math.ceil(src.seconds * RATE); if (ch[0].length > max) ch = ch.map(c => c.subarray(0, max));
    if (rate <= 40000 && ch.length === 2) { const [a, b] = ch, o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = (a[i] + b[i]) / 2; ch = [o]; }
    const codec = await pickCodec(opts.format === 'webm' ? ['opus'] : ['aac', 'opus'], ch.length);
    if (codec) return { made: await encode(ch, codec, undefined, Math.round(rate)), bits: rate };
  } catch (e) { if (e instanceof Stopped) throw e; console.warn(e); }
  if (copy) return copy;
  throw new Friendly('This browser cannot convert the sound of this video. Tick "Remove the sound", or try the latest Chrome or Edge.');
}

/* ---------- writing ---------- */
const PRIMARIES = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, TRANSFER = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13, linear: 8, pq: 16, hlg: 18 }, MATRIX = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 };
function pictureEntry(p, setup, color) {
  const parts = [int(0, 6), int(1, 2), int(0, 16), int(p.w, 2), int(p.h, 2), int(0x480000, 4), int(0x480000, 4), int(0, 4), int(1, 2), int(0, 32), int(24, 2), int(0xffff, 2), box('avcC', setup)];
  if (color?.primaries) parts.push(box('colr', text('nclx'), int(PRIMARIES[color.primaries] ?? 2, 2), int(TRANSFER[color.transfer] ?? 2, 2), int(MATRIX[color.matrix] ?? 2, 2), int(color.fullRange ? 128 : 0, 1)));
  return join([int(0, 4), int(1, 4), box('avc1', ...parts)]);
}
const IDENTITY = join([65536, 0, 0, 0, 65536, 0, 0, 0, 2 ** 30].map(v => int(v, 4)));

async function write(m, src, p, v, sound, opts) {
  const raw = t => i => m.reader.bytes(t.off[i], t.size[i]), size = v.packets.map(b => b.length), bytes = i => v.packets[i], a = sound?.made;
  if (opts.format === 'webm') {
    const entry = join([el(0x83, int(1, 1)), el(0x86, text(v.config.codec === 'vp8' ? 'V_VP8' : 'V_VP9')), el(0xe0, el(0xb0, int(p.w, 2)), el(0xba, int(p.h, 2)))]), tracks = [{ entry, size, time: v.times.map(t => t / 1000), key: v.keys, bytes }];
    if (a) tracks.push({ entry: opusEntry(a.channels, a.skip), size: a.packets.map(b => b.length), key: a.packets.map(() => true), time: a.packets.map((_, i) => i * a.frame / a.rate * 1000), bytes: i => a.packets[i] }); else if (sound) tracks.push({ ...sound.copy, bytes: raw(sound.copy) });
    return writeWebm({ doc: 'webm', duration: src.seconds * 1000, tracks }, 'video/webm');
  }
  const S = 90000, scale = m.kind === 'mp4' ? m.scale : 1000, w = timing(v.times, S, 1e6 / p.fps), first = w.start / S > 0.002 ? w.start : 0;
  const tkhd = join([int(3, 4), int(0, 8), int(1, 4), int(0, 4), int(0, 4), int(0, 8), int(0, 8), src.matrix ?? IDENTITY, int(p.w * 65536, 4), int(p.h * 65536, 4)]);
  const picture = { scale: S, size, key: v.keys, dur: w.dur, cts: w.cts, base: first, edits: w.shift ? [{ dur: Math.round(w.length / S * scale), media: w.shift, rate: 65536 }] : [], stsd: pictureEntry(p, v.setup, v.color), tkhd,
    hdlr: join([int(0, 8), text('vide'), int(0, 12), text('Video\0')]), minf: [box('vmhd', int(1, 4), int(0, 8)), box('dinf', box('dref', int(0, 4), int(1, 4), box('url ', int(1, 4))))], bytes };
  const tracks = [picture];
  if (a) tracks.push({ scale: a.rate, size: a.packets.map(b => b.length), dur: a.packets.map(() => a.frame), key: a.packets.map(() => true), stsd: soundEntry(a.codec, a.channels, a.rate, a.config, a.skip), sound: { skip: a.skip, total: a.total }, bytes: i => a.packets[i] }); else if (sound) tracks.push({ ...sound.copy, bytes: raw(sound.copy) });
  return writeMp4({ mvhd: m.kind === 'mp4' ? m.mvhd : null, scale, tracks }, 'video/mp4');
}

/** Compresses. hooks: { progress(0..1, step text), stopped() }. Returns { blob, w, h, opus, tries }. */
export async function compress(m, src, opts, hooks) {
  const turns = opts.format === 'webm' ? src.turns : 0, seen = turns % 2 ? { ...src, w: src.h, h: src.w } : src;      // WebM has no place to store a turn, so the pictures are turned
  let p = plan(seen, opts, soundRate(src, opts)); if (!p) throw new Friendly('This video is too long to fit in that size. Choose a larger size.');
  hooks.progress(0, 'Preparing the sound'); const sound = await prepareSound(m, src, opts, p.audio, hooks.stopped);
  if (opts.quality === 'fit' && sound && sound.bits > p.audio) { p = plan(seen, opts, sound.bits); if (!p) throw new Friendly('This video is too long to fit in that size. Choose a larger size.'); }
  let choices = await chooseEncoder(p, opts.format); if (!choices.length && Math.min(p.w, p.h) > 1080) { p = plan(seen, { ...opts, short: 1080 }, p.audio); choices = await chooseEncoder(p, opts.format); }
  if (!choices.length) throw new Friendly(opts.format === 'webm' ? 'This browser cannot make WebM video. Choose MP4.' : 'This browser cannot make MP4 video. Choose WebM, or try the latest Chrome or Edge.');
  let best = null;
  for (let round = 0, pick = 0; round < 4;) {
    let v; const step = round ? `Adjusting to fit the size, round ${round + 1}` : 'Compressing';
    try { v = await recode(m, src, p, { ...choices[pick], bitrate: p.rate }, turns, { stopped: hooks.stopped, progress: x => hooks.progress(x, step) }); }
    catch (e) { if (e instanceof Stopped || ++pick >= choices.length) throw e; console.warn(e); continue; }              // some hardware says yes and then fails: try the next way
    v.config = choices[pick]; const blob = await write(m, src, p, v, sound, opts), done = { blob, w: src.turns % 2 && !turns ? p.h : p.w, h: src.turns % 2 && !turns ? p.w : p.h, opus: sound?.made?.codec === 'opus' || sound?.copy?.codec === 'Opus', tries: round + 1 };
    if (opts.quality !== 'fit') return done;
    if (blob.size <= opts.limit) { if (!best || blob.size > best.blob.size) best = done; if (blob.size > opts.limit * 0.85 || p.rate >= src.videoRate * 0.98 || round > 1) return best; }
    round++; const other = blob.size - v.packets.reduce((n, b) => n + b.length, 0), got = blob.size - other, room = opts.limit * 0.965 - other; if (room <= 0) break;
    const next = Math.round(Math.max(20000, Math.min(src.videoRate, p.rate * Math.max(0.3, Math.min(2.5, room / got))))); if (Math.abs(next / p.rate - 1) < 0.02) break; p = { ...p, rate: next };
  }
  if (best) return best; throw new Friendly('This video could not be made that small. Choose a larger size or a lower resolution.');
}
