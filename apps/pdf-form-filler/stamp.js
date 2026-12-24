// Puts what people filled in onto the original PDF. The form boxes become part of the page; everything else in the file stays as it was.
// lib is pdf-lib. pages: one per page, { matrix } from toPage(). taken: ids of boxes whose text we draw ourselves.
// states: id -> chosen state name of tick boxes. overlay(missing): makes the PDF to lay on top (or null), told which tick boxes have no drawing of their own.
export async function stamp(lib, bytes, { pages, taken, states, overlay }) {
  const { PDFDocument, PDFName, PDFDict, PDFRef, PDFStream, PDFArray, pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject } = lib, name = s => PDFName.of(s), doc = await PDFDocument.load(bytes, { updateMetadata: false }), missing = new Set(), all = doc.getPages();
  const nums = (dict, key) => { const v = dict.lookup(name(key)); if (!(v instanceof PDFArray)) return null; const out = v.asArray().map(x => doc.context.lookup(x)?.asNumber?.()); return out.every(Number.isFinite) ? out : null; };
  const draw = (page, ref, matrix) => page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix), drawObject(page.node.newXObject('Sb', ref)), popGraphicsState());
  all.forEach(page => {
    const list = page.node.lookup(name('Annots')); if (!(list instanceof PDFArray)) return; const keep = [];
    for (const ref of list.asArray()) {
      const a = doc.context.lookup(ref); if (!(a instanceof PDFDict) || a.lookup(name('Subtype')) !== name('Widget')) { keep.push(ref); continue; } const id = ref instanceof PDFRef ? `${ref.objectNumber}R${ref.generationNumber || ''}` : '', flags = a.lookup(name('F'))?.asNumber?.() ?? 0; if (taken.has(id) || flags & 2 || flags & 32) continue;
      const ap = a.lookup(name('AP')); let look = ap instanceof PDFDict ? ap.get(name('N')) : undefined; const inner = doc.context.lookup(look), state = states.get(id); if (inner instanceof PDFDict && !(inner instanceof PDFStream)) look = inner.get(state !== undefined ? name(state) : a.lookup(name('AS')) ?? name('Off'));
      const form = doc.context.lookup(look); if (!(form instanceof PDFStream)) { if (state && state !== 'Off') missing.add(id); continue; } const box = nums(form.dict, 'BBox'), rect = nums(a, 'Rect'); if (box?.length !== 4 || rect?.length !== 4) continue; if (!(look instanceof PDFRef)) look = doc.context.register(form); form.dict.set(name('Type'), name('XObject')); form.dict.set(name('Subtype'), name('Form'));
      const m = nums(form.dict, 'Matrix') ?? [1, 0, 0, 1, 0, 0], xs = [], ys = []; for (const x of [box[0], box[2]]) for (const y of [box[1], box[3]]) { xs.push(m[0] * x + m[2] * y + m[4]); ys.push(m[1] * x + m[3] * y + m[5]); } const l = Math.min(...xs), b = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - b; if (!w || !h) continue;
      const sx = Math.abs(rect[2] - rect[0]) / w, sy = Math.abs(rect[3] - rect[1]) / h; draw(page, look, [sx, 0, 0, sy, Math.min(rect[0], rect[2]) - l * sx, Math.min(rect[1], rect[3]) - b * sy]);
    }
    page.node.set(name('Annots'), doc.context.obj(keep));
  });
  doc.catalog.delete(name('AcroForm')); doc.catalog.delete(name('NeedsRendering')); const top = await overlay(missing); if (top) { const src = await PDFDocument.load(top), used = src.getPageIndices().filter(i => src.getPage(i).node.Contents() && pages[i].used), put = await doc.embedPdf(src, used); for (const [k, e] of put.entries()) { await e.embed(); draw(all[used[k]], e.ref, pages[used[k]].matrix); } }
  return doc.save();
}
/** True when the file carries a filled digital signature, which any change makes invalid. */
export function hasSignature(bytes) { const s = new TextDecoder('latin1').decode(bytes); return /\/ByteRange\s*\[/.test(s) && /\/(Type\s*\/Sig\b|SubFilter\s*\/(adbe|ETSI))/.test(s); }
