// Finds an answer sheet in a photo and reads its bubbles: ordinary picture processing (dark squares, straightening, measuring), no AI. No browser features, so it can be tested in Node.
import { SIZES, frame, decode } from './form.js';

/** Brightness of every dot, 0 to 255. */
export function grayOf(px, w, h) { const g = new Uint8Array(w * h); for (let i = 0, p = 0; i < g.length; i++, p += 4) g[i] = (px[p] * 77 + px[p + 1] * 150 + px[p + 2] * 29) >> 8; return g; }
/** A smaller copy, each dot the average of those it covers. */
export function shrink(g, w, h, most) {
  const k = Math.max(w, h) / most; if (k <= 1) return { g, w, h, k: 1 }; const W = Math.round(w / k), H = Math.round(h / k), out = new Uint8Array(W * H), xs = Array.from({ length: W + 1 }, (_, i) => Math.min(w, Math.round(i * w / W)));
  for (let y = 0; y < H; y++) { const a = Math.round(y * h / H), b = Math.max(a + 1, Math.round((y + 1) * h / H)); for (let x = 0; x < W; x++) { let s = 0; const l = xs[x], r = Math.max(l + 1, xs[x + 1]); for (let j = a; j < b; j++) for (let i = j * w + l, e = j * w + r; i < e; i++) s += g[i]; out[y * W + x] = s / ((b - a) * (r - l)); } } return { g: out, w: W, h: H, k: w / W };
}
/** Solid dark shapes that could be the corner squares, largest first: [{ x, y, a }]. */
export function squares(g, w, h, many = 16) {
  const R = Math.round(Math.max(w, h) / 18), sums = new Float64Array((w + 1) * (h + 1)), on = new Uint8Array(w * h), W = w + 1; for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; sums[(y + 1) * W + x + 1] = sums[y * W + x + 1] + s; } }
  for (let y = 0; y < h; y++) { const t = Math.max(0, y - R), b = Math.min(h, y + R + 1); for (let x = 0; x < w; x++) { const l = Math.max(0, x - R), r = Math.min(w, x + R + 1), mean = (sums[b * W + r] - sums[t * W + r] - sums[b * W + l] + sums[t * W + l]) / ((b - t) * (r - l)); on[y * w + x] = g[y * w + x] < mean * 0.68 - 2 ? 1 : 0; } }
  const least = Math.max(20, (Math.max(w, h) * 0.0085) ** 2), most = (Math.max(w, h) * 0.075) ** 2, stack = new Int32Array(w * h), out = [];
  for (let i = 0; i < on.length; i++) {
    if (on[i] !== 1) continue; let n = 0, a = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0; stack[n++] = i; on[i] = 2; const x0 = i % w, y0 = (i / w) | 0;
    while (n) { const p = stack[--n], x = p % w, y = (p / w) | 0, u = x - x0, v = y - y0; a++; sx += u; sy += v; xx += u * u; yy += v * v; xy += u * v; if (x && on[p - 1] === 1) { on[p - 1] = 2; stack[n++] = p - 1; } if (x < w - 1 && on[p + 1] === 1) { on[p + 1] = 2; stack[n++] = p + 1; } if (y && on[p - w] === 1) { on[p - w] = 2; stack[n++] = p - w; } if (y < h - 1 && on[p + w] === 1) { on[p + w] = 2; stack[n++] = p + w; } }
    if (a < least || a > most) continue; const mx = sx / a, my = sy / a, A = xx / a - mx * mx + 1 / 12, B = yy / a - my * my + 1 / 12, C = xy / a - mx * my, det = A * B - C * C, full = a / (12 * Math.sqrt(det)), mid = (A + B) / 2, far = Math.sqrt(((A - B) / 2) ** 2 + C * C);   // a solid square or its slanted picture has full = 1, whatever its angle
    if (full < 0.86 || full > 1.14 || (mid - far) / (mid + far) < 0.16) continue; out.push({ x: x0 + mx + 0.5, y: y0 + my + 0.5, a, full });
  }
  return out.sort((p, q) => q.a - p.a).slice(0, many);
}
/** Turns points of the sheet into points of the photo, from the four corner squares. */
export function mapping(from, to) {
  const m = []; for (let i = 0; i < 4; i++) { const [x, y] = from[i], [u, v] = to[i]; m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
  for (let i = 0; i < 8; i++) { let b = i; for (let r = i; r < 8; r++) if (Math.abs(m[r][i]) > Math.abs(m[b][i])) b = r; if (Math.abs(m[b][i]) < 1e-9) return null; [m[i], m[b]] = [m[b], m[i]]; for (let r = 0; r < 8; r++) if (r !== i) { const k = m[r][i] / m[i][i]; if (k) for (let c = i; c < 9; c++) m[r][c] -= k * m[i][c]; } }
  const s = m.map((r, i) => r[8] / r[i]); return (x, y) => { const z = s[6] * x + s[7] * y + 1; return [(s[0] * x + s[1] * y + s[2]) / z, (s[3] * x + s[4] * y + s[5]) / z]; };
}
const at = (g, w, h, x, y) => { x -= 0.5; y -= 0.5; x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x; y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y; const i = x | 0, j = y | 0, a = x - i, b = y - j, p = j * w + i; return (g[p] * (1 - a) + g[p + 1] * a) * (1 - b) + (g[p + w] * (1 - a) + g[p + w + 1] * a) * b; };
const quads = l => { const out = []; for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) for (let c = b + 1; c < l.length; c++) for (let d = c + 1; d < l.length; d++) { if (l[a].a > l[d].a * 5) continue; const p = [l[a], l[b], l[c], l[d]], mx = (p[0].x + p[1].x + p[2].x + p[3].x) / 4, my = (p[0].y + p[1].y + p[2].y + p[3].y) / 4; p.sort((u, v) => Math.atan2(u.y - my, u.x - mx) - Math.atan2(v.y - my, v.x - mx)); let ok = true, low = Infinity, high = 0; for (let i = 0; i < 4 && ok; i++) { const u = p[i], v = p[(i + 1) % 4], q = p[(i + 2) % 4], turn = (v.x - u.x) * (q.y - v.y) - (v.y - u.y) * (q.x - v.x), side = Math.hypot(v.x - u.x, v.y - u.y); if (turn <= 0) ok = false; low = Math.min(low, side); high = Math.max(high, side); } if (!ok || low < high * 0.3) continue; const s = Math.sqrt((l[a].a + l[d].a) / 2); if (low < s * 8 || low > s * 60) continue; out.push(p); } return out; };
const FRAMES = SIZES.flatMap(size => [false, true].map(letter => { const f = frame(size, letter), [a, b, c] = f.marks; return { size, letter, ...f, part: f.side ** 2 / ((b[0] - a[0]) * (c[1] - b[1])) }; })), CURLS = [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12];
/** Finds sheets in a picture, however it is turned. good(code): is this one we know? Returns [{ code, map }], map: a point of the sheet -> a point of the picture. */
export function find(g, w, h, { most = 1200, all = false, good = () => true } = {}) {
  const s = shrink(g, w, h, most), found = [], used = new Set(), size = q => { let a = 0; for (let i = 0; i < 4; i++) a += q[i].x * q[(i + 1) % 4].y - q[(i + 1) % 4].x * q[i].y; return Math.abs(a / 2); };
  const list = quads(squares(s.g, s.w, s.h, all ? 24 : 16)).map(q => { const a = q.reduce((n, x) => n + x.a, 0), part = a / 4 / size(q); return { q, a, fits: FRAMES.filter(f => part > f.part * 0.55 && part < f.part * 1.7) }; }).filter(x => x.fits.length).sort((x, y) => y.a - x.a);
  const hits = []; for (const curl of [...CURLS, null]) {                                                          // paper that is not quite flat lifts or lowers the code between the squares
    if (curl != null) for (const { q: quad, fits } of list) {
      if (quad.some(p => used.has(p))) continue;
      search: for (let turn = 0; turn < 4; turn++) { const own = [0, 1, 2, 3].map(i => quad[(i + turn) % 4]); const pts = own.map(p => [p.x, p.y]); for (const f of fits) {
        const m = mapping(f.marks, pts); if (!m) continue; const v = f.cells.map(([x, y]) => { const up = curl * Math.sin(Math.PI * x / f.w); let t = 0; for (const [i, j] of [[0, 0], [-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6]]) { const [c, d] = m(x + i, y + j + up); t += at(s.g, s.w, s.h, c, d); } return t / 5; }), low = Math.min(...v), high = Math.max(...v); if (high - low < 28 || v.filter(x => Math.abs((x - low) / (high - low) - 0.5) < 0.1).length > 7) continue; const code = decode(v.map(x => (x < (low + high) / 2 ? 1 : 0)));
        if (!code || code.size !== f.size || code.letter !== f.letter || !good(code) || !cornersFit(s, f, m, (low + high) / 2)) continue; hits.push({ code, own, f, curl, off: misfit(f, m, own) + 4 * v.reduce((n, x) => n + Math.min(x - low, high - x), 0) / v.length / (high - low) }); break search;
      } }
    }
    // squares of the next sheet on a page that was not cut, or a filled bubble, can seem to fit too: take the ones that fit best, and of two sheets' lower squares the nearer ones
    for (const x of hits) if (!x.far && x.curl === curl && hits.some(y => y.curl === curl && y.own[0] === x.own[0] && y.own[1] === x.own[1] && y.own[2] !== x.own[2] && y.own[3] !== x.own[3] && size(y.own) < size(x.own) && y.off < x.off + 0.25)) { x.far = true; x.off += 0.4; }
    const enough = !all && CURLS.indexOf(curl) >= 2;                                      // one sheet was wanted and something fits: no need to try every curl
    for (const x of hits.sort((p, q) => p.off - q.off)) { if (x.off > (curl == null || enough ? 2.4 : 1) || x.own.some(p => used.has(p))) continue; const real = x.own.map(p => centre(g, w, h, p.x * s.k, p.y * s.k, Math.sqrt(p.a) * s.k)); found.push({ code: x.code, map: mapping(x.f.marks, real), corners: real, curl: x.curl, off: x.off }); for (const p of x.own) used.add(p); if (!all) return found; }
    if (used.size && list.every(x => x.q.some(p => used.has(p)))) break;
  }
  return found;
}
const EIGHT = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
/** Is there really a square in every corner, dark up to its edges and white around it? A filled bubble nearby must not be taken for one. */
const cornersFit = (s, f, m, cut) => f.marks.every(([x, y]) => { let n = 0; for (const [i, j] of EIGHT) { const p = m(x + i * f.side * 0.36, y + j * f.side * 0.36), q = m(x + i * f.side * 0.72, y + j * f.side * 0.72), a = at(s.g, s.w, s.h, ...p), b = at(s.g, s.w, s.h, ...q); n += (a < b * 0.72 ? 1 : 0) + (a < cut * 1.25 ? 1 : 0); } return n >= 13; });
/** How far the corners are from the size a square would have there, and from being square (0: exactly right). */
const misfit = (f, m, own) => own.reduce((n, p, i) => { const [x, y] = f.marks[i], h = f.side / 2, a = m(x - h, y), b = m(x + h, y), c = m(x, y - h), d = m(x, y + h), area = Math.abs((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])); return n + Math.abs(Math.log(area / p.a)) + 3 * Math.abs(p.full - 1); }, 0);
/** The middle of a corner square, measured again in the full picture. */
function centre(g, w, h, x, y, side) { const R = Math.ceil(side * 0.95), x0 = Math.max(0, Math.round(x - R)), x1 = Math.min(w - 1, Math.round(x + R)), y0 = Math.max(0, Math.round(y - R)), y1 = Math.min(h - 1, Math.round(y + R)); let low = 255, high = 0; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const v = g[j * w + i]; if (v < low) low = v; if (v > high) high = v; } const cut = (low + high) / 2; let n = 0, a = 0, b = 0; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (g[j * w + i] < cut) { n++; a += i + 0.5; b += j + 0.5; } return n && Math.hypot(a / n - x, b / n - y) < side * 0.4 ? [a / n, b / n] : [x, y]; }

/** The sheet lying flat, k dots to a point, with even white paper (shadows divided out): { g, w, h, k }. */
export function flat(g, w, h, map, sheet, k) {
  const W = Math.round(sheet.w * k), H = Math.round(sheet.h * k), out = new Uint8Array(W * H), step = 8; const grid = []; for (let y = 0; y <= Math.ceil(H / step); y++) { const row = []; for (let x = 0; x <= Math.ceil(W / step); x++) row.push(map(x * step / k, y * step / k)); grid.push(row); }
  for (let y = 0; y < H; y++) { const j = (y / step) | 0, b = (y + 0.5) / step - j; for (let x = 0; x < W; x++) { const i = (x / step) | 0, a = (x + 0.5) / step - i, p = grid[j][i], q = grid[j][i + 1], r = grid[j + 1][i], s = grid[j + 1][i + 1]; out[y * W + x] = at(g, w, h, (p[0] * (1 - a) + q[0] * a) * (1 - b) + (r[0] * (1 - a) + s[0] * a) * b, (p[1] * (1 - a) + q[1] * a) * (1 - b) + (r[1] * (1 - a) + s[1] * a) * b); } }
  const T = Math.round(14 * k), cw = Math.ceil(W / T), ch = Math.ceil(H / T), light = new Float32Array(cw * ch), hist = new Uint32Array(256);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { hist.fill(0); let n = 0; for (let y = Math.max(0, (j - 1) * T); y < Math.min(H, (j + 2) * T); y += 2) for (let x = Math.max(0, (i - 1) * T); x < Math.min(W, (i + 2) * T); x += 2) { hist[out[y * W + x]]++; n++; } let c = 0, v = 255; for (; v > 0; v--) { c += hist[v]; if (c > n * 0.22) break; } light[j * cw + i] = Math.max(24, v); }
  for (let y = 0; y < H; y++) { const fy = Math.max(0, Math.min(ch - 1.001, (y + 0.5) / T - 0.5)), j = fy | 0, b = fy - j, j2 = Math.min(ch - 1, j + 1); for (let x = 0; x < W; x++) { const fx = Math.max(0, Math.min(cw - 1.001, (x + 0.5) / T - 0.5)), i = fx | 0, a = fx - i, i2 = Math.min(cw - 1, i + 1), l = (light[j * cw + i] * (1 - a) + light[j * cw + i2] * a) * (1 - b) + (light[j2 * cw + i] * (1 - a) + light[j2 * cw + i2] * a) * b, v = out[y * W + x] * 250 / l; out[y * W + x] = v > 255 ? 255 : v; } }
  return { g: out, w: W, h: H, k };
}

const RING = Array.from({ length: 20 }, (_, i) => [Math.cos(i * Math.PI / 10), Math.sin(i * Math.PI / 10)]), DISC = (() => { const l = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) l.push([x / 4.3 * 0.72, y / 4.3 * 0.72]); return l; })();
/** Moves each block of bubbles to where its printed rings really are, because paper bends. Works from the corners inwards. Returns [dx, dy] in points per block, and how clear the rings were. */
function settle(f, blocks, corners, curl) {
  const { g, w, h, k } = f, score = (b, dx, dy) => { let s = 0; for (const [x, y] of b.dots) { const cx = (x + dx) * k, cy = (y + dy) * k, r = b.r * k, o = (b.r + (b.p / 2 - b.r) * 0.75) * k; for (const [c, d] of RING) s += at(g, w, h, cx + c * o, cy + d * o) - at(g, w, h, cx + c * r, cy + d * r); } return s / b.dots.length / RING.length; };
  const todo = blocks.map(b => { const x = b.dots.reduce((n, d) => n + d[0], 0) / b.dots.length, y = b.dots.reduce((n, d) => n + d[1], 0) / b.dots.length; return { b, x, y, near: Math.min(...corners.map(c => Math.hypot(c[0] - x, c[1] - y))) }; }).sort((a, b) => a.near - b.near), done = corners.map(c => ({ x: c[0], y: c[1], dx: 0, dy: 0 })); if (curl) done.push({ x: (corners[0][0] + corners[1][0]) / 2, y: corners[0][1], dx: 0, dy: curl });
  const place = t => {
    let n = 0, gx = 0, gy = 0; for (const d of done) { const s = 1 / (Math.hypot(d.x - t.x, d.y - t.y) + 6) ** 2; n += s; gx += d.dx * s; gy += d.dy * s; } gx /= n; gy /= n; const reach = t.b.p * 0.42, step = Math.max(0.5, t.b.r * 0.22); let best = [-Infinity, gx, gy];
    for (let y = -reach; y <= reach + 0.01; y += step) for (let x = -reach; x <= reach + 0.01; x += step) { const s = score(t.b, gx + x, gy + y) - (x * x + y * y) / reach / reach * 2.5; if (s > best[0]) best = [s, gx + x, gy + y]; }
    for (let fine = step / 2; fine > 0.12; fine /= 2) { const [, cx, cy] = best; for (const y of [-fine, 0, fine]) for (const x of [-fine, 0, fine]) { const s = score(t.b, cx + x, cy + y); if (s > best[0] || (x === 0 && y === 0)) best = [Math.max(s, x || y ? -Infinity : s), cx + x, cy + y]; } }
    t.b.dx = best[1]; t.b.dy = best[2]; t.b.clear = score(t.b, best[1], best[2]); t.b.at = { x: t.x, y: t.y, dx: best[1], dy: best[2] }; return t.b.clear;
  };
  const usual = []; let odd = []; for (const t of todo) { const c = place(t); usual.push(c); if (c > 0.55 * middle(usual)) done.push(t.b.at); else odd.push(t); }
  for (let again = 0; again < 2 && odd.length; again++) odd = odd.filter(t => { if (place(t) <= 0.55 * middle(usual)) return true; done.push(t.b.at); return false; });       // these now know where their neighbours ended up
}
const middle = (l, part = 0.5) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * part))] ?? 0; };
/** Reads the bubbles of a flat sheet. Returns { a: chosen choices per question as bits (1 = A, 2 = B, 4 = C), doubt: [question numbers to look at], number: digits ('?' where unclear), clear: how sharp the picture is, spots: where the bubbles are, rel: how dark each one is }. */
export function read(f, sheet, curl = 0) {
  const { g, w, h, k } = f, blocks = []; for (let c = 0; c < sheet.cols; c++) for (let r = 0; r < sheet.rows; r += 5) { const qs = []; for (let i = r; i < Math.min(r + 5, sheet.rows); i++) { const n = c * sheet.rows + i; if (n < sheet.q.length) qs.push(n); } if (qs.length) blocks.push({ qs, dots: qs.flatMap(n => sheet.q[n]), r: sheet.r, p: sheet.p }); }
  for (let v = 0; v < 10 && sheet.digits; v += 5) blocks.push({ d: v, dots: sheet.d.flatMap(c => c.slice(v, v + 5)), r: sheet.dr, p: sheet.dp }); settle(f, blocks, sheet.marks, curl);
  const ink = (x, y, r) => { let s = 0; for (const [a, b] of DISC) s += at(g, w, h, (x + a * r) * k, (y + b * r) * k); return 1 - s / DISC.length / 250; }, spots = sheet.q.map(() => []), raw = sheet.q.map(() => []), nums = sheet.d.map(() => []);
  for (const b of blocks) { if (b.qs) for (const n of b.qs) for (const [i, [x, y]] of sheet.q[n].entries()) { spots[n][i] = [x + b.dx, y + b.dy]; raw[n][i] = ink(x + b.dx, y + b.dy, sheet.r); } else for (const [c, col] of sheet.d.entries()) for (let v = b.d; v < b.d + 5; v++) nums[c][v] = ink(col[v][0] + b.dx, col[v][1] + b.dy, sheet.dr); }
  const base = middle(raw.map(r => Math.min(...r)), 0.5), tops = raw.map(r => Math.max(...r)).filter(v => v > base + 0.14), strong = Math.max(base + 0.3, tops.length > 2 ? middle(tops, 0.4) : base + 0.42), rel = raw.map(r => r.map(v => (v - base) / (strong - base))), doubt = [];
  const a = rel.map((r, n) => { const sure = r.map(v => v > 0.52), maybe = r.map(v => v > 0.27), many = sure.filter(Boolean).length, some = maybe.filter(Boolean).length, top = Math.max(...r); if (many) { if (many > 1 || r.some((v, i) => !sure[i] && v > 0.36)) doubt.push(n); return r.reduce((s, _, i) => s | (sure[i] ? 1 << i : 0), 0); } if (some) { doubt.push(n); return some === 1 ? 1 << r.indexOf(top) : 0; } if (top > 0.2) doubt.push(n); return 0; });
  const low = nums.length ? middle(nums.flat(), 0.4) : 0, number = nums.map(c => { const l = c.map(v => (v - low) / (strong - low)), hit = l.flatMap((v, i) => (v > 0.42 ? [i] : [])); return hit.length === 1 ? String(hit[0]) : hit.length ? '?' : '_'; }).join('');
  return { a, doubt, number, clear: Math.min(...blocks.map(b => b.clear)), spots, rel, blocks: blocks.map(b => ({ x: b.dots[0][0], y: b.dots[0][1], dx: b.dx, dy: b.dy, clear: b.clear })) };
}
