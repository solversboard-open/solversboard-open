// Pure logic (no DOM) so it can be unit tested in Node.

/** Target size for an image. mode: 'fit' (max width/height, never enlarges) | 'percent' (1-100). */
export function computeSize(w, h, { mode = 'fit', maxW = 0, maxH = 0, percent = 100 } = {}) {
  let scale = 1;
  if (mode === 'percent') scale = Math.min(Math.max(percent, 1), 100) / 100;
  else {
    const sw = maxW > 0 ? maxW / w : Infinity, sh = maxH > 0 ? maxH / h : Infinity;
    scale = Math.min(sw, sh, 1);
  }
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

export const MIME = { jpeg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
export const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };

/** Output mime for the "same as original" choice; unknown inputs become JPEG. */
export function resolveFormat(choice, inputType) {
  if (choice !== 'same') return MIME[choice] ?? MIME.jpeg;
  return EXT[inputType] ? inputType : MIME.jpeg;
}

/** Unique output file name, e.g. photo.jpg -> photo-resized.webp, adding -2, -3 on clashes. */
export function outputName(name, mime, used) {
  const base = name.replace(/\.[^.]+$/, '') || 'image';
  let n = `${base}-resized.${EXT[mime]}`, i = 2;
  while (used.has(n.toLowerCase())) n = `${base}-resized-${i++}.${EXT[mime]}`;
  used.add(n.toLowerCase());
  return n;
}

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function savedPercent(before, after) {
  return before > 0 ? Math.round((1 - after / before) * 100) : 0;
}
