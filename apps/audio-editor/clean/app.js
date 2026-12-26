import { clean } from './clean.js';
import { inspect, soundOnly, layout, arrange, withSound } from '../media.js';
import { pickCodec, encode } from '../encode.js';
import { formatTime, outputName, toStereo, peaks, wav, noiseRange } from './logic.js';
import { setEmpty, askFirst } from '../empty.js';
import { exampleSound } from '../example-sound.js';
import { tools } from '../tools.js';

const $ = id => document.getElementById(id);
const RATE = 48000, MAX_SECONDS = 3600, STEREO_SECONDS = 1800, MAX_WHOLE = 600e6;
// before, after: AudioBuffer. media: the video taken apart, or null. job: changes with every new file.
let st = null, job = 0, ctx = null, worker = null, saving = false;
const opt = { strength: 'normal', find: 'auto', hear: 'after' };

function say(t) { $('msg').textContent = t; $('msg').hidden = !t; }
function show(part) { $('opening').hidden = part !== 'opening'; $('editor').hidden = part === 'opening'; if (part !== 'opening') setEmpty(part === 'start'); }
const channelsOf = b => Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
function toBuffer(ch) { const b = new AudioBuffer({ length: ch[0].length, numberOfChannels: ch.length, sampleRate: RATE }); ch.forEach((c, i) => b.copyToChannel(c, i)); return b; }
class Friendly extends Error {}

/* ---------- opening ---------- */
const decode = async blob => new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer());
function lengthOf(url) { return new Promise(r => { const a = document.createElement('video'); a.preload = 'metadata'; a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(NaN); setTimeout(r, 8000, NaN); a.src = url; }); }
const tooLong = s => { if (s > MAX_SECONDS + 1) throw new Friendly(`This recording is ${formatTime(s)} long. The limit is 1 hour, so that it fits in your browser's memory. Please split it first.`); };

const FROM = 'sb-open-audio-editor-round';                // set while the sound open here came from Cut and join: the clean one goes back into its place
async function open(file, came = false) {
  if (!file || saving) return; if (!came) sessionStorage.removeItem(FROM);
  const mine = ++job; stopPlaying(); worker?.terminate(); worker = null; if (st) URL.revokeObjectURL(st.url); st = null;
  say(''); show('opening'); $('openingText').textContent = 'Opening…';
  const url = URL.createObjectURL(file);
  try {
    let media = null, buffer = null, pieces = null;
    try { media = await inspect(file, p => { if (mine === job) $('openingText').textContent = `Opening… ${Math.round(p * 100)}%`; }); } catch (e) { console.warn(e); }
    if (media && !media.sound && media.tracks.length) throw new Friendly('This video has no sound.');
    if (media) { tooLong(media.soundSeconds); try { buffer = await decode(await soundOnly(media)); pieces = layout(media, buffer.length, RATE); } catch (e) { console.warn(e); } }
    if (!buffer) {                                     // other kinds of file: let the browser open the whole thing
      tooLong(await lengthOf(url)); if (file.size > MAX_WHOLE) throw new Friendly('This file is too large for this kind of recording. Convert it to MP4 or WebM first.');
      if (media?.video.length) media = null;
      try { buffer = await decode(file); } catch { throw new Friendly('This browser cannot read the sound in that file. MP3, WAV, M4A, MP4, MOV and WebM usually work.'); }
    }
    if (mine !== job) return URL.revokeObjectURL(url);
    tooLong(buffer.duration); if (buffer.length < RATE / 4) throw new Friendly('This recording is too short to clean.');
    let ch = channelsOf(buffer), folded = false; if (pieces) ch = ch.map(c => arrange(c, pieces));
    const n = ch.length; ch = toStereo(ch, buffer.duration > STEREO_SECONDS); folded = n > 1 && ch.length === 1 && buffer.duration > STEREO_SECONDS;
    const before = toBuffer(ch), isVideo = !!media?.video.length;
    st = { file, url, media, before, after: null, isVideo, shape: peaks(before.getChannelData(0), 1200), done: null, at: 0, length: before.duration, pick: null };
    $('title').textContent = file.name; show('editor'); $('from').value = $('to').value = ''; choose('find', 'auto');
    const v = $('video'); v.hidden = !isVideo; if (isVideo) { v.src = url; } else v.removeAttribute('src');
    $('saveVideo').hidden = !isVideo; $('saveSmall').classList.toggle('sb-secondary', isVideo);
    $('saveNote').textContent = isVideo ? 'The video keeps its original picture. Only the sound is replaced; subtitles and extra sound tracks are not kept.' : '';
    if (folded) say('This stereo recording is longer than 30 minutes, so it was turned into mono to fit in memory.');
    $('seek').value = 0; paint(); $('title').focus({ preventScroll: true }); run();
  } catch (e) {
    URL.revokeObjectURL(url); if (mine !== job) return; console.warn(e); show('start');
    say(e instanceof Friendly ? e.message : 'That file could not be opened. It may be damaged, or too large for this device.');
  }
}

/* ---------- cleaning ---------- */
const CODE = `${clean.toString()}
onmessage = e => { const { channels, rate, opts } = e.data; const info = clean(channels, rate, opts, p => postMessage({ p })); postMessage({ channels, info }, channels.map(c => c.buffer)); };`;
function run() {
  if (!st) return; const s = st; worker?.terminate(); s.ready = false; buttons();
  const opts = { strength: opt.strength, rumble: $('rumble').checked, hum: $('hum').checked, louder: $('louder').checked, sample: opt.find === 'pick' ? s.pick : null };
  if (opt.find === 'pick' && !s.pick) { worker = null; $('bar').hidden = true; $('result').textContent = 'Choose a part with only noise, at least a fifth of a second long.'; return; }
  $('bar').hidden = false; $('bar').firstElementChild.style.width = '0'; $('result').textContent = 'Removing noise…';
  const w = worker = new Worker(URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' })));
  const fail = e => { if (worker !== w) return; console.warn(e); w.terminate(); worker = null; $('bar').hidden = true; $('result').textContent = 'Cleaning stopped, probably because the device ran out of memory. Try a shorter recording.'; };
  w.onerror = fail;
  w.onmessage = ({ data }) => {
    if (worker !== w) return;
    if (data.p !== undefined) { $('bar').firstElementChild.style.width = data.p * 100 + '%'; return; }
    w.terminate(); worker = null; const playing = !!play; if (playing) pause();
    s.after = toBuffer(data.channels); s.done = peaks(s.after.getChannelData(0), 1200); s.ready = true; $('bar').hidden = true;
    $('result').textContent = 'Done. Switch between Before and After while it plays.' + (data.info.hum ? ` Electrical hum (${data.info.hum} Hz) was found and removed.` : '');
    buttons(); paint(); if (playing) start();
  };
  const channels = channelsOf(s.before).map(c => c.slice()); w.postMessage({ channels, rate: RATE, opts }, channels.map(c => c.buffer));
}
function buttons() { for (const id of ['saveVideo', 'saveSmall', 'saveWav']) $(id).disabled = (!!st && !st.ready) || saving; $('another').disabled = saving; }

/* ---------- listening ---------- */
let play = null, loop = 0;                            // play: { sources, gains, from, t0 }. Both sounds run together, so switching is instant.
const position = () => (play ? Math.min(st.length, play.from + Math.max(0, ctx.currentTime - play.t0)) : st?.at ?? 0);
function start() {
  ctx ??= new AudioContext(); ctx.resume(); if (st.at >= st.length - 0.05) st.at = 0;
  const t0 = ctx.currentTime + 0.06; play = { from: st.at, t0, sources: [], gains: {} };
  for (const k of ['before', 'after']) { if (!st[k]) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = st[k]; s.connect(g).connect(ctx.destination); s.start(t0, st.at); play.sources.push(s); play.gains[k] = g; }
  hear(opt.hear); $('play').textContent = 'Pause'; const v = $('video'); if (st.isVideo) { v.currentTime = st.at; v.play().catch(() => {}); }
  cancelAnimationFrame(loop); loop = requestAnimationFrame(tick);
}
function pause() { if (!play) return; st.at = position(); play.sources.forEach(s => s.stop()); play = null; cancelAnimationFrame(loop); $('play').textContent = 'Play'; if (st.isVideo) $('video').pause(); paint(); }
function stopPlaying() { if (st) pause(); }
function hear(which) { opt.hear = which; mark('hear', which); if (!play) return; const k = play.gains[which] ? which : 'before'; for (const [n, g] of Object.entries(play.gains)) g.gain.setTargetAtTime(n === k ? 1 : 0, ctx.currentTime, 0.008); }
function tick() {
  if (!play) return; const p = position(); if (p >= st.length) { pause(); return; }
  const v = $('video'); if (st.isVideo && !v.seeking && !v.ended && Math.abs(v.currentTime - p) > 0.12) v.currentTime = p;
  paint(); loop = requestAnimationFrame(tick);
}
function seek(s) { const on = !!play; if (on) pause(); st.at = Math.max(0, Math.min(st.length, s)); if (st.isVideo) $('video').currentTime = st.at; if (on) start(); else paint(); }

function paint() {
  if (!st) return; const c = $('wave'), d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w) return;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'), p = position(), top = Math.max(0.05, ...st.shape); x.clearRect(0, 0, w, h);
  if (opt.find === 'pick' && st.pick) { x.fillStyle = '#fde68a'; x.fillRect(st.pick[0] / st.length * w, 0, Math.max(2, (st.pick[1] - st.pick[0]) / st.length * w), h); }
  const bars = (list, color) => { if (!list) return; x.fillStyle = color; const gap = 3 * d, n = Math.floor(w / gap); for (let i = 0; i < n; i++) { let m = 0; for (let k = Math.floor(i / n * list.length); k <= Math.floor((i + 1) / n * list.length) && k < list.length; k++) m = Math.max(m, list[k]); const y = Math.max(d, Math.min(1, m / top) * h * 0.96); x.fillRect(i * gap, (h - y) / 2, 2 * d, y); } };
  bars(st.shape, '#d5c7f5'); bars(st.done, '#7c3aed'); x.fillStyle = '#1e1038'; x.fillRect(Math.min(w - 2 * d, p / st.length * w), 0, 2 * d, h);
  $('time').textContent = `${formatTime(p)} / ${formatTime(st.length)}`; const r = $('seek'); if (document.activeElement !== r || play) r.value = Math.round(p / st.length * 1000); r.setAttribute('aria-valuetext', $('time').textContent);
}

/* ---------- saving ---------- */
function download(blob, name) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function save(kind) {
  if (saving || !st?.ready) return; const s = st, ch = channelsOf(s.after); saving = true; buttons(); say('');
  const button = $({ video: 'saveVideo', small: 'saveSmall', wav: 'saveWav' }[kind]), label = button.textContent; button.textContent = 'Preparing…';
  try {
    if (kind === 'wav') { await new Promise(r => setTimeout(r, 20)); download(new Blob(wav(ch, RATE), { type: 'audio/wav' }), outputName(s.file.name, 'wav')); return; }
    const media = kind === 'video' ? s.media : null, codec = await pickCodec(media?.kind === 'webm' ? ['opus'] : ['aac', 'opus'], ch.length);
    if (!codec) throw new Friendly(`This browser cannot make ${kind === 'video' ? 'the video' : 'a small sound file'}. Use Download WAV, or try the latest Chrome or Edge.`);
    const sound = await encode(ch, codec, p => { button.textContent = `Preparing… ${Math.round(p * 90)}%`; });
    const blob = await withSound(media, sound, p => { button.textContent = `Preparing… ${90 + Math.round(p * 10)}%`; });
    const ext = media ? (/\.(mp4|m4v|mov|webm|mkv)$/i.exec(s.file.name)?.[1].toLowerCase() ?? (media.kind === 'mp4' ? 'mp4' : 'webm')) : codec === 'aac' ? 'm4a' : 'webm';
    download(blob, outputName(s.file.name, ext));
    if (codec === 'opus' && media?.kind === 'mp4') say('Saved. This browser can only make Opus sound, which some older players and QuickTime cannot play. If the video is silent somewhere, save it again with Chrome or Edge on Windows or Mac.');
    else if (codec === 'opus' && !media) say('Saved as WebM sound, the small type this browser can make. If something cannot open it, use Download WAV.');
  } catch (e) { console.warn(e); say(e instanceof Friendly ? e.message : 'Saving did not work. The device may be out of memory. Try Download WAV.'); }
  finally { saving = false; button.textContent = label; buttons(); }
}

/* ---------- buttons ---------- */
function mark(name, value) { document.querySelectorAll(`[data-${name}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[name] === value)); }
function choose(name, value) { opt[name] = value; mark(name, value); if (name === 'find') { $('range').hidden = value !== 'pick'; $('wave').toggleAttribute('data-pick', value === 'pick'); paint(); } }
function setPick(a, b, final) { st.pick = noiseRange(a, b, st.length); if (final) { if (st.pick) { $('from').value = st.pick[0].toFixed(1); $('to').value = st.pick[1].toFixed(1); } run(); } paint(); }

function wire() {
  $('file').onchange = e => { open(e.target.files[0]); e.target.value = ''; };
  askFirst($('editor'), () => $('file').click()); $('example').onclick = () => open(exampleSound(true)); buttons();
  const drop = $('drop'); addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('sb-over'); }); addEventListener('dragleave', () => drop.classList.remove('sb-over'));
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('sb-over'); open(e.dataTransfer.files[0]); });
  $('play').onclick = () => (play ? pause() : start()); $('seek').oninput = e => seek(e.target.value / 1000 * st.length);
  document.querySelectorAll('[data-hear]').forEach(b => { b.onclick = () => hear(b.dataset.hear); });
  document.querySelectorAll('[data-strength]').forEach(b => { b.onclick = () => { if (opt.strength !== b.dataset.strength) { choose('strength', b.dataset.strength); run(); } }; });
  document.querySelectorAll('[data-find]').forEach(b => { b.onclick = () => { if (opt.find !== b.dataset.find) { choose('find', b.dataset.find); run(); } }; });
  for (const id of ['rumble', 'hum', 'louder']) $(id).onchange = run;
  for (const id of ['from', 'to']) $(id).onchange = () => { if ($('from').value !== '' && $('to').value !== '') setPick(+$('from').value, +$('to').value, true); };
  const w = $('wave'), where = e => { const r = w.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * st.length; }; let from = null;
  w.onpointerdown = e => { if (opt.find === 'pick') { from = where(e); w.setPointerCapture(e.pointerId); } else seek(where(e)); };
  w.onpointermove = e => { if (from !== null) setPick(from, where(e), false); };
  w.onpointerup = e => { if (from !== null) { const a = from; from = null; setPick(a, where(e), true); } }; w.onpointercancel = () => { from = null; };
  $('video').onerror = () => { $('video').hidden = true; };
  $('saveVideo').onclick = () => save('video'); $('saveSmall').onclick = () => save('small'); $('saveWav').onclick = () => save('wav');
  $('another').onclick = () => { stopPlaying(); worker?.terminate(); worker = null; job++; if (st) URL.revokeObjectURL(st.url); $('video').removeAttribute('src'); st = null; say(''); show('start'); $('file').focus(); };
  new ResizeObserver(paint).observe(w);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('../sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; });   // shown once everything is saved
  }
}
/** The clean sound goes along; a video or sound that is not ready yet stays. */
function along() {
  if (saving || (st && !st.ready && worker)) { say('One moment: wait until the sound is ready, then press again.'); return false; }
  if (!st?.ready) return []; stopPlaying(); return [new File(wav(channelsOf(st.after), RATE), outputName(st.file.name, 'wav'), { type: 'audio/wav' })];
}
if (typeof document !== 'undefined') { wire(); tools({ app: 'audio-editor', give: along, take: l => open(l[0], true) }).then(() => { document.body.dataset.ready = 1; }); }
