// Decisions and small helpers, without any browser features, so they can be unit tested in Node.
import { boxes } from './mp4.js';
import { children, num } from './webm.js';

export function formatBytes(n) { return n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : (n / 1e9).toFixed(2) + ' GB'; }
export function formatTime(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); }
export function outputName(name, ext) { return (name.replace(/\.[^.]*$/, '') || 'video') + '-small.' + ext; }

/* ---------- what is in the file ---------- */
const hex = (v, n = 2) => v.toString(16).padStart(n, '0');
const h264 = c => `avc1.${hex(c[1])}${hex(c[2])}${hex(c[3])}`;
function hevc(c) {
  let flags = 0; for (let i = 0; i < 32; i++) if (c[2 + (i >> 3)] & (0x80 >> (i & 7))) flags += 2 ** i;       // stored back to front
  const rest = [...c.subarray(6, 12)]; while (rest.length && !rest.at(-1)) rest.pop();
  return `hvc1.${['', 'A', 'B', 'C'][c[1] >> 6]}${c[1] & 31}.${flags.toString(16)}.${c[1] & 32 ? 'H' : 'L'}${c[12]}${rest.map(v => '.' + hex(v)).join('')}`;
}
const av1 = c => `av01.${c[1] >> 5}.${String(c[1] & 31).padStart(2, '0')}${c[2] & 128 ? 'H' : 'M'}.${c[2] & 64 ? (c[2] & 32 ? '12' : '10') : '08'}`;

/** What the browser needs to know to read the pictures: { codec, description, label }, or { label } when the kind is unknown. */
export function describeVideo(kind, t) {
  if (kind === 'mp4') {
    const inner = boxes(t.stsd, 94), get = n => inner.find(b => b.type === n)?.data;
    if (get('avcC')) return { codec: h264(get('avcC')), description: get('avcC').slice(), label: 'H.264' };
    if (get('hvcC')) return { codec: hevc(get('hvcC')), description: get('hvcC').slice(), label: 'HEVC' };
    if (get('av1C')) return { codec: av1(get('av1C')), label: 'AV1' };
    if (get('vpcC')) { const c = get('vpcC'), two = v => String(v).padStart(2, '0'); return { codec: t.codec === 'vp08' ? 'vp8' : `vp09.${two(c[4])}.${two(c[5])}.${two(c[6] >> 4)}`, label: t.codec === 'vp08' ? 'VP8' : 'VP9' }; }
    return { label: t.codec.trim() };
  }
  const setup = children(t.entry).find(x => x.id === 0x63a2)?.data;
  if (t.codec === 'V_VP8') return { codec: 'vp8', label: 'VP8' };
  if (t.codec === 'V_VP9') return { codec: 'vp09.00.51.08', label: 'VP9' };
  if (t.codec === 'V_AV1' && setup) return { codec: av1(setup), label: 'AV1' };
  if (t.codec === 'V_MPEG4/ISO/AVC' && setup) return { codec: h264(setup), description: setup.slice(), label: 'H.264' };
  if (t.codec === 'V_MPEGH/ISO/HEVC' && setup) return { codec: hevc(setup), description: setup.slice(), label: 'HEVC' };
  return { label: t.codec.replace('V_', '') };
}

/** Size as it should be shown (before turning), and the quarter turns a phone stored with it. */
export function shape(kind, t) {
  if (kind === 'mp4') {
    const k = t.tkhd, v = new DataView(k.buffer, k.byteOffset, k.byteLength), m = k.length - 44, a = v.getInt32(m) / 65536, b = v.getInt32(m + 4) / 65536, s = new DataView(t.stsd.buffer, t.stsd.byteOffset, t.stsd.byteLength);
    const w = Math.round(v.getUint32(k.length - 8) / 65536), h = Math.round(v.getUint32(k.length - 4) / 65536), turn = Math.round(Math.atan2(b, a) / (Math.PI / 2));
    return { w: w || s.getUint16(40), h: h || s.getUint16(42), turns: (turn + 4) % 4, matrix: k.slice(m, m + 36) };
  }
  const set = children(children(t.entry).find(x => x.id === 0xe0)?.data ?? new Uint8Array(0)), get = id => { const d = set.find(x => x.id === id)?.data; return d ? num(d) : 0; };
  const pw = get(0xb0), ph = get(0xba), dw = get(0x54b0), dh = get(0x54ba);
  return dw && dh && !get(0x54b2) ? { w: dw, h: dh, turns: 0 } : { w: pw, h: ph, turns: 0 };
}

/** When each stored picture is shown, in seconds from the start of the film. Pictures cut off by an edit get -1. */
export function showTimes(kind, t, scale) {
  if (kind !== 'mp4') return t.time.map(v => v / 1000);
  const at = t.edits.findIndex(e => e.media >= 0), edit = t.edits[at], delay = t.edits.slice(0, Math.max(0, at)).reduce((n, e) => n + e.dur, 0) / scale + t.base / t.scale, skip = (edit?.media ?? 0) / t.scale, end = edit?.dur ? delay + edit.dur / scale : Infinity;
  let c = 0;
  return t.dur.map((d, i) => { const s = (c + (t.cts?.[i] ?? 0)) / t.scale - skip + delay; c += d; return s + d / t.scale <= delay + 1e-6 || s >= end - 1e-6 ? -1 : Math.max(delay, s); });
}

/* ---------- how small ---------- */
const BASE = { high: 7.5e6, balanced: 3.8e6, small: 1.9e6 }, SHARE = { high: 0.8, balanced: 0.55, small: 0.33 }, AUTO = { high: 2160, balanced: 1080, small: 720 };
/** Even numbers that keep the shape, with the short side at most `short`. */
export function fit(w, h, short) { const s = Math.min(1, short / Math.min(w, h)); return { w: Math.max(2, Math.round(w * s / 2) * 2), h: Math.max(2, Math.round(h * s / 2) * 2) }; }
const wanted = (w, h, fps, quality) => BASE[quality] * (w * h / 2073600) ** 0.8 * (fps / 30) ** 0.6;

/**
 * src: { w, h, fps, seconds, videoRate (bits per second), label }. opts: { quality: 'high' | 'balanced' | 'small' | 'fit', limit (bytes), short (0 = automatic), fps (0 = keep), format }.
 * audioRate: bits per second the sound will take. Returns { w, h, fps, rate, audio }.
 */
export function plan(src, opts, audioRate) {
  const fps = opts.fps ? Math.min(opts.fps, src.fps) : src.fps, saver = opts.format === 'webm' ? 0.75 : 1;
  if (opts.quality !== 'fit') {
    const size = fit(src.w, src.h, opts.short || AUTO[opts.quality]), shrink = (size.w * size.h / (src.w * src.h)) ** 0.7, newer = /HEVC|AV1|VP9/.test(src.label) && saver === 1 ? 1.3 : 1;
    return { ...size, fps, rate: Math.round(Math.max(60000, Math.min(wanted(size.w, size.h, fps, opts.quality) * saver, src.videoRate * SHARE[opts.quality] * shrink * newer))), audio: audioRate };
  }
  const total = opts.limit * 8 * 0.965 / src.seconds - fps * 160;       // room for the file's own index
  const audio = Math.min(audioRate, total > 400000 ? audioRate : total > 160000 ? 64000 : 32000), rate = Math.floor(Math.min(total - audio, src.videoRate));
  if (rate < 40000) return null;
  let size = null; for (const s of opts.short ? [opts.short] : [2160, 1440, 1080, 720, 540, 480, 360, 240]) { size = fit(src.w, src.h, s); if (rate >= wanted(size.w, size.h, fps, 'small') * saver * 0.55) break; }
  return { ...size, fps, rate, audio };
}

/** H.264 names from best to most basic, with the level that fits this size and speed. */
export function h264Names(w, h, fps) {
  const blocks = Math.ceil(w / 16) * Math.ceil(h / 16), level = [[31, 3600, 108000], [40, 8192, 245760], [42, 8704, 522240], [51, 36864, 983040], [52, 36864, 2073600]].find(l => blocks <= l[1] && blocks * fps <= l[2])?.[0] ?? 52;
  return ['6400', '4d00', '42e0'].map(p => 'avc1.' + p + hex(level));
}

/** Picks which pictures to keep when lowering the frame rate. */
export function makePicker(fps, sourceFps) {
  if (!fps || fps >= sourceFps * 0.98) return () => true;
  let next = -Infinity; return t => { if (t < next - 0.4 / sourceFps) return false; next = Math.max(next + 1 / fps, t + 0.5 / fps); return true; };
}

/** Turns picture times (whole microseconds, in stored order) into the tables that MP4 needs. */
export function timing(us, scale, lastUs) {
  const show = us.map(v => Math.round(v * scale / 1e6)), sorted = [...show].sort((a, b) => a - b), start = sorted[0], end = sorted.at(-1) + Math.max(1, Math.round(lastUs * scale / 1e6));
  const dur = sorted.map((v, i) => (sorted[i + 1] ?? end) - v), shift = sorted.reduce((m, v, i) => Math.max(m, v - show[i]), 0), cts = show.map((v, i) => v - sorted[i] + shift);
  return { dur, cts: cts.some(Boolean) ? cts : null, shift, start, length: end - start };
}

/** Screen colours (RGBA) to the kind that video uses: BT.709, standard range, one colour value for every four pixels. w and h are even. */
export function toVideoColor(d, w, h) {
  const n = w * h, out = new Uint8Array(n * 1.5), q = n / 4;
  for (let y = 0, c = 0; y < h; y += 2) for (let x = 0; x < w; x += 2, c++) {
    let r = 0, g = 0, b = 0;
    for (let k = 0; k < 4; k++) { const p = (y + (k >> 1)) * w + x + (k & 1), i = p * 4, R = d[i], G = d[i + 1], B = d[i + 2]; r += R; g += G; b += B; out[p] = (R * 11966 + G * 40254 + B * 4064 + 1081344) >> 16; }
    out[n + c] = (r * -1649 + g * -5547 + b * 7196 + 8421376) >> 16; out[n + q + c] = (r * 7196 + g * -6536 + b * -660 + 8421376) >> 16;
  }
  return out;
}
