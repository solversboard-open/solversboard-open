import { computeSize, resolveFormat, outputName, formatBytes, savedPercent } from './logic.js';
import { makeZip } from '../zip.js';
import { examplePhoto } from '../example.js';
import { tools } from '../tools.js';

const $ = id => document.getElementById(id), PARTS = ['mode', 'maxW', 'maxH', 'percent', 'format', 'quality', 'most'], KEEP = 'sb-open-bulk-image-resizer';
let photos = [], run = 0, wait = 0;   // a photo: { file, thumb, li, out: { name, blob, w, h } or error }

const opts = () => ({ mode: $('mode').value, maxW: +$('maxW').value || 0, maxH: +$('maxH').value || 0, percent: +$('percent').value || 100 });
function sync() {
  const p = $('mode').value === 'percent', png = $('format').value === 'png'; $('fitFields').hidden = p; $('pctField').hidden = !p;
  $('qField').hidden = png; $('qVal').textContent = $('quality').value + '%';
}
const encode = (c, mime, q) => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('too large for this browser'))), mime, q));

/** One photo at the chosen size. With a limit in KB, first the quality goes down, then the size. */
async function resized(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), mime = resolveFormat($('format').value, file.type), most = (+$('most').value || 0) * 1000;
  let { width, height } = computeSize(bmp.width, bmp.height, opts()), blob;
  try {
    for (let n = 0; n < 12; n++) {
      const c = document.createElement('canvas'); c.width = width; c.height = height; const ctx = c.getContext('2d');
      if (mime === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); } ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, width, height);
      const top = +$('quality').value / 100; blob = await encode(c, mime, top);
      if (most && blob.size > most && mime !== 'image/png') { let lo = 0.4, hi = top, best = await encode(c, mime, lo); if (best.size <= most) { for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2, b = await encode(c, mime, m); if (b.size <= most) { best = b; lo = m; } else hi = m; } } blob = best; }
      c.width = 0; if (!most || blob.size <= most || Math.min(width, height) < 40) break;
      const k = Math.min(0.9, Math.max(0.5, Math.sqrt(most / blob.size) * 0.97)); width = Math.max(1, Math.round(width * k)); height = Math.max(1, Math.round(height * k));
    }
  } finally { bmp.close(); }
  return { blob, w: width, h: height, over: most > 0 && blob.size > most };
}

function row(p) {
  const { out } = p, make = (tag, props) => Object.assign(document.createElement(tag), props), li = p.li, file = p.file; li.replaceChildren(make('img', { src: out.url || p.url, alt: '' }), make('b', { textContent: file.name, title: file.name }));
  if (out.error) { li.firstChild.style.visibility = 'hidden'; li.append(make('small', { textContent: 'This file could not be opened. ' + out.error })); return; }
  const less = out.blob.size <= file.size; li.append(make('small', { textContent: `${out.w} × ${out.h} · ${formatBytes(file.size)} → ${formatBytes(out.blob.size)} (${less ? savedPercent(file.size, out.blob.size) + '% smaller' : -savedPercent(file.size, out.blob.size) + '% larger'})${out.over ? ' · could not be made that small' : ''}` }));
  const a = make('a', { className: 'sb-btn sb-secondary', textContent: 'Save', href: out.url, download: out.name }); a.setAttribute('aria-label', 'Save ' + out.name); li.append(a);
}

/** Does every photo that has no result yet; starting again stops the round before. */
async function work() {
  const mine = ++run, done = () => photos.filter(p => p.out && !p.out.error); $('zipBtn').disabled = true; $('go-area').hidden = !photos.length; $('try').hidden = $('clearBtn').disabled = false; $('try').hidden = photos.length > 0; $('clearBtn').disabled = !photos.length; const used = new Set();
  for (const [i, p] of photos.entries()) {
    if (!p.out) {
      $('status').textContent = `Working on ${i + 1} of ${photos.length}…`; $('bar').style.width = `${i / photos.length * 100}%`; let out;
      try { out = await resized(p.file); } catch (e) { out = { error: /source image|decod/i.test(e.message) ? '' : e.message || '' }; }
      if (mine !== run) return; p.out = out; if (out.blob) out.url = URL.createObjectURL(out.blob);
    }
    if (p.out.blob) p.out.name = outputName(p.file.name, p.out.blob.type, used); row(p); await new Promise(r => setTimeout(r)); if (mine !== run) return;   // let the page breathe
  }
  const ok = done(), sum = f => ok.reduce((a, p) => a + f(p), 0), before = sum(p => p.file.size), after = sum(p => p.out.blob.size); $('bar').style.width = '100%';
  $('status').textContent = photos.length ? `Done: ${ok.length} photo${ok.length === 1 ? '' : 's'}, ${formatBytes(before)} → ${formatBytes(after)}${after < before ? ` (${savedPercent(before, after)}% smaller)` : ''}.` : ''; $('zipBtn').disabled = !ok.length; $('zipBtn').textContent = ok.length > 1 ? `Download all ${ok.length} (.zip)` : 'Download';
}
function forget(p) { if (p.out?.url) URL.revokeObjectURL(p.out.url); p.out = null; }
function changed() { sync(); try { localStorage.setItem(KEEP, JSON.stringify(Object.fromEntries(PARTS.map(k => [k, $(k).value])))); } catch { /* not kept */ } clearTimeout(wait); run++; $('zipBtn').disabled = true; wait = setTimeout(() => { photos.forEach(forget); work(); }, 350); }
function handle(files) {
  const list = [...files].filter(f => f.type.startsWith('image/')); if (!list.length) { $('go-area').hidden = false; $('status').textContent = 'No photos found in that selection.'; return; }
  for (const file of list) { const p = { file, li: document.createElement('li'), out: null }; photos.push(p); $('list').append(p.li); } work();
}
function clearAll() { run++; photos.forEach(forget); photos = []; $('list').replaceChildren(); $('bar').style.width = '0'; work(); }
function give(blob, name) { const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }

try { const s = JSON.parse(localStorage.getItem(KEEP)) ?? {}; for (const k of PARTS) if (typeof s[k] === 'string') { const was = $(k).value; $(k).value = s[k]; if ($(k).tagName === 'SELECT' && !$(k).value) $(k).value = was; } } catch { /* first visit */ }
for (const k of PARTS) $(k).addEventListener('input', changed); sync();
$('file').addEventListener('change', e => { handle([...e.target.files]); e.target.value = ''; }); $('example').addEventListener('click', async () => handle(await Promise.all([examplePhoto('person', 'portrait.jpg'), examplePhoto('place', 'evening.jpg')])));
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('sb-over'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('sb-over'); }); addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('sb-over'); if (e.dataTransfer.files.length) handle(e.dataTransfer.files); });
addEventListener('paste', e => { if (e.clipboardData?.files.length) handle(e.clipboardData.files); });
$('zipBtn').addEventListener('click', async () => { const ok = photos.filter(p => p.out?.blob); if (ok.length === 1) { give(ok[0].out.blob, ok[0].out.name); return; } const files = []; for (const p of ok) files.push({ name: p.out.name, data: new Uint8Array(await p.out.blob.arrayBuffer()) }); give(await makeZip(files), 'resized-photos.zip'); });
$('clearBtn').addEventListener('click', clearAll);
tools({ app: 'photo-editor', give: () => photos.filter(p => p.out?.blob).map(p => new File([p.out.blob], p.out.name, { type: p.out.blob.type })), take: handle }).then(() => { document.body.dataset.ready = 1; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { navigator.serviceWorker.register('../sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
