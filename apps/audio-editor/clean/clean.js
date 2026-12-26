// The noise cleaner. One self-contained function, so its source can also run inside a background worker.
// No AI: it measures the steady noise in each part of the sound and turns those frequencies down whenever speech is not covering them
// (log-spectral amplitude estimator, Ephraim and Malah 1985, with speech-presence weighting after Cohen 2002).

/**
 * channels: one or two Float32Array, cleaned in place. opts:
 *   strength 'light' | 'normal' | 'strong', rumble: bool, hum: bool, louder: bool, sample: [fromSecond, toSecond] with only noise, or null.
 * Returns { hum: 0 | 50 | 60, gain }.
 */
export function clean(channels, rate, opts, progress = () => {}) {
  const len = channels[0].length, A = channels[0], B = channels[1] ?? null;
  const { cut, over } = { light: { cut: 10, over: 1 }, normal: { cut: 20, over: 1 }, strong: { cut: 34, over: 1.15 } }[opts.strength] ?? { cut: 20, over: 1 };

  /* ----- plain filters ----- */
  const run = (d, f) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = d[i], y = f.b0 * x + f.b1 * x1 + f.b2 * x2 - f.a1 * y1 - f.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = Math.abs(y) < 1e-20 ? 0 : y; d[i] = y; } };
  const filter = (type, hz, q) => {
    const w = 2 * Math.PI * hz / rate, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a;
    return type === 'notch' ? { b0: 1 / a0, b1: -2 * c / a0, b2: 1 / a0, a1: -2 * c / a0, a2: (1 - a) / a0 } : { b0: (1 + c) / 2 / a0, b1: -(1 + c) / a0, b2: (1 + c) / 2 / a0, a1: -2 * c / a0, a2: (1 - a) / a0 };
  };

  /* ----- fast Fourier transform, in place ----- */
  function makeFFT(n) {
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; rev[i] = j; }
    return (re, im) => {
      for (let i = 0; i < n; i++) { const j = rev[i]; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let s = 0; s < n; s += 4) {                                               // the first two rounds need no multiplications
        const a = re[s] + re[s + 1], b = im[s] + im[s + 1], c = re[s] - re[s + 1], d = im[s] - im[s + 1], e = re[s + 2] + re[s + 3], f = im[s + 2] + im[s + 3], g = re[s + 2] - re[s + 3], h = im[s + 2] - im[s + 3];
        re[s] = a + e; im[s] = b + f; re[s + 2] = a - e; im[s + 2] = b - f; re[s + 1] = c + h; im[s + 1] = d - g; re[s + 3] = c - h; im[s + 3] = d + g;
      }
      for (let size = 8; size <= n; size <<= 1) {
        const half = size >> 1, step = n / size;
        for (let s = 0; s < n; s += size) for (let k = 0, t = 0; k < half; k++, t += step) {
          const p = s + k, q = p + half, c = cos[t], w = sin[t], r = re[q] * c + im[q] * w, m = im[q] * c - re[q] * w;
          re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m;
        }
      }
    };
  }

  /** Mains hum: thin steady lines at exact multiples of 50 or 60 Hz. Speech never stays on them. */
  function findHum() {
    const n = 2 ** Math.round(Math.log2(rate * 1.4)); if (len < n * 2) return 0;
    const fft = makeFFT(n), avg = new Float64Array(n / 2), times = Math.min(24, Math.floor(len / n));
    for (let t = 0; t < times; t++) {
      const re = new Float64Array(n), im = new Float64Array(n), at = Math.floor(t * (len - n) / Math.max(1, times - 1));
      for (let i = 0; i < n; i++) re[i] = (B ? (A[at + i] + B[at + i]) / 2 : A[at + i]) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
      fft(re, im); for (let k = 0; k < avg.length; k++) avg[k] += Math.log(re[k] * re[k] + im[k] * im[k] + 1e-12) / times;
    }
    const hz = rate / n, scores = [50, 60].map(base => {
      let found = 0;
      for (const m of [1, 2, 3, 4, 5, 6, 7]) {
        const c = Math.round(base * m / hz), near = [], w = Math.round(12 / hz); let top = -99;
        for (let k = c - w; k <= c + w; k++) if (Math.abs(k - c) <= Math.ceil(0.5 / hz)) top = Math.max(top, avg[k]); else if (Math.abs(k - c) > 3 / hz) near.push(avg[k]);
        near.sort((a, b) => a - b); if (top - near[near.length >> 1] > 3) found++;      // 13 dB above its surroundings
      }
      return found;
    });
    return Math.max(...scores) < 2 ? 0 : scores[0] >= scores[1] ? 50 : 60;
  }

  const hum = opts.hum ? findHum() : 0;
  for (const d of channels) {
    if (opts.rumble) { run(d, filter('high', 75, 0.54)); run(d, filter('high', 75, 1.31)); }
    if (hum) for (let m = 1; m <= 12 && hum * m < rate / 2.2; m++) run(d, filter('notch', hum * m, hum * m / 3));
  }
  progress(0.05);

  /* ----- spectrum ----- */
  const N = 2 ** Math.round(Math.log2(rate * 0.043)), H = N / 4, half = N / 2, fft = makeFFT(N), frames = Math.ceil((len + N) / H);
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / N));
  const re = new Float64Array(N), im = new Float64Array(N), P = new Float64Array(half + 1);
  /** Both channels go through one transform, as real and imaginary part. The gain is shared, so left and right keep their balance. */
  function load(frame, a, b, shift) {
    const from = frame * H - (N - H) - shift; let any = 0;
    for (let i = 0; i < N; i++) { const p = from + i, v = p >= 0 && p < a.length ? a[p] : 0, u = b && p >= 0 && p < a.length ? b[p] : 0; re[i] = v * win[i]; im[i] = u * win[i]; any += v * v + u * u; }
    fft(re, im);
    for (let k = 0; k <= half; k++) { const j = (N - k) % N; P[k] = (re[k] * re[k] + im[k] * im[k] + re[j] * re[j] + im[j] * im[j]) / 2; }
    return any / N > 1e-10;                                                        // false: digital silence, which says nothing about the noise
  }

  /* ----- how loud is the noise at each frequency? ----- */
  const profiles = [];                                                             // [{ frame, power }], blended over time
  if (opts.sample) {
    const f0 = Math.ceil((opts.sample[0] * rate + N) / H), f1 = Math.max(f0 + 1, Math.floor(opts.sample[1] * rate / H)), sum = new Float64Array(half + 1); let n = 0;
    for (let f = f0; f < f1; f++) if (load(f, A, B, 0)) { n++; for (let k = 0; k <= half; k++) sum[k] += P[k]; }
    if (n) profiles.push({ frame: 0, power: sum.map(v => v / n) });
  }
  if (!profiles.length) {
    // For every frequency, the level that it sinks to in the quietest part of each stretch of about 12 seconds.
    const STEP = 2, perSec = rate / H / STEP, block = Math.max(24, Math.round(6 * perSec)), LOW = -130, bins = 160, histo = [];
    const smooth = new Float64Array(half + 1); let first = true, h = null, count = 0;
    const slots = Math.max(1, Math.round(frames / STEP / block));
    for (let s = 0, f = 0; s < slots; s++) {
      h = new Uint16Array((half + 1) * bins); count = 0; const stop = s === slots - 1 ? frames : Math.round((s + 1) * frames / slots);
      for (; f < stop; f += STEP) {
        if (!load(f, A, B, 0)) { first = true; continue; }
        for (let k = 0; k <= half; k++) { smooth[k] = first ? P[k] : smooth[k] * 0.75 + P[k] * 0.25; h[k * bins + Math.max(0, Math.min(bins - 1, Math.round(10 * Math.log10(smooth[k] + 1e-13) - LOW)))]++; }
        first = false; count++;
      }
      histo.push({ h, count, frame: (s + 0.5) * frames / slots });
      progress(0.05 + 0.3 * (s + 1) / slots);
      const make = i => {                                                          // stretch i together with its neighbours
        const parts = [histo[i - 1], histo[i], histo[i + 1]].filter(x => x?.h && x.count), total = parts.reduce((n, x) => n + x.count, 0); if (total < 12) return;
        const power = new Float64Array(half + 1);
        for (let k = 0; k <= half; k++) {
          let need = total * 0.1, b = 0; for (; b < bins; b++) { let c = 0; for (const x of parts) c += x.h[k * bins + b]; need -= c; if (need < 0) break; }
          power[k] = 10 ** ((b + LOW) / 10) * 1.6;                                // the low end of a noise's own ups and downs, scaled to its average
        }
        const even = power.slice(); for (let k = 2; k <= half - 2; k++) even[k] = (power[k - 2] + 2 * power[k - 1] + 3 * power[k] + 2 * power[k + 1] + power[k + 2]) / 9;
        profiles.push({ frame: histo[i].frame, power: even });
      };
      if (s > 0) make(s - 1); if (s === slots - 1) make(s); if (s > 1) histo[s - 2].h = null;
    }
  }
  if (!profiles.length) return { hum, gain: 1 };

  /* ----- turn the noise down ----- */
  const floor = 10 ** (-cut / 20), logFloor = Math.log(floor);
  const E1 = v => { if (v < 1) { let s = -0.5772156649 - Math.log(v), t = 1; for (let n = 1; n < 14; n++) { t *= -v / n; s -= t / n; } return s; } let c = 0; for (let n = 18; n > 0; n--) c = n / (1 + n / (v + c)); return Math.exp(-v) / (v + c); };
  const T = 1200, table = new Float64Array(T); for (let i = 0; i < T; i++) table[i] = Math.exp(0.5 * E1(10 ** (i / 200 - 4)));                   // v from 0.0001 to 100
  const lift = v => (v >= 50 ? 1 : table[Math.max(0, Math.min(T - 1, Math.round((Math.log10(v + 1e-9) + 4) * 200)))]);
  const prior = new Float64Array(half + 1).fill(1), xi = new Float64Array(half + 1), post = new Float64Array(half + 1), slow = new Float64Array(half + 1), cum = new Float64Array(half + 2), gains = new Float64Array(half + 1), noise = new Float64Array(half + 1);
  const outA = new Float64Array(N), outB = new Float64Array(N), srcA = new Float32Array(N), srcB = B && new Float32Array(N);   // the last N original samples, since the result replaces them
  const NARROW = Math.max(1, Math.round(45 * N / rate)), WIDE = Math.round(450 * N / rate), v1 = Math.round(200 * N / rate), v2 = Math.min(half, Math.round(4000 * N / rate));
  const likely = x => (x <= 0.1 ? 0 : x >= 1 ? 1 : Math.log10(x) + 1);        // average level above noise -> how likely it is speech, 0 to 1
  let at = 0, frameLikely = 0;
  /** Works out how much to keep of every frequency in this moment. */
  function weigh(pa, pb, mix) {
    for (let k = 0; k <= half; k++) {
      noise[k] = (pa[k] * (1 - mix) + pb[k] * mix) * over + 1e-14;
      post[k] = Math.min(1e5, P[k] / noise[k]);
      xi[k] = Math.max(0.003, 0.92 * prior[k] + 0.08 * Math.max(0, post[k] - 1));
      slow[k] = 0.7 * slow[k] + 0.3 * xi[k]; cum[k + 1] = cum[k] + slow[k];
    }
    const mean = (k, r) => { const a = Math.max(0, k - r), b = Math.min(half, k + r); return (cum[b + 1] - cum[a]) / (b - a + 1); };
    const now = likely((cum[v2 + 1] - cum[v1]) / (v2 - v1 + 1)); frameLikely = now > frameLikely ? now : 0.85 * frameLikely + 0.15 * now;
    for (let k = 0; k <= half; k++) {
      const wiener = xi[k] / (1 + xi[k]), v = wiener * post[k], g = Math.min(1, wiener * lift(v));
      prior[k] = g * g * post[k];
      if (v > 40) { gains[k] = g; continue; }                                        // plainly speech
      const near = likely(mean(k, NARROW)), absent = near ? Math.min(0.95, 1 - near * likely(mean(k, WIDE)) * (0.3 + 0.7 * frameLikely)) : 0.95;
      if (g <= floor) { gains[k] = floor; continue; }
      const present = 1 / (1 + absent / (1 - absent) * (1 + xi[k]) * Math.exp(-Math.min(v, 200)));
      gains[k] = Math.exp(present * Math.log(g) + (1 - present) * logFloor);
    }
  }
  for (let f = 0; f < frames; f++) {
    srcA.copyWithin(0, H); srcA.fill(0, N - H); if (B) { srcB.copyWithin(0, H); srcB.fill(0, N - H); }
    for (let i = 0; i < H && f * H + i < len; i++) { srcA[N - H + i] = A[f * H + i]; if (B) srcB[N - H + i] = B[f * H + i]; }
    load(f, srcA, srcB, f * H - (N - H));
    while (at < profiles.length - 2 && profiles[at + 1].frame < f) at++;
    const p = profiles[at], q = profiles[at + 1] ?? p, mix = q === p ? 0 : Math.max(0, Math.min(1, (f - p.frame) / (q.frame - p.frame)));
    weigh(p.power, q.power, mix);
    for (let k = 0; k < N; k++) { const g = Math.max(floor, gains[k <= half ? k : N - k]) / N, r = re[k] * g; re[k] = im[k] * g; im[k] = r; }   // with its parts swapped, the same transform runs backwards
    fft(re, im);
    for (let i = 0; i < N; i++) { outA[i] += im[i] * win[i] / 2; if (B) outB[i] += re[i] * win[i] / 2; }
    const to = f * H - (N - H); for (let i = 0; i < H; i++) if (to + i >= 0 && to + i < len) { A[to + i] = outA[i]; if (B) B[to + i] = outB[i]; }
    outA.copyWithin(0, H); outA.fill(0, N - H); outB.copyWithin(0, H); outB.fill(0, N - H);
    if (f % 200 === 0) progress(0.35 + 0.65 * f / frames);
  }

  /* ----- volume ----- */
  let peak = 0; for (const d of channels) for (let i = 0; i < len; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
  const gain = peak < 1e-5 ? 1 : opts.louder ? Math.min(20, 0.89 / peak) : Math.min(1, 0.99 / peak);
  if (gain !== 1) for (const d of channels) for (let i = 0; i < len; i++) d[i] *= gain;
  return { hum, gain };
}
