// Reads and writes .zip files. Word and Excel files are zips with text files inside.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b) { let c = ~0; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }
const MAX_INSIDE = 400e6;                          // a tiny zip can hold a huge file; stop before memory runs out

async function inflate(data, size) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = new Uint8Array(size); let at = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; if (at + value.length > size) throw new Error('damaged zip'); out.set(value, at); at += value.length; }
  return out.subarray(0, at);
}
/** Returns { names, read(name) -> bytes or null, text(name) -> string or null, raw(name) -> a file for makeZip, still packed }. Null if this is not a zip. */
export function openZip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
  const files = new Map(); let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0 && p + 46 <= b.length && v.getUint32(p, true) === 0x02014b50; n--) {
    const len = v.getUint16(p + 28, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + len));
    files.set(name, { method: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), packed: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) }); p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const read = async name => {
    const f = files.get(name); if (!f) return null; if (f.size > MAX_INSIDE) throw new Error('too large'); const from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), data = b.subarray(from, from + f.packed);
    return f.method === 0 ? data : inflate(data, f.size);
  };
  const raw = name => { const f = files.get(name), from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true); return { name, raw: { data: b.subarray(from, from + f.packed), method: f.method, size: f.size, crc: f.crc } }; };
  return { names: [...files.keys()], read, raw, text: async name => { const d = await read(name); return d && new TextDecoder().decode(d); } };
}
/** Makes a file smaller for makeZip: { name, data } becomes { name, raw }. */
export async function pack(f) { return { name: f.name, raw: { data: new Uint8Array(await new Response(new Blob([f.data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), method: 8, size: f.data.length, crc: crc32(f.data) } }; }
/** files: [{ name, data: Uint8Array or Blob }], stored without packing, or { name, raw } from pack or another zip. */
export async function makeZip(files, type = 'application/zip') {
  const parts = [], list = []; let at = 0;
  for (const f of files) {
    const data = f.raw ? f.raw.data : f.data instanceof Blob ? new Uint8Array(await f.data.arrayBuffer()) : f.data, name = new TextEncoder().encode(f.name), head = new DataView(new ArrayBuffer(30)), dir = new DataView(new ArrayBuffer(46)), crc = f.raw ? f.raw.crc : crc32(data);
    head.setUint32(0, 0x04034b50, true); dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true);
    for (const [d, o] of [[head, 4], [dir, 6]]) { d.setUint16(o, 20, true); d.setUint16(o + 2, 0x800, true); d.setUint16(o + 4, f.raw?.method ?? 0, true); d.setUint16(o + 8, 0x21, true); d.setUint32(o + 10, crc, true); d.setUint32(o + 14, data.length, true); d.setUint32(o + 18, f.raw?.size ?? data.length, true); d.setUint16(o + 22, name.length, true); }
    dir.setUint32(42, at, true); parts.push(head, name, f.raw ? data : f.data); list.push(dir, name); at += 30 + name.length + data.length;
  }
  if (at > 0xffffffff || files.length > 65535) throw new Error('too large for one zip'); const end = new DataView(new ArrayBuffer(22)), size = list.reduce((n, x) => n + x.byteLength, 0);
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...list, end], { type });
}
