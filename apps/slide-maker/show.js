// The show: the same code draws in the app and in the second window for the projector.
import { drawSlide, newPaper, newType } from './draw.js';

const make = (tag, props) => Object.assign(document.createElement(tag), props);
/** A box with two canvases on top of each other, so that one slide can fade into the next. */
export function screenIn(box) { const a = make('canvas', { className: 'under', ariaHidden: 'true' }), b = make('canvas', { className: 'over', ariaHidden: 'true' }); box.replaceChildren(a, b); return { box, under: a, over: b, last: '' }; }
/** Draws slide i of d. black: nothing is seen. pics: Map id → picture. */
export function present(s, d, i, upto, { fonts, type, pics, no, black = false, other = '', locale }) {
  const W = d.shape === 'old' ? 720 : 960, bw = s.box.clientWidth, bh = s.box.clientHeight; if (!bw || !bh || !d.slides[i]) return; const k = Math.min(bw / W, bh / 540), dots = Math.min(2.5, globalThis.devicePixelRatio || 1) * k, w = Math.round(W * dots), h = Math.round(540 * dots), key = `${d.slides[i].id}|${black}`, fade = d.fade && s.last && s.last !== key && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const c of [s.under, s.over]) c.style.cssText = `width:${W * k}px;height:${540 * k}px`; if (fade && s.over.width) { s.under.width = s.over.width; s.under.height = s.over.height; s.under.getContext('2d').drawImage(s.over, 0, 0); }
  if (s.over.width !== w || s.over.height !== h) { s.over.width = w; s.over.height = h; } const x = s.over.getContext('2d'); if (black) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); } else { const p = newPaper(fonts, d); p.page(); drawSlide(p, d, d.slides[i], { pics, type: type ?? newType(fonts), no, upto, best: Math.min(3, dots), show: v => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v), other }); p.draw(x, 0, dots); }
  if (fade) s.over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); s.last = key;
}
/** Pictures from addresses, for drawing. */
export async function loadPictures(urls, into = new Map()) { await Promise.all([...urls].filter(([id]) => !into.has(id)).map(async ([id, u]) => { const i = new Image(); i.src = u; try { await i.decode(); into.set(id, i); } catch { /* it stays a grey box */ } })); return into; }
/** Where the show goes: { i, step } after going on by `by`; slides: how many points each shows one after the other. */
export function go({ i, step }, by, slides, round = false) { if (by > 0) { if (step < slides[i]) return { i, step: step + 1 }; if (i < slides.length - 1) return { i: i + 1, step: 0 }; return round ? { i: 0, step: 0 } : { i, step }; } if (step > 0 && slides[i]) return { i, step: step - 1 }; return i > 0 ? { i: i - 1, step: slides[i - 1] } : { i, step }; }
