// Shelf labels: name, price and a QR code the camera can read again. Sheets of 24 (A4) or 30 (Letter), with thin cutting lines.
import { Report, PAPERS } from './report.js';
import { makeQr } from './qr.js';
const MM = 72 / 25.4, SHEET = { a4: [64, 33.86, 3, 8, 6.46, 13.06, 66.54, 33.86], letter: [66.675, 25.4, 3, 10, 4.76, 12.7, 69.85, 25.4] };
/** What a label says to the camera: the code, or the name when there is none. */
export const labelText = i => i.code || i.name;
export function drawLabels(p, items, o) {
  const [lw, lh, across, down, left, top, sx, sy] = SHEET[o.paper] ?? SHEET.a4, size = PAPERS[o.paper] ?? PAPERS.a4, each = across * down, r = new Report(p, o.type), w = lw * MM, h = lh * MM, pad = h * 0.09;
  items.forEach((x, k) => { const at = k % each; if (!at) p.page(size); const X = (left + (at % across) * sx) * MM, Y = (top + Math.floor(at / across) * sy) * MM, q = makeQr(labelText(x), 'M'), side = Math.min(h - 2 * pad, w * 0.4), cell = side / (q.size + 2); for (const l of [[X, Y, X + w, Y], [X, Y + h, X + w, Y + h], [X, Y, X, Y + h], [X + w, Y, X + w, Y + h]]) r.line(...l);
    for (let b = 0; b < q.size; b++) for (let a = 0; a < q.size; a++) { if (!q.dark(a, b)) continue; let n = 1; while (a + n < q.size && q.dark(a + n, b)) n++; p.box(X + pad + (a + 1) * cell, Y + (h - side) / 2 + (b + 1) * cell, n * cell, cell * 1.02, '#000000'); a += n; }
    const tx = X + pad + side + 4, room = w - side - 2 * pad - 4, z = Math.min(10, h * 0.13), names = o.type.lines(x.name, room, z, true).slice(0, 2), price = x.price ? o.money(x.price) : '', pz = price ? r.fit(price, room, h * 0.23, true) : 0, small = [x.code, x.spot].filter(Boolean).join(' · '); let y = Y + (h - names.length * z * 1.25 - pz * 1.3 - (small ? z * 1.1 : 0)) / 2; for (const l of names) { r.say(l, tx, y, z, { bold: true }); y += z * 1.25; } if (price) { r.say(price, tx, y, pz, { bold: true, color: '#6d28d9' }); y += pz * 1.3; } if (small) r.say(r.cut(small, room, z * 0.8), tx, y, z * 0.8, { color: '#5b5468' }); });
  return p.pages.length;
}
