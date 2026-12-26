// How slides look: eight looks in any colour, the layouts, and where everything stands. Sizes in points; a slide is 960 × 540 (or 720 × 540).
import { mix, contrast, readable } from './type.js';

export const LOOKS = ['clean', 'band', 'side', 'card', 'corner', 'classic', 'night', 'full'];
export const COLORS = ['#6d28d9', '#1d4ed8', '#0f766e', '#15803d', '#b45309', '#b91c1c', '#be185d', '#334155', '#111827', '#7c4a03'];
export const FORMS = ['box', 'round', 'oval', 'arrow', 'bubble', 'star', 'triangle', 'line'];
/** The layouts: which places a slide has and what usually goes there. */
export const LAYS = { cover: { t: 'text', s: 'text' }, section: { t: 'text', s: 'text' }, text: { t: 'text', 0: 'text' }, two: { t: 'text', 0: 'text', 1: 'text' }, three: { t: 'text', 0: 'text', 1: 'text', 2: 'text' }, side: { t: 'text', 0: 'text', 1: 'pic' }, flip: { t: 'text', 0: 'pic', 1: 'text' }, big: { 0: 'pic', t: 'text' }, four: { t: 'text', 0: 'pic', 1: 'pic', 2: 'pic', 3: 'pic' }, quote: { 0: 'text', s: 'text' }, fact: { 0: 'text', s: 'text' }, title: { t: 'text' }, blank: {} };
export const isCover = lay => lay === 'cover' || lay === 'section';
const INK = '#1c1530', WHITE = '#ffffff', M = 48;

/** Everything a slide needs to be drawn: colours, decoration ([form, x, y, w, h, colour]), where the title stands. */
export function theme(d, s) {
  const W = d.shape === 'old' ? 720 : 960, H = 540, c = d.color, cover = isCover(s.lay), deep = mix(c, '#000000', 0.32), pale = mix(c, WHITE, 0.9), night = '#15111f', on = contrast(WHITE, c) >= 4 ? WHITE : INK; let bg = WHITE, deco = [], align = 'left', title = [M, 30, W - 2 * M, 72], top = 122, ct = [M + 20, 142, W - 2 * M - 40, 140], cs = [M + 20, 316, W - 2 * M - 40, 110], ca = 'left', titleInk = '', face = '';
  const bare = ['quote', 'fact', 'blank'].includes(s.lay);     // no title, so nothing that belongs to one
  switch (d.look) {
    case 'band': if (cover) { bg = c; deco = [['box', 0, H - 74, W, 74, deep]]; } else { deco = [['box', 0, 0, W, bare ? 16 : 92, c]]; title = [M, 12, W - 2 * M, 68]; titleInk = on; top = 118; } break;
    case 'side': if (cover) { const w = Math.round(W * 0.3); deco = [['box', 0, 0, w, H, c], ['box', w - 14, 0, 14, H, deep]]; ct = [w + 44, 140, W - w - 88, 150]; cs = [w + 44, 310, W - w - 88, 120]; } else deco = [['box', 0, 0, 22, H, c]]; break;
    case 'card': bg = mix(c, WHITE, 0.82); if (cover) { deco = [['card', 70, 80, W - 140, H - 160, WHITE], ['box', W / 2 - 40, 296, 80, 5, c]]; ct = [110, 120, W - 220, 160]; cs = [110, 318, W - 220, 100]; ca = 'center'; } else { face = WHITE; deco = [['card', 28, bare ? 28 : 108, W - 56, H - (bare ? 28 : 108) - 40, WHITE]]; title = [M, 22, W - 2 * M, 72]; top = 126; } break;
    case 'corner': deco = cover ? [['oval', W - 300, -150, 440, 440, mix(c, WHITE, 0.72)], ['oval', W - 190, 300, 320, 320, c], ['oval', -90, H - 120, 200, 200, mix(c, WHITE, 0.86)]] : [['oval', W - 92, -74, 160, 160, mix(c, WHITE, 0.72)], ['oval', W - 34, 40, 62, 62, c]]; if (cover) { ct = [M + 20, 140, W - 360, 170]; cs = [M + 20, 326, W - 360, 100]; } else title = [M, 30, W - 2 * M - 70, 72]; break;
    case 'classic': align = ca = 'center'; if (cover) { const l = (g, t, k) => [['box', g, g, W - 2 * g, t, k], ['box', g, H - g - t, W - 2 * g, t, k], ['box', g, g, t, H - 2 * g, k], ['box', W - g - t, g, t, H - 2 * g, k]]; deco = [...l(20, 5, c), ...l(31, 1.5, c), ['box', W / 2 - 70, 300, 140, 2, c]]; ct = [80, 120, W - 160, 165]; cs = [80, 320, W - 160, 110]; } else { deco = bare ? [] : [['box', M, 104, W - 2 * M, 2, c]]; title = [M, 24, W - 2 * M, 72]; } break;
    case 'night': bg = night; deco = cover ? [['oval', W - 330, 60, 420, 420, mix(c, night, 0.35)], ['oval', W - 250, 140, 260, 260, mix(c, WHITE, 0.12)]] : bare ? [] : [['box', M, 104, 64, 5, mix(c, WHITE, 0.25)]]; if (cover) { ct = [M + 10, 130, W - 420, 180]; cs = [M + 10, 326, W - 420, 100]; } break;
    case 'full': bg = cover ? deep : c; deco = cover ? [['box', M + 20, 300, 96, 6, on]] : [['box', 0, H - 10, W, 10, deep]]; break;
    default: deco = cover ? [['box', 0, H - 26, W, 26, c], ['box', M + 20, 298, 96, 6, c]] : bare ? [] : [['box', M, 30, 48, 6, c]]; if (!cover) { title = [M, 40, W - 2 * M, 66]; top = 124; }
  }
  if (s.bg) { bg = { white: WHITE, pale, main: c, dark: night, pic: '#1b1626' }[s.bg]; deco = []; titleInk = ''; face = ''; }
  const lit = contrast(INK, bg) >= contrast(WHITE, bg), ink = lit ? INK : WHITE, accent = lit ? readable(c, bg) : contrast(mix(c, WHITE, 0.45), bg) >= 4.5 ? mix(c, WHITE, 0.45) : ink;
  if (s.lay === 'big') { deco = []; title = [M, H - 92, W - 2 * M, 92]; titleInk = WHITE; bg = night; }
  return { W, H, M, bg, ink, soft: readable(mix(ink, bg, 0.36), bg), main: c, on, accent, pale, deco, title, titleInk: titleInk || ink, align, ct, cs, ca, top, lit, face: face || bg, cover, end: H - 48, pic: s.bg === 'pic' ? s.bgpic : '' };
}
/** The place of each part of a layout: { t: [x, y, w, h], 0: … }. */
export function places(T, lay) {
  const { W, H, M, top, end } = T, w = W - 2 * M, h = end - top, g = 28, col = (n, i, y = top, k = h) => { const c = (w - g * (n - 1)) / n; return [M + i * (c + g), y, c, k]; }, half = Math.round(w * 0.5);
  switch (lay) {
    case 'cover': case 'section': return { t: T.ct, s: T.cs }; case 'two': return { t: T.title, 0: col(2, 0), 1: col(2, 1) }; case 'three': return { t: T.title, 0: col(3, 0), 1: col(3, 1), 2: col(3, 2) }; case 'side': return { t: T.title, 0: [M, top, half, h], 1: [M + half + g, top, w - half - g, h] }; case 'flip': return { t: T.title, 0: [M, top, w - half - g, h], 1: [W - M - half, top, half, h] };
    case 'big': return { 0: [0, 0, W, H], t: T.title }; case 'four': return { t: T.title, 0: col(4, 0), 1: col(4, 1), 2: col(4, 2), 3: col(4, 3) }; case 'quote': return { 0: [M + 50, 80, w - 100, 240], s: [M + 50, 340, w - 100, 80] }; case 'fact': return { 0: [M, 100, w, 200], s: [M + 40, 312, w - 80, 120] }; case 'title': return { t: T.title }; case 'blank': return {}; default: return { t: T.title, 0: [M, top, w, h] };
  }
}
export const placeOf = (d, s, b) => b.at ?? places(theme(d, s), s.lay)[b.r] ?? [200, 180, 400, 160];
/** How the words of a box are set: the largest and smallest size, weight, place, colours. */
export function manner(T, s, b) {
  const c = T.cover, r = b.r, one = r === 't' ? { max: c ? 58 : 38, min: 18, bold: true, align: c ? T.ca : T.align, v: c ? 'bottom' : 'middle', color: T.titleInk } : r === 's' && c ? { max: 26, min: 13, align: T.ca, v: 'top', color: T.soft } : s.lay === 'quote' ? (r === 's' ? { max: 22, min: 12, align: 'center', v: 'top', color: T.soft } : { max: 42, min: 14, align: 'center', v: 'bottom', color: T.ink }) : s.lay === 'fact' ? (r === 's' ? { max: 30, min: 13, align: 'center', v: 'top', color: T.ink } : { max: 150, min: 20, bold: true, align: 'center', v: 'bottom', color: T.accent }) : { max: r ? 32 : 36, min: 10, align: 'left', v: 'top', color: T.ink, list: r ? 'dot' : '' };
  const name = (k, on) => ({ ink: T.ink, soft: T.soft, main: T.accent, white: WHITE }[k] ?? k) || on, fill = { main: T.main, pale: T.pale, white: WHITE, dark: '#231b36' }[b.fill] ?? b.fill, shaped = !!fill, look = { ...one, fill: fill || '' }; look.color = b.color && !(shaped && b.color === 'ink') ? name(b.color) : shaped ? (contrast(INK, fill) >= contrast(WHITE, fill) && contrast(WHITE, fill) < 4 ? INK : contrast(WHITE, fill) >= 4 ? WHITE : INK) : one.color;
  if (shaped) { look.v = 'middle'; look.list = ''; if (!r || r > '/') look.align = 'center'; look.pad = b.form === 'oval' || b.form === 'star' ? 0.15 : b.form === 'triangle' ? 0.25 : 0; } if (b.align) look.align = b.align; if (b.list !== 'auto') { look.list = b.list === 'none' ? '' : b.list; if (look.list && !b.align) look.align = 'left'; } if (b.size) look.max = look.min = b.size; return look;
}
