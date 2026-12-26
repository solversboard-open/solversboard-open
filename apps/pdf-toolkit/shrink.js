// Makes the JPEG pictures inside a PDF smaller and leaves everything else as it is.
const nameOf = x => x?.encodedName?.slice(1) ?? '';
/** What can be done with a picture: its size, or null when it must stay (other kinds, printing colours, masks). dict: a map-like PDF dictionary; get(name) looks a value up. */
export function usable(get) {
  if (nameOf(get('Subtype')) !== 'Image' || get('Decode') || get('ImageMask')?.asBoolean?.()) return null;
  let f = get('Filter'); if (f?.asArray) f = f.asArray().length === 1 ? f.asArray()[0] : null; if (nameOf(f) !== 'DCTDecode') return null;
  const cs = get('ColorSpace'), kind = nameOf(cs) || nameOf(cs?.asArray?.()[0]); if (!['DeviceRGB', 'DeviceGray', 'CalRGB', 'CalGray', 'ICCBased'].includes(kind)) return null;
  const w = get('Width')?.asNumber?.(), h = get('Height')?.asNumber?.(); return w > 0 && h > 0 ? { w, h, kind } : null;
}
/** Number of colour parts in a JPEG: 1 grey, 3 colour, 4 for printing. 0 when unknown. */
export function partsOf(b) { for (let i = 2; i + 9 < b.length && b[i] === 0xff;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return b[i + 9]; i += 2 + (b[i + 2] << 8 | b[i + 3]); } return 0; }

/** doc: a pdf-lib document. most: longest side in pixels. Returns how many pictures became smaller. */
export async function shrinkPictures(PDFLib, doc, most, quality, tell = () => {}) {
  const { PDFName, PDFRawStream, PDFNumber } = PDFLib, ctx = doc.context, list = ctx.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream); let n = 0, done = 0;
  for (const [ref, o] of list) {
    const get = k => { const v = o.dict.get(PDFName.of(k)); return v && ctx.lookup(v); }, x = usable(get); tell(++done, list.length); if (!x || o.contents.length < 20000) continue; const parts = partsOf(o.contents); if (parts !== 3 && parts !== 1) continue;
    try {
      const pic = await createImageBitmap(new Blob([o.contents], { type: 'image/jpeg' }), { imageOrientation: 'none', colorSpaceConversion: 'none' }), k = Math.min(1, most / Math.max(pic.width, pic.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, c.width, c.height); pic.close(); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', quality)), w = c.width, h = c.height; c.width = 0; if (!blob || blob.size > o.contents.length * 0.92) continue;
      const dict = o.dict.clone(ctx); dict.set(PDFName.of('Width'), PDFNumber.of(w)); dict.set(PDFName.of('Height'), PDFNumber.of(h)); dict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8)); dict.delete(PDFName.of('DecodeParms')); if (parts === 1) dict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
      ctx.assign(ref, PDFRawStream.of(dict, new Uint8Array(await blob.arrayBuffer()))); n++;
    } catch { /* this one stays as it is */ }
  }
  return n;
}
