// Decisions about cutting and framing. No browser features, so everything here is tested in Node.

/* ---------- time ---------- */
export function showTime(s, short) { const n = short ? 1 : 100, all = Math.round(Math.max(0, s) * n), sec = Math.floor(all / n), h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, two = v => String(v).padStart(2, '0'); return (h ? h + ':' + two(m) : m) + ':' + two(sec % 60) + (short ? '' : '.' + two(all % 100)); }
/** "1:23.4", "83.4" or "1:02:03" as seconds, or null. */
export function readTime(v) { const p = String(v).trim().replace(',', '.').split(':'); if (p.length > 3 || !p.every((x, i) => (i < p.length - 1 ? /^\d+$/ : /^\d+(\.\d*)?$/).test(x))) return null; return p.reduce((n, x) => n * 60 + Number(x), 0); }

/** Position of the picture on screen at time t. shown: picture times in order. */
export function frameAt(shown, t) { let a = 0, b = shown.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (shown[m] <= t + 1e-4) a = m; else b = m - 1; } return a; }
/** The nearest place where a cut can be: the start of a picture, or the end of the film. */
export function snap(shown, end, t) { const i = frameAt(shown, t), next = shown[i + 1] ?? end; return Math.abs(next - t) < Math.abs(shown[i] - t) ? next : shown[i]; }

/** Parts one after another: adds `at`, where each begins in the new film. */
export function line(clips) { let at = 0; return clips.map(c => { const r = { ...c, at }; at += c.to - c.from; return r; }); }
export const total = clips => clips.reduce((n, c) => n + c.to - c.from, 0);

/**
 * Cutting without touching the pictures. It can only begin at a complete picture, and end where no later picture is needed.
 * times: seconds per stored picture (-1: hidden by the file). Returns { first, last (not included), from, to }, or null.
 */
export function copyRange(times, keys, end, from, to) {
  let first = -1; for (let i = 0; i < times.length; i++) if (keys[i] && times[i] >= 0 && times[i] <= from + 1e-4 && (first < 0 || times[i] >= times[first])) first = i;
  if (first < 0) return null;
  const order = times.flatMap((v, i) => (v >= 0 ? [i] : [])).sort((a, b) => times[a] - times[b]), rank = new Map(order.map((i, r) => [i, r])), r0 = rank.get(first);
  let top = r0, count = 0, best = null; const miss = v => (v > to ? (v - to) * 4 : to - v);            // a picture too many shows, one too few does not
  for (let i = first; i < times.length; i++) {
    if (times[i] < 0) { if (best && best.to >= to - 1e-4) break; return best && Math.abs(best.to - to) < 0.2 ? best : null; }
    const r = rank.get(i); if (r < r0) continue; count++; top = Math.max(top, r);                          // earlier pictures stored after a complete one belong to what was cut off
    if (top - r0 + 1 !== count) continue;
    const stop = order[top + 1] === undefined ? end : times[order[top + 1]]; if (!best || miss(stop) < miss(best.to)) best = { first, last: i + 1, from: times[first], to: stop }; else if (stop > to) break;
  }
  return best;
}

/** Sound packets that cover a stretch of the film. starts: when each begins, in seconds. A start that is a multiple of `step` keeps every stretch on the same sample grid. */
export function packetRange(starts, step, from, to) {
  let a = 0; while (a + step < starts.length && starts[a + step] <= from - 0.3) a += step;
  let b = a; while (b < starts.length && starts[b] < to + 0.15) b++;
  return [a, b];
}

/* ---------- framing ---------- */
export const turned = (w, h, turns) => (turns % 2 ? { w: h, h: w } : { w, h });
const clamp = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
/** The part of a picture that is kept: middle (cx, cy from 0 to 1) and size (z: 1 is the largest that fits). */
export function windowOf(w, h, ratio, { cx = 0.5, cy = 0.5, z = 1 } = {}) { const ww = Math.min(w, h * ratio) * z, hh = ww / ratio; return { x: clamp(cx * w - ww / 2, 0, w - ww), y: clamp(cy * h - hh / 2, 0, h - hh), w: ww, h: hh }; }
/** The other way round: from a rectangle to { ratio, cx, cy, z }. */
export function fromWindow(w, h, r) { const ratio = r.w / r.h; return { ratio, cx: (r.x + r.w / 2) / w, cy: (r.y + r.h / 2) / h, z: Math.min(1, r.w / Math.min(w, h * ratio)) }; }

/** Size of the new video. pictures: [{ w, h, cx, cy, z }] the right way up. limit: largest short side, 0 for no limit. */
export function outSize(pictures, ratio, fit, limit) {
  const wide = p => (fit ? Math.sqrt(p.w * p.h * ratio) : windowOf(p.w, p.h, ratio, p).w), w = Math.max(...pictures.map(wide)), h = w / ratio;
  const s = Math.min(1, 2160 / Math.min(w, h), 3840 / Math.max(w, h), limit ? limit / Math.min(w, h) : 1), even = v => Math.max(16, Math.round(v * s / 2 - 1e-6) * 2);
  return { w: even(w), h: even(h) };
}

const times2 = (p, q) => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]];   // q first, then p
/** Quarter turns to the right of a w × h picture, moved back into view. */
const turn = (w, h, n) => [[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, h, 0], [-1, 0, 0, -1, w, h], [0, -1, 1, 0, 0, w]][n % 4];
/**
 * How to draw a w × h picture (as stored) into the new video, as the six numbers a canvas uses.
 * turns: to make it upright. out: size of the new video, upright. kept: quarter turns that the new file notes down, so its pictures stay lying down.
 */
export function placement(w, h, turns, out, frame, fit, kept) {
  const up = turned(w, h, turns), ratio = out.w / out.h; let s, x, y;
  if (fit) { s = Math.min(out.w / up.w, out.h / up.h); x = (out.w - up.w * s) / 2; y = (out.h - up.h * s) / 2; } else { const v = windowOf(up.w, up.h, ratio, frame); s = out.w / v.w; x = -v.x * s; y = -v.y * s; }
  return times2(turn(out.w, out.h, (4 - kept) % 4), times2([s, 0, 0, s, x, y], turn(w, h, turns)));
}
export const plain = (m, w, h, o) => w === o.w && h === o.h && Math.abs(m[0] - 1) < 2 / w && Math.abs(m[3] - 1) < 2 / h && Math.abs(m[1]) + Math.abs(m[2]) < 1e-6 && Math.abs(m[4]) < 1 && Math.abs(m[5]) < 1;

/** The turn as MP4 stores it: nine numbers. w, h: stored size. */
export function turnNumbers(turns, w, h) { const [a, b, c, d, x, y] = turn(w, h, turns), f = v => Math.round(v * 65536); return [f(a), f(b), 0, f(c), f(d), 0, f(x), f(y), 2 ** 30]; }

/** Bits per second for the new pictures: enough to look the same, without growing far beyond the original. sources: [{ rate, area (stored), used (area kept), label }]. */
export function goodRate(w, h, fps, sources, format) {
  const area = w * h, cap = 11e6 * (area / 2073600) ** 0.8 * (Math.max(24, fps) / 30) ** 0.6 * (format === 'webm' ? 0.75 : 1);
  const need = Math.max(...sources.map(s => s.rate * (s.used / s.area) ** 0.8 * Math.min(1, area / s.used) ** 0.7 * (/HEVC|AV1|VP9/.test(s.label) && format !== 'webm' ? 1.8 : 1.3)));
  return Math.round(Math.max(300000, Math.min(cap, need)));
}

export function newName(names, ext) { const base = names[0].replace(/\.[^.]*$/, '') || 'video'; return `${base}-${new Set(names).size > 1 ? 'joined' : 'cut'}.${ext}`; }
export const size = n => (n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : (n / 1e9).toFixed(2) + ' GB');
/** Moves an item in a list. */
export function shift(list, i, by) { const o = [...list], j = clamp(i + by, 0, list.length - 1); o.splice(j, 0, ...o.splice(i, 1)); return o; }
