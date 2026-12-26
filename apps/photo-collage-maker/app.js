import { PAPERS, MOST, MOST_COLLAGE, START, tidy, tidyPhoto, newPhoto, pageSize, view, slide, layouts, leaves, place, pull, collagePage, printPages, fillCopies, contactPages, borderPage, saveScale, soft, setDpi, names } from './logic.js';
import { paint } from './paint.js';
import { readPhotos, readFile, saveFile, savePhotos, dropPhotos } from './store.js';
import { Paper } from './paper.js';
import { makeZip } from './zip.js';
import { t } from './words.js';
import { setEmpty, askFirst } from './empty.js';
import { examplePhoto } from './example.js';

const $ = id => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, rest = () => new Promise(r => setTimeout(r));
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-label]')) { e.ariaLabel = t(e.dataset.label); if (e.tagName === 'BUTTON') e.title = e.ariaLabel; } $('title').placeholder = t('titleHint');
let hide = 0; function say(text, undo) { const box = $('toast'); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo; box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 6000); }
const some = list => (list.length > 3 ? list.slice(0, 3).join(', ') + ' …' : list.join(', ')), sizeText = n => (n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1)} MB`);

/* ---------- what is kept ---------- */
const KEY = 'sb-open-photo-collage-maker'; let S = { ...START }; try { S = tidy(JSON.parse(localStorage.getItem(KEY))); } catch { /* start fresh */ }
let photos = [], sel = null, at = 0, swapping = false, busy = false, halt = false, pages = []; const files = new Map(), small = new Map(), thumbs = new Map(), urls = new Map();       // files: photos added now; small: previews to draw; thumbs: the same as saved files
const keepSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* only for this visit */ } }, record = p => ({ ...p, order: photos.indexOf(p), thumb: thumbs.get(p.id) });
let waiting = 0; const dirty = new Set(); function keepSoon(p) { dirty.add(p); clearTimeout(waiting); waiting = setTimeout(flush, 400); } async function flush() { clearTimeout(waiting); const list = [...dirty].filter(p => photos.includes(p)); dirty.clear(); if (list.length && !await savePhotos(list.map(record))) $('full').hidden = false; } addEventListener('pagehide', flush); const keepAll = () => { for (const p of photos) dirty.add(p); return flush(); };
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('not a picture')); i.src = src; });
async function open(blob) { const url = URL.createObjectURL(blob); try { const i = await loadImage(url); await i.decode?.().catch(() => {}); return i; } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); } }
const toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('no memory'))), type, q));

/* ---------- adding photos ---------- */
const PREVIEW = 720; function shrink(img, w, h) { const k = Math.min(1, PREVIEW / Math.max(w, h)), c = make('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; }
const thumbUrl = p => { if (!urls.has(p.id) && thumbs.has(p.id)) urls.set(p.id, URL.createObjectURL(thumbs.get(p.id))); return urls.get(p.id) ?? ''; };
async function addFiles(list) {
  list = [...list].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|bmp|gif|avif)$/i.test(f.name)); if (busy || !list.length) return; busy = true; const bad = [], room = MOST - photos.length, over = list.length > room; if (over) list = list.slice(0, room); $('busy').hidden = false;
  for (const [i, f] of list.entries()) { $('busy').textContent = t('reading', { n: i + 1, all: list.length }); await rest(); try { const img = await open(f), p = newPhoto(Date.now().toString(36) + Math.random().toString(36).slice(2, 8), f.name, img.naturalWidth, img.naturalHeight); if (!p.w || !p.h) throw new Error('empty picture'); const c = shrink(img, p.w, p.h); small.set(p.id, c); thumbs.set(p.id, await toBlob(c, /png|webp|gif|avif/.test(f.type) ? 'image/png' : 'image/jpeg', 0.86)); files.set(p.id, f); photos.push(p); if (await saveFile(p.id, f)) { if (!await savePhotos([record(p)])) $('full').hidden = false; } else $('full').hidden = false; } catch (e) { console.warn(e?.message ?? 'cannot open'); bad.push(f.name); } if (i % 5 === 4) refresh(); }
  $('busy').hidden = true; busy = false; refresh(); if (bad.length) say(t('badPicture', { list: some(bad) })); else if (over) say(t('tooMany', { n: MOST }));
}
$('drop').onclick = $('add').onclick = () => $('files').click(); $('files').onchange = e => { const f = [...e.target.files]; e.target.value = ''; addFiles(f); }; addEventListener('paste', e => { if (e.clipboardData?.files.length) addFiles(e.clipboardData.files); });
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('over'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('over'); }); addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('over'); if (e.dataTransfer?.files.length) addFiles(e.dataTransfer.files); });

/* ---------- the pages ---------- */
let choices = [], choiceKey = ''; const used = () => photos.slice(0, MOST_COLLAGE);
function arrange() {                                             // keeps the chosen layout while it fits the photos, otherwise finds a new one
  const list = used(); if (!list.length) return; const empty = collagePage([], S).area, key = JSON.stringify([list.map(p => [p.id, p.turn]), empty.map(v => Math.round(v * 10))]);
  if (key !== choiceKey) { choices = layouts(list, empty[2] / empty[3]); choiceKey = key; } if (S.layout === 'own' && S.tree && leaves(S.tree) === list.length) return; const c = choices.find(l => l.id === S.layout) ?? choices[0]; if (S.layout === 'own') S.layout = c.id; S.tree = c.tree;
}
let tooBig = []; function build() { if (S.mode === 'collage') { arrange(); return photos.length ? [collagePage(used(), S)] : []; } if (S.mode === 'print') { const r = printPages(photos, S); tooBig = r.tooBig; return r.pages; } if (S.mode === 'contact') return contactPages(photos, S); return photos.map((p, i) => borderPage(p, i, S)); }
const preview = i => small.get(photos[i].id) ?? null; let shot = 0, css = 1; const later = () => { shot ||= requestAnimationFrame(() => { shot = 0; draw(); }); };
function draw() {
  pages = build(); at = S.mode === 'border' && sel ? Math.max(0, photos.indexOf(sel)) : Math.max(0, Math.min(at, pages.length - 1)); const g = pages[at], stage = $('stage'); stage.hidden = !g; $('nav').hidden = pages.length < 2; $('where').textContent = t('pageOf', { n: at + 1, all: pages.length }); $('prev').disabled = at < 1; $('next').disabled = at >= pages.length - 1;
  if (g) { const room = $('stage-card').clientWidth - parseFloat(getComputedStyle($('stage-card')).paddingLeft) * 2, high = Math.max(260, innerHeight * 0.68); css = Math.min(room / g.w, high / g.h); stage.style.width = g.w * css + 'px'; stage.style.height = g.h * css + 'px'; paint($('page'), g, css * Math.min(2, devicePixelRatio || 1), photos, preview); }
  outline(); notes(g);
}
function outline() { const g = pages[at], i = photos.indexOf(sel); $('stage').classList.toggle('held', !!sel && (S.mode === 'collage' || S.mode === 'print')); $('over').replaceChildren(...(g && i >= 0 && S.mode !== 'border' ? g.items.filter(x => x.t === 'photo' && x.p === i).map(x => { const e = make('i'); Object.assign(e.style, { left: x.x * css + 'px', top: x.y * css + 'px', width: x.w * css + 'px', height: x.h * css + 'px', borderRadius: x.round * css + 'px' }); return e; }) : [])); }
function notes(g) {
  const out = []; if (S.mode === 'collage' && photos.length > MOST_COLLAGE) out.push(t('shorter', { n: MOST_COLLAGE })); if (S.mode === 'print') { const n = photos.reduce((s, p) => s + (tooBig.includes(p) ? 0 : p.copies), 0); if (n) out.push(t(pages.length === 1 ? 'sheets1' : 'sheets', { n, all: pages.length })); else if (!tooBig.length) out.push(t('noCopies')); if (tooBig.length) out.push(t('tooBig', { list: some(tooBig.map(p => p.name)) })); }
  const weak = [...new Set(pages.flatMap(p => (S.mode === 'contact' ? [] : soft(p, photos))))]; if (weak.length) out.push(t(weak.length === 1 ? 'soft1' : 'soft', { n: weak.length, list: some(weak.map(i => photos[i].name)) })); $('note').hidden = !out.length; if ($('note').textContent !== out.join(' ')) $('note').textContent = out.join(' '); $('pdf').disabled = $('picture').disabled = (!g && photos.length > 0) || busy;
}

/* ---------- controls ---------- */
const MODES = ['collage', 'print', 'contact', 'border'], ABOUT = { collage: 'aboutCollage', print: 'aboutPrint', contact: 'aboutContact', border: 'aboutBorder' };
$('modes').append(...MODES.map(m => make('button', { type: 'button', className: 'chip', textContent: t(m), onclick: () => { S.mode = m; at = 0; sel = null; swapping = false; keepSettings(); refresh(); } })));
function settings() {
  [...$('modes').children].forEach((b, i) => b.setAttribute('aria-pressed', MODES[i] === S.mode)); $('about').textContent = t(ABOUT[S.mode]); for (const e of document.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== S.mode;
  for (const e of document.querySelectorAll('[data-s]')) { const v = S[e.dataset.s]; if (e.type === 'checkbox') e.checked = v; else if (e !== document.activeElement || e.type !== 'text') e.value = v; } for (const e of document.querySelectorAll('[data-own]')) if (e !== document.activeElement) e.value = S[e.dataset.own][e.dataset.i];
  $('own-box').hidden = S.paper !== 'own'; $('side-box').hidden = ['own', 'post', 'story', 'screen', 'p20x20'].includes(S.paper); $('ownPrint-box').hidden = S.size !== 'own' && !photos.some(p => p.size === 'own'); $('title-more').hidden = !S.title.trim(); $('size-note').hidden = S.mode !== 'print'; $('tip').hidden = S.mode === 'contact' || S.mode === 'border' || (S.mode === 'print' && S.fit === 'whole'); $('tip').textContent = swapping ? t('swapNow') : t(S.mode === 'collage' ? 'tapCollage' : 'tapPrint'); $('picture').textContent = t(pages.length > 1 ? 'manyPictures' : 'pictures'); $('pdf').classList.toggle('sb-secondary', S.mode === 'border'); $('picture').classList.toggle('sb-secondary', S.mode !== 'border');
}
for (const e of document.querySelectorAll('[data-s]')) e.addEventListener('input', () => { const k = e.dataset.s; S[k] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value; if (['paper', 'side'].includes(k)) S.layout = S.layout === 'own' ? 'fit' : S.layout; keepSettings(); draw(); settings(); tools(); if (S.mode === 'collage' && ['paper', 'side', 'title', 'titleSize', 'margin'].includes(k)) picker(); });
for (const e of document.querySelectorAll('[data-own]')) { const put = () => { const v = +e.value; if (!(v >= +e.min && v <= +e.max)) return; S[e.dataset.own][e.dataset.i] = v; S = tidy(S); keepSettings(); draw(); picker(); }; e.oninput = put; e.onchange = () => { e.value = S[e.dataset.own][e.dataset.i]; }; }
function picker() {
  if (S.mode !== 'collage') return; const [w, h] = collagePage([], S).area.slice(2), k = 46 / Math.max(w, h), NS = 'http://www.w3.org/2000/svg';
  const list = photos.length ? choices : layouts([1.5, 0.75, 1, 1.33].map((r, i) => ({ id: 'x' + i, w: r * 900, h: 900, turn: 0 })), w / h);
  $('layouts').replaceChildren(...list.map((c, i) => { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', w * k); svg.setAttribute('height', h * k); for (const [x, y, cw, ch] of place(c.tree, [0, 0, w * k, h * k], 1.5).cells) { const r = document.createElementNS(NS, 'rect'); for (const [a, v] of Object.entries({ x, y, width: cw, height: ch, rx: 1 })) r.setAttribute(a, v); svg.append(r); } const b = make('button', { type: 'button', ariaLabel: t('layoutN', { n: i + 1 }), onclick: () => { if (!photos.length) { $('files').click(); return; } S.layout = c.id; keepSettings(); draw(); picker(); $('layouts').children[i]?.focus(); } }, svg); b.setAttribute('aria-pressed', c.id === S.layout); return b; }));
}
function strip() { $('count').textContent = photos.length === 1 ? t('count1') : t('count', { n: photos.length }); const from = $('strip').scrollTop; $('strip').replaceChildren(...photos.map((p, i) => { const b = make('button', { type: 'button', ariaLabel: t('photoN', { n: i + 1, name: p.name }), title: p.name, onclick: () => { if (swapping) swapWith(p); else { choose(p, true); $('strip').children[i]?.focus({ preventScroll: true }); } } }, make('img', { src: thumbUrl(p), alt: '' })); if (S.mode === 'print' && p.copies !== 1) b.append(make('b', { textContent: '×' + p.copies })); b.setAttribute('aria-current', p === sel); return b; })); $('strip').scrollTop = from; }
function choose(p, show) { sel = p; if (p && show && S.mode !== 'border') { const i = photos.indexOf(p), n = pages.findIndex(g => g.items.some(x => x.t === 'photo' && x.p === i)); if (n >= 0) at = n; } if (!p) swapping = false; strip(); tools(); settings(); draw(); }
function tools() {
  const p = sel; $('tools').hidden = !p; if (!p) return; const i = photos.indexOf(p), m = S.mode, crop = m === 'collage' || (m === 'print' && S.fit === 'fill'); $('zoom-box').hidden = !crop; $('zoom').value = p.zoom; $('copies-box').hidden = $('size-box').hidden = m !== 'print'; if (document.activeElement !== $('copies')) $('copies').value = p.copies; $('photo-size').value = p.size; $('caption-box').hidden = m !== 'border' || S.frame !== 'instant'; if (document.activeElement !== $('caption')) $('caption').value = p.caption; $('swap').hidden = m !== 'collage' || photos.length < 2; $('swap').setAttribute('aria-pressed', swapping); $('earlier').disabled = i < 1; $('later').disabled = i >= photos.length - 1; $('turn').hidden = false;
}
function refresh() { if (S.mode === 'border' && !sel && photos.length) sel = photos[0]; setEmpty(!photos.length); if (!photos.length) sel = null; draw(); settings(); picker(); strip(); tools(); }
const changed = p => { keepSoon(p); draw(); tools(); settings(); };
$('turn').onclick = () => { sel.turn = (sel.turn + 1) % 4; [sel.x, sel.y] = [1 - sel.y, sel.x]; changed(sel); picker(); }; $('zoom').oninput = () => { sel.zoom = +$('zoom').value; changed(sel); };
const setCopies = n => { sel.copies = Math.max(0, Math.min(200, Math.round(n) || 0)); changed(sel); strip(); }; $('fewer').onclick = () => setCopies(sel.copies - 1); $('extra').onclick = () => setCopies(sel.copies + 1); $('copies').oninput = () => { if ($('copies').value !== '') setCopies(+$('copies').value); }; $('copies').onchange = () => { $('copies').value = sel.copies; }; $('fill-page').onclick = () => { setCopies(fillCopies(photos, photos.indexOf(sel), S)); say(t('filled', { n: sel.copies })); };
$('photo-size').onchange = () => { sel.size = $('photo-size').value; changed(sel); }; $('caption').oninput = () => { sel.caption = $('caption').value; keepSoon(sel); draw(); };
const trade = (i, j) => { [photos[i], photos[j]] = [photos[j], photos[i]]; keepSoon(photos[i]); keepSoon(photos[j]); refresh(); }, shift = by => { const i = photos.indexOf(sel), j = i + by; if (photos[j]) trade(i, j); }; $('earlier').onclick = () => shift(-1); $('later').onclick = () => shift(1);
$('swap').onclick = () => { swapping = !swapping; tools(); settings(); }; function swapWith(p) { swapping = false; if (p === sel) { tools(); settings(); return; } trade(photos.indexOf(sel), photos.indexOf(p)); }
$('shuffle').onclick = () => { for (let i = photos.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [photos[i], photos[j]] = [photos[j], photos[i]]; } keepAll(); refresh(); };
const back = async list => { for (const p of list) { const f = files.get(p.id); if (f) await saveFile(p.id, f); } keepAll(); }; let bin = [], binned = 0;       // files of removed photos stay in this tab until the undo message is gone
async function throwAway(list) { for (const p of list) if (!files.has(p.id)) { const b = await readFile(p.id); if (b) files.set(p.id, b); } if (!list.some(p => photos.includes(p))) await dropPhotos(list.map(p => p.id)); bin = list; clearTimeout(binned); binned = setTimeout(() => { for (const p of bin) if (!photos.includes(p)) { files.delete(p.id); small.delete(p.id); } }, 10000); }
$('remove').onclick = () => { const p = sel, i = photos.indexOf(p); photos.splice(i, 1); sel = S.mode === 'border' ? photos[Math.min(i, photos.length - 1)] ?? null : null; throwAway([p]); refresh(); $('add').focus(); say(t('removed'), () => { photos.splice(i, 0, p); sel = p; back([p]); refresh(); }); };
$('clear').onclick = () => { const was = photos; photos = []; sel = null; throwAway(was); refresh(); $('drop').focus(); say(t('cleared'), () => { photos = [...was, ...photos]; back(was); refresh(); }); };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1); function step(by) { at = Math.max(0, Math.min(pages.length - 1, at + by)); if (S.mode === 'border') { choose(photos[at]); return; } draw(); }

/* ---------- moving photos on the page ---------- */
const page = $('page'), spot = e => { const r = page.getBoundingClientRect(); return [(e.clientX - r.left) / css, (e.clientY - r.top) / css]; }, inside = (i, x, y) => x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h, hit = (x, y) => pages[at]?.items.find(i => i.t === 'photo' && inside(i, x, y));
const barAt = (x, y, touch) => { if (S.mode !== 'collage') return null; const far = (touch ? 13 : 5) / css; let best = null; for (const b of pages[at]?.bars ?? []) { const [bx, by, bw, bh] = b.box, d = b.row ? Math.abs(x - bx - bw / 2) - bw / 2 : Math.abs(y - by - bh / 2) - bh / 2, on = b.row ? y >= by && y <= by + bh : x >= bx && x <= bx + bw; if (on && d < far && (!best || d < best.d)) best = { d, bar: b }; } return best?.bar ?? null; };
const fingers = new Map(); let grip = null; const crops = () => S.mode === 'collage' || (S.mode === 'print' && S.fit === 'fill'), itemSize = i => (i.spin ? [i.h, i.w] : [i.w, i.h]);
page.addEventListener('pointerdown', e => {
  if (e.button) return; const [x, y] = spot(e), bar = !swapping && barAt(x, y, e.pointerType !== 'mouse'), i = hit(x, y), p = i && photos[i.p]; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2 && sel) { const [a, b] = [...fingers.values()]; grip = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: sel.zoom }; return; } const held = e.pointerType === 'mouse' || !!sel; if (held) page.setPointerCapture(e.pointerId);
  if (bar && held) { grip = { bar, tree: S.tree, x, y }; return; } grip = { x, y, item: i, p, start: p && { x: p.x, y: p.y }, held: held && crops() && !!p, moved: false };
});
page.addEventListener('pointermove', e => {
  const [x, y] = spot(e); if (!fingers.has(e.pointerId)) { const b = barAt(x, y), i = hit(x, y); page.style.cursor = b ? (b.row ? 'col-resize' : 'row-resize') : i ? (crops() && !swapping ? 'grab' : 'pointer') : ''; return; } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (!grip) return;
  if (grip.pinch) { if (fingers.size < 2) return; const [a, b] = [...fingers.values()]; sel.zoom = Math.max(1, Math.min(5, grip.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / grip.pinch)); $('zoom').value = sel.zoom; keepSoon(sel); later(); return; }
  if (grip.bar) { S.tree = pull(grip.tree, grip.bar, ((grip.bar.row ? x - grip.x : y - grip.y)) / grip.bar.room); S.layout = 'own'; later(); return; } const dx = x - grip.x, dy = y - grip.y; if (Math.hypot(dx, dy) * css > 5) grip.moved = true; if (!grip.held || !grip.moved || swapping) return; if (sel !== grip.p) choose(grip.p); page.style.cursor = 'grabbing';
  Object.assign(grip.p, slide({ ...grip.p, ...grip.start }, ...itemSize(grip.item), ...(grip.item.spin ? [dy, -dx] : [dx, dy]))); keepSoon(grip.p); later();
});
const letGo = e => { if (!fingers.delete(e.pointerId)) return; const g = grip; if (fingers.size) return; grip = null; if (!g || g.pinch) return; if (g.bar) { keepSettings(); picker(); return; } if (g.moved || e.type === 'pointercancel') return; if (swapping && g.p) swapWith(g.p); else choose(g.p === sel && S.mode !== 'border' ? null : g.p ?? (S.mode === 'border' ? sel : null)); }; page.addEventListener('pointerup', letGo); page.addEventListener('pointercancel', letGo);
page.addEventListener('wheel', e => { const i = hit(...spot(e)); if (!sel || !crops() || !i || photos[i.p] !== sel) return; e.preventDefault(); sel.zoom = Math.max(1, Math.min(5, sel.zoom * Math.exp(-e.deltaY / 500))); $('zoom').value = sel.zoom; keepSoon(sel); later(); }, { passive: false });
page.addEventListener('keydown', e => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], i = pages[at]?.items.find(x => x.t === 'photo' && photos[x.p] === sel); if (e.key === 'Escape') { choose(null); return; } if (!i || !crops()) return; if (by) { const [w, h] = itemSize(i), n = Math.min(w, h) * 0.02, [a, b] = i.spin ? [by[1], -by[0]] : by; Object.assign(sel, slide(sel, w, h, a * n, b * n)); } else if (e.key === '+' || e.key === '=') sel.zoom = Math.min(5, sel.zoom * 1.05); else if (e.key === '-') sel.zoom = Math.max(1, sel.zoom / 1.05); else return; e.preventDefault(); changed(sel); });
new ResizeObserver(() => { if (photos.length) later(); }).observe($('stage-card')); addEventListener('resize', later);

/* ---------- saving ---------- */
function saveFileAs(blob, name) { const a = make('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say(t('done', { name, size: sizeText(blob.size) })); }
/** Full pictures are opened one at a time. When the preview already has enough detail, it is used instead. */
function loader(list, jobs) { let last = null; return async i => { const p = list[i], c = small.get(p.id); if (c && c.width >= (jobs.get(i) ?? Infinity)) return c; if (last?.id === p.id) return last.img; last = null; const f = files.get(p.id) ?? await readFile(p.id); if (!f) throw Object.assign(new Error('gone'), { gone: p.name }); const img = await open(f); last = { id: p.id, img }; return img; }; }
async function render(g, list) { const k = saveScale(g), jobs = new Map(); for (const i of g.items) if (i.t === 'photo') jobs.set(i.p, Math.max(jobs.get(i.p) ?? 0, view(list[i.p], ...itemSize(i), i.fit).k * list[i.p].w * k)); const c = make('canvas'); await paint(c, g, k, list, loader(list, jobs), () => { if (halt) throw new Error('stopped'); }); return { c, k }; }
async function make_(job) {
  if (busy) return; busy = true; halt = false; $('making').hidden = false; $('pdf').disabled = $('picture').disabled = true; const list = photos.map(p => ({ ...p })), all = pages, settingsNow = { ...S };
  try { await job(all, async (g, n) => { $('making-text').textContent = t('working', { n: n + 1, all: all.length }); $('bar').style.width = `${n / all.length * 100}%`; await rest(); if (halt) throw new Error('stopped'); return render(g, list); }, settingsNow, list); }
  catch (e) { if (halt) say(t('stopped')); else if (e.gone) say(t('gone', { name: e.gone })); else { console.warn(e?.message); say(t('failed')); } } finally { busy = false; $('making').hidden = true; draw(); }
}
$('stop').onclick = () => { halt = true; }; const bytes = async b => new Uint8Array(await b.arrayBuffer()), NAMES = { collage: 'collage', print: 'photo prints', contact: 'contact sheet', border: 'photos with borders' }, stem = s => (s.mode === 'collage' && s.title.trim()) || (s.mode === 'contact' && s.contactTitle.trim()) || NAMES[s.mode], free = c => { c.width = c.height = 1; };
$('pdf').onclick = () => make_(async (all, shoot, s) => { const paper = new Paper({}); for (const [n, g] of all.entries()) { const { c } = await shoot(g, n), u = g.unit === 'mm' ? 72 / 25.4 : 0.75, size = [g.w * u, g.h * u]; paper.page(size); paper.picture({ width: c.width, height: c.height, jpeg: await bytes(await toBlob(c, 'image/jpeg', 0.92)) }, 0, 0, ...size); free(c); } saveFileAs(await paper.pdf({ title: stem(s) }), names([stem(s)], 'pdf')[0]); });
$('picture').onclick = () => make_(async (all, shoot, s, list) => {
  const png = s.file === 'png', ext = png ? 'png' : 'jpg', called = names(s.mode === 'border' ? list.map(p => p.name) : all.map((_, i) => (all.length > 1 ? `${stem(s)} ${i + 1}` : stem(s))), ext), out = [];
  for (const [n, g] of all.entries()) { const { c, k } = await shoot(g, n); let blob = await toBlob(c, png ? 'image/png' : 'image/jpeg', 0.93); free(c); if (!png) blob = new Blob([setDpi(await bytes(blob), g.unit === 'mm' ? k * 25.4 : 72)], { type: 'image/jpeg' }); out.push({ name: called[n], data: blob }); } if (out.length === 1) saveFileAs(out[0].data, out[0].name); else saveFileAs(await makeZip(out), names([stem(s)], 'zip')[0]);
});

/* ---------- start ---------- */
refresh(); askFirst($('work'), () => $('files').click()); $('example').onclick = () => addFiles([0, 1, 2, 3].map(i => examplePhoto('place' + i, `example-${i + 1}.jpg`)));
async function restore() {
  const saved = (await readPhotos()).sort((a, b) => a.order - b.order);
  for (const r of saved) { const p = tidyPhoto(r); if (!p || !(r.thumb instanceof Blob)) continue; delete p.order; thumbs.set(p.id, r.thumb); try { const img = await open(r.thumb); small.set(p.id, shrink(img, img.naturalWidth, img.naturalHeight)); photos.push(p); } catch { /* damaged */ } }
  refresh();
}
restore();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline-note').hidden = false; }).catch(() => {});
