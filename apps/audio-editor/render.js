// Turns the edit list into sound, piece by piece: the same way for listening and for saving.
import { RATE, lengthOf, total, startsOf, follows } from './logic.js';
const FRAME = 1920, HOP = 960, SEEK = 480, EDGE = 240, TOP = 0.97, LEVELS = [-34, -28, -22, -14];
const hann = Float32Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FRAME));

/** Faster or slower speech at the same pitch: short overlapping slices, each moved a little so that the waves fit together (WSOLA). read(from, n) gives the sound. */
export class Stretch {
  constructor(read, from, speed, channels) { this.source = read; this.from = from; this.speed = speed; this.c = channels; this.k = 0; this.last = null; this.rest = Array.from({ length: channels }, () => new Float32Array(HOP)); this.ready = Array.from({ length: channels }, () => new Float32Array(0)); this.at = 0; this.buf = null; }
  async near(a, n) { const b = this.buf; if (!b || a < this.at || a + n > this.at + b[0].length) { this.at = a - 2000; this.buf = await this.source(this.at, Math.max(n + 4000, RATE)); } return a - this.at; }
  async step() {
    const want = this.k ? this.from + Math.round((this.k - 1) * HOP * this.speed) : this.from - HOP; let place = want; if (this.last !== null) { const next = this.last + HOP, lo = Math.min(next, want - SEEK), hi = Math.max(next + HOP, want + SEEK + FRAME), o = await this.near(lo, hi - lo), x = this.buf[0], y = this.buf[1] ?? x, T = next - lo + o, W = want - lo + o; let best = -Infinity, at = 0; const like = (d, st) => { let s = 0, e = 1e-6; for (let i = 0; i < HOP; i += st) { const p = x[T + i] + y[T + i], q = x[W + d + i] + y[W + d + i]; s += p * q; e += q * q; } return s / Math.sqrt(e); }; for (let d = -SEEK; d <= SEEK; d += 6) { const v = like(d, 6); if (v > best) { best = v; at = d; } } const mid = at; best = -Infinity; for (let d = Math.max(-SEEK, mid - 5); d <= Math.min(SEEK, mid + 5); d++) { const v = like(d, 3); if (v > best) { best = v; at = d; } } place = want + at; }
    const o = await this.near(place, FRAME), out = this.buf.map((s, c) => { const r = new Float32Array(HOP), t = this.rest[c]; for (let i = 0; i < HOP; i++) { r[i] = t[i] + s[o + i] * hann[i]; t[i] = s[o + HOP + i] * hann[HOP + i]; } return r; }); this.last = place; if (this.k++ === 0) return this.step(); return out;
  }
  /** The next n samples. */
  async read(n) { const out = this.ready.map(() => new Float32Array(n)); let got = 0; for (;;) { const k = Math.min(n - got, this.ready[0].length); out.forEach((o, c) => o.set(this.ready[c].subarray(0, k), got)); this.ready = this.ready.map(r => r.subarray(k)); got += k; if (got >= n) return out; this.ready = await this.step(); } }
}

/** Keeps the sound below full, looking a few thousandths of a second ahead, so louder never means crackling. Its result comes LAG samples late. */
export const LAG = 239;
export class Limiter {
  constructor(channels) { const L = LAG + 1; this.L = L; this.i = 0; this.old = Array.from({ length: channels }, () => new Float32Array(L)); this.need = new Float32Array(L).fill(1); this.held = new Float32Array(L).fill(1); this.sum = L; this.h = 1; this.low = 1; this.lowAge = 0; this.quiet = L * 2; }
  run(ch) {
    const { L, old } = this, n = ch[0].length, out = ch.map(() => new Float32Array(n)); let top = 0; for (const c of ch) for (let i = 0; i < n; i++) { const v = Math.abs(c[i]); if (v > top) top = v; } const calm = top <= TOP && this.h > 0.99999 && this.quiet >= 2 * L; for (let i = 0; i < n; i++) { const p = this.i, nx = (p + 1) % L; let g = 1; if (!calm) { let m = 0; for (const c of ch) { const v = Math.abs(c[i]); if (v > m) m = v; } const w = m > TOP ? TOP / m : 1; this.need[p] = w; if (w <= this.low) { this.low = w; this.lowAge = 0; } else if (++this.lowAge >= L) { this.low = 1; for (let k = 0; k < L; k++) { const q = (p - k + L) % L; if (this.need[q] < this.low) { this.low = this.need[q]; this.lowAge = k; } } } this.quiet = this.low < 1 ? 0 : this.quiet + 1; this.h = Math.min(this.low, this.h + (1 - this.h) * 0.0002); this.sum += this.h - this.held[p]; this.held[p] = this.h; g = Math.min(1, this.sum / L); } for (let c = 0; c < ch.length; c++) { old[c][p] = ch[c][i]; out[c][i] = old[c][nx] * g; } this.i = nx; } if (calm) { this.need.fill(1); this.held.fill(1); this.sum = L; this.h = 1; this.low = 1; } return out;
  }
}

/** parts: the edit list, tapes: Map of open sounds, music: { src, level 0..3 } under everything, music's own loudness in `loud`. */
export class Renderer {
  constructor(parts, tapes, music = null, loud = -16) { this.parts = parts; this.tapes = tapes; this.st = startsOf(parts); this.total = total(parts); this.music = music && tapes.get(music.src)?.n ? { tape: tapes.get(music.src), gain: 10 ** ((LEVELS[music.level] - Math.max(-50, loud)) / 20) } : null; this.channels = [...parts.map(p => tapes.get(p.src)), this.music?.tape].some(t => t?.channels === 2) ? 2 : 1; this.cur = null; this.pos = null; }
  async piece(i, off, n) { const p = this.parts[i], t = this.tapes.get(p.src); if (p.speed === 1) return t.read(p.from + off, n); if (!this.cur || this.cur.i !== i || this.cur.off !== off) this.cur = { i, off, s: new Stretch((a, m) => t.read(a, m), p.from + Math.round(off * p.speed), p.speed, t.channels) }; const c = this.cur, out = await c.s.read(n); c.off += n; return out; }
  async mix(at, n) {
    const out = Array.from({ length: this.channels }, () => new Float32Array(n)); for (let i = 0; i < this.parts.length; i++) { const p = this.parts[i], s = this.st[i], len = lengthOf(p), a = Math.max(at, s), b = Math.min(at + n, s + len); if (b <= a || !p.src) continue; const got = await this.piece(i, a - s, b - a), q = this.parts[i - 1], z = this.parts[i + 1], g = 10 ** (p.db / 20), g0 = follows(q, p) ? 10 ** (q.db / 20) : 0, g1 = follows(p, z), E = Math.min(EDGE, len >> 1); out.forEach((o, c) => { const x = got[c] ?? got[0]; for (let k = 0, d = a - at, t = a - s; k < x.length; k++, d++, t++) { const r = p.a + (p.b - p.a) * t / len; let v = g; if (t < E) v = g0 + (g - g0) * t / E; else if (!g1 && len - t < E) v = g * (len - t) / E; o[d] += x[k] * v * r * r; } }); }
    if (this.music) { const { tape, gain } = this.music, T = this.total, end = Math.min(n, T - at); for (let k = 0; k < end;) { const from = (at + k) % tape.n, m = Math.min(end - k, tape.n - from), x = await tape.read(from, m); out.forEach((o, c) => { const s = x[c] ?? x[0]; for (let i = 0; i < m; i++) { const t = at + k + i, e = Math.min(1, t / RATE, (T - t) / (3 * RATE)); o[k + i] += s[i] * gain * e * e; } }); k += m; } } return out;
  }
  /** Finished sound from sample `at`. Going on where the last call stopped is quickest. */
  async read(at, n) { if (at !== this.pos) { this.lim = new Limiter(this.channels); this.lim.run(await this.mix(at, LAG)); } const out = this.lim.run(await this.mix(at + LAG, n)); this.pos = at + n; return out; }
}
