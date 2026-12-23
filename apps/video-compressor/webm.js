// WebM and MKV files: find the picture and sound inside, and write a new file with other sound. Pictures are copied as they are.
import { Reader, Sink, join, int, text } from './bytes.js';

const HEAD = [0x1a, 0x45, 0xdf, 0xa3];
export const num = b => b.reduce((n, v) => n * 256 + v, 0);
function float(b) { const v = new DataView(b.buffer, b.byteOffset, b.length); return b.length === 4 ? v.getFloat32(0) : b.length === 8 ? v.getFloat64(0) : 0; }
/** Reads an element's name and size at p. */
function header(b, p) {
  const il = Math.clz32(b[p]) - 23, sl = p + il < b.length ? Math.clz32(b[p + il]) - 23 : 9; if (il > 4 || sl > 8 || p + il + sl > b.length) return null;
  let size = b[p + il] & (0xff >> sl), open = size === (0xff >> sl); for (let i = 1; i < sl; i++) { const v = b[p + il + i]; size = size * 256 + v; open &&= v === 0xff; }
  return { id: num(b.subarray(p, p + il)), size: open ? Infinity : size, head: il + sl };
}
export function children(b) { const out = []; for (let p = 0; p < b.length;) { const h = header(b, p); if (!h) break; const end = Math.min(b.length, p + h.head + h.size); out.push({ id: h.id, data: b.subarray(p + h.head, end), at: p + h.head }); p = end; } return out; }

/** Returns null when the file is not WebM or MKV. */
export async function readWebm(file, progress = () => {}) {
  const r = new Reader(file); if (r.size < 40) return null;
  const magic = await r.bytes(0, 4); if (!HEAD.every((v, i) => magic[i] === v)) return null;
  const headAt = async at => header(await r.bytes(at, Math.min(12, r.size - at)), 0);
  const first = await headAt(0), docType = children((await r.bytes(first.head, first.size)).slice()).find(x => x.id === 0x4282);
  const m = { kind: 'webm', reader: r, doc: docType ? String.fromCharCode(...docType.data).replace(/\0/g, '') : 'webm', tracks: [], kinds: [] };
  let at = first.head + first.size, tick = 1, cluster = 0, seen = 0; const byNumber = new Map();         // tick: file time unit in ms
  while (at + 2 < r.size) {
    const h = await headAt(at); if (!h) break; const body = at + h.head;
    if (h.id === 0x18538067 || h.id === 0x1f43b675) { at = body; if (++seen % 20 === 0) progress(at / r.size); continue; }     // step into the segment and its clusters
    if (h.size === Infinity || body + h.size > r.size) break;                                                                     // a recording that was cut off: keep what is there
    if (h.id === 0x1549a966) for (const x of children(await r.bytes(body, h.size))) { if (x.id === 0x2ad7b1) tick = num(x.data) / 1e6; }
    if (h.id === 0x1654ae6b) for (const e of children((await r.bytes(body, h.size)).slice())) if (e.id === 0xae) {
      const get = id => children(e.data).find(x => x.id === id)?.data, type = num(get(0x83));
      const t = { number: num(get(0xd7)), type: { 1: 'vide', 2: 'soun' }[type] ?? 'other', codec: String.fromCharCode(...get(0x86)), delay: get(0x56aa) ? num(get(0x56aa)) / 1e6 : 0, entry: e.data, off: [], size: [], time: [], key: [], lace: [], frames: 0 };
      byNumber.set(t.number, t); m.tracks.push(t); m.kinds.push(t.type);
    }
    if (h.id === 0xe7) cluster = num(await r.bytes(body, h.size));
    const add = (b, from, n, key) => {
      const v = header(Uint8Array.of(0x81, ...b.subarray(0, 8)), 0), t = byNumber.get(v.size); if (!t) return; const p = v.head - 1, flags = b[p + 2], lace = flags & 6;
      t.off.push(from + p + 3); t.size.push(n - p - 3); t.time.push((cluster + ((b[p] << 24 | b[p + 1] << 16) >> 16)) * tick); t.key.push(key ?? !!(flags & 0x80)); t.lace.push(lace); t.frames += lace ? b[p + 3] + 1 : 1;
    };
    if (h.id === 0xa3) add(await r.bytes(body, Math.min(16, h.size)), body, h.size, null);
    if (h.id === 0xa0) { const b = await r.bytes(body, h.size), kids = children(b), k = kids.find(x => x.id === 0xa1); if (k) add(k.data, body + k.at, k.data.length, !kids.some(x => x.id === 0xfb)); }
    at = body + h.size;
  }
  if (!m.tracks.length) throw new Error('This video file is damaged or incomplete.');
  m.video = m.tracks.filter(t => t.type === 'vide' && t.off.length); m.audio = m.tracks.filter(t => t.type === 'soun' && t.off.length);
  return m;
}

const idBytes = id => int(id, id > 0xffffff ? 4 : id > 0xffff ? 3 : id > 0xff ? 2 : 1);
function sizeBytes(n) { let len = 1; while (n >= 2 ** (7 * len) - 1) len++; const b = int(n, len); b[0] |= 0x80 >> (len - 1); return b; }
export function el(id, ...parts) { const b = join(parts); return join([idBytes(id), sizeBytes(b.length), b]); }
const uint = (id, v) => { let n = 1; while (v >= 256 ** n) n++; return el(id, int(v, n)); };
const real = (id, v) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v); return el(id, b); };

/** Track description for Opus sound made by the browser's encoder. */
export function opusEntry(channels, skip) {
  const le = (v, n) => int(v, n).reverse(), head = join([text('OpusHead'), int(1, 1), int(channels, 1), le(skip, 2), le(48000, 4), int(0, 3)]);
  return join([uint(0x83, 2), el(0x86, text('A_OPUS')), uint(0x56aa, Math.round(skip / 48000 * 1e9)), uint(0x56bb, 80000000), el(0xe1, real(0xb5, 48000), uint(0x9f, channels)), el(0x63a2, head)]);
}

/** Tracks: { entry (its description), size, time (ms), key, lace, bytes(i) }. They are numbered again from 1. */
export async function writeWebm({ doc, tracks, duration }, type, progress = () => {}) {
  const lead = tracks.findIndex(t => children(t.entry).some(x => x.id === 0x83 && num(x.data) === 1)), isKey = b => lead < 0 || (b.k === lead && tracks[lead].key[b.i]);
  const list = mergeStored(tracks);
  const clusters = []; for (const b of list) { const c = clusters.at(-1); if (!c || (isKey(b) && b.ms - c.ms > 1000) || b.ms - c.ms > 20000) clusters.push({ ms: b.ms, blocks: [b] }); else c.blocks.push(b); }
  const info = el(0x1549a966, uint(0x2ad7b1, 1000000), real(0x4489, duration), el(0x4d80, text('SolversBoard Open')), el(0x5741, text('SolversBoard Open')));
  const entries = el(0x1654ae6b, ...tracks.map((t, k) => el(0xae, uint(0xd7, k + 1), uint(0x73c5, k + 1), ...children(t.entry).filter(x => x.id !== 0xd7 && x.id !== 0x73c5).map(x => el(x.id, x.data)))));
  const seek = (id, pos) => el(0x4dbb, el(0x53ab, idBytes(id)), el(0x53ac, int(pos, 8)));
  const start = el(0x114d9b74, seek(0x1549a966, 0), seek(0x1654ae6b, 0), seek(0x1c53bb6b, 0)).length; let at = start + info.length + entries.length; const cues = [];
  for (const c of clusters) {
    c.size = uint(0xe7, c.ms).length + c.blocks.reduce((n, b) => { const s = tracks[b.k].size[b.i] + 4; return n + 1 + sizeBytes(s).length + s; }, 0);
    cues.push(el(0xbb, uint(0xb3, c.ms), el(0xb7, uint(0xf7, Math.max(0, lead) + 1), uint(0xf1, at)))); at += 4 + sizeBytes(c.size).length + c.size;
  }
  const index = el(0x1c53bb6b, ...cues), out = new Sink();
  out.add(el(0x1a45dfa3, uint(0x4286, 1), uint(0x42f7, 1), uint(0x42f2, 4), uint(0x42f3, 8), el(0x4282, text(doc)), uint(0x4287, 4), uint(0x4285, 2)));
  const all = int(at + index.length, 8); all[0] = 1; out.add(join([idBytes(0x18538067), all]));
  out.add(el(0x114d9b74, seek(0x1549a966, start), seek(0x1654ae6b, start + info.length), seek(0x1c53bb6b, at))); out.add(info); out.add(entries);
  let n = 0;
  for (const c of clusters) {
    out.add(join([idBytes(0x1f43b675), sizeBytes(c.size), uint(0xe7, c.ms)]));
    for (const b of c.blocks) { const t = tracks[b.k], rel = b.ms - c.ms; out.add(join([idBytes(0xa3), sizeBytes(t.size[b.i] + 4), Uint8Array.of(0x81 + b.k, (rel >> 8) & 255, rel & 255, (t.key[b.i] ? 0x80 : 0) | (t.lace?.[b.i] ?? 0))])); out.add(await t.bytes(b.i)); }
    if (++n % 10 === 0) progress(n / clusters.length);
  }
  out.add(index); return out.done(type);
}
/** Merges tracks by time while keeping each track's own order. */
function mergeStored(tracks) {
  const next = tracks.map(() => 0), clock = tracks.map(() => -1), out = [];
  const peek = k => Math.max(clock[k], Math.round(tracks[k].time[next[k]]));
  for (;;) {
    let best = -1; for (let k = tracks.length - 1; k >= 0; k--) if (next[k] < tracks[k].size.length && (best < 0 || peek(k) < peek(best))) best = k;
    if (best < 0) return out;
    clock[best] = peek(best); out.push({ k: best, i: next[best], ms: Math.max(0, Math.round(tracks[best].time[next[best]])) }); next[best]++;
  }
}
