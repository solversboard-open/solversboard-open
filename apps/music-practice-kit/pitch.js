// Finds the pitch of a sound by comparing it with itself a little later (McLeod's method). No AI, no browser features.
/** Likeness of a sound with itself, `lag` samples later: 1 is the same. */
function alike(x, lag, from, to) { let both = 0, sum = 0; for (let i = from; i + lag < to; i++) { const a = x[i], b = x[i + lag]; both += a * b; sum += a * a + b * b; } return sum ? (2 * both) / sum : 0; }
/** Exact top between three points: [place, height]. */
function top(a, b, c, at) { const d = a - 2 * b + c, s = d ? (a - c) / (2 * d) : 0; return [at + Math.max(-1, Math.min(1, s)), b - ((a - c) * s) / 4]; }
export function loudness(x) { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); }
/** The pitch of a piece of sound in hertz: { hz, sure } or null for silence and noise. */
export function pitchOf(x, rate, { low = 27, high = 4300, quiet = 0.004 } = {}) {
  let mean = 0; for (const v of x) mean += v; mean /= x.length; const y = Float32Array.from(x, v => v - mean); if (loudness(y) < quiet) return null;
  const half = new Float32Array(y.length >> 1), n = half.length; for (let i = 0; i < n; i++) half[i] = (y[2 * i] + y[2 * i + 1]) / 2;     // half the samples are enough to find the place
  const most = Math.min(Math.floor(rate / 2 / low), Math.floor(n * 0.62)), least = Math.max(2, Math.floor(rate / 2 / high) - 1), s = new Float32Array(most + 2); for (let l = least; l <= most + 1; l++) s[l] = alike(half, l, 0, n);
  let l = least; while (l <= most && s[l] > 0) l++; const tops = []; for (; l <= most; l++) if (s[l] > 0 && s[l] >= s[l - 1] && s[l] > s[l + 1]) tops.push(top(s[l - 1], s[l], s[l + 1], l)); 
  // The highest notes last only a few samples: these are looked for with all of them.
  const f = new Float32Array(66), first = Math.max(3, Math.floor(rate / high) - 1); for (let k = 2; k < 66; k++) f[k] = alike(y, k, 0, y.length); let k = 2; while (k < 65 && f[k] > 0) k++; const fine = []; for (; k < 65; k++) if (k >= first && f[k] > 0 && f[k] >= f[k - 1] && f[k] > f[k + 1]) { const [a, h] = top(f[k - 1], f[k], f[k + 1], k); fine.push([a / 2, h]); }
  const slow = tops.filter(x2 => x2[0] > 32); tops.length = 0; tops.push(...fine, ...slow); if (!tops.length) return null;
  const best = Math.max(...tops.map(x2 => x2[1])), hit = tops.find(x2 => x2[1] >= best * 0.9); if (hit[1] < 0.8) return null; let lag = hit[0] * 2, sure = hit[1];
  // Look again with all samples, several rounds later, so that small differences are seen.
  for (const times of [1, 2, 4, 8, 16, 32]) { const near = lag * times; if (near > y.length * 0.55) break; let at = Math.round(near), b = alike(y, at, 0, y.length); for (let k = 0; k < 6; k++) { const a = alike(y, at - 1, 0, y.length), c = alike(y, at + 1, 0, y.length); if (a > b) { at--; b = a; } else if (c > b) { at++; b = c; } else { const [p, h] = top(a, b, c, at); if (Math.abs(p - near) < Math.max(1.5, lag * 0.1)) { lag = p / times; if (times === 1) sure = h; } break; } } if (b < 0.7) break; }
  return { hz: rate / lag, sure: Math.min(1, sure) };
}
/** Calms the needle: the middle of the last few pitches, begun anew when the note changes. */
export class Calm {
  constructor(keep = 5) { this.keep = keep; this.list = []; }
  add(hz) { const last = this.list.at(-1); if (last && Math.abs(12 * Math.log2(hz / last)) > 0.7) { this.odd = (this.odd ?? 0) + 1; if (this.odd < 2) return this.now(); this.list = []; } this.odd = 0; this.list.push(hz); if (this.list.length > this.keep) this.list.shift(); return this.now(); }
  now() { const l = [...this.list].sort((a, b) => a - b); return l.length ? l[l.length >> 1] : null; }
  clear() { this.list = []; this.odd = 0; }
}
