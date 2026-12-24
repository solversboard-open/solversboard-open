// Placing text on forms, page geometry and lifting a signature from a photo. No browser features, so it can be tested in Node.
export const LEAD = 1.25, BASE = 1.013;                        // line height, and where the baseline sits in a line, both times the text size

/** Turns "view" places (points from the top left of the page as people see it) into the page's own space, for turned and cut pages too. transform is pdf.js's viewport transform at scale 1, height the seen height. The input is measured from the bottom left, as in an overlay PDF. */
export function toPage([a, b, c, d, e, f], height) { const n = a * d - b * c, z = v => v + 0; return [d / n, -b / n, c / n, -a / n, (-d * e - c * (height - f)) / n, (b * e + a * (height - f)) / n].map(z); }

/** Where a value goes inside a form box. measure(text, size) gives its width. Returns { size, lines: [{ s, x, y }], fits }. */
export function fitField(text, { w, h, size = 0, multi = false, cells = 0, align = 0 }, measure) {
  const pad = Math.min(2, w * 0.05), room = Math.max(1, w - pad * 2);
  if (cells) { const cell = w / cells, at = Math.min(size || 12, h * 0.8, cell * 1.5), chars = [...text]; return { size: at, fits: chars.length <= cells, lines: chars.map((s, i) => ({ s, x: cell * (i + 0.5) - measure(s, at) / 2, y: h / 2 + at * 0.357 })) }; }
  const x = (s, at) => (align === 2 ? w - pad - measure(s, at) : align === 1 ? (w - measure(s, at)) / 2 : pad);
  if (!multi) { const one = text.replace(/\s*\n\s*/g, ' '); let at = Math.min(size || Math.min(12, h * 0.72), Math.max(4, h * 0.95)); const wide = measure(one, at); if (wide > room) at = Math.max(Math.min(at, 5), at * room / wide); return { size: at, fits: measure(one, at) <= room + 0.5, lines: [{ s: one, x: x(one, at), y: h / 2 + at * 0.357 }] }; }
  let at = size || 12, lines; for (;; at -= 0.5) { lines = wrap(text, room, s => measure(s, at)); if (lines.length * at * LEAD + pad <= h || at <= 5) break; }
  return { size: at, fits: lines.length * at * LEAD <= h + 1, lines: lines.map((s, i) => ({ s, x: x(s, at), y: pad / 2 + at * (BASE + i * LEAD) })) };
}
export function wrap(text, room, width) {
  const out = []; for (const para of text.replace(/\r\n?/g, '\n').split('\n')) { let line = ''; for (let word of para.split(/(?<= )/)) { if (width((line + word).trimEnd()) <= room) { line += word; continue; } if (line) out.push(line.trimEnd()); line = ''; while (word && width(word.trimEnd()) > room) { const c = [...word]; let n = c.length - 1; while (n > 1 && width(c.slice(0, n).join('')) > room) n--; out.push(c.slice(0, Math.max(1, n)).join('')); word = c.slice(Math.max(1, n)).join(''); } line = word; } out.push(line.trimEnd()); } return out;
}

const hex = c => (c?.length === 3 ? '#' + [...c].map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : null);
/** The form boxes of one page, from pdf.js's list. box: [left, top, width, height] in view points. */
export function fieldsOf(list, toView) {
  const out = []; for (const a of list) {
    if (a.subtype !== 'Widget' || a.hidden || a.annotationFlags & 2 || a.annotationFlags & 32) continue; const [x1, y1, x2, y2] = toView(a.rect), box = [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)]; if (box[2] < 1 || box[3] < 1) continue;
    const kind = a.fieldType === 'Tx' ? 'text' : a.fieldType === 'Ch' ? 'choice' : a.fieldType === 'Sig' ? 'sign' : a.fieldType === 'Btn' && a.checkBox ? 'check' : a.fieldType === 'Btn' && a.radioButton ? 'radio' : null; if (!kind) continue; const value = Array.isArray(a.fieldValue) ? a.fieldValue : a.fieldValue ?? '', look = a.defaultAppearanceData ?? {};
    out.push({ id: a.id, name: a.fieldName || a.id, kind, box, value: kind === 'choice' ? [value].flat().filter(Boolean) : String(value), on: a.exportValue ?? a.buttonValue ?? 'Yes', options: (a.options ?? []).map(o => ({ value: o.exportValue, text: o.displayValue })), edit: !!a.combo && !!(a.fieldFlags & 262144), many: !!a.multiSelect, multi: !!a.multiLine, cells: a.comb && a.maxLen ? a.maxLen : 0, max: a.maxLen || 0, align: a.textAlignment || 0, size: look.fontSize || 0, color: hex(look.fontColor) ?? '#000000', label: a.alternativeText || '', locked: !!a.readOnly, must: !!a.required, secret: !!a.password, back: hex(a.backgroundColor), edge: hex(a.borderColor), line: a.borderStyle?.width ?? 1, under: a.borderStyle?.style === 5, drawn: !!a.hasAppearance });
  } return out;
}
/** May this PDF be filled in? flags: pdf.js's list of allowed actions, or null for no limits. Printing and writing by hand gives the same result, so printing is enough. */
export const mayFill = flags => !flags || [4, 8, 32, 256, 2048].some(f => flags.includes(f));
export const outName = name => (name.replace(/\.pdf$/i, '').slice(0, 120) || 'document') + '-filled.pdf';

/* ---------- a signature from a photo ---------- */
/** Keeps ink and drops paper, also when part of the photo is in shadow. color: [r, g, b] or null to keep the ink's own. strength 0 to 1. Returns { rgba, w, h } cut to the ink, or null when there is none. */
export function liftInk(px, w, h, { strength = 0.5, color = null } = {}) {
  const n = w * h, gray = new Float32Array(n), sum = new Float64Array((w + 1) * (h + 1)); for (let i = 0; i < n; i++) gray[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += gray[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; } }
  const r = Math.max(8, Math.round(Math.max(w, h) / 14)), low = 0.24 - strength * 0.18, high = low + 0.16, alpha = new Float32Array(n);                       // ink is clearly darker than the paper around it
  for (let y = 0; y < h; y++) { const t = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const l = Math.max(0, x - r), q = Math.min(w, x + r + 1), mean = (sum[b * (w + 1) + q] - sum[t * (w + 1) + q] - sum[b * (w + 1) + l] + sum[t * (w + 1) + l]) / ((b - t) * (q - l)); alpha[y * w + x] = Math.max(0, Math.min(1, ((mean - gray[y * w + x]) / Math.max(30, mean) - low) / (high - low))); } }
  const seen = new Uint8Array(n), least = Math.max(6, n / 30000), stack = []; for (let s = 0; s < n; s++) { if (seen[s] || !alpha[s]) continue; const group = [s]; seen[s] = 1; stack.push(s); while (stack.length) { const i = stack.pop(), x = i % w; for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < n - w]]) if (ok && !seen[j] && alpha[j]) { seen[j] = 1; stack.push(j); group.push(j); } } if (group.length < least) for (const i of group) alpha[i] = 0; }
  let x1 = w, y1 = h, x2 = -1, y2 = -1; for (let i = 0; i < n; i++) if (alpha[i] > 0.3) { const x = i % w, y = (i - x) / w; x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); } if (x2 < 0) return null; x1 = Math.max(0, x1 - 3); y1 = Math.max(0, y1 - 3); x2 = Math.min(w - 1, x2 + 3); y2 = Math.min(h - 1, y2 + 3);
  const W = x2 - x1 + 1, H = y2 - y1 + 1, rgba = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y + y1) * w + x + x1, o = (y * W + x) * 4; for (let c = 0; c < 3; c++) rgba[o + c] = color ? color[c] : px[i * 4 + c]; rgba[o + 3] = alpha[i] * 255; } return { rgba, w: W, h: H };
}
