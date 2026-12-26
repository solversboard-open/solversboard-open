import { STANDARDS, SHEETS, DPI, mmToPx, outputPixels, sizeLimit, cropRect, clampCenter, layoutSheet, setJpegDpi, fitQuality, formatBytes } from './logic.js';
import { setEmpty, askFirst } from './empty.js';
import { examplePhoto } from './example.js';

const $ = id => document.getElementById(id);
const st = { img: null, zoom: 1, cx: 0.5, cy: 0.5 };
const PREVIEW_H = 420;

const within = (v, lo, hi, d) => Math.round(Math.min(hi, Math.max(lo, +v || d)));
/** The chosen photo type. w and h are its shape: millimetres, or pixels when px is set. */
function size() {
  const s = STANDARDS.find(x => x.id === $('std').value);
  if (s.px) { const px = s.id === 'custom-px' ? [within($('pw').value, 50, 4000, 600), within($('ph').value, 50, 4000, 800)] : s.px; return { ...s, px, w: px[0], h: px[1] }; }
  if (s.id === 'custom') return { w: Math.max(10, +$('cw').value || 35), h: Math.max(10, +$('ch').value || 45) };
  return { w: s.w, h: s.h };
}
function adjust() { return `brightness(${$('bright').value}%) contrast(${$('contrast').value}%)`; }

function drawPhoto(ctx, W, H) {
  const r = cropRect(st.img.width, st.img.height, W, H, st.zoom, st.cx, st.cy);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.filter = adjust(); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(st.img, r.sx, r.sy, r.sw, r.sh, 0, 0, W, H);
  ctx.filter = 'none';
}

function preview() {
  const s = size(), { w, h } = s, out = outputPixels(s), c = $('view');
  $('dims').textContent = s.px ? `${w} × ${h} pixels, for uploading` : `${w} × ${h} mm  ·  ${out.w} × ${out.h} px at ${DPI} dpi`;
  $('note').textContent = s.note ?? ''; $('note').hidden = !s.note; $('print').hidden = !!s.px; $('dlOne').classList.toggle('sb-secondary', !s.px);
  if (!s.px) sheetInfo(); if (!st.img) return;
  const ph = PREVIEW_H, pw = Math.round(ph * (w / h));
  c.width = pw; c.height = ph; c.style.aspectRatio = `${w} / ${h}`;
  const ctx = c.getContext('2d'); drawPhoto(ctx, pw, ph);
  if ($('guides').checked) {
    ctx.strokeStyle = 'rgba(124,58,237,.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    // Head: one line, or the smallest and largest allowed height when the rules give them.
    for (const k of s.head ?? [0.66]) { ctx.beginPath(); ctx.ellipse(pw / 2, ph * (s.head ? 0.48 : 0.46), ph * k * 0.36, ph * k / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
    const eyes = ph * (s.head ? 0.46 : 0.40); ctx.beginPath(); ctx.moveTo(0, eyes); ctx.lineTo(pw, eyes); ctx.stroke();                       // eye line
    ctx.setLineDash([]);
  }
  $('soft').hidden = cropRect(st.img.width, st.img.height, w, h, st.zoom, st.cx, st.cy).sw >= out.w * 0.98;
}

function sheetInfo() {
  const { w, h } = size(), sh = SHEETS.find(x => x.id === $('sheet').value);
  const L = layoutSheet(sh.w, sh.h, w, h, sh);
  $('sheetInfo').textContent = L.spots.length ? `${L.spots.length} photos fit on one sheet` : 'This photo does not fit on that sheet';
}

async function load(file) {
  if (!file || !file.type.startsWith('image/')) { $('msg').textContent = 'Please choose a photo (JPEG, PNG or WebP).'; return; }
  try { st.img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { $('msg').textContent = 'That image could not be opened.'; return; }
  st.zoom = 1; st.cx = 0.5; st.cy = 0.5; $('zoom').value = 1; $('msg').textContent = '';
  setEmpty(false); preview();
}

// Not canvas.toBlob: browsers may put that off until the page is idle, which can take many seconds.
function jpegBytes(canvas, q) { return Uint8Array.from(atob(canvas.toDataURL('image/jpeg', q).split(',')[1]), c => c.charCodeAt(0)); }

async function encodeJpeg(canvas, q) {
  const bytes = setJpegDpi(jpegBytes(canvas, q), DPI);
  return { size: bytes.length, blob: new Blob([bytes], { type: 'image/jpeg' }) };
}

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function photoCanvas() {
  const out = outputPixels(size()), c = document.createElement('canvas');
  c.width = out.w; c.height = out.h; drawPhoto(c.getContext('2d'), c.width, c.height); return c;
}

async function downloadSingle() {
  const c = photoCanvas(), maxKB = sizeLimit(+$('maxkb').value, size().maxKB);
  let res;
  if (maxKB < Infinity) {
    const fit = await fitQuality(q => encodeJpeg(c, q), maxKB * 1024);
    if (!fit) { $('msg').textContent = `Could not get under ${maxKB} KB at this size. Try a larger limit.`; return; }
    res = fit.result;
  } else res = await encodeJpeg(c, 0.95);
  save(res.blob, 'passport-photo.jpg');
  $('msg').textContent = `Saved passport-photo.jpg (${c.width} × ${c.height} pixels, ${formatBytes(res.size)}).`;
}

async function downloadSheet() {
  const { w, h } = size(), sh = SHEETS.find(x => x.id === $('sheet').value);
  const L = layoutSheet(sh.w, sh.h, w, h, sh);
  if (!L.spots.length) { $('msg').textContent = 'The photo does not fit on that sheet. Choose a bigger sheet.'; return; }
  const sc = document.createElement('canvas');
  sc.width = mmToPx(L.width); sc.height = mmToPx(L.height);
  const ctx = sc.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, sc.width, sc.height);
  const pc = photoCanvas();
  for (const p of L.spots) {
    const x = mmToPx(p.x), y = mmToPx(p.y);
    ctx.drawImage(pc, x, y);
    ctx.strokeStyle = '#bbb'; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, pc.width + 1, pc.height + 1); // cut guide
  }
  const res = await encodeJpeg(sc, 0.95);
  save(res.blob, `passport-photos-${sh.id}.jpg`);
  $('msg').textContent = `Saved a sheet of ${L.spots.length} photos (${formatBytes(res.size)}). Print at 100% / "actual size", then cut along the grey lines.`;
}

if (typeof document !== 'undefined') {
  $('std').innerHTML = STANDARDS.map(s => `<option value="${s.id}">${s.label}</option>`).join('');
  $('sheet').innerHTML = SHEETS.map(s => `<option value="${s.id}">${s.label}</option>`).join('');
  $('std').addEventListener('change', () => { $('custom').hidden = $('std').value !== 'custom'; $('customPx').hidden = $('std').value !== 'custom-px'; $('msg').textContent = ''; preview(); });
  ['cw', 'ch', 'pw', 'ph', 'bright', 'contrast', 'guides'].forEach(id => $(id).addEventListener('input', preview));
  $('sheet').addEventListener('change', sheetInfo);
  $('zoom').addEventListener('input', () => { st.zoom = +$('zoom').value; const { w, h } = size(); Object.assign(st, clampCenter(st.img.width, st.img.height, w, h, st.zoom, st.cx, st.cy)); preview(); });
  $('file').addEventListener('change', e => { load(e.target.files[0]); e.target.value = ''; });
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('sb-over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('sb-over'); }));
  drop.addEventListener('drop', e => load(e.dataTransfer.files[0]));
  // drag to reposition
  const v = $('view'); let drag = null;
  v.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; v.setPointerCapture(e.pointerId); });
  v.addEventListener('pointermove', e => {
    if (!drag || !st.img) return;
    const { w, h } = size(), r = cropRect(st.img.width, st.img.height, w, h, st.zoom, st.cx, st.cy), box = v.getBoundingClientRect();
    st.cx -= ((e.clientX - drag.x) / box.width) * r.sw / st.img.width;
    st.cy -= ((e.clientY - drag.y) / box.height) * r.sh / st.img.height;
    Object.assign(st, clampCenter(st.img.width, st.img.height, w, h, st.zoom, st.cx, st.cy));
    drag = { x: e.clientX, y: e.clientY }; preview();
  });
  v.addEventListener('pointerup', () => { drag = null; });
  v.addEventListener('wheel', e => { e.preventDefault(); $('zoom').value = Math.min(3, Math.max(1, st.zoom - e.deltaY / 500)); $('zoom').dispatchEvent(new Event('input')); }, { passive: false });
  askFirst($('editor'), () => $('file').click()); $('example').addEventListener('click', () => load(examplePhoto('face', 'example.jpg'))); preview();
  $('dlOne').addEventListener('click', downloadSingle);
  $('dlSheet').addEventListener('click', downloadSheet);
  $('another').addEventListener('click', () => { st.img = null; setEmpty(true); $('msg').textContent = ''; $('file').focus(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => { $('offline-note').hidden = false; }).catch(() => {});
}
