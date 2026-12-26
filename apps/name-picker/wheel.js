// The wheel: names on slices, drawn with a canvas. Where it stops is decided before it turns.
export const WHEEL = 60;
const TINTS = ['#6d28d9', '#ede9fe', '#8b5cf6', '#ffffff', '#7c3aed', '#ddd6fe'], DARK = new Set(['#6d28d9', '#8b5cf6', '#7c3aed']);
/** turn: how far it is turned, in turns. The pointer is on the right. */
export function drawWheel(c, names, turn) {
  const x = c.getContext('2d'), s = c.width, r = s / 2 - 4, n = names.length; x.clearRect(0, 0, s, s); x.save(); x.translate(s / 2, s / 2); x.rotate(turn * 2 * Math.PI); const a = 2 * Math.PI / n, room = r * 0.68, most = Math.min(r * 0.13, Math.max(9, r * a * 0.62));
  for (let i = 0; i < n; i++) { let k = i % TINTS.length; if (i === n - 1 && k === 0 && n > 1) k = 3; const tint = TINTS[k]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, i * a, (i + 1) * a); x.closePath(); x.fillStyle = tint; x.fill(); x.strokeStyle = '#6d28d9'; x.lineWidth = Math.max(1, s / 500); x.stroke(); x.save(); x.rotate((i + 0.5) * a); x.fillStyle = DARK.has(tint) ? '#ffffff' : '#2e1065'; let z = most; x.font = `600 ${z}px system-ui, sans-serif`; let w = names[i], m = x.measureText(w).width; if (m > room) { z = Math.max(most * 0.6, z * room / m); x.font = `600 ${z}px system-ui, sans-serif`; while (w.length > 2 && x.measureText(w + '…').width > room) w = w.slice(0, -1); if (w !== names[i]) w += '…'; } x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(w, r * 0.94, 0); x.restore(); }
  x.beginPath(); x.arc(0, 0, r * 0.1, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = '#6d28d9'; x.lineWidth = s / 160; x.stroke(); x.restore();
  x.beginPath(); x.moveTo(s - r * 0.12, s / 2); x.lineTo(s, s / 2 - r * 0.07); x.lineTo(s, s / 2 + r * 0.07); x.closePath(); x.fillStyle = '#17121f'; x.fill();
}
/** The turn at which slice i is at the pointer; `inside` from 0.1 to 0.9 is where in the slice. */
export const stopAt = (i, n, inside, from, rounds = 5) => { const end = 1 - (i + inside) / n; return Math.floor(from) + rounds + (end - 0) % 1; };
/** Which slice is at the pointer. */
export const sliceAt = (turn, n) => Math.floor(((1 - (turn % 1)) % 1) * n) % n;
