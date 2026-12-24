// MP4 and MOV files: find the picture and sound inside, and write a new file with other sound. Pictures are copied as they are.
import { Reader, Sink, join, int, text } from './bytes.js';

const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
const u32 = (b, p) => view(b).getUint32(p), u64 = (b, p) => u32(b, p) * 2 ** 32 + u32(b, p + 4);
const name = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
export function box(type, ...parts) { const body = join(parts); return join([int(body.length + 8, 4), text(type), body]); }

/** Boxes inside a box: [{ type, data (contents), whole }]. */
export function boxes(b, p = 0) {
  const out = [];
  while (p + 8 <= b.length) {
    let size = u32(b, p), head = 8; if (size === 1) { size = u64(b, p + 8); head = 16; } if (size === 0) size = b.length - p;
    if (size < head || p + size > b.length) break;
    out.push({ type: name(b, p + 4), data: b.subarray(p + head, p + size), whole: b.subarray(p, p + size) }); p += size;
  }
  return out;
}
const child = (b, ...path) => path.reduce((d, t) => d && boxes(d).find(x => x.type === t)?.data, b);
const timed = b => (b[0] === 1 ? { scale: u32(b, 20), dur: u64(b, 24) } : { scale: u32(b, 12), dur: u32(b, 16) });    // mvhd and mdhd

/** Returns null when the file is not MP4 or MOV. */
export async function readMp4(file) {
  const r = new Reader(file); if (r.size < 16) return null;
  if (!['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(name(await r.bytes(0, 8), 4))) return null;
  let moov = null, ftyp = null; const pieces = [];
  for (let at = 0; at + 8 <= r.size;) {
    const h = (await r.bytes(at, Math.min(16, r.size - at))).slice(), type = name(h, 4); let size = u32(h, 0), head = 8;
    if (size === 1) { size = u64(h, 8); head = 16; } if (size === 0) size = r.size - at; if (size < head || at + size > r.size) break;
    if (type === 'moov' || type === 'ftyp' || type === 'moof') {
      const data = (await r.bytes(at + head, size - head)).slice();
      if (type === 'moov') moov = data; else if (type === 'ftyp') ftyp = data; else pieces.push({ at, data });
    }
    at += size;
  }
  if (!moov) throw new Error('This video file is damaged or incomplete.');
  const mvhd = child(moov, 'mvhd'), movie = timed(mvhd), tracks = [];
  for (const t of boxes(moov).filter(x => x.type === 'trak')) {
    const tkhd = child(t.data, 'tkhd'), mdia = child(t.data, 'mdia'), mdhd = child(mdia, 'mdhd'), hdlr = child(mdia, 'hdlr'), minf = child(mdia, 'minf'), stbl = child(minf, 'stbl'), stsd = child(stbl, 'stsd');
    if (!stsd || stsd.length < 16) continue;
    const elst = child(t.data, 'edts', 'elst'), edits = [];
    if (elst) for (let i = 0, n = u32(elst, 4), v1 = elst[0] === 1, p = 8; i < n; i++, p += v1 ? 20 : 12) edits.push(v1 ? { dur: u64(elst, p), media: view(elst).getInt32(p + 8) < 0 ? -1 : u64(elst, p + 8), rate: u32(elst, p + 16) } : { dur: u32(elst, p), media: view(elst).getInt32(p + 4), rate: u32(elst, p + 8) });
    tracks.push({ id: u32(tkhd, tkhd[0] === 1 ? 20 : 12), type: name(hdlr, 8), codec: name(stsd, 12), scale: timed(mdhd).scale, tkhd, mdhd, hdlr, stsd, edits, base: 0,
      minf: boxes(minf).filter(x => x.type !== 'stbl').map(x => x.whole), ...samples(stbl, name(hdlr, 8) === 'soun') });
  }
  if (pieces.length) addPieces(tracks, moov, pieces);
  const kinds = [...new Set(tracks.map(t => t.type))];
  return { kind: 'mp4', reader: r, ftyp, mvhd, scale: movie.scale, tracks, kinds, video: tracks.filter(t => t.type === 'vide' && t.off.length), audio: tracks.filter(t => t.type === 'soun' && t.off.length) };
}

/** The sample table of a normal file: place, size, length and key frames of every sample. */
function samples(stbl, sound) {
  const get = t => child(stbl, t), stsz = get('stsz'), stsc = get('stsc'), stts = get('stts'), stco = get('stco'), co64 = get('co64'), ctts = get('ctts'), stss = get('stss');
  if (sound && stsz && stts && u32(stsz, 4) && u32(stts, 4) === 1 && u32(stts, 12) === 1) return lumps(u32(stsz, 4), stsc, co64, stco);
  const n = stsz ? u32(stsz, 8) : 0, off = new Array(n), size = new Array(n), dur = new Array(n), cts = ctts ? new Array(n).fill(0) : null, key = new Array(n).fill(!stss);
  if (!n) return { off: [], size: [], dur: [], cts: null, key: [] };
  const same = u32(stsz, 4); for (let i = 0; i < n; i++) size[i] = same || u32(stsz, 12 + i * 4);
  const table = co64 ?? stco, chunks = u32(table, 4), runs = u32(stsc, 4);
  for (let c = 0, run = 0, i = 0; c < chunks && i < n; c++) {
    while (run + 1 < runs && u32(stsc, 8 + (run + 1) * 12) <= c + 1) run++;
    let at = co64 ? u64(co64, 8 + c * 8) : u32(stco, 8 + c * 4);
    for (let k = u32(stsc, 12 + run * 12); k > 0 && i < n; k--) { off[i] = at; at += size[i]; i++; }
  }
  const spread = (t, put) => { for (let e = 0, i = 0, m = u32(t, 4); e < m; e++) for (let c = u32(t, 8 + e * 8); c > 0 && i < n; c--) put(i++, 12 + e * 8); };
  spread(stts, (i, p) => { dur[i] = u32(stts, p); }); if (cts) spread(ctts, (i, p) => { cts[i] = view(ctts).getInt32(p); });
  if (stss) for (let e = 0, m = u32(stss, 4); e < m; e++) key[u32(stss, 8 + e * 4) - 1] = true;
  return { off, size, dur, cts, key };
}

/** Uncompressed sound has a table entry for every single sample, which is far too many. This makes one entry per stored piece. */
function lumps(unit, stsc, co64, stco) {
  const table = co64 ?? stco, chunks = u32(table, 4), runs = u32(stsc, 4), out = { off: [], size: [], dur: [], cts: null, key: [], lumps: true };
  for (let c = 0, run = 0; c < chunks; c++) {
    while (run + 1 < runs && u32(stsc, 8 + (run + 1) * 12) <= c + 1) run++;
    const n = u32(stsc, 12 + run * 12); out.off.push(co64 ? u64(co64, 8 + c * 8) : u32(stco, 8 + c * 4)); out.size.push(n * unit); out.dur.push(n); out.key.push(true);
  }
  return out;
}

/** Recorders save MP4 in many small pieces ("fragments"). This turns them into one normal list. */
function addPieces(tracks, moov, pieces) {
  const trex = new Map(boxes(child(moov, 'mvex') ?? new Uint8Array(0)).filter(x => x.type === 'trex').map(x => [u32(x.data, 4), { dur: u32(x.data, 12), size: u32(x.data, 16), flags: u32(x.data, 20) }]));
  for (const { at, data } of pieces) for (const traf of boxes(data).filter(x => x.type === 'traf')) {
    const h = child(traf.data, 'tfhd'), f = u32(h, 0) & 0xffffff, t = tracks.find(x => x.id === u32(h, 4)); if (!t) continue;
    let p = 8, start = at; const d = { ...(trex.get(t.id) ?? { dur: 0, size: 0, flags: 0 }) };
    if (f & 1) { start = u64(h, p); p += 8; } if (f & 2) p += 4; if (f & 8) { d.dur = u32(h, p); p += 4; } if (f & 16) { d.size = u32(h, p); p += 4; } if (f & 32) d.flags = u32(h, p);
    const tfdt = child(traf.data, 'tfdt');
    if (tfdt) {
      const time = tfdt[0] === 1 ? u64(tfdt, 4) : u32(tfdt, 4);
      if (!t.off.length) { t.base = t.end = time; } else if (time > t.end) { t.dur[t.dur.length - 1] += time - t.end; t.end = time; }    // a pause: hold the last picture
    }
    let next = start;
    for (const { data: r } of boxes(traf.data).filter(x => x.type === 'trun')) {
      const g = u32(r, 0) & 0xffffff, n = u32(r, 4); let q = 8, firstFlags = null;
      if (g & 1) { next = start + view(r).getInt32(q); q += 4; } if (g & 4) { firstFlags = u32(r, q); q += 4; }
      for (let i = 0; i < n; i++) {
        let dur = d.dur, size = d.size, flags = i === 0 && firstFlags !== null ? firstFlags : d.flags, cts = 0;
        if (g & 256) { dur = u32(r, q); q += 4; } if (g & 512) { size = u32(r, q); q += 4; } if (g & 1024) { flags = u32(r, q); q += 4; } if (g & 2048) { cts = view(r).getInt32(q); q += 4; }
        t.off.push(next); t.size.push(size); t.dur.push(dur); t.key.push(!(flags & 0x10000)); if (cts && !t.cts) t.cts = t.off.map(() => 0).slice(0, -1); t.cts?.push(cts);
        next += size; t.end = (t.end ?? 0) + dur;
      }
    }
  }
}

/** When a track starts on the film's clock, and how much of its beginning is skipped, in seconds. */
export function placeMp4(m, t) {
  const first = t.edits.find(e => e.media >= 0), before = t.edits.slice(0, first ? t.edits.indexOf(first) : 0).reduce((n, e) => n + e.dur, 0);
  return { delay: before / m.scale + t.base / t.scale, skip: (first?.media ?? 0) / t.scale };
}

/** A long list of 4-byte numbers. */
function list32(a) { const v = new DataView(new ArrayBuffer(a.length * 4)); a.forEach((x, i) => v.setUint32(i * 4, x)); return new Uint8Array(v.buffer); }
const full = (type, flags, ...parts) => box(type, int(flags, 4), ...parts);
function runs(list) { const out = []; for (const v of list) { const l = out.at(-1); if (l && l[1] === v) l[0]++; else out.push([1, v]); } return out; }
const signed = v => (v < 0 ? v + 2 ** 32 : v);
/** Copies a header box and writes a new length into it. */
function withDuration(type, b, dur, at0, at1) { const c = b.slice(); c.set(b[0] === 1 ? int(dur, 8) : int(Math.min(dur, 0xffffffff), 4), b[0] === 1 ? at1 : at0); return box(type, c); }

/**
 * Writes a new file from tracks with { scale, size, dur, cts, key, stsd, bytes(i), base, edits } and either copied headers (tkhd, mdhd, hdlr, minf) or, for sound made here, { sound: { skip, total } }.
 */
export async function writeMp4({ ftyp, mvhd, scale, tracks }, type, progress = () => {}) {
  // Cut every track into pieces of about a second and put them in playing order.
  const chunks = []; tracks.forEach((t, k) => { t.chunks = []; let time = t.base ?? 0, from = 0, since = time; for (let i = 0; i < t.size.length; i++) { time += t.dur[i]; if (time - since >= t.scale || i === t.size.length - 1) { const c = { k, t: since / t.scale, from, to: i + 1, at: 0 }; chunks.push(c); t.chunks.push(c); from = i + 1; since = time; } } });
  chunks.sort((a, b) => a.t - b.t || a.k - b.k);
  const total = tracks.reduce((n, t) => t.size.reduce((a, b) => a + b, n), 0), wide = total > 4e9;
  const lengths = tracks.map(t => { const media = t.dur.reduce((a, b) => a + b, 0); if (t.sound) return Math.round(t.sound.total / t.scale * scale); const known = (t.edits ?? []).reduce((n, e) => n + e.dur, 0); return known || Math.round((media + (t.base ?? 0)) / t.scale * scale); });
  const movie = Math.max(...lengths);
  const trak = (t, k) => {
    const media = t.dur.reduce((a, b) => a + b, 0), id = k + 1;
    let edits = t.sound ? [{ dur: lengths[k], media: t.sound.skip, rate: 65536 }] : [...(t.edits ?? [])];
    if (!t.sound && t.base) { const wait = Math.round(t.base / t.scale * scale); if (!edits.length) edits = [{ dur: lengths[k] - wait, media: 0, rate: 65536 }]; edits.unshift({ dur: wait, media: -1, rate: 65536 }); }
    if (!t.sound) edits = edits.map(e => (e.dur ? e : { ...e, dur: lengths[k] }));
    const elst = edits.length ? [box('edts', full('elst', 1 << 24, int(edits.length, 4), ...edits.map(e => join([int(e.dur, 8), e.media < 0 ? int(0xffffffff, 4) : int(0, 4), int(e.media < 0 ? 0xffffffff : e.media % 2 ** 32, 4), int(e.rate, 4)]))))] : [];
    let tkhd;
    if (t.tkhd) { const c = t.tkhd.slice(); c.set(int(id, 4), c[0] === 1 ? 20 : 12); tkhd = withDuration('tkhd', c, lengths[k], 20, 28); }
    else tkhd = full('tkhd', 7, int(0, 8), int(id, 4), int(0, 4), int(lengths[k], 4), int(0, 8), int(0, 2), int(1, 2), int(0x0100, 2), int(0, 2), ...[65536, 0, 0, 0, 65536, 0, 0, 0, 2 ** 30].map(v => int(v, 4)), int(0, 8));
    const mdhd = t.mdhd ? withDuration('mdhd', t.mdhd, media, 16, 24) : full('mdhd', 0, int(0, 8), int(t.scale, 4), int(media, 4), int(0x55c4, 2), int(0, 2));
    const hdlr = t.hdlr ? box('hdlr', t.hdlr) : full('hdlr', 0, int(0, 4), text('soun'), int(0, 12), text('Sound\0'));
    const minf = t.minf ?? [full('smhd', 0, int(0, 4)), box('dinf', full('dref', 0, int(1, 4), full('url ', 1)))];
    const keys = t.key.every(Boolean) ? null : t.key.flatMap((v, i) => (v ? [i + 1] : [])), perChunk = [];
    t.chunks.forEach((c, i) => { const n = c.to - c.from; if (perChunk.at(-1)?.[1] !== n) perChunk.push([i + 1, n]); });
    const stbl = [box('stsd', t.stsd), full('stts', 0, ...(l => [int(l.length, 4), list32(l.flat())])(runs(t.dur))),
      ...(t.cts ? [full('ctts', t.cts.some(v => v < 0) ? 1 << 24 : 0, ...(l => [int(l.length, 4), list32(l.flatMap(([n, v]) => [n, signed(v)]))])(runs(t.cts)))] : []),
      ...(keys ? [full('stss', 0, int(keys.length, 4), list32(keys))] : []),
      full('stsc', 0, int(perChunk.length, 4), list32(perChunk.flatMap(([c, n]) => [c, n, 1]))),
      full('stsz', 0, int(0, 4), int(t.size.length, 4), list32(t.size)),
      full(wide ? 'co64' : 'stco', 0, int(t.chunks.length, 4), ...(wide ? t.chunks.map(c => int(c.at, 8)) : [list32(t.chunks.map(c => c.at))]))];
    return box('trak', tkhd, ...elst, box('mdia', mdhd, hdlr, box('minf', ...minf, box('stbl', ...stbl))));
  };
  const head = mvhd ? mvhd.slice() : join([int(0, 12), int(scale, 4), int(0, 4), int(65536, 4), int(0x0100, 2), int(0, 10), ...[65536, 0, 0, 0, 65536, 0, 0, 0, 2 ** 30].map(v => int(v, 4)), int(0, 24), int(0, 4)]);
  head.set(int(tracks.length + 1, 4), head.length - 4);
  const moov = () => box('moov', withDuration('mvhd', head, movie, 16, 24), ...tracks.map(trak));
  const brand = box('ftyp', ftyp ?? join([text('isom'), int(512, 4), text('isomiso2mp41')]));
  let at = brand.length + moov().length + 16;                                       // the index has the same size with or without the real places
  for (const c of chunks) { c.at = at; for (let i = c.from; i < c.to; i++) at += tracks[c.k].size[i]; }
  const out = new Sink(); out.add(brand); out.add(moov()); out.add(join([int(1, 4), text('mdat'), int(total + 16, 8)]));
  for (let n = 0; n < chunks.length; n++) { const c = chunks[n], t = tracks[c.k]; for (let i = c.from; i < c.to; i++) out.add(await t.bytes(i)); if (n % 20 === 0) progress(n / chunks.length); }
  return out.done(type);
}

/** Describes sound made by the browser's encoder. config: the encoder's own setup bytes. */
export function soundEntry(codec, channels, rate, config, skip) {
  const base = [int(0, 6), int(1, 2), int(0, 8), int(channels, 2), int(16, 2), int(0, 4), int(rate, 2), int(0, 2)];
  if (codec === 'opus') return full('stsd', 0, int(1, 4), box('Opus', ...base, box('dOps', int(0, 1), int(channels, 1), int(skip, 2), int(rate, 4), int(0, 3)))).subarray(8);
  const tag = (id, ...p) => { const b = join(p); return join([int(id, 1), Uint8Array.of(0x80, 0x80, 0x80, b.length), b]); };
  return full('stsd', 0, int(1, 4), box('mp4a', ...base, full('esds', 0, tag(3, int(0, 2), int(0, 1), tag(4, int(0x40, 1), int(0x15, 1), int(0, 3), int(192000, 4), int(192000, 4), tag(5, config)), tag(6, int(2, 1)))))).subarray(8);
}
