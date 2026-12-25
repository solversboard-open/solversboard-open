// Draws subtitles on a picture. The preview and the finished video use this same code.
const SIZES = { s: 0.044, m: 0.058, l: 0.074, xl: 0.096 }, FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
const RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u;
/** "a <i>b</i>" as [{ s, i, b, u }]. state: what is still open from the row before. */
export function parts(row, state = { i: false, b: false, u: false }) { const out = []; for (const x of row.split(/(<\/?[ibu]>)/)) { const m = /^<(\/?)([ibu])>$/.exec(x); if (m) state[m[2]] = !m[1]; else if (x) out.push({ s: x, ...state }); } return out; }
const font = (px, bold, p) => `${p.i ? 'italic ' : ''}${bold || p.b ? 700 : 400} ${px}px ${FONT}`;

/** Rows that fit, each { l: parts, w }. */
function rowsOf(pen, text, px, bold, most) {
  const out = [], state = { i: false, b: false, u: false }, long = p => { pen.font = font(px, bold, p); return pen.measureText(p.s).width; };
  for (const row of text.split('\n')) {
    const words = parts(row, state).flatMap(p => p.s.split(/(?<=\s)/).map(s => ({ ...p, s }))); let l = [], w = 0; const end = () => { while (l.length && !l.at(-1).s.trim()) l.pop(); if (l.length) { l[l.length - 1] = { ...l.at(-1), s: l.at(-1).s.trimEnd() }; out.push({ l, w: l.reduce((n, p) => n + long(p), 0) }); } l = []; w = 0; };
    for (const p of words) { const v = long({ ...p, s: p.s.trimEnd() }); if (w && w + v > most) end(); if (v > most) { for (const c of p.s) { const x = long({ ...p, s: c }); if (w && w + x > most) end(); l.push({ ...p, s: c }); w += x; } continue; } l.push(p); w += long(p); } end();
  } return out;
}
/** Joins neighbouring parts that look the same, so letters that connect stay connected. */
const merge = l => l.reduce((a, p) => { const q = a.at(-1); if (q && q.i === p.i && q.b === p.b && q.u === p.u) q.s += p.s; else a.push({ ...p }); return a; }, []);

/** lines: [{ text, two, top }] shown now. look: { size, colour, back, place, bold }. */
export function draw(pen, w, h, lines, look) {
  if (!lines.length) return; const base = Math.max(8, Math.min(w, h * 1.3) * SIZES[look.size]), most = w * 0.9; pen.save(); pen.textBaseline = 'alphabetic'; pen.textAlign = 'left'; pen.lineJoin = 'round'; const stacks = { top: [], middle: [], bottom: [] };
  for (const c of lines) { const place = c.top ? (look.place === 'top' ? 'bottom' : 'top') : look.place; if (c.text.trim()) stacks[place].push({ text: c.text, px: base }); if (c.two?.trim()) stacks[place].push({ text: c.two, px: base * 0.82 }); }
  for (const [place, list] of Object.entries(stacks)) {
    if (!list.length) continue; const rows = list.flatMap(x => rowsOf(pen, x.text, x.px, look.bold, most).map(r => ({ ...r, px: x.px, rtl: RTL.test(x.text.replace(/<\/?[ibu]>/g, '')) }))), tall = rows.reduce((n, r) => n + r.px * 1.28, 0), edge = h * (h > w * 1.3 ? 0.12 : 0.055); let y = place === 'top' ? edge : place === 'middle' ? (h - tall) / 2 : h - edge - tall;
    if (look.back === 'box') { pen.fillStyle = 'rgba(0,0,0,.72)'; let q = y; for (const r of rows) { const pad = r.px * 0.34; pen.fillRect(Math.round((w - r.w) / 2 - pad), Math.floor(q), Math.round(r.w + pad * 2), Math.ceil(r.px * 1.28)); q += r.px * 1.28; } }
    for (const r of rows) {
      pen.direction = r.rtl ? 'rtl' : 'ltr'; pen.textAlign = r.rtl ? 'right' : 'left'; let x = r.rtl ? (w + r.w) / 2 : (w - r.w) / 2; const by = y + r.px * 0.97, l = merge(r.l);
      for (const pass of [0, 1]) { let q = x; for (const p of l) { pen.font = font(r.px, look.bold, p); const long = pen.measureText(p.s).width; if (!pass) { if (look.back === 'edge') { pen.strokeStyle = 'rgba(0,0,0,.9)'; pen.lineWidth = Math.max(2, r.px * 0.17); pen.strokeText(p.s, q, by); } } else { if (look.back === 'soft') { pen.shadowColor = 'rgba(0,0,0,.85)'; pen.shadowBlur = r.px * 0.22; pen.shadowOffsetY = r.px * 0.05; } pen.fillStyle = look.colour; pen.fillText(p.s, q, by); if (p.u) pen.fillRect(r.rtl ? q - long : q, by + r.px * 0.09, long, Math.max(1, r.px * 0.06)); pen.shadowColor = 'transparent'; pen.shadowBlur = 0; pen.shadowOffsetY = 0; } q += r.rtl ? -long : long; } }
      y += r.px * 1.28;
    }
  } pen.restore();
}
