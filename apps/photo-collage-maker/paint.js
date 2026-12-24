// Draws a page from logic.js on a canvas.
import { view } from './logic.js';

const FONTS = { sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', serif: 'Georgia, "Times New Roman", serif', hand: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive' };
export function drawPhoto(x, img, p, i) {
  x.save(); x.beginPath(); if (i.round > 0 && x.roundRect) x.roundRect(i.x, i.y, i.w, i.h, i.round); else x.rect(i.x, i.y, i.w, i.h); if (i.fit !== 'whole') x.clip(); x.translate(i.x + i.w / 2, i.y + i.h / 2); if (i.spin) x.rotate(Math.PI / 2); const v = view(p, i.spin ? i.h : i.w, i.spin ? i.w : i.h, i.fit); x.translate(v.dx, v.dy); x.rotate(p.turn * Math.PI / 2); x.drawImage(img, -p.w * v.k / 2, -p.h * v.k / 2, p.w * v.k, p.h * v.k); x.restore();
}
function drawText(x, i) {
  const set = n => { x.font = `${i.bold ? '700 ' : ''}${n}px ${FONTS[i.font]}`; }; let s = i.s, size = i.size; x.save(); const unit = 100 / size; x.translate(i.x, i.y); x.scale(1 / unit, 1 / unit); size = 100; const max = i.max * unit; set(size); let w = x.measureText(s).width; if (w > max) { size = Math.max(i.middle ? 80 : 45, size * max / w); set(size); }        // drawn large and scaled down: browsers refuse very small letters
  if (x.measureText(s).width > max * 1.001) { const c = [...s]; let n = c.length; const cut = () => (i.middle ? c.slice(0, Math.ceil(n / 2)).join('') + '…' + c.slice(c.length - Math.floor(n / 2)).join('') : c.slice(0, n).join('').trimEnd() + '…'); while (n > 1 && x.measureText(cut()).width > max) n--; s = cut(); } x.fillStyle = i.color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 0); x.restore();
}
function drawBlur(x, img, p, page) { const small = document.createElement('canvas'), k = 28 / Math.max(page.w, page.h); small.width = Math.max(4, Math.round(page.w * k)); small.height = Math.max(4, Math.round(page.h * k)); const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; drawPhoto(s, img, { ...p, x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0, y: 0, w: small.width, h: small.height, fit: 'fill' }); let from = small; for (let n = 0; n < 3; n++) { const c = document.createElement('canvas'); c.width = from.width * 3; c.height = from.height * 3; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(from, 0, 0, c.width, c.height); from = c; } x.drawImage(from, 0, 0, page.w, page.h); }
const dark = c => [1, 3, 5].reduce((n, i, j) => n + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0) < 128;
/** load(index) gives the picture for a photo, or null while it is not ready. */
export async function paint(canvas, page, scale, photos, load, progress) {
  canvas.width = Math.max(1, Math.round(page.w * scale)); canvas.height = Math.max(1, Math.round(page.h * scale)); const x = canvas.getContext('2d'); x.setTransform(canvas.width / page.w, 0, 0, canvas.height / page.h, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.fillStyle = page.back; x.fillRect(0, 0, page.w, page.h);
  const order = page.items.map((i, n) => [i, n]).sort((a, b) => (a[0].t === 'photo' && b[0].t === 'photo' ? a[0].p - b[0].p : a[1] - b[1])); let done = 0;                                                              // the same photo is loaded once, not once per copy
  for (const [i] of order) {
    if (i.t === 'photo') { const r = load(i.p), img = r instanceof Promise ? await r : r; if (img) drawPhoto(x, img, photos[i.p], i); else { x.fillStyle = '#ede9fe'; x.fillRect(i.x, i.y, i.w, i.h); } progress?.(++done); }
    else if (i.t === 'blur') { const r = load(i.p), img = r instanceof Promise ? await r : r; if (img) drawBlur(x, img, photos[i.p], page); } else if (i.t === 'text') drawText(x, i); else if (i.t === 'card') { x.fillStyle = page.back; x.fillRect(i.x, i.y, i.w, i.h); }
    else if (i.t === 'frame') { x.strokeStyle = dark(page.back) ? '#ffffff' : '#1e1038'; x.lineWidth = i.line; x.strokeRect(i.x, i.y, i.w, i.h); }
    else if (i.t === 'cut') { x.strokeStyle = '#8b8b8b'; x.lineWidth = 0.15; if (i.kind === 'lines') x.strokeRect(i.x, i.y, i.w, i.h); else { const n = Math.min(3, i.w / 5, i.h / 5); x.beginPath(); for (const [cx, a] of [[i.x, 1], [i.x + i.w, -1]]) for (const [cy, b] of [[i.y, 1], [i.y + i.h, -1]]) { x.moveTo(cx + a * n, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + b * n); } x.stroke(); } }
  }
}
