// Pure logic (no DOM) so it can be unit tested in Node.

/** Target size for an image. mode: 'fit' (max width/height, never enlarges) | 'percent' (1-100). */
export function computeSize(w, h, { mode = 'fit', maxW = 0, maxH = 0, percent = 100 } = {}) {
  let scale = 1;
  if (mode === 'percent') scale = Math.min(Math.max(percent, 1), 100) / 100;
  else {
    const sw = maxW > 0 ? maxW / w : Infinity, sh = maxH > 0 ? maxH / h : Infinity;
    scale = Math.min(sw, sh, 1);
  }
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

export const MIME = { jpeg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
export const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };

/** Output mime for the "same as original" choice; unknown inputs become JPEG. */
export function resolveFormat(choice, inputType) {
  if (choice !== 'same') return MIME[choice] ?? MIME.jpeg;
  return EXT[inputType] ? inputType : MIME.jpeg;
}

/** Unique output file name, e.g. photo.jpg -> photo-resized.webp, adding -2, -3 on clashes. */
export function outputName(name, mime, used) {
  const base = name.replace(/\.[^.]+$/, '') || 'image';
  let n = `${base}-resized.${EXT[mime]}`, i = 2;
  while (used.has(n.toLowerCase())) n = `${base}-resized-${i++}.${EXT[mime]}`;
  used.add(n.toLowerCase());
  return n;
}

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function savedPercent(before, after) {
  return before > 0 ? Math.round((1 - after / before) * 100) : 0;
}

let table;
export function crc32(bytes) {
  if (!table) { table = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[i] = c >>> 0; } }
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Store-only ZIP (images are already compressed). files: [{name, data: Uint8Array}] */
export function makeZip(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  let offset = 0;
  const u16 = n => [n & 255, (n >>> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
    const local = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(size), ...u32(size), ...u16(name.length), ...u16(0)]);
    parts.push(local, name, f.data);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(size), ...u32(size), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), name);
    offset += local.length + name.length + size;
  }
  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), ...u16(0)]);
  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}
