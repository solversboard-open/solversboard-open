import { inspect } from './media.js';
import { examine, repack, canCompress, Friendly, Stopped } from './compress.js';
import { copyPlan, copyFilm, drawFilm, outFormat, stills } from './join.js';
import { showTime, readTime, frameAt, snap, total, turned, windowOf, fromWindow, outSize, goodRate, newName, size, shift } from './cut.js';
import { t } from './words.js';
import { setEmpty, askFirst } from './empty.js';
import { tools } from './tools.js';

const $ = id => document.getElementById(id), THUMBS = 14, SHAPES = { '9:16': 9 / 16, '1:1': 1, '16:9': 16 / 9, '4:5': 4 / 5 };
let sources = [], clips = [], cur = 0, shape = 'keep', ratio = 1, fit = false, mode = null, now = 0, playing = '', job = 0, busy = false, result = null, past = [], nextId = 1, format = 'mp4';
const clip = () => clips[cur], src = c => sources[c.src], TITLE = typeof document === 'undefined' ? '' : document.title;
const upright = c => { const i = src(c).info; return turned(i.w, i.h, i.turns + c.turn); };
const theRatio = () => { if (shape === 'own') return ratio; if (SHAPES[shape]) return SHAPES[shape]; const u = upright(clips[0]); return u.w / u.h; };
const live = list => list.map(c => ({ ...c, src: src(c) }));

/* ---------- messages ---------- */
let toastTimer = 0;
function toast(text, undo) { const b = $('toast'); b.firstElementChild.textContent = text; b.lastElementChild.hidden = !undo; b.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { b.hidden = true; }, undo ? 7000 : 3500); }
function say(id, text) { $(id).textContent = text; $(id).hidden = !text; }

/* ---------- changes and undo ---------- */
const picture = () => JSON.stringify({ clips, cur, shape, ratio, fit });
let marked = '';
/** Call before a change. Changes with the same name in a row count as one. */
function mark(name = '') { if (name && name === marked && past.length) return; marked = name; past.push(picture()); if (past.length > 100) past.shift(); }
function undo() { const p = past.pop(); if (!p) return; pause(); marked = ''; ({ clips, cur, shape, ratio, fit } = JSON.parse(p)); pick(cur); toast(t('undone')); }

/* ---------- adding ---------- */
async function add(files) {
  if (busy || !files.length) return; busy = true; const bad = [], mine = ++job; say('msg', ''); $('busy').hidden = false; const first = !clips.length; if (!first) mark();
  for (const file of files) {
    const tell = p => { $('busy').textContent = t('opening', { n: file.name, p: Math.round(p * 100) }); }; tell(0);
    try {
      const m = await inspect(file, tell); if (!m) throw new Friendly(t('badKind', { n: file.name })); const info = await examine(m, file.size); if (mine !== job) return;
      const shown = [...new Set(info.times.filter(v => v >= 0))].sort((a, b) => a - b), s = { file, name: file.name, m, info, shown, url: URL.createObjectURL(file), thumbs: [], play: true }; sources.push(s);
      clips.push({ id: nextId++, src: sources.length - 1, from: shown[0], to: info.seconds, cx: 0.5, cy: 0.5, z: 1, turn: 0, vol: 1 }); draw(s);
    } catch (e) { console.warn(e); bad.push(e instanceof Friendly ? (e.message.startsWith(file.name) ? e.message : `${file.name}: ${e.message}`) : t('badFile', { n: file.name })); }
  }
  busy = false; $('busy').hidden = true; say('msg', bad.join(' ')); if (!clips.length) return; if (first) { past = []; const i = src(clips[0]).info; format = await outFormat(...Object.values(outSize([{ w: i.w, h: i.h }], i.w / i.h, false, 1080)), 30) ?? 'mp4'; }
  setEmpty(false); pick(first ? 0 : cur); if (first) $('title').scrollIntoView({ block: 'nearest' });
}
function draw(s) { stills(s, THUMBS, 96, (n, c, at) => { s.thumbs[n] = { c, at }; if (src(clip() ?? {}) === s) strip(); list(); }, () => !sources.includes(s)).catch(e => console.warn(e)); }

/* ---------- player ---------- */
const player = typeof document === 'undefined' ? null : $('player');
function load(s) {
  if (player.dataset.url === s.url) return; player.dataset.url = s.url; player.src = s.url;
  player.onerror = async () => {                                                    // some browsers can decode a file but not play it: try it in another wrapper
    if (player.dataset.url !== s.url || s.tried) { s.play = s.play && !s.tried; stage(); return; } s.tried = true;
    try { const r = await repack(s.m, 'mp4', { stopped: () => false }); if (!r) throw new Error('no other wrapper'); URL.revokeObjectURL(s.url); s.url = URL.createObjectURL(r.blob); if (clip() && src(clip()) === s) { load(s); seek(now); } } catch { s.play = false; stage(); }
  };
}
/** Half a picture further, so rounding never shows the one before. */
const aim = (s, v) => { const i = frameAt(s.shown, v), next = s.shown[i + 1] ?? s.info.seconds; return s.shown[i] + Math.min(0.5 * (next - s.shown[i]), 0.02); };
let waiting = null;
function seek(v) {
  const s = src(clip()); now = Math.max(s.shown[0], Math.min(s.shown.at(-1), v)); needle(); if (!s.play) return stage(); const to = aim(s, now);
  if (player.seeking || player.readyState < 1) { waiting = to; return; } waiting = null; player.currentTime = to;
}
function caught() { if (waiting === null) return; const v = waiting; waiting = null; player.currentTime = v; }
function pause() { if (!playing) return; playing = ''; player.pause(); $('play').textContent = t('play'); $('play-all').textContent = t('playAll'); }
function start(all) {
  if (playing) return pause(); const c = clip(); playing = all ? 'all' : 'part'; $(all ? 'play-all' : 'play').textContent = t('pause'); if (now < c.from || now >= c.to - 0.05) seek(c.from); run();
}
function run() { player.volume = Math.min(1, clip().vol); const go = () => { if (playing) player.play().catch(() => pause()); }; if (player.readyState >= 2 && !player.seeking && waiting === null) go(); else player.addEventListener('canplay', go, { once: true }), player.addEventListener('seeked', go, { once: true }); }
function tick() {
  requestAnimationFrame(tick); if (!playing || !clip() || player.seeking || waiting !== null || player.readyState < 2) return; const c = clip(); now = player.currentTime;
  if (now >= c.to - 0.004 || player.ended) { if (playing === 'all' && cur < clips.length - 1) { const next = clips[cur + 1], flows = next.src === c.src && Math.abs(next.from - c.to) < 1e-3 && !player.ended; pick(cur + 1, true, flows); if (!flows) { seek(next.from); run(); } else player.volume = Math.min(1, next.vol); } else { pause(); seek(c.to - 0.001); } return; }
  needle();
}

/* ---------- drawing the page ---------- */
function pick(i, keep, still) {
  cur = Math.max(0, Math.min(clips.length - 1, i)); if (!keep) pause(); if (!clips.length) return empty(); const c = clip(), s = src(c); if (!still) { const other = player.dataset.url !== s.url; load(s); if (other || now < c.from || now > c.to) { now = c.from; if (!keep) seek(c.from); } } render();
}
function render() { $('title').textContent = src(clip()).name; stage(); strip(); list(); frame(); saveBox(); stale(); $('undo').disabled = !past.length; }
function changed() { render(); }
function stage() {
  const c = clip(); if (!c) return; const s = src(c), u = upright(c), R = theRatio(), box = $('view'), other = Math.abs(u.w / u.h - R) > 0.004, bars = fit && other && shape !== 'own', show = bars ? { w: R, h: 1 } : u;
  const max = Math.min(box.clientWidth, 1000), high = Math.max(220, Math.min(520, innerHeight * 0.52)), k = Math.min(max / show.w, high / show.h), W = Math.round(show.w * k), H = Math.round(show.h * k), st = $('stage').style; st.width = W + 'px'; st.height = H + 'px';
  const f = Math.min(W / u.w, H / u.h), w = u.w * f, h = u.h * f, q = c.turn % 2; for (const el of [player, $('still')]) Object.assign(el.style, { width: Math.ceil(q ? h : w) + 1 + 'px', height: Math.ceil(q ? w : h) + 1 + 'px', transform: `translate(-50%,-50%) rotate(${c.turn * 90}deg)` });
  player.hidden = !s.play; $('still').hidden = s.play; $('no-play').hidden = s.play; for (const id of ['play', 'play-all']) $(id).disabled = !s.play;
  if (!s.play) { const near = s.thumbs.filter(Boolean).reduce((a, b) => (a && Math.abs(a.at - now) <= Math.abs(b.at - now) ? a : b), null); if (near) { const v = $('still'); v.width = near.c.width; v.height = near.c.height; v.getContext('2d').drawImage(near.c, 0, 0); } }
  const on = !bars && (other || shape === 'own' || c.z < 0.999), win = $('win'); win.hidden = !on; $('crop-hint').hidden = !on; $('grip').hidden = shape === 'keep' && c.z === 1 && !other;
  if (on) { const v = windowOf(W, H, R, c); Object.assign(win.style, { left: v.x + 'px', top: v.y + 'px', width: v.w + 'px', height: v.h + 'px' }); }
}
const share = v => { const i = src(clip()).info, a = src(clip()).shown[0]; return Math.max(0, Math.min(1, (v - a) / Math.max(0.001, i.seconds - a))); };
function strip() {
  const c = clip(); if (!c) return; const s = src(c), box = $('thumbs'), have = s.thumbs.filter(Boolean); if (box.dataset.of !== `${c.src}/${have.length}`) { box.dataset.of = `${c.src}/${have.length}`; box.replaceChildren(...have.map(x => x.c)); }
  const a = share(c.from) * 100, b = share(c.to) * 100, set = (id, o) => Object.assign($(id).style, o); set('s0', { left: 0, width: a + '%' }); set('s1', { left: b + '%', right: 0 }); set('kept', { left: a + '%', width: b - a + '%' }); set('h0', { left: a + '%' }); set('h1', { left: b + '%' });
  for (const [id, v] of [['h0', c.from], ['h1', c.to]]) { const e = $(id); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', s.info.seconds.toFixed(2)); e.setAttribute('aria-valuenow', v.toFixed(2)); e.setAttribute('aria-valuetext', showTime(v)); }
  for (const [id, v] of [['t0', c.from], ['t1', c.to]]) if (document.activeElement !== $(id)) { $(id).value = showTime(v); $(id).removeAttribute('aria-invalid'); }
  needle();
}
function needle() { const s = src(clip()); $('now').style.left = share(now) * 100 + '%'; $('clock').textContent = `${showTime(now)} / ${showTime(s.info.seconds)}`; const e = $('track'); e.setAttribute('aria-valuemax', s.info.seconds.toFixed(2)); e.setAttribute('aria-valuenow', now.toFixed(2)); e.setAttribute('aria-valuetext', showTime(now)); }
function list() {
  if (!clips.length) return; const focus = document.activeElement?.closest?.('#list button')?.dataset.do, at = document.activeElement?.closest?.('#list li')?.dataset.id;
  $('list').replaceChildren(...clips.map((c, i) => {
    const s = src(c), li = document.createElement('li'); li.dataset.id = c.id; if (i === cur) li.setAttribute('aria-current', 'true'); const b = Object.assign(document.createElement('button'), { type: 'button', className: 'open' }); b.dataset.do = 'open'; const len = showTime(c.to - c.from, true); b.setAttribute('aria-label', t('part', { n: i + 1, name: s.name, len }));
    const near = s.thumbs.filter(Boolean).reduce((a, x) => (a && Math.abs(a.at - c.from) <= Math.abs(x.at - c.from) ? a : x), null), v = document.createElement('canvas'); v.width = 144; v.height = 96; if (near) { const k = Math.max(144 / near.c.width, 96 / near.c.height); v.getContext('2d').drawImage(near.c, (144 - near.c.width * k) / 2, (96 - near.c.height * k) / 2, near.c.width * k, near.c.height * k); }
    const text = document.createElement('span'); text.append(Object.assign(document.createElement('b'), { textContent: `${i + 1}. ${s.name}` }), Object.assign(document.createElement('small'), { textContent: `${showTime(c.from)} – ${showTime(c.to)}` })); b.append(v, text); b.onclick = () => { pick(i); seek(c.from); }; li.append(b);
    const act = (key, sign, fn, off) => { const x = Object.assign(document.createElement('button'), { type: 'button', className: 'mini icon', textContent: sign, disabled: !!off, title: t(key) }); x.dataset.do = key; x.setAttribute('aria-label', `${t(key)}: ${i + 1}`); x.onclick = fn; li.append(x); };
    if (clips.length > 1) { act('earlier', '↑', () => move(i, -1), i === 0); act('later', '↓', () => move(i, 1), i === clips.length - 1); } act('copy', '⧉', () => { mark(); clips.splice(i + 1, 0, { ...c, id: nextId++ }); pick(i + 1); toast(t('added'), true); }); act('remove', '×', () => { mark(); clips.splice(i, 1); pick(i < cur ? cur - 1 : cur); toast(t('removed'), true); }); return li;
  }));
  if (focus) { const li = [...$('list').children].find(x => x.dataset.id === at) ?? $('list').children[cur], b = li?.querySelector(`[data-do=${focus}]`); (b && !b.disabled ? b : li?.querySelector('.open'))?.focus({ preventScroll: true }); }
  $('sum').textContent = t(clips.length === 1 ? 'sum1' : 'sum', { n: clips.length, len: showTime(total(clips), true) });
}
function move(i, by) { mark(); const id = clip().id; clips = shift(clips, i, by); cur = clips.findIndex(c => c.id === id); changed(); }
/** Before there is a video: every tool can be seen, and pressing one asks for the video. */
function still() { setEmpty(true); $('kept').style.cssText = 'left:0;width:100%'; $('h0').style.left = '0'; $('h1').style.left = '100%'; $('s0').style.width = $('s1').style.width = '0'; $('turn').textContent = '↻ ' + t('turn'); $('undo').disabled = $('go').disabled = false; for (const [n, v] of [['shape', 'keep'], ['fit', ''], ['mode', 'exact']]) document.querySelectorAll(`[data-${n}]`).forEach(b => { b.setAttribute('aria-pressed', b.dataset[n] === v); b.disabled = false; }); for (const id of ['play', 'play-all', 'back', 'forward', 'start-here', 'end-here', 'split', 'turn']) $(id).disabled = false; for (const id of ['fit-box', 'whole', 'only-box', 'crop-hint', 'no-play', 'win']) $(id).hidden = true; $('vol-box').hidden = false; $('vol').value = 1; $('vol-out').textContent = '100%'; for (const id of ['clock', 'sum', 'mode-hint', 'guess', 'save-msg']) $(id).textContent = ''; $('t0').value = $('t1').value = ''; $('list').replaceChildren(); $('thumbs').replaceChildren(); }
function empty() { pause(); still(); player.removeAttribute('src'); delete player.dataset.url; player.load(); stale(); }
function frame() {
  const c = clip(), R = theRatio(), odd = clips.some(x => { const u = upright(x); return Math.abs(u.w / u.h - R) > 0.004; }); document.querySelectorAll('[data-shape]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shape === shape)); document.querySelectorAll('[data-fit]').forEach(b => b.setAttribute('aria-pressed', !!b.dataset.fit === fit));
  $('fit-box').hidden = !odd || shape === 'own'; $('turn').textContent = '↻ ' + t('turn'); $('only-box').hidden = clips.length < 2; $('whole').hidden = shape === 'keep' && c.z === 1 && c.cx === 0.5 && c.cy === 0.5;
  $('vol-box').hidden = !src(c).m.sound; $('vol').value = c.vol; $('vol-out').textContent = c.vol ? Math.round(c.vol * 100) + '%' : t('silent');
}

/* ---------- making the video ---------- */
function film() {
  const list = live(clips), R = theRatio(), bars = fit && shape !== 'own', limit = +$('size').value, out = outSize(clips.map(c => ({ ...upright(c), cx: c.cx, cy: c.cy, z: c.z })), R, bars, limit), fps = Math.max(...list.map(c => c.src.info.fps));
  const whole = clips.every(c => { const u = upright(c); return c.z > 0.999 && Math.abs(u.w / u.h - R) < 0.004; }), near = list.every(c => { const u = turned(c.src.info.w, c.src.info.h, c.src.info.turns + c.turn); return Math.abs(u.w - out.w) < 2 && Math.abs(u.h - out.h) < 2; }), copy = whole && (near || !limit) ? copyPlan(list) : null;
  const rate = goodRate(out.w, out.h, fps, list.map(c => { const u = turned(c.src.info.w, c.src.info.h, c.src.info.turns + c.turn), v = bars ? u : windowOf(u.w, u.h, R, c); return { rate: c.src.info.videoRate, area: u.w * u.h, used: v.w * v.h, label: c.src.info.label }; }), format);
  return { list, out, fps, fit: bars, rate, format, copy };
}
const chosen = f => (!f.copy ? 'exact' : mode ?? (f.copy.off < 0.1 ? 'fast' : 'exact'));
function saveBox() {
  const f = film(), m = chosen(f), len = total(m === 'fast' ? f.copy.clips : clips), voice = clips.some(c => c.vol && src(c).m.sound) ? 160000 : 0; document.querySelectorAll('[data-mode]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.mode === m); b.disabled = b.dataset.mode === 'fast' && !f.copy; });
  $('mode-hint').textContent = !f.copy ? t('h_noFast') : m === 'exact' ? t('h_exact') : f.copy.early > 0.05 ? t('h_fastEarly', { n: f.copy.early.toFixed(1) }) : t('h_fast');
  const i = f.list[0].src.info, o = m === 'fast' ? turned(i.w, i.h, f.copy.turns) : f.out, bytes = m === 'fast' ? f.copy.bytes + voice * len / 8 : (f.rate + voice) * len / 8; $('guess').textContent = t('guess', { w: o.w, h: o.h, size: size(bytes), len: showTime(len, true) });
}
function stale() { if (result) { URL.revokeObjectURL(result.url); result = null; $('film').removeAttribute('src'); $('film').load(); } if (!busy) { $('result').hidden = true; $('working').hidden = true; $('setup').hidden = false; } }
async function go() {
  if (busy) return; pause(); const f = film(), m = chosen(f), mine = ++job, began = performance.now(), names = clips.map(c => src(c).name); let step = '', since = 0; busy = true; say('save-msg', ''); $('setup').hidden = true; $('working').hidden = false; lock(true); $('stop').focus();
  const hooks = { stopped: () => mine !== job, progress: (x, s) => { if (mine !== job) return; if (s !== step) { step = s; since = performance.now(); } const gone = (performance.now() - since) / 1000; $('step').textContent = t('do_' + s); $('bar').style.width = x * 100 + '%'; $('left').textContent = x > 0.02 && gone > 2 ? t('leftTime', { n: showTime(gone / x - gone, true) }) : t('left'); document.title = `${Math.round(x * 100)}% · ${TITLE}`; } }; hooks.progress(0, 'sound');
  try {
    const r = m === 'fast' ? await copyFilm(f.copy, hooks) : await drawFilm({ ...f, clips: f.list }, hooks); if (mine !== job) return;
    result = { ...r, url: URL.createObjectURL(r.blob), name: newName(names, r.format) }; $('film').src = result.url; $('about').textContent = t('about', { size: size(r.blob.size), len: showTime(total(m === 'fast' ? f.copy.clips : clips), true), time: showTime((performance.now() - began) / 1000, true) }); $('opus').hidden = !r.opus; $('working').hidden = true; $('result').hidden = false; $('ready').focus({ preventScroll: true }); $('save').scrollIntoView({ block: 'nearest' });
  } catch (e) { if (mine !== job || e instanceof Stopped) return; console.warn(e); $('working').hidden = true; $('setup').hidden = false; say('save-msg', e instanceof Friendly ? e.message : t('failed')); }
  finally { if (mine === job) { busy = false; lock(false); document.title = TITLE; } }
}
/** While a video is being made, the rest of the page waits. */
function lock(on) { document.querySelectorAll('.work .sb-card:not(#save), #start').forEach(e => { e.inert = on; e.style.opacity = on ? 0.55 : ''; }); }

/* ---------- acting on what people do ---------- */
/** Moves an end of the part to a time, on a picture. */
function trim(which, v, name) {
  const c = clip(), s = src(c), one = 0.5 / s.info.fps, at = snap(s.shown, s.info.seconds, v); mark(name);
  if (which) { const k = frameAt(s.shown, c.from), min = s.shown[k + 1] ?? s.info.seconds; c.to = Math.max(min, at); seek(c.to - one); } else { const k = frameAt(s.shown, c.to - one); c.from = Math.min(s.shown[k], at); seek(c.from); }
  strip(); list(); stale(); $('undo').disabled = false; clearTimeout(trim.later); trim.later = setTimeout(() => { if (clip()) saveBox(); }, 120);
}
function split() { const c = clip(), s = src(c), at = s.shown[frameAt(s.shown, now)]; if (at <= c.from + 1e-4 || at >= c.to - 1e-4) return toast(t('outside')); mark(); clips.splice(cur, 1, { ...c, to: at }, { ...c, id: nextId++, from: at }); pick(cur + 1); toast(t('splitDone'), true); }
function stepBy(n, seconds) { pause(); const s = src(clip()), i = frameAt(s.shown, now); seek(seconds ? now + n : s.shown[Math.max(0, Math.min(s.shown.length - 1, i + n))]); }
/** Changes framing: for every part, or only this one when that is ticked. */
function framing(set, name) { mark(name); const c = clip(); for (const x of $('only').checked && clips.length > 1 ? [c] : clips) set(x); stage(); frame(); stale(); $('undo').disabled = false; clearTimeout(trim.later); trim.later = setTimeout(() => { if (clip()) saveBox(); }, 120); }

function wire() {
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); }); document.querySelectorAll('[data-label]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.label)); if (e.matches('.icon')) e.title = t(e.dataset.label); });
  if (!canCompress) { say('msg', t('noTools')); $('files').disabled = true; $('work').inert = true; return; }
  askFirst($('work'), () => $('files').click()); $('add-more').onclick = () => $('files').click(); still();
  $('files').onchange = e => { const f = [...e.target.files]; e.target.value = ''; add(f); };
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('over'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('over'); }); addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('over'); add([...e.dataTransfer.files]); });
  $('undo').onclick = undo; $('toast').lastElementChild.onclick = () => { $('toast').hidden = true; undo(); };
  $('clear').onclick = () => { pause(); clips = []; for (const s of sources) URL.revokeObjectURL(s.url); sources = []; past = []; cur = 0; now = 0; shape = 'keep'; fit = false; mode = null; empty(); say('msg', ''); toast(t('cleared')); $('files').focus(); };
  player.onseeked = caught; player.onloadedmetadata = caught; $('play').onclick = () => start(false); $('play-all').onclick = () => { if (playing) return pause(); if (cur === clips.length - 1 && now >= clip().to - 0.06) pick(0); start(true); };
  $('back').onclick = () => stepBy(-1); $('forward').onclick = () => stepBy(1); $('start-here').onclick = () => { pause(); if (now >= clip().to) return toast(t('outside')); trim(0, src(clip()).shown[frameAt(src(clip()).shown, now)]); }; $('end-here').onclick = () => { pause(); const s = src(clip()), i = frameAt(s.shown, now); if (now < clip().from) return toast(t('outside')); const stay = now; trim(1, s.shown[i + 1] ?? s.info.seconds); seek(stay); }; $('split').onclick = split;
  for (const [id, w] of [['t0', 0], ['t1', 1]]) $(id).onchange = () => { const v = readTime($(id).value); $(id).setAttribute('aria-invalid', v === null); if (v === null) return toast(t('badTime')); pause(); trim(w, v); $(id).value = showTime(w ? clip().to : clip().from); };
  const track = $('track'), timeAt = e => { const r = track.getBoundingClientRect(), s = src(clip()); return s.shown[0] + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (s.info.seconds - s.shown[0]); };
  let hold = null;
  track.onpointerdown = e => { if (e.button) return; pause(); const end = e.target.closest('.end'); hold = end ? { w: +(end.id === 'h1'), slip: timeAt(e) - (end.id === 'h1' ? clip().to : clip().from), name: 'drag' + e.timeStamp } : { w: -1 }; track.setPointerCapture(e.pointerId); if (end) end.focus({ preventScroll: true }); else { track.focus({ preventScroll: true }); seek(timeAt(e)); } e.preventDefault(); };
  track.onpointermove = e => { if (!hold) return; if (hold.w < 0) seek(timeAt(e)); else trim(hold.w, timeAt(e) - hold.slip, hold.name); }; track.onpointerup = track.onpointercancel = () => { hold = null; };
  track.onkeydown = e => { if (!clip()) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === ' ' && e.target === track) { e.preventDefault(); return start(false); } if (!d) return; e.preventDefault(); const end = e.target.closest('.end'); if (!end) return stepBy(d, e.shiftKey); const s = src(clip()), w = +(end.id === 'h1'), v = w ? clip().to : clip().from, i = frameAt(s.shown, v), to = e.shiftKey ? v + d : v >= s.info.seconds - 1e-4 ? (d < 0 ? s.shown.at(-1) : v) : s.shown[Math.max(0, i + d)] ?? s.info.seconds; pause(); trim(w, to, 'key' + w); };
  document.querySelectorAll('[data-shape]').forEach(b => { b.onclick = () => { mark(); const c = clip(), R = theRatio(), next = b.dataset.shape; if (next === 'own' && shape !== 'own') { const u = upright(c), v = windowOf(u.w, u.h, R, c), k = v.w > u.w * 0.97 && v.h > u.h * 0.97 ? 0.8 : 1; ratio = R; for (const x of clips) if (k < 1 && x.z > 0.97) x.z = k; } else if (next === 'keep' || shape === 'own') for (const x of clips) Object.assign(x, { cx: 0.5, cy: 0.5, z: 1 }); shape = next; if (next === 'own') fit = false; changed(); }; });
  document.querySelectorAll('[data-fit]').forEach(b => { b.onclick = () => { mark(); fit = !!b.dataset.fit; changed(); }; });
  $('turn').onclick = () => framing(c => { c.turn = (c.turn + 1) % 4; }); $('whole').onclick = () => { mark(); shape = 'keep'; for (const c of clips) Object.assign(c, { cx: 0.5, cy: 0.5, z: 1 }); changed(); };
  $('vol').oninput = () => { mark('vol'); clip().vol = +$('vol').value; player.volume = Math.min(1, clip().vol); frame(); stale(); $('undo').disabled = false; }; $('vol').onchange = () => { marked = ''; saveBox(); };
  /* the crop frame */
  const win = $('win'); let grab = null; const rect = () => { const u = upright(clip()); return windowOf(u.w, u.h, theRatio(), clip()); };
  const put = (r, name) => { const u = upright(clip()), min = Math.min(u.w, u.h) * 0.08; if (shape === 'own') { r.w = Math.max(min, Math.min(u.w - r.x, r.w)); r.h = Math.max(min, Math.min(u.h - r.y, r.h)); } else { const R = theRatio(); r.w = Math.max(min, Math.min(r.w, u.w - r.x, (u.h - r.y) * R)); r.h = r.w / R; } const v = fromWindow(u.w, u.h, r); framing(c => { c.cx = v.cx; c.cy = v.cy; c.z = v.z; }, name); if (shape === 'own') { ratio = v.ratio; stage(); } };
  const slide = (r, dx, dy, name) => { const u = upright(clip()); r.x = Math.max(0, Math.min(u.w - r.w, r.x + dx)); r.y = Math.max(0, Math.min(u.h - r.h, r.y + dy)); framing(c => { c.cx = (r.x + r.w / 2) / u.w; c.cy = (r.y + r.h / 2) / u.h; }, name); };
  win.onpointerdown = e => { if (e.button) return; win.setPointerCapture(e.pointerId); win.focus({ preventScroll: true }); grab = { x: e.clientX, y: e.clientY, r: rect(), grow: e.target.id === 'grip', k: upright(clip()).w / $('stage').clientWidth, name: 'win' + e.timeStamp }; e.preventDefault(); };
  win.onpointermove = e => { if (!grab) return; const dx = (e.clientX - grab.x) * grab.k, dy = (e.clientY - grab.y) * grab.k, r = { ...grab.r }; if (!grab.grow) return slide(r, dx, dy, grab.name); if (shape === 'own') { r.w += dx; r.h += dy; } else r.w += Math.abs(dx) > Math.abs(dy * theRatio()) ? dx : dy * theRatio(); put(r, grab.name); }; win.onpointerup = win.onpointercancel = () => { grab = null; };
  win.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const u = upright(clip()), k = u.w / 50, r = rect(); if (e.shiftKey) { r.w += (shape === 'own' ? d[0] : d[0] || d[1]) * k; r.h += d[1] * k; put(r, 'winkey'); } else slide(r, d[0] * k, d[1] * k, 'winkey'); };
  document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => { mode = b.dataset.mode; saveBox(); }; }); $('size').onchange = () => { if (clip()) saveBox(); };
  $('go').onclick = go; $('stop').onclick = () => { job++; busy = false; lock(false); document.title = TITLE; stale(); toast(t('stopped')); $('go').focus(); }; $('again').onclick = () => { stale(); $('go').focus({ preventScroll: true }); };
  $('download').onclick = () => { const a = Object.assign(document.createElement('a'), { href: result.url, download: result.name }); document.body.append(a); a.click(); a.remove(); };
  addEventListener('resize', () => { if (clip()) stage(); }); addEventListener('beforeunload', e => { if (clips.length && !result && !leaving) e.preventDefault(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.matches('input[type=text]')) { e.preventDefault(); if (!busy) undo(); } });
  tick();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
}
/** The finished video goes along, or a video that was only opened. Cuts that are not made yet: says so once, the second press goes anyway. */
let leaving = false, warned = 0;
function along() {
  if (busy) { toast(t('waitFirst')); return false; } pause(); if (!clips.length) return []; leaving = true; if (result) return [new File([result.blob], result.name, { type: result.blob.type })];
  const c = clips[0], s = src(c); if (clips.length === 1 && c.from <= s.shown[0] && c.to >= s.info.seconds - 1e-3 && !c.turn && c.vol === 1 && c.z > 0.999 && shape === 'keep') return [s.file]; if (Date.now() - warned < 9000) return []; warned = Date.now(); leaving = false; toast(t('makeFirst')); return false;
}
if (typeof document !== 'undefined') { wire(); tools({ app: 'video-editor', give: along, take: add }).then(() => { document.body.dataset.ready = 1; }); }
