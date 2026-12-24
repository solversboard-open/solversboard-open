// Camera, microphone and recording. The video is put together in this browser tab; nothing is uploaded.

export const canFilm = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
export const canRecord = canFilm && typeof MediaRecorder !== 'undefined';
export const stopAll = s => s?.getTracks().forEach(t => t.stop());

/** Opens the microphone, and the camera when `facing` is 'user' (front) or 'environment' (back). */
export function openCamera(facing, upright) {
  const [w, h] = upright ? [1080, 1920] : [1920, 1080];
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true }, ...(facing && { video: { facingMode: { ideal: facing }, width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: 30 } } }) });
}
/** Reads how loud the microphone is, from 0 to 1. */
export function listen(stream) {
  const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), look = ctx.createAnalyser(); look.fftSize = 1024; src.connect(look); ctx.resume().catch(() => {}); const data = new Float32Array(look.fftSize);
  return { level() { look.getFloatTimeDomainData(data); let s = 0; for (const v of data) s += v * v; return Math.sqrt(s / data.length); }, stop() { src.disconnect(); ctx.close().catch(() => {}); } };
}

/** Best file type this browser can record. MP4 only with AAC sound, because other mixes don't play everywhere. */
export function pickFormat(isSupported) {
  const mimeType = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => isSupported(t));
  return mimeType ? { mimeType, ext: mimeType.startsWith('video/mp4') ? 'mp4' : 'webm' } : null;
}
/** Records until stop(). Resolves `done` with { blob, ms, ext, failed }. */
export function film(stream) {
  const kind = pickFormat(t => MediaRecorder.isTypeSupported(t)); if (!kind) throw new Error('cannot record'); const { width: w = 1280, height: h = 720 } = stream.getVideoTracks()[0]?.getSettings() ?? {};
  const rec = new MediaRecorder(stream, { mimeType: kind.mimeType, videoBitsPerSecond: Math.round(Math.max(2.5e6, Math.min(16e6, w * h * 4.5))), audioBitsPerSecond: 160000 }), chunks = [], began = performance.now(); let failed = false;
  const done = new Promise(end => {
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; rec.onerror = () => { failed = true; if (rec.state !== 'inactive') rec.stop(); };
    rec.onstop = async () => {
      const type = kind.mimeType.split(';')[0], ms = performance.now() - began; let blob = new Blob(chunks, { type });
      if (kind.ext === 'webm') { const n = Math.min(blob.size, 65536), head = addWebmDuration(new Uint8Array(await blob.slice(0, n).arrayBuffer()), ms); if (head) blob = new Blob([head, blob.slice(n)], { type }); }
      end({ blob, ms, ext: kind.ext, failed });
    };
  });
  rec.start(1000); return { stop() { if (rec.state !== 'inactive') rec.stop(); }, time: () => performance.now() - began, done };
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