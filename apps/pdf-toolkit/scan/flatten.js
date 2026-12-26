// Turns the page in a photo into a flat sheet, and cleans it: even light, white paper, dark ink. No browser features, so it can be tested in Node.

/** Real width divided by height of a flat sheet seen at an angle (Zhang and He, whiteboard scanning). The photo must not be cropped much. */
export function realShape([a, b, c, d], w, h) {
  const p = v => [v[0] - w / 2, v[1] - h / 2, 1], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], m1 = p(a), m2 = p(b), m3 = p(d), m4 = p(c), e = cross(m1, m4), k2 = dot(e, m3) / dot(cross(m2, m4), m3), k3 = dot(e, m2) / dot(cross(m3, m4), m2), n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]), big = Math.max(w, h); let f = Math.sqrt(-(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]));
  if (!(f > big * 0.6 && f < big * 1.8) || Math.abs(n2[2]) < 0.02 || Math.abs(n3[2]) < 0.02) f = big * 0.95; const size = n => Math.sqrt((n[0] ** 2 + n[1] ** 2) / f ** 2 + n[2] ** 2), r = size(n2) / size(n3); return r > 0.05 && r < 20 ? r : (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - d[0], c[1] - d[1])) / (Math.hypot(d[0] - a[0], d[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]));
}

/** Straightens the four corners (clockwise from top left) into a W x H picture. */
export function flatten(px, w, h, [a, b, c, d], W, H) {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1], den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, q = (dx1 * sy - sx * dy1) / den, A = b[0] - a[0] + g * b[0], B = d[0] - a[0] + q * d[0], E = b[1] - a[1] + g * b[1], F = d[1] - a[1] + q * d[1], out = new Uint8ClampedArray(W * H * 4), mx = w - 1.001, my = h - 1.001;
  for (let y = 0, o = 0; y < H; y++) { const v = (y + 0.5) / H; let X = B * v + a[0], Y = F * v + a[1], Z = q * v + 1; const iX = A / W, iY = E / W, iZ = g / W; X += iX / 2; Y += iY / 2; Z += iZ / 2;
    for (let x = 0; x < W; x++, o += 4, X += iX, Y += iY, Z += iZ) { let u = X / Z - 0.5, t = Y / Z - 0.5; u = u < 0 ? 0 : u > mx ? mx : u; t = t < 0 ? 0 : t > my ? my : t; const i = u | 0, j = t | 0, fx = u - i, fy = t - j, p = (j * w + i) * 4, r = p + w * 4, k1 = (1 - fx) * (1 - fy), k2 = fx * (1 - fy), k3 = (1 - fx) * fy, k4 = fx * fy; out[o] = px[p] * k1 + px[p + 4] * k2 + px[r] * k3 + px[r + 4] * k4; out[o + 1] = px[p + 1] * k1 + px[p + 5] * k2 + px[r + 1] * k3 + px[r + 5] * k4; out[o + 2] = px[p + 2] * k1 + px[p + 6] * k2 + px[r + 2] * k3 + px[r + 6] * k4; out[o + 3] = 255; } }
  return out;
}

/** The colour of the bare paper in every part of the page, so that shadows can be divided out. */
export function paperLight(px, w, h) {
  const size = Math.max(6, Math.ceil(Math.max(w, h) / 60)), gw = Math.ceil(w / size), gh = Math.ceil(h / size), grid = new Float32Array(gw * gh * 3), lum = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const x2 = Math.min(w, (x + 1) * size), y2 = Math.min(h, (y + 1) * size), count = new Uint32Array(64); let n = 0; for (let j = y * size; j < y2; j++) for (let i = x * size; i < x2; i++) { const p = (j * w + i) * 4; count[(px[p] * 77 + px[p + 1] * 150 + px[p + 2] * 29) >> 10]++; n++; }
    let left = n * 0.25, bin = 63; while (bin > 0 && (left -= count[bin]) > 0) bin--; let r = 0, g = 0, b = 0, m = 0; for (let j = y * size; j < y2; j++) for (let i = x * size; i < x2; i++) { const p = (j * w + i) * 4; if ((px[p] * 77 + px[p + 1] * 150 + px[p + 2] * 29) >> 10 >= bin) { r += px[p]; g += px[p + 1]; b += px[p + 2]; m++; } }
    const o = y * gw + x; grid[o * 3] = r / m; grid[o * 3 + 1] = g / m; grid[o * 3 + 2] = b / m; lum[o] = (r * 0.3 + g * 0.59 + b * 0.11) / m;
  }
  // parts covered by pictures or dark boxes say nothing about the light: fill them in from around them
  const tint = c => { const v = Array.from(lum, (l, o) => [grid[o * 3 + c] / (l + 1), l]).sort((a, b) => b[1] - a[1]).slice(0, Math.ceil(lum.length * 0.6)).map(x => x[0]).sort((a, b) => a - b); return v[v.length >> 1]; }, tints = [tint(0), tint(2)], tinted = o => Math.abs(grid[o * 3] / (lum[o] + 1) - tints[0]) > 0.14 || Math.abs(grid[o * 3 + 2] / (lum[o] + 1) - tints[1]) > 0.2;
  const known = new Uint8Array(gw * gh), all = Float32Array.from(lum).sort(), usual = all[Math.floor(all.length * 0.7)]; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let top = 0; for (let j = Math.max(0, y - 5); j <= Math.min(gh - 1, y + 5); j++) for (let i = Math.max(0, x - 5); i <= Math.min(gw - 1, x + 5); i++) top = Math.max(top, lum[j * gw + i]); const v = lum[y * gw + x]; known[y * gw + x] = v > top * 0.62 && v > usual * 0.3 && !tinted(y * gw + x) ? 1 : 0; }
  if (!known.some(Boolean)) known.fill(1);
  for (let more = true; more;) { more = false; const next = []; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const o = y * gw + x; if (known[o]) continue; let n = 0, r = 0, g = 0, b = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= gw || v >= gh || !known[v * gw + u]) continue; const p = (v * gw + u) * 3; n++; r += grid[p]; g += grid[p + 1]; b += grid[p + 2]; } if (n) next.push([o, r / n, g / n, b / n]); else more = true; } for (const [o, r, g, b] of next) { known[o] = 1; grid[o * 3] = r; grid[o * 3 + 1] = g; grid[o * 3 + 2] = b; } }
  for (let pass = 0; pass < 2; pass++) { const old = grid.slice(); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) for (let c = 0; c < 3; c++) { let s = 0, n = 0; for (let j = Math.max(0, y - 1); j <= Math.min(gh - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(gw - 1, x + 1); i++) { s += old[(j * gw + i) * 3 + c]; n++; } grid[(y * gw + x) * 3 + c] = s / n; } }
  return { grid, gw, gh, size };
}

/** Whitens thin dark slivers of table along the edges. Anything that reaches further in is part of the page and stays. */
function trim(px, w, h, gray) {
  const go = (count, deep, at) => { const most = Math.max(3, Math.round(deep * 0.012)); for (let i = 0; i < count; i++) { let n = 0; for (let d = 0; d <= most; d++) { const o = at(i, d), v = gray ? gray[o] : (px[o * 4] + px[o * 4 + 1] + px[o * 4 + 2]) / 3; if (v < (gray ? 186 : 225)) n = d + 1; } if (n && n <= most) for (let d = 0; d <= n && d < deep; d++) { const o = at(i, d); if (gray) gray[o] = 200; px[o * 4] = px[o * 4 + 1] = px[o * 4 + 2] = 255; } } };
  go(h, w, (y, d) => y * w + d); go(h, w, (y, d) => y * w + w - 1 - d); go(w, h, (x, d) => d * w + x); go(w, h, (x, d) => (h - 1 - d) * w + x);
}

/** look: 'clean' (colour), 'gray' or 'bw'. dark: 0 to 1, how dark the writing gets. Changes px; for 'bw' it also returns one bit per dot (1 = white), rows padded to whole bytes. */
export function clean(px, w, h, look, dark = 0.5) {
  if (look === 'photo') return null; const { grid, gw, gh, size } = paperLight(px, w, h), low = 0.06 + dark * 0.42, high = 0.93, tone = new Uint8ClampedArray(1025), gray = look === 'bw' ? new Uint8Array(w * h) : null; for (let i = 0; i <= 1024; i++) { const v = Math.max(0, Math.min(1, (i / 800 - low) / (high - low))); tone[i] = 255 * v ** (0.8 + dark * 0.4); }
  const row = new Float32Array(gw * 3); for (let y = 0; y < h; y++) {
    const v = Math.max(0, Math.min(gh - 1, (y + 0.5) / size - 0.5)), j = Math.min(gh - 1, v | 0), j2 = Math.min(gh - 1, j + 1), f = v - j; for (let i = 0; i < gw * 3; i++) row[i] = grid[j * gw * 3 + i] * (1 - f) + grid[j2 * gw * 3 + i] * f;
    for (let x = 0; x < w; x++) { const u = Math.max(0, Math.min(gw - 1, (x + 0.5) / size - 0.5)), i = (u | 0) * 3, i2 = Math.min((gw - 1) * 3, i + 3), e = u - (u | 0), p = (y * w + x) * 4, r = px[p] * 800 / (row[i] * (1 - e) + row[i2] * e + 1), g = px[p + 1] * 800 / (row[i + 1] * (1 - e) + row[i2 + 1] * e + 1), b = px[p + 2] * 800 / (row[i + 2] * (1 - e) + row[i2 + 2] * e + 1);
      if (look === 'clean') { px[p] = tone[Math.min(1024, r) | 0]; px[p + 1] = tone[Math.min(1024, g) | 0]; px[p + 2] = tone[Math.min(1024, b) | 0]; } else { const l = Math.min(1024, r * 0.3 + g * 0.59 + b * 0.11); if (gray) gray[y * w + x] = Math.min(255, l / 4); else px[p] = px[p + 1] = px[p + 2] = tone[l | 0]; } }
  }
  trim(px, w, h, gray); if (!gray) return null;
  // black or white: a dot is ink when it is darker than its surroundings, or dark in itself
  const R = Math.max(6, Math.round(Math.max(w, h) / 90)), sums = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += gray[y * w + x]; sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + s; } }
  const near = 0.28 - dark * 0.24, solid = 60 + dark * 70, ink = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const t = Math.max(0, y - R), b = Math.min(h, y + R + 1); for (let x = 0; x < w; x++) { const l = Math.max(0, x - R), r = Math.min(w, x + R + 1), mean = (sums[b * (w + 1) + r] - sums[t * (w + 1) + r] - sums[b * (w + 1) + l] + sums[t * (w + 1) + l]) / ((b - t) * (r - l)), g = gray[y * w + x]; ink[y * w + x] = g < solid || (g < mean * (1 - near) && g < 186) ? 1 : 0; } }
  const line = (w + 7) >> 3, bits = new Uint8Array(line * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let on = ink[i]; if (on && x && y && x < w - 1 && y < h - 1 && ink[i - 1] + ink[i + 1] + ink[i - w] + ink[i + w] + ink[i - w - 1] + ink[i - w + 1] + ink[i + w - 1] + ink[i + w + 1] < 2) on = 0; if (!on) bits[y * line + (x >> 3)] |= 128 >> (x & 7); const p = i * 4; px[p] = px[p + 1] = px[p + 2] = on ? 0 : 255; }
  return bits;
}
