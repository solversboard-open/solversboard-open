// Recording the meeting and keeping the sound in this browser (IndexedDB), in small pieces, so that a crash loses only the last seconds.
const NAME = 'sb-open-meeting-minutes-maker', PIECE = 5000, ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); let base = null;
const memory = new Map(), db = async () => { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('pieces', { keyPath: ['id', 'n'] }); base = await ask(r); } return base; }, range = id => IDBKeyRange.bound([id, 0], [id, 1e9]);
const write = async job => { const tx = (await db()).transaction('pieces', 'readwrite'), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); job(tx.objectStore('pieces')); await end; };
/** Keeps a piece of a recording. Returns false when the browser has no room; the piece then stays in memory only. */
export async function savePiece(id, n, blob) { try { await write(s => s.put({ id, n, blob })); return true; } catch { if (!memory.has(id)) memory.set(id, new Map()); memory.get(id).set(n, blob); return false; } }
/** The whole recording as a file that can be played, or null when it is not on this device. */
export async function readSound({ id, type, ms }) {
  let l = []; try { l = await ask((await db()).transaction('pieces').objectStore('pieces').getAll(range(id))); } catch { /* only what is in memory */ } l = [...l.map(p => [p.n, p.blob]), ...(memory.get(id) ?? [])].sort((a, b) => a[0] - b[0]).map(p => p[1]); if (!l.length) return null; let blob = new Blob(l, { type });
  if (/webm/.test(type) && ms) { const n = Math.min(blob.size, 65536), head = addWebmDuration(new Uint8Array(await blob.slice(0, n).arrayBuffer()), ms); if (head) blob = new Blob([head, blob.slice(n)], { type }); } return blob;
}
export async function dropSound(id) { memory.delete(id); try { await write(s => s.delete(range(id))); return true; } catch { return false; } }
export const canRecord = typeof MediaRecorder !== 'undefined' && !!globalThis.navigator?.mediaDevices?.getUserMedia;
export const TYPES = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];
export const extOf = type => (/mp4|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : /mpeg|mp3/.test(type) ? 'mp3' : /wav/.test(type) ? 'wav' : /webm/.test(type) ? 'webm' : 'audio');
/** A clock that leaves out pauses. */
export function makeClock(now = () => performance.now()) { let sum = 0, since = null; return { go() { since ??= now(); }, hold() { if (since !== null) sum += now() - since; since = null; }, get ms() { return Math.round(sum + (since === null ? 0 : now() - since)); } }; }
/** Starts recording. on: { piece(ms, saved), ended() }. Returns { type, ms, level(), paused, pause(), go(), stop() }. */
export async function record(id, on) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } }), type = TYPES.find(x => MediaRecorder.isTypeSupported(x)) ?? ''; let rec; try { rec = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 48000 }); } catch (e) { stream.getTracks().forEach(x => x.stop()); throw e; }
  const clock = makeClock(); let n = 0, last = Promise.resolve(), ear = null, lock = null, over = null; const samples = new Uint8Array(512); try { const ctx = new AudioContext(), a = ctx.createAnalyser(); a.fftSize = 512; ctx.createMediaStreamSource(stream).connect(a); ear = { ctx, a }; } catch { /* no level meter */ }
  const awake = async () => { try { if (!over && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may go dark */ } }; document.addEventListener('visibilitychange', awake); awake(); navigator.storage?.persist?.().catch(() => {});
  rec.ondataavailable = e => { if (!e.data.size) return; const k = n++, ms = clock.ms; last = last.then(() => savePiece(id, k, e.data)).then(ok => on.piece(ms, ok)); }; const ended = new Promise(ok => { rec.onstop = ok; }), stop = () => (over ??= (async () => { clock.hold(); if (rec.state !== 'inactive') rec.stop(); await ended; await last; stream.getTracks().forEach(x => x.stop()); document.removeEventListener('visibilitychange', awake); lock?.release().catch(() => {}); ear?.ctx.close().catch(() => {}); return clock.ms; })());
  rec.onerror = () => on.ended(); stream.getAudioTracks()[0].onended = () => on.ended(); rec.start(PIECE); clock.go();
  return { type: rec.mimeType || type, get ms() { return clock.ms; }, get paused() { return rec.state === 'paused'; }, level() { if (!ear) return null; ear.a.getByteTimeDomainData(samples); return Math.max(...samples.map(v => Math.abs(v - 128))) / 128; }, pause() { if (rec.state === 'recording') { rec.pause(); clock.hold(); } }, go() { if (rec.state === 'paused') { rec.resume(); clock.go(); } }, stop };
}

/**
 * Browsers save WebM recordings without their length, so players can't show the time or skip around.
 * Takes the first bytes of the file and returns them with the length written in, or null if they are not as expected.
 */
export function addWebmDuration(head, ms) {
  const size = (p) => {                                    // variable-length number: how many bytes, and its value
    const first = head[p]; if (!first) return null;
    const len = Math.clz32(first) - 23; let v = first & (0xff >> len), unknown = v === (0xff >> len);
    for (let i = 1; i < len; i++) { v = v * 256 + head[p + i]; unknown &&= head[p + i] === 0xff; }
    return p + len > head.length ? null : { len, v, unknown };
  };
  const is = (p, ...bytes) => bytes.every((b, i) => head[p + i] === b);
  if (!is(0, 0x1a, 0x45, 0xdf, 0xa3)) return null;
  const ebml = size(4); if (!ebml) return null;
  let p = 4 + ebml.len + ebml.v;
  if (!is(p, 0x18, 0x53, 0x80, 0x67)) return null;         // Segment
  const segment = size(p + 4); if (!segment?.unknown) return null;
  p += 4 + segment.len;
  if (!is(p, 0x15, 0x49, 0xa9, 0x66)) return null;         // Info
  const info = size(p + 4); if (!info || info.unknown) return null;
  const start = p + 4 + info.len, end = start + info.v;
  if (end > head.length) return null;
  let scale = 1e6;
  for (let q = start; q < end;) {
    const idLen = Math.clz32(head[q]) - 23, s = size(q + idLen); if (idLen > 4 || !s) return null;
    if (is(q, 0x44, 0x89)) return null;                    // already has a length
    if (is(q, 0x2a, 0xd7, 0xb1)) { scale = 0; for (let i = 0; i < s.v; i++) scale = scale * 256 + head[q + idLen + s.len + i]; }
    q += idLen + s.len + s.v;
  }
  const field = new Uint8Array(11); field.set([0x44, 0x89, 0x88]); new DataView(field.buffer).setFloat64(3, ms * 1e6 / scale);
  const body = info.v + field.length, sizeBytes = new Uint8Array(8); sizeBytes[0] = 1;
  for (let i = 7, v = body; i > 0; i--, v = Math.floor(v / 256)) sizeBytes[i] = v % 256;
  const parts = [head.subarray(0, p + 4), sizeBytes, head.subarray(start, end), field, head.subarray(end)];
  const out = new Uint8Array(parts.reduce((n, a) => n + a.length, 0)); let at = 0;
  for (const a of parts) { out.set(a, at); at += a.length; }
  return out;
}