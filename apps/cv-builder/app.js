import { SECTIONS, entry, section, newCv, headingOf, filled, cvHas, letterHas, worthSaving, cvBlocks, letterBlocks, cvText, compare, readBackup, copyCv, fileName, example } from './logic.js';
import { openFonts } from './paper.js';
import { lay } from './layout.js';
import { writeDocx } from './docs.js';
import { Keep } from './keep.js';
import { t } from './words.js';

const $ = id => document.getElementById(id), locale = navigator.language || 'en';
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); $('word').ariaLabel = t('wordLong');
const dateText = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return m ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', calendar: 'gregory' }).format(new Date(Date.UTC(+m[1], m[2] - 1, +m[3]))) : ''; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const home = () => (/-(US|CA|MX|PH)$/i.test(locale) && !/^(Africa|Europe)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '') ? 'letter' : 'a4');

/* ---------- saving ---------- */
const keep = new Keep('sb-open-cv-builder', () => { const theirs = keep.docs.find(d => d.id === doc.id); if (theirs && theirs.changed > doc.changed && !saving) { doc = structuredClone(theirs); show(); say(t('other')); } else list(); });
const latest = () => [...keep.docs].sort((a, b) => b.changed - a.changed)[0];
let doc = structuredClone(latest() ?? newCv(home())), tab = 'cv', saving = 0;
const told = ok => { $('full').hidden = ok; }, later = () => { clearTimeout(saving); saving = setTimeout(flush, 400); };
function flush() { if (!saving) return; clearTimeout(saving); saving = 0; doc.changed = Date.now(); if (worthSaving(doc) || keep.docs.some(d => d.id === doc.id)) told(keep.put(doc)); list(); }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
const changed = () => { later(); draw(); };

let hide = 0;
function say(text, undo) { const box = $('toast'); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo; box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 4500); }

/* ---------- plain fields ---------- */
const FIELDS = { name: 'name', headline: 'headline', email: 'email', phone: 'phone', place: 'place', links: 'links', summary: 'summary', advert: 'advert', label: 'label', design: 'design', color: 'color', size: 'size', 'paper-size': 'paper', 'l-role': 'role', 'l-company': 'company', 'l-person': 'person', 'l-date': 'date', 'l-address': 'address', 'l-body': 'body', 'l-bye': 'bye' }, target = id => (id.startsWith('l-') ? doc.letter : doc);
for (const [id, key] of Object.entries(FIELDS)) $(id).addEventListener('input', () => { target(id)[key] = $(id).value; if (id === 'advert') match(); if (id === 'l-body') letterHints(); changed(); });
const letterHints = () => { $('brackets').hidden = !/\[[^\]\n]+\]/.test(doc.letter.body); $('starter-box').hidden = !!doc.letter.body.trim(); };
$('starter').onclick = () => { doc.letter.body = $('l-body').value = t('outline'); letterHints(); $('l-body').focus(); changed(); };
$('l-bye').placeholder = t('pBye');

/* ---------- sections ---------- */
function field(box, key, name, { area, hint, place } = {}) {
  const el = make(area ? 'textarea' : 'input', { value: box[key], autocomplete: 'off', placeholder: place ?? '' }); if (area) el.rows = area; else el.type = 'text'; el.dataset.key = key; el.addEventListener('input', () => { box[key] = el.value; changed(); });
  return make('label', { className: 'sb-field' }, make('span', { textContent: name }), el, ...(hint ? [make('span', { className: 'hint', textContent: hint })] : []));
}
const icon = (key, sign, onclick, off = false) => make('button', { type: 'button', className: 'mini icon', textContent: sign, ariaLabel: t(key), title: t(key), disabled: off, onclick });
const move = (all, i, by) => all.splice(i + by, 0, ...all.splice(i, 1));
function entryBox(s, e, i, again) {
  const kind = s.type === 'education' ? 'Edu' : s.type === 'experience' ? '' : 'Pro', go = (by, key) => { move(s.items, i, by); again(); const b = document.querySelector(`[data-id="${s.id}"]`).querySelectorAll('.entry')[i + by].querySelector(`[data-go=${key}]`); (b.disabled ? b.parentElement.querySelector('button:enabled') : b).focus(); changed(); };
  const up = icon('up', '↑', () => go(-1, 'up'), !i), down = icon('down', '↓', () => go(1, 'down'), i === s.items.length - 1); up.dataset.go = 'up'; down.dataset.go = 'down';
  const off = make('button', { type: 'button', className: 'mini', textContent: t('removeEntry'), ariaLabel: `${t('removeEntry')}: ${e.title || e.org || t('newItem')}`, onclick: () => { const here = doc; s.items.splice(i, 1); again(); changed(); document.querySelector(`[data-id="${s.id}"] .add`).focus(); if (Object.values(e).some(v => v.trim())) say(t('removed', { n: e.title || e.org || t('newItem') }), () => { if (doc !== here) return; s.items.splice(i, 0, e); again(); changed(); }); } });
  return make('div', { className: 'entry' }, make('div', { className: 'pair' }, field(e, 'title', t('title' + kind)), field(e, 'org', t('org' + kind))), make('div', { className: 'pair three' }, field(e, 'where', t('where')), field(e, 'from', t('from'), { place: t('dateHint') }), field(e, 'to', t('to'), { place: t('nowHint') })), field(e, 'text', t(kind === 'Edu' ? 'textEdu' : 'text'), { area: kind === 'Edu' ? 2 : 4, hint: kind === 'Edu' ? '' : t('textHint') }), make('div', { className: 'tools' }, up, down, off));
}
const openSet = new Set();
function sectionBox(s, i) {
  const name = make('span', { textContent: headingOf(s) }), box = make('details', { className: 'sb-card sec' + (s.hidden ? ' off' : ''), open: openSet.has(s.id) }); box.dataset.id = s.id; box.addEventListener('toggle', () => { if (box.open) openSet.add(s.id); else openSet.delete(s.id); }); const body = make('div', { className: 'stack' });
  if (s.items) { const rows = make('div'), again = () => rows.replaceChildren(...s.items.map((e, k) => entryBox(s, e, k, again))); again(); body.append(rows, make('div', {}, make('button', { type: 'button', className: 'sb-btn sb-secondary add', textContent: t('addEntry'), onclick: () => { s.items.push(entry()); again(); rows.lastElementChild.querySelector('input').focus(); changed(); } }))); }
  else { const free = SECTIONS[s.type] === 'text'; body.append(field(s, 'text', t(free ? 'free' : 'lines'), { area: 4, hint: t(free ? 'freeHint' : { skills: 'linesHint', languages: 'langHint' }[s.type] ?? 'plainHint') })); }
  const title = field(s, 'title', t('heading'), { place: t(s.type) }); title.querySelector('input').addEventListener('input', () => { name.textContent = headingOf(s); });
  const check = make('input', { type: 'checkbox', checked: s.hidden, onchange: () => { s.hidden = check.checked; box.classList.toggle('off', s.hidden); changed(); } }), go = by => { move(doc.sections, i, by); sections(); const b = $('sections').children[i + by].querySelectorAll('.sec>.stack>.tools button'); (b[by < 0 ? 0 : 1].disabled ? b[by < 0 ? 1 : 0] : b[by < 0 ? 0 : 1]).focus(); changed(); };
  const off = make('button', { type: 'button', className: 'mini', textContent: t('removeSection'), ariaLabel: `${t('removeSection')}: ${headingOf(s)}`, onclick: () => { const here = doc; doc.sections.splice(i, 1); sections(); changed(); $('add-section').focus(); if (filled(s)) say(t('removed', { n: headingOf(s) }), () => { if (doc !== here) return; doc.sections.splice(i, 0, s); sections(); changed(); }); } });
  body.append(title, make('label', { className: 'check' }, check, make('span', { textContent: t('hidden') })), make('div', { className: 'tools' }, icon('up', '↑', () => go(-1), !i), icon('down', '↓', () => go(1), i === doc.sections.length - 1), off)); box.append(make('summary', {}, name), body); return box;
}
const sections = () => $('sections').replaceChildren(...doc.sections.map(sectionBox));
$('add-section').append(make('option', { value: '', textContent: '+' }), ...Object.keys(SECTIONS).map(k => make('option', { value: k, textContent: t(k) })));
$('add-section').onchange = () => { const k = $('add-section').value; if (!k) return; const s = section(k); $('add-section').value = ''; doc.sections.push(s); openSet.add(s.id); sections(); $('sections').lastElementChild.querySelector('input,textarea').focus(); changed(); };

/* ---------- photo ---------- */
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let photo = null, photoOf = '';
async function showPhoto() {
  const src = doc.photo; $('photo-now').hidden = $('photo-off').hidden = !src; if (src) $('photo-now').src = src; if (src === photoOf) return; photoOf = src; photo = null;
  if (src) try { const i = await loadImage(src); if (photoOf !== src) return; const c = make('canvas', { width: 300, height: 300 }), x = c.getContext('2d', { willReadFrequently: true }); x.beginPath(); x.arc(150, 150, 150, 0, 7); x.clip(); x.drawImage(i, 0, 0, 300, 300); photo = c; } catch { /* a damaged photo is left out */ } draw();
}
$('photo').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; const url = URL.createObjectURL(file), here = doc; $('photo-bad').hidden = true;
  try { const i = await loadImage(url), w = i.naturalWidth || 300, h = i.naturalHeight || 300, s = Math.min(w, h), c = make('canvas', { width: 300, height: 300 }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 300); x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - s) / 2, (h - s) * 0.2, s, s, 0, 0, 300, 300); if (doc !== here) return; doc.photo = c.toDataURL('image/jpeg', 0.88); showPhoto(); changed(); } catch { $('photo-bad').hidden = false; } finally { URL.revokeObjectURL(url); }
};
$('photo-off').onclick = () => { doc.photo = ''; showPhoto(); changed(); $('photo').focus(); };

/* ---------- matching a job advert ---------- */
function match() {
  const box = $('match'); if (!doc.advert.trim() || !cvHas(doc)) { box.replaceChildren(make('p', { className: 'sb-muted', textContent: t(cvHas(doc) ? 'noWords' : 'needCv') })); return; }
  const r = compare(cvText(doc), doc.advert), all = r.found.length + r.missing.length, part = (key, words, ok) => (words.length ? [make('h3', { textContent: t(key) }), make('ul', { className: 'words' + (ok ? ' ok' : '') }, ...words.map(w => make('li', { textContent: w })))] : []);
  box.replaceChildren(...(all ? [make('p', { textContent: r.missing.length ? t('result', { n: r.found.length, all }) : t('allFound') }), ...part('missing', r.missing), ...part('found', r.found, true)] : [make('p', { className: 'sb-muted', textContent: t('noWords') })]));
}

/* ---------- preview and files ---------- */
let fonts = null, page = 0, waiting = 0; const kind = () => (tab === 'letter' ? 'letter' : 'cv'), ready = () => (tab === 'letter' ? letterHas(doc) : cvHas(doc));
function draw() { if (!waiting) waiting = requestAnimationFrame(() => { waiting = 0; paint(); }); }
const paperOf = d => lay(d, fonts, { photo: d === doc ? photo : null, kind: kind(), dateText: dateText(d.letter.date) });
function paint() {
  if (!fonts || tab === 'check') return; const real = ready(), r = paperOf(real ? doc : example(doc)), p = r.paper; page = Math.min(page, p.pages.length - 1); $('example').hidden = real; $('download').disabled = $('word').disabled = $('share').disabled = !real; $('no-fit').hidden = r.fits || !real;
  const c = $('paper'), k = Math.min(2, devicePixelRatio || 1) * Math.max(320, Math.min(640, c.parentElement.clientWidth - 40)) / p.w; c.width = Math.round(p.w * k); c.height = Math.round(p.h * k); c.style.opacity = real ? 1 : 0.55; p.draw(c.getContext('2d'), page, k);
  const n = p.pages.length, count = !real ? '' : n === 1 ? t('onePage') : t('pages', { n }); if ($('count').textContent !== count) $('count').textContent = count; c.setAttribute('aria-label', `${t('preview')}: ${t(kind())}. ${real ? count : t('example')}`); $('pages').hidden = n < 2; $('page-no').textContent = t('page', { n: page + 1, all: n }); $('prev').disabled = !page; $('forward').disabled = page === n - 1;
}
$('prev').onclick = () => { page--; draw(); }; $('forward').onclick = () => { page++; draw(); }; addEventListener('resize', draw);
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'); $('see').onclick = () => $('preview-box').scrollIntoView({ behavior: calm() });
const pdf = async () => new File([await paperOf(doc).paper.pdf({ title: [doc.name.trim(), t(kind())].filter(Boolean).join(' - '), lang: 'en' })], fileName(doc, kind(), 'pdf'), { type: 'application/pdf' });
const word = async () => { const b = await writeDocx(kind() === 'letter' ? letterBlocks(doc, dateText(doc.letter.date)) : cvBlocks(doc), { letter: doc.paper === 'letter', margin: 1000, tight: true }); return new File([b], fileName(doc, kind(), 'docx'), { type: b.type }); };
const send = file => { const url = URL.createObjectURL(file); make('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
const give = (id, build) => { $(id).onclick = async () => { $(id).disabled = true; try { const f = await build(); send(f); flush(); say(t('done', { n: f.name })); } catch (e) { console.error(e); say(t('failed')); } finally { $(id).disabled = !ready(); } }; }; give('download', pdf); give('word', word);
try { $('share').hidden = !navigator.canShare?.({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] }); } catch { /* sharing is not available */ }
$('share').onclick = async () => { try { await navigator.share({ files: [await pdf()] }); } catch (e) { if (e.name !== 'AbortError') say(t('failed')); } };

/* ---------- tabs, saved CVs, backup ---------- */
$('tabs').append(...['cv', 'letter', 'check'].map(k => { const b = make('button', { type: 'button', className: 'chip', textContent: t(k), onclick: () => { tab = k; page = 0; if (k === 'letter' && !letterHas(doc) && !doc.letter.date) doc.letter.date = $('l-date').value = today(); tabs(); } }); b.dataset.tab = k; return b; }));
function tabs() { for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab); for (const k of ['cv', 'letter', 'check']) $('panel-' + k).hidden = k !== tab; $('look-box').hidden = $('preview-box').hidden = $('bar').hidden = tab === 'check'; if (tab === 'check') match(); draw(); }
function show() { for (const [id, key] of Object.entries(FIELDS)) $(id).value = target(id)[key]; if (!openSet.size && doc.sections[0]) openSet.add(doc.sections[0].id); sections(); letterHints(); showPhoto(); page = 0; tabs(); list(); }
const open = d => { flush(); doc = structuredClone(d); openSet.clear(); show(); scrollTo({ top: 0, behavior: calm() }); };
$('fresh').onclick = () => { open(newCv(doc.paper)); tab = 'cv'; tabs(); $('name').focus({ preventScroll: true }); };
function list() {
  const all = [...keep.docs].sort((a, b) => b.changed - a.changed); $('none').hidden = all.length > 0;
  $('list').replaceChildren(...all.map(d => {
    const n = d.label.trim() || [d.name.trim(), d.headline.trim()].filter(Boolean).join(', ') || t('noName'), btn = (key, onclick) => make('button', { type: 'button', className: 'mini', textContent: t(key), ariaLabel: `${t(key)}: ${n}`, onclick }), li = make('li', {}, make('div', { className: 'what' }, make('strong', { textContent: n }), make('div', { className: 'sb-muted', textContent: new Date(d.changed).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) })));
    li.append(d.id === doc.id ? make('span', { className: 'tag', textContent: t('now') }) : btn('open', () => open(d)), btn('copy', () => { flush(); const c = copyCv(keep.docs.find(x => x.id === d.id) ?? d); told(keep.put(c)); open(c); tab = 'cv'; tabs(); say(t('copied')); }));
    li.append(btn('remove', () => { flush(); const gone = keep.docs.find(x => x.id === d.id) ?? d; keep.drop(d.id); if (doc.id === d.id) { doc = structuredClone(latest() ?? newCv(d.paper)); openSet.clear(); show(); } else list(); $('fresh').focus(); say(t('removed', { n }), () => { told(keep.put(gone)); list(); }); })); return li;
  }));
}
$('backup').onclick = () => { flush(); send(new File([JSON.stringify({ app: 'cv-builder', version: 1, docs: keep.docs })], `cv-backup-${today()}.json`, { type: 'application/json' })); };
$('restore').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; flush(); let extra = null; try { extra = readBackup(JSON.parse(await file.text())); } catch { /* not a backup */ } if (!extra) { say(t('restoreBad')); return; }
  const n = keep.merge(extra); told(!keep.failed); const mine = keep.docs.find(d => d.id === doc.id); if (mine) doc = structuredClone(mine); else if (!worthSaving(doc) && latest()) doc = structuredClone(latest()); show(); say(t('restored', { n }));
};

show();
openFonts(SB_FONT).then(f => { fonts = f; draw(); }, e => { console.error(e); say(t('failed')); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
