import { WORK_SIDE, fitPixels, centreGuess, buildMarks, holdMap, acceptChanges, tidy, looksRight, resizeMask, boxMean, toGray, edgeCoefficients, applyCutout, visibleBounds, blurBackdrop, coverRect, clampView, saveSize, formatBytes, outputName } from './logic.js';
import { splitInBackground } from './engine.js';
import { setEmpty, isEmpty, askFirst } from '../empty.js';
import { tools } from '../tools.js';
import { examplePhoto } from '../example.js';

const $ = id => document.getElementById(id);
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const EDGE_SIDE = 800, UNDO_BYTES = 150e6;
const SMART = { keep: true, remove: true };           // scribbles that re-run the cut-out; erase and restore paint exactly
const ADDS = { keep: true, restore: true };
// photo: original pixels. cut: the photo with see-through areas. prev: copy of cut before the current stroke (for undo).
// ops: every stroke so far, in photo pixels. split: the current rough subject/background map.
const st = { name: '', w: 0, h: 0, photo: null, cut: null, prev: null, view: { zoom: 1, x: 0, y: 0 }, tool: 'remove', bg: 'none', type: 'png', bgImage: null, blur: null, ops: [], split: null, original: false, busy: false, job: 0 };
const stamp = make(1, 1);

function show(id) { const on = id === 'busy'; $('busy').hidden = !on; $('tools').inert = on; for (const s of ['drop', 'stage', 'msg']) $(s).hidden = on; if (!on) setEmpty(id === 'start'); }
function say(text) { $('msg').textContent = text; }

/* ---------- photo in, cut-out ready ---------- */
async function open(file) {
  if (!file) return;
  const job = ++st.job;
  const back = text => { if (job !== st.job) return; if (st.cut) { show('editor'); say(text); } else { show('start'); startNote(text); } };
  startNote('');
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { return back('That file could not be opened as a photo. Try a JPEG, PNG or WebP.'); }
  if (job !== st.job) return;
  $('busyText').textContent = 'Removing the background…'; show('busy');
  try {
    const size = fitPixels(bmp.width, bmp.height);
    const photo = make(size.w, size.h), pc = photo.getContext('2d');
    pc.imageSmoothingQuality = 'high'; pc.drawImage(bmp, 0, 0, size.w, size.h); bmp.close();
    const first = await split(photo, [], null);
    if (job !== st.job) return;
    Object.assign(st, { name: file.name, w: size.w, h: size.h, photo, cut: make(size.w, size.h), prev: make(size.w, size.h), view: { zoom: 1, x: 0, y: 0 }, ops: [], split: first, original: false, busy: false });
    applySplit(first);
    const good = looksRight(first);
    show('editor'); setTool(good ? 'remove' : 'keep'); $('done').focus({ preventScroll: true });
    say(!good ? 'The subject was hard to tell from the background. Choose "Keep" and scribble over what you want to keep.'
      : size.scaled ? `This photo is very large, so it was reduced to ${size.w} × ${size.h} pixels.` : 'Something missing or left over? Scribble on it with "Keep" or "Remove" below.');
  } catch (e) {
    console.error(e);
    back('Something went wrong with this photo. Please try again, or try a smaller one.');
  }
}
function startNote(text) {
  const p = $('startNote');
  p.textContent = text; p.hidden = !text;
}

function pixels(source, w, h) {
  const c = make(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(source, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}

/** Finds the subject on a small copy: 1 = subject for each small pixel. With `now`, only applies the last scribble in ops to it. */
async function split(photo, ops, now) {
  const s = Math.min(1, WORK_SIDE / Math.max(photo.width, photo.height)), w = Math.max(1, Math.round(photo.width * s)), h = Math.max(1, Math.round(photo.height * s));
  const strokes = ops.filter(o => SMART[o.tool]).map(o => ({ keep: o.tool === 'keep', r: o.r * s, pts: o.pts.map(([x, y]) => [x * s, y * s]) }));
  const marks = buildMarks(w, h, strokes), rgba = pixels(photo, w, h), last = strokes.at(-1);
  let label = await splitInBackground(rgba, w, h, marks, now ?? centreGuess(w, h), 5, now && holdMap(rgba, w, h, last.pts));
  if (now) label = acceptChanges(now, label, marks, last.keep, last.pts, w, h);
  return Object.assign(tidy(label, marks, w, h), { w, h });
}
/** Turns a rough split into a clean, full-size cut-out, then repeats the strokes made so far. */
function applySplit(label) {
  const { photo, w: W, h: H } = st, s = Math.min(1, EDGE_SIDE / Math.max(W, H)), w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
  const soft = resizeMask(boxMean(Float32Array.from(label), label.w, label.h, 1), label.w, label.h, w, h);
  const { a, b } = edgeCoefficients(toGray(pixels(photo, w, h)), soft, w, h, Math.max(2, Math.round(Math.max(w, h) / 160)), 0.0015);
  const data = photo.getContext('2d').getImageData(0, 0, W, H);
  applyCutout(data.data, W, H, a, b, w, h);
  st.cut.getContext('2d').putImageData(data, 0, 0);
  for (const o of st.ops) { o.patch = null; trace(o); }
  const p = st.prev.getContext('2d'); p.clearRect(0, 0, W, H); p.drawImage(st.cut, 0, 0);
  st.blur = null; refreshButtons(); render();
}
async function applyScribble(op) {
  const job = st.job;
  st.busy = true; say('Updating the cut-out…'); refreshButtons();
  try {
    const label = await split(st.photo, [...st.ops, op], st.split);
    if (job !== st.job) return;
    op.before = st.split; st.split = label; st.ops.push(op);
    applySplit(label); say('');
  } catch (e) { console.error(e); if (job === st.job) say('That did not work. Please try again.'); }
  finally { if (job === st.job) { st.busy = false; refreshButtons(); render(); } }
}

/* ---------- drawing ---------- */
function backdrop() {
  if (st.bg === 'white') return '#ffffff';
  if (st.bg === 'color') return $('color').value;
  if (st.bg === 'image') return st.bgImage;
  if (st.bg !== 'blur') return null;
  if (!st.blur) {
    const s = 160 / Math.max(st.w, st.h), w = Math.max(1, Math.round(st.w * s)), h = Math.max(1, Math.round(st.h * s));
    const cut = pixels(st.cut, w, h), alpha = new Float32Array(w * h);
    for (let i = 0; i < alpha.length; i++) alpha[i] = cut[i * 4 + 3] / 255;
    st.blur = make(w, h);
    st.blur.getContext('2d').putImageData(new ImageData(blurBackdrop(pixels(st.photo, w, h), alpha, w, h, 4), w, h), 0, 0);
  }
  return st.blur;
}
/** Draws the finished picture. The context is already scaled so that 1 unit = 1 photo pixel. */
function paint(ctx) {
  const bg = backdrop();
  if (typeof bg === 'string') { ctx.fillStyle = bg; ctx.fillRect(0, 0, st.w, st.h); }
  else if (bg) { const r = coverRect(bg.width, bg.height, st.w, st.h); ctx.drawImage(bg, r.x, r.y, r.w, r.h, 0, 0, st.w, st.h); }
  ctx.drawImage(st.cut, 0, 0);
}
let frame = 0;
function render() { frame ||= requestAnimationFrame(() => { frame = 0; draw(); }); }
function draw() {
  if (!st.cut || isEmpty() || $('stage').hidden) return;
  const v = $('view'), room = $('stage').clientWidth - 2, dpr = Math.min(2, devicePixelRatio || 1);
  const cssH = Math.min(room * st.h / st.w, Math.max(260, innerHeight * 0.62)), cssW = cssH * st.w / st.h;
  v.style.width = cssW + 'px'; v.style.height = cssH + 'px';
  const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
  if (v.width !== W || v.height !== H) { v.width = W; v.height = H; }
  const ctx = v.getContext('2d'), z = W / st.w * st.view.zoom;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.setTransform(z, 0, 0, z, -st.view.x * z, -st.view.y * z); ctx.imageSmoothingQuality = 'high';
  if (st.original) ctx.drawImage(st.photo, 0, 0);
  else { paint(ctx); if (ADDS[st.tool]) { ctx.globalAlpha = 0.35; ctx.drawImage(st.photo, 0, 0); ctx.globalAlpha = 1; } }   // faint photo, to see what is missing
  if (stroke?.pts && SMART[st.tool]) {
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = stroke.r * 2; ctx.strokeStyle = st.tool === 'keep' ? 'rgba(5,150,105,.6)' : 'rgba(225,29,72,.6)';
    ctx.beginPath(); for (const [x, y] of stroke.pts) ctx.lineTo(x, y); ctx.lineTo(stroke.x + 0.01, stroke.y); ctx.stroke();
  }
}

/* ---------- brush ---------- */
let stroke = null;
const cssScale = () => $('view').clientWidth / st.w * st.view.zoom;    // screen pixels per photo pixel
function at(e) {
  const r = $('view').getBoundingClientRect(), s = cssScale();
  return { x: st.view.x + (e.clientX - r.left - 1) / s, y: st.view.y + (e.clientY - r.top - 1) / s };
}
function dab(x, y, r, tool) {
  const d = Math.max(2, Math.ceil(r * 2)), left = Math.round(x - d / 2), top = Math.round(y - d / 2), ctx = st.cut.getContext('2d');
  if (stamp.width !== d) { stamp.width = d; stamp.height = d; }
  const s = stamp.getContext('2d'), g = s.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2);
  g.addColorStop(0, '#000'); g.addColorStop(0.75, '#000'); g.addColorStop(1, 'transparent');
  s.globalCompositeOperation = 'copy'; s.fillStyle = g; s.fillRect(0, 0, d, d);
  if (ADDS[tool]) { s.globalCompositeOperation = 'source-in'; s.drawImage(st.photo, -left, -top); }
  ctx.globalCompositeOperation = ADDS[tool] ? 'source-over' : 'destination-out';
  ctx.drawImage(stamp, left, top); ctx.globalCompositeOperation = 'source-over';
}
function line(x0, y0, x1, y1, r, tool) {
  const dx = x1 - x0, dy = y1 - y0, steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(1, r * 0.25)));
  for (let i = 1; i <= steps; i++) dab(x0 + dx * i / steps, y0 + dy * i / steps, r, tool);
}
function trace(o) { let [x, y] = o.pts[0]; for (const [a, b] of o.pts) { line(x, y, a, b, o.r, o.tool); x = a; y = b; } }
/** Adds points often enough that a fast scribble has no gaps. */
function strokeTo(p) {
  const s = stroke, steps = Math.max(1, Math.ceil(Math.hypot(p.x - s.x, p.y - s.y) / Math.max(1, s.r)));
  if (!SMART[st.tool]) line(s.x, s.y, p.x, p.y, s.r, st.tool);
  for (let i = 1; i <= steps; i++) s.pts.push([s.x + (p.x - s.x) * i / steps, s.y + (p.y - s.y) * i / steps]);
  s.x = p.x; s.y = p.y; render();
}
function endStroke() {
  const s = stroke; stroke = null;
  if (!s || s.pan) return;
  const op = { tool: st.tool, r: s.r, pts: s.pts, patch: null };
  if (SMART[op.tool]) { applyScribble(op); return; }
  const xs = s.pts.map(p => p[0]), ys = s.pts.map(p => p[1]), m = s.r + 2, lo = a => a.reduce((x, y) => Math.min(x, y)), hi = a => a.reduce((x, y) => Math.max(x, y));
  const x = Math.max(0, Math.floor(lo(xs) - m)), y = Math.max(0, Math.floor(lo(ys) - m)), w = Math.min(st.w, Math.ceil(hi(xs) + m)) - x, h = Math.min(st.h, Math.ceil(hi(ys) + m)) - y;
  if (w <= 0 || h <= 0) return;
  const p = st.prev.getContext('2d');
  op.patch = { x, y, data: p.getImageData(x, y, w, h) }; st.ops.push(op);
  let bytes = 0;                                                    // keep only recent patches; older strokes are undone by redrawing the rest
  for (let i = st.ops.length - 1; i >= 0; i--) if (st.ops[i].patch && (bytes += st.ops[i].patch.data.data.length) > UNDO_BYTES && i < st.ops.length - 1) st.ops[i].patch = null;
  p.clearRect(x, y, w, h); p.drawImage(st.cut, x, y, w, h, x, y, w, h);
  st.blur = null; refreshButtons(); render();
}
function undo() {
  if (st.busy || stroke || !st.ops.length) return;
  const o = st.ops.pop();
  if (o.before) st.split = o.before;
  if (!o.patch) { applySplit(st.split); return; }
  for (const c of [st.cut, st.prev]) c.getContext('2d').putImageData(o.patch.data, o.patch.x, o.patch.y);
  st.blur = null; refreshButtons(); render();
}
function ring(e) {
  const on = e && st.tool !== 'move' && !st.original && e.pointerType !== 'touch', r = $('ring');
  r.hidden = !on; if (!on) return;
  const box = $('stage').getBoundingClientRect(), d = +$('brush').value;
  r.style.width = r.style.height = d + 'px'; r.style.transform = `translate(${e.clientX - box.left - d / 2}px,${e.clientY - box.top - d / 2}px)`;
}

/* ---------- controls ---------- */
function setTool(t) { st.tool = t; st.original = false; refreshButtons(); render(); }
function refreshButtons() {
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === st.tool));
  document.querySelectorAll('[data-bg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bg === st.bg));
  $('compare').setAttribute('aria-pressed', st.original); $('undo').disabled = st.busy || !st.ops.length; $('save').disabled = st.busy; $('stage').setAttribute('aria-busy', st.busy);
  $('in').disabled = st.view.zoom >= 8; $('out').disabled = st.view.zoom <= 1;
  $('color').hidden = st.bg !== 'color'; $('save').textContent = `Download ${TYPES[st.type].label}`; $('copy').disabled = st.busy;
  document.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === st.type));
  $('qualityRow').hidden = st.type === 'png';
  $('typeNote').textContent = st.type === 'png' ? 'Best quality, and can be see-through. Files are larger.' : st.type === 'webp' ? 'Small files that can be see-through. Some older programs cannot open them.' : st.bg === 'none' ? 'JPEG cannot be see-through, so the background will be white.' : 'Small files that open everywhere.';
  $('view').style.cursor = st.tool === 'move' ? 'grab' : 'crosshair';
}
function zoomBy(f, p = { x: st.view.x + st.w / st.view.zoom / 2, y: st.view.y + st.h / st.view.zoom / 2 }) {
  const zoom = Math.min(8, Math.max(1, st.view.zoom * f)), k = st.view.zoom / zoom;
  st.view = clampView({ zoom, x: p.x - (p.x - st.view.x) * k, y: p.y - (p.y - st.view.y) * k }, st.w, st.h);
  refreshButtons(); render();
}
function setBackground(bg) { st.bg = bg; st.original = false; refreshButtons(); render(); }

const TYPES = { png: { mime: 'image/png', label: 'PNG' }, jpg: { mime: 'image/jpeg', label: 'JPEG' }, webp: { mime: 'image/webp', label: 'WebP' } };
/** Encodes straight away. canvas.toBlob may wait until the page is idle, which can take many seconds. Null if the browser can't. */
function encode(canvas, mime, quality) {
  const url = canvas.toDataURL(mime, quality); if (!url.startsWith(`data:${mime}`)) return null;
  const text = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
/** The finished picture at the chosen size, or null when nothing is left. JPEG can't be see-through, so it gets white. */
function finished(type) {
  let box = { x: 0, y: 0, w: st.w, h: st.h };
  if ($('crop').checked) box = visibleBounds(st.cut.getContext('2d').getImageData(0, 0, st.w, st.h).data, st.w, st.h);
  if (!box) { say('Everything has been erased, so there is nothing to save.'); return null; }
  const size = saveSize(box.w, box.h, +$('size').value), c = make(size.w, size.h), ctx = c.getContext('2d');
  if (type === 'jpg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.imageSmoothingQuality = 'high'; ctx.scale(size.w / box.w, size.h / box.h); ctx.translate(-box.x, -box.y); paint(ctx);
  return c;
}
function save() {
  const c = finished(st.type); if (!c) return;
  const blob = encode(c, TYPES[st.type].mime, +$('quality').value);
  if (!blob) { say('This photo is too large for your browser to save. Choose a smaller picture size.'); return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: outputName(st.name, st.type) });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  say(`Saved ${a.download} (${c.width} × ${c.height} pixels, ${formatBytes(blob.size)}).`);
}
async function copy() {
  const c = finished('png'); if (!c) return;
  const blob = encode(c, 'image/png');
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); say('Copied. Paste it into a document, chat or design.'); }
  catch { say('Your browser did not allow copying. Download the picture instead.'); }
}

function wire() {
  $('file').addEventListener('change', e => { open(e.target.files[0]); e.target.value = ''; });
  askFirst($('editor'), () => $('file').click()); $('example').addEventListener('click', () => open(examplePhoto('person', 'example.jpg'))); refreshButtons();
  const drop = $('drop');
  document.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('sb-over'); });
  document.addEventListener('dragleave', () => drop.classList.remove('sb-over'));
  document.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('sb-over'); open(e.dataTransfer.files[0]); });
  document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files ?? [])].find(x => x.type.startsWith('image/')); if (f) open(f); });
  $('another').addEventListener('click', () => $('file').click());

  document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  document.querySelectorAll('[data-bg]').forEach(b => b.addEventListener('click', () => { if (b.dataset.bg === 'image') $('bgfile').click(); else setBackground(b.dataset.bg); }));
  $('color').addEventListener('input', render);
  $('bgfile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), s = fitPixels(b.width, b.height);
      st.bgImage = make(s.w, s.h); st.bgImage.getContext('2d').drawImage(b, 0, 0, s.w, s.h); b.close(); setBackground('image');
    } catch { say('That background picture could not be opened.'); }
  });
  $('undo').addEventListener('click', undo);
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !isEmpty()) { e.preventDefault(); undo(); } });
  $('in').addEventListener('click', () => zoomBy(1.6)); $('out').addEventListener('click', () => zoomBy(1 / 1.6));
  $('compare').addEventListener('click', () => { st.original = !st.original; refreshButtons(); render(); });
  $('save').addEventListener('click', save);
  document.querySelectorAll('[data-type]').forEach(b => b.addEventListener('click', () => { st.type = b.dataset.type; refreshButtons(); }));
  document.querySelector('[data-type=webp]').hidden = !encode(make(1, 1), 'image/webp', 0.9);      // Safari can't make WebP
  $('copy').hidden = !(navigator.clipboard?.write && typeof ClipboardItem !== 'undefined'); $('copy').addEventListener('click', copy);
  addEventListener('resize', render);

  const v = $('view');
  v.addEventListener('pointerdown', e => {
    if (stroke || st.busy || e.button) return;
    e.preventDefault(); v.setPointerCapture(e.pointerId);
    if (st.tool === 'move') { stroke = { pan: true, id: e.pointerId, cx: e.clientX, cy: e.clientY, x: st.view.x, y: st.view.y }; return; }
    if (st.original) { st.original = false; refreshButtons(); }
    const p = at(e), r = +$('brush').value / 2 / cssScale();
    stroke = { id: e.pointerId, r, x: p.x, y: p.y, pts: [] }; strokeTo(p);
  });
  v.addEventListener('pointermove', e => {
    ring(e);
    if (!stroke || e.pointerId !== stroke.id) return;
    if (stroke.pan) { const s = cssScale(); st.view = clampView({ zoom: st.view.zoom, x: stroke.x - (e.clientX - stroke.cx) / s, y: stroke.y - (e.clientY - stroke.cy) / s }, st.w, st.h); render(); }
    else strokeTo(at(e));
  });
  for (const t of ['pointerup', 'pointercancel']) v.addEventListener(t, e => { if (stroke?.id === e.pointerId) endStroke(); });
  v.addEventListener('pointerleave', () => ring(null));
  v.addEventListener('wheel', e => { if (!e.ctrlKey && st.view.zoom === 1 && e.deltaY > 0) return; e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, at(e)); }, { passive: false });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('../sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; });   // shown once everything is saved
  }
}
/** The cut-out goes along to the next tool. */
const along = async () => { if (!st.cut || st.busy) return []; const c = finished('png'), b = c && encode(c, 'image/png'); return b ? [new File([b], outputName(st.name, 'png'), { type: 'image/png' })] : []; };
if (typeof document !== 'undefined') { wire(); tools({ app: 'photo-editor', give: along, take: l => open(l[0]) }).then(() => { document.body.dataset.ready = 1; }); }
