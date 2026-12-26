import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeVideo, shape, showTimes, plan, fit, h264Names, makePicker, timing, toVideoColor } from '../plan.js';
import { formatBytes, formatTime, outputName } from './logic.js';
import { box } from '../mp4.js';
import { el } from '../webm.js';
import { join, int, text } from '../bytes.js';

const entry = (type, ...inner) => join([int(0, 4), int(1, 4), box(type, int(0, 78), ...inner)]);
test('names the picture format from the file', () => {
  const avcC = Uint8Array.of(1, 0x64, 0, 0x28, 0xff), d = describeVideo('mp4', { stsd: entry('avc1', box('avcC', avcC)), codec: 'avc1' }); assert.equal(d.codec, 'avc1.640028'); assert.deepEqual([...d.description], [...avcC]);
  assert.equal(describeVideo('mp4', { stsd: entry('hvc1', box('hvcC', Uint8Array.of(1, 1, 0x60, 0, 0, 0, 0x90, 0, 0, 0, 0, 0, 120))), codec: 'hvc1' }).codec, 'hvc1.1.6.L120.90');
  assert.equal(describeVideo('mp4', { stsd: entry('av01', box('av1C', Uint8Array.of(0x81, 8, 0))), codec: 'av01' }).codec, 'av01.0.08M.08');
  assert.equal(describeVideo('mp4', { stsd: entry('vp09', box('vpcC', Uint8Array.of(1, 0, 0, 0, 0, 40, 0x82))), codec: 'vp09' }).codec, 'vp09.00.40.08');
  assert.deepEqual(describeVideo('mp4', { stsd: entry('mp4v'), codec: 'mp4v' }), { label: 'mp4v' });
  assert.equal(describeVideo('webm', { codec: 'V_MPEG4/ISO/AVC', entry: el(0x63a2, avcC) }).codec, 'avc1.640028'); assert.equal(describeVideo('webm', { codec: 'V_VP8', entry: new Uint8Array(0) }).codec, 'vp8');
});
test('reads size and phone rotation', () => {
  const m = (a, b, c, d) => join([a, b, 0, c, d, 0, 0, 0].map(v => int(v < 0 ? v * 65536 + 2 ** 32 : v * 65536, 4)).concat(int(2 ** 30, 4))), head = x => join([int(0, 40), x, int(1920 * 65536, 4), int(1080 * 65536, 4)]), stsd = entry('avc1');
  for (const [mm, turns] of [[m(1, 0, 0, 1), 0], [m(0, 1, -1, 0), 1], [m(-1, 0, 0, -1), 2], [m(0, -1, 1, 0), 3]]) { const s = shape('mp4', { tkhd: head(mm), stsd }); assert.equal(s.turns, turns); assert.deepEqual([s.w, s.h, s.matrix.length], [1920, 1080, 36]); }
  assert.deepEqual(shape('webm', { entry: el(0xe0, el(0xb0, int(1280, 2)), el(0xba, int(720, 2))) }), { w: 1280, h: 720, turns: 0 });
});
test('show times follow edits, late starts and stored order', () => {
  const t = { base: 0, scale: 1000, dur: [100, 100, 100, 100], cts: [200, 300, 0, 100], edits: [] }; assert.deepEqual(showTimes('mp4', t, 1000), [0.2, 0.4, 0.2, 0.4]);
  t.cts = null; t.edits = [{ dur: 500, media: -1 }, { dur: 150, media: 150 }]; const s = showTimes('mp4', t, 1000); assert.equal(s[0], -1); assert.equal(s[1], 0.5); assert.ok(Math.abs(s[2] - 0.55) < 1e-9); assert.equal(s[3], -1);
});
const SRC = { w: 1920, h: 1080, fps: 30, seconds: 60, videoRate: 17e6, label: 'H.264' };
test('smaller choices give smaller files, and never more than the source has', () => {
  const r = q => plan(SRC, { quality: q, short: 0, fps: 0, format: 'mp4' }, 128000).rate; assert.ok(r('high') > r('balanced') && r('balanced') > r('small')); assert.ok(plan({ ...SRC, videoRate: 1e6 }, { quality: 'high', short: 0, fps: 0 }, 0).rate <= 8e5);
  const p = plan(SRC, { quality: 'balanced', short: 480, fps: 24, format: 'mp4' }, 0); assert.deepEqual([p.w, p.h, p.fps], [854, 480, 24]); assert.deepEqual(fit(1080, 1920, 720), { w: 720, h: 1280 }); assert.deepEqual(fit(640, 360, 1080), { w: 640, h: 360 });
});
test('fit a size: stays under it, lowers the picture size when needed, and refuses the impossible', () => {
  const at = mb => plan(SRC, { quality: 'fit', limit: mb * 1e6, short: 0, fps: 0, format: 'mp4' }, 128000), big = at(25), little = at(3);
  assert.ok((big.rate + big.audio) * 60 / 8 < 25e6); assert.equal(big.h, 1080); assert.ok(little.h < 720); assert.equal(plan({ ...SRC, seconds: 7200 }, { quality: 'fit', limit: 5e6, short: 0, fps: 0 }, 128000), null);
});
test('H.264 level fits size and speed', () => { assert.equal(h264Names(1280, 720, 30)[0], 'avc1.64001f'); assert.equal(h264Names(1920, 1080, 30)[0], 'avc1.640028'); assert.equal(h264Names(1920, 1080, 60)[0], 'avc1.64002a'); assert.equal(h264Names(3840, 2160, 60)[0], 'avc1.640034'); });
test('lowering the frame rate keeps an even pace', () => {
  const count = (to, from) => { const k = makePicker(to, from); let n = 0; for (let i = 0; i < from * 10; i++) if (k(i / from)) n++; return n; };
  assert.equal(count(0, 30), 300); assert.equal(count(30, 30), 300); assert.ok(Math.abs(count(30, 60) - 300) <= 1); assert.ok(Math.abs(count(24, 30) - 240) <= 2); assert.ok(Math.abs(count(15, 50) - 150) <= 2);
});
test('timing tables keep every picture at its moment, also when stored out of order', () => {
  const plain = timing([0, 33333, 66667], 90000, 33333); assert.deepEqual(plain.dur, [3000, 3000, 3000]); assert.equal(plain.cts, null);
  const us = [0, 100000, 50000, 200000, 150000], t = timing(us, 1000, 50000); let c = 0; const seen = t.dur.map((d, i) => { const v = c + t.cts[i] - t.shift; c += d; return v * 1000; }); assert.deepEqual(seen, us); assert.ok(t.cts.every(v => v >= 0));
});
test('colours land on the standard video values', () => {
  const of = (...c) => { const v = toVideoColor(Uint8ClampedArray.from([...c, 255, ...c, 255, ...c, 255, ...c, 255]), 2, 2); return [v[0], v[4], v[5]]; }, near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= 1, `${a} ${b}`));
  near(of(255, 255, 255), [235, 128, 128]); near(of(0, 0, 0), [16, 128, 128]); near(of(255, 0, 0), [63, 102, 240]); near(of(0, 255, 0), [173, 42, 26]); near(of(0, 0, 255), [32, 240, 118]);
});
test('labels', () => { assert.equal(formatBytes(25e6), '25 MB'); assert.equal(formatBytes(1.234e9), '1.23 GB'); assert.equal(formatTime(3661), '1:01:01'); assert.equal(outputName('trip.day.MOV', 'mp4'), 'trip.day-small.mp4'); });
