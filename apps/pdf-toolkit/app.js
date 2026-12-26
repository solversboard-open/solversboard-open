import { parseRanges, rangesToText, PAGE_SIZES, fitImage, watermarkPlacement, fitFontSize, formatBytes, hexToRgb01, baseName, filesOf, movePages, pageNumber, onTurned } from './logic.js';
import { shrinkPictures } from './shrink.js';
import { mayFill } from './fill/logic.js';
import { makeZip } from './zip.js';
import { t } from './words.js';
import { setEmpty, askFirst } from './empty.js';
import { exampleForm } from './example-form.js';
import { examplePhoto } from './example.js';
import { tools, mark as markTool } from './tools.js';

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
const $ = id => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, canvas = (w, h) => make('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }), rest = () => new Promise(r => setTimeout(r));
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-label]')) { e.ariaLabel = t(e.dataset.label); e.title = e.ariaLabel; }
let hide = 0; function say(text, undo) { const box = $('toast'); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo; box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 7000); }
const friendly = (key, values) => Object.assign(new Error(key), { say: t(key, values) }), waiting = text => { $('busy').hidden = !text; $('busy').textContent = text; };

/* ---------- files and pages ---------- */
// A source: { name, size, file, pdf (pdf.js), bytes, count, locked } or { name, size, file, pic, w, h }. A page: { id, src, i, rot, raw (small picture), li }.
let pages = [], past = [], ids = 1, last = -1; const chosen = new Set();
const opt = { paper: 'a4', margin: 24, mark: false, text: t('markStart'), place: 'diagonal', size: 64, strength: 25, color: '#888888', num: '', numAt: 'bottom', comp: 'none', q: 0.7, dpi: 130, how: 'all', every: 5 };
function askPassword(name, again) { $('pass').value = ''; $('pass-hint').textContent = t('passHint', { name }); $('pass-wrong').hidden = !again; $('pass-box').showModal(); $('pass').focus(); return new Promise(ok => { $('pass-form').onsubmit = e => { e.preventDefault(); $('pass-box').close(); ok($('pass').value); }; $('pass-cancel').onclick = () => { $('pass-box').close(); ok(null); }; $('pass-box').oncancel = () => ok(null); }); }
async function openPdf(file) {
  const bytes = new Uint8Array(await file.arrayBuffer()); pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; const task = pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false }); let gone = false;
  task.onPassword = (use, why) => askPassword(file.name, why === 2).then(p => { if (p === null) { gone = true; task.destroy(); } else use(p); });
  let pdf; try { pdf = await task.promise; } catch (e) { if (gone) return null; throw e; }
  if (pdf.isPureXfa) throw friendly('xfa', { name: file.name }); if (!mayFill(await pdf.getPermissions())) throw friendly('noUse', { name: file.name });
  let locked = !!(await pdf.getMetadata().catch(() => null))?.info?.EncryptFilterName, doc = null; if (!locked) try { doc = await PDFDocument.load(bytes, { updateMetadata: false }); } catch { locked = true; }
  return { name: file.name, size: file.size, file, pdf, bytes, doc, count: pdf.numPages, locked };
}
async function openPic(file) { const pic = await createImageBitmap(file, { imageOrientation: 'from-image' }); if (pic.width * pic.height < 1) throw new Error('empty'); return { name: file.name, size: file.size, file, pic, w: pic.width, h: pic.height, count: 1 }; }
async function add(files) {
  const list = [...files], notes = []; if (!list.length) return; remember(); const before = pages.length;
  for (const [i, f] of list.entries()) {
    waiting(list.length > 1 ? t('busy', { n: i + 1, all: list.length }) : t('busyOne')); await rest();
    try { const src = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? await openPdf(f) : await openPic(f); if (!src) continue; if (src.locked) notes.push(t('locked', { name: f.name })); if (!before && !pages.length) $('name').value = baseName(f.name); for (let n = 0; n < src.count; n++) pages.push({ id: ids++, src, i: n, rot: 0, raw: null, li: null }); }
    catch (e) { if (!e.say) console.warn(e?.message); notes.push(e.say ?? t('bad', { name: f.name })); }
  }
  waiting(''); if (pages.length === before) past.pop(); draw(); if (notes.length) say(notes.join(' '));
}
/** Seen size of a page in points, without the turning done here. */
async function sizeOf(p) { if (p.w) return; if (p.src.pic) return; const v = (p.page = await p.src.pdf.getPage(p.i + 1)).getViewport({ scale: 1 }); p.w = v.width; p.h = v.height; }
function sheet(p) { const { w, h } = p.src; if (opt.paper === 'fit') { const k = Math.min(1, 1190 / Math.max(w, h)); return [w * k, h * k]; } return PAGE_SIZES[opt.paper].slice().sort((a, b) => (w > h ? b - a : a - b)); }
const plain = p => (p.src.pic ? sheet(p) : [p.w, p.h]), seen = p => { const [w, h] = plain(p); return p.rot % 180 ? [h, w] : [w, h]; };
/** One page as a picture, turned as chosen, without marks. scale: pixels for a point. */
async function picture(p, scale) {
  await sizeOf(p); const [W, H] = seen(p), c = canvas(W * scale, H * scale), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  if (!p.src.pic) { await p.page.render({ canvasContext: x, viewport: p.page.getViewport({ scale, rotation: (p.page.rotate + p.rot) % 360 }) }).promise; return c; }
  const [w, h] = plain(p), r = fitImage(p.src.w, p.src.h, w, h, opt.paper === 'fit' ? 0 : opt.margin); x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(p.rot * Math.PI / 180); x.scale(scale, scale); x.drawImage(p.src.pic, r.x - w / 2, r.y - h / 2, r.w, r.h); return c;
}

/* ---------- watermark and numbers ---------- */
const ruler = canvas(1, 1).getContext('2d'), FONT = 'Arial, Helvetica, sans-serif', widthAt1 = (s, bold) => { ruler.font = `${bold ? '700 ' : ''}100px ${FONT}`; return ruler.measureText(s).width / 100; };
/** What is written on a page: [{ text, x, y, size, deg, bold, color, alpha }], from the bottom left of the page as it is seen. */
function wordsOn(W, H, n, all, width = widthAt1) {
  const out = [], text = opt.text.trim(); if (opt.mark && text) { const one = width(text, true), size = fitFontSize(one, opt.size, (opt.place === 'diagonal' ? Math.hypot(W, H) : W) * 0.85); out.push({ text, ...watermarkPlacement(W, H, one * size, size, opt.place), size, bold: true, color: opt.color, alpha: opt.strength / 100 }); }
  if (opt.num) { const s = pageNumber(opt.num, n, all), w = width(s, false) * 10, edge = 24; out.push({ text: s, size: 10, deg: 0, bold: false, color: '#444444', alpha: 1, x: opt.numAt === 'bottomLeft' ? edge : /Right/.test(opt.numAt) ? W - edge - w : (W - w) / 2, y: opt.numAt === 'topRight' ? H - edge - 6 : 18 }); } return out;
}
function paintWords(x, W, H, scale, n, all) { for (const o of wordsOn(W, H, n, all)) { x.save(); x.translate(o.x * scale, (H - o.y) * scale); x.rotate(-o.deg * Math.PI / 180); x.globalAlpha = o.alpha; x.fillStyle = o.color; x.font = `${o.bold ? '700 ' : ''}${o.size * scale}px ${FONT}`; x.fillText(o.text, 0, 0); x.restore(); } }
/** Writes the same into a PDF page. Letters its built-in font does not have are put in as a small picture. */
async function writeWords(doc, page, fonts, turn, n, all) {
  const box = page.getCropBox(), [W, H] = turn % 180 ? [box.height, box.width] : [box.width, box.height], known = s => { try { fonts.bold.encodeText(s); return true; } catch { return false; } };
  for (const o of wordsOn(W, H, n, all, (s, bold) => (known(s) ? fonts[bold ? 'bold' : 'plain'].widthOfTextAtSize(s, 1) : widthAt1(s, bold)))) {
    const at = onTurned(o.x, o.y, o.deg, turn, box.width, box.height); if (known(o.text)) { page.drawText(o.text, { x: box.x + at.x, y: box.y + at.y, size: o.size, font: fonts[o.bold ? 'bold' : 'plain'], color: rgb(...hexToRgb01(o.color)), opacity: o.alpha, rotate: degrees(at.deg) }); continue; }
    const k = 3, low = o.size * 0.3, high = o.size * 1.1, w = widthAt1(o.text, o.bold) * o.size, key = [o.text, o.size, o.color].join('|'); let pic = fonts.pics.get(key); if (!pic) { const c = canvas(w * k, (low + high) * k), x = c.getContext('2d'); x.fillStyle = o.color; x.font = `${o.bold ? '700 ' : ''}${o.size * k}px ${FONT}`; x.fillText(o.text, 0, high * k); pic = await doc.embedPng(c.toDataURL('image/png')); fonts.pics.set(key, pic); }
    const a = at.deg * Math.PI / 180; page.drawImage(pic, { x: box.x + at.x + Math.sin(a) * low, y: box.y + at.y - Math.cos(a) * low, width: w, height: low + high, rotate: degrees(at.deg), opacity: o.alpha });
  }
}

/* ---------- the pages on the screen ---------- */
const watch = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { const p = pages.find(p => p.li === e.target); if (p) small(p); } }, { rootMargin: '400px' });
let queue = Promise.resolve(); function small(p) { const key = [p.rot, p.src.pic ? opt.paper + opt.margin : ''].join(); if (p.key === key) return; p.key = key; queue = queue.then(async () => { if (p.key !== key || !pages.includes(p)) return; try { await sizeOf(p); p.raw = await picture(p, 220 / Math.max(...seen(p))); paint(p); } catch (e) { console.warn(e?.message); } }); }
function paint(p) { if (!p.raw || !p.li) return; const c = p.li.querySelector('canvas'), n = pages.indexOf(p) + 1; c.width = p.raw.width; c.height = p.raw.height; const x = c.getContext('2d'); x.drawImage(p.raw, 0, 0); const [W, H] = seen(p); paintWords(x, W, H, c.width / W, n, pages.length); }
const TOOLS = ['', 'mark', 'compress']; let tool = ''; const many = n => (n === 1 ? t('countOne') : t('count', { n }));
function tile(p) {
  const b = make('button', { type: 'button', className: 'tile' }, make('canvas'), make('span')), li = make('li', { draggable: true }, b); b.onclick = e => { const at = pages.indexOf(p); if (e.shiftKey && last >= 0) for (let i = Math.min(at, last); i <= Math.max(at, last); i++) chosen.add(pages[i].id); else if (!chosen.delete(p.id)) chosen.add(p.id); last = at; draw(); };
  li.ondragstart = e => { if (!chosen.has(p.id)) { chosen.clear(); chosen.add(p.id); draw(); } e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-page', String(p.id)); }; li.ondragover = e => { if (![...e.dataTransfer.types].includes('text/x-page')) return; e.preventDefault(); const r = li.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2; li.className = after ? 'after' : 'before'; };
  li.ondragleave = () => { li.className = ''; }; li.ondrop = e => { if (![...e.dataTransfer.types].includes('text/x-page')) return; e.preventDefault(); e.stopPropagation(); const after = li.className === 'after'; li.className = ''; const to = pages.indexOf(p) + (after ? 1 : 0); change(() => { const o = pages; pages = movePages(o.length, places(), { to }).map(i => o[i]); }); }; return li;
}
const places = () => pages.flatMap((p, i) => (chosen.has(p.id) ? [i] : []));
function draw() {
  const none = !pages.length; setEmpty(none); markTool(tool ? '#' + tool : ''); $('about').textContent = t(tool ? 'about_' + tool : 'about'); document.body.dataset.tool = tool || 'pages'; for (const e of document.querySelectorAll('[data-tool]')) e.hidden = e.dataset.tool !== (tool || 'pages');
  for (const id of chosen) if (!pages.some(p => p.id === id)) chosen.delete(id); const files = new Set(pages.map(p => p.src)).size;
  for (const [i, p] of pages.entries()) { if (!p.li) { p.li = tile(p); watch.observe(p.li); } const b = p.li.firstChild; b.setAttribute('aria-pressed', chosen.has(p.id)); b.lastChild.textContent = i + 1; b.setAttribute('aria-label', files > 1 ? t('from', { n: i + 1, name: p.src.name }) : t('page', { n: i + 1 })); if (p.raw && (opt.mark || opt.num || p.marked)) { paint(p); p.marked = opt.mark || !!opt.num; } const r = p.li.getBoundingClientRect(); if (p.key !== undefined && r.top < innerHeight + 400) small(p); }
  const now = [...$('pages').children]; if (now.length !== pages.length || now.some((e, i) => e !== pages[i].li)) { const at = document.activeElement; $('pages').replaceChildren(...pages.map(p => p.li)); if (at !== document.activeElement && at?.isConnected) at.focus({ preventScroll: true }); }
  $('count').textContent = many(pages.length) + (chosen.size ? ` · ${t('chosenN', { n: chosen.size, all: pages.length })}` : ''); $('all').textContent = t(chosen.size && chosen.size === pages.length ? 'none' : 'all'); $('undo').disabled = !past.length; if (document.activeElement !== $('which')) $('which').value = rangesToText(places());
  $('photo-box').hidden = !none && !pages.some(p => p.src.pic); $('margin-box').hidden = opt.paper === 'fit'; for (const b of $('comp').children) b.setAttribute('aria-pressed', b.dataset.k === opt.comp); $('comp-note').textContent = t('cn_' + opt.comp); $('q-box').hidden = opt.comp === 'none'; $('num-at-box').hidden = !opt.num; $('every-box').hidden = opt.how !== 'every'; $('mark-on').checked = opt.mark;
  const f = filesOf(pages.length, opt.how, places(), opt.every), extra = [opt.mark && opt.text.trim() && t('withMark', { text: opt.text.trim() }), opt.num && t('withNumbers'), opt.comp !== 'none' && t('withCompress')].filter(Boolean); $('extra').textContent = extra.join(' · '); $('extra').hidden = !extra.length; if (!running) $('save').textContent = f.length > 1 ? t('downloadZip', { n: f.length }) : t('download');
}
const repaint = () => { draw(); for (const p of pages) paint(p); };
const remember = () => { past.push(pages.map(p => [p, p.rot])); if (past.length > 60) past.shift(); }; function change(f) { remember(); f(); repaint(); $('result').textContent = ''; } const undo = () => { const l = past.pop(); if (!l) return; pages = l.map(([p, rot]) => { p.rot = rot; return p; }); for (const p of pages) if (p.key !== undefined) small(p); repaint(); };
const withChosen = f => () => { if (!chosen.size) { say(t('pressFirst')); return; } f(); }, turnBy = d => withChosen(() => change(() => { for (const p of pages) if (chosen.has(p.id)) { p.rot = (p.rot + d) % 360; small(p); } })), moveBy = by => withChosen(() => change(() => { const o = pages; pages = movePages(o.length, places(), { by }).map(i => o[i]); }));
$('left').onclick = turnBy(270); $('right').onclick = turnBy(90); $('earlier').onclick = moveBy(-1); $('later').onclick = moveBy(1); const drop = withChosen(() => { const n = chosen.size; change(() => { pages = pages.filter(p => !chosen.has(p.id)); chosen.clear(); last = -1; }); say(pages.length ? t('removed', { n: many(n) }) : t('gone'), undo); }); $('remove').onclick = drop; $('undo').onclick = undo;
$('all').onclick = () => { if (chosen.size === pages.length) chosen.clear(); else for (const p of pages) chosen.add(p.id); draw(); }; $('which').onchange = () => { try { const l = $('which').value.trim() ? parseRanges($('which').value, pages.length) : []; chosen.clear(); for (const i of l) chosen.add(pages[i].id); draw(); } catch (e) { say(e.message); } }; $('clear').onclick = () => { change(() => { pages = []; chosen.clear(); }); say(t('gone'), undo); };
addEventListener('keydown', e => { if (e.target.closest('input:not([type=checkbox]), select, dialog') || !pages.length) return; const cmd = e.ctrlKey || e.metaKey; if (cmd && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } else if (cmd && e.key.toLowerCase() === 'a') { e.preventDefault(); for (const p of pages) chosen.add(p.id); draw(); } else if (e.key === 'Delete' && chosen.size) { e.preventDefault(); drop(); } });

/* ---------- settings ---------- */
const pick = (id, k, num) => { $(id).value = opt[k]; $(id).addEventListener('input', () => { const v = $(id).value; opt[k] = num ? Number(v) || opt[k] : v; if (id === 'mark-text' && v.trim() && !opt.mark) opt.mark = true; repaint(); if (k === 'paper' || k === 'margin') for (const p of pages) if (p.src.pic && p.key !== undefined) small(p); }); };
for (const [id, k, num] of [['paper', 'paper'], ['margin', 'margin', 1], ['mark-text', 'text'], ['mark-place', 'place'], ['mark-size', 'size', 1], ['mark-strength', 'strength', 1], ['mark-color', 'color'], ['num', 'num'], ['num-at', 'numAt'], ['quality', 'q', 1], ['dpi', 'dpi', 1], ['how', 'how'], ['every', 'every', 1]]) pick(id, k, num);
$('margin').onchange = () => { opt.margin = Number($('margin').value); for (const p of pages) if (p.src.pic && p.key !== undefined) small(p); }; $('mark-on').onchange = () => { opt.mark = $('mark-on').checked; repaint(); }; $('comp').append(...['none', 'light', 'strong'].map(k => { const b = make('button', { type: 'button', className: 'chip', textContent: t('c_' + k), onclick: () => { opt.comp = k; draw(); } }); b.dataset.k = k; return b; }));
const show = h => { tool = TOOLS.includes(h.slice(1)) ? h.slice(1) : ''; history.replaceState(null, '', tool ? '#' + tool : location.pathname); draw(); }; addEventListener('hashchange', () => show(location.hash));

/* ---------- saving ---------- */
let running = false;
/** A new PDF from the given pages. comp: none, light or strong. */
async function build(list, comp = 'none', tell = () => {}) {
  const s = list[0].src, whole = comp !== 'strong' && !s.pic && !s.locked && list.length === s.count && list.every((p, i) => p.src === s && p.i === i), doc = whole ? await PDFDocument.load(s.bytes, { updateMetadata: false }) : await PDFDocument.create(), fonts = { pics: new Map() }, out = [];   // a whole file keeps its form boxes and contents list
  if (opt.mark || opt.num) { fonts.bold = await doc.embedFont(StandardFonts.HelveticaBold); fonts.plain = await doc.embedFont(StandardFonts.Helvetica); }
  const copies = new Map(); if (!whole && comp !== 'strong') for (const src of new Set(list.map(p => p.src))) if (src.doc) { const mine = list.filter(p => p.src === src), got = await doc.copyPages(src.doc, mine.map(p => p.i)); mine.forEach((p, i) => copies.set(p, got[i])); }
  for (const [n, p] of list.entries()) {
    if (n % 5 === 0 || comp === 'strong' || p.src.pic) { tell(n + 1, list.length); await rest(); } let page, turn = 0;
    if (whole || copies.has(p)) { page = whole ? doc.getPage(n) : doc.addPage(copies.get(p)); turn = (page.getRotation().angle + p.rot + 360) % 360; page.setRotation(degrees(turn)); }
    else if (p.src.pic && comp !== 'strong') {
      const [w, h] = plain(p), r = fitImage(p.src.w, p.src.h, w, h, opt.paper === 'fit' ? 0 : opt.margin); page = doc.addPage([w, h]); p.src.img ??= await photoBytes(p.src); const { data, png } = p.src.img, img = png ? await doc.embedPng(data) : await doc.embedJpg(data); page.drawImage(img, { x: r.x, y: r.y, width: r.w, height: r.h }); turn = p.rot; page.setRotation(degrees(turn));
    } else { const dpi = comp === 'strong' ? opt.dpi : 200, c = await picture(p, dpi / 72), [w, h] = seen(p), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', comp === 'strong' ? opt.q : 0.9)); c.width = 0; page = doc.addPage([w, h]); page.drawImage(await doc.embedJpg(new Uint8Array(await blob.arrayBuffer())), { x: 0, y: 0, width: w, height: h }); }
    if (opt.mark || opt.num) await writeWords(doc, page, fonts, turn, n + 1, list.length); out.push(page);
  }
  if (comp === 'light') { await doc.flush(); await shrinkPictures(PDFLib, doc, Math.round(opt.dpi * 11.7), opt.q, tell); } return doc.save();
}
/** A photo as it goes into the PDF, upright and at most 4,000 pixels long. */
async function photoBytes(s) { const most = 4000, k = Math.min(1, most / Math.max(s.w, s.h)), png = s.file.type === 'image/png', c = canvas(s.w * k, s.h * k), x = c.getContext('2d'); if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.drawImage(s.pic, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.92)); c.width = 0; return { data: new Uint8Array(await b.arrayBuffer()), png }; }
const give = (data, name, type) => { const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = make('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
async function work(use) {
  if (running) return; const f = filesOf(pages.length, opt.how, places(), opt.every); if (!f.length || (opt.how === 'parts' && !chosen.size)) { say(t('noPage')); return; } running = true; $('save').disabled = $('share').disabled = true; $('result').textContent = '';
  try {
    const name = ($('name').value.trim().replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'document').slice(0, 120), files = [], digits = String(f.length).length; let plainSize = 0, size = 0; const tell = (n, all) => { $('save').textContent = t('working', { n, all }); };
    for (const [i, l] of f.entries()) { const list = l.map(n => pages[n]); if (f.length > 1) { tell(i + 1, f.length); await rest(); } let data = await build(list, 'none', f.length > 1 ? undefined : tell); plainSize += data.length; if (opt.comp !== 'none') { const c = await build(list, opt.comp, f.length > 1 ? undefined : tell); if (c.length < data.length) data = c; } size += data.length; files.push({ name: f.length > 1 ? `${name} ${String(i + 1).padStart(digits, '0')}.pdf` : `${name}.pdf`, data }); }
    const one = files.length === 1, out = one ? new File([files[0].data], files[0].name, { type: 'application/pdf' }) : new File([await makeZip(files)], `${name}.zip`, { type: 'application/zip' }); await use(out, files);
    const n = f[0].length, comp = opt.comp === 'none' ? '' : ' ' + (size < plainSize ? t('smaller', { a: formatBytes(plainSize), b: formatBytes(size), p: Math.round((1 - size / plainSize) * 100) }) : t('notSmaller', { a: formatBytes(plainSize), b: formatBytes(plainSize) })); $('result').textContent = (one ? t(n === 1 ? 'saved1' : 'saved', { name: out.name, n, size: formatBytes(size) }) : t('savedZip', { name: out.name, n: files.length, size: formatBytes(out.size) })) + comp;
  } catch (e) { if (e?.name !== 'AbortError') { console.warn(e); say(t('failed')); } } finally { running = false; $('save').disabled = $('share').disabled = false; draw(); }
}
$('save').onclick = () => work(f => give(f, f.name)); let can = false; try { can = !!navigator.canShare?.({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] }); } catch { /* sharing is not available */ } $('share').hidden = !can; $('share').onclick = () => work((f, all) => navigator.share({ files: all.map(x => new File([x.data], x.name, { type: 'application/pdf' })) }));

/* ---------- start ---------- */
askFirst($('work'), () => $('files').click()); $('drop').onclick = $('add').onclick = () => $('files').click(); $('files').onchange = e => { const l = [...e.target.files]; e.target.value = ''; add(l); }; $('example').onclick = async () => add([await exampleForm(PDFLib), examplePhoto('page', 'letter.jpg'), examplePhoto('place', 'evening.jpg')]);
const foreign = e => [...(e.dataTransfer?.types ?? [])].includes('Files'); addEventListener('dragover', e => { if (foreign(e)) { e.preventDefault(); document.body.classList.add('over'); } }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('over'); }); addEventListener('drop', e => { if (!foreign(e)) return; e.preventDefault(); document.body.classList.remove('over'); add(e.dataTransfer.files); }); addEventListener('paste', e => { if (e.clipboardData?.files.length) add(e.clipboardData.files); });
/** Everything goes along as one PDF; a file that was not touched as it is. */
async function along() { if (!pages.length) return []; const s = pages[0].src; if (!s.pic && !opt.mark && !opt.num && pages.length === s.count && pages.every((p, i) => p.src === s && p.i === i && !p.rot)) return [s.file]; waiting(t('wait')); await rest(); try { return [new File([await build(pages)], ($('name').value.trim() || 'document') + '.pdf', { type: 'application/pdf' })]; } finally { waiting(''); } }
show(location.hash); tools({ app: 'pdf-toolkit', give: along, take: add, here: show }).then(() => { document.body.dataset.ready = 1; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
