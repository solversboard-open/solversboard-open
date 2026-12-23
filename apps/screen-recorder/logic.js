// Pure logic for the screen recorder and screenshot editor. No DOM, so it can be unit tested in Node.

/* ---------- recording ---------- */
/** Best file type this browser can record. MP4 is only offered with AAC sound (or no sound), because other mixes don't play everywhere. */
export function pickFormat(prefer, hasAudio, isSupported) {
  const mp4 = hasAudio ? ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'] : ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.42E01E'];
  const webm = hasAudio ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = (prefer === 'webm' ? [...webm, ...mp4] : [...mp4, ...webm]).find(t => isSupported(t));
  return mimeType ? { mimeType, ext: mimeType.startsWith('video/mp4') ? 'mp4' : 'webm' } : null;
}

/** Bits per second: enough to keep text sharp, without huge files. */
export function videoBitrate(w, h, quality = 'normal') {
  const perPixel = { small: 1.2, normal: 2.6, high: 5.5 }[quality] ?? 2.6;
  return Math.round(Math.min(40e6, Math.max(1e6, w * h * perPixel)));
}

/** A clock that can pause. `now` is passed in, in milliseconds. */
export function makeClock() {
  let total = 0, since = null;
  return {
    start(now) { since ??= now; },
    pause(now) { if (since !== null) { total += now - since; since = null; } },
    read(now) { return total + (since === null ? 0 : now - since); },
  };
}

export function formatTime(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0');
  return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60);
}
export function formatBytes(n) { return n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(1) + ' MB' : (n / 1e9).toFixed(2) + ' GB'; }

export function fileName(kind, date, ext) {
  const t = n => String(n).padStart(2, '0');
  return `${kind}-${date.getFullYear()}-${t(date.getMonth() + 1)}-${t(date.getDate())}-${t(date.getHours())}${t(date.getMinutes())}${t(date.getSeconds())}.${ext}`;
}

/** Where the round camera picture goes. corner: 'br' | 'bl' | 'tr' | 'tl'. */
export function cameraSpot(w, h, corner = 'br') {
  const d = Math.round(Math.min(w, h) * 0.24), gap = Math.round(Math.min(w, h) * 0.03);
  return { x: corner[1] === 'r' ? w - d - gap : gap, y: corner[0] === 'b' ? h - d - gap : gap, d };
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

/* ---------- screenshot shapes ----------
   A shape is { id, type, x1, y1, x2, y2, color, size } in picture pixels, plus pts (pen, highlight), text/tw/th (text) or n (step). */
export const BOXES = new Set(['box', 'ellipse', 'blur', 'hide']);
export const LINES = new Set(['line', 'arrow']);

/** Line thickness that looks the same on small and large screenshots. */
export function strokeWidth(size, w, h) { return Math.max(1, size * Math.max(w, h) / 900); }
export function textSize(size, w, h) { return Math.max(10, (size + 3) * Math.max(w, h) / 300); }

export function rectOf(s) { return { x: Math.min(s.x1, s.x2), y: Math.min(s.y1, s.y2), w: Math.abs(s.x2 - s.x1), h: Math.abs(s.y2 - s.y1) }; }

/** Tidy whole-pixel crop inside the picture, or null when it is too small to be meant. */
export function cropRect(s, w, h) {
  const r = rectOf(s), x = Math.max(0, Math.round(r.x)), y = Math.max(0, Math.round(r.y));
  const c = { x, y, w: Math.min(w, Math.round(r.x + r.w)) - x, h: Math.min(h, Math.round(r.y + r.h)) - y };
  return c.w >= 8 && c.h >= 8 ? c : null;
}

/** Shift key: straight lines at 45 degree steps, and perfect squares and circles. */
export function constrain(type, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  if (LINES.has(type)) {
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy);
    return { x2: x1 + Math.cos(a) * len, y2: y1 + Math.sin(a) * len };
  }
  const d = Math.max(Math.abs(dx), Math.abs(dy));
  return { x2: x1 + (dx < 0 ? -d : d), y2: y1 + (dy < 0 ? -d : d) };
}

/** The filled outline of an arrow, thick at the head. */
export function arrowOutline(x1, y1, x2, y2, width) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux;
  const head = Math.min(len * 0.7, width * 4.5), wing = head * 0.55, body = Math.min(width / 2, wing * 0.6), bx = x2 - ux * head, by = y2 - uy * head;
  return [[x1 + nx * body * 0.5, y1 + ny * body * 0.5], [bx + nx * body, by + ny * body], [bx + nx * wing, by + ny * wing], [x2, y2],
    [bx - nx * wing, by - ny * wing], [bx - nx * body, by - ny * body], [x1 - nx * body * 0.5, y1 - ny * body * 0.5]];
}

export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
}

export function bounds(s, w, h) {
  if (s.pts) { const xs = s.pts.map(p => p[0]), ys = s.pts.map(p => p[1]), min = a => a.reduce((m, v) => Math.min(m, v)), max = a => a.reduce((m, v) => Math.max(m, v)); return { x: min(xs), y: min(ys), w: max(xs) - min(xs), h: max(ys) - min(ys) }; }
  if (s.type === 'text') return { x: s.x1, y: s.y1, w: s.tw, h: s.th };
  if (s.type === 'step') { const r = stepRadius(s.size, w, h); return { x: s.x1 - r, y: s.y1 - r, w: 2 * r, h: 2 * r }; }
  return rectOf(s);
}
export function stepRadius(size, w, h) { return textSize(size, w, h) * 0.85; }

/** Topmost shape under a point, or null. */
export function hit(shapes, px, py, tol, w, h) {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i], b = bounds(s, w, h), t = tol + strokeWidth(s.size, w, h) / 2;
    const near = px >= b.x - t && px <= b.x + b.w + t && py >= b.y - t && py <= b.y + b.h + t;
    if (!near) continue;
    if (LINES.has(s.type)) { if (distToSegment(px, py, s.x1, s.y1, s.x2, s.y2) <= t) return s; }
    else if (s.pts) { const wide = s.type === 'highlight' ? t * 3 : t; if (s.pts.some((p, k) => distToSegment(px, py, ...(s.pts[k - 1] ?? p), ...p) <= wide)) return s; }
    else if (s.type === 'box') { if (px < b.x + t || px > b.x + b.w - t || py < b.y + t || py > b.y + b.h - t) return s; }
    else if (s.type === 'ellipse') {
      const rx = b.w / 2 || 1, ry = b.h / 2 || 1, d = Math.hypot((px - b.x - rx) / rx, (py - b.y - ry) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= t) return s;
    } else return s;
  }
  return null;
}

/** The two points of a shape that can be dragged to resize it. */
export function handles(s) { return BOXES.has(s.type) || LINES.has(s.type) ? [['x1', 'y1'], ['x2', 'y2']] : []; }

export function moved(s, dx, dy) {
  return { ...s, x1: s.x1 + dx, y1: s.y1 + dy, x2: s.x2 + dx, y2: s.y2 + dy, ...(s.pts && { pts: s.pts.map(([x, y]) => [x + dx, y + dy]) }) };
}

export function nextStep(shapes) { return 1 + shapes.reduce((m, s) => (s.type === 'step' ? Math.max(m, s.n) : m), 0); }

/** Undo and redo. States are never changed in place, so keeping them is cheap. */
export function makeHistory(first) {
  let past = [], now = first, future = [];
  return {
    get now() { return now; }, get canUndo() { return past.length > 0; }, get canRedo() { return future.length > 0; },
    set(state) { past.push(now); if (past.length > 200) past.shift(); now = state; future = []; },
    undo() { if (past.length) { future.push(now); now = past.pop(); } return now; },
    redo() { if (future.length) { past.push(now); now = future.pop(); } return now; },
  };
}
