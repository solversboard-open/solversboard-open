// Pure image maths for the background remover. No DOM, so it can be unit tested in Node.
export const WORK_SIDE = 320;             // the subject is found on a small copy of the photo
export const MAX_PIXELS = 12_000_000;    // keeps phones from running out of memory

/** Size that keeps the shape but stays under maxPixels. */
export function fitPixels(w, h, maxPixels = MAX_PIXELS) {
  const s = Math.min(1, Math.sqrt(maxPixels / (w * h)));
  return { w: Math.max(1, Math.floor(w * s)), h: Math.max(1, Math.floor(h * s)), scaled: s < 1 };
}

/** First guess before looking at colours: the subject is somewhere in the middle, and may touch the bottom edge. */
export function centreGuess(w, h) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x / w - 0.5) / 0.4, dy = (Math.min(y / h, 0.55) - 0.55) / 0.5;
    out[y * w + x] = dx * dx + dy * dy < 1 ? 1 : 0;
  }
  return out;
}

/**
 * What is known for sure: 1 = background, 2 = subject, 0 = to be worked out.
 * The top and upper sides of a photo are taken as background, except near places the user marked to keep.
 * strokes: [{ keep: boolean, r, pts: [[x, y], ...] }] in the same pixels as w x h. Later strokes win.
 */
export function buildMarks(w, h, strokes) {
  const marks = new Uint8Array(w * h), side = Math.max(w, h), b = Math.max(2, Math.round(side * 0.02));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < b || ((x < b || x >= w - b) && y < h * 0.6)) marks[y * w + x] = 1;
  const disc = (cx, cy, r, value, only) => {
    for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(w - 1, cx + r); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r && (only === undefined || marks[y * w + x] === only)) marks[y * w + x] = value;
  };
  for (const s of strokes) if (s.keep) for (const [x, y] of s.pts) disc(x, y, s.r + side * 0.08, 0, 1);
  for (const s of strokes) for (const [x, y] of s.pts) disc(x, y, Math.max(0.8, s.r), s.keep ? 2 : 1);
  return marks;
}

/**
 * How firmly each pixel should stay as it is after a new scribble: hardly at all next to it, more further away.
 * Colours like the ones scribbled on get a push the other way, so one scribble can clear a whole lawn or wall.
 */
export function holdMap(rgba, w, h, pts, strength = 20, pull = 7, spread = 12) {
  const d = new Float32Array(w * h).fill(1e6), side = Math.max(w, h), seeds = [];
  for (const [x, y] of pts) { const X = Math.round(x), Y = Math.round(y); if (X >= 0 && Y >= 0 && X < w && Y < h && d[Y * w + X]) { d[Y * w + X] = 0; seeds.push((Y * w + X) * 4); } }
  const near = (i, j, step) => { if (d[j] + step < d[i]) d[i] = d[j] + step; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) near(i, i - 1, 1); if (y) { near(i, i - w, 1); if (x) near(i, i - w - 1, 1.4); if (x < w - 1) near(i, i - w + 1, 1.4); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) near(i, i + 1, 1); if (y < h - 1) { near(i, i + w, 1); if (x) near(i, i + w - 1, 1.4); if (x < w - 1) near(i, i + w + 1, 1.4); } }
  const every = Math.max(1, Math.floor(seeds.length / 40)), samples = seeds.filter((_, k) => k % every === 0);
  for (let i = 0; i < d.length; i++) {
    let like = 0;                          // how much of the scribble has this colour; a few stray colours count for little
    for (const s of samples) like += Math.exp(-((rgba[i * 4] - rgba[s]) ** 2 + (rgba[i * 4 + 1] - rgba[s + 1]) ** 2 + (rgba[i * 4 + 2] - rgba[s + 2]) ** 2) / (2 * spread * spread));
    d[i] = Math.min(strength, 0.5 + strength * d[i] / side) - pull * Math.min(1, 3 * like / samples.length);
  }
  return d;
}

/** Takes from `next` only what the scribble was for: changes in its direction that are connected to it. */
export function acceptChanges(prev, next, marks, keep, pts, w, h) {
  const out = prev.slice(), to = keep ? 1 : 0, stack = [], seen = new Uint8Array(w * h);
  const visit = i => { if (!seen[i] && (next[i] === to || marks[i] === to + 1)) { seen[i] = 1; stack.push(i); } };
  for (const [x, y] of pts) { const X = Math.round(x), Y = Math.round(y); if (X >= 0 && Y >= 0 && X < w && Y < h) visit(Y * w + X); }
  while (stack.length) {
    const p = stack.pop(), x = p % w; out[p] = to;
    if (x) visit(p - 1); if (x < w - 1) visit(p + 1); if (p >= w) visit(p - w); if (p < w * (h - 1)) visit(p + w);
  }
  return out;
}

/** Drops small stray pieces and fills small holes, unless the user marked them. Changes and returns `label`. */
export function tidy(label, marks, w, h) {
  const n = w * h, seen = new Int32Array(n).fill(-1), parts = [], stack = [];
  for (let i = 0; i < n; i++) {
    if (seen[i] >= 0) continue;
    const id = parts.length, part = { value: label[i], size: 0, marked: false, border: false };
    parts.push(part); stack.push(i); seen[i] = id;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p - x) / w;
      part.size++; if (marks[p] === part.value + 1) part.marked = true;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) part.border = true;
      for (const [ok, q] of [[x > 0, p - 1], [x < w - 1, p + 1], [y > 0, p - w], [y < h - 1, p + w]]) if (ok && seen[q] < 0 && label[q] === part.value) { seen[q] = id; stack.push(q); }
    }
  }
  const largest = Math.max(0, ...parts.filter(p => p.value).map(p => p.size));
  for (let i = 0; i < n; i++) {
    const p = parts[seen[i]]; if (p.marked) continue;
    if (p.value ? p.size < largest * 0.05 : !p.border && p.size < largest * 0.012) label[i] = p.value ? 0 : 1;
  }
  return label;
}

/** True when the split is useful: neither nothing nor nearly everything is subject. */
export function looksRight(label) {
  let s = 0; for (const v of label) s += v;
  return s > label.length * 0.005 && s < label.length * 0.97;
}

/** Bilinear resize of a single-channel image. */
export function resizeMask(src, sw, sh, dw, dh) {
  const out = new Float32Array(dw * dh);
  for (let y = 0; y < dh; y++) {
    const fy = Math.min(sh - 1, Math.max(0, (y + 0.5) * sh / dh - 0.5)), y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) * sw / dw - 0.5)), x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      const a = src[y0 * sw + x0] * (1 - tx) + src[y0 * sw + x1] * tx, b = src[y1 * sw + x0] * (1 - tx) + src[y1 * sw + x1] * tx;
      out[y * dw + x] = a * (1 - ty) + b * ty;
    }
  }
  return out;
}

/** Mean over a (2r+1) square, with the window cut off at the image border. */
export function boxMean(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let sum = 0, n = 0;
    for (let x = 0; x < Math.min(r, w); x++) { sum += src[y * w + x]; n++; }
    for (let x = 0; x < w; x++) {
      if (x + r < w) { sum += src[y * w + x + r]; n++; }
      if (x - r - 1 >= 0) { sum -= src[y * w + x - r - 1]; n--; }
      tmp[y * w + x] = sum / n;
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0, n = 0;
    for (let y = 0; y < Math.min(r, h); y++) { sum += tmp[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      if (y + r < h) { sum += tmp[(y + r) * w + x]; n++; }
      if (y - r - 1 >= 0) { sum -= tmp[(y - r - 1) * w + x]; n--; }
      out[y * w + x] = sum / n;
    }
  }
  return out;
}

/** RGBA bytes -> brightness 0..1. */
export function toGray(rgba) {
  const g = new Float32Array(rgba.length / 4);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) g[p] = (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) / 255;
  return g;
}

/**
 * Guided filter: makes the rough mask follow the real edges in the photo.
 * Returns per-pixel a and b so that alpha = a * brightness + b, which can be applied at any size.
 * Areas that are clearly subject or clearly background are left alone.
 */
export function edgeCoefficients(gray, mask, w, h, r, eps) {
  const n = w * h, Ip = new Float32Array(n), II = new Float32Array(n);
  for (let i = 0; i < n; i++) { Ip[i] = gray[i] * mask[i]; II[i] = gray[i] * gray[i]; }
  const mI = boxMean(gray, w, h, r), mp = boxMean(mask, w, h, r), mIp = boxMean(Ip, w, h, r), mII = boxMean(II, w, h, r);
  const a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = (mIp[i] - mI[i] * mp[i]) / (mII[i] - mI[i] * mI[i] + eps);
    b[i] = mp[i] - a[i] * mI[i];
  }
  const A = boxMean(a, w, h, r), B = boxMean(b, w, h, r);
  for (let i = 0; i < n; i++) if (mp[i] > 0.97) { A[i] = 0; B[i] = 1; } else if (mp[i] < 0.03) { A[i] = 0; B[i] = 0; }
  return { a: A, b: B };
}

/** Soft step: below lo -> 0, above hi -> 1. Cleans up haze and thin halos. */
export function level(v, lo = 0.2, hi = 0.85) {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

/** Writes the cut-out alpha into full-size RGBA bytes, using the small a/b maps. */
export function applyCutout(rgba, W, H, a, b, w, h) {
  const xs0 = new Int32Array(W), xs1 = new Int32Array(W), txs = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const f = Math.min(w - 1, Math.max(0, (x + 0.5) * w / W - 0.5)); xs0[x] = f; xs1[x] = Math.min(w - 1, xs0[x] + 1); txs[x] = f - xs0[x];
  }
  for (let y = 0, i = 0; y < H; y++) {
    const f = Math.min(h - 1, Math.max(0, (y + 0.5) * h / H - 0.5)), r0 = Math.floor(f) * w, r1 = Math.min(h - 1, Math.floor(f) + 1) * w, ty = f - Math.floor(f);
    for (let x = 0; x < W; x++, i += 4) {
      const x0 = xs0[x], x1 = xs1[x], tx = txs[x];
      const w00 = (1 - tx) * (1 - ty), w01 = tx * (1 - ty), w10 = (1 - tx) * ty, w11 = tx * ty;
      const A = a[r0 + x0] * w00 + a[r0 + x1] * w01 + a[r1 + x0] * w10 + a[r1 + x1] * w11;
      const B = b[r0 + x0] * w00 + b[r0 + x1] * w01 + b[r1 + x0] * w10 + b[r1 + x1] * w11;
      const g = (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) / 255;
      rgba[i + 3] = Math.round(level(A * g + B) * rgba[i + 3]);
    }
  }
  return rgba;
}

/** Smallest box that holds everything visible, or null if nothing is. */
export function visibleBounds(rgba, w, h, threshold = 12) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > threshold) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Blurs only the background colours, so the subject doesn't leave a glow around itself. `alpha` is 0..1 per pixel. */
export function blurBackdrop(rgba, alpha, w, h, r) {
  const n = w * h, weight = new Float32Array(n), out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) weight[i] = Math.max(0.0005, 1 - alpha[i]);
  const blur = s => boxMean(boxMean(s, w, h, r), w, h, r), W = blur(weight);
  for (let c = 0; c < 3; c++) {
    const ch = new Float32Array(n);
    for (let i = 0; i < n; i++) ch[i] = rgba[i * 4 + c] * weight[i];
    const m = blur(ch);
    for (let i = 0; i < n; i++) out[i * 4 + c] = m[i] / W[i];
  }
  for (let i = 0; i < n; i++) out[i * 4 + 3] = 255;
  return out;
}

/** Where to take a picture from so that it fills W x H without stretching. */
export function coverRect(sw, sh, W, H) {
  const s = Math.min(sw / W, sh / H), w = W * s, h = H * s;
  return { x: (sw - w) / 2, y: (sh - h) / 2, w, h };
}

/** Keeps the zoomed view inside the photo. x, y are the top-left corner in photo pixels. */
export function clampView(v, w, h) {
  const zoom = Math.min(8, Math.max(1, v.zoom)), mx = w - w / zoom, my = h - h / zoom;
  return { zoom, x: Math.min(mx, Math.max(0, v.x)), y: Math.min(my, Math.max(0, v.y)) };
}

/** Output size with the longest side at most `side` (0 = full size). Never enlarges. */
export function saveSize(w, h, side) {
  const s = side ? Math.min(1, side / Math.max(w, h)) : 1;
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}
export const formatBytes = n => (n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB');
export function outputName(name, ext) {
  return (String(name || 'photo').replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'photo') + '-no-background.' + ext;
}
