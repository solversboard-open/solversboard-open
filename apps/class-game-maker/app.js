// The page: playing, lists, words, settings.
import { peek } from './peek.js';
import { GAMES, MOST, clean, cleanItem, fits, readList, readRows, addAll } from './logic.js';
import { play, LOOK, WORDS } from './play.js';
import { dataOf, pupilFile } from './page.js';
import { LISTS } from './starters.js';
import { readXlsx, parseCsv } from './sheets.js';
import { makeZip, openZip } from './zip.js';
import { Records, newId } from './records.js';
import { photos } from './photos.js';
import { $, make, showNumber as N, today, joined, button, fileName, bytesOf, page, picked } from './desk.js';
import { t } from './words.js';

const { say, give, work, row, many, ask, tabs, offline } = page(t), db = new Records('sb-open-class-game-maker', clean, () => { if (!running) view.render(); }), pics = photos(db, t, { say, ask }, 1);
let running = null, list = null; const copy = x => structuredClone(x), Me = () => db.get('me') ?? clean({ id: 'me', type: 'me' }), lists = () => db.of('list').sort((a, b) => a.name.localeCompare(b.name)), L = () => db.get(list), playable = l => GAMES.filter(g => !fits(l.items)[g] && !l.off.includes(g));
document.head.append(make('style', { textContent: LOOK }));
const warn = () => { $('full').hidden = !db.failed; $('full').textContent = db.failed ? t(db.failed) : ''; }, save = async (put, drop) => { const was = await db.change(put.map(clean), drop); warn(); return was; }, back = was => async () => { await db.undo(was); warn(); view.render(); say(t('undone')); }, change = async (put, word, drop) => { const was = await save(put, drop); view.render(); if (word) say(word, back(was)); else $('toast').hidden = true; return was; };

/* ---------- playing ---------- */
async function start(l) {
  if (!playable(l).length) { say(t('noGame')); list = l.id; view.go('edit'); return; } running?.stop(); const urls = new Map(); for (const i of l.items) if (i.pic) urls.set(i.pic, await pics.urlOf(i.pic)); $('p-choose').hidden = true; $('p-game').hidden = false; running = { stop() {} }; view.go('play'); scrollTo(0, 0); const words = Object.fromEntries(WORDS.map(k => [k, t(k, new Proxy({}, { get: (_, n) => `{${String(n)}}` }))]));
  running = play($('game'), dataOf(l, id => urls.get(id)), words, { sound: () => Me().sound, end: (key, value, less) => { const b = db.get(`best-${l.id}`) ?? { id: `best-${l.id}`, type: 'best', map: {} }, was = b.map[key], better = was === undefined || (less ? value < was : value > was); if (better) save([{ ...b, map: { ...b.map, [key]: value } }]); return was === undefined ? '' : better ? t('bestNew') : t('bestIs', { v: key.startsWith('match') ? t('sec', { n: N(was) }) : N(was) }); } });
}
function playing() { $('p-choose').hidden = !!running; $('p-game').hidden = !running; if (running) return; const l = lists(); $('p-first').hidden = l.length > 0; $('p-some').hidden = !l.length; ready($('p-ready')); many($('p-lists'), l, listRow, 'noLists'); }
async function large(on) { document.body.classList.toggle('big', on); $('g-full').textContent = t(on ? 'smallHere' : 'fullHere'); try { if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* the page is filled anyway */ } }
$('g-full').onclick = () => large(!document.body.classList.contains('big')); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('big')) large(false); }); $('g-leave').onclick = () => { running?.stop(); running = null; large(false); view.render(); };

/* ---------- lists ---------- */
const listRow = l => row(l.name, joined(t('wordsN', { n: N(l.items.length) }), t('gamesN', { n: N(playable(l).length) })), () => { list = l.id; view.go('edit'); scrollTo(0, 0); }, { after: [button(t('playIt'), () => start(l), { ariaLabel: `${t('playIt')}: ${l.name}` })] });
const ready = box => box.replaceChildren(...LISTS.map(x => button(t(x.k), async () => { const there = lists().find(l => l.name === t(x.k)); if (there) { start(there); return; } const { list: n } = addAll(clean({ id: newId(), type: 'list', name: t(x.k), items: [] }), readList(x.text).items, newId); await save([n]); start(n); })));
function showLists() { many($('l-list'), lists(), listRow, 'noLists'); ready($('l-ready')); }
const nameForm = l => ask({ title: t(l ? 'settings' : 'newList'), fields: [{ k: 'name', label: 'listName', value: l?.name ?? '', max: 120 }, { k: 'way', label: 'way', type: 'select', options: ['ab', 'ba', 'mix'].map(k => [k, t('w_' + k)]), value: l?.way ?? 'ab' }], save: async v => { if (!v.name.trim()) return ['needName', 'name']; const n = clean({ ...(l ? L() : { id: newId(), type: 'list', items: [], off: [] }), name: v.name, way: v.way }); await save([n]); list = n.id; view.go('edit'); return null; } }); for (const id of ['p-new', 'l-new']) $(id).onclick = () => nameForm(null);
function edit() {
  const l = L(); if (!l) { list = null; view.go('lists'); return; } $('e-name').textContent = l.name; $('e-sub').textContent = joined(t('wordsN', { n: N(l.items.length) }), t('w_' + l.way)); $('e-play').disabled = $('e-file').disabled = !playable(l).length;
  many($('e-items'), l.items, i => { const img = i.pic && make('img', { className: 'thumb', alt: '' }); if (img) pics.urlOf(i.pic).then(u => { if (u) img.src = u; }); return row(i.a, joined(i.b, i.g, i.pic && t('hasPic')), () => itemForm(i), { before: img ? [img] : [] }); }, 'noWords', 100);
  const f = fits(l.items); $('e-games').replaceChildren(...GAMES.map(g => { const c = make('input', { type: 'checkbox', checked: !f[g] && !l.off.includes(g), disabled: !!f[g] }); c.onchange = () => { const n = copy(L()); n.off = c.checked ? n.off.filter(x => x !== g) : [...n.off, g]; change([n]); }; return make('div', {}, make('label', { className: 'check' }, c, make('span', { textContent: t('g_' + g) })), f[g] && make('p', { className: 'hint less', textContent: t(f[g]) })); }));
}
function itemForm(i, more = {}) {
  const l = L(), pic = pics.field(i?.pic ? [i.pic] : []), names = [...new Set(l.items.map(x => x.g).filter(Boolean))]; $('groups').replaceChildren(...names.map(value => make('option', { value }))); ask({ title: i ? i.a : t('addWord'), fields: [{ k: 'a', label: 'word', value: i?.a ?? '', max: 120 }, { k: 'b', label: 'meaning', value: i?.b ?? '', max: 200 }, { k: 'g', label: 'group', value: i?.g ?? more.g ?? '', max: 40, list: 'groups', hint: 'groupHint' }], body: pic.nodes,
    save: async v => { if (!v.a.trim()) return ['needWord', 'a']; const x = cleanItem({ id: i?.id ?? newId(), ...v, pic: pic.ids[0] ?? '' }); if (!x) return ['needMore', 'b']; const n = copy(L()); if (i) n.items[n.items.findIndex(y => y.id === i.id)] = x; else { if (n.items.length >= MOST) return ['full', 'a', { n: N(MOST) }]; n.items.push(x); } await change([n]); return null; }, again: i ? null : v => itemForm(null, { g: v.g }), drop: i ? () => { const n = copy(L()); n.items = n.items.filter(y => y.id !== i.id); change([n], t('removed')); } : null });
}
/** Returns what is wrong, or nothing. */
async function takeIn({ items, lost }) { if (!items.length) return 'nothingRead'; const { list: n, n: count } = addAll(L(), items, newId); if (!count) return 'nothingNew'; await change([n], [t('readN', { n: N(count) }), lost.length && t('lostN', { n: N(lost.length), list: lost.slice(0, 3).map(x => x.slice(0, 30)).join('; ') })].filter(Boolean).join(' ')); return ''; }
$('e-add').onclick = () => itemForm(null); $('e-paste').onclick = () => ask({ title: t('paste'), fields: [{ k: 'text', label: 'pasteText', type: 'area', rows: 10, hint: 'pasteHint', sample: t('pasteSample') }], save: async v => { const w = await takeIn(readList(v.text)); return w ? [w, 'text'] : null; } }); picked('e-table', ([f]) => work(async () => { const b = await bytesOf(f), w = await takeIn(readRows(b[0] === 80 && b[1] === 75 ? (await readXlsx(b))[0]?.rows ?? [] : parseCsv(new TextDecoder().decode(b)))); if (w) say(t(w)); }));
$('e-play').onclick = () => start(L()); $('e-set').onclick = () => nameForm(L()); $('e-back').onclick = () => { list = null; view.go('lists'); scrollTo(0, 0); }; $('e-copy').onclick = async () => { const n = { ...copy(L()), id: newId() }; n.name = t('copyName', { name: n.name }).slice(0, 120); await save([n]); list = n.id; view.render(); say(t('copyDone')); }; $('e-drop').onclick = () => { const id = list; list = null; view.go('lists'); change([], t('removed'), [id, `best-${id}`]); };
const asData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); $('e-file').onclick = () => work(async () => { const l = L(), at = new Map(); for (const i of l.items) if (i.pic) { const b = await db.picture(i.pic); if (b) at.set(i.pic, await asData(b)); } give(`${fileName(l.name, 'games')}.html`, new Blob([pupilFile(l, id => at.get(id), t)], { type: 'text/html' })); });

/* ---------- files and settings ---------- */
const filesOf = l => [...new Set(l.flatMap(r => (r.items ?? []).map(i => i.pic)).filter(Boolean))], pack = async records => { const l = [{ name: 'class-games.json', data: new TextEncoder().encode(JSON.stringify({ app: 'class-game-maker', version: 1, records })) }]; for (const id of filesOf(records)) { const b = await db.picture(id); if (b) l.push({ name: `photos/${id}.jpg`, data: b }); } return makeZip(l); };
async function unpack(f, add) { let z = null, j = null; try { z = openZip(await bytesOf(f)); j = JSON.parse(await z.text('class-games.json')); } catch { /* said below */ } if (j?.app !== 'class-game-maker' || !Array.isArray(j.records)) { say(t('badFile')); return; } for (const name of z.names) { const m = /^photos\/([\w-]{1,60})\.jpg$/.exec(name); if (m && !await db.picture(m[1]) && !await db.savePicture(m[1], new Blob([await z.read(name)], { type: 'image/jpeg' }))) say(t('noRoom')); } await add(j.records); }
$('e-share').onclick = () => work(async () => { const l = L(); give(`${fileName(l.name, 'list')}.zip`, await pack([l])); }); picked('l-file', ([f]) => work(() => unpack(f, async l => { const q = l.map(clean).filter(r => r?.type === 'list').map(r => ({ ...r, id: db.get(r.id) ? newId() : r.id })); if (!q.length) { say(t('badFile')); return; } await change(q, t('added', { name: q.map(x => x.name).join(', ') })); })));
$('m-save').onclick = () => work(async () => give(`class-games-${today()}.zip`, await pack([...db.map.values()]))); picked('m-file', ([f]) => work(() => unpack(f, async l => { const n = await db.merge(l); warn(); view.render(); say(t('restored', { n: N(n) })); }))); $('m-sound').onchange = () => save([{ ...Me(), sound: $('m-sound').checked }]); $('m-best').onclick = () => change([], t('bestGone'), db.of('best').map(b => b.id));
function more() { $('m-sound').checked = Me().sound; $('m-save').disabled = !db.map.size; $('m-best').disabled = !db.of('best').length; }

const view = tabs({ play: playing, lists: showLists, edit, more }, { shown: k => k !== 'edit' || !!list });
open0(); async function open0() { await db.open(); warn(); view.render(); db.tidyPictures(new Set(filesOf([...db.map.values()]))); document.body.dataset.ready = '1'; } offline();
peek($('p-first'), ['#p-ready button']);
