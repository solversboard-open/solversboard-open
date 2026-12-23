// Pure image maths for the background remover. No DOM, so it can be unit tested in Node.
export const MODEL_SIZE = 320;           // the AI looks at a 320 x 320 copy of the photo
export const MAX_PIXELS = 12_000_000;    // keeps phones from running out of memory
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

/** Size that keeps the shape but stays under maxPixels. */
export function fitPixels(w, h, maxPixels = MAX_PIXELS) {
  const s = Math.min(1, Math.sqrt(maxPixels / (w * h)));
  return { w: Math.max(1, Math.floor(w * s)), h: Math.max(1, Math.floor(h * s)), scaled: s < 1 };
}

/** RGBA bytes (n x n) -> the model's input: planar RGB, scaled by the brightest value, then normalised. */
export function toModelInput(rgba, n = MODEL_SIZE) {
  let max = 1;
  for (let i = 0; i < rgba.length; i += 4) max = Math.max(max, rgba[i], rgba[i + 1], rgba[i + 2]);
  const out = new Float32Array(3 * n * n);
  for (let p = 0; p < n * n; p++) for (let c = 0; c < 3; c++) out[c * n * n + p] = (rgba[p * 4 + c] / max - MEAN[c]) / STD[c];
  return out;
}

/** Stretches the raw mask to 0..1. `confident` is false when the AI saw no clear subject. */
export function normaliseMask(raw) {
  let lo = Infinity, hi = -Infinity;
  for (const v of raw) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const confident = hi >= 0.5, range = hi - lo;
  const mask = new Float32Array(raw.length);
  if (confident && range > 1e-6) for (let i = 0; i < raw.length; i++) mask[i] = (raw[i] - lo) / range;
  else if (confident) mask.fill(1);
  return { mask, confident };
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
 * Guided filter: makes the soft AI mask follow the real edges in the photo.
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

export function outputName(name, ext) {
  return (String(name || 'photo').replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'photo') + '-no-background.' + ext;
}
