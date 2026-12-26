// A short tune made here, to try a sound app with. Shared: edit only packages/page/example-sound.js.
const RATE = 22050;
/** A WAV file of about 8 seconds. noisy: with a fan and electrical hum in the background. */
export function exampleSound(noisy = false, name = 'example.wav') {
  const notes = [[0, 1, 0.45], [4, 1, 0.45], [7, 1, 0.45], [12, 2, 0.9], [9, 1, 0.45], [7, 2.6, 0.9], [5, 1, 0.45], [4, 1, 0.45], [2, 1, 0.45], [0, 3, 1.4]], beat = 0.52, n = Math.round(8.4 * RATE), x = new Float32Array(n); let at = 0.6;
  for (const [tone, beats, long] of notes) {
    const f = 220 * 2 ** (tone / 12), from = Math.round(at * RATE), len = Math.round(Math.min(long * beat * 1.7, beats * beat * 0.92) * RATE); let phase = 0;
    for (let i = 0; i < len && from + i < n; i++) { phase += f * (1 + 0.004 * Math.sin(i / RATE * 34) * Math.min(1, i / RATE * 4)) / RATE; let v = 0; for (let h = 1; h < 16; h++) { const hz = h * f; if (hz > 9000) break; v += Math.sin(phase * h * Math.PI * 2) * (Math.exp(-(((hz - 720) / 260) ** 2)) + 0.6 * Math.exp(-(((hz - 1180) / 330) ** 2)) + 0.16 * Math.exp(-(((hz - 2600) / 700) ** 2)) + 0.12 / h); } x[from + i] += v * 0.3 * Math.min(1, i / RATE / 0.04, (len - i) / RATE / 0.09); }
    at += beats * beat;
  }
  if (noisy) { let s = 12345, low = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const w = s / 1073741823.5 - 1; low += (w - low) * 0.25; x[i] += low * 0.11 + w * 0.018 + 0.02 * Math.sin(i / RATE * Math.PI * 100) + 0.012 * Math.sin(i / RATE * Math.PI * 300); } }
  const d = new DataView(new ArrayBuffer(44 + n * 2)), put = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); put(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); put(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, RATE, true); d.setUint32(28, RATE * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); put(36, 'data'); d.setUint32(40, n * 2, true); x.forEach((v, i) => d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v * 0.8)) * 32767, true));
  return new File([d.buffer], name, { type: 'audio/wav' });
}
