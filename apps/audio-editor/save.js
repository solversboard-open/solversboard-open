// Writes the finished sound as MP3, M4A or WAV, piece by piece.
import { pickCodec, encode } from './encode.js';
import { withSound } from './media.js';
import { int, text, join } from './bytes.js';
import { RATE } from './logic.js';
export class Stopped extends Error {}
/** small: for voices and little data; good; best. kbps is for two channels, one channel takes `one`. */
export const QUALITY = { small: { hz: 24000, kbps: 48, one: 48, mono: true }, good: { hz: 48000, kbps: 128, one: 80 }, best: { hz: 48000, kbps: 224, one: 128 } };
export const rateOf = (format, q, channels) => (format === 'wav' ? RATE * 16 * channels : (channels === 1 || QUALITY[q].mono ? QUALITY[q].one : QUALITY[q].kbps) * 1000);
/** Half as many samples, without the high tones that no longer fit. */
export class Half { constructor() { const M = 31; this.h = Float32Array.from({ length: 2 * M + 1 }, (_, i) => { const x = i - M; return (x ? Math.sin(Math.PI * x * 0.46) / (Math.PI * x) : 0.46) * (0.54 + 0.46 * Math.cos(Math.PI * x / M)); }); this.old = new Float32Array(2 * M); } run(x) { const { h, old } = this, N = old.length, all = new Float32Array(N + x.length), out = new Float32Array(x.length >> 1); all.set(old); all.set(x, N); for (let i = 0; i < out.length; i++) { let s = 0; for (let k = 0, p = 2 * i; k < h.length; k++) s += h[k] * all[p + k]; out[i] = s; } this.old = all.slice(all.length - N); return out; } }
const toInt = c => { const o = new Int16Array(c.length); for (let i = 0; i < c.length; i++) o[i] = Math.round(Math.max(-1, Math.min(1, c[i])) * 32767); return o; }, one = ch => (ch.length === 1 ? ch : [ch[0].map((v, i) => (v + ch[1][i]) / 2)]);
/** Title and name for players (ID3). */
export function id3(title, by) { const frame = (id, s) => { const b = new Uint8Array(3 + s.length * 2); b.set([1, 255, 254]); for (let i = 0; i < s.length; i++) { b[3 + i * 2] = s.charCodeAt(i) & 255; b[4 + i * 2] = s.charCodeAt(i) >> 8; } return join([text(id), int(b.length, 4), int(0, 2), b]); }, body = join([...(title ? [frame('TIT2', title)] : []), ...(by ? [frame('TPE1', by)] : [])]), n = body.length; return n ? join([text('ID3'), Uint8Array.of(3, 0, 0, n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127), body]) : body; }
export function waveHead(n, channels) { const u = (v, k) => int(v, k).reverse(), size = n * channels * 2; return join([text('RIFF'), u(36 + size, 4), text('WAVEfmt '), u(16, 4), u(1, 2), u(channels, 2), u(RATE, 4), u(RATE * channels * 2, 4), u(channels * 2, 2), u(16, 2), text('data'), u(size, 4)]); }
export const canM4a = () => pickCodec(['aac'], 1).then(Boolean, () => false);
/** r: a Renderer. o: { format, quality, title, by, progress(0..1), stopped() }. Returns a file as Blob. */
export async function save(r, { format, quality, title = '', by = '', progress = () => {}, stopped = () => false }) {
  const q = QUALITY[quality], mono = r.channels === 1 || (format !== 'wav' && q.mono), n = r.total, take = async (at, k) => { if (stopped()) throw new Stopped(); const ch = await r.read(at, k); return mono ? one(ch) : ch; }, breathe = () => new Promise(ok => setTimeout(ok));
  if (format === 'm4a') return withSound(null, await encode({ channels: mono ? 1 : 2, total: n, read: take }, 'aac', p => progress(p * 0.98), rateOf('m4a', quality, mono ? 1 : 2)));
  if (format === 'wav') { const parts = [waveHead(n, mono ? 1 : 2)]; for (let at = 0; at < n;) { const k = Math.min(RATE * 5, n - at), ch = (await take(at, k)).map(toInt); if (mono) parts.push(new Blob([ch[0]])); else { const o = new Int16Array(k * 2); for (let i = 0; i < k; i++) { o[i * 2] = ch[0][i]; o[i * 2 + 1] = ch[1][i]; } parts.push(new Blob([o])); } at += k; progress(at / n); await breathe(); } return new Blob(parts, { type: 'audio/wav' }); }
  const halves = q.hz === RATE ? null : Array.from({ length: mono ? 1 : 2 }, () => new Half()), enc = new globalThis.lamejs.Mp3Encoder(mono ? 1 : 2, q.hz, mono ? q.one : q.kbps), parts = [id3(title, by)]; for (let at = 0; at < n;) { const k = Math.min(1152 * 40, n - at); let ch = await take(at, k); if (halves) ch = ch.map((c, i) => halves[i].run(c)); const b = enc.encodeBuffer(...ch.map(toInt)); if (b.length) parts.push(new Uint8Array(b)); at += k; progress(at / n); await breathe(); } const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end)); return new Blob(parts, { type: 'audio/mpeg' });
}
