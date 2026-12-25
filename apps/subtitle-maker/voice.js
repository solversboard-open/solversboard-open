// Finds where somebody speaks, from loudness alone (no speech recognition, no AI), and uses it to place subtitles.
// `loud` is a list of loudness values in dB, 50 a second, of the sound between 300 and 3000 Hz.
export const PER = 50; const STEP = 1000 / PER;

/** Loudness and peaks of a sound that comes in pieces. rate: samples a second. */
export function meter(rate) {
  const each = Math.round(rate / PER), loud = [], peaks = []; let n = 0, sum = 0, top = 0;
  // One high-pass at 300 Hz and one low-pass at 3000 Hz (RBJ cookbook filters).
  const make = (f, high) => { const w = 2 * Math.PI * Math.min(f, rate * 0.45) / rate, a = Math.sin(w) / Math.SQRT2, c = Math.cos(w), a0 = 1 + a, b = high ? (1 + c) / 2 : (1 - c) / 2, k = [b / a0, (high ? -2 : 2) * b / a0, b / a0, -2 * c / a0, (1 - a) / a0]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = k[0] * x + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const hp = make(300, true), lp = make(3000, false), end = () => { loud.push(10 * Math.log10(sum / n + 1e-9)); peaks.push(Math.min(255, Math.round(top * 255))); n = 0; sum = 0; top = 0; };
  return { add(ch) { const l = ch[0], r = ch[1]; for (let i = 0; i < l.length; i++) { const x = r ? (l[i] + r[i]) / 2 : l[i], v = lp(hp(x)), a = x < 0 ? -x : x; sum += v * v; if (a > top) top = a; if (++n === each) end(); } }, done() { if (n) end(); return { loud: Float32Array.from(loud), peaks: Uint8Array.from(peaks) }; } };
}
const nth = (l, k) => { const s = Float32Array.from(l).sort(); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; };
/** Where somebody speaks: [{ from, to }] in milliseconds. The limit follows the loudness around each moment, so a quiet scene counts too. */
export function voices(loud, { pause = 260, least = 140 } = {}) {
  const n = loud.length; if (n < 5) return []; const all = nth(loud, 0.95), quiet = nth(loud, 0.05), W = PER * 10, floor = [], high = []; if (all < -65) return [];
  for (let i = 0; i < n + W; i += W) { const part = loud.subarray(Math.max(0, i - W * 1.5), Math.min(n, i + W * 1.5)); if (!part.length) break; floor.push(nth(part, 0.08)); high.push(nth(part, 0.92)); }
  const mix = (l, i) => { const p = i / W, a = Math.min(l.length - 1, Math.floor(p)), b = Math.min(l.length - 1, a + 1); return l[a] + (l[b] - l[a]) * (p - a); }, on = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let f = Math.min(mix(floor, i), quiet + 25), h = Math.max(mix(high, i), all - 24); if (h - f < 8) f = Math.min(f, quiet); const v = (loud[i] * 2 + (loud[i - 1] ?? loud[i]) + (loud[i + 1] ?? loud[i])) / 4; on[i] = h - f >= 8 ? v > Math.max(f + 5, h - Math.min(22, (h - f) * 0.62)) : v > all - 12; }
  const out = []; for (let i = 0; i < n; i++) if (on[i]) { const from = i; while (i < n && on[i]) i++; const l = out.at(-1); if (l && (from - l.to) * STEP < pause) l.to = i; else out.push({ from, to: i }); }
  return out.filter(v => (v.to - v.from) * STEP >= least).map(v => ({ from: v.from * STEP, to: v.to * STEP }));
}

/** Empty places for subtitles, ready to type into: long speech is cut at its longest pauses, tiny pieces are joined. */
export function places(loud, { most = 5500, join = 450, least = 900 } = {}) {
  const fine = voices(loud, { pause: 120, least: 80 }), out = []; if (!fine.length) return out;
  const cutUp = l => { const from = l[0].from, to = l.at(-1).to; if (to - from <= most) { out.push({ from, to }); return; } let best = -1, score = 0; for (let i = 1; i < l.length; i++) { const gap = l[i].from - l[i - 1].to, near = Math.min(l[i - 1].to - from, to - l[i].from); const s = gap * Math.min(1, near / 1500); if (s > score) { score = s; best = i; } } if (best < 0) { const n = Math.ceil((to - from) / most); for (let k = 0; k < n; k++) out.push({ from: from + (to - from) * k / n, to: from + (to - from) * (k + 1) / n }); return; } cutUp(l.slice(0, best)); cutUp(l.slice(best)); };
  let group = []; for (const v of fine) { if (group.length && v.from - group.at(-1).to > join) { cutUp(group); group = []; } group.push(v); } if (group.length) cutUp(group);
  const good = []; for (const v of out) { const l = good.at(-1); if (l && v.from - l.to < 700 && (v.to - v.from < least || l.to - l.from < least) && v.to - l.from <= most + 1000) l.to = v.to; else good.push({ ...v }); } return good.map((v, i) => ({ from: Math.max(0, Math.round(v.from - 60)), to: Math.round(Math.min(v.to + 180, (good[i + 1]?.from ?? Infinity) - 60)) }));
}

/** Shares the spoken time among texts that are in the right order: each gets time by its length, and changes fall into pauses where that fits. widths: how long each text is. Returns [{ from, to }]. */
export function spread(widths, regions) {
  const M = widths.length; if (!M) return []; let total = 0; const starts = regions.map(r => { const v = total; total += r.to - r.from; return v; }), cost = widths.map(w => w + 4), all = cost.reduce((a, b) => a + b, 0); if (total <= 0) return null;
  const G = Math.max(40, total / 60000), N = Math.max(M, Math.round(total / G)), unit = total / N, bonus = new Float32Array(N + 1).fill(1); // bonus: 1 costs, 0 is a good place for a change
  regions.forEach((r, i) => { if (!i) return; const gap = r.from - regions[i - 1].to, k = Math.round(starts[i] / unit); bonus[k] = Math.min(bonus[k], 1 - Math.min(1, gap / 500)); }); bonus[N] = 0;
  const band = Math.min(N, Math.max(60, Math.round(Math.min(45000, total * 0.25) / unit))); let sum = 0, prev = new Float64Array(N + 1).fill(Infinity), lo = 0, hi = 0; prev[0] = 0; const back = [];
  for (let i = 0; i < M; i++) {
    sum += cost[i]; const e = cost[i] / all * N, mid = Math.round(sum / all * N), a = i === M - 1 ? N : Math.max(i + 1, mid - band), b = i === M - 1 ? N : Math.min(N - (M - 1 - i), mid + band), next = new Float64Array(N + 1).fill(Infinity), from = new Int32Array(b - a + 1), far = Math.max(8, Math.ceil(e * 3));
    for (let j = a; j <= b; j++) { let best = Infinity, at = -1; for (let k = Math.min(j - 1, hi); k >= lo && (j - k <= far || at < 0); k--) { if (prev[k] === Infinity) continue; const d = j - k - e, c = prev[k] + d * d / (e * (e * 0.12 + 3)); if (c < best) { best = c; at = k; } } next[j] = best + bonus[j] * 0.9; from[j - a] = at; }
    back.push({ a, from }); prev = next; lo = a; hi = b;
  }
  if (prev[N] === Infinity) return null; const cuts = [N]; for (let i = M - 1; i >= 0; i--) cuts.unshift(back[i].from[cuts[0] - back[i].a]);
  const map = (k, start) => { const v = k * unit; for (let i = 0; i < regions.length; i++) { const len = regions[i].to - regions[i].from, stop = starts[i] + len; if (start ? v < stop - unit * 0.6 || i === regions.length - 1 : v <= stop + unit * 0.6) return regions[i].from + Math.max(0, Math.min(len, v - starts[i])); } return regions.at(-1).to; };
  const out = cuts.slice(1).map((c, i) => ({ from: Math.round(map(cuts[i], true)), to: Math.round(map(c, false)) })); return out.map((v, i) => ({ from: v.from, to: Math.max(v.from + 200, Math.min(v.to + 250, (out[i + 1]?.from ?? Infinity) - 40)) }));
}

/* ---------- finding the shift ---------- */
export const SPEEDS = [1, 25 / 23.976, 23.976 / 25, 25 / 24, 24 / 25, 1.001, 1 / 1.001];
/** Compares when lines are shown with when somebody speaks. { shift (ms), speed, sure (0 to 1) } so that new time = old time × speed + shift, or null. */
export function guess(list, loud, { reach = 600000 } = {}) {
  const n = loud.length, v = voices(loud, { pause: 200, least: 100 }); if (list.length < 4 || v.length < 4) return null; const talk = v.reduce((s, x) => s + x.to - x.from, 0) / STEP / n; if (talk > 0.97) return null;
  const at = new Float64Array(n + 1), on = new Float32Array(n); for (const x of v) on.fill(1, x.from / STEP, Math.min(n, x.to / STEP)); for (let i = 0; i < n; i++) at[i + 1] = at[i] + on[i] - talk; const A = i => at[i < 0 ? 0 : i > n ? n : i];
  const edge = 15, score = (off, speed, step = 1) => { let s = 0; for (let i = 0; i < list.length; i += step) { const a = Math.round(list[i].from * speed / STEP) + off, b = Math.round(Math.min(list[i].to, list[i].from + 5000) * speed / STEP) + off; s += A(b) - A(a); s += (A(a + edge) - 2 * A(a) + A(a - edge)) * 1.5; if (a < 0 || b > n) s -= (b - a) * 0.5; } return s; };
  const R = Math.round(Math.min(reach, Math.max(20000, n * STEP)) / STEP), C = 5, skip = Math.max(1, Math.floor(list.length / 500)), found = []; let seen = 0, mean = 0, sq = 0;
  for (const speed of SPEEDS) { let best = { s: -Infinity }; for (let o = -R; o <= R; o += C) { const s = score(o, speed, skip); seen++; mean += s; sq += s * s; if (s > best.s) best = { s, off: o, speed }; } found.push(best); }
  mean /= seen; const sd = Math.sqrt(Math.max(1e-9, sq / seen - mean * mean)); found.sort((a, b) => b.s - a.s); let best = found[0]; const plain = found.find(f => f.speed === 1); if (best.speed !== 1 && best.s - plain.s < sd * 0.7) best = plain;
  let fine = { s: -Infinity }; for (let o = best.off - 12; o <= best.off + 12; o++) { const s = score(o, best.speed); if (s > fine.s) fine = { s, off: o }; }
  // How far the best place stands out from the best one somewhere else.
  let other = -Infinity; for (let o = -R; o <= R; o += C) if (Math.abs(o - best.off) > 100) other = Math.max(other, score(o, best.speed, skip)); const top = score(best.off, best.speed, skip), z = (top - mean) / sd, lead = (top - other) / sd;
  return { shift: fine.off * STEP, speed: best.speed, sure: Math.max(0, Math.min(1, (z - 2.2) / 0.8)) * Math.max(0, Math.min(1, (lead - 0.5) / 0.8)), z, lead };
}

/** Where a typed line belongs: between the last line and now, without the silence before and after it. */
export function snap(mark, now, talk) { const first = talk.find(v => v.to > mark + 150), last = talk.filter(v => v.from < now - 150).at(-1); if (!first || !last || first.from >= now - 150 || last.to <= mark) return { from: mark, to: now }; const from = Math.max(mark, first.from - 80), to = Math.min(now, last.to + 200); return to - from > 300 ? { from, to } : { from: mark, to: now }; }
