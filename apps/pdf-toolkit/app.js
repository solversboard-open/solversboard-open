import { parseRanges, rangesToText, chunkPages, moveItem, PAGE_SIZES, fitImage, watermarkPlacement, fitFontSize, formatBytes, hexToRgb01, baseName, makeZip } from './logic.js';

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
const $ = id => document.getElementById(id);
const MAX_THUMBS = 150;

const TOOLS = [['merge', 'Merge'], ['split', 'Split / extract'], ['organize', 'Rotate & reorder'], ['watermark', 'Watermark'], ['images', 'Photos to PDF'], ['compress', 'Compress']];

// ---------- helpers ----------
const say = (t, bad = false) => { $('msg').textContent = t; $('msg').style.color = bad ? 'var(--sb-bad)' : ''; };
const bytesOf = async file => new Uint8Array(await file.arrayBuffer());
async function busy(label, fn) {
  document.querySelector('.panel:not([hidden])').classList.add('busy'); say(label + '…');
  try { return await fn(); }
  catch (e) { say(e.friendly || e.message || 'Something went wrong.', true); }
  finally { document.querySelectorAll('.panel').forEach(p => p.classList.remove('busy')); }
}
async function openPdf(bytes) {
  try { return await PDFDocument.load(bytes); }
  catch (e) {
    const err = new Error(/encrypt/i.test(e.message) ? 'This PDF is password protected. Remove the password first, then try again.' : 'That file could not be read as a PDF.');
    err.friendly = err.message; throw err;
  }
}
function download(data, name, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const savePdf = async (doc, name, opts) => { const out = await doc.save(opts); download(out, name, 'application/pdf'); return out.length; };
async function pickPdf(file) {
  if (!file || !/pdf$/i.test(file.type || file.name)) { say('Please choose a PDF file.', true); return null; }
  const bytes = await bytesOf(file), doc = await openPdf(bytes);
  return { name: file.name, bytes, pages: doc.getPageCount() };
}
async function renderThumbs(bytes, onTile) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
  for (let i = 1; i <= Math.min(pdf.numPages, MAX_THUMBS); i++) {
    const page = await pdf.getPage(i), w = page.getViewport({ scale: 1 }).width, vp = page.getViewport({ scale: 140 / w });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    onTile(i - 1, c);
  }
  pdf.destroy();
}
function wireDrop(key, handler) {
  const zone = document.querySelector(`[data-drop="${key}"]`), input = document.querySelector(`[data-input="${key}"]`);
  input.addEventListener('change', e => { handler([...e.target.files]); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('sb-over'); }));
  ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove('sb-over'); }));
  zone.addEventListener('drop', e => handler([...e.dataTransfer.files]));
}
function renderList(ul, items, label, move, remove) {
  ul.replaceChildren(...items.map((it, i) => {
    const li = document.createElement('li');
    const n = Object.assign(document.createElement('span'), { className: 'n', textContent: label(it, i) });
    const mk = (txt, aria, fn, dis) => { const b = Object.assign(document.createElement('button'), { className: 'sb-btn sb-secondary mini', textContent: txt, disabled: dis }); b.setAttribute('aria-label', aria); b.onclick = fn; return b; };
    li.append(n, mk('↑', 'Move up', () => move(i, -1), i === 0), mk('↓', 'Move down', () => move(i, 1), i === items.length - 1), mk('✕', 'Remove', () => remove(i)));
    return li;
  }));
}

// ---------- merge ----------
let mergeItems = [];
function drawMerge() {
  renderList($('mergeList'), mergeItems, it => `${it.name} · ${it.pages} page${it.pages === 1 ? '' : 's'} · ${formatBytes(it.bytes.length)}`,
    (i, d) => { mergeItems = moveItem(mergeItems, i, d); drawMerge(); }, i => { mergeItems.splice(i, 1); drawMerge(); });
  $('mergeGo').disabled = mergeItems.length < 2;
}
wireDrop('merge', async files => { await busy('Reading', async () => { let skipped = 0; for (const f of files) { const p = await pickPdf(f); if (p) mergeItems.push(p); else skipped++; } drawMerge(); say(skipped ? `${skipped} file${skipped === 1 ? ' was' : 's were'} skipped because ${skipped === 1 ? 'it is' : 'they are'} not a PDF.` : '', skipped > 0); }); });
$('mergeGo').onclick = () => busy('Merging', async () => {
  const out = await PDFDocument.create();
  for (const it of mergeItems) { const src = await openPdf(it.bytes); (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p)); }
  const n = await savePdf(out, 'merged.pdf'); say(`Saved merged.pdf: ${out.getPageCount()} pages, ${formatBytes(n)}.`);
});

// ---------- split ----------
let split = null, splitSel = new Set();
function drawSplitSel() {
  document.querySelectorAll('#splitThumbs .tile').forEach(t => t.classList.toggle('sel', splitSel.has(+t.dataset.i)));
  $('splitRange').value = rangesToText([...splitSel]);
}
wireDrop('split', async files => {
  const p = await busy('Reading', () => pickPdf(files[0])); if (!p) return;
  split = p; splitSel = new Set(); $('splitBody').hidden = false; say('');
  $('splitInfo').textContent = `${p.name} · ${p.pages} pages`; $('splitN').max = p.pages;
  const box = $('splitThumbs'); box.replaceChildren();
  for (let i = 0; i < p.pages; i++) {
    const t = document.createElement('button'); t.type = 'button'; t.className = 'tile pick'; t.dataset.i = i;
    t.innerHTML = `<div class="ph">${i < MAX_THUMBS ? '…' : ''}</div><div class="pg">Page ${i + 1}</div>`;
    t.onclick = () => { splitSel.has(i) ? splitSel.delete(i) : splitSel.add(i); drawSplitSel(); };
    box.append(t);
  }
  drawSplitSel();
  renderThumbs(p.bytes, (i, c) => { const t = box.children[i]; if (t && split === p) t.querySelector('.ph').replaceWith(c); }).catch(() => {});
});
$('splitRange').addEventListener('change', () => { try { splitSel = new Set(parseRanges($('splitRange').value, split.pages)); say(''); drawSplitSel(); } catch (e) { say(e.message, true); } });
const subset = async (src, idxs) => { const d = await PDFDocument.create(); (await d.copyPages(src, idxs)).forEach(p => d.addPage(p)); return d; };
$('splitExtract').onclick = () => busy('Extracting', async () => {
  const idxs = $('splitRange').value.trim() ? parseRanges($('splitRange').value, split.pages) : [...splitSel].sort((a, b) => a - b);
  if (!idxs.length) throw new Error('Choose at least one page first.');
  const n = await savePdf(await subset(await openPdf(split.bytes), idxs), `${baseName(split.name)}-pages.pdf`); say(`Saved ${idxs.length} page${idxs.length === 1 ? '' : 's'} (${formatBytes(n)}).`);
});
async function splitZip(groups, label) {
  const src = await openPdf(split.bytes), files = [], base = baseName(split.name), w = String(groups.length).length;
  for (let g = 0; g < groups.length; g++) files.push({ name: `${base}-${label}${String(g + 1).padStart(w, '0')}.pdf`, data: await (await subset(src, groups[g])).save() });
  download(makeZip(files), `${base}-split.zip`); say(`Saved ${files.length} PDFs in ${base}-split.zip.`);
}
$('splitEach').onclick = () => busy('Splitting', () => splitZip(chunkPages(split.pages, 1), 'page-'));
$('splitEveryN').onclick = () => busy('Splitting', () => splitZip(chunkPages(split.pages, +$('splitN').value || 1), 'part-'));

// ---------- organize ----------
let org = null, orgPages = [];
function drawOrg() {
  const box = $('orgThumbs'); box.replaceChildren();
  orgPages.forEach((pg, pos) => {
    const t = document.createElement('div'); t.className = 'tile' + (pg.del ? ' del' : '');
    const ph = document.createElement('div'); ph.className = 'ph';
    if (pg.canvas) { pg.canvas.style.transform = `rotate(${pg.rot}deg)`; ph.className = ''; ph.style.cssText = 'display:grid;place-items:center;height:130px;overflow:hidden'; ph.append(pg.canvas); pg.canvas.style.maxHeight = '120px'; pg.canvas.style.width = 'auto'; } else ph.textContent = pg.i < MAX_THUMBS ? '…' : '';
    const label = Object.assign(document.createElement('div'), { className: 'pg', textContent: `Page ${pg.i + 1}${pg.rot ? ` · ${pg.rot}°` : ''}${pg.del ? ' · deleted' : ''}` });
    const acts = document.createElement('div'); acts.className = 'acts';
    const b = (txt, aria, fn) => { const x = Object.assign(document.createElement('button'), { type: 'button', textContent: txt }); x.setAttribute('aria-label', aria); x.onclick = fn; acts.append(x); };
    b('◀', 'Move earlier', () => { orgPages = moveItem(orgPages, pos, -1); drawOrg(); });
    b('⟲', 'Rotate left', () => { pg.rot = (pg.rot + 270) % 360; drawOrg(); });
    b('⟳', 'Rotate right', () => { pg.rot = (pg.rot + 90) % 360; drawOrg(); });
    b(pg.del ? '↩' : '🗑', pg.del ? 'Restore' : 'Delete', () => { pg.del = !pg.del; drawOrg(); });
    b('▶', 'Move later', () => { orgPages = moveItem(orgPages, pos, 1); drawOrg(); });
    t.append(ph, label, acts); box.append(t);
  });
}
wireDrop('organize', async files => {
  const p = await busy('Reading', () => pickPdf(files[0])); if (!p) return;
  org = p; orgPages = Array.from({ length: p.pages }, (_, i) => ({ i, rot: 0, del: false, canvas: null })); say('');
  $('orgBody').hidden = false; $('orgInfo').textContent = `${p.name} · ${p.pages} pages. Use the buttons under each page.`; drawOrg();
  renderThumbs(p.bytes, (i, c) => { if (org !== p) return; const pg = orgPages.find(x => x.i === i); if (pg) { pg.canvas = c; drawOrg(); } }).catch(() => {});
});
$('orgSave').onclick = () => busy('Saving', async () => {
  const keep = orgPages.filter(p => !p.del);
  if (!keep.length) throw new Error('All pages are deleted. Restore at least one.');
  const src = await openPdf(org.bytes), out = await PDFDocument.create();
  const copied = await out.copyPages(src, keep.map(p => p.i));
  copied.forEach((page, k) => { page.setRotation(degrees((page.getRotation().angle + keep[k].rot) % 360)); out.addPage(page); });
  const n = await savePdf(out, `${baseName(org.name)}-edited.pdf`); say(`Saved ${keep.length} pages (${formatBytes(n)}).`);
});

// ---------- watermark ----------
let wm = null;
wireDrop('watermark', async files => { const p = await busy('Reading', () => pickPdf(files[0])); if (!p) return; wm = p; say(''); $('wmBody').hidden = false; $('wmInfo').textContent = `${p.name} · ${p.pages} pages`; });
$('wmGo').onclick = () => busy('Adding', async () => {
  const text = $('wmText').value.trim(), nums = $('wmNums').checked, on = $('wmOn').checked;
  if (!on && !nums) throw new Error('Choose a watermark, page numbers, or both.');
  if (on && !text) throw new Error('Type the watermark text.');
  const doc = await openPdf(wm.bytes), bold = await doc.embedFont(StandardFonts.HelveticaBold), plain = await doc.embedFont(StandardFonts.Helvetica);
  const [r, g, b] = hexToRgb01($('wmColor').value), opacity = +$('wmOpacity').value / 100, pages = doc.getPages();
  try {
    pages.forEach((page, i) => {
      const { width, height } = page.getSize();
      if (on) {
        const fs = fitFontSize(bold.widthOfTextAtSize(text, 1), +$('wmSize').value || 64, ($('wmMode').value === 'diagonal' ? Math.hypot(width, height) : width) * 0.85);
        const pl = watermarkPlacement(width, height, bold.widthOfTextAtSize(text, fs), fs, $('wmMode').value);
        page.drawText(text, { x: pl.x, y: pl.y, size: fs, font: bold, color: rgb(r, g, b), opacity, rotate: degrees(pl.deg) });
      }
      if (nums) { const t = `Page ${i + 1} of ${pages.length}`, w = plain.widthOfTextAtSize(t, 10); page.drawText(t, { x: (width - w) / 2, y: 18, size: 10, font: plain, color: rgb(0.3, 0.3, 0.3) }); }
    });
  } catch { throw new Error('The watermark can only use letters, numbers and common punctuation (no emoji or non-Latin letters yet).'); }
  const n = await savePdf(doc, `${baseName(wm.name)}-marked.pdf`); say(`Saved ${baseName(wm.name)}-marked.pdf (${formatBytes(n)}).`);
});

// ---------- photos to pdf ----------
let imgs = [];
function drawImgs() {
  renderList($('imgList'), imgs, it => `${it.name} · ${formatBytes(it.size)}`, (i, d) => { imgs = moveItem(imgs, i, d); drawImgs(); }, i => { imgs.splice(i, 1); drawImgs(); });
  $('imgGo').disabled = imgs.length < 1;
}
wireDrop('images', files => { files.filter(f => f.type.startsWith('image/')).forEach(f => imgs.push(f)); drawImgs(); say(''); });
async function embedImage(doc, file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  const png = file.type === 'image/png', ctx = c.getContext('2d');
  if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(bmp, 0, 0); bmp.close();
  const blob = await new Promise(res => c.toBlob(res, png ? 'image/png' : 'image/jpeg', 0.92));
  const data = new Uint8Array(await blob.arrayBuffer());
  return { img: png ? await doc.embedPng(data) : await doc.embedJpg(data), w: c.width, h: c.height };
}
$('imgGo').onclick = () => busy('Creating PDF', async () => {
  const doc = await PDFDocument.create(), size = $('imgSize').value, margin = +$('imgMargin').value;
  for (const f of imgs) {
    let e; try { e = await embedImage(doc, f); } catch { throw new Error(`"${f.name}" could not be read as an image.`); }
    const [pw, ph] = size === 'fit' ? [e.w, e.h] : PAGE_SIZES[size].slice().sort((a, b) => (e.w > e.h ? b - a : a - b));
    const page = doc.addPage([pw, ph]), r = fitImage(e.w, e.h, pw, ph, size === 'fit' ? 0 : margin);
    page.drawImage(e.img, { x: r.x, y: r.y, width: r.w, height: r.h });
  }
  const n = await savePdf(doc, 'photos.pdf'); say(`Saved photos.pdf: ${imgs.length} page${imgs.length === 1 ? '' : 's'}, ${formatBytes(n)}.`);
});

// ---------- compress ----------
let cmp = null;
const syncCmp = () => { const s = $('cmpMode').value === 'strong'; $('cmpQ1').hidden = $('cmpQ2').hidden = !s; $('cmpNote').textContent = s ? 'Strong compression turns each page into a picture, so text can no longer be selected or searched. Keep your original.' : 'Light compression rewrites the file more efficiently and keeps text sharp, but savings are usually small.'; };
$('cmpMode').addEventListener('change', syncCmp); syncCmp();
wireDrop('compress', async files => { const p = await busy('Reading', () => pickPdf(files[0])); if (!p) return; cmp = p; say(''); $('cmpBody').hidden = false; $('cmpInfo').textContent = `${p.name} · ${p.pages} pages · ${formatBytes(p.bytes.length)}`; });
$('cmpGo').onclick = () => busy('Compressing', async () => {
  let out;
  if ($('cmpMode').value === 'light') {
    const doc = await openPdf(cmp.bytes); out = await doc.save({ useObjectStreams: true });
  } else {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: cmp.bytes.slice() }).promise, doc = await PDFDocument.create();
    const scale = +$('cmpDpi').value / 72, q = +$('cmpQ').value;
    for (let i = 1; i <= pdf.numPages; i++) {
      say(`Compressing page ${i} of ${pdf.numPages}…`);
      const page = await pdf.getPage(i), base = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q));
      const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      doc.addPage([base.width, base.height]).drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
      c.width = c.height = 0;
    }
    pdf.destroy(); out = await doc.save({ useObjectStreams: true });
  }
  if (out.length >= cmp.bytes.length) { say(`This file is already small: the result (${formatBytes(out.length)}) was not smaller than the original (${formatBytes(cmp.bytes.length)}), so nothing was saved.`); return; }
  download(out, `${baseName(cmp.name)}-compressed.pdf`, 'application/pdf');
  say(`Saved ${baseName(cmp.name)}-compressed.pdf: ${formatBytes(cmp.bytes.length)} → ${formatBytes(out.length)} (${Math.round((1 - out.length / cmp.bytes.length) * 100)}% smaller).`);
});

// ---------- tabs + offline ----------
if (typeof document !== 'undefined') {
  const bar = $('tabs');
  TOOLS.forEach(([k, label], n) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', n === 0);
    b.onclick = () => { bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); TOOLS.forEach(([id]) => { $('p-' + id).hidden = id !== k; }); say(''); };
    bar.append(b);
  });
  $('p-merge').hidden = false;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => { $('offline-note').hidden = false; }).catch(() => {});
}
