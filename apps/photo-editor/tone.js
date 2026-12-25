// Light and colour, worked out dot by dot. The same sums run for the small preview and the finished picture. No browser features.
const Z = { bright: 0, contrast: 0, high: 0, shadow: 0, white: 0, black: 0, warm: 0, tint: 0, sat: 0, vib: 0, clear: 0, sharp: 0, vig: 0, fade: 0, mono: 0, tone: 0, tr: 1, tg: 1, tb: 1 };
/** Ready-made looks: values added to what the sliders say. mono: 100 is black and white; tone colours it with tr, tg, tb. */
export const LOOKS = {
  vivid: { contrast: 18, vib: 45, sat: 10, clear: 12 }, warm: { warm: 32, vib: 12, bright: 5 }, cool: { warm: -30, tint: -6, contrast: 6 }, golden: { warm: 45, tint: 6, shadow: 14, vib: 20, fade: 6 }, soft: { contrast: -20, shadow: 22, high: -10, bright: 10, clear: -25 },
  faded: { fade: 45, contrast: -12, sat: -22, warm: 6 }, film: { contrast: 22, fade: 28, warm: 10, tint: -8, sat: -10, vig: 18 }, drama: { contrast: 28, clear: 55, high: -25, shadow: 18, sat: -18, vig: 25 }, evening: { warm: -26, bright: -14, contrast: 12, vig: 30, sat: -10 },
  mono: { mono: 100, contrast: 8 }, ink: { mono: 100, contrast: 55, clear: 30, vig: 18 }, sepia: { mono: 100, tone: 100, tr: 1.14, tg: 1, tb: 0.74, fade: 14, contrast: 6 }
};
/** Sliders and look together. */
export function mixed(tone, look, much = 100) { const p = { ...Z, ...tone }, l = LOOKS[look]; if (l) for (const [k, v] of Object.entries(l)) p[k] = /^t[rgb]$/.test(k) ? v : p[k] + v * much / 100; return p; }
export const plain = p => Object.entries(p).every(([k, v]) => /^t[rgb]$/.test(k) || !v);
const lim = v => (v < 0 ? 0 : v > 1 ? 1 : v), toLin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), toGam = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** What each of the 256 steps of red, green and blue becomes (0 to 1). */
export function curves(p) {
  const warm = p.warm / 100, tint = p.tint / 100, g = [1 + 0.45 * warm + 0.08 * tint, 1 - 0.22 * tint, 1 - 0.45 * warm + 0.08 * tint], y = 0.2126 * g[0] + 0.7152 * g[1] + 0.0722 * g[2], low = p.black / 100 * 0.2, top = 1 - p.white / 100 * 0.25, pow = 2 ** (-p.bright / 60), c = p.contrast / 100, f = p.fade / 100 * 0.24;
  return g.map(k => { const out = new Float32Array(256); for (let i = 0; i < 256; i++) { let v = i / 255; if (warm || tint) v = toGam(lim(toLin(v) * k / y)); v = lim((v - low) / (top - low)); v = v ** pow; const s = v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v); v = c >= 0 ? v + (s - v) * c * 0.95 : v + (0.5 + (v - 0.5) * 0.35 - v) * -c; out[i] = lim(f + (1 - f * 1.25) * v); } return out; });
}
/** A small soft map of how light each part is. px: a small copy of the whole picture. */
export function lightMap(px, w, h, p) { const [R, G, B] = curves(p), a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = 0.299 * R[px[i * 4]] + 0.587 * G[px[i * 4 + 1]] + 0.114 * B[px[i * 4 + 2]]; const r = Math.max(1, Math.round(Math.max(w, h) / 28)); return { a: soften(soften(a, w, h, r), w, h, r), w, h }; }
export function soften(a, w, h, r) { const b = new Float32Array(a.length), c = new Float32Array(a.length); for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { c[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } } return c; }
/** Changes px (w x h dots) in place. at: where these dots lie in the whole picture { x, y, W, H }; map: from lightMap, needed for highlights, shadows and clarity. */
export function applyTone(px, w, h, p, at = { x: 0, y: 0, W: w, H: h }, map = null) {
  const [R, G, B] = curves(p), local = map && (p.high || p.shadow || p.clear), hi = p.high / 100, sh = p.shadow / 100, cl = p.clear / 100 * 0.75, mono = p.mono / 100, sat = (1 + p.sat / 100) * (1 - mono), vib = p.vib / 100 * (1 - mono), colour = sat !== 1 || vib !== 0, tone = p.tone / 100, vig = p.vig / 100 * 0.85;
  for (let y = 0, i = 0; y < h; y++) {
    let my = 0, fy = 0, j0 = 0, j1 = 0; if (local) { my = Math.min(map.h - 1.001, Math.max(0, (at.y + y + 0.5) / at.H * map.h - 0.5)); const j = my | 0; fy = my - j; j0 = j * map.w; j1 = Math.min(map.h - 1, j + 1) * map.w; } const vy = ((at.y + y + 0.5) / at.H * 2 - 1) ** 2;
    for (let x = 0; x < w; x++, i += 4) {
      let r = R[px[i]], g = G[px[i + 1]], b = B[px[i + 2]], l = 0.299 * r + 0.587 * g + 0.114 * b;
      if (local) { const mx = Math.min(map.w - 1.001, Math.max(0, (at.x + x + 0.5) / at.W * map.w - 0.5)), k = mx | 0, fx = mx - k, k2 = Math.min(map.w - 1, k + 1), m = (map.a[j0 + k] * (1 - fx) + map.a[j0 + k2] * fx) * (1 - fy) + (map.a[j1 + k] * (1 - fx) + map.a[j1 + k2] * fx) * fy, d = (m + l) / 2, n = 1 - d; let f = 1; if (sh) f *= sh > 0 ? 1 + sh * 1.7 * n * n * n * (1 - l * 0.6) : 1 + sh * 0.75 * n * n * n; if (hi) f *= 1 + hi * 0.42 * d * d * (hi > 0 ? 1 - l * 0.5 : 1); const add = cl ? cl * (l - m) * (1 - (2 * l - 1) ** 2 * 0.6) : 0; r = r * f + add; g = g * f + add; b = b * f + add; l = l * f + add; }
      if (colour) { let s = sat; if (vib) { const top = r > g ? (r > b ? r : b) : g > b ? g : b, low = r < g ? (r < b ? r : b) : g < b ? g : b, have = top > 0 ? (top - low) / top : 0; s *= vib > 0 ? 1 + vib * (1 - have) * 1.1 : 1 + vib * 0.8 * (1 - have * 0.4); } r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s; }
      if (tone) { r += r * (p.tr - 1) * tone * (1.3 - l); g += g * (p.tg - 1) * tone; b += b * (p.tb - 1) * tone * (1.3 - l); }
      if (vig) { const q = (((at.x + x + 0.5) / at.W * 2 - 1) ** 2 + vy) / 2, f = 1 - vig * q * q * (3 - 2 * q); r *= f; g *= f; b *= f; }
      px[i] = r * 255; px[i + 1] = g * 255; px[i + 2] = b * 255; // a clamped array rounds by itself
    }
  }
}
/** Crisper edges (much > 0): each dot against the ones around it. Only lightness changes, so no coloured edges. */
export function sharpen(px, w, h, much) { const l = new Float32Array(w * h); for (let i = 0; i < l.length; i++) l[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; const k = much / 100 * 1.6; for (let y = 0; y < h; y++) { const u = Math.max(0, y - 1) * w, m = y * w, d = Math.min(h - 1, y + 1) * w; for (let x = 0; x < w; x++) { const a = Math.max(0, x - 1), c = Math.min(w - 1, x + 1), s = (l[u + a] + l[u + c] + l[d + a] + l[d + c] + 2 * (l[u + x] + l[d + x] + l[m + a] + l[m + c]) + 4 * l[m + x]) / 16; let e = l[m + x] - s; e = Math.abs(e) < 1.5 ? 0 : k * (e - Math.sign(e) * 1.5); e = e > 45 ? 45 : e < -45 ? -45 : e; const i = (m + x) * 4; px[i] += e; px[i + 1] += e; px[i + 2] += e; } } }
/** Good first values from the picture itself: { black, white, bright, warm, tint, shadow, vib }. */
export function auto(px, n = px.length / 4) {
  const hist = new Uint32Array(256), ch = [0, 0, 0]; let gray = 0; for (let i = 0; i < n; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], l = Math.round(0.299 * r + 0.587 * g + 0.114 * b); hist[l]++; const top = Math.max(r, g, b), low = Math.min(r, g, b); if (top > 40 && low < 245 && top - low < 60) { ch[0] += toLin(r / 255); ch[1] += toLin(g / 255); ch[2] += toLin(b / 255); gray++; } }
  const at = f => { let s = 0; for (let i = 0; i < 256; i++) { s += hist[i]; if (s >= n * f) return i / 255; } return 1; }, lo = at(0.004), hi = at(0.996), mid = at(0.5), out = {}; if (hi - lo < 0.06) return { black: 0, white: 0, bright: 0, warm: 0, tint: 0, shadow: 0, vib: 0 };
  out.black = Math.round(Math.max(0, Math.min(0.14, lo * 0.85)) / 0.2 * 100); out.white = Math.round(Math.max(0, Math.min(0.25, (1 - hi) * 0.85)) / 0.25 * 100); const b = out.black / 100 * 0.2, w = 1 - out.white / 100 * 0.25, m = Math.max(0.03, Math.min(0.97, (mid - b) / (w - b))), want = Math.max(0.36, Math.min(0.56, m)); out.bright = Math.round(Math.max(-30, Math.min(45, -60 * Math.log2(Math.log(want) / Math.log(m)) * 0.8)));
  out.shadow = Math.round(Math.max(0, Math.min(35, (0.22 - at(0.2)) * 140))); out.warm = 0; out.tint = 0; if (gray > n * 0.12) { const g = ch.map(v => v / gray); out.warm = Math.round(Math.max(-30, Math.min(30, (g[2] - g[0]) / (g[0] + g[2]) * 110 * 0.6))); out.tint = Math.round(Math.max(-15, Math.min(15, (g[1] / ((g[0] + g[2]) / 2) - 1) * 120 * 0.6))); } out.vib = 12; for (const k in out) out[k] ||= 0; return out;
}
