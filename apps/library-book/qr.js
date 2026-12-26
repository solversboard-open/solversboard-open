// Makes QR codes (ISO/IEC 18004, model 2, all 40 sizes). No browser features, so it also runs in Node.
const PER_BLOCK = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28], Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30], H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30] }; // repair bytes per block; the last number repeats
const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49], Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68], H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81] };
const LEVELS = ['L', 'M', 'Q', 'H'], LEVEL_BITS = { L: 1, M: 0, Q: 3, H: 2 }, ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const perBlock = (v, l) => PER_BLOCK[l][Math.min(v, PER_BLOCK[l].length) - 1], raw = v => { let n = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; } return n; };
export const room = (v, l) => Math.floor(raw(v) / 8) - perBlock(v, l) * BLOCKS[l][v - 1];              // data bytes that fit

const EXP = new Uint8Array(510), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function repair(data, n) { const gen = new Uint8Array(n); gen[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { gen[j] = mul(gen[j], root); if (j + 1 < n) gen[j] ^= gen[j + 1]; } root = mul(root, 2); } const out = new Uint8Array(n); for (const b of data) { const f = b ^ out[0]; out.copyWithin(0, 1); out[n - 1] = 0; for (let i = 0; i < n; i++) out[i] ^= mul(gen[i], f); } return out; }

/** The shortest way to write the text: digits, capitals, or bytes (UTF-8). */
function pack(text) {
  const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }; let mode, count, sizes;
  if (/^\d+$/.test(text)) { mode = 1; sizes = [10, 12, 14]; count = text.length; for (let i = 0; i < count; i += 3) { const p = text.slice(i, i + 3); put(+p, p.length * 3 + 1); } }
  else if (text && [...text].every(c => ALNUM.includes(c))) { mode = 2; sizes = [9, 11, 13]; count = text.length; for (let i = 0; i < count; i += 2) { const a = ALNUM.indexOf(text[i]); if (i + 1 < count) put(a * 45 + ALNUM.indexOf(text[i + 1]), 11); else put(a, 6); } }
  else { mode = 4; sizes = [8, 16, 16]; const b = new TextEncoder().encode(text); count = b.length; for (const x of b) put(x, 8); }
  return { bits, head: v => { const n = sizes[v < 10 ? 0 : v < 27 ? 1 : 2], out = []; for (let i = 3; i >= 0; i--) out.push((mode >> i) & 1); for (let i = n - 1; i >= 0; i--) out.push((count >>> i) & 1); return out; } };
}

/** Returns { size, version, level, dark(x, y) }, or null when the text is too long. level: how much damage it survives, L M Q H (about 7, 15, 25 and 30%); it is raised when that costs no extra size. */
export function makeQr(text, level = 'M', mask = -1) {
  const p = pack(text), long = v => p.head(v).length + p.bits.length; let v = 1; while (v <= 40 && long(v) > room(v, level) * 8) v++; if (v > 40) return null; for (const l of LEVELS.slice(LEVELS.indexOf(level) + 1)) if (long(v) <= room(v, l) * 8) level = l;
  const bits = [...p.head(v), ...p.bits], cap = room(v, level) * 8; for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0); while (bits.length % 8) bits.push(0); const data = new Uint8Array(cap / 8); for (let i = 0; i < bits.length; i++) data[i >> 3] |= bits[i] << (7 - (i & 7)); for (let i = bits.length / 8, pad = 0xec; i < data.length; i++, pad ^= 0xec ^ 0x11) data[i] = pad;
  const n = BLOCKS[level][v - 1], ec = perBlock(v, level), total = Math.floor(raw(v) / 8), short = Math.floor(total / n) - ec, longer = total % n, parts = []; for (let i = 0, at = 0; i < n; i++) { const d = data.subarray(at, at += short + (i >= n - longer ? 1 : 0)); parts.push([d, repair(d, ec)]); }
  const words = []; for (let i = 0; i <= short; i++) for (const [d] of parts) if (i < d.length) words.push(d[i]); for (let i = 0; i < ec; i++) for (const [, r] of parts) words.push(r[i]);

  const size = v * 4 + 17, on = new Uint8Array(size * size), fixed = new Uint8Array(size * size), set = (x, y, d) => { if (x < 0 || y < 0 || x >= size || y >= size) return; on[y * size + x] = d ? 1 : 0; fixed[y * size + x] = 1; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  const spots = []; if (v > 1) { const k = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2; for (let i = 0, q = size - 7; i < k - 1; i++, q -= step) spots.unshift(q); spots.unshift(6); } const last = spots.at(-1);
  for (const cx of spots) for (const cy of spots) if (!((cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6))) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, (b >>> i) & 1); set(c, a, (b >>> i) & 1); } }
  const format = m => { const d = (LEVEL_BITS[level] << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, bit = i => (b >>> i) & 1; for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, 1); }; format(0);
  for (let right = size - 1, i = 0; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - k : k; if (!fixed[y * size + x] && i < words.length * 8) { on[y * size + x] = (words[i >> 3] >>> (7 - (i & 7))) & 1; i++; } } }
  const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => (x * y) % 2 + (x * y) % 3, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2], flip = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y * size + x] && MASKS[m](x, y) === 0) on[y * size + x] ^= 1; };
  if (mask < 0) { let least = Infinity; for (let m = 0; m < 8; m++) { flip(m); format(m); const s = score(on, size); if (s < least) { least = s; mask = m; } flip(m); } } flip(mask); format(mask);
  return { size, version: v, level, mask, dark: (x, y) => x >= 0 && y >= 0 && x < size && y < size && on[y * size + x] === 1 };
}
/** How hard a pattern is to read: long runs, blocks, look-alike corners and too much of one colour. Lower is better. */
function score(on, size) {
  let s = 0, dark = 0; for (let way = 0; way < 2; way++) for (let a = 0; a < size; a++) { let run = 0, last = -1, seen = 0; for (let b = 0; b < size; b++) { const c = way ? on[b * size + a] : on[a * size + b]; if (c === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { run = 1; last = c; } seen = ((seen << 1) | c) & 0x7ff; if (b >= 10 && (seen === 0x5d0 || seen === 0x05d)) s += 40; } }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const c = on[y * size + x]; dark += c; if (x + 1 < size && y + 1 < size && c === on[y * size + x + 1] && c === on[(y + 1) * size + x] && c === on[(y + 1) * size + x + 1]) s += 3; } return s + Math.floor(Math.abs(dark / (size * size) * 100 - 50) / 5) * 10;
}
