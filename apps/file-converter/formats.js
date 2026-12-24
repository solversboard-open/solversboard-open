// Writers for simple file kinds that browsers can't make themselves: BMP, ICO, GIF, PDF pages from pictures, and WAV.
import { join, int, text } from './bytes.js';

const le = (v, n) => int(v, n).reverse();
/** rgba on white. */
export function writeBmp(rgba, w, h) {
  const line = Math.ceil(w * 3 / 4) * 4, out = new Uint8Array(54 + line * h), v = new DataView(out.buffer); out.set([0x42, 0x4d]); v.setUint32(2, out.length, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, line * h, true); v.setUint32(38, 2835, true); v.setUint32(42, 2835, true);
  for (let y = 0; y < h; y++) for (let x = 0, p = 54 + (h - 1 - y) * line, i = y * w * 4; x < w; x++, i += 4) { const a = rgba[i + 3] / 255, on = c => Math.round(c * a + 255 * (1 - a)); out[p++] = on(rgba[i + 2]); out[p++] = on(rgba[i + 1]); out[p++] = on(rgba[i]); }
  return out;
}
/** pictures: [{ size, png }] */
export function writeIco(pictures) {
  let at = 6 + 16 * pictures.length; const heads = pictures.map(({ size, png }) => { const h = join([Uint8Array.of(size & 255, size & 255, 0, 0), le(1, 2), le(32, 2), le(png.length, 4), le(at, 4)]); at += png.length; return h; });
  return join([le(0, 2), le(1, 2), le(pictures.length, 2), ...heads, ...pictures.map(p => p.png)]);
}
/** One page in the shape of the picture. */
export function writePdf(jpeg, w, h) {
  const k = Math.min(0.75, 14000 / Math.max(w, h)), W = +(w * k).toFixed(2), H = +(h * k).toFixed(2), draw = `q ${W} 0 0 ${H} 0 0 cm /P Do Q`, parts = [text('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')], at = []; let size = parts[0].length;
  const add = (...p) => { at.push(size); for (const x of [`${at.length} 0 obj\n`, ...p, '\nendobj\n']) { const b = typeof x === 'string' ? text(x) : x; parts.push(b); size += b.length; } };
  add('<</Type/Catalog/Pages 2 0 R>>'); add('<</Type/Pages/Kids[3 0 R]/Count 1>>'); add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</P 5 0 R>>>>/Contents 4 0 R>>`); add(`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  add(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`, jpeg, '\nendstream');
  const table = size; parts.push(text(`xref\n0 6\n0000000000 65535 f \n${at.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${table}\n%%EOF\n`)); return join(parts);
}
/** channels: Float32Array each, -1..1. */
export function writeWav(channels, rate) {
  const n = channels[0].length, c = channels.length, out = new Uint8Array(44 + n * c * 2), v = new DataView(out.buffer); out.set(text('RIFF')); v.setUint32(4, out.length - 8, true); out.set(text('WAVEfmt '), 8); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, rate, true); v.setUint32(28, rate * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); out.set(text('data'), 36); v.setUint32(40, n * c * 2, true);
  const to = new Int16Array(out.buffer, 44); channels.forEach((d, k) => toInt16(d, to, k, c)); return out;
}
export function toInt16(d, to = new Int16Array(d.length), first = 0, step = 1) { for (let i = 0, p = first; i < d.length; i++, p += step) { const s = Math.max(-1, Math.min(1, d[i])); to[p] = Math.round(s < 0 ? s * 32768 : s * 32767); } return to; }

/* ---------- GIF ---------- */
/** Up to `max` colours that suit the pictures best (median cut on a 5-bit colour count). samples: list of rgba. */
export function pickColors(samples, max = 255) {
  const count = new Uint32Array(32768), sum = new Float64Array(32768 * 3);
  for (const d of samples) for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3; count[k]++; sum[k * 3] += d[i]; sum[k * 3 + 1] += d[i + 1]; sum[k * 3 + 2] += d[i + 2]; }
  const all = []; for (let k = 0; k < 32768; k++) if (count[k]) all.push({ n: count[k], c: [sum[k * 3] / count[k], sum[k * 3 + 1] / count[k], sum[k * 3 + 2] / count[k]] }); if (!all.length) return [[0, 0, 0]];
  const wrap = list => { let n = 0; const m = [0, 0, 0], q = [0, 0, 0]; for (const x of list) { n += x.n; for (let a = 0; a < 3; a++) { m[a] += x.c[a] * x.n; q[a] += x.c[a] ** 2 * x.n; } } const spread = m.map((v, a) => (q[a] - v * v / n) * [1, 1.6, 0.7][a]), axis = spread.indexOf(Math.max(...spread)); return { list, mean: m.map(v => v / n), axis, score: list.length > 1 ? spread[axis] : 0 }; };
  const out = [wrap(all)];
  while (out.length < max) {
    let best = 0; out.forEach((b, i) => { if (b.score > out[best].score) best = i; }); const b = out[best]; if (b.score <= 0) break;
    const lo = b.list.filter(x => x.c[b.axis] <= b.mean[b.axis]), hi = b.list.filter(x => x.c[b.axis] > b.mean[b.axis]); if (!lo.length || !hi.length) { b.score = 0; continue; } out.splice(best, 1, wrap(lo), wrap(hi));
  }
  return out.map(b => b.mean.map(Math.round));
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.47) * 14);
/** Colour numbers for a picture. See-through pixels get `clear`. near: a cache shared between frames. */
export function mapColors(d, w, colors, clear, near) {
  const out = new Uint8Array(d.length / 4);
  for (let i = 0, p = 0; p < out.length; i += 4, p++) {
    if (d[i + 3] < 128) { out[p] = clear; continue; } const j = BAYER[(p % w & 3) + ((p / w | 0) & 3) * 4], r = Math.max(0, Math.min(255, d[i] + j)), g = Math.max(0, Math.min(255, d[i + 1] + j)), b = Math.max(0, Math.min(255, d[i + 2] + j)), k = r >> 3 << 10 | g >> 3 << 5 | b >> 3; let v = near[k];
    if (v < 0) { let low = Infinity; const R = (r & ~7) + 3.5, G = (g & ~7) + 3.5, B = (b & ~7) + 3.5; for (let c = 0; c < colors.length; c++) { const q = colors[c], e = (q[0] - R) ** 2 + 1.6 * (q[1] - G) ** 2 + 0.7 * (q[2] - B) ** 2; if (e < low) { low = e; v = c; } } near[k] = v; } out[p] = v;
  }
  return out;
}
/** The packing that GIF uses (LZW), 8 bits per pixel. */
export function lzw(px) {
  const out = []; let bits = 0, held = 0, width = 9, next = 258, block = [], table = new Map(); const byte = b => { block.push(b); if (block.length === 255) { out.push(255, ...block); block = []; } }, put = v => { held |= v << bits; bits += width; while (bits >= 8) { byte(held & 255); held >>>= 8; bits -= 8; } };
  put(256); let cur = px[0]; for (let i = 1; i < px.length; i++) { const k = cur << 8 | px[i], hit = table.get(k); if (hit !== undefined) { cur = hit; continue; } put(cur); if (next === 4096) { put(256); table = new Map(); next = 258; width = 9; } else { if (next === 1 << width) width++; table.set(k, next++); } cur = px[i]; }
  put(cur); if (next === 1 << width && width < 12) width++; put(257); if (bits) byte(held & 255); if (block.length) out.push(block.length, ...block); out.push(0); return Uint8Array.from(out);
}
/** A GIF, frame by frame. delay in hundredths of a second. */
export class Gif {
  constructor(w, h, colors, animated) {
    this.w = w; this.h = h; this.colors = colors; this.clear = 255; this.near = new Int16Array(32768).fill(-1); this.last = null; this.animated = animated; const table = new Uint8Array(768); colors.slice(0, 255).forEach((c, i) => table.set(c, i * 3));
    this.parts = [text('GIF89a'), le(w, 2), le(h, 2), Uint8Array.of(0xf7, 0, 0), table]; if (animated) this.parts.push(Uint8Array.of(0x21, 0xff, 11), text('NETSCAPE2.0'), Uint8Array.of(3, 1, 0, 0, 0));
  }
  add(rgba, delay = 0) {
    const px = mapColors(rgba, this.w, this.colors, this.clear, this.near), send = this.last ? px.map((v, i) => (v === this.last[i] ? this.clear : v)) : px; this.last = px;             // unchanged pixels stay as they are
    this.parts.push(Uint8Array.of(0x21, 0xf9, 4, 1 << 2 | 1), le(delay, 2), Uint8Array.of(this.clear, 0, 0x2c, 0, 0, 0, 0), le(this.w, 2), le(this.h, 2), Uint8Array.of(0, 8), lzw(send));
  }
  done() { return new Blob([...this.parts, Uint8Array.of(0x3b)], { type: 'image/gif' }); }
}
