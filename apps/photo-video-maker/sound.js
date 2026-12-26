// Music and voices: opened once, kept small, and mixed piece by piece, the same for listening and for the video.
import { RATE, musicLine, voiceLine, duck, beatOf } from './logic.js';

/** Opened sounds: Map pic → { ch: [Int16Array], n, beat }. */
export const bank = new Map();
/** Opens a sound file; gives its length in seconds. Throws when the browser can't read it. */
export async function openSound(pic, blob) {
  if (bank.has(pic)) return bank.get(pic).n / RATE; const d = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer()); if (!d.length) throw new Error('empty sound');
  const ch = Array.from({ length: Math.min(2, d.numberOfChannels) }, (_, k) => { const x = d.getChannelData(k), out = new Int16Array(x.length); for (let i = 0; i < x.length; i++) { const v = x[i]; out[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : v * 32767; } return out; }); bank.set(pic, { ch, n: d.length }); return d.length / RATE;
}
/** The beat of a song that is open, or null. */
export function beat(pic) { const s = bank.get(pic); if (!s) return null; if (s.beat === undefined) { const n = Math.floor(Math.min(s.n, RATE * 300) / 4), x = new Float32Array(n), [a, b = a] = s.ch; for (let i = 0; i < n; i++) { let v = 0; for (let k = 0; k < 4; k++) v += a[i * 4 + k] + b[i * 4 + k]; x[i] = v / 262144; } s.beat = beatOf(x, RATE / 4); } return s.beat; }
/** The sound of the whole film: { channels, total, read(at, n) }, or null when there is none. */
export function mixer(d, line) {
  const songs = musicLine(d, line.total).filter(s => bank.has(s.pic)), voices = voiceLine(line).filter(v => bank.has(v.pic)); if (!songs.length && !voices.length) return null; const total = Math.round(line.total * RATE);
  return { channels: 2, total, read(at, n) {
    const out = [new Float32Array(n), new Float32Array(n)], end = at + n, STEP = 480;
    for (const s of songs) { const a = Math.round(s.at * RATE), b = a + Math.round(s.secs * RATE); if (b <= at || a >= end) continue; const q = bank.get(s.pic), from = Math.round(s.from * RATE), i0 = Math.max(at, a), i1 = Math.min(end, b, a + q.n - from); let g = 0, dg = 0; for (let i = i0; i < i1; i++) { if (i === i0 || i % STEP === 0) { const gain = x => { const t = x / RATE; return d.loud * duck(voices, t, d.under) * Math.max(0, Math.min(1, (t - s.at) / s.in, (s.at + s.secs - t) / s.out)); }; g = gain(i); dg = (gain(i + STEP) - g) / STEP; } g += dg; const k = from + i - a, l = q.ch[0][k] / 32768; out[0][i - at] += l * g; out[1][i - at] += (q.ch[1] ? q.ch[1][k] / 32768 : l) * g; } }
    for (const v of voices) { const a = Math.round(v.at * RATE), q = bank.get(v.pic), i0 = Math.max(at, a), i1 = Math.min(end, a + q.n, total); for (let i = i0; i < i1; i++) { const l = q.ch[0][i - a] / 32768; out[0][i - at] += l; out[1][i - at] += l; } }
    for (const c of out) for (let i = 0; i < n; i++) { const x = c[i], y = Math.abs(x); if (y > 0.8) c[i] = Math.sign(x) * (0.8 + 0.2 * Math.tanh((y - 0.8) / 0.2)); } return out;
  } };
}
let ctx = null;
export const speaker = () => { ctx ??= new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
/** Plays a film's sound from a moment on and keeps the time. */
export class Player {
  constructor(mix, total, from) { this.c = speaker(); this.mix = mix; this.end = total; this.from = from; this.t0 = this.c.currentTime + 0.12; this.next = Math.round(from * RATE); this.nodes = new Set(); this.on = true; if (mix) { this.feed(); this.timer = setInterval(() => this.feed(), 250); } }
  time() { return Math.max(this.from, this.from + this.c.currentTime - this.t0); }
  feed() { const N = RATE / 2; while (this.on && this.next < this.mix.total && (this.next / RATE - this.from) + this.t0 < this.c.currentTime + 1.6) { const n = Math.min(N, this.mix.total - this.next), l = this.mix.read(this.next, n), b = this.c.createBuffer(2, n, RATE); l.forEach((x, k) => b.copyToChannel(x, k)); const s = this.c.createBufferSource(); s.buffer = b; s.connect(this.c.destination); s.onended = () => this.nodes.delete(s); this.nodes.add(s); const when = this.t0 + this.next / RATE - this.from; if (when >= this.c.currentTime) s.start(when); else s.start(0, Math.min(b.duration, this.c.currentTime - when)); this.next += n; } }
  stop() { this.on = false; clearInterval(this.timer); for (const s of this.nodes) try { s.stop(); } catch { /* ended */ } this.nodes.clear(); }
}
export const canRecord = typeof MediaRecorder !== 'undefined' && !!globalThis.navigator?.mediaDevices?.getUserMedia;
/** Records the microphone. stop() gives { blob } as the browser wrote it. */
export async function record() { speaker(); const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } }), off = () => stream.getTracks().forEach(t => t.stop()); let r; try { r = new MediaRecorder(stream); } catch (e) { off(); throw e; } const list = []; r.ondataavailable = e => { if (e.data.size) list.push(e.data); }; const end = new Promise(f => { r.onstop = f; }); r.start(500); return { stop: async () => { if (r.state !== 'inactive') r.stop(); await end; off(); return new Blob(list, { type: r.mimeType }); } }; }
