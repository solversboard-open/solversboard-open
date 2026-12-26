// Photos in forms and lists: made smaller, kept with records.js, shown, removed. Shared: edit only packages/page/photos.js.
// Words needed in words.js: addPhoto, photoHint, photoN, removePhoto, badPhoto, noRoom. Style: .pics, .thumb, img.full.
import { make, showNumber as N } from './desk.js';
import { newId } from './records.js';
/** A picture as a smaller JPEG on white. */
export async function shrink(file, most = 1400) { const i = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, most / Math.max(i.width, i.height)), c = make('canvas', { width: Math.max(1, Math.round(i.width * k)), height: Math.max(1, Math.round(i.height * k)) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.close?.(); return new Promise((r, no) => c.toBlob(b => (b ? r(b) : no(new Error('no picture'))), 'image/jpeg', 0.82)); }
/** db: Records. most: photos in one record. */
export function photos(db, t, { say, ask }, most = 6) {
  const urls = new Map();
  async function urlOf(id) { if (!urls.has(id)) { const b = await db.picture(id); if (!b) return ''; urls.set(id, URL.createObjectURL(b)); if (urls.size > 300) { const [k, u] = urls.entries().next().value; urls.delete(k); URL.revokeObjectURL(u); } } return urls.get(id); }
  /** Shows photos in a box; with drop each one has a button to take it away, without it a press shows it large. */
  function show(box, ids, drop) { box.replaceChildren(...ids.map((id, i) => { const name = t('photoN', { n: N(i + 1) }), img = make('img', { alt: name }); urlOf(id).then(u => { if (u) img.src = u; }); return make('figure', {}, make('button', { type: 'button', className: 'see', ariaLabel: name, onclick: async () => { const u = await urlOf(id); if (u && !drop) ask({ title: name, body: [make('img', { className: 'full', src: u, alt: name })] }); } }, img), drop && make('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: t('removePhoto', { n: N(i + 1) }), onclick: () => drop(id) })); })); }
  /** What a form needs: { ids, nodes }. ids changes while photos are added and removed. */
  function field(start) {
    const ids = [...start], box = make('div', { className: 'pics' }), file = make('input', { type: 'file', accept: 'image/*', multiple: true, ariaLabel: t('addPhoto'), id: 'f-photo' }), draw = () => { show(box, ids, gone => { ids.splice(ids.indexOf(gone), 1); draw(); }); file.disabled = ids.length >= most; };
    file.onchange = async () => { const l = [...file.files]; file.value = ''; for (const f of l) { if (ids.length >= most) break; try { const b = await shrink(f), k = newId(); if (!await db.savePicture(k, b)) say(t('noRoom')); ids.push(k); } catch { say(t('badPhoto')); } } draw(); }; draw();
    return { ids, nodes: [box, make('label', { className: 'mini pick' }, make('span', { textContent: t('addPhoto') }), file), make('p', { className: 'hint', textContent: t('photoHint', { n: N(most) }) })] };
  }
  return { urlOf, show, field };
}
