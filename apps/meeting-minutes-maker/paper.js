// Pages with text, lines, boxes and pictures. The same pages can be shown on screen and saved as a PDF, so both always match.
// Sizes are in points (72 per inch), measured from the top left. Text comes from Noto Sans; letters it lacks (such as Chinese, Arabic
// or emoji) are drawn by the browser and placed as small pictures.
import { openFont } from './font.js';
import { join, text as ascii } from './bytes.js';

export const A4 = [595.28, 841.89];
export const LETTER = [612, 792];
const through = async (b, kind) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(kind)).arrayBuffer());
const safe = url => { try { return encodeURI(decodeURI(url)).replace(/[()\\]/g, c => '%' + c.charCodeAt(0).toString(16)); } catch { return encodeURI(url).replace(/[()\\]/g, c => '%' + c.charCodeAt(0).toString(16)); } };
export const inflate = b => through(b, new DecompressionStream('deflate-raw'));
export const squeeze = b => through(b, new CompressionStream('deflate'));

/** packed: { regular, bold } and any extra faces, each a compressed font as base64 text. name: another one for each family when a page uses several. */
export async function openFonts(packed, name = 'SB Print') {
  const out = {}; for (const k of Object.keys(packed)) { const b = await inflate(Uint8Array.from(atob(packed[k]), c => c.charCodeAt(0))); out[k] = openFont(b); if (typeof FontFace !== 'undefined' && typeof document !== 'undefined') { out[k].css = EXTRA(k) ? `${name} ${k}` : name; const f = new FontFace(out[k].css, b, { weight: k === 'bold' ? '700' : '400' }); document.fonts.add(await f.load()); } }
  return out;
}

const EXTRA = k => k !== 'regular' && k !== 'bold', faceOf = bold => (typeof bold === 'string' ? bold : bold ? 'bold' : 'regular');               // `bold` can also be the name of an extra face
const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, isMark = c => c >= 0x300 && c <= 0x36f, SOLO = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
let ruler = null, cutter = null; const inkFont = (size, bold) => `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
const inkWidth = (s, bold) => { if (typeof document === 'undefined') return [...s].length * 1000; ruler ??= document.createElement('canvas').getContext('2d'); ruler.font = inkFont(100, bold); return ruler.measureText(s).width * 10; };

export class Paper {
  constructor(fonts, size = A4) { this.fonts = fonts; [this.w, this.h] = size; this.pages = []; this.sizes = []; }
  /** size: [width, height] when this page differs from the others. */
  page(size) { this.pages.push([]); this.sizes.push(size ?? [this.w, this.h]); return this; }
  add(op, page = this.pages.length - 1) { this.pages[page].push(op); }
  /** Splits text into stretches: { glyphs: [{ g, c, x, y, w }], w } from the font, or { ink: text, w } for the browser to draw. Widths per 1000. */
  shape(s, bold) {
    let face = faceOf(bold); s = s.normalize('NFC').replace(/[\t\u2000-\u200a]/g, ' ').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, ''); if (!s) return [];
    const spell = (f, piece) => { const c = [...piece].map(x => x.codePointAt(0)); return c.every(x => f.glyph(x)) ? c : [...piece.normalize('NFD')].map(x => x.codePointAt(0)); };
    if (EXTRA(face)) { const f = this.fonts[face]; if ([...s].some(p => spell(f, p).some(c => !f.glyph(c)))) face = f.fall ?? 'bold'; bold = face; } const f = this.fonts[face]; bold = face === 'bold';      // a line never mixes a fancy face with a plain one; fall: the face to use instead
    if (RIGHT_TO_LEFT.test(s)) return [{ ink: s, bold, w: inkWidth(s, bold) }]; const runs = [], kinds = /^[\x20-\x7e]*$/.test(s) ? [...s] : Intl.Segmenter ? [...(cutter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' })).segment(s)].map(x => x.segment) : s.match(/.[\u0300-\u036f]*/gu) ?? [];
    for (const piece of kinds) {
      const codes = spell(f, piece), last = runs.at(-1);
      if (codes.some(c => !f.glyph(c))) { if (last?.ink) { last.ink += piece; last.w = inkWidth(last.ink, bold); } else runs.push({ ink: piece, bold, w: inkWidth(piece, bold) }); continue; }
      let run = last?.glyphs ? last : null; if (!run) runs.push(run = { glyphs: [], w: 0, face }); let base = null, top = 0;
      for (const c of codes) {
        const g = f.glyph(c), box = f.box(g); if (!isMark(c) || !base || !box) { const w = f.width(g); base = { x: run.w, w, box: box ?? [0, 0, w, 500] }; top = base.box[3]; run.glyphs.push({ g, c, x: run.w, y: 0, w }); run.w += w; continue; }
        const under = box[3] < 100, x = base.x + (base.box[0] + base.box[2]) / 2 - (box[0] + box[2]) / 2, y = under ? 0 : Math.max(0, top + 50 - box[1]); if (!under) top = box[3] + y; run.glyphs.push({ g, c, x, y, w: 0 });     // accents sit centred above or below their letter
      }
    }
    return runs;
  }
  width(s, size, bold) { return this.shape(s, bold).reduce((n, r) => n + r.w, 0) * size / 1000; }
  /** Breaks text into lines that fit. Line breaks in the text are kept. */
  wrap(s, room, size, bold) {
    const out = [];
    for (const para of String(s ?? '').replace(/\r\n?/g, '\n').split('\n')) {
      let line = ''; const words = para.split(/( +)/).flatMap(w => (SOLO.test(w) ? [...w] : [w]));
      for (let w of words) {
        if (!w || this.width((line + w).trimEnd(), size, bold) <= room) { line += w; continue; } if (line.trim()) { out.push(line.trimEnd()); line = ''; } w = w.trimStart();
        while (this.width(w, size, bold) > room) { const c = [...w]; let n = c.length - 1; while (n > 1 && this.width(c.slice(0, n).join(''), size, bold) > room) n--; out.push(c.slice(0, Math.max(1, n)).join('')); w = c.slice(Math.max(1, n)).join(''); } line = w;
      }
      out.push(line.trimEnd());
    }
    return out;
  }
  /** One line of text with its baseline at y. align: 'left', 'right' or 'center' around x. */
  text(s, x, y, { size = 10, bold = false, color = '#000000', align = 'left', page } = {}) { const runs = this.shape(String(s), bold), w = runs.reduce((n, r) => n + r.w, 0) * size / 1000; if (runs.length) this.add({ t: 'text', runs, x: align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, y, size, bold, color }, page); return w; }
  box(x, y, w, h, color, page) { this.add({ t: 'box', x, y, w, h, color }, page); }
  /** Lines and curves: d has only absolute M, L, C and Z commands. line: draw the outline this thick instead of filling. */
  path(d, color, { line = 0, page } = {}) { this.add({ t: 'path', d, color, line }, page); }
  /** picture: a canvas. Set `photo = true` on it to store it as a JPEG, which is much smaller for photos and scans. For many photos, only for PDFs: { width, height, jpeg: bytes, mask: canvas whose see-through parts are cut away }, or { width, height, bits: one bit per dot, 1 = white }. */
  picture(picture, x, y, w, h, page) { this.add({ t: 'picture', picture, x, y, w, h }, page); }

  /** Makes a rectangle of the PDF open a web, email or phone address. */
  link(url, x, y, w, h, page) { this.add({ t: 'link', url, x, y, w, h }, page); }

  /** Makes a rectangle jump to another page of the same PDF, at height top. */
  jump(to, top, x, y, w, h, page) { this.add({ t: 'link', to, top, x, y, w, h }, page); }
  /** An entry in the list of contents that PDF readers show at the side. level: 0, 1, 2 … */
  mark(title, level, y = 0, page = this.pages.length - 1) { (this.marks ??= []).push({ title, level, y, page }); }

  /* ---------- on screen ---------- */
  draw(ctx, n, scale) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, ...this.sizes[n]); ctx.imageSmoothingQuality = 'high'; ctx.fontKerning = 'none'; ctx.textBaseline = 'alphabetic';
    for (const o of this.pages[n]) {
      if (o.t === 'link') continue;
      if (o.t === 'picture') { ctx.drawImage(o.picture, o.x, o.y, o.w, o.h); continue; } if (o.t === 'path') { const p = new Path2D(o.d); if (o.line) { ctx.strokeStyle = o.color; ctx.lineWidth = o.line; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(p); } else { ctx.fillStyle = o.color; ctx.fill(p, 'evenodd'); } continue; } ctx.fillStyle = o.color; if (o.t === 'box') { ctx.fillRect(o.x, o.y, o.w, o.h); continue; } let x = o.x; const k = o.size / 1000;
      for (const r of o.runs) { if (r.ink) { ctx.font = inkFont(o.size, r.bold); ctx.fillText(r.ink, x, o.y); } else { ctx.font = `${r.face === 'bold' ? 700 : 400} ${o.size}px "${this.fonts[r.face].css ?? 'SB Print'}"`; for (const g of r.glyphs) ctx.fillText(String.fromCodePoint(g.c), x + g.x * k, o.y - g.y * k); } x += r.w * k; }
    }
  }

  /* ---------- as a PDF ---------- */
  async pdf({ title = '', lang = 'en' } = {}) {
    const objects = [], put = (head, body) => { objects.push(body ? join([ascii(`${head.replace(/>>$/, '')}/Length ${body.length}>>\nstream\n`), body, ascii('\nendstream')]) : ascii(head)); return objects.length; }, hold = () => { objects.push(null); return objects.length; }, fill = (id, s) => { objects[id - 1] = ascii(s); };
    const num = v => String(+v.toFixed(3)), rgb = c => [1, 3, 5].map(i => num(parseInt(c.slice(i, i + 2), 16) / 255)).join(' '), root = hold(), tree = hold(), names = {}, cuts = {};
    for (const k of Object.keys(this.fonts)) {
      const used = new Map(); for (const p of this.pages) for (const o of p) if (o.t === 'text') for (const r of o.runs) if (r.face === k) for (const g of r.glyphs ?? []) used.set(g.g, g.c); if (!used.size) continue; const f = this.fonts[k], { file, order } = f.cut([...used.keys()]); cuts[k] = new Map(order.map((g, i) => [g, i]));
      const tag = f.name ? 'SBOPEN+' + f.name : EXTRA(k) ? 'SBOPEN+Print-' + k : 'SBOPEN+NotoSans-' + (k === 'bold' ? 'Bold' : 'Regular'), data = put(`<</Filter/FlateDecode/Length1 ${file.length}>>`, await squeeze(file)), about = put(`<</Type/FontDescriptor/FontName/${tag}/Flags 32/FontBBox[${f.frame.join(' ')}]/ItalicAngle 0/Ascent ${Math.round(f.ascent)}/Descent ${Math.round(f.descent)}/CapHeight ${Math.round(f.cap)}/StemV ${k === 'bold' ? 140 : 80}/FontFile2 ${data} 0 R>>`);
      const inner = put(`<</Type/Font/Subtype/CIDFontType2/BaseFont/${tag}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${about} 0 R/CIDToGIDMap/Identity/W[0[${order.map(g => Math.round(f.width(g))).join(' ')}]]>>`), hex = (n, l = 4) => n.toString(16).padStart(l, '0'), utf16 = c => [...String.fromCodePoint(c)].join('').split('').map(x => hex(x.charCodeAt(0))).join(''), list = [...used].map(([g, c]) => `<${hex(cuts[k].get(g))}><${utf16(c)}>`), blocks = []; for (let i = 0; i < list.length; i += 100) blocks.push(`${Math.min(100, list.length - i)} beginbfchar\n${list.slice(i, i + 100).join('\n')}\nendbfchar`);
      const back = put('<</Filter/FlateDecode>>', await squeeze(ascii(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`))); names[k] = put(`<</Type/Font/Subtype/Type0/BaseFont/${tag}/Encoding/Identity-H/DescendantFonts[${inner} 0 R]/ToUnicode ${back} 0 R>>`);
    }
    const dots = async c => { // black and white: one bit per dot, stored as the difference from the row above when that is smaller
      const line = (c.width + 7) >> 3, up = new Uint8Array((line + 1) * c.height); for (let y = 0; y < c.height; y++) { up[y * (line + 1)] = 2; for (let x = 0; x < line; x++) up[y * (line + 1) + 1 + x] = c.bits[y * line + x] - (y ? c.bits[(y - 1) * line + x] : 0); }
      const [a, b] = await Promise.all([squeeze(c.bits), squeeze(up)]), head = `/Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/BitsPerComponent 1/ColorSpace/DeviceGray/Filter/FlateDecode`; return b.length < a.length ? put(`<<${head}/DecodeParms<</Predictor 15/Colors 1/BitsPerComponent 1/Columns ${c.width}>>>>`, b) : put(`<<${head}>>`, a);
    };
    const images = new Map(), mask = async m => { if (!images.has(m)) { const d = m.getContext('2d').getImageData(0, 0, m.width, m.height).data; images.set(m, put(`<</Type/XObject/Subtype/Image/Width ${m.width}/Height ${m.height}/BitsPerComponent 8/ColorSpace/DeviceGray/Filter/FlateDecode>>`, await squeeze(Uint8Array.from({ length: d.length / 4 }, (_, i) => d[i * 4 + 3])))); } return images.get(m); }, image = async c => { if (images.has(c)) return images.get(c); if (c.bits) { const id = await dots(c); images.set(c, id); return id; } if (c.jpeg) { const id = put(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/BitsPerComponent 8/ColorSpace/DeviceRGB/Filter/DCTDecode${c.mask ? `/SMask ${await mask(c.mask)} 0 R` : ''}>>`, c.jpeg); images.set(c, id); return id; } if (c.photo) { const jpeg = Uint8Array.from(atob(c.toDataURL('image/jpeg', 0.88).split(',')[1]), x => x.charCodeAt(0)), id = put(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/BitsPerComponent 8/ColorSpace/DeviceRGB/Filter/DCTDecode>>`, jpeg); images.set(c, id); return id; } const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = d.length / 4, col = new Uint8Array(n * 3), see = new Uint8Array(n); let clear = false; for (let i = 0; i < n; i++) { col[i * 3] = d[i * 4]; col[i * 3 + 1] = d[i * 4 + 1]; col[i * 3 + 2] = d[i * 4 + 2]; see[i] = d[i * 4 + 3]; if (see[i] < 255) clear = true; } const size = `/Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/BitsPerComponent 8/Filter/FlateDecode`, soft = clear ? put(`<<${size}/ColorSpace/DeviceGray>>`, await squeeze(see)) : 0, id = put(`<<${size}/ColorSpace/DeviceRGB${soft ? `/SMask ${soft} 0 R` : ''}>>`, await squeeze(col)); images.set(c, id); return id; };
    const sheets = this.pages.map(hold), key = k => (k === 'regular' ? 'R' : k === 'bold' ? 'B' : 'F' + k);
    for (const [n, p] of this.pages.entries()) {
      const [W, H] = this.sizes[n], out = [], links = [], uses = new Set(), show = (id, x, y, w, h) => { uses.add(id); out.push(`q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(H - y - h)} cm /I${id} Do Q`); };
      for (const o of p) {
        if (o.t === 'link') { links.push(put(`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[o.x, H - o.y - o.h, o.x + o.w, H - o.y].map(num).join(' ')}]${o.url ? `/A<</S/URI/URI(${safe(o.url)})>>` : `/Dest[${sheets[o.to]} 0 R/XYZ null ${num(this.sizes[o.to][1] - o.top)} null]`}>>`)); continue; }
        if (o.t === 'box') { out.push(`${rgb(o.color)} rg ${num(o.x)} ${num(H - o.y - o.h)} ${num(o.w)} ${num(o.h)} re f`); continue; }
        if (o.t === 'path') { const steps = [...o.d.matchAll(/([MLCZ])([^MLCZ]*)/g)].map(([, c, v]) => { const n = (v.match(/-?[\d.]+/g) ?? []).map((x, i) => num(i % 2 ? H - x : +x)); return c === 'Z' ? 'h' : `${n.join(' ')} ${c.toLowerCase()}`; }).join(' '); out.push(o.line ? `${rgb(o.color)} RG ${num(o.line)} w 1 J 1 j ${steps} S` : `${rgb(o.color)} rg ${steps} f*`); continue; }
        if (o.t === 'picture') { show(await image(o.picture), o.x, o.y, o.w, o.h); continue; } let x = o.x; const k = o.size / 1000;
        for (const r of o.runs) { const map = cuts[r.face];
          if (r.ink) { const big = 4, c = document.createElement('canvas'), pad = o.size * 0.3; c.width = Math.ceil((r.w * k + pad * 2) * big); c.height = Math.ceil(o.size * 1.9 * big); const q = c.getContext('2d'); q.scale(big, big); q.font = inkFont(o.size, r.bold); q.fillStyle = o.color; q.fillText(r.ink, pad, o.size * 1.35); show(await image(c), x - pad, o.y - o.size * 1.35, c.width / big, c.height / big); }
          else { out.push(`BT /${key(r.face)} ${num(o.size)} Tf ${rgb(o.color)} rg`); let line = null; const flush = () => { if (line) out.push(`1 0 0 1 ${num(x + line.x * k)} ${num(H - o.y + line.y * k)} Tm <${line.s}> Tj`); line = null; }; for (const g of r.glyphs) { if (!line || g.y !== line.y || Math.abs(line.end - g.x) > 0.01) { flush(); line = { x: g.x, y: g.y, s: '' }; } line.s += map.get(g.g).toString(16).padStart(4, '0'); line.end = g.x + g.w; } flush(); out.push('ET'); }
          x += r.w * k;
        }
      }
      const body = put('<</Filter/FlateDecode>>', await squeeze(ascii(out.join('\n')))); fill(sheets[n], `<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${num(W)} ${num(H)}]/Contents ${body} 0 R${links.length ? `/Annots[${links.map(i => i + ' 0 R').join(' ')}]` : ''}/Resources<</Font<<${Object.entries(names).map(([k, id]) => `/${key(k)} ${id} 0 R`).join('')}>>/XObject<<${[...uses].map(i => `/I${i} ${i} 0 R`).join('')}>>>>>>`);
    }
    const wide = s => '<feff' + [...s].flatMap(c => c.split('')).map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>'; let side = ''; if (this.marks?.length) {                                                             // the contents at the side: a tree of entries, each knows its neighbours
      const top = hold(), l = this.marks.map(m => ({ ...m, id: hold(), kids: [] })), up = [], first = []; for (const m of l) { up.length = Math.min(up.length, m.level); const p = up.at(-1); (p ? p.kids : first).push(m); m.up = p?.id ?? top; up.push(m); }
      const chain = k => k.forEach((m, i) => { fill(m.id, `<</Title${wide(m.title)}/Parent ${m.up} 0 R${i ? `/Prev ${k[i - 1].id} 0 R` : ''}${k[i + 1] ? `/Next ${k[i + 1].id} 0 R` : ''}${m.kids.length ? `/First ${m.kids[0].id} 0 R/Last ${m.kids.at(-1).id} 0 R/Count -${m.kids.length}` : ''}/Dest[${sheets[m.page]} 0 R/XYZ null ${num(this.sizes[m.page][1] - m.y)} null]>>`); chain(m.kids); }); chain(first); fill(top, `<</Type/Outlines/First ${first[0].id} 0 R/Last ${first.at(-1).id} 0 R/Count ${first.length}>>`); side = `/Outlines ${top} 0 R/PageMode/UseOutlines`;
    }
    fill(root, `<</Type/Catalog/Pages ${tree} 0 R${side}/Lang(${lang})/ViewerPreferences<</DisplayDocTitle true>>>>`); fill(tree, `<</Type/Pages/Kids[${sheets.map(i => i + ' 0 R').join(' ')}]/Count ${sheets.length}>>`); const info = put(`<</Title${wide(title)}/Producer(SolversBoard Open)>>`);
    const parts = [ascii('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')], at = []; let size = parts[0].length; objects.forEach((b, i) => { at.push(size); for (const x of [ascii(`${i + 1} 0 obj\n`), b, ascii('\nendobj\n')]) { parts.push(x); size += x.length; } });
    parts.push(ascii(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objects.length + 1}/Root ${root} 0 R/Info ${info} 0 R>>\nstartxref\n${size}\n%%EOF\n`)); return new Blob(parts, { type: 'application/pdf' });
  }
}
