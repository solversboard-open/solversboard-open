// The page: text box, keys, words that fit, kept texts, settings.
import { LANGS, MARKS, SIGNS } from './langs.js';
import { clean, langOf, board, upper, keyAt, before, stampOn, turns, nextLetter, uniform, simple, learned, wordAt, suggest, count, bare, CHANGERS } from './logic.js';
import { Records, newId } from './records.js';
import { $, make, button, option, choices, picked, joined, showNumber as N, showDay, isoDay, fileName, page } from './desk.js';
import { t } from './words.js';

const { say, give, copyOut, work, row, many, ask, tabs, offline } = page(t), db = new Records('sb-open-language-keyboard', clean, () => view.render()), box = $('text');
const Me = () => db.get('me') ?? clean({ id: 'me', type: 'me' }), known = id => db.get('w-' + id)?.list ?? [];
let me = Me(), lang = langOf(me.lang), shift = 0, trail = [], wait = 0, group = 'money', taught = '', fresh = false;     // fresh: typed but not yet saved
const saveMe = more => { me = clean({ ...me, ...more }); return db.change([me], []); };

/* ---------- writing ---------- */
function mark() { const now = { v: box.value, a: box.selectionStart, b: box.selectionEnd }; if (trail.at(-1)?.v !== now.v) trail.push(now); if (trail.length > 200) trail.shift(); $('undo').disabled = !trail.length; }
/** Puts something in the place from … to and sets the cursor behind it. */
function put(s, from = box.selectionStart, to = box.selectionEnd) { mark(); box.setRangeText(s, from, to, 'end'); changed(); }
function changed() { clearTimeout(wait); wait = setTimeout(keep, 400); fresh = true; around(); }
const keep = async () => { clearTimeout(wait); if (box.value !== me.text) await saveMe({ text: box.value }); fresh = box.value !== me.text; };
addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
/** Everything that depends on the text and the cursor. */
function around() {
  const at = box.selectionStart, [from, letter] = before(box.value, at), list = turns(letter, lang), typed = wordAt(box.value, at), n = count(box.value); box.dir = box.value.trim() ? 'auto' : lang.rtl ? 'rtl' : 'ltr';
  fill('change', list.length ? list.map(c => key(c, () => put(c, from, at), { ariaPressed: String(c === letter.normalize('NFC')) })) : []);
  fill('fit', suggest(known(lang.id), typed[1]).map(w => button(w, () => put(w + (/^\s/.test(box.value.slice(at)) ? '' : ' '), typed[0], at), { className: 'mini fit', lang: lang.id })));
  $('counts').textContent = t('counts', { n: N(n.signs), m: N(n.words) }); $('undo').disabled = !trail.length;
}
function fill(id, kids) { $(id).replaceChildren(...kids); $(id + '-box').classList.toggle('none', !kids.length); }
const key = (word, onclick, more = {}) => button(word, onclick, { className: 'key', lang: lang.id, ...more });
const big = c => (shift ? upper(c, lang) : c);
function type(c) { put(c); if (shift === 1) setShift(0); }
function setShift(n) { shift = n; $('shift').ariaPressed = String(!!n); $('shift').textContent = t(n === 2 ? 'shiftLock' : n ? 'shiftOnce' : 'shift'); for (const b of document.querySelectorAll('#keys .key[data-c]')) b.textContent = big(b.dataset.c); }
function stamp(sign) { const at = box.selectionStart, [from, c] = before(box.value, at), next = c && stampOn(c, sign, lang); if (next && next !== c) put(next, from, at); }
function wipe() { const { selectionStart: a, selectionEnd: b } = box; if (a !== b) return put('', a, b); if (a) put('', before(box.value, a)[0], a); return undefined; }

/** The board of the language. */
function drawKeys() {
  const b = board(lang), parts = [], letter = ([c]) => { const x = key(big(c), () => type(big(x.dataset.c))); x.dataset.c = c; return x; }, part = (word, kids, more = {}) => kids.length && parts.push(make('div', { className: 'part', role: 'group', ariaLabel: t(word) }, make('h3', { textContent: t(word) }), make('div', { className: 'keys', ...more }, ...kids)));
  const rtl = { dir: lang.rtl ? 'rtl' : 'ltr' };
  if (b.rows.length && lang.rows) { const lines = [b.first, ...b.rows].filter(l => l.length); parts.push(make('div', { className: 'part', role: 'group', ariaLabel: t('alphabet') }, make('h3', { textContent: t('alphabet') }), ...lines.map((l, i) => make('div', { className: 'line' + (b.first.length && !i ? ' alone' : '') }, ...l.map(letter))))); }
  else part('alphabet', b.rows.flat().map(letter), rtl);
  part('alphabet', b.families.map(c => key(c, () => type(c)))); part('extra', b.extra.map(letter), rtl);
  part('signs', b.signs.map(c => key('◌' + c, () => type(c))), rtl);
  part('marks', b.marks.map(([k, c]) => key('◌' + c, () => stamp(c), { ariaLabel: t('m_' + k), title: t('m_' + k) })));
  part('digits', b.digits.map(c => key(c, () => type(c)))); $('board').replaceChildren(...parts); $('shift').hidden = !b.caps; $('half').hidden = !b.joiner; setShift(b.caps ? shift : 0);
  const list = lang.keys.split(' '), base = list.map(c => bare(c)).find(c => /^[a-z]$/.test(c) && list.filter(x => bare(x) === c).length > 1) ?? list.map(c => bare(c)).find(c => /^[a-z]$/.test(c)); $('tip').textContent = lang.rows && me.keys ? t('type2') : me.changer && base && !lang.rows ? t('type1', { key: me.changer, row: turns(base, lang).slice(0, 5).join(' ') }) : ''; $('tip').hidden = !$('tip').textContent;
  $('allmarks').replaceChildren(...Object.entries(MARKS).map(([k, c]) => key('◌' + c, () => stamp(c), { ariaLabel: t('m_' + k), title: t('m_' + k) }))); $('own').replaceChildren(...me.own.map(s => key(s, () => put(s), { className: 'key wide' }))); $('own-none').hidden = !!me.own.length;
}
function drawSigns() {
  const f = $('s-find').value.trim().toLowerCase(), list = f ? Object.values(SIGNS).flat().filter(([c, w], i, l) => (c === f || w.split(' ').some(x => x.startsWith(f))) && l.findIndex(x => x[0] === c) === i) : SIGNS[group];
  for (const b of $('s-groups').children) b.ariaPressed = String(!f && b.dataset.v === group); $('s-list').replaceChildren(...(list.length ? list.map(([c, w]) => key(/\p{M}/u.test(c) ? '◌' + c : c, () => put(c), { title: w, ariaLabel: `${c} ${w}` })) : [make('p', { className: 'hint', textContent: t('noSign') })]));
}
$('s-groups').replaceChildren(...Object.keys(SIGNS).map(k => { const b = button(t('g_' + k), () => { group = k; $('s-find').value = ''; drawSigns(); }); b.dataset.v = k; return b; })); $('s-find').oninput = drawSigns;

box.addEventListener('beforeinput', e => { if (!e.isComposing) mark(); }); box.oninput = changed; for (const e of ['keyup', 'click', 'select']) box.addEventListener(e, () => around());
box.onkeydown = e => {
  if (e.isComposing || e.metaKey || e.altKey) return; if (e.ctrlKey) { if (e.key.toLowerCase() === 'z' && !e.shiftKey && trail.length) { e.preventDefault(); undo(); } return; }
  if (me.changer && (e.key === me.changer || (e.key === 'Dead' && me.changer === '`' && e.code === 'Backquote')) && !(lang.rows && me.keys)) { const n = nextLetter(box.value, box.selectionStart, lang); if (n) { e.preventDefault(); put(n.letter, n.from, box.selectionStart); } return; }
  if (me.keys && lang.rows) { const c = keyAt(lang, e.code, /^\p{L}$/u.test(e.key) ? e.key !== e.key.toLowerCase() : e.shiftKey); if (c) { e.preventDefault(); put(c); } }
};
// Keys on the page must not take the cursor out of the text box, so that a phone keeps its keyboard and place.
$('keys').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); }); $('keys').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
function undo() { const was = trail.pop(); if (!was) return; box.value = was.v; box.setSelectionRange(was.a, was.b); changed(); }
$('undo').onclick = undo; $('shift').onclick = () => setShift((shift + 1) % 3); $('space').onclick = () => put(' '); $('enter').onclick = () => put('\n'); $('half').onclick = () => put('\u200c'); $('back').onclick = wipe;

/** Remembers the words of a text that is finished: copied, sent or kept. */
async function teach(text = box.value, id = lang.id) { if (!me.learn || text === taught) return; taught = text; const { list } = learned(known(id), text); if (list.length) await db.change([{ type: 'words', lang: id, id: 'w-' + id, list }], []); around(); }
const some = () => { if (box.value.trim()) return box.value; say(t('nothingYet')); return ''; };
$('copy').onclick = async () => { const s = some(); if (s) { await copyOut(s); await teach(); } };
$('share').hidden = !navigator.share; $('share').onclick = () => work(async () => { const s = some(); if (s) { await navigator.share({ text: s }); await teach(); } });
$('keep').onclick = async () => { const s = some(); if (!s) return; const id = newId(), was = await db.change([{ type: 'text', id, text: s, lang: lang.id, at: Date.now() }], []); await teach(); say(t('kept'), async () => { await db.undo(was); }); };
$('clear').onclick = () => { if (!box.value) return; put('', 0, box.value.length); say(t('cleared'), undo); };
$('file').onclick = () => { const s = some(); if (s) give(`${fileName(s.split('\n')[0].slice(0, 40), 'text')}.txt`, new Blob([s], { type: 'text/plain;charset=utf-8' })); };
const whole = make2 => () => { const s = some(); if (!s) return; const next = make2(s); if (next === s) { say(t('same')); return; } put(next, 0, s.length); say(t('done'), undo); };
$('plain').onclick = whole(simple); $('same').onclick = whole(s => uniform(s, lang)); $('up').onclick = whole(s => (lang.id === 'tr' ? s.toLocaleUpperCase('tr') : [...s.normalize('NFC')].map(c => upper(c, lang)).join('')).normalize('NFC')); $('low').onclick = whole(s => (lang.id === 'tr' ? s.toLocaleLowerCase('tr') : s.toLowerCase()).normalize('NFC'));
$('own-edit').onclick = () => ask({ title: t('own'), fields: [{ k: 'own', label: 'own', type: 'area', rows: 8, value: me.own.join('\n'), hint: 'ownHint' }], save: async v => { await saveMe({ own: v.own.split('\n').map(s => s.trim()).filter(Boolean) }); drawKeys(); } });

/* ---------- languages ---------- */
const nameOf = l => (l.own && l.own !== l.name ? `${l.name} (${l.own})` : l.name);
function drawLangs() { const set = (word, l) => make('optgroup', { label: t(word) }, ...l.map(x => option(x.id, nameOf(x)))), last = me.last.map(langOf), sort = l => [...l].sort((a, b) => a.name.localeCompare(b.name)); $('lang').replaceChildren(...(last.length > 1 ? [set('used', last)] : []), ...['africa', 'europe', 'other', 'script'].map(k => set('at_' + k, sort(LANGS.filter(l => l.at === k))))); $('lang').value = lang.id; $('w-lang').replaceChildren(...sort(LANGS).map(l => option(l.id, nameOf(l)))); $('w-lang').value = lang.id; }
async function toLang(id) { lang = langOf(id); await saveMe({ lang: id, last: [id, ...me.last.filter(x => x !== id)] }); drawLangs(); drawKeys(); around(); }
$('lang').onchange = e => toLang(e.target.value);
function writeTab() { me = Me(); drawLangs(); drawKeys(); drawSigns(); if (!fresh && document.activeElement !== box && box.value !== me.text) box.value = me.text; box.className = 'z-' + me.large; around(); }

/* ---------- kept texts and words ---------- */
const again = async (records, drops, word) => { const was = await db.change(records, drops); mineTab(); say(t(word), async () => { await db.undo(was); mineTab(); }); };
function openText(x) { put(x.text, 0, box.value.length); view.go('write'); if (x.lang !== lang.id) toLang(x.lang); box.focus(); }
function mineTab() {
  many($('t-list'), db.of('text').sort((a, b) => b.at - a.at), x => row(x.text.trim().slice(0, 90), joined(langOf(x.lang).name, showDay(isoDay(new Date(x.at)))), () => openText(x), { after: [button(t('copy'), () => copyOut(x.text)), button(t('remove'), () => again([], [x.id], 'gone'))] }), 'textsNone', 20);
  const id = $('w-lang').value || lang.id, list = known(id), f = bare($('w-find').value.trim()).toLowerCase(), some = list.filter(([w]) => bare(w).toLowerCase().includes(f)); $('w-count').textContent = list.length ? t('wordsN', { n: N(list.length) }) : ''; $('w-out').disabled = $('w-forget').disabled = !list.length;
  many($('w-list'), some, ([w, n]) => row(w, t('times', { n: N(n) }), null, { after: [button('✕', () => again([{ type: 'words', id: 'w-' + id, lang: id, list: list.filter(x => x[0] !== w) }], [], 'gone'), { className: 'mini icon', ariaLabel: `${t('remove')}: ${w}` })] }), 'wordsNone', 40);
}
$('w-lang').onchange = $('w-find').oninput = mineTab;
async function addWords(text) { const id = $('w-lang').value, { list, fresh: n } = learned(known(id), text); const was = await db.change([{ type: 'words', id: 'w-' + id, lang: id, list }], []); mineTab(); say(t('wordsAdded', { n: N(n) }), async () => { await db.undo(was); mineTab(); }); }
$('w-add').onclick = () => ask({ title: t('addWords'), fields: [{ k: 'text', label: 'words', type: 'area', rows: 8, hint: 'addHint' }], save: v => { if (v.text.trim()) addWords(v.text); } });
picked('w-open', files => work(async () => addWords((await Promise.all(files.map(f => f.text()))).join('\n')))); $('w-out').onclick = () => { const id = $('w-lang').value; give(`${fileName(langOf(id).name)}.txt`, new Blob([known(id).map(x => x[0]).join('\n')], { type: 'text/plain;charset=utf-8' })); }; $('w-forget').onclick = () => again([], ['w-' + $('w-lang').value], 'gone');

/* ---------- settings ---------- */
const CH = { '`': 'c_back', '\\': 'c_slash', '#': 'c_hash', '~': 'c_tilde', '': 'c_none' };
function helpTab() { choices($('large'), ['s', 'm', 'l', 'x'].map(k => [k, t('z_' + k)]), me.large); choices($('changer'), CHANGERS.map(k => [k, t(CH[k])]), me.changer); $('large').value = me.large; $('changer').value = me.changer; $('map').checked = me.keys; $('learn').checked = me.learn; }
$('large').onchange = e => saveMe({ large: e.target.value }); $('changer').onchange = e => saveMe({ changer: e.target.value }); $('map').onchange = e => saveMe({ keys: e.target.checked }); $('learn').onchange = e => saveMe({ learn: e.target.checked });
$('b-save').onclick = () => { keep(); give(`language-keyboard-${isoDay(new Date())}.json`, new Blob([JSON.stringify({ app: 'language-keyboard', version: 1, records: [...db.map.values()] })], { type: 'application/json' })); };
picked('b-open', ([f]) => work(async () => { let x = null; try { x = JSON.parse(await f.text()); } catch { /* said below */ } if (x?.app !== 'language-keyboard' || !Array.isArray(x.records)) { say(t('notBackup')); return; }
  const list = x.records.map(clean), now = me, joinedWords = list.filter(r => r.type === 'words').map(r => ({ ...r, list: [...new Map([...r.list, ...known(r.lang)]).entries()] })), back = list.find(r => r.type === 'me'); await db.change([...list.filter(r => r.type === 'text' && r.id), ...joinedWords, ...(back ? [clean({ ...now, own: [...new Set([...now.own, ...back.own])], text: now.text || back.text, lang: now.text ? now.lang : back.lang, last: [...new Set([...now.last, ...back.last])] })] : [])], []); me = Me(); lang = langOf(me.lang); box.value = me.text; view.render(); say(t('backupIn')); }));

const view = tabs({ write: writeTab, mine: mineTab, help: helpTab }, {});
db.open().then(() => { me = Me(); lang = langOf(me.lang); box.value = me.text; $('full').hidden = !db.failed; $('full').textContent = db.failed ? t(db.failed) : ''; view.render(); document.body.dataset.ready = '1'; offline(); });
