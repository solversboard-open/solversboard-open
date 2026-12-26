import { convert } from './convert.js';
import { Friendly, Stopped } from './compress.js';
import { kindOf, targets, LABELS, formatBytes, uniqueNames } from './logic.js';
import { makeZip } from './zip.js';
import { setEmpty, askFirst } from './empty.js';

const $ = id => document.getElementById(id), TITLE = typeof document === 'undefined' ? '' : document.title;
let rows = [], running = false, stop = false, count = 0; const lastChoice = {};              // row: { file, kind, to, state: 'ready' | 'busy' | 'done' | 'failed', result, el }
function say(t) { $('msg').textContent = t; $('msg').hidden = !t; }
const make = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };

const SHORT = { txt: 'Text', html: 'Web page', md: 'Markdown', docx: 'Word', xlsx: 'Excel' }, KINDS = [['image', 'Pictures', 'image/*'], ['video', 'Videos', 'video/*,.mkv'], ['audio', 'Sound', 'audio/*'], ['pdf', 'PDF', '.pdf'], ['docx', 'Word', '.docx'], ['md', 'Markdown', '.md,.markdown'], ['xlsx', 'Excel', '.xlsx,.xlsm'], ['csv', 'CSV', '.csv,.tsv']];
function add(files) {
  if (running) { say('Wait until the current files are done, then add more.'); return; } const unknown = [];
  for (const file of files) { const kind = kindOf(file.name, file.type), list = kind && targets(file.name, kind); if (!list?.length) { unknown.push(file.name); continue; } rows.push(build({ id: ++count, file, kind, list, to: list.includes(lastChoice[kind]) ? lastChoice[kind] : list[0], state: 'ready' })); }
  say(unknown.length ? `Not supported: ${unknown.slice(0, 5).join(', ')}${unknown.length > 5 ? ` and ${unknown.length - 5} more` : ''}.` : ''); refresh();
}
function build(r) {
  const pick = make('select', { ariaLabel: `Convert ${r.file.name} to` }, ...r.list.map(t => make('option', { value: t, textContent: LABELS[t] }))); pick.value = r.to;
  pick.onchange = () => { lastChoice[r.kind] = pick.value; for (const x of rows) if (x === r || (x.kind === r.kind && x.state === 'ready' && x.list.includes(pick.value) && !x.own)) choose(x, pick.value); r.own = true; refresh(); };
  r.pick = pick; r.info = make('span', { className: 'sb-muted info' }); r.info.setAttribute('role', 'status'); r.get = make('button', { className: 'sb-btn', textContent: 'Download', hidden: true, onclick: () => download(r) }); r.drop = make('button', { className: 'x', textContent: '✕', ariaLabel: `Remove ${r.file.name}`, onclick: () => { rows = rows.filter(x => x !== r); r.el.remove(); refresh(); $(rows.length ? 'go' : 'file').focus(); } });
  r.bar = make('div', { className: 'sb-progress', hidden: true }, make('i')); r.el = make('li', {}, make('div', { className: 'name' }, make('strong', { textContent: r.file.name }), r.info), make('label', { className: 'to' }, make('span', { textContent: 'to' }), pick), r.get, r.drop, r.bar); r.info.textContent = formatBytes(r.file.size); $('list').append(r.el); return r;
}
function choose(r, to) { r.to = to; r.pick.value = to; r.state = 'ready'; r.result = null; r.info.textContent = formatBytes(r.file.size); r.info.classList.remove('bad'); r.get.hidden = true; }
function refresh() {
  const wait = rows.filter(r => r.state !== 'done'), done = rows.filter(r => r.state === 'done'); setEmpty(!rows.length); $('go').hidden = running || (rows.length > 0 && !wait.length); $('more').hidden = running; const again = wait.length > 0 && wait.every(r => r.state === 'failed'); $('go').classList.toggle('sb-secondary', again && done.length > 0); $('go').textContent = again ? 'Try again' : wait.length < 2 ? 'Convert' : `Convert ${wait.length} files`; $('stop').hidden = !running;
  $('all').hidden = running || done.flatMap(r => r.result.files).length < 2; $('all').classList.toggle('sb-secondary', wait.length > 0 && !again); $('clear').hidden = running; $('gif').hidden = !rows.some(r => r.kind === 'video' && r.to === 'gif'); $('quality').disabled = running;
  for (const r of rows) { r.pick.disabled = r.drop.disabled = running; r.bar.hidden = r.state !== 'busy'; }
}
const options = () => ({ quality: $('quality').value, gifStart: +$('gifStart').value || 0, gifLength: Math.min(30, Math.max(0.2, +$('gifLength').value || 6)), gifWidth: +$('gifWidth').value });

async function go() {
  const jobs = rows.filter(r => r.state !== 'done'); if (running || !jobs.length) return; running = true; stop = false; say(''); refresh(); $('stop').focus(); const opts = options(); let ok = 0;
  for (const [i, r] of jobs.entries()) {
    if (stop) break; r.state = 'busy'; r.info.classList.remove('bad'); r.info.textContent = 'Converting…'; const fill = r.bar.firstElementChild; fill.style.width = '0'; refresh(); await new Promise(x => setTimeout(x));
    const progress = p => { fill.style.width = p * 100 + '%'; document.title = `${Math.round((i + p) / jobs.length * 100)}% · File Converter`; };
    try { r.result = await convert(r.file, r.kind, r.to, opts, { progress, stopped: () => stop }); r.state = 'done'; ok++; const size = r.result.files.reduce((n, f) => n + f.blob.size, 0), n = r.result.files.length; r.info.textContent = [`Done: ${n > 1 ? n + ' files, ' : ''}${formatBytes(size)}.`, ...r.result.notes].join(' '); r.get.hidden = false; }
    catch (e) { r.state = e instanceof Stopped ? 'ready' : 'failed'; if (!(e instanceof Stopped)) console.warn(e); r.info.classList.toggle('bad', r.state === 'failed'); r.info.textContent = e instanceof Stopped ? formatBytes(r.file.size) : e instanceof Friendly ? e.message : 'This file could not be converted. It may be damaged, or too large for this device.'; }
  }
  running = false; document.title = TITLE; say(stop ? 'Stopped.' : jobs.length > 1 ? `${ok} of ${jobs.length} files converted.` : ''); refresh(); (jobs.length === 1 && ok ? jobs[0].get : ok > 1 ? $('all') : $('clear')).focus();
}
function save(blob, name) { const a = make('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function pack(files, name) { const names = uniqueNames(files.map(f => f.name)); try { save(await makeZip(files.map((f, i) => ({ name: names[i], data: f.blob }))), name); } catch (e) { console.warn(e); say('These files are too large for one zip. Download them one by one.'); } }
function download(r) { const f = r.result.files; if (f.length === 1) save(f[0].blob, f[0].name); else pack(f, r.file.name.replace(/\.[^.]*$/, '') + `-${r.to}.zip`); }

function wire() {
  const ask = (accept = '') => { $('file').accept = accept; $('file').click(); $('file').accept = accept; };
  // Before there are files: what every kind can become. Pressing one remembers it and asks for the files.
  for (const [kind, name, accept] of KINDS) $('kinds').append(make('div', {}, make('strong', { textContent: `${name} to` }), make('span', {}, ...targets('', kind).map(to => make('button', { type: 'button', textContent: SHORT[to] ?? to.toUpperCase(), ariaLabel: `${name} to ${LABELS[to]}`, onclick: () => { lastChoice[kind] = to; ask(accept); } })))));
  askFirst($('work'), () => ask()); $('more').onclick = () => ask(); refresh();
  $('file').onchange = e => { add([...e.target.files]); e.target.value = ''; }; $('go').onclick = go; $('stop').onclick = () => { stop = true; }; $('all').onclick = () => pack(rows.filter(r => r.state === 'done').flatMap(r => r.result.files), 'converted-files.zip');
  $('clear').onclick = () => { rows = []; $('list').replaceChildren(); say(''); refresh(); $('file').focus(); };
  const again = test => { for (const r of rows) if (r.state === 'done' && test(r)) choose(r, r.to); refresh(); }; $('quality').onchange = () => again(() => true); for (const id of ['gifStart', 'gifLength', 'gifWidth']) $(id).onchange = () => again(r => r.kind === 'video' && r.to === 'gif');
  const drop = $('drop'); addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('sb-over'); }); addEventListener('dragleave', () => drop.classList.remove('sb-over')); addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('sb-over'); add([...e.dataTransfer.files]); }); addEventListener('beforeunload', e => { if (running) e.preventDefault(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; });   // shown once everything is saved
  }
}
if (typeof document !== 'undefined') wire();
