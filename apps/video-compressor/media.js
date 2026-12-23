// Takes the sound out of a video, and puts cleaned sound back next to the untouched pictures.
import { readMp4, writeMp4, placeMp4, soundEntry } from './mp4.js';
import { readWebm, writeWebm, opusEntry } from './webm.js';

const MP4_SOUND = ['mp4a', 'Opus', '.mp3', 'fLaC', 'alac', 'sowt', 'twos', 'lpcm', 'in24', 'ulaw', 'alaw', 'ac-3', 'ec-3'];
const raw = (m, t) => i => m.reader.bytes(t.off[i], t.size[i]);

/** Looks inside a file. null: not a kind this app can take apart (the browser may still be able to play its sound). */
export async function inspect(file, progress) {
  const m = await readMp4(file) ?? await readWebm(file, progress); if (!m) return null;
  m.sound = m.audio.find(t => MP4_SOUND.includes(t.codec)) ?? m.audio[0] ?? null;
  if (m.sound) m.soundSeconds = m.kind === 'mp4' ? m.sound.dur.reduce((a, b) => a + b, 0) / m.sound.scale : (m.sound.time.at(-1) - m.sound.time[0]) / 1000;
  return m;
}

/** A small file with only the sound, exactly as it was, for the browser to decode. */
export function soundOnly(m) {
  const t = m.sound;
  if (m.kind === 'mp4') return writeMp4({ ftyp: m.ftyp, scale: 1000, mvhd: null, tracks: [{ ...t, base: 0, edits: [], bytes: raw(m, t) }] }, 'audio/mp4');
  return writeWebm({ doc: m.doc, duration: t.time.at(-1) - t.time[0] + 20, tracks: [{ ...t, time: t.time.map(v => v - t.time[0]), bytes: raw(m, t) }] }, 'audio/webm');
}

/**
 * Where each stretch of decoded sound belongs: [{ from, to, at }] in samples. `decoded` is how many samples came out.
 * Handles sound that starts late, hidden lead-in samples, and gaps left by paused recordings.
 */
export function layout(m, decoded, rate) {
  const t = m.sound; let start, times, each, lead;
  if (m.kind === 'mp4') {
    const p = placeMp4(m, t), unit = t.dur.slice().sort((a, b) => a - b)[t.dur.length >> 1] || 1, plain = t.lumps; start = p.delay - p.skip; each = unit / t.scale * rate;
    // The last packet may be cut short.
    const total = plain ? decoded : (t.dur.length * unit - Math.max(0, unit - t.dur.at(-1))) / t.scale * rate; lead = total - decoded > 0 && total - decoded < 0.12 * rate ? total - decoded : 0;
    let c = 0; times = plain ? null : t.dur.map(d => { const v = c; c += d / t.scale; return v; });
  } else {
    // Browsers cut off the lead-in that the file announces.
    start = (t.time[0] - t.delay) / 1000; each = decoded / t.frames; lead = t.delay / 1000 * rate;
    if (t.codec === 'A_OPUS') { const ms = each / rate * 1000, exact = [2.5, 5, 10, 20, 40, 60].reduce((a, b) => (Math.abs(b - ms) < Math.abs(a - ms) ? b : a)); each = exact / 1000 * rate; lead = Math.max(0, Math.min(t.delay / 1000 * rate, t.frames * each - decoded)); }
    if (t.codec === 'A_VORBIS' || t.lace.some(Boolean)) times = null; else times = t.time.map(v => (v - t.time[0]) / 1000);
  }
  const out = [{ from: 0, to: decoded, at: Math.round(start * rate + lead) }];
  if (times) for (let i = 1, shift = 0; i < times.length; i++) {
    const late = times[i] * rate - i * each - shift;
    if (Math.abs(late) > 0.06 * rate) { shift += late; const from = Math.max(0, Math.round(i * each - lead)); if (from >= decoded) break; out.at(-1).to = from; out.push({ from, to: decoded, at: Math.round(start * rate + lead + from + shift) }); }
  }
  return out;
}
export function arrange(channel, pieces) {
  if (pieces.length === 1 && pieces[0].at === 0) return channel;
  const out = new Float32Array(Math.max(1, ...pieces.map(p => p.at + p.to - p.from)));
  for (const p of pieces) { const skip = Math.max(0, -p.at); if (p.from + skip < p.to) out.set(channel.subarray(p.from + skip, p.to), p.at + skip); }
  return out;
}

/** sound: { codec: 'aac' | 'opus', channels, rate, frame (samples per packet), skip, config, packets: [Uint8Array], total (samples) }. */
export function withSound(m, sound, progress) {
  const n = sound.packets.length, bytes = i => sound.packets[i], size = sound.packets.map(p => p.length), key = new Array(n).fill(true), video = m?.video ?? [];
  if (m ? m.kind === 'mp4' : sound.codec === 'aac') {
    const a = { scale: sound.rate, size, dur: new Array(n).fill(sound.frame), key, stsd: soundEntry(sound.codec, sound.channels, sound.rate, sound.config, sound.skip), sound: { skip: sound.skip, total: sound.total }, bytes };
    return writeMp4({ ftyp: m?.ftyp, mvhd: m?.mvhd, scale: m?.scale ?? 1000, tracks: [...video.map(t => ({ ...t, bytes: raw(m, t) })), a] }, video.length ? 'video/mp4' : 'audio/mp4', progress);
  }
  if (sound.codec !== 'opus') throw new Error('WebM needs Opus sound.');
  const a = { entry: opusEntry(sound.channels, sound.skip), size, key, time: size.map((_, i) => i * sound.frame / sound.rate * 1000), bytes };
  const end = Math.max(sound.total / sound.rate * 1000, ...video.map(t => t.time.at(-1) + (t.time.at(-1) - (t.time.at(-2) ?? 0))));
  return writeWebm({ doc: m?.doc ?? 'webm', duration: end, tracks: [...video.map(t => ({ ...t, bytes: raw(m, t) })), a] }, video.length ? 'video/webm' : 'audio/webm', progress);
}
