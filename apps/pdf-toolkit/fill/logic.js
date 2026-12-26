// Placing text on forms and page geometry. No browser features, so it can be tested in Node.
export const LEAD = 1.25;
export const BASE = 1.013;                        // line height, and where the baseline sits in a line, both times the text size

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
