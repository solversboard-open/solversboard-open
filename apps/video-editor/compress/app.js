import { inspect } from '../media.js';
import { compress, examine, soundRate, canCompress, Friendly, Stopped } from '../compress.js';
import { formatBytes, formatTime, outputName } from './logic.js';
import { plan } from '../plan.js';
import { setEmpty, askFirst } from '../empty.js';
import { tools } from '../tools.js';

const $ = id => document.getElementById(id);
let st = null, job = 0, quality = 'balanced', running = false;         // st: { file, media, src, result }
const TITLE = typeof document === 'undefined' ? '' : document.title;

function say(t) { $('msg').textContent = t; $('msg').hidden = !t; }
function show(part) { for (const id of ['opening', 'setup', 'working', 'finished']) $(id).hidden = id !== (part === 'start' ? 'setup' : part); if (part === 'start' || part === 'setup') setEmpty(part === 'start'); }
const options = () => ({ quality, limit: Math.max(0, +$('limit').value || 0) * 1e6, short: +$('short').value, fps: +$('fps').value, format: $('format').value, mute: $('mute').checked });
const dims = (w, h, turned) => (turned ? `${h} × ${w}` : `${w} × ${h}`);

async function open(file) {
  if (!file || running) return; const mine = ++job; forget(); say(''); show('opening'); $('openingText').textContent = 'Opening…';
  try {
    const media = await inspect(file, p => { if (mine === job) $('openingText').textContent = `Opening… ${Math.round(p * 100)}%`; });
    if (!media) throw new Friendly('This kind of file is not supported. The app opens MP4, MOV, WebM and MKV videos.');
    const src = await examine(media, file.size); if (mine !== job) return;
    st = { file, media, src, result: null }; $('title').textContent = file.name; $('muteRow').hidden = !src.sound;
    $('facts').textContent = `${formatBytes(file.size)} · ${formatTime(src.seconds)} long · ${dims(src.w, src.h, src.turns % 2)} · ${Math.round(src.fps)} pictures per second · ${src.label}${src.sound ? '' : ' · no sound'}`;
    show('setup'); guess(); $('title').focus({ preventScroll: true });
  } catch (e) { if (mine !== job) return; console.warn(e); show('start'); say(e instanceof Friendly ? e.message : 'This video could not be opened. It may be damaged or incomplete.'); }
}
function forget() { if (st?.result) { $('player').removeAttribute('src'); $('player').load(); URL.revokeObjectURL(st.result.url); } st = null; }

function guess() {
  if (!st) return; const o = options(), p = plan(st.src, o, soundRate(st.src, o)); $('go').disabled = !p;
  if (!p) { $('guess').textContent = o.limit ? 'This video is too long to fit in that size. Choose a larger size.' : 'Type the largest size.'; return; }
  const out = (p.rate + p.audio) * st.src.seconds / 8 * 1.01, size = dims(p.w, p.h, st.src.turns % 2);
  $('guess').textContent = quality === 'fit' ? (st.file.size <= o.limit ? `This video already fits: it is ${formatBytes(st.file.size)}.` : `Will be ${size}, under ${formatBytes(o.limit)}.${p.rate < 0.035 * p.w * p.h * p.fps ? ' At this size the picture will look soft.' : ''}`) : `At most about ${formatBytes(out)}, ${size}.`;
}

async function go() {
  if (!st || running) return; const mine = ++job, s = st, opts = options(), began = performance.now(); let mark = null; running = true; say(''); show('working'); $('stop').focus();
  const progress = (x, step) => {
    if (mine !== job) return; if (step !== mark?.step) mark = { step, t: performance.now() }; const gone = (performance.now() - mark.t) / 1000;
    $('step').textContent = step; $('bar').firstElementChild.style.width = x * 100 + '%'; document.title = `${Math.round(x * 100)}% · Video Editor`;
    $('left').textContent = 'Keep this tab open.' + (x > 0.02 && gone > 2 ? ` About ${formatTime(gone / x - gone)} left.` : '');
  };
  try {
    const r = await compress(s.media, s.src, opts, { progress, stopped: () => mine !== job }); if (mine !== job) return;
    if (s.result) URL.revokeObjectURL(s.result.url); s.result = { ...r, url: URL.createObjectURL(r.blob), format: opts.format }; const a = s.file.size, b = r.blob.size;
    $('verdict').textContent = b < a * 0.98 ? `${Math.round((1 - b / a) * 100)}% smaller` : 'This video was already small'; $('sizeBefore').textContent = formatBytes(a); $('sizeAfter').textContent = formatBytes(b);
    $('barBefore').style.width = Math.min(1, a / Math.max(a, b)) * 100 + '%'; $('barAfter').style.width = b / Math.max(a, b) * 100 + '%';
    $('about').textContent = (b < a * 0.98 ? '' : 'Compressing it again does not help, so keep your original. ') + `${r.w} × ${r.h}, done in ${formatTime((performance.now() - began) / 1000)}.` + (r.opus && opts.format === 'mp4' ? ' This browser can only make Opus sound, which QuickTime and some older players cannot play. If it is silent somewhere, use Chrome or Edge on Windows or Mac.' : '');
    $('save').classList.toggle('sb-secondary', b >= a * 0.98); $('player').src = s.result.url; show('finished'); $('verdict').focus();
  } catch (e) { if (e instanceof Stopped || mine !== job) return; console.warn(e); show('setup'); say(e instanceof Friendly ? e.message : 'Compressing did not work on this device. Try a smaller picture size, the other file type, or another browser.'); }
  finally { if (mine === job) { running = false; document.title = TITLE; } }
}

function press(q) { quality = q; document.querySelectorAll('[data-quality]').forEach(b => b.setAttribute('aria-pressed', b.dataset.quality === q)); $('fit').hidden = q !== 'fit'; guess(); }
function wire() {
  if (!canCompress) { say('This browser cannot compress video. Use the latest Chrome, Edge, Safari or Firefox on a computer.'); $('setup').hidden = true; }
  $('file').onchange = e => { open(e.target.files[0]); e.target.value = ''; };
  askFirst($('setup'), () => $('file').click());
  const drop = $('drop'); addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('sb-over'); }); addEventListener('dragleave', () => drop.classList.remove('sb-over'));
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('sb-over'); if (canCompress) open(e.dataTransfer.files[0]); });
  document.querySelectorAll('[data-quality]').forEach(b => { b.onclick = () => press(b.dataset.quality); });
  document.querySelectorAll('[data-mb]').forEach(b => { b.onclick = () => { $('limit').value = b.dataset.mb; guess(); }; });
  $('limit').oninput = guess; for (const id of ['short', 'fps', 'format', 'mute']) $(id).onchange = guess;
  $('go').onclick = go; $('stop').onclick = () => { job++; running = false; show('setup'); say('Stopped.'); document.title = TITLE; };
  $('retry').onclick = () => { $('player').pause(); show('setup'); guess(); $('title').focus(); };
  const fresh = () => { job++; forget(); say(''); show('start'); $('file').focus(); }; $('another').onclick = fresh; $('next').onclick = fresh;
  $('save').onclick = () => { const a = Object.assign(document.createElement('a'), { href: st.result.url, download: outputName(st.file.name, st.result.format) }); document.body.append(a); a.click(); a.remove(); };
  addEventListener('beforeunload', e => { if (running) e.preventDefault(); });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('../sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; });   // shown once everything is saved
  }
}
if (typeof document !== 'undefined') {
  wire(); // The smaller video goes along when there is one, otherwise the video as it came.
  tools({ app: 'video-editor', give: () => { if (running) { say('Stop first, or wait until the video is ready.'); return false; } return !st ? [] : st.result ? [new File([st.result.blob], outputName(st.file.name, st.result.format), { type: st.result.blob.type })] : [st.file]; }, take: l => open(l[0]) }).then(() => { document.body.dataset.ready = 1; });
}
