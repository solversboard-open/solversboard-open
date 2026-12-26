// Draws a film at any moment: the same code for the picture on the page and for the finished video.
import { at, placePhoto, wrap } from './logic.js';

const FACE = { type: '"Courier New",Courier,"Liberation Mono",monospace' }, REST = ',system-ui,"Segoe UI",Roboto,"Noto Sans",sans-serif';
/** css: the names of the loaded faces { clear, plain, book, hand }. */
export const setFaces = css => { FACE.clear = `"${css.clear}"${REST}`; FACE.plain = `"${css.plain}"${REST}`; FACE.book = `"${css.book}",Georgia,serif`; FACE.hand = `"${css.hand}","Snell Roundhand",cursive`; };
const light = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255; }, rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }, ease = v => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); }, canvasOf = (w, h) => { const c = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const softer = c => { const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height), w = c.width, h = c.height, p = d.data, q = new Float32Array(p.length), R = 3; for (let n = 0; n < 2; n++) { for (const [sx, sy] of [[1, 0], [0, 1]]) { for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) for (let k = 0; k < 3; k++) { let s = 0; for (let r = -R; r <= R; r++) s += p[(Math.min(h - 1, Math.max(0, y + sy * r)) * w + Math.min(w - 1, Math.max(0, X + sx * r))) * 4 + k]; q[(y * w + X) * 4 + k] = s / (2 * R + 1); } for (let i = 0; i < p.length; i++) if (i % 4 !== 3) p[i] = q[i]; } } x.putImageData(d, 0, 0); return c; };
const toneOf = (c, tone) => { if (!tone) return c; const x = c.getContext('2d', { willReadFrequently: true }), S = 256; for (let y = 0; y < c.height; y += S) { const d = x.getImageData(0, y, c.width, Math.min(S, c.height - y)), p = d.data; for (let i = 0; i < p.length; i += 4) { const g = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; if (tone === 'bw') p[i] = p[i + 1] = p[i + 2] = g; else { p[i] = p[i] * 0.45 + (g * 1.02 + 28) * 0.55; p[i + 1] = p[i + 1] * 0.45 + (g * 0.95 + 14) * 0.55; p[i + 2] = p[i + 2] * 0.45 + g * 0.8 * 0.55; } } x.putImageData(d, 0, y); } return c; };

export class Painter {
  /** load(pic) gives a drawable picture with width and height, or null. */
  constructor(d, line, W, H, load) { Object.assign(this, { d, line, W, H, load, ready: new Map(), layouts: new Map(), A: canvasOf(W, H), B: canvasOf(W, H) }); this.a = this.A.getContext('2d', { alpha: false }); this.b = this.B.getContext('2d', { alpha: false }); for (const p of [this.a, this.b]) p.imageSmoothingQuality = 'medium'; }
  /** Another film or another line, with everything that is still right. */
  use(d, line) { if (d.look !== this.d.look) this.layouts.clear(); if (d.look.tone !== this.d.look.tone) this.ready.clear(); this.d = d; this.line = line; }
  async photo(s) {
    const key = `${s.pic}|${s.turn}|${s.fit}`; if (this.ready.has(key)) { const r = this.ready.get(key); this.ready.delete(key); this.ready.set(key, r); return r; }
    const make = (async () => {
      const i = await this.load(s.pic); if (!i) return null; const turned = s.turn % 2, iw = i.width, ih = i.height, w = turned ? ih : iw, h = turned ? iw : ih, { W, H } = this, whole = placePhoto({ ...s, move: 'none' }, iw, ih, W, H, 0, false).whole, k = Math.min(1, (whole ? Math.min(W / w, H / h) * 1.06 : Math.max(W / w, H / h) * 1.14)), c = canvasOf(w * k, h * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(s.turn * Math.PI / 2); x.drawImage(i, -(turned ? c.height : c.width) / 2, -(turned ? c.width : c.height) / 2, turned ? c.height : c.width, turned ? c.width : c.height); toneOf(c, this.d.look.tone);
      let back = null; if (whole) { const S = 44 / Math.max(W, H), t = canvasOf(W * S, H * S), y = t.getContext('2d', { willReadFrequently: true }), q = Math.max(t.width / w, t.height / h) * 1.1; y.imageSmoothingQuality = 'high'; y.drawImage(c, (t.width - w * q) / 2, (t.height - h * q) / 2, w * q, h * q); softer(t); back = canvasOf(W / 3, H / 3); const z = back.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(t, 0, 0, back.width, back.height); z.fillStyle = 'rgba(0,0,0,.28)'; z.fillRect(0, 0, back.width, back.height); }
      i.close?.(); return { c, w, h, back };
    })(); this.ready.set(key, make); while (this.ready.size > 6) this.ready.delete(this.ready.keys().next().value); try { return await make; } catch { this.ready.delete(key); return null; }
  }
  layout(s) {
    const key = [s.id, s.big, s.small, s.scale, s.kind].join('|'); if (this.layouts.has(key)) return this.layouts.get(key); const { W, H, d } = this, words = s.kind === 'words', m = Math.min(W, H), room = W * (d.shape === 'wide' ? 0.8 : 0.86), most = H * (words ? 0.84 : 0.5), L = d.look, gap = 1.22; let z = m * (words ? 0.125 : 0.07) * s.scale * (L.big === 'hand' && words ? 1.25 : 1), out = null;
    for (let n = 0; n < 30; n++, z *= 0.93) { const face = words ? L.big : L.face, f1 = `${face === 'type' || face === 'clear' ? '700 ' : ''}${z.toFixed(1)}px ${FACE[face]}`, z2 = z * (words ? (L.big === 'hand' ? 0.4 : 0.48) : 0.68), f2 = `${z2.toFixed(1)}px ${FACE[L.face === 'clear' ? 'plain' : L.face]}`, p = this.a; const lines = []; for (const [t, f, q] of [[s.big, f1, z], [s.small, f2, z2]]) if (t.trim()) { p.font = f; for (const l of wrap(t, room, x => p.measureText(x).width)) lines.push({ l, f, z: q, w: p.measureText(l).width, gap: lines.length && lines.at(-1).f !== f ? q * 0.45 : 0 }); } const h = lines.reduce((a, l) => a + l.z * gap + l.gap, 0); out = { lines, h, gap }; if (h <= most && lines.every(l => l.w <= room * 1.01) && (z < m * 0.05 || lines.filter(l => l.z === z).length <= (words ? 6 : 4))) break; }
    this.layouts.set(key, out); return out;
  }
  words(p, s, k) {
    const o = this.layout(s); if (!o.lines.length || k <= 0) return; const { W, H, d } = this, L = d.look, edge = H * (d.shape === 'tall' ? 0.1 : 0.075), top = s.place === 'top' ? edge : s.place === 'middle' ? (H - o.h) / 2 : H - edge - o.h, on = s.kind === 'photo', dark = light(L.ink) > 0.5, back = dark ? '#000000' : '#ffffff', rise = (1 - ease(k)) * H * 0.025; p.save(); p.globalAlpha = ease(k);
    if (on && L.cap === 'shade') { const pad = o.h * 0.9 + H * 0.05, a = top - pad, b = top + o.h + pad, g = p.createLinearGradient(0, a, 0, b), solid = rgba(back, 0.62), none = rgba(back, 0); g.addColorStop(0, s.place === 'top' ? solid : none); g.addColorStop(0.5, solid); g.addColorStop(1, s.place === 'bottom' ? solid : none); p.fillStyle = g; p.fillRect(0, s.place === 'top' ? 0 : a, W, s.place === 'bottom' ? H - a : s.place === 'top' ? b : b - a); }
    p.translate(0, rise); if (on && L.cap === 'box') { const w = Math.max(...o.lines.map(l => l.w)), x = o.lines[0].z * 0.6, r = o.lines[0].z * 0.3; p.fillStyle = rgba(L.a, 0.93); p.beginPath(); const X = (W - w) / 2 - x, Y = top - x * 0.7, ww = w + 2 * x, hh = o.h + x * 1.4; if (p.roundRect) p.roundRect(X, Y, ww, hh, r); else p.rect(X, Y, ww, hh); p.fill(); }
    if (on && L.cap === 'plain') { p.shadowColor = rgba(back, 0.85); p.shadowBlur = o.lines[0].z * 0.28; } p.fillStyle = L.ink; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; let y = top; for (const l of o.lines) { y += l.gap; p.font = l.f; p.fillText(l.l, W / 2, y + l.z * 0.96); y += l.z * o.gap; } p.restore();
  }
  /** One slide at a moment, on its own layer. */
  async slide(p, x, t) {
    const { W, H, d } = this, s = x.s, k = Math.min(1, Math.max(0, (t - x.from) / Math.max(0.01, x.to - x.from))); p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; const i = s.kind === 'photo' ? await this.photo(s) : null, g = p.createLinearGradient(0, 0, W * 0.6, H); g.addColorStop(0, d.look.a); g.addColorStop(1, d.look.b); p.fillStyle = g; p.fillRect(0, 0, W, H);
    if (i) { const q = placePhoto(s, s.turn % 2 ? i.h : i.w, s.turn % 2 ? i.w : i.h, W, H, k, d.move, x.i); if (q.whole && i.back) p.drawImage(i.back, 0, 0, W, H); p.drawImage(i.c, q.x, q.y, q.w, q.h); } this.words(p, s, (t - x.a - x.soft * 0.1) / 0.6);
  }
  /** A word for what is seen; the same word means the same picture. */
  seen(t) { const q = at(this.line, t), { d, line } = this; if (!q) return 'none'; const x = q.now, s = x.s, moves = s.kind === 'photo' && (s.move === 'auto' ? d.move : s.move !== 'none'), edge = d.fade && (t < 0.5 || t > line.total - 1); return q.next || moves || edge || ((s.big || s.small) && t - x.a - x.soft * 0.1 < 0.6) ? 'at' + t.toFixed(4) : s.id; }
  /** Draws the whole picture. was: what the pen shows already. */
  async draw(pen, t, was = null, force = false) {
    const key = this.seen(t); if (key === was && !force) return key; const { W, H, d, line, A, B, a, b } = this, q = at(line, t); pen.globalAlpha = 1; pen.fillStyle = '#000'; if (!q) { pen.fillRect(0, 0, W, H); return key; }
    await this.slide(a, q.now, t); if (q.next) await this.slide(b, q.next, t); else { const n = line.list[q.now.i + 1]; if (n?.s.kind === 'photo' && t > q.now.a) this.photo(n.s); }
    if (!q.next) pen.drawImage(A, 0, 0); else {
      const k = ease(q.k), how = q.next.change; pen.fillRect(0, 0, W, H); pen.save();
      if (how === 'push') { pen.drawImage(A, -k * W, 0); pen.drawImage(B, (1 - k) * W, 0); } else if (how === 'slide') { pen.drawImage(A, -k * W * 0.25, 0); pen.fillStyle = `rgba(0,0,0,${0.4 * k})`; pen.fillRect(0, 0, W, H); pen.drawImage(B, (1 - k) * W, 0); } else if (how === 'zoom') { const z = 1 + 0.25 * k, y = 0.88 + 0.12 * k; pen.drawImage(A, W / 2 * (1 - z), H / 2 * (1 - z), W * z, H * z); pen.globalAlpha = k; pen.drawImage(B, W / 2 * (1 - y), H / 2 * (1 - y), W * y, H * y); }
      else if (how === 'wipe') { pen.drawImage(A, 0, 0); pen.beginPath(); const e = k * (W + H * 0.3); pen.moveTo(0, 0); pen.lineTo(e, 0); pen.lineTo(e - H * 0.3, H); pen.lineTo(0, H); pen.clip(); pen.drawImage(B, 0, 0); } else if (how === 'circle') { pen.drawImage(A, 0, 0); pen.beginPath(); pen.arc(W / 2, H / 2, k * Math.hypot(W, H) / 2 + 0.01, 0, 7); pen.clip(); pen.drawImage(B, 0, 0); } else if (how === 'black') { pen.globalAlpha = Math.abs(1 - 2 * q.k); pen.drawImage(q.k < 0.5 ? A : B, 0, 0); } else { pen.drawImage(A, 0, 0); pen.globalAlpha = k; pen.drawImage(B, 0, 0); }
      pen.restore();
    }
    if (d.fade) { const dark = Math.max(1 - t / 0.5, 1 - (line.total - t) / 1); if (dark > 0) { pen.fillStyle = `rgba(0,0,0,${Math.min(1, dark)})`; pen.fillRect(0, 0, W, H); } } return key;
  }
}
