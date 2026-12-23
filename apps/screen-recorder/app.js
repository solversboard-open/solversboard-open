import { formatTime, formatBytes, fileName } from './logic.js';
import { canCapture, canRecord, grabScreen, startRecording } from './recorder.js';
import { createEditor } from './editor.js';

const $ = id => document.getElementById(id);
const HINTS = {
  select: 'Tap a mark to select it, then drag to move it, or drag a round handle to resize. Double-click text to change it.',
  arrow: 'Drag from the tail to where the arrow should point. Hold Shift for straight angles.', line: 'Drag to draw a line. Hold Shift for straight angles.',
  box: 'Drag to draw a box. Hold Shift for a square.', ellipse: 'Drag to draw a circle or oval. Hold Shift for a perfect circle.', pen: 'Draw freely.', highlight: 'Drag over what matters.',
  text: 'Tap where the text should go, type, then tap outside it. Enter starts a new line.', step: 'Tap to place 1, 2, 3 and so on.',
  blur: 'Drag over something to pixelate it. For passwords, card numbers or names use Black out: pixelated text can sometimes be worked out.', hide: 'Drag over anything private. It is fully covered in the saved picture.', crop: 'Drag around the part you want to keep.',
};
let rec = null, video = null, starting = false, ticking = 0, pictureSaved = true;

function say(text) { $('msg').textContent = text; $('msg').hidden = !text; }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function countdown(seconds, show) { const end = performance.now() + seconds * 1000; for (let left; (left = Math.ceil((end - performance.now()) / 1000 - 0.02)) > 0;) { show(left); await wait(Math.min(1000, Math.max(20, end - performance.now() - (left - 1) * 1000))); } }
function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function mode(m) {
  $('recordMode').hidden = m !== 'record'; $('shotMode').hidden = m !== 'shot';
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); if (m === 'shot') editor.render();
}
function show(part) { for (const id of ['setup', 'live', 'finished']) $(id).hidden = id !== part; }

/* ---------- recording ---------- */
function tick() {
  if (!rec) return;
  const t = formatTime(rec.time()), paused = rec.state === 'paused';
  $('clock').textContent = t; document.title = `${paused ? '❚❚' : '●'} ${t} · Screen Recorder`;
}
function liveState() {
  const paused = rec.state === 'paused'; $('live').dataset.state = rec.state;
  $('liveText').innerHTML = `<span class="recdot"></span>${paused ? 'Paused' : 'Recording'}`; $('pause').textContent = paused ? 'Continue' : 'Pause'; tick();
}
const PAGE_TITLE = typeof document === 'undefined' ? '' : document.title;
async function record() {
  if (starting || rec) return;
  starting = true; $('record').disabled = true; say('');
  const opts = { mic: $('mic').checked, sound: $('sound').checked, camera: $('camera').checked, corner: $('corner').value, quality: $('quality').value, format: $('format').value };
  try {
    rec = await startRecording(opts, {
      async countdown() {
        if (!$('count').checked) return;
        mode('record'); show('live'); $('liveButtons').hidden = true; $('liveText').textContent = 'Get ready';
        await countdown(3, n => { $('clock').textContent = n; document.title = n + '…'; });
      },
      ended: finished,
    });
    mode('record'); show('live'); $('liveButtons').hidden = false; liveState(); ticking = setInterval(tick, 250);
    $('liveNote').textContent = 'You can switch to other windows. Keep this tab open.' + (rec.missedSound ? ' Computer sound is not being recorded: it was not shared, or this browser can’t do it.' : '');
    $('stop').focus();
  } catch (e) { console.warn(e); rec = null; show(video ? 'finished' : 'setup'); say(e.message); document.title = PAGE_TITLE; }
  finally { starting = false; $('record').disabled = false; }
}
function finished({ blob, ms, ext, failed }) {
  clearInterval(ticking); rec = null; document.title = PAGE_TITLE;
  if (!blob.size) { show('setup'); say('Nothing was recorded. Please try again.'); return; }
  if (video) URL.revokeObjectURL(video.url);
  video = { blob, name: fileName('recording', new Date(), ext), url: URL.createObjectURL(blob), saved: false };
  $('player').src = video.url; $('about').textContent = `${formatTime(ms)} long · ${formatBytes(blob.size)} · ${ext.toUpperCase()}`;
  mode('record'); show('finished'); $('finishedTitle').focus();
  say(failed ? `The browser stopped the recording early (${failed}). Everything up to then is here.` : '');
}

/* ---------- screenshots ---------- */
function openPicture(canvas) { pictureSaved = true; mode('shot'); $('shotStart').hidden = true; $('editor').hidden = false; say(''); editor.load(canvas); $('editorTitle').focus({ preventScroll: true }); }
const okToReplace = () => !editor.open || !editor.edited || pictureSaved || confirm('Replace the current screenshot? Your marks on it will be lost.');
async function openFile(file) {
  if (!file || rec || starting || !okToReplace()) return;
  try {
    const bmp = await createImageBitmap(file), f = Math.min(1, Math.sqrt(24e6 / (bmp.width * bmp.height)));
    const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(bmp.width * f)), height: Math.max(1, Math.round(bmp.height * f)) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close(); openPicture(c);
    if (f < 1) say(`This picture is very large, so it was reduced to ${c.width} × ${c.height} pixels.`);
  } catch { say('That file could not be opened as a picture. Try a PNG, JPEG or WebP.'); }
}
async function grab() {
  if (starting) return;
  starting = true; $('grab').disabled = true; say('');
  try { openPicture(await grabScreen(() => countdown(+$('delay').value, n => { $('waiting').textContent = n + '…'; document.title = n + '…'; }))); }
  catch (e) { say(e.message); }
  finally { starting = false; $('grab').disabled = false; $('waiting').textContent = ''; document.title = PAGE_TITLE; }
}
const picture = (type = 'image/png') => new Promise((ok, no) => {
  let c = editor.result();
  if (type === 'image/jpeg') { const w = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), x = w.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); x.drawImage(c, 0, 0); c = w; }
  c.toBlob(b => (b ? ok(b) : no(new Error('empty'))), type, 0.92);
});
async function savePicture(type, ext) {
  try { download(await picture(type), fileName('screenshot', new Date(), ext)); pictureSaved = true; say(''); } catch { say('The picture could not be saved. Try cropping it first.'); }
}
async function copyPicture() {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture() })]); pictureSaved = true; say('Copied. Paste it into a chat, email or document.'); }
  catch { say('This browser did not allow copying. Use Download instead.'); }
}

const editor = typeof document === 'undefined' ? null : createEditor({
  canvas: $('view'), stage: $('stage'), textBox: $('typing'),
  onChange() {
    if (!editor) return;
    pictureSaved = false; const s = editor.selection, tool = editor.opt.tool;
    $('undo').disabled = !editor.canUndo; $('redo').disabled = !editor.canRedo; $('delete').disabled = !s; $('uncrop').hidden = !editor.cropped; $('view').dataset.tool = tool; $('hint').textContent = HINTS[tool];
    document.querySelectorAll('[data-tool]').forEach(b => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.tool === tool));
    const color = s?.color ?? editor.opt.color; $('anycolor').value = color; $('size').value = s?.size ?? editor.opt.size;
    document.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === color));
  },
});

function wire() {
  $('can').hidden = !canRecord; $('cannot').hidden = canRecord; $('grabRow').hidden = !canCapture;
  if (!canRecord) mode('shot');
  document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => { say(''); mode(b.dataset.mode); }; });
  $('camera').onchange = () => { $('cornerField').hidden = !$('camera').checked; };
  $('record').onclick = record; $('stop').onclick = () => rec?.stop();
  $('pause').onclick = () => { if (!rec) return; rec.state === 'paused' ? rec.resume() : rec.pause(); liveState(); };
  $('saveVideo').onclick = () => { download(video.blob, video.name); video.saved = true; };
  $('again').onclick = () => {
    if (!video.saved && !confirm('Discard this recording? It has not been downloaded.')) return;
    $('player').removeAttribute('src'); $('player').load(); URL.revokeObjectURL(video.url); video = null; show('setup'); $('record').focus();
  };
  $('still').onclick = () => {
    const v = $('player'); if (!v.videoWidth || !okToReplace()) return; v.pause();
    const c = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight }); c.getContext('2d').drawImage(v, 0, 0); openPicture(c);
  };

  $('grab').onclick = grab; $('file').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; };
  const drop = $('drop');
  addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('sb-over'); });
  addEventListener('dragleave', () => drop.classList.remove('sb-over'));
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('sb-over'); openFile(e.dataTransfer.files[0]); });
  addEventListener('paste', e => { const f = [...(e.clipboardData?.files ?? [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); openFile(f); } });

  document.querySelectorAll('button[data-tool]').forEach(b => { b.onclick = () => editor.setTool(b.dataset.tool); });
  // Keep the text box open when changing colour or size while typing.
  document.querySelectorAll('[data-color]').forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => editor.setColor(b.dataset.color); });
  $('anycolor').onchange = e => editor.setColor(e.target.value); $('size').onchange = e => editor.setSize(+e.target.value);
  $('undo').onclick = editor.undo; $('redo').onclick = editor.redo; $('delete').onclick = editor.remove; $('uncrop').onclick = editor.uncrop;
  $('savePng').onclick = () => savePicture('image/png', 'png'); $('saveJpg').onclick = () => savePicture('image/jpeg', 'jpg'); $('copy').onclick = copyPicture;
  $('newShot').onclick = () => { if (okToReplace()) { $('editor').hidden = true; $('shotStart').hidden = false; pictureSaved = true; $('grab').focus(); } };
  addEventListener('keydown', e => {
    if ($('shotMode').hidden || $('editor').hidden || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); k === 'y' || e.shiftKey ? editor.redo() : editor.undo(); }
  });
  new ResizeObserver(() => editor.render()).observe($('stage')); addEventListener('resize', () => editor.render());
  addEventListener('beforeunload', e => { if (rec || (video && !video.saved) || (editor.open && editor.edited && !pictureSaved && !$('editor').hidden)) e.preventDefault(); });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; });   // shown once everything is saved
  }
}
if (typeof document !== 'undefined') wire();
