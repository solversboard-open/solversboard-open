// Small pure helpers, unit tested in Node.

export function formatTime(s) { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); }
export function outputName(name, ext) { return (name.replace(/\.[^.]*$/, '').replace(/(-clean)+$/, '') || 'sound') + '-clean.' + ext; }

/** One or two channels from any number: surround sound is folded down, and two equal channels become one. */
export function toStereo(ch, forceMono = false) {
  const n = ch[0].length; let out = ch;
  if (ch.length > 2) {                                      // order: left, right, centre, bass, left back, right back (four channels have no centre)
    const four = ch.length === 4, side = i => { const o = new Float32Array(n), c = four ? null : ch[2], b = ch[(four ? 2 : ch.length === 5 ? 3 : 4) + i]; for (let k = 0; k < n; k++) o[k] = (ch[i][k] + 0.707 * ((c ? c[k] : 0) + (b ? b[k] : 0))) / 2.414; return o; };
    out = [side(0), side(1)];
  }
  if (out.length === 2) {
    const [a, b] = out; let same = true; for (let k = 0; k < n; k++) if (a[k] !== b[k]) { same = false; break; }
    if (same) return [a];
    if (forceMono) { const o = new Float32Array(n); for (let k = 0; k < n; k++) o[k] = (a[k] + b[k]) / 2; return [o]; }
  }
  return out;
}

/** Loudest point in each of `n` slices, 0 to 1, for drawing. */
export function peaks(d, n) {
  const out = new Float32Array(n), step = d.length / n, hop = Math.max(1, Math.floor(step / 400));
  for (let i = 0; i < n; i++) { let m = 0; for (let k = Math.floor(i * step), e = Math.min(d.length, Math.floor((i + 1) * step) + 1); k < e; k += hop) { const v = Math.abs(d[k]); if (v > m) m = v; } out[i] = m; }
  return out;
}

/** 16-bit WAV as a list of byte pieces. */
export function wav(ch, rate) {
  const n = ch[0].length, c = ch.length, head = new DataView(new ArrayBuffer(44)), put = (p, s) => [...s].forEach((x, i) => head.setUint8(p + i, x.charCodeAt(0)));
  put(0, 'RIFF'); head.setUint32(4, 36 + n * c * 2, true); put(8, 'WAVEfmt '); head.setUint32(16, 16, true); head.setUint16(20, 1, true); head.setUint16(22, c, true); head.setUint32(24, rate, true); head.setUint32(28, rate * c * 2, true); head.setUint16(32, c * 2, true); head.setUint16(34, 16, true); put(36, 'data'); head.setUint32(40, n * c * 2, true);
  const parts = [new Uint8Array(head.buffer)];
  for (let from = 0; from < n; from += 1 << 20) { const to = Math.min(n, from + (1 << 20)), o = new Int16Array((to - from) * c); for (let i = from, p = 0; i < to; i++) for (let k = 0; k < c; k++) o[p++] = Math.round(Math.max(-1, Math.min(1, ch[k][i])) * 32767); parts.push(new Uint8Array(o.buffer)); }
  return parts;
}

/** A noise sample needs to be inside the recording and long enough to measure. Returns [from, to] or null. */
export function noiseRange(a, b, length) { const from = Math.max(0, Math.min(a, b)), to = Math.min(length, Math.max(a, b)); return to - from >= 0.2 ? [from, to] : null; }
