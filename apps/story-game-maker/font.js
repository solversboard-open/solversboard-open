// Reads a TrueType font: which letters it has, how wide they are, and makes a small copy with only the letters used.
import { join, int } from './bytes.js';

export function openFont(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), at = {}, u16 = p => v.getUint16(p), i16 = p => v.getInt16(p), u32 = p => v.getUint32(p);
  for (let i = 0; i < u16(4); i++) { const p = 12 + i * 16; at[String.fromCharCode(...bytes.subarray(p, p + 4))] = { off: u32(p + 8), len: u32(p + 12) }; }
  const units = u16(at.head.off + 18), long = u16(at.head.off + 50), glyphs = u16(at.maxp.off + 4), wide = u16(at.hhea.off + 34), map = new Map(), k = 1000 / units;
  for (let i = 0, c = at.cmap.off; i < u16(c + 2); i++) {
    const p = c + u32(c + 8 + i * 8); if (u16(p) === 12) { for (let g = 0; g < u32(p + 12); g++) { const q = p + 16 + g * 12; for (let x = u32(q); x <= u32(q + 4); x++) map.set(x, u32(q + 8) + x - u32(q)); } }
    if (u16(p) !== 4) continue; const n = u16(p + 6) / 2, end = p + 14, start = end + n * 2 + 2, delta = start + n * 2, range = delta + n * 2;
    for (let s = 0; s < n; s++) for (let x = u16(start + s * 2); x <= u16(end + s * 2) && x < 0xffff; x++) { const r = u16(range + s * 2), g = r ? u16(range + s * 2 + r + (x - u16(start + s * 2)) * 2) : x; if (!r || g) map.set(x, (g + i16(delta + s * 2)) & 0xffff); }
  }
  const advance = g => u16(at.hmtx.off + Math.min(g, wide - 1) * 4), place = g => (long ? u32(at.loca.off + g * 4) : u16(at.loca.off + g * 2) * 2), shape = g => bytes.subarray(at.glyf.off + place(g), at.glyf.off + place(g + 1));
  const parts = d => { const out = []; if (!d.length) return out; const w = new DataView(d.buffer, d.byteOffset, d.byteLength); if (w.getInt16(0) >= 0) return out; for (let p = 10, f = 32; f & 32;) { f = w.getUint16(p); out.push(p + 2); p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); } return out; };        // where a composed letter names its parts
  return {
    ascent: i16(at.hhea.off + 4) * k, descent: i16(at.hhea.off + 6) * k, frame: [36, 38, 40, 42].map(o => Math.round(i16(at.head.off + o) * k)), cap: at['OS/2'] ? i16(at['OS/2'].off + 88) * k : 700,
    glyph: c => map.get(c) ?? 0, width: g => advance(g) * k, box: g => { const p = at.glyf.off + place(g); return place(g) === place(g + 1) ? null : [2, 4, 6, 8].map(o => i16(p + o) * k); },
    /** A font file with only these glyphs. The new number of each is its place in the returned `order`. */
    cut(used) {
      const order = [0, ...new Set(used)].filter((g, i, a) => a.indexOf(g) === i); for (let i = 0; i < order.length; i++) { const d = shape(order[i]), w = new DataView(d.buffer, d.byteOffset, d.byteLength); for (const p of parts(d)) if (!order.includes(w.getUint16(p))) order.push(w.getUint16(p)); }
      const loca = [int(0, 4)], data = []; let size = 0; for (const g of order) { const d = shape(g).slice(), w = new DataView(d.buffer); for (const p of parts(d)) w.setUint16(p, order.indexOf(w.getUint16(p))); const full = new Uint8Array(Math.ceil(d.length / 4) * 4); full.set(d); data.push(full); size += full.length; loca.push(int(size, 4)); }
      const copy = n => bytes.slice(at[n].off, at[n].off + at[n].len), head = copy('head'), hhea = copy('hhea'), maxp = copy('maxp'), set = (b, p, n) => { b[p] = n >> 8; b[p + 1] = n & 255; }; head.fill(0, 8, 12); set(head, 50, 1); set(hhea, 34, order.length); set(maxp, 4, order.length);
      const hmtx = join(order.map(g => join([int(advance(g), 2), int((place(g) === place(g + 1) ? 0 : i16(at.glyf.off + place(g) + 2)) & 0xffff, 2)]))), files = Object.entries({ glyf: join(data), head, hhea, hmtx, loca: join(loca), maxp });
      let off = 12 + files.length * 16; const heads = [int(0x10000, 4), int(files.length, 2), int(64, 2), int(2, 2), int(files.length * 16 - 64, 2)], body = [];
      const sum = b => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0)) >>> 0; return s; };
      for (const [name, b] of files) { const full = new Uint8Array(Math.ceil(b.length / 4) * 4); full.set(b); heads.push(Uint8Array.from(name, c => c.charCodeAt(0)), int(sum(full), 4), int(off, 4), int(b.length, 4)); body.push(full); off += full.length; }
      return { file: join([...heads, ...body]), order };
    },
  };
}
