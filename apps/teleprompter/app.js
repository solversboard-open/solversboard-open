import { readScript, countWords, seconds, speedFor, readMinutes, clock, pace, jump, anchor, place, makeEar, newScript, clean, readBackup, nameOf, fileName, clampSpeed } from './script.js';
import { canFilm, canRecord, stopAll, openCamera, listen, film } from './camera.js';
import { readDocx, toText, plainText } from './docs.js';
import { Keep, newId } from './keep.js';
import { t } from './words.js';

const $ = id => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-label]')) { e.ariaLabel = t(e.dataset.label); if (e.matches('.icon')) e.title = t(e.dataset.label); }
$('title').placeholder = t('titleHint'); $('text').placeholder = t('textHint'); $('fit-in').placeholder = t('fitHint'); $('wait').append(...[0, 3, 5, 10].map(n => make('option', { value: n, textContent: n ? t('secs', { n }) : t('none') })));
for (const [k, h] of [['section', 'helpSection'], ['note', 'helpNote'], ['strong', 'helpStrong']]) document.querySelector(`[data-put=${k}]`).title = t(h);
let hide = 0; function say(text, undo) { const b = $('toast'); b.hidden = false; b.firstElementChild.textContent = text; b.lastElementChild.hidden = !undo; b.lastElementChild.onclick = () => { b.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { b.hidden = true; }, undo ? 9000 : 5000); }
function give(blob, name) { const url = URL.createObjectURL(blob), a = make('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }

/* ---------- saved scripts ---------- */
const LAST = 'sb-open-teleprompter-open', LOOK = 'sb-open-teleprompter-look', read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* not kept */ } };
const keep = new Keep('sb-open-teleprompter', () => { const theirs = clean(keep.docs.find(d => d.id === doc.id)); if (theirs && theirs.changed > doc.changed && !saving && $('stage').hidden) { doc = theirs; show(); say(t('other')); } else choices(); });
const saved = () => keep.docs.map(clean).filter(Boolean).sort((a, b) => b.changed - a.changed), started = d => !!(d.title.trim() || d.text.trim()); let saving = 0, doc = (() => { const all = saved(), id = read(LAST); return all.find(d => d.id === id) ?? all[0] ?? newScript(newId()); })();
function flush() { if (!saving) return; clearTimeout(saving); saving = 0; if (!started(doc)) { keep.drop(doc.id); choices(); return; } doc.changed = Date.now(); $('full').hidden = keep.put(doc); choices(); }
const changed = () => { clearTimeout(saving); saving = setTimeout(flush, 400); }; addEventListener('pagehide', flush);
function choices() { const all = saved(); if (!all.some(d => d.id === doc.id)) all.unshift(doc); $('which').replaceChildren(...all.map(d => make('option', { value: d.id, textContent: nameOf(d.id === doc.id ? doc : d, t('unnamed')) }))); $('which').value = doc.id; $('remove').disabled = $('copy').disabled = $('save-text').disabled = !started(doc); }
function open(d) { flush(); doc = d; show(); }
function show() { write(LAST, doc.id); $('title').value = doc.title; $('text').value = doc.text; $('full').hidden = !keep.failed; $('speed').value = $('speed-box').value = doc.speed; choices(); refresh(); }
$('which').onchange = () => open(saved().find(d => d.id === $('which').value) ?? doc); $('fresh').onclick = () => { open({ ...newScript(newId()), speed: doc.speed }); $('text').focus(); };
$('title').oninput = () => { doc.title = $('title').value; changed(); choices(); }; let soon = 0; $('text').oninput = () => { doc.text = $('text').value; changed(); clearTimeout(soon); soon = setTimeout(() => { refresh(); choices(); }, 200); };
$('copy').onclick = () => { const n = nameOf(doc, t('unnamed')); open({ ...structuredClone(doc), id: newId(), title: t('copyOf', { n }) }); changed(); say(t('copied')); };
$('remove').onclick = () => { flush(); const old = doc; keep.drop(old.id); doc = saved()[0] ?? newScript(newId()); show(); say(t('removed'), () => { keep.put(old); open(old); }); };
$('save-text').onclick = () => give(new Blob([doc.text], { type: 'text/plain' }), fileName(nameOf(doc, 'script'), 'txt'));
$('save-all').onclick = () => { flush(); give(new Blob([JSON.stringify({ app: 'teleprompter', scripts: saved() })], { type: 'application/json' }), 'teleprompter-backup.json'); };
$('open-all').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const list = readBackup(await f.text()); if (!list) return say(t('badBackup')); flush(); const n = keep.merge(list), empty = !started(doc); doc = clean(keep.docs.find(d => d.id === doc.id)) ?? (empty ? saved()[0] ?? doc : doc); show(); say(n ? t('merged', { n }) : t('nothingNew')); };
/** A Word file as script lines, with its headings. */
const fromWord = blocks => { const out = []; let run = []; const end = () => { if (run.length) out.push(toText(run).trim()); run = []; }; for (const b of blocks) if (b.t === 'h') { end(); out.push('# ' + plainText(b.c).trim()); } else run.push(b); end(); return out.join('\n\n'); };
async function bring(f) {
  if (!f) return; try {
    const b = new Uint8Array(await f.arrayBuffer()); let text; if (b[0] === 0x50 && b[1] === 0x4b) { const blocks = await readDocx(b); if (!blocks) throw new Error('not Word'); text = fromWord(blocks); } else { if (b.length > 2e6) throw new Error('too large'); const wide = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : null; if (!wide && b.includes(0)) throw new Error('not text'); try { text = new TextDecoder(wide ?? 'utf-8', { fatal: true }).decode(b); } catch { text = new TextDecoder('windows-1252').decode(b); } }
    const d = clean({ ...newScript(newId()), title: f.name.replace(/\.[^.]*$/, ''), text: text.replace(/\r\n?/g, '\n'), speed: doc.speed }); open(d); changed(); say(t('opened', { n: f.name }));
  } catch (e) { console.warn(e); say(t('badFile')); }
}
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; bring(f); }; addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if ($('stage').hidden) bring(e.dataTransfer.files[0]); });
/** Puts a heading, note or stress around the chosen words, keeping the browser's own undo. */
document.querySelectorAll('[data-put]').forEach(b => { b.onclick = () => {
  const box = $('text'), kind = b.dataset.put; box.focus(); let { selectionStart: a, selectionEnd: z } = box, pick = box.value.slice(a, z), put, from, len;
  if (kind === 'section') { const at = box.value.lastIndexOf('\n', a - 1) + 1, stop = (i => (i < 0 ? box.value.length : i))(box.value.indexOf('\n', at)), line = box.value.slice(at, stop).replace(/^#+\s*/, '') || t('headWord'); a = at; z = stop; put = '# ' + line; from = 2; len = line.length; }
  else { const [l, r] = kind === 'note' ? ['[', ']'] : ['**', '**']; if (!pick.trim()) pick = t(kind === 'note' ? 'noteWord' : 'strongWord'); put = pick.split('\n').map(s => (s.trim() ? s.replace(/^(\s*)(.*?)(\s*)$/, (all, x, y, z2) => x + l + y + r + z2) : s)).join('\n'); from = pick.includes('\n') ? 0 : put.indexOf(l) + l.length; len = pick.includes('\n') ? put.length : pick.trim().length; }
  box.setSelectionRange(a, z); if (!document.execCommand?.('insertText', false, put)) { box.setRangeText(put, a, z, 'end'); box.dispatchEvent(new Event('input')); } box.setSelectionRange(a + from, a + from + len);
}; });

/* ---------- speed and looks ---------- */
let script = [], words = 0;
function refresh() { script = readScript(doc.text); words = countWords(script); $('count').textContent = !script.length ? t('empty') : words === 1 ? t('count1') : t('count', { w: words.toLocaleString(), time: clock(seconds(words, doc.speed)) }); $('open').disabled = !script.length; small(); }
function setSpeed(n, from) { doc.speed = clampSpeed(n); changed(); for (const id of ['speed', 'speed-box']) if (id !== from) $(id).value = doc.speed; $('count').textContent = script.length && words !== 1 ? t('count', { w: words.toLocaleString(), time: clock(seconds(words, doc.speed)) }) : $('count').textContent; }
$('speed').oninput = () => setSpeed(+$('speed').value, 'speed'); $('speed-box').oninput = () => { const n = +$('speed-box').value; if (n >= 40 && n <= 400) setSpeed(n, 'speed-box'); }; $('speed-box').onchange = () => { $('speed-box').value = doc.speed; };
$('fit').onsubmit = e => { e.preventDefault(); const m = readMinutes($('fit-in').value); $('fit-in').setAttribute('aria-invalid', !m); if (!m) return say(t('badTime')); if (!words) return say(t('empty')); const r = speedFor(words, m); setSpeed(r.speed); say(r.ok ? t('fitted', { n: r.speed }) : t(words / m > r.speed ? 'tooFast' : 'tooSlow', { n: r.speed, time: clock(seconds(words, r.speed)) })); };
const usual = { size: Math.round(Math.max(30, Math.min(64, innerWidth * 0.085)) / 2) * 2, width: 90, space: 1.4, line: 30, colors: 'white', font: 'sans', align: 'start', mirror: '', wait: 3, camera: false, see: 'corner', follow: false, facing: 'user' };
const look = (() => { let s = {}; try { s = JSON.parse(read(LOOK)) ?? {}; } catch { /* start fresh */ } const o = {}; for (const [k, v] of Object.entries(usual)) o[k] = typeof s[k] === typeof v ? s[k] : v; o.size = Math.max(18, Math.min(140, o.size)); return o; })();
if (!canFilm) { look.camera = look.follow = false; $('camera').disabled = $('follow').disabled = true; }
const RANGES = ['size', 'width', 'space', 'line'], PICKS = ['colors', 'font', 'align', 'mirror', 'wait', 'see'], TICKS = ['camera', 'follow'], keepLook = () => write(LOOK, JSON.stringify(look));
for (const k of [...RANGES, ...PICKS]) { $(k).value = look[k]; $(k).oninput = () => { look[k] = typeof usual[k] === 'number' ? +$(k).value : $(k).value; keepLook(); small(); }; } for (const k of TICKS) { $(k).checked = look[k]; $(k).onchange = () => { look[k] = $(k).checked; $('see-box').hidden = !look.camera; keepLook(); }; } $('see-box').hidden = !look.camera;
const FONTS = { sans: 'var(--sb-font)', serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, Menlo, Consolas, monospace' };
function lines(list) { return list.map(b => (b.t === 'gap' ? make('div', { className: 'gap' }) : make(b.t === 'head' ? 'h3' : 'p', { dir: 'auto' }, ...b.c.map(p => (p.strong ? make('strong', { textContent: p.text }) : p.note ? make('i', { textContent: p.text }) : p.text))))); }
/** Gives a box the chosen looks. scale: 1 on the full screen, less in the small preview. */
function dress(box, face, w, h, scale) {
  const roll = box.querySelector('.roll'), side = w * (1 - look.width / 100) / 2, px = look.size * scale, mark = Math.max(side, px * 0.62); face.dataset.colors = look.colors; Object.assign(roll.style, { fontSize: px + 'px', lineHeight: look.space, fontFamily: FONTS[look.font], textAlign: look.align, paddingInline: `${mark}px ${Math.max(side, 12 * scale)}px` });
  box.style.transform = look.mirror ? `scale(${look.mirror.includes('x') ? -1 : 1},${look.mirror.includes('y') ? -1 : 1})` : ''; Object.assign(box.querySelector('.pointer').style, { top: h * look.line / 100 + px * look.space / 2 + 'px', fontSize: px + 'px', left: Math.max(0, mark - px * 0.6) + 'px' });
}
function small() { const box = $('small'), w = box.clientWidth, k = Math.min(1, w / innerWidth); if (!w) return; const h = box.clientHeight, inner = box.querySelector('.roll'); dress(box, box, w, h, k); inner.replaceChildren(...lines(script.slice(0, 12))); inner.style.transform = `translateY(${h * look.line / 100}px)`; }

/* ---------- the teleprompter ---------- */
const stage = $('stage'), roll = stage.querySelector('.roll'), ear = { live: null, mind: null, speaking: false };
let tops = [], tall = 1, pos = 0, moving = false, flow = 0, before = 0, frame = 0, counting = null, stream = null, take = null, result = null, awake = null, calmer = 0, visit = 0, held = null;
const lineY = () => stage.clientHeight * look.line / 100;
function measure() { const keepAt = tops.length ? anchor(tops, tall, pos) : null; dress($('flip-x'), stage, stage.clientWidth, stage.clientHeight, 1); const kids = [...roll.children]; tops = kids.filter(e => e.className !== 'gap').map(e => e.offsetTop); tall = Math.max(1, roll.scrollHeight - parseFloat(roll.style.lineHeight) * look.size * 0.5); if (keepAt) pos = Math.min(tall, place(tops, tall, keepAt)); paint(); }
function paint() {
  roll.style.transform = `translate3d(0,${(lineY() - pos).toFixed(2)}px,0)`; $('meter').firstElementChild.style.width = pos / tall * 100 + '%'; const left = seconds(words, doc.speed) * (1 - pos / tall), text = pos >= tall ? t('end') : t('left', { n: clock(left) }); if ($('remain').textContent !== text) $('remain').textContent = text;
  if (take) { const s = '● ' + clock(Math.floor(take.time() / 1000)); if ($('recording').textContent !== s) $('recording').textContent = s; }
}
function step(now) {
  if (stage.hidden) return; frame = requestAnimationFrame(step); const dt = Math.min(0.1, (now - before) / 1000); before = now; let go = moving && !held && pos < tall ? 1 : 0;
  if (ear.live) { ear.speaking = ear.mind.feed(ear.live.level(), dt); $('voice').hidden = !(go && !ear.speaking); if (!ear.speaking) go = 0; }
  flow += (go - flow) * Math.min(1, dt * (go ? 7 : 10)); if (flow > 0.002 && !held) { pos = Math.min(tall, pos + pace(tall, words, doc.speed) * flow * dt); if (pos >= tall && moving) { moving = false; labels(); wake(); } } paint();
}
function labels() { $('toggle').textContent = moving || counting ? t('pause') : t('play'); $('rec').textContent = take ? t('stop') : t('record'); $('rec').hidden = !look.camera || !stream; $('recording').hidden = !take; $('speed-now').textContent = t('perMinute', { n: doc.speed }); $('turn').hidden = !look.camera || !stream || !!take; $('mirror-now').setAttribute('aria-pressed', !!look.mirror); if (!stage.classList.contains('calm')) stage.style.setProperty('--bar', $('bar').offsetHeight + 'px'); if (!ear.live) $('voice').hidden = true; }
/** Shows the buttons, and hides them again while the text moves. */
function wake() { stage.classList.remove('calm'); stage.style.setProperty('--bar', $('bar').offsetHeight + 'px'); clearTimeout(calmer); calmer = setTimeout(() => { if (moving && !$('bar').contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)) stage.classList.add('calm'); }, 2600); }
function countdown() {
  if (!look.wait) return Promise.resolve(true); let n = look.wait; const big = $('big'); big.hidden = false; big.lastElementChild.textContent = n;
  return new Promise(end => { const stop = ok => { clearInterval(timer); big.hidden = true; counting = null; end(ok); }, timer = setInterval(() => { if (--n <= 0) stop(true); else big.lastElementChild.textContent = n; }, 1000); counting = () => stop(false); labels(); });
}
async function play() { if (moving || counting) return; if (pos >= tall) pos = 0; if (pos === 0 && !take && !await countdown()) return labels(); if (stage.hidden) return; moving = true; labels(); wake(); }
function pause() { if (counting) counting(); moving = false; labels(); wake(); }
const toggle = () => (moving || counting ? pause() : play());
function go(dir) { const y = jump(tops, pos, dir); pos = y ?? tall; flow = 0; wake(); }
function nudge(n) { setSpeed(doc.speed + n); labels(); wake(); }
function resize(n) { look.size = Math.max(18, Math.min(140, look.size + n)); $('size').value = look.size; keepLook(); measure(); wake(); }
function mirror() { look.mirror = look.mirror ? '' : 'x'; $('mirror').value = look.mirror; keepLook(); measure(); labels(); wake(); }
async function stayAwake() { try { awake ??= await navigator.wakeLock?.request('screen') ?? null; awake?.addEventListener('release', () => { awake = null; }); if (stage.hidden) letSleep(); } catch { awake = null; } }
function letSleep() { awake?.release().catch(() => {}); awake = null; }
const oops = text => { $('oops').textContent = text; $('oops').hidden = !text; };

/** Turns on the camera and microphone that the choices ask for. */
async function devices() {
  const mine = visit; if (!look.camera && !look.follow) return; shut();
  try {
    const s = await openCamera(look.camera ? look.facing : null, stage.clientHeight > stage.clientWidth); if (mine !== visit || stage.hidden) return stopAll(s); stream = s;
    if (look.camera) { const me = $('me'), side = s.getVideoTracks()[0]?.getSettings().facingMode; me.srcObject = s; me.className = look.see + (side === 'environment' || (!side && look.facing === 'environment') ? '' : ' front'); me.hidden = false; me.play().catch(() => {}); stage.classList.toggle('over', look.see === 'behind'); if (!canRecord) oops(t('noFilm')); }
    if (look.follow) { ear.live = listen(s); ear.mind = makeEar(); }
  } catch (e) { console.warn(e); if (mine !== visit) return; oops(look.camera ? t(e.name === 'NotFoundError' ? 'noDevice' : 'noCamera') : t('noMic')); } labels();
}
function shut() { ear.live?.stop(); ear.live = null; stopAll(stream); stream = null; $('me').srcObject = null; $('me').hidden = true; stage.classList.remove('over'); }
async function enter() {
  flush(); if (!script.length) return; visit++; stage.hidden = false; $('page').inert = true; document.body.classList.add('reading'); oops(''); $('take').hidden = true; pos = 0; tops = []; flow = 0; moving = false; held = null; roll.replaceChildren(...lines(script)); measure(); labels(); wake(); stage.focus(); stayAwake();
  try { await stage.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* not allowed here: it still covers the page */ } before = performance.now(); cancelAnimationFrame(frame); frame = requestAnimationFrame(step); measure(); await devices();
}
function leave() {
  if (take) return finish(); if (result && !result.saved && !confirm(t('discard'))) return; drop(); visit++; pause(); stage.hidden = true; shut(); letSleep(); cancelAnimationFrame(frame); $('page').inert = false; document.body.classList.remove('reading'); if (document.fullscreenElement) document.exitFullscreen().then(() => { if (stage.hidden) $('open').focus(); }).catch(() => {}); $('speed').value = $('speed-box').value = doc.speed; setSpeed(doc.speed); small(); $('open').focus();
}
$('open').onclick = enter; $('close').onclick = leave; $('done').onclick = leave; $('toggle').onclick = toggle; $('restart').onclick = () => { pos = 0; flow = 0; wake(); }; $('back').onclick = () => go(-1); $('next').onclick = () => go(1); $('slower').onclick = () => nudge(-5); $('faster').onclick = () => nudge(5); $('smaller').onclick = () => resize(-4); $('larger').onclick = () => resize(4); $('mirror-now').onclick = mirror;
$('turn').onclick = () => { look.facing = look.facing === 'user' ? 'environment' : 'user'; keepLook(); devices(); };

/* recording */
async function record() {
  if (take) return finish(); if (!stream || counting) return; moving = false; pos = 0; flow = 0; if (!await countdown()) return labels(); if (!stream || stage.hidden) return;
  try { take = film(stream); } catch (e) { console.warn(e); return oops(t('noFilm')); } const mine = take; stream.getVideoTracks()[0].addEventListener('ended', () => { if (take === mine) finish(); }); moving = true; labels(); wake(); const r = await mine.done; if (take === mine) take = null; moving = false; if (!r.blob.size) { labels(); return oops(t('noTake')); }
  result = { ...r, url: URL.createObjectURL(r.blob), name: fileName(`${nameOf(doc, t('video'))} ${new Date().toLocaleTimeString('en-GB').replace(/:/g, '')}`, r.ext), saved: false }; $('film').src = result.url; $('take-info').textContent = t('takeInfo', { size: r.blob.size < 1e6 ? Math.ceil(r.blob.size / 1e3) + ' KB' : (r.blob.size / 1e6).toFixed(1) + ' MB', time: clock(r.ms / 1000) }); $('take-bad').hidden = !r.failed; $('take').hidden = false; labels(); $('take-title').focus();
}
function finish() { take?.stop(); }
function drop() { if (!result) return; $('film').removeAttribute('src'); $('film').load(); URL.revokeObjectURL(result.url); result = null; $('take').hidden = true; }
$('rec').onclick = record; $('download').onclick = () => { const a = make('a', { href: result.url, download: result.name }); document.body.append(a); a.click(); a.remove(); result.saved = true; }; $('again').onclick = () => { if (!result.saved && !confirm(t('discard'))) return; drop(); pos = 0; if (!stream?.active) devices(); wake(); $('rec').focus(); };

/* hands and keys */
const area = $('flip-x'); area.onpointerdown = e => { if (e.button) return; area.setPointerCapture(e.pointerId); held = { y: e.clientY, pos, far: false, last: e.clientY }; };
area.onpointermove = e => { if (!held) { if (e.pointerType === 'mouse' && (Math.abs(e.movementX) + Math.abs(e.movementY)) > 1) wake(); return; } const d = e.clientY - held.y; if (Math.abs(d) > 8) held.far = true; if (held.far) { pos = Math.max(0, Math.min(tall, held.pos - d * (look.mirror.includes('y') ? -1 : 1))); flow = 0; } };
area.onpointerup = () => { const h = held; held = null; if (h && !h.far) toggle(); else wake(); }; area.onpointercancel = () => { held = null; };
stage.addEventListener('wheel', e => { if (!$('take').hidden) return; pos = Math.max(0, Math.min(tall, pos + e.deltaY * (e.deltaMode ? 30 : 1))); flow = 0; wake(); }, { passive: true }); $('bar').onpointerdown = wake; $('bar').onfocusin = wake; $('big').onclick = pause;
document.addEventListener('keydown', e => {
  if (stage.hidden) return; if (e.key === 'Tab') { wake(); const f = [...stage.querySelectorAll('button, video[controls]')].filter(x => x.offsetParent !== null && !x.disabled && ($('take').hidden || $('take').contains(x))), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); } return; }
  if (e.key === 'Escape') { e.preventDefault(); return leave(); } if (!$('take').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const onButton = document.activeElement?.tagName === 'BUTTON' && document.activeElement.matches(':focus-visible');
  const act = { ' ': toggle, Enter: toggle, ArrowUp: () => nudge(5), ArrowDown: () => nudge(-5), ArrowLeft: () => go(-1), ArrowRight: () => go(1), PageUp: () => go(-1), PageDown: () => go(1), Home: () => { pos = 0; flow = 0; }, End: () => { pos = tall; flow = 0; }, m: mirror, M: mirror, '+': () => resize(4), '-': () => resize(-4), r: record, R: record }[e.key]; if (!act || (onButton && (e.key === ' ' || e.key === 'Enter'))) return; if (e.repeat && [' ', 'Enter', 'm', 'M', 'r', 'R'].includes(e.key)) return; e.preventDefault(); act();
});
document.addEventListener('fullscreenchange', () => { if (!stage.hidden) measure(); }); addEventListener('resize', () => { if (stage.hidden) small(); else measure(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); if (!take && !stage.hidden) pause(); } else if (!stage.hidden) stayAwake(); }); addEventListener('beforeunload', e => { if (take || (result && !result.saved)) e.preventDefault(); });

show(); document.fonts?.ready.then(small);
if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
