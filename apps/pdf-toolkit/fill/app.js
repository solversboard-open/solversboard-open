import { toPage, fieldsOf, fitField, mayFill, outName, LEAD } from './logic.js';
import { drawPage, shownText, shape } from './overlay.js';
import { stamp, hasSignature } from './stamp.js';
import { openFonts, Paper } from '../paper.js';
import { setUp, askSignature, remembered, forget } from './sign.js';
import { t, placeHint } from './words.js';
import { setEmpty, askFirst } from '../empty.js';
import { tools } from '../tools.js';
import { exampleForm } from '../example-form.js';

const $ = id => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-label]')) { e.ariaLabel = t(e.dataset.label); e.title = t(e.dataset.label); }
let hide = 0; function say(text, undo) { const box = $('toast'); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo; box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 5500); }

/* ---------- the open file ---------- */
let file = null, scale = 1, zoom = 0, tool = '', chosen = null, dirty = false, signature = null, turn = 0; const ZOOMS = [1, 1.4, 2, 2.8, 4];
let fonts = null; const fontsReady = openFonts(SB_FONT).then(f => { fonts = f; }), ruler = () => (ruler.paper ??= new Paper(fonts)), wide = (s, at) => ruler().width(s, at);
const touch = () => { dirty = true; }; addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
const problem = key => { $('problem').hidden = !key; $('problem').textContent = key ? t(key) : ''; };
function askPassword(again) { $('pass').value = ''; $('pass-wrong').hidden = !again; $('pass-box').showModal(); $('pass').focus(); return new Promise(ok => { $('pass-form').onsubmit = e => { e.preventDefault(); $('pass-box').close(); ok($('pass').value); }; $('pass-cancel').onclick = () => { $('pass-box').close(); ok(null); }; $('pass-box').oncancel = () => ok(null); }); }

async function open(f) {
  const mine = ++turn; problem(''); $('busy').hidden = false; $('place').hidden = true; let pdf = null, gone = false;
  try {
    await fontsReady; const bytes = new Uint8Array(await f.arrayBuffer()); pdfjsLib.GlobalWorkerOptions.workerSrc = '../vendor/pdf.worker.min.js'; const task = pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false, enableXfa: true });
    task.onPassword = (use, why) => { $('busy').hidden = true; askPassword(why === 2).then(p => { if (p === null) { gone = true; task.destroy(); } else { $('busy').hidden = false; use(p); } }); };
    pdf = await task.promise; if (mine !== turn) return; if (pdf.isPureXfa) throw Object.assign(new Error('xfa'), { key: 'xfa' }); if (!mayFill(await pdf.getPermissions())) throw Object.assign(new Error('no'), { key: 'noFill' });
    const pages = []; for (let n = 1; n <= pdf.numPages; n++) { const page = await pdf.getPage(n), view = page.getViewport({ scale: 1 }); pages.push({ page, w: view.width, h: view.height, transform: view.transform, fields: fieldsOf(await page.getAnnotations(), r => view.convertToViewportRectangle(r)), items: [] }); }
    file?.pdf.destroy(); let locked = !!(await pdf.getMetadata().catch(() => null))?.info?.EncryptFilterName; if (!locked) try { await PDFLib.PDFDocument.load(bytes, { updateMetadata: false }); } catch { locked = true; }
    const values = new Map(); for (const p of pages) for (const x of p.fields) if (x.kind === 'check' || x.kind === 'radio') { if (!values.has(x.name)) values.set(x.name, 'Off'); if (x.value === x.on) values.set(x.name, x.on); } else if (x.kind !== 'sign') values.set(x.name, x.value);
    file = { pdf, bytes, raw: f, name: f.name, pages, values, locked }; dirty = false; chosen = null; zoom = 0; const n = pages.reduce((s, p) => s + p.fields.filter(x => !x.locked).length, 0); $('about').textContent = n ? t('hasForm', { n }) : t('noForm'); $('about-locked').hidden = !locked; $('about-signed').hidden = !hasSignature(bytes); $('name').textContent = f.name; setEmpty(false); pick(''); choose(null); build();
  } catch (e) { if (!e.key && !gone) console.warn(e); pdf?.destroy(); setEmpty(!file); if (!gone) problem(e.key ?? 'bad'); } finally { $('busy').hidden = true; $('place').hidden = false; }
}
const choice = files => { const f = files?.[0]; if (f && (!dirty || confirm(t('foot')))) open(f); };
askFirst($('editor'), () => $('file').click()); $('example').onclick = async () => open(await exampleForm(PDFLib));
for (const id of ['file', 'file2']) $(id).onchange = e => { const l = [...e.target.files]; e.target.value = ''; choice(l); };
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('sb-over'); }); addEventListener('dragleave', () => $('drop').classList.remove('sb-over')); addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('sb-over'); choice(e.dataTransfer.files); });

/* ---------- showing pages ---------- */
let watcher = null;
function build() {
  watcher?.disconnect(); $('sheets').replaceChildren(...file.pages.map((p, i) => { p.sheet = make('div', { className: 'sheet', ariaLabel: t('pageOf', { n: i + 1, all: file.pages.length }) }); p.sheet.role = 'group'; p.sheet.addEventListener('click', e => { if (e.target === p.sheet || e.target.tagName === 'CANVAS') put(p, e); }); return p.sheet; }));
  watcher = new IntersectionObserver(list => { for (const e of list) { const p = file.pages.find(x => x.sheet === e.target); if (!p) continue; p.near = e.isIntersecting; if (p.near) render(p); else { p.task?.cancel(); p.canvas?.remove(); p.canvas = null; } } }, { rootMargin: '700px' }); layout(); for (const p of file.pages) watcher.observe(p.sheet);
}
function layout() { const room = $('sheets').clientWidth; for (const p of file.pages) { p.scale = Math.min(1.6, room / p.w) * ZOOMS[zoom]; p.sheet.style.width = p.w * p.scale + 'px'; p.sheet.style.height = p.h * p.scale + 'px'; } scale = file.pages[0].scale; for (const p of file.pages) { p.sheet.replaceChildren(...p.fields.map(f => fieldBox(p, f)), ...p.items.map(i => itemBox(p, i))); p.canvas = null; if (p.near) render(p); } $('zoom-in').disabled = zoom === ZOOMS.length - 1; $('zoom-out').disabled = !zoom; }
async function render(p) {
  if (p.canvas) return; const k = Math.min(Math.min(2, devicePixelRatio || 1) * p.scale, Math.sqrt(12e6 / (p.w * p.h))), v = p.page.getViewport({ scale: k }), c = make('canvas', { width: Math.round(v.width), height: Math.round(v.height) }); p.canvas = c; p.sheet.prepend(c); p.task?.cancel();
  try { p.task = p.page.render({ canvasContext: c.getContext('2d'), viewport: v, annotationMode: 2 }); await p.task.promise; } catch (e) { if (e.name !== 'RenderingCancelledException') console.warn(e); }
}
$('zoom-in').onclick = () => { zoom++; rescale(); }; $('zoom-out').onclick = () => { zoom--; rescale(); };
function rescale() { const s = $('sheets'), i = file.pages.findIndex(p => p.sheet.getBoundingClientRect().bottom > 120), p = file.pages[Math.max(0, i)], r = p.sheet.getBoundingClientRect(), part = (120 - r.top) / r.height, side = s.scrollLeft / s.scrollWidth; layout(); const q = p.sheet.getBoundingClientRect(); scrollBy(0, q.top + part * q.height - 120); s.scrollLeft = side * s.scrollWidth; }
let lastWide = innerWidth; addEventListener('resize', () => { if (!file || innerWidth === lastWide) return; lastWide = innerWidth; layout(); });

/* ---------- the form's own boxes ---------- */
const place = (el, p, [x, y, w, h]) => { Object.assign(el.style, { left: x * p.scale + 'px', top: y * p.scale + 'px', width: w * p.scale + 'px', height: h * p.scale + 'px' }); return el; };
const twins = (f, from) => { for (const p of file.pages) for (const x of p.fields) if (x.name === f.name && x.el && x.el !== from) x.sync?.(); };
function fieldBox(p, f) {
  const label = f.label || f.name.replace(/^.*\./, '') || t('field', { n: 1 }), get = () => file.values.get(f.name), set = v => { file.values.set(f.name, v); touch(); twins(f, f.el); };
  if (f.kind === 'sign') { f.el = place(make('button', { type: 'button', className: 'box sign', textContent: t('signHere'), ariaLabel: `${t('signHere')}: ${label}`, onclick: () => signIn(p, f) }), p, f.box); return f.el; }
  if (f.kind === 'check' || f.kind === 'radio') { const el = make('input', { type: 'checkbox', className: 'box tick', ariaLabel: label + (f.kind === 'radio' ? ` (${f.on})` : ''), disabled: f.locked }); if (f.kind === 'radio') el.role = 'radio'; f.sync = () => { el.checked = get() === f.on; }; el.onchange = () => { set(el.checked ? f.on : 'Off'); f.sync(); }; f.sync(); f.el = place(el, p, f.box); return f.el; }
  let el; const text = () => shownText(f, get() ?? ''), fit = () => { const s = text(), r = fitField(s || 'x', shape(f), wide); Object.assign(el.style, { fontSize: r.size * p.scale + 'px', letterSpacing: f.cells ? (f.box[2] / f.cells - r.size * 0.572) * p.scale + 'px' : '', textIndent: f.cells ? (f.box[2] / f.cells - r.size * 0.572) / 2 * p.scale + 'px' : '' }); el.classList.toggle('over', !!s && !r.fits); el.title = s && !r.fits ? t('tooLong') : label; };
  if (f.kind === 'choice' && !f.edit) { el = make('select', { multiple: f.many }, ...(f.many || f.options.some(o => !o.text.trim()) ? [] : [make('option', { value: '', textContent: '' })]), ...f.options.map(o => make('option', { value: o.value, textContent: o.text }))); f.sync = () => { const v = get(); for (const o of el.options) o.selected = v.includes(o.value) || (!v.length && !o.value.trim()); fit(); }; el.onchange = () => { set([...el.selectedOptions].map(o => o.value).filter(v => v.trim())); fit(); }; }
  else { el = make(f.multi ? 'textarea' : 'input', { autocomplete: 'off', spellcheck: false }); if (!f.multi) el.type = f.secret ? 'password' : 'text'; if (f.max) el.maxLength = f.max; f.sync = () => { el.value = f.kind === 'choice' ? text() : get(); fit(); }; el.oninput = () => { set(f.kind === 'choice' ? (el.value ? [f.options.find(o => o.text === el.value)?.value ?? el.value] : []) : el.value); fit(); if (f.must) el.classList.toggle('must', !el.value); }; if (f.edit) { const id = 'l' + f.id; el.setAttribute('list', id); p.sheet.append(make('datalist', { id }, ...f.options.map(o => make('option', { value: o.text })))); } }
  el.className = 'box write' + (f.must && !text() ? ' must' : ''); el.ariaLabel = label; if (f.must) el.ariaRequired = true; el.disabled = f.locked; el.style.color = f.color; el.style.textAlign = f.cells ? 'left' : ['left', 'center', 'right'][f.align]; f.el = place(el, p, f.box); f.sync(); return el;
}

/* ---------- added items ---------- */
const marks = new Map(); function mark(kind, color) { const key = kind + color; if (!marks.has(key)) { const c = make('canvas', { width: 160, height: 160 }), x = c.getContext('2d', { willReadFrequently: true }); x.strokeStyle = color; x.lineWidth = 20; x.lineCap = x.lineJoin = 'round'; x.beginPath(); for (const l of (kind === 'tick' ? [[[22, 88], [62, 130], [138, 30]]] : [[[28, 28], [132, 132]], [[132, 28], [28, 132]]])) { x.moveTo(...l[0]); for (const q of l.slice(1)) x.lineTo(...q); } x.stroke(); marks.set(key, c); } return marks.get(key); }
let textSize = 11, inkColor = '#000000'; const INK = { black: '#000000', blue: '#1432a0' };
function pick(k) { tool = tool === k ? '' : k; for (const b of $('tools').children) b.setAttribute('aria-pressed', b.dataset.k === tool); $('hint').textContent = tool ? placeHint(tool) : ''; $('hint').hidden = !tool; $('sheets').classList.toggle('placing', !!tool); }
$('tools').append(...['text', 'tick', 'cross', 'date', 'sign'].map(k => { const b = make('button', { type: 'button', className: 'mini', textContent: t(k), onclick: async () => { choose(null); if (k === 'sign' && tool !== 'sign' && !(await haveSignature())) return; pick(k); } }); b.dataset.k = k; return b; }));
const today = () => new Intl.DateTimeFormat(navigator.language, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
async function haveSignature(fresh = false) { if (!fresh) signature ??= await remembered(); if (signature && !fresh) return true; const c = await askSignature(); if (c) signature = c; showSaved(); return !!c; }
function put(p, e) {
  if (!tool) { choose(null); return; } const r = p.sheet.getBoundingClientRect(), x = (e.clientX - r.left) / p.scale, y = (e.clientY - r.top) / p.scale, k = tool; let i;
  if (k === 'text' || k === 'date') { i = { type: 'text', x, y: y - textSize * 0.62, text: k === 'date' ? today() : '', size: textSize, color: inkColor, gap: 0 }; pick(''); }
  else if (k === 'sign') { const w = Math.min(130, p.w * 0.4), h = w * signature.height / signature.width, s = Math.min(1, 60 / h); i = { type: 'sign', picture: signature, x: x - w * s / 2, y: y - h * s / 2, w: w * s, h: h * s }; pick(''); } else i = { type: k, picture: mark(k, inkColor), color: inkColor, x: x - textSize * 0.6, y: y - textSize * 0.6, w: textSize * 1.2, h: textSize * 1.2 };
  add(p, i); if (k === 'text') i.el.querySelector('textarea').focus();
}
function add(p, i) { p.items.push(i); p.sheet.append(itemBox(p, i)); touch(); choose({ p, i }); }
async function signIn(p, f) { if (!(await haveSignature())) return; const [x, y, w, h] = f.box, s = Math.min(w / signature.width, h * 1.25 / signature.height), W = signature.width * s, H = signature.height * s; for (const old of p.items.filter(q => q.of === f.id)) take(p, old); add(p, { type: 'sign', of: f.id, picture: signature, x: x + Math.min(4, (w - W) / 2), y: y + (h - H) / 2, w: W, h: H }); }
function itemBox(p, i) {
  const box = make('div', { className: 'item ' + i.type }), grip = make('button', { type: 'button', className: 'grip', textContent: '✥', ariaLabel: `${t('move')}: ${i.type === 'text' ? i.text || t('text') : t(i.type)}`, title: t('moveHelp') }); i.el = box;
  if (i.type === 'text') { const a = make('textarea', { value: i.text, rows: 1, spellcheck: false, ariaLabel: t('typeHere'), placeholder: t('typeHere') }); a.oninput = () => { i.text = a.value; touch(); place_(); }; a.onfocus = () => choose({ p, i }); a.onblur = () => setTimeout(() => { if (!i.text.trim() && p.items.includes(i) && chosen?.i !== i) take(p, i); }, 0); box.append(a, grip); }
  else { const c = make('canvas', { width: i.picture.width, height: i.picture.height }); c.getContext('2d').drawImage(i.picture, 0, 0); box.append(c, grip); }
  function place_() { if (i.type === 'text') { const lines = i.text.split('\n'), w = Math.max(...lines.map(l => wide(l, i.size) + [...l].length * i.gap), i.text ? 6 : wide(t('typeHere'), i.size)) + i.size * 0.6, a = box.firstElementChild; place(box, p, [i.x, i.y, w, lines.length * LEAD * i.size]); Object.assign(a.style, { fontSize: i.size * p.scale + 'px', lineHeight: LEAD, color: i.color, letterSpacing: i.gap * p.scale + 'px' }); } else place(box, p, [i.x, i.y, i.w, i.h]); box.classList.toggle('near', i.x * p.scale < 44); } i.place = place_; place_();
  const clamp = () => { i.x = Math.max(-5, Math.min(p.w - 8, i.x)); i.y = Math.max(-5, Math.min(p.h - 8, i.y)); }; let from = null;
  const down = e => { if (e.button) return; choose({ p, i }); from = { x: e.clientX, y: e.clientY, ix: i.x, iy: i.y }; e.currentTarget.setPointerCapture(e.pointerId); if (e.currentTarget !== grip) e.preventDefault(); }, move = e => { if (!from) return; i.x = from.ix + (e.clientX - from.x) / p.scale; i.y = from.iy + (e.clientY - from.y) / p.scale; clamp(); place_(); touch(); }, up = () => { from = null; }; for (const el of i.type === 'text' ? [grip] : [grip, box.firstElementChild]) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
  grip.onfocus = () => choose({ p, i }); grip.onkeydown = e => { const s = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (d) { e.preventDefault(); i.x += d[0]; i.y += d[1]; clamp(); place_(); touch(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeItem(p, i); } }; return box;
}
function choose(c) { const old = chosen; chosen = c; if (old && old.i !== c?.i) { old.i.el?.classList.remove('on'); if (old.i.type === 'text' && !old.i.text.trim() && old.p.items.includes(old.i)) take(old.p, old.i); } if (c) c.i.el.classList.add('on'); $('item-tools').hidden = !c; if (c) { $('color').parentElement.hidden = c.i.type === 'sign'; $('gap-box').hidden = c.i.type !== 'text'; $('gap').value = c.i.gap ?? 0; $('color').value = c.i.color === INK.blue ? 'blue' : 'black'; $('new-sign').hidden = c.i.type !== 'sign'; if (old?.i !== c.i) { const under = c.i.el.getBoundingClientRect().bottom + 24 - $('item-tools').parentElement.getBoundingClientRect().top; if (under > 0) scrollBy(0, under); } } }
function take(p, i) { p.items = p.items.filter(x => x !== i); i.el?.remove(); if (chosen?.i === i) { chosen = null; $('item-tools').hidden = true; } }
function removeItem(p, i) { const here = file; take(p, i); touch(); say(t('removed'), () => { if (file === here) add(p, i); }); }
const resize = k => { const { i } = chosen; if (i.type === 'text') textSize = i.size = Math.max(5, Math.min(60, Math.round((i.size + (k > 1 ? 1 : -1)) * 2) / 2)); else { const w = Math.max(5, i.w * k), h = w * i.h / i.w; i.x += (i.w - w) / 2; i.y += (i.h - h) / 2; i.w = w; i.h = h; } i.place(); touch(); };
$('bigger').onclick = () => resize(1.12); $('smaller').onclick = () => resize(1 / 1.12); $('remove').onclick = () => removeItem(chosen.p, chosen.i); $('gap').oninput = () => { chosen.i.gap = +$('gap').value; chosen.i.place(); touch(); };
$('color').onchange = () => { const { p, i } = chosen; inkColor = i.color = INK[$('color').value]; touch(); if (i.type === 'text') i.place(); else { i.picture = mark(i.type, i.color); const old = i.el; old.replaceWith(itemBox(p, i)); choose({ p, i }); i.el.classList.add('on'); } };
$('new-sign').onclick = async () => { const { p, i } = chosen; if (!(await haveSignature(true))) return; i.picture = signature; i.h = i.w * signature.height / signature.width; const old = i.el; old.replaceWith(itemBox(p, i)); choose({ p, i }); i.el.classList.add('on'); touch(); };
async function showSaved() { $('saved-sign').hidden = !(await remembered()); } $('forget').onclick = () => { forget(); signature = null; showSaved(); say(t('forgot')); };

/* ---------- saving ---------- */
// Boxes nobody changed keep the look the form's maker gave them.
const changed = f => String(file.values.get(f.name)) !== String(f.value), ownBoxes = () => { const own = new Set(); for (const p of file.pages) for (const f of p.fields) if ((f.kind === 'text' || f.kind === 'choice') && (!f.drawn || changed(f) || (f.kind === 'text' && !f.value))) own.add(f.id); return own; };
const drawAll = (paper, p, own, missing) => drawPage(paper, { fields: p.fields, values: file.values, items: p.items.filter(i => i.type !== 'text' || i.text.trim()), own, missing, mark });
async function direct() {
  const own = ownBoxes(), states = new Map(), info = file.pages.map(p => ({ matrix: toPage(p.transform, p.h), used: false })); for (const p of file.pages) for (const f of p.fields) if (f.kind === 'check' || f.kind === 'radio') states.set(f.id, file.values.get(f.name) === f.on ? f.on : 'Off'); const taken = new Set(own); for (const p of file.pages) for (const f of p.fields) if (f.kind === 'sign' && p.items.some(i => i.of === f.id)) taken.add(f.id);
  return stamp(PDFLib, file.bytes, { pages: info, taken, states, overlay: async missing => { const paper = new Paper(fonts); file.pages.forEach((p, n) => { paper.page([p.w, p.h]); drawAll(paper, p, own, missing); info[n].used = paper.pages[n].length > 0; }); return info.some(x => x.used) ? new Uint8Array(await (await paper.pdf()).arrayBuffer()) : null; } });
}
async function pictures() {
  const own = ownBoxes(), store = file.pdf.annotationStorage, paper = new Paper(fonts); for (const p of file.pages) for (const f of p.fields) if (own.has(f.id)) store.setValue(f.id, { value: '' }); else if (f.kind === 'check' || f.kind === 'radio') store.setValue(f.id, { value: file.values.get(f.name) === f.on });
  for (const p of file.pages) { const k = Math.min(2.8, Math.sqrt(16e6 / (p.w * p.h))), v = p.page.getViewport({ scale: k }), c = make('canvas', { width: Math.round(v.width), height: Math.round(v.height) }); await p.page.render({ canvasContext: c.getContext('2d'), viewport: v, annotationMode: 3 }).promise; c.photo = true; paper.page([p.w, p.h]); paper.picture(c, 0, 0, p.w, p.h); drawAll(paper, p, own, new Set()); } return new Uint8Array(await (await paper.pdf({ title: file.name.replace(/\.pdf$/i, '') })).arrayBuffer());
}
async function result() { choose(null); if (file.locked) return { bytes: await pictures(), swapped: false }; try { return { bytes: await direct(), swapped: false }; } catch (e) { console.warn(e); return { bytes: await pictures(), swapped: true }; } }
async function save(give) {
  const b = [$('download'), $('share')]; b.forEach(x => { x.disabled = true; }); $('download').textContent = t('working'); await new Promise(r => setTimeout(r, 30));
  try { const { bytes, swapped } = await result(), name = outName(file.name); await give(new File([bytes], name, { type: 'application/pdf' })); dirty = false; const empty = new Set(); let over = false; for (const p of file.pages) for (const f of p.fields) { if (f.must && !f.locked && (f.kind === 'text' || f.kind === 'choice') && !file.values.get(f.name)?.length) empty.add(f.name); if (f.el?.classList.contains('over')) over = true; } say([t(swapped ? 'asPictures' : 'done', { n: name }), empty.size ? t('must', { n: empty.size }) : '', over ? t('tooSmall') : ''].filter(Boolean).join(' ')); }
  catch (e) { if (e.name !== 'AbortError') { console.error(e); say(t('failed')); } } finally { b.forEach(x => { x.disabled = false; }); $('download').textContent = t('download'); }
}
$('download').onclick = () => save(f => { const url = URL.createObjectURL(f); make('a', { href: url, download: f.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000); });
try { $('share').hidden = !navigator.canShare?.({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] }); } catch { /* sharing is not available */ } $('share').onclick = () => save(f => navigator.share({ files: [f] }));

setUp(); showSaved();
/** The PDF goes along as it is now; what was typed becomes part of it. */
async function along() { if (!file) return []; if (!dirty) return [file.raw]; $('busy').hidden = false; await new Promise(r => setTimeout(r, 30)); try { const { bytes } = await result(); dirty = false; return [new File([bytes], outName(file.name), { type: 'application/pdf' })]; } finally { $('busy').hidden = true; } }
tools({ app: 'pdf-toolkit', give: along, take: l => { const f = l.find(f => f.type === 'application/pdf'); if (f) return open(f); } }).then(() => { document.body.dataset.ready = 1; });
if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('../sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
