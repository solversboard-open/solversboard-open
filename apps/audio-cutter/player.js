// Plays the edit list as it is made: half a second at a time, always a little ahead.
import { RATE } from './logic.js';
export class Player {
  constructor(ended) { this.ended = ended; this.run = null; this.ctx = null; }
  get playing() { return !!this.run; }
  /** Where we are, in samples. */
  get at() { const r = this.run; return r ? Math.max(r.from, Math.min(r.to, Math.round(r.from + (this.ctx.currentTime - r.t0) * RATE))) : 0; }
  async play(renderer, from, to) {
    this.stop(); this.ctx ??= new AudioContext({ sampleRate: RATE }); const ctx = this.ctx; ctx.resume().catch(() => {}); const run = this.run = { from, to, t0: ctx.currentTime + 0.12, list: new Set() }; let at = from, size = 7200;
    while (this.run === run) { const when = run.t0 + (at - from) / RATE; if (at < to && when - ctx.currentTime < 1.5) { const n = Math.min(size, to - at), ch = await renderer.read(at, n); if (this.run !== run) return; const b = ctx.createBuffer(ch.length, n, RATE); ch.forEach((c, i) => b.copyToChannel(c, i)); let start = run.t0 + (at - from) / RATE; const late = ctx.currentTime + 0.01 - start; if (late > 0) { run.t0 += late; start += late; } const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(start); run.list.add(s); s.onended = () => run.list.delete(s); at += n; size = 24000; continue; } if (at >= to && ctx.currentTime >= run.t0 + (to - from) / RATE) { this.run = null; this.ended(to); return; } await new Promise(r => setTimeout(r, 40)); }
  }
  /** Stops and returns where it stopped. */
  stop() { const r = this.run; if (!r) return null; const at = this.at; this.run = null; for (const s of r.list) try { s.stop(); } catch { /* not started */ } return at; }
}
