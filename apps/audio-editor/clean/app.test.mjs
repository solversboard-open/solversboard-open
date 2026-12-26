import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { clean } from './clean.js';
import { inspect, layout, arrange, withSound, soundOnly } from '../media.js';
import { writeMp4, soundEntry } from '../mp4.js';
import { writeWebm, opusEntry, el } from '../webm.js';
import { formatTime, outputName, toStereo, peaks, wav, noiseRange } from './logic.js';

const RATE = 16000, rms = (d, a, b) => Math.sqrt(d.subarray(a * RATE, b * RATE).reduce((n, v) => n + v * v, 0) / ((b - a) * RATE)), db = v => 20 * Math.log10(v);
function noiseMaker(seed = 1) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; }; }
/** Voice-like: a harmonic tone that comes and goes twice a second, silent in every fourth second. */
function voice(seconds) { return Float32Array.from({ length: seconds * RATE }, (_, i) => { const t = i / RATE; if (Math.floor(t) % 4 === 3) return 0; let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(2 * Math.PI * h * (160 + 25 * Math.sin(3 * t)) * t) / h; return v * 0.12 * Math.max(0, Math.sin(2 * Math.PI * 2 * t)); }); }
const OPTS = { strength: 'normal', rumble: false, hum: false, louder: false, sample: null };

test('steady noise drops by over 12 dB in pauses while the voice stays', () => {
  const v = voice(16), r = noiseMaker(), d = v.map(x => x + r() * 0.03); const before = rms(d, 3.2, 3.8), loud = rms(d, 4, 7); clean([d], RATE, OPTS);
  assert.ok(db(rms(d, 3.2, 3.8) / before) < -12, `${db(rms(d, 3.2, 3.8) / before)}`); assert.ok(Math.abs(db(rms(d, 4, 7) / loud)) < 1.5);
});
test('stronger removes more, and a chosen noise sample works', () => {
  const make = () => { const r = noiseMaker(7); return voice(8).map(x => x + r() * 0.03); }, left = o => { const d = make(); clean([d], RATE, { ...OPTS, ...o }); return rms(d, 3.2, 3.8); };
  const light = left({ strength: 'light' }), normal = left({}), strong = left({ strength: 'strong' }), own = left({ sample: [3.1, 3.9] });
  assert.ok(light > normal && normal > strong); assert.ok(own < light);
});
test('stereo keeps its balance, sound is not shifted, and works inside a worker', () => {
  const r = noiseMaker(3), a = voice(8).map(x => x + r() * 0.01), b = a.map(x => x * 0.5), src = a.slice();
  const fn = runInNewContext(`(${clean.toString()})`, { Math, Float64Array, Float32Array, Uint32Array, Uint16Array }); fn([a, b], RATE, OPTS);
  assert.ok(Math.abs(rms(a, 0, 3) / rms(b, 0, 3) - 2) < 0.01);
  const like = l => { let s = 0; for (let i = RATE; i < 2 * RATE; i++) s += src[i] * a[i + l]; return s; }; assert.ok(like(0) > like(3) && like(0) > like(-3));
});
test('hum is found only when it is there', () => {
  const r = noiseMaker(5), hum = Float32Array.from({ length: 10 * RATE }, (_, i) => [1, 2, 3, 5].reduce((n, h) => n + Math.sin(2 * Math.PI * 60 * h * i / RATE) * 0.02, 0) + r() * 0.002), no = voice(10).map(x => x + r() * 0.01), before = rms(hum, 2, 8);
  assert.equal(clean([hum], RATE, { ...OPTS, hum: true }).hum, 60); assert.ok(db(rms(hum, 2, 8) / before) < -25); assert.equal(clean([no], RATE, { ...OPTS, hum: true }).hum, 0);
});
test('silence and very short sounds are safe', () => {
  const z = new Float32Array(RATE * 5); assert.equal(clean([z], RATE, { ...OPTS, louder: true, hum: true }).gain, 1); assert.ok(z.every(v => v === 0));
  const s = new Float32Array(4000).fill(0.1); clean([s], RATE, OPTS); assert.ok(s.every(Number.isFinite));
});

const packet = (n, v) => new Uint8Array(n).fill(v), sound = { codec: 'opus', channels: 1, rate: 48000, frame: 960, skip: 312, config: null, packets: Array.from({ length: 150 }, (_, i) => packet(20 + i % 7, i)), total: 140000 };
const picture = Array.from({ length: 90 }, (_, i) => packet(50 + (i * 37) % 300, 255 - i));
const bytesOf = async (m, t, i) => [...await m.reader.bytes(t.off[i], t.size[i])];
async function sameVideo(m, wantKey) {
  const v = m.video[0]; assert.equal(v.size.length, 90); for (const i of [0, 1, 44, 89]) assert.deepEqual(await bytesOf(m, v, i), [...picture[i]]);
  assert.deepEqual(v.key.flatMap((k, i) => (k ? [i] : [])), wantKey); assert.equal(m.sound.size.length, 150); for (const i of [0, 77, 149]) assert.deepEqual(await bytesOf(m, m.sound, i), [...sound.packets[i]]);
}
const keys = picture.map((_, i) => i % 30 === 0);
test('MP4: pictures come through unchanged when the sound is replaced', async () => {
  const cts = picture.map((_, i) => (i % 3) * 1000), v = { scale: 30000, size: picture.map(p => p.length), dur: picture.map(() => 1000), cts, key: keys, stsd: soundEntry('opus', 1, 48000, null, 0), hdlr: Uint8Array.from([...new Array(8).fill(0), ...Buffer.from('vide'), ...new Array(13).fill(0)]), edits: [{ dur: 3000, media: 1000, rate: 65536 }], bytes: i => picture[i] };
  let m = await inspect(await writeMp4({ scale: 1000, tracks: [v] }, 'video/mp4')); assert.equal(m.sound, null);
  for (let round = 0; round < 2; round++) m = await inspect(await withSound(m, sound));
  await sameVideo(m, [0, 30, 60]); assert.deepEqual(m.video[0].cts, cts); assert.equal(m.video[0].edits[0].media, 1000); assert.equal(m.sound.edits[0].media, 312);
  assert.equal((await inspect(await soundOnly(m))).sound.size.length, 150);
});
test('WebM: pictures come through unchanged when the sound is replaced', async () => {
  const entry = Uint8Array.from([...el(0x83, [1]), ...el(0x86, Buffer.from('V_VP9')), ...el(0xe0, el(0xb0, [64]), el(0xba, [64]))]), v = { entry, size: picture.map(p => p.length), time: picture.map((_, i) => i * 33), key: keys, bytes: i => picture[i] };
  let m = await inspect(await writeWebm({ doc: 'webm', duration: 3000, tracks: [v] }, 'video/webm')); assert.equal(m.sound, null);
  for (let round = 0; round < 2; round++) m = await inspect(await withSound(m, sound));
  await sameVideo(m, [0, 30, 60]); assert.equal(m.video[0].time[89], 89 * 33); assert.ok(Math.abs(m.sound.delay - 6.5) < 0.01); assert.ok(opusEntry(1, 312).length > 40);
});
test('other files are left to the browser', async () => { assert.equal(await inspect(new Blob([new Uint8Array(500)])), null); assert.equal(await inspect(new Blob(['ID3'])), null); });
test('sound that starts late or has gaps goes in the right place', () => {
  const t = { codec: 'A_OPUS', delay: 0, frames: 100, lace: new Array(100).fill(0), time: Array.from({ length: 100 }, (_, i) => 500 + i * 20 + (i >= 50 ? 1000 : 0)) }, p = layout({ kind: 'webm', sound: t }, 96000, 48000);
  assert.deepEqual(p, [{ from: 0, to: 48000, at: 24000 }, { from: 48000, to: 96000, at: 120000 }]);
  const a = arrange(Float32Array.of(1, 2, 3, 4), [{ from: 0, to: 2, at: -1 }, { from: 2, to: 4, at: 3 }]); assert.deepEqual([...a], [2, 0, 0, 3, 4]);
});
test('MP4 sound: skipped start, late start and a short last packet', () => {
  const t = { scale: 48000, base: 0, dur: [...new Array(9).fill(1024), 512], edits: [{ dur: 200, media: 1024 }] }, m = { kind: 'mp4', scale: 1000, sound: t }, all = 9 * 1024 + 512;
  assert.deepEqual(layout(m, all, 48000), [{ from: 0, to: all, at: -1024 }]); assert.equal(layout(m, all - 1024, 48000)[0].at, 0);
  t.edits = [{ dur: 1500, media: -1 }, { dur: 200, media: 0 }]; assert.equal(layout(m, all, 48000)[0].at, 72000);
  assert.equal(layout({ kind: 'webm', sound: { codec: 'A_AAC', delay: 64 / 3, frames: 10, lace: [0], time: [0] } }, 9216, 48000)[0].at, 0);
});
test('helpers', () => {
  assert.equal(formatTime(3725), '1:02:05'); assert.equal(outputName('my.talk.mp4', 'mp4'), 'my.talk-clean.mp4'); assert.equal(outputName('.x', 'wav'), 'sound-clean.wav');
  const a = Float32Array.of(0.5, -1); assert.equal(toStereo([a, a.slice()]).length, 1); assert.equal(toStereo([a, a.map(v => v / 2)]).length, 2); assert.deepEqual([...toStereo([a, a.map(v => -v)], true)[0]], [0, 0]); assert.equal(toStereo([a, a, a, a, a, a.map(v => -v)]).length, 2);
  assert.deepEqual([...peaks(Float32Array.of(0, -1, 0.5, 0), 2)], [1, 0.5]); const w = Buffer.concat(wav([a], 8000)); assert.equal(w.length, 48); assert.equal(w.readInt16LE(46), -32767);
  assert.deepEqual(noiseRange(5, 2, 4), [2, 4]); assert.equal(noiseRange(1, 1.1, 9), null);
});
