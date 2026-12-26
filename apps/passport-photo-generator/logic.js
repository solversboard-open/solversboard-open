// Pure logic (no DOM) so it can be unit tested in Node.

// Sizes in millimetres. Rules change: always confirm with the issuing authority.
export const STANDARDS = [
  { id: 'us', label: 'United States passport / visa (51 × 51 mm, 2 × 2 in)', w: 50.8, h: 50.8 },
  { id: 'uk', label: 'United Kingdom passport (35 × 45 mm)', w: 35, h: 45 },
  { id: 'schengen', label: 'Schengen visa / EU passport (35 × 45 mm)', w: 35, h: 45 },
  { id: 'canada', label: 'Canada passport (50 × 70 mm)', w: 50, h: 70 },
  { id: 'india', label: 'India passport (51 × 51 mm)', w: 51, h: 51 },
  { id: 'nigeria-online', label: 'Nigeria passport, online upload (900 × 1200 pixels)', px: [900, 1200], maxKB: 1900, head: [29 / 45, 34 / 45], note: 'The Nigeria Immigration upload page asks for more than 600 × 800 pixels, less than 2 MB and a white background. If your wall is not white, change it first with “Remove background” in our Photo Editor. The top of your head and your chin should fall between the two dashed lines.' },
  { id: 'nigeria', label: 'Nigeria passport, printed (35 × 45 mm)', w: 35, h: 45, head: [29 / 45, 34 / 45] },
  { id: 'china', label: 'China passport / visa (33 × 48 mm)', w: 33, h: 48 },
  { id: 'australia', label: 'Australia passport (35 × 45 mm)', w: 35, h: 45 },
  { id: 'id-small', label: 'Small ID / school photo (25 × 35 mm)', w: 25, h: 35 },
  { id: 'custom', label: 'Custom size in millimetres…', w: 35, h: 45 },
  { id: 'custom-px', label: 'Custom size in pixels, for online forms…', px: [600, 800] },
];

export const SHEETS = [
  { id: '4x6', label: '4 × 6 in photo print (10 × 15 cm), borderless', w: 101.6, h: 152.4, gap: 0, margin: 0 },
  { id: '5x7', label: '5 × 7 in photo print (13 × 18 cm), borderless', w: 127, h: 177.8, gap: 0, margin: 0 },
  { id: 'a4', label: 'A4 paper (210 × 297 mm)', w: 210, h: 297, gap: 2, margin: 5 },
  { id: 'letter', label: 'US Letter (8.5 × 11 in)', w: 215.9, h: 279.4, gap: 2, margin: 5 },
];

export const DPI = 300;
export const mmToPx = (mm, dpi = DPI) => Math.round((mm / 25.4) * dpi);

/** Pixels of the single photo: exact for online presets, otherwise the print size at 300 dpi. */
export const outputPixels = s => (s.px ? { w: s.px[0], h: s.px[1] } : { w: mmToPx(s.w), h: mmToPx(s.h) });
/** The smaller of the limits that are set (KB). Infinity = no limit. */
export const sizeLimit = (typed, preset) => Math.min(typed > 0 ? typed : Infinity, preset || Infinity);

/** Region of the source image to draw into the frame. zoom >= 1 (1 = image just covers the frame). cx, cy = centre, 0..1. */
export function cropRect(iw, ih, fw, fh, zoom = 1, cx = 0.5, cy = 0.5) {
  const z = Math.max(1, zoom);
  const base = Math.max(fw / iw, fh / ih);   // scale at which the image just covers the frame
  const s = base * z;
  const sw = fw / s, sh = fh / s;
  const x = Math.min(Math.max(cx * iw - sw / 2, 0), iw - sw);
  const y = Math.min(Math.max(cy * ih - sh / 2, 0), ih - sh);
  return { sx: x, sy: y, sw, sh };
}

/** Clamp a centre so the visible region stays inside the image. */
export function clampCenter(iw, ih, fw, fh, zoom, cx, cy) {
  const r = cropRect(iw, ih, fw, fh, zoom, cx, cy);
  return { cx: (r.sx + r.sw / 2) / iw, cy: (r.sy + r.sh / 2) / ih };
}

/** How many photos fit on a sheet and where. All sizes in the same unit (mm). */
export function layoutSheet(sheetW, sheetH, photoW, photoH, { gap = 2, margin = 5 } = {}) {
  const best = (sw, sh) => {
    const cols = Math.max(0, Math.floor((sw - 2 * margin + gap) / (photoW + gap) + 1e-6));
    const rows = Math.max(0, Math.floor((sh - 2 * margin + gap) / (photoH + gap) + 1e-6));
    return { cols, rows };
  };
  let rotated = false, { cols, rows } = best(sheetW, sheetH);
  const alt = best(sheetH, sheetW);
  if (alt.cols * alt.rows > cols * rows) { rotated = true; ({ cols, rows } = alt); }
  const W = rotated ? sheetH : sheetW, H = rotated ? sheetW : sheetH;
  const usedW = cols * photoW + (cols - 1) * gap, usedH = rows * photoH + (rows - 1) * gap;
  const x0 = (W - usedW) / 2, y0 = (H - usedH) / 2;
  const spots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) spots.push({ x: x0 + c * (photoW + gap), y: y0 + r * (photoH + gap) });
  return { rotated, width: W, height: H, cols, rows, spots };
}

/** Write a DPI into a JPEG's JFIF header so printers/portals see the real size. */
export function setJpegDpi(bytes, dpi = DPI) {
  const b = Uint8Array.from(bytes);
  const hasJfif = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46 && b[8] === 0x49 && b[9] === 0x46;
  if (hasJfif) { b[13] = 1; b[14] = dpi >> 8; b[15] = dpi & 255; b[16] = dpi >> 8; b[17] = dpi & 255; return b; }
  const app0 = [0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0];
  const out = new Uint8Array(b.length + app0.length);
  out.set(b.subarray(0, 2), 0); out.set(app0, 2); out.set(b.subarray(2), 2 + app0.length);
  return out;
}

/** Highest quality (0.3..0.95) whose encoded size fits maxBytes. encode(q) -> Promise<{size}>. Returns null if even the lowest does not fit. */
export async function fitQuality(encode, maxBytes) {
  let lo = 0.3, hi = 0.95, best = null;
  const top = await encode(hi);
  if (top.size <= maxBytes) return { quality: hi, result: top };
  const bottom = await encode(lo);
  if (bottom.size > maxBytes) return null;
  best = { quality: lo, result: bottom };
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2, r = await encode(mid);
    if (r.size <= maxBytes) { best = { quality: mid, result: r }; lo = mid; } else hi = mid;
  }
  return best;
}

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
