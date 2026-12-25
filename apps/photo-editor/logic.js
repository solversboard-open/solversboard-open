// An edited photo as plain data (a "recipe"): the photo itself never changes. No browser features, so it can be tested in Node.
// Places are fractions of the frame: the photo after turning and straightening, before cropping. So text stays on the same spot of the photo when it is cropped later.
export const MOST = 60;
export const SLIDERS = ['bright', 'contrast', 'high', 'shadow', 'white', 'black', 'warm', 'tint', 'sat', 'vib', 'clear', 'sharp', 'vig', 'fade'];
export const ONE_WAY = ['sharp', 'vig', 'fade'];
export const RATIOS = { free: 0, same: -1, '1:1': 1, '4:5': 4 / 5, '3:4': 3 / 4, '2:3': 2 / 3, '9:16': 9 / 16, '5:4': 5 / 4, '4:3': 4 / 3, '3:2': 3 / 2, '16:9': 16 / 9, id: 35 / 45 };
export const POS = ['tl', 'tr', 'bl', 'br', 'b'];
export const FORMATS = ['d.m.y', 'd/m/y', 'm/d/y', 'y-m-d', 'd mon y', 'mon d, y', "'yy m d"];
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), one = (v, list, d) => (list.includes(v) ? v : d), color = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d), str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

export const newStamp = () => ({ on: false, from: 'taken', own: '', fmt: 'd.m.y', time: false, text: '', pos: 'br', size: 4, style: 'film', color: '#ff9a3c' });
export const fresh = () => ({ turn: 0, flip: false, tilt: 0, crop: { x: 0, y: 0, w: 1, h: 1 }, ratio: 'free', tone: Object.fromEntries(SLIDERS.map(k => [k, 0])), look: '', much: 100, items: [], fixes: [], stamp: newStamp() });
export const KINDS = ['text', 'pic', 'pen', 'mark', 'arrow', 'line', 'box', 'oval', 'cover'];
export const LINES = ['arrow', 'line', 'box', 'oval', 'cover'];
export const newItem = (k, id, more = {}) => ({ id, k, ...(k === 'text' ? { x: 0.5, y: 0.5, s: 0.06, a: 0, txt: '', font: 'sans', bold: true, color: '#ffffff', back: 'outline', op: 100, tile: false } : k === 'pic' ? { x: 0.5, y: 0.5, s: 0.25, a: 0, pic: '', ar: 1, op: 100, tile: false } : k === 'pen' || k === 'mark' ? { pts: [], color: k === 'mark' ? '#ffe600' : '#e11d48', t: k === 'mark' ? 0.03 : 0.007 } : k === 'cover' ? { x1: 0.4, y1: 0.4, x2: 0.6, y2: 0.6, round: false, fx: 'pixel', color: '#000000' } : { x1: 0.35, y1: 0.35, x2: 0.65, y2: 0.65, color: '#e11d48', t: 0.007 }), ...more });
export const FONTS = { sans: 'system-ui, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif', serif: 'Georgia, "Noto Serif", "Times New Roman", serif', hand: '"Segoe Script", "Bradley Hand", "Dancing Script", cursive', mono: '"Courier New", "Roboto Mono", monospace', wide: 'Impact, "Arial Black", "Roboto Condensed", sans-serif' };

/** Only what the app understands, whatever was saved. */
export function clean(r) {
  const n = fresh(); if (!r || typeof r !== 'object') return n; n.turn = one(r.turn, [0, 1, 2, 3], 0); n.flip = !!r.flip; n.tilt = num(r.tilt, -45, 45, 0); n.ratio = r.ratio in RATIOS ? r.ratio : 'free'; const c = r.crop ?? {}, w = num(c.w, 0.01, 1, 1), h = num(c.h, 0.01, 1, 1); n.crop = { w, h, x: num(c.x, 0, 1 - w, 0), y: num(c.y, 0, 1 - h, 0) };
  for (const k of SLIDERS) n.tone[k] = Math.round(num(r.tone?.[k], ONE_WAY.includes(k) ? 0 : -100, 100, 0)); n.look = str(r.look, 20); n.much = num(r.much, 0, 100, 100);
  const seen = new Set(); for (const i of Array.isArray(r.items) ? r.items : []) { if (!i || !KINDS.includes(i.k) || typeof i.id !== 'string' || seen.has(i.id)) continue; seen.add(i.id); const d = newItem(i.k, i.id), o = { ...d }; for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) if (k in d) o[k] = num(i[k], -0.5, 1.5, d[k]); if ('s' in d) o.s = num(i.s, 0.005, 3, d.s); if ('a' in d) o.a = num(i.a, -360, 360, 0); if ('t' in d) o.t = num(i.t, 0.0005, 0.3, d.t); if ('op' in d) o.op = num(i.op, 5, 100, 100); if ('color' in d) o.color = color(i.color, d.color); if ('tile' in d) o.tile = !!i.tile; if (i.k === 'text') Object.assign(o, { txt: str(i.txt, 500), font: i.font in FONTS ? i.font : 'sans', bold: !!i.bold, back: one(i.back, ['none', 'outline', 'shadow', 'box'], 'outline') }); if (i.k === 'pic') Object.assign(o, { pic: str(i.pic, 40), ar: num(i.ar, 0.02, 50, 1) }); if (i.k === 'cover') Object.assign(o, { round: !!i.round, fx: one(i.fx, ['pixel', 'blur', 'solid'], 'pixel') }); if ('pts' in d) { o.pts = points(i.pts); if (!o.pts.length) continue; } if (i.copied) o.copied = true; n.items.push(o); }
  for (const f of Array.isArray(r.fixes) ? r.fixes : []) { const pts = points(f?.pts); if (pts.length) n.fixes.push({ k: f.k === 'eye' ? 'eye' : 'spot', pts, r: num(f.r, 0.001, 0.2, 0.01), dx: num(f.dx, -1, 1, 0), dy: num(f.dy, -1, 1, 0) }); }
  const s = r.stamp ?? {}, d = n.stamp; n.stamp = { on: !!s.on, from: one(s.from, ['taken', 'own', 'none'], 'taken'), own: /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(s.own) ? s.own : '', fmt: one(s.fmt, FORMATS, d.fmt), time: !!s.time, text: str(s.text, 80), pos: one(s.pos, POS, 'br'), size: num(s.size, 1, 15, 4), style: one(s.style, ['film', 'plain', 'box'], 'film'), color: color(s.color, d.color) }; return n;
}
const points = l => (Array.isArray(l) ? l : []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).slice(0, 3000).map(p => [p[0], p[1]]);

/* ---------- turning, straightening and cropping ---------- */
/** Size of the frame in dots of the photo, and how much the photo must grow so that a tilted photo leaves no empty corners. */
export function frameOf(r, w, h) { const W = r.turn % 2 ? h : w, H = r.turn % 2 ? w : h, a = Math.abs(r.tilt) * Math.PI / 180; return { W, H, z: Math.cos(a) + Math.sin(a) * Math.max(W / H, H / W) }; }
/** [a, b, c, d, e, f] as a canvas wants it: from dots of the photo to dots of the frame. */
export function toFrame(r, w, h) { const { W, H, z } = frameOf(r, w, h), q = [[1, 0], [0, 1], [-1, 0], [0, -1]][r.turn], t = r.tilt * Math.PI / 180, f = r.flip ? -1 : 1, c = Math.cos(t) * z, s = Math.sin(t) * z; const a1 = q[0] * f, b1 = q[1], c1 = -q[1] * f, d1 = q[0], a = c * a1 - s * b1, b = s * a1 + c * b1, C = c * c1 - s * d1, d = s * c1 + c * d1; return [a, b, C, d, W / 2 - a * w / 2 - C * h / 2, H / 2 - b * w / 2 - d * h / 2]; }
export const through = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export function inverse([a, b, c, d, e, f]) { const k = 1 / (a * d - b * c); return [d * k, -b * k, -c * k, a * k, (c * f - d * e) * k, (b * e - a * f) * k]; }
/** Size of the finished picture in dots, without making the photo larger than it is. */
export function outSize(r, w, h, crop = r.crop) { const { W, H, z } = frameOf(r, w, h); return [Math.max(1, Math.round(crop.w * W / z)), Math.max(1, Math.round(crop.h * H / z))]; }
const each = (r, f, spin) => { for (const i of r.items) { if ('x1' in i) { const a = f(i.x1, i.y1), b = f(i.x2, i.y2); Object.assign(i, { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }); } else if (i.pts) i.pts = i.pts.map(p => f(...p)); else { [i.x, i.y] = f(i.x, i.y); i.a = spin(i.a); } } const c = r.crop, a = f(c.x, c.y), b = f(c.x + c.w, c.y + c.h); r.crop = { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) }; return r; };
const round360 = a => ((a + 180) % 360 + 360) % 360 - 180;
/** A quarter turn to the right as seen, with everything on the photo. */
export function turn(r) { r.turn = (r.turn + (r.flip ? 3 : 1)) % 4; const k = Object.entries(RATIOS).find(([, v]) => v > 0 && Math.abs(v - 1 / RATIOS[r.ratio]) < 1e-6)?.[0]; if (RATIOS[r.ratio] > 0) r.ratio = k ?? 'free'; return each(r, (x, y) => [1 - y, x], a => round360(a + 90)); }
export function flip(r) { r.flip = !r.flip; r.tilt = -r.tilt || 0; return each(r, (x, y) => [1 - x, y], a => round360(-a)); }
/** The largest part with this shape (width : height in dots), around the middle of the present one. */
export function shaped(crop, ratio, W, H) { const k = ratio * H / W; let w = 1, h = w / k; if (h > 1) { h = 1; w = k; } const cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2; return { w, h, x: Math.min(1 - w, Math.max(0, cx - w / 2)), y: Math.min(1 - h, Math.max(0, cy - h / 2)) }; }
export const ratioOf = (r, W, H) => (r.ratio === 'same' ? W / H : RATIOS[r.ratio] || 0);
/** Moves a corner or side ('nw', 'e', ...) or everything ('move') by dx, dy; k: the shape to keep in fractions of the frame, or 0. */
export function pull(c, grip, dx, dy, k = 0, least = 0.02) {
  if (grip === 'move') return { ...c, x: Math.min(1 - c.w, Math.max(0, c.x + dx)), y: Math.min(1 - c.h, Math.max(0, c.y + dy)) };
  let l = c.x, t = c.y, r = c.x + c.w, b = c.y + c.h; const L = grip.includes('w'), T = grip.includes('n'), R = grip.includes('e'), B = grip.includes('s'); if (L) l = Math.min(r - least, Math.max(0, l + dx)); if (R) r = Math.max(l + least, Math.min(1, r + dx)); if (T) t = Math.min(b - least, Math.max(0, t + dy)); if (B) b = Math.max(t + least, Math.min(1, b + dy));
  if (k) { let w = r - l, h = b - t; if (!L && !R) w = h * k; else if (!T && !B) h = w / k; else if (w / h > k) w = h * k; else h = w / k; const cx = (l + r) / 2, cy = (t + b) / 2, roomW = L ? r : R ? 1 - l : 2 * Math.min(cx, 1 - cx), roomH = T ? b : B ? 1 - t : 2 * Math.min(cy, 1 - cy), f = Math.min(1, roomW / w, roomH / h); w *= f; h *= f; if (L) l = r - w; else if (R) r = l + w; else { l = cx - w / 2; r = cx + w / 2; } if (T) t = b - h; else if (B) b = t + h; else { t = cy - h / 2; b = cy + h / 2; } }
  return { x: Math.max(0, l), y: Math.max(0, t), w: Math.min(1, r - l), h: Math.min(1, b - t) };
}

/* ---------- things on the photo ---------- */
/** Moves an item by a part of the frame. */
export function shift(i, dx, dy) { if ('x1' in i) { i.x1 += dx; i.x2 += dx; i.y1 += dy; i.y2 += dy; } else if (i.pts) i.pts = i.pts.map(p => [p[0] + dx, p[1] + dy]); else { i.x = Math.min(1.2, Math.max(-0.2, i.x + dx)); i.y = Math.min(1.2, Math.max(-0.2, i.y + dy)); } return i; }
const near = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, f = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - dx * f, py - ay - dy * f); };
/** Is this place on the item? W, H: the frame in dots, slack: how far beside it still counts, box(i): { w, h } of texts and pictures in dots. */
export function touches(i, x, y, W, H, slack, box) {
  const X = x * W, Y = y * H, L = Math.max(W, H); if (i.pts) { const r = i.t * L / 2 + slack; return i.pts.some((p, n) => { const q = i.pts[Math.max(0, n - 1)]; return near(X, Y, q[0] * W, q[1] * H, p[0] * W, p[1] * H) <= r; }); }
  if ('x1' in i) { const a = [i.x1 * W, i.y1 * H], b = [i.x2 * W, i.y2 * H]; if (i.k === 'line' || i.k === 'arrow') return near(X, Y, ...a, ...b) <= i.t * L / 2 + slack; const l = Math.min(a[0], b[0]) - slack, r = Math.max(a[0], b[0]) + slack, t = Math.min(a[1], b[1]) - slack, d = Math.max(a[1], b[1]) + slack; if (X < l || X > r || Y < t || Y > d) return false; if (i.k === 'cover') return true; const e = i.t * L / 2 + slack * 2; return i.k === 'box' ? X < l + e || X > r - e || Y < t + e || Y > d - e : (() => { const u = (X - (l + r) / 2) / ((r - l) / 2), v = (Y - (t + d) / 2) / ((d - t) / 2), q = Math.hypot(u, v); return q <= 1 && q >= 1 - 2 * e / Math.min(r - l, d - t); })(); }
  const b = box(i), a = -i.a * Math.PI / 180, dx = X - i.x * W, dy = Y - i.y * H; return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= b.w / 2 + slack && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= b.h / 2 + slack;
}
export function topAt(items, ...where) { for (let n = items.length - 1; n >= 0; n--) if (touches(items[n], ...where)) return items[n]; return null; }
/** Leaves out points that hardly change a drawn line. */
export function thin(pts, least) { if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length), todo = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1; while (todo.length) { const [a, b] = todo.pop(); let far = 0, at = -1; for (let i = a + 1; i < b; i++) { const d = near(...pts[i], ...pts[a], ...pts[b]); if (d > far) { far = d; at = i; } } if (far > least) { keep[at] = 1; todo.push([a, at], [at, b]); } } return pts.filter((_, i) => keep[i]); }

/* ---------- date and time ---------- */
const two = n => String(n).padStart(2, '0'), MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** when: "2026-03-15T14:25" (the time may be missing). */
export function dateText(when, fmt, time) { const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d:\d\d))?/.exec(when ?? ''); if (!m) return ''; const [, y, mo, d, hm] = m, s = { 'd.m.y': `${d}.${mo}.${y}`, 'd/m/y': `${d}/${mo}/${y}`, 'm/d/y': `${mo}/${d}/${y}`, 'y-m-d': `${y}-${mo}-${d}`, 'd mon y': `${+d} ${MONTHS[mo - 1]} ${y}`, 'mon d, y': `${MONTHS[mo - 1]} ${+d}, ${y}`, "'yy m d": `'${y.slice(2)} ${+mo} ${+d}` }[fmt]; return s + (time && hm ? '  ' + hm : ''); }
const real = (y, m, d) => y >= 1980 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
/** A date inside a file name, such as IMG_20260315_142530.jpg or "2026-03-15 at 14.25". */
export function dateInName(name) { const m = /(?<!\d)((?:19|20)\d\d)[-_.]?(\d\d)[-_.]?(\d\d)(?!\d)(?:(?:[ _.T-]| at )(\d\d)[-_.:h]?(\d\d)(?:[-_.:]?\d\d)?(?:\d{3})?(?!\d))?/.exec(name); if (!m || !real(+m[1], +m[2], +m[3])) return ''; return `${m[1]}-${m[2]}-${m[3]}` + (m[4] && +m[4] < 24 && +m[5] < 60 ? `T${m[4]}:${m[5]}` : ''); }
export const localTime = ms => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`; };
export function stampText(s, taken) { return [s.from === 'none' ? '' : dateText(s.from === 'own' ? s.own : taken, s.fmt, s.time), s.text.trim()].filter(Boolean).join('  '); }

/* ---------- the same for other photos ---------- */
/** Copies parts of one recipe to another photo. what: { tone, stamp, words, shape }; size: [w, h] of the other photo. */
export function copyTo(from, to, what, [w, h], newId) { const n = structuredClone(to); if (what.tone) { n.tone = { ...from.tone }; n.look = from.look; n.much = from.much; } if (what.stamp) n.stamp = { ...from.stamp }; if (what.shape && RATIOS[from.ratio] > 0) { const f = frameOf(n, w, h); n.ratio = from.ratio; n.crop = shaped({ x: 0, y: 0, w: 1, h: 1 }, RATIOS[from.ratio], f.W, f.H); } if (what.words) { const c = from.crop, d = n.crop; n.items = n.items.filter(i => !i.copied).concat(from.items.filter(i => i.k === 'text' || i.k === 'pic').map(i => ({ ...i, id: newId(), copied: true, x: d.x + (i.x - c.x) / c.w * d.w, y: d.y + (i.y - c.y) / c.h * d.h, s: i.s * Math.max(d.w, d.h) / Math.max(c.w, c.h) }))); } return n; }

/* ---------- saving ---------- */
export const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export function names(list, tag) { const used = new Set(); return list.map(({ name, ext }) => { const base = name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 90) || 'photo'; let n = `${base} ${tag}.${ext}`; for (let k = 2; used.has(n.toLowerCase()); k++) n = `${base} ${tag} ${k}.${ext}`; used.add(n.toLowerCase()); return n; }); }
/** Size with this longest side (0: as it is), never larger than the picture and never more dots than allowed. */
export function limited(w, h, side, most) { let k = side ? Math.min(1, side / Math.max(w, h)) : 1; k = Math.min(k, Math.sqrt(most / (w * h))); return k >= 1 ? [w, h] : [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; }
