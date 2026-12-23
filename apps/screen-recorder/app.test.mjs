import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFormat, videoBitrate, makeClock, formatTime, formatBytes, fileName, cameraSpot, addWebmDuration, cropRect, constrain, arrowOutline, bounds, hit, moved, nextStep, makeHistory } from './logic.js';

test('MP4 is used only when its sound will play everywhere', () => {
  const chrome = t => t.startsWith('video/webm') || (t.startsWith('video/mp4;codecs=avc1') && !t.includes('mp4a'));
  assert.equal(pickFormat('mp4', false, chrome).ext, 'mp4');
  assert.equal(pickFormat('mp4', true, chrome).ext, 'webm');
  assert.equal(pickFormat('webm', false, chrome).ext, 'webm');
  assert.equal(pickFormat('webm', true, t => t.startsWith('video/mp4')).ext, 'mp4');
  assert.equal(pickFormat('mp4', true, () => false), null);
});
test('bitrate follows size and quality, within limits', () => {
  assert.ok(videoBitrate(1920, 1080, 'high') > videoBitrate(1920, 1080, 'normal') && videoBitrate(1920, 1080, 'normal') > videoBitrate(1920, 1080, 'small'));
  assert.equal(videoBitrate(100, 100), 1e6); assert.equal(videoBitrate(9000, 9000, 'high'), 40e6);
});
test('the clock leaves out paused time', () => {
  const c = makeClock(); c.start(1000); assert.equal(c.read(3000), 2000); c.pause(4000); c.pause(5000); assert.equal(c.read(9000), 3000); c.start(10000); assert.equal(c.read(10500), 3500);
});
test('labels', () => {
  assert.equal(formatTime(65400), '1:05'); assert.equal(formatTime(3661000), '1:01:01'); assert.equal(formatTime(0), '0:00');
  assert.equal(formatBytes(1536000), '1.5 MB'); assert.equal(formatBytes(20), '1 KB');
  assert.equal(fileName('recording', new Date(2026, 0, 5, 9, 7, 3), 'mp4'), 'recording-2026-01-05-090703.mp4');
});
test('camera picture stays inside the frame in every corner', () => {
  for (const k of ['br', 'bl', 'tr', 'tl']) { const s = cameraSpot(1280, 720, k); assert.ok(s.x > 0 && s.y > 0 && s.x + s.d < 1280 && s.y + s.d < 720); }
});

const webm = (info, unknown = true) => Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x83, 0x42, 0x86, 0x80, 0x18, 0x53, 0x80, 0x67, ...(unknown ? [1, 255, 255, 255, 255, 255, 255, 255] : [0x90]), 0x15, 0x49, 0xa9, 0x66, 0x80 + info.length, ...info, 0x16, 0x54, 0xae, 0x6b, 0x80]);
const SCALE = [0x2a, 0xd7, 0xb1, 0x83, 0x0f, 0x42, 0x40];
test('writes the length into a WebM file and changes nothing else', () => {
  const file = webm(SCALE), out = addWebmDuration(file, 12345);
  assert.equal(out.length, file.length + 7 + 11);
  const at = out.findIndex((b, i) => b === 0x44 && out[i + 1] === 0x89);
  assert.equal(new DataView(out.buffer).getFloat64(at + 3), 12345);
  assert.deepEqual([...out.slice(-5)], [...file.slice(-5)]);
  assert.equal(out[31], SCALE.length + 11);
});
test('leaves unexpected files alone', () => {
  assert.equal(addWebmDuration(webm([...SCALE, 0x44, 0x89, 0x84, 0, 0, 0, 0]), 5), null);
  assert.equal(addWebmDuration(webm(SCALE, false), 5), null);
  assert.equal(addWebmDuration(new Uint8Array(50), 5), null);
  assert.equal(addWebmDuration(webm(SCALE).slice(0, 26), 5), null);
});

const S = (type, x1, y1, x2, y2, more) => ({ id: 1, type, x1, y1, x2, y2, color: '#e11d48', size: 4, ...more });
test('crop works in any drag direction, stays inside, ignores tiny drags', () => {
  assert.deepEqual(cropRect(S('crop', 90, 80, -10, 20), 100, 100), { x: 0, y: 20, w: 90, h: 60 });
  assert.equal(cropRect(S('crop', 10, 10, 14, 60), 100, 100), null);
});
test('Shift gives straight lines and squares', () => {
  const l = constrain('line', 0, 0, 100, 8); assert.ok(Math.abs(l.y2) < 1e-9);
  assert.deepEqual(constrain('box', 0, 0, -50, 20), { x2: -50, y2: 50 });
});
test('arrow tip is exactly where the drag ended', () => assert.deepEqual(arrowOutline(0, 0, 100, 40, 6)[3], [100, 40]));
test('selecting: outlines are hollow, filled marks are solid, top one wins', () => {
  const box = S('box', 100, 100, 400, 400), ell = S('ellipse', 100, 100, 400, 400), hide = S('hide', 100, 100, 400, 400, { id: 2 });
  assert.equal(hit([box], 250, 250, 5, 900, 900), null); assert.equal(hit([box], 101, 250, 5, 900, 900), box);
  assert.equal(hit([ell], 250, 250, 5, 900, 900), null); assert.equal(hit([ell], 250, 101, 5, 900, 900), ell); assert.equal(hit([ell], 102, 102, 5, 900, 900), null);
  assert.equal(hit([box, hide], 101, 250, 5, 900, 900), hide);
  assert.ok(hit([S('arrow', 0, 0, 200, 200)], 100, 102, 5, 900, 900)); assert.equal(hit([S('arrow', 0, 0, 200, 200)], 150, 50, 5, 900, 900), null);
});
test('moving shifts every point; numbers continue after deletions', () => {
  const p = moved(S('pen', 1, 2, 1, 2, { pts: [[1, 2], [5, 6]] }), 10, 20); assert.deepEqual(p.pts, [[11, 22], [15, 26]]); assert.deepEqual(bounds(p), { x: 11, y: 22, w: 4, h: 4 });
  assert.equal(nextStep([]), 1); assert.equal(nextStep([{ type: 'step', n: 3 }, { type: 'box' }]), 4);
});
test('history: undo, redo, and a new change clears redo', () => {
  const h = makeHistory('a'); h.set('b'); h.set('c'); assert.equal(h.undo(), 'b'); assert.equal(h.undo(), 'a'); assert.equal(h.undo(), 'a'); assert.equal(h.redo(), 'b'); h.set('d'); assert.equal(h.canRedo, false); assert.equal(h.undo(), 'b');
});
