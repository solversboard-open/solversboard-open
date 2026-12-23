import { computeSize, resolveFormat, outputName, formatBytes, savedPercent, makeZip } from './logic.js';

const $ = id => document.getElementById(id);
const results = []; // {name, blob, url, before, after}
let busy = false;

function opts() {
  return { mode: $('mode').value, maxW: +$('maxW').value || 0, maxH: +$('maxH').value || 0, percent: +$('percent').value || 100 };
}
function syncMode() {
  const p = $('mode').value === 'percent';
  $('fitFields').hidden = p; $('pctField').hidden = !p;
}
function syncQuality() {
  const png = $('format').value === 'png';
  $('qField').hidden = png; $('qVal').textContent = $('quality').value + '%';
}

async function processFile(file, used) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = computeSize(bmp.width, bmp.height, opts());
  const mime = resolveFormat($('format').value, file.type);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (mime === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const blob = await new Promise(res => canvas.toBlob(res, mime, +$('quality').value / 100));
  if (!blob) throw new Error('This browser could not save that format');
  return { name: outputName(file.name, mime, used), blob, before: file.size, after: blob.size };
}

function row(r) {
  const li = document.createElement('li');
  li.className = 'sb-row';
  const info = document.createElement('span');
  info.style.flex = '1 1 200px';
  info.textContent = r.error ? `${r.name}: ${r.error}` : `${r.name}  ·  ${formatBytes(r.before)} → ${formatBytes(r.after)}  (${r.after <= r.before ? '−' + savedPercent(r.before, r.after) : '+' + -savedPercent(r.before, r.after)}%)`;
  li.append(info);
  if (!r.error) {
    const a = document.createElement('a');
    a.className = 'sb-btn sb-secondary'; a.textContent = 'Save'; a.href = r.url; a.download = r.name;
    li.append(a);
  }
  return li;
}

async function handle(files) {
  if (busy) return;
  const list = [...files].filter(f => f.type.startsWith('image/'));
  if (!list.length) { $('status').textContent = 'No images found in that selection.'; return; }
  busy = true; $('go-area').hidden = false; $('zipBtn').disabled = true;
  const used = new Set(results.map(r => r.name.toLowerCase()));
  for (let i = 0; i < list.length; i++) {
    $('status').textContent = `Working on ${i + 1} of ${list.length}…`;
    $('bar').style.width = `${(i / list.length) * 100}%`;
    let r;
    try { r = await processFile(list[i], used); r.url = URL.createObjectURL(r.blob); }
    catch (e) { r = { name: list[i].name, error: e.message || 'could not be read' }; }
    results.push(r); $('list').append(row(r));
    await new Promise(r => setTimeout(r)); // let the page breathe
  }
  $('bar').style.width = '100%';
  const ok = results.filter(r => !r.error);
  const before = ok.reduce((a, r) => a + r.before, 0), after = ok.reduce((a, r) => a + r.after, 0);
  $('status').textContent = `Done: ${ok.length} image${ok.length === 1 ? '' : 's'}, ${formatBytes(before)} → ${formatBytes(after)} (${savedPercent(before, after)}% smaller).`;
  $('zipBtn').disabled = ok.length === 0; busy = false;
}

async function downloadZip() {
  const ok = results.filter(r => !r.error);
  const files = await Promise.all(ok.map(async r => ({ name: r.name, data: new Uint8Array(await r.blob.arrayBuffer()) })));
  const url = URL.createObjectURL(makeZip(files));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'resized-images.zip' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function clearAll() {
  results.forEach(r => r.url && URL.revokeObjectURL(r.url)); results.length = 0;
  $('list').replaceChildren(); $('go-area').hidden = true; $('bar').style.width = '0'; $('status').textContent = '';
}

if (typeof document !== 'undefined') {
  $('mode').addEventListener('change', syncMode);
  $('format').addEventListener('change', syncQuality);
  $('quality').addEventListener('input', syncQuality);
  $('file').addEventListener('change', e => { handle(e.target.files); e.target.value = ''; });
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('sb-over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('sb-over'); }));
  drop.addEventListener('drop', e => handle(e.dataTransfer.files));
  $('zipBtn').addEventListener('click', downloadZip);
  $('clearBtn').addEventListener('click', clearAll);
  syncMode(); syncQuality();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => { $('offline-note').hidden = false; }).catch(() => {});
}
