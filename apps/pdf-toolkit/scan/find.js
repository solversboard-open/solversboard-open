// Finds the sheet of paper in a photo: edges, then straight lines (Hough), then the best four-sided shape. No AI and no browser features, so it can be tested in Node.
const TURN = Math.PI / 180;

/** Averages blocks of k x k pixels into three soft colour planes. */
function planes(px, w, h, k) {
  const W = Math.floor(w / k), H = Math.floor(h / k), out = [0, 1, 2].map(() => new Float32Array(W * H)), n = k * k;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0; for (let j = 0; j < k; j++) { let i = ((y * k + j) * w + x * k) * 4; for (let q = 0; q < k; q++, i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } } const o = y * W + x; out[0][o] = r / n; out[1][o] = g / n; out[2][o] = b / n; }
  return { W, H, c: out.map(p => soften(soften(p, W, H), W, H)) };
}
function soften(p, w, h) {
  const a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (p[x ? i - 1 : i] + 2 * p[i] + p[x < w - 1 ? i + 1 : i]) / 4; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[y ? i - w : i] + 2 * a[i] + a[y < h - 1 ? i + w : i]) / 4; }
  return b;
}
/** Strength and direction of edges, using whichever colour shows the edge best. Directions point to the lighter side. */
function edges({ W, H, c }) {
  const gx = new Float32Array(W * H), gy = new Float32Array(W * H), mag = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; let best = -1; for (const p of c) { const a = p[i - W - 1], b = p[i - W], d = p[i - W + 1], e = p[i - 1], f = p[i + 1], g = p[i + W - 1], q = p[i + W], r = p[i + W + 1], u = d + 2 * f + r - a - 2 * e - g, v = g + 2 * q + r - a - 2 * b - d, m = u * u + v * v; if (m > best) { best = m; gx[i] = u; gy[i] = v; } } mag[i] = Math.sqrt(best);
  }
  return { gx, gy, mag };
}
const meet = (a, b) => { const d = a.nx * b.ny - a.ny * b.nx; return Math.abs(d) < 1e-6 ? null : [(a.rho * b.ny - b.rho * a.ny) / d, (a.nx * b.rho - b.nx * a.rho) / d]; };

/** Corners of the page in a photo: { corners: [top left, top right, bottom right, bottom left], sure: 0 to 1 }, or null. Works best on a photo about 900 pixels large. */
export function findPage(px, w, h, { lines: most = 26 } = {}) {
  const k = Math.max(1, Math.round(Math.max(w, h) / 300)), small = planes(px, w, h, k), { W, H } = small, { gx, gy, mag } = edges(small), cx = W / 2, cy = H / 2, D = Math.ceil(Math.hypot(W, H) / 2) + 2;
  // only the crest of each edge, above a level that follows the photo
  const sorted = Float32Array.from(mag).sort(), level = Math.max(10, Math.min(60, sorted[Math.floor(sorted.length * 0.86)])), pts = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x, m = mag[i]; if (m < level) continue; const ux = gx[i] / m, uy = gy[i] / m, dx = Math.abs(ux) > 0.4 ? Math.sign(ux) : 0, dy = Math.abs(uy) > 0.4 ? Math.sign(uy) : 0; if (m >= mag[i + dy * W + dx] && m > mag[i - dy * W - dx]) pts.push([x + 0.5 - cx, y + 0.5 - cy, ux, uy, Math.min(1, m / (level * 4))]); }
  const R = 2 * D + 1, votes = new Float32Array(180 * R), cos = Array.from({ length: 180 }, (_, a) => Math.cos(a * TURN)), sin = Array.from({ length: 180 }, (_, a) => Math.sin(a * TURN));
  for (const [x, y, ux, uy, s] of pts) { const a = Math.round(Math.atan2(uy, ux) / TURN); for (let d = -4; d <= 4; d++) { const t = (((a + d) % 180) + 180) % 180, r = x * cos[t] + y * sin[t] + D, f = Math.floor(r), v = 0.5 + s; votes[t * R + f] += v * (1 - r + f); votes[t * R + f + 1] += v * (r - f); } }
  // strongest lines, not counting near copies of a line already taken
  const found = [], floor = Math.min(W, H) * 0.12, peaks = []; for (let t = 0; t < 180; t++) for (let r = 1; r < R - 1; r++) { const v = votes[t * R + r]; if (v > floor && v >= votes[t * R + r - 1] && v > votes[t * R + r + 1]) peaks.push([v, t, r - D]); }
  peaks.sort((a, b) => b[0] - a[0]);
  for (const [, t, r] of peaks) { if (found.length >= most) break; if (found.some(l => { let d = Math.abs(l.t - t), q = l.r; if (d > 90) { d = 180 - d; q = -q; } return d <= 5 && Math.abs(q - r) <= 4 + d * 0.6; })) continue; found.push({ t, r, nx: cos[t], ny: sin[t], rho: r }); }
  // how well each line is backed by edges along its length, and on which side it is lighter
  for (const l of found) { const hit = new Float32Array(R), way = new Float32Array(R); for (const [x, y, ux, uy] of pts) { if (Math.abs(x * l.nx + y * l.ny - l.rho) > 2) continue; const dot = ux * l.nx + uy * l.ny; if (Math.abs(dot) < 0.92) continue; const s = Math.round(-x * l.ny + y * l.nx) + D; for (let q = Math.max(0, s - 1); q <= Math.min(R - 1, s + 1); q++) { hit[q] = 1; way[q] = Math.sign(dot); } } l.hit = new Float32Array(R + 1); l.way = new Float32Array(R + 1); for (let i = 0; i < R; i++) { l.hit[i + 1] = l.hit[i] + hit[i]; l.way[i + 1] = l.way[i] + way[i]; } }
  for (const [nx, ny, rho] of [[1, 0, -cx + 1], [1, 0, cx - 1], [0, 1, -cy + 1], [0, 1, cy - 1]]) found.push({ nx, ny, rho, t: nx ? 0 : 90, rim: true });     // a page can run off the photo
  const n = found.length, bend = (a, b) => { const d = Math.abs(a.t - b.t); return Math.min(d, 180 - d); }, pairs = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (bend(found[i], found[j]) < 38 && !(found[i].rim && found[j].rim)) pairs.push([i, j]);
  const cross = found.map(a => found.map(b => (bend(a, b) > 40 ? meet(a, b) : null))), inside = p => p && Math.abs(p[0]) < cx * 1.06 && Math.abs(p[1]) < cy * 1.06; let best = null;
  const along = (l, p) => -p[0] * l.ny + p[1] * l.nx + D, sum = (a, from, to) => { from = Math.max(0, Math.min(R, Math.round(from))); to = Math.max(0, Math.min(R, Math.round(to))); return a[to] - a[from]; };
  for (let a = 0; a < pairs.length; a++) for (let b = a + 1; b < pairs.length; b++) {
    const [i, j] = pairs[a], [m, o] = pairs[b], p = cross[i][m], q = cross[m][j], r = cross[j][o], s = cross[o][i]; if (!inside(p) || !inside(q) || !inside(r) || !inside(s)) continue;
    const quad = [p, q, r, s]; let area = 0, turn = 0, ok = true; for (let e = 0; e < 4; e++) { const A = quad[e], B = quad[(e + 1) % 4], C = quad[(e + 2) % 4]; area += A[0] * B[1] - B[0] * A[1]; const v = [B[0] - A[0], B[1] - A[1]], z = [C[0] - B[0], C[1] - B[1]], len = Math.hypot(...v) * Math.hypot(...z), cr = v[0] * z[1] - v[1] * z[0]; if (len < 60 || Math.abs(cr) / len < 0.6 || (turn && Math.sign(cr) !== turn)) { ok = false; break; } turn = Math.sign(cr); }
    area = Math.abs(area) / 2 / (W * H); if (!ok || area < 0.07) continue; const lines = [m, j, o, i].map(x => found[x]); if (lines.filter(l => l.rim).length > 2) continue;
    let good = 1, light = 0, past = 0, least = 1; const mx = (p[0] + q[0] + r[0] + s[0]) / 4, my = (p[1] + q[1] + r[1] + s[1]) / 4;
    for (let e = 0; e < 4; e++) { const l = lines[e]; if (l.rim) { good *= 0.42; continue; } let f = along(l, quad[e]), g = along(l, quad[(e + 1) % 4]); if (f > g) [f, g] = [g, f]; const back = Math.min(1, sum(l.hit, f + 2, g - 2) / Math.max(1, g - f - 4)); least = Math.min(least, back); good *= Math.max(0.01, back); light += Math.sign(mx * l.nx + my * l.ny - l.rho) * sum(l.way, f, g) / (g - f); past += (sum(l.hit, f - 14, f - 3) + sum(l.hit, g + 3, g + 14)) / 22; }
    if (least < 0.3) continue; const score = good ** 0.25 * (1 + 0.07 * light) * (1 - 0.06 * past) * area ** 0.22; if (!best || score > best.score) best = { score, quad, lines, good: good ** 0.25, light };
  }
  if (!best || best.good < 0.5) return null; const full = best.quad.map(p => [(p[0] + cx) * k, (p[1] + cy) * k]); return { corners: order(refine(px, w, h, full, best.lines, k)), sure: Math.max(0, Math.min(1, (best.good - 0.45) / 0.45)) };
}

/** Moves each side to the exact edge in the larger photo, then takes the crossings as corners. */
function refine(px, w, h, quad, lines, k) {
  const lum = (x, y) => { x = Math.max(0, Math.min(w - 1.01, x)); y = Math.max(0, Math.min(h - 1.01, y)); const a = x | 0, b = y | 0, fx = x - a, fy = y - b, i = (b * w + a) * 4, at = i => px[i] * 0.3 + px[i + 1] * 0.5 + px[i + 2] * 0.2; return (at(i) * (1 - fx) + at(i + 4) * fx) * (1 - fy) + (at(i + w * 4) * (1 - fx) + at(i + w * 4 + 4) * fx) * fy; };
  const mid = [0, 1].map(c => quad.reduce((n, p) => n + p[c], 0) / 4), sides = quad.map((A, e) => {
    const B = quad[(e + 1) % 4], len = Math.hypot(B[0] - A[0], B[1] - A[1]); let nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len; if ((mid[0] - A[0]) * nx + (mid[1] - A[1]) * ny < 0) { nx = -nx; ny = -ny; } const plain = { nx, ny, rho: A[0] * nx + A[1] * ny }; if (lines[e].rim) return plain;
    const reach = Math.max(3, k * 2.2), step = 0.5, tries = [1, -1].map(sign => { const pts = []; let force = 0; for (let i = 0; i < 48; i++) { const f = 0.06 + 0.88 * i / 47, x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f; let top = 0, at = 0; for (let d = -reach; d <= reach; d += step) { const g = (lum(x + nx * (d + 1.2), y + ny * (d + 1.2)) - lum(x + nx * (d - 1.2), y + ny * (d - 1.2))) * sign; if (g > top) { top = g; at = d; } } if (top > 4) { pts.push([x + nx * at, y + ny * at, at]); force += top; } } return { pts, force }; }), { pts } = tries[1].force > tries[0].force * 1.25 ? tries[1] : tries[0]; if (pts.length < 14) return plain;
    let use = pts, line = plain; for (let pass = 0; pass < 4; pass++) { const n = use.length, ax = use.reduce((s, p) => s + p[0], 0) / n, ay = use.reduce((s, p) => s + p[1], 0) / n; let xx = 0, xy = 0, yy = 0; for (const p of use) { xx += (p[0] - ax) ** 2; xy += (p[0] - ax) * (p[1] - ay); yy += (p[1] - ay) ** 2; } const th = 0.5 * Math.atan2(2 * xy, xx - yy); let ux = -Math.sin(th), uy = Math.cos(th); if (ux * nx + uy * ny < 0) { ux = -ux; uy = -uy; } line = { nx: ux, ny: uy, rho: ax * ux + ay * uy }; const off = p => Math.abs(p[0] * line.nx + p[1] * line.ny - line.rho), errs = pts.map(off).sort((a, b) => a - b), cut = Math.max(0.8, errs[errs.length >> 1] * 2); use = pts.filter(p => off(p) <= cut); if (use.length < 10) return plain; } return Math.abs(line.nx * nx + line.ny * ny) > 0.998 ? line : plain;
  });
  return quad.map((p, e) => { const c = meet(sides[(e + 3) % 4], sides[e]); return c && Math.hypot(c[0] - p[0], c[1] - p[1]) < k * 7 ? [Math.max(0, Math.min(w, c[0])), Math.max(0, Math.min(h, c[1]))] : [Math.max(0, Math.min(w, p[0])), Math.max(0, Math.min(h, p[1]))]; });
}

/** Clockwise from the top left corner. */
export function order(quad) { const mx = quad.reduce((n, p) => n + p[0], 0) / 4, my = quad.reduce((n, p) => n + p[1], 0) / 4, round = [...quad].sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx)); let first = 0; round.forEach((p, i) => { if (p[0] + p[1] < round[first][0] + round[first][1]) first = i; }); return round.map((_, i) => round[(first + i) % 4]); }
