// Compresses sound with the encoder built into the browser (WebCodecs).
import { withSound } from './media.js';

const RATE = 48000, FRAME = { aac: 1024, opus: 960 };
const settings = (codec, channels, bitrate) => ({ codec: codec === 'aac' ? 'mp4a.40.2' : 'opus', sampleRate: RATE, numberOfChannels: channels, bitrate: bitrate ?? (channels === 2 ? 160000 : 96000) });

/** 'aac' or 'opus', whichever this browser can make first, or null. */
export async function pickCodec(wanted, channels) {
  if (typeof AudioEncoder === 'undefined') return null;
  for (const c of wanted) try { if ((await AudioEncoder.isConfigSupported(settings(c, channels))).supported) return c; } catch { /* not known here */ }
  return null;
}

async function pack(ch, codec, progress = () => {}, bitrate) {
  const live = !Array.isArray(ch), channels = live ? ch.channels : ch.length, total = live ? ch.total : ch[0].length, packets = []; let config = null, failed = null;
  const enc = new AudioEncoder({ error: e => { failed = e; }, output: (chunk, meta) => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); packets.push(b); const d = meta?.decoderConfig?.description; if (d && !config) config = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); } });
  enc.configure(settings(codec, channels, bitrate));
  const step = FRAME[codec] * 40, end = total + 5 * FRAME[codec];                      // silence at the end pushes out the last bit of sound
  for (let at = 0; at < end && !failed; at += step) {
    const n = Math.min(step, end - at), data = new Float32Array(n * channels);
    if (at < total) (live ? await ch.read(at, Math.min(n, total - at)) : ch.map(c => c.subarray(at, Math.min(total, at + n)))).forEach((c, k) => data.set(c, k * n));
    const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: channels, timestamp: Math.round(at / RATE * 1e6), data }); enc.encode(a); a.close();
    while (enc.encodeQueueSize > 8 && !failed) await new Promise(r => setTimeout(r, 2));
    progress(at / end);
  }
  if (!failed) await enc.flush().catch(e => { failed = e; });
  if (failed) throw failed;
  enc.close(); return { codec, channels, rate: RATE, frame: FRAME[codec], config, packets, total, skip: 0 };
}

/** AAC encoders add a little silence in front, and how much differs by system. This measures it with a test beep. */
async function measureDelay(channels) {
  const n = 24000, at = 12000, beep = new Float32Array(n); for (let i = -400; i <= 400; i++) beep[at + i] = 0.8 * Math.cos(i * 0.12) * Math.exp(-((i / 130) ** 2));
  const s = await pack(new Array(channels).fill(beep), 'aac'), file = await withSound(null, { ...s, total: s.packets.length * s.frame });
  const d = (await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer())).getChannelData(0);
  let best = 0, where = 0; for (let l = 0; l <= 4096; l++) { let sum = 0; for (let i = -400; i <= 400; i++) sum += beep[at + i] * (d[at + l + i] ?? 0); if (sum > best) { best = sum; where = l; } }
  return best > 5 ? where : 1024;
}

/** ch: sound as one or two lists of samples, or { channels, total, read(at, n) } for sound made while it is needed. bitrate: bits per second, or nothing for good quality. */
export async function encode(ch, codec, progress, bitrate) {
  const s = await pack(ch, codec, progress, bitrate);
  s.skip = codec === 'aac' ? await measureDelay(s.channels).catch(() => 1024) : s.config?.length >= 12 ? s.config[10] | s.config[11] << 8 : 312;
  return s;
}
