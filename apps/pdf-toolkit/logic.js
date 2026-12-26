// Pure logic (no DOM, no PDF libraries) so it can be unit tested in Node.

/** "1-3, 5, 8-" -> [0,1,2,4,7...]. Keeps the typed order, drops duplicates. Throws Error with a friendly message. */
export function parseRanges(text, max) {
  const out = [], seen = new Set();
  const parts = String(text).split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new Error('Enter the pages you want, for example 1-3, 5');
  for (const p of parts) {
    const m = p.match(/^(\d*)(?:-(\d*))?$/);
    if (!m || (m[1] === '' && !p.includes('-')) ) throw new Error(`"${p}" is not a page or range`);
    let a = m[1] === '' ? 1 : +m[1];
    let b = p.includes('-') ? (m[2] === '' || m[2] === undefined ? max : +m[2]) : a;
    if (a < 1 || b < 1 || a > max || b > max) throw new Error(`Page ${a > max || b > max ? Math.max(a, b) : 0} does not exist (this PDF has ${max} pages)`);
    if (a > b) [a, b] = [b, a];
    for (let i = a; i <= b; i++) if (!seen.has(i)) { seen.add(i); out.push(i - 1); }
  }
  return out;
}

/** [0,1,2,4,7] -> "1-3, 5, 8" */
export function rangesToText(indices) {
  const s = [...new Set(indices)].sort((a, b) => a - b), parts = [];
  for (let i = 0; i < s.length;) {
    let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    parts.push(j > i ? `${s[i] + 1}-${s[j] + 1}` : `${s[i] + 1}`); i = j + 1;
  }
  return parts.join(', ');
}

/** Split page count n into groups of `size`: chunkPages(5,2) -> [[0,1],[2,3],[4]] */
export function chunkPages(n, size) {
  const out = [], k = Math.max(1, Math.floor(size));
  for (let i = 0; i < n; i += k) out.push(Array.from({ length: Math.min(k, n - i) }, (_, j) => i + j));
  return out;
}

/** Returns a new array with the item at i moved by delta (clamped). */
export function moveItem(arr, i, delta) {
  const j = Math.min(Math.max(i + delta, 0), arr.length - 1), a = arr.slice();
  if (i < 0 || i >= a.length || i === j) return a;
  const [x] = a.splice(i, 1); a.splice(j, 0, x); return a;
}

export const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] }; // points

/** Fit an image inside a page with a margin (points), centred, never distorted. */
export function fitImage(iw, ih, pw, ph, margin = 0) {
  const aw = Math.max(1, pw - 2 * margin), ah = Math.max(1, ph - 2 * margin), s = Math.min(aw / iw, ah / ih);
  const w = iw * s, h = ih * s;
  return { x: (pw - w) / 2, y: (ph - h) / 2, w, h };
}

/** Where to draw watermark text so its centre sits at the right spot. mode: diagonal | center | top | bottom */
export function watermarkPlacement(pw, ph, textW, fontSize, mode) {
  let cx = pw / 2, cy = ph / 2, deg = 0;
  if (mode === 'diagonal') deg = (Math.atan2(ph, pw) * 180) / Math.PI;
  if (mode === 'top') cy = ph - fontSize * 1.5;
  if (mode === 'bottom') cy = fontSize * 1.5;
  const t = (deg * Math.PI) / 180, a = textW / 2, b = fontSize * 0.35;
  return { x: cx - (a * Math.cos(t) - b * Math.sin(t)), y: cy - (a * Math.sin(t) + b * Math.cos(t)), deg };
}

/** Largest font size (<= wanted) that keeps the text within maxW points. */
export function fitFontSize(widthAt1, wanted, maxW) {
  return widthAt1 * wanted <= maxW ? wanted : Math.max(6, Math.floor(maxW / widthAt1));
}

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}

export const hexToRgb01 = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex); const n = m ? parseInt(m[1], 16) : 0x888888; return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

export function baseName(name) { return name.replace(/\.[^.]+$/, '') || 'document'; }

/** Which pages go into which file. how: all | chosen | each | every (n at a time) | parts (cut after the chosen pages). chosen: positions. */
export function filesOf(n, how, chosen = [], every = 1) {
  const all = Array.from({ length: n }, (_, i) => i), pick = [...new Set(chosen)].filter(i => i >= 0 && i < n).sort((a, b) => a - b);
  if (how === 'chosen') return pick.length ? [pick] : []; if (how === 'each') return all.map(i => [i]); if (how === 'every') return n ? chunkPages(n, every || 1) : [];
  if (how === 'parts') { const out = []; let part = []; for (const i of all) { part.push(i); if (pick.includes(i)) { out.push(part); part = []; } } if (part.length) out.push(part); return out; }
  return n ? [all] : [];
}
/** Moves the chosen positions one place (by: -1 or 1), or in front of another place (to). Returns the new order of all positions. */
export function movePages(n, chosen, { by = 0, to = null } = {}) {
  const set = new Set(chosen), order = Array.from({ length: n }, (_, i) => i);
  if (to !== null) { const mine = order.filter(i => set.has(i)), before = order.filter(i => !set.has(i) && i < to), after = order.filter(i => !set.has(i) && i >= to); return [...before, ...mine, ...after]; }
  for (let k = 0; k < n; k++) { const i = by < 0 ? k : n - 1 - k, j = i + by; if (j < 0 || j >= n) continue; if (set.has(order[i]) && !set.has(order[j])) [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}
/** The words of a page number. style: n | of | page | pageof */
export const pageNumber = (style, i, n) => ({ n: `${i}`, of: `${i} / ${n}`, page: `Page ${i}`, pageof: `Page ${i} of ${n}` })[style] ?? `${i}`;
/** Where words go on a page that is shown turned by `turn` degrees: from the place (x, y from the bottom left) as seen to the page's own place. */
export function onTurned(x, y, deg, turn, W, H) {
  const t = ((turn % 360) + 360) % 360; if (t === 90) return { x: W - y, y: x, deg: deg + 90 }; if (t === 180) return { x: W - x, y: H - y, deg: deg + 180 }; if (t === 270) return { x: y, y: H - x, deg: deg + 270 }; return { x, y, deg };
}
