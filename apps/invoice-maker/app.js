import { KINDS, CURRENCIES, readNumber, tidy, sums, money, decimals, newDoc, turnInto, profileOf, worthSaving, isSettled, takesPaid, merge, readBackup, fileName, dateText, today, numberFor } from './logic.js';
import { openFonts } from './paper.js';
import { lay, headingOf } from './layout.js';
import { t } from './words.js';

const $ = id => document.getElementById(id), KEY = 'sb-open-invoice-maker', locale = navigator.language || 'en';
const comma = (() => { try { return new Intl.NumberFormat(locale).format(1.5).includes(','); } catch { return false; } })();
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);

/* ---------- what is kept in this browser ---------- */
const guess = () => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '', byZone = { 'Africa/Lagos': 'NGN', 'Africa/Accra': 'GHS', 'Africa/Nairobi': 'KES', 'Africa/Johannesburg': 'ZAR', 'Africa/Cairo': 'EGP', 'Europe/London': 'GBP', 'Asia/Dubai': 'AED', 'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR', 'Asia/Karachi': 'PKR', 'Asia/Manila': 'PHP', 'Asia/Tokyo': 'JPY', 'Asia/Jakarta': 'IDR', 'Australia/Sydney': 'AUD', 'America/Toronto': 'CAD', 'America/Sao_Paulo': 'BRL' };
  const euro = /^Europe\/(Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Bratislava|Ljubljana|Vilnius|Riga|Tallinn|Luxembourg|Malta|Zagreb|Sofia)$/.test(zone); return { currency: byZone[zone] ?? (euro ? 'EUR' : 'USD'), paper: /-(US|CA|MX|PH)$/i.test(locale) && !/^(Africa|Europe)/.test(zone) ? 'letter' : 'a4' };
};
const empty = () => ({ profile: {}, docs: [], logos: {} });
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Array.isArray(s.docs) ? { ...empty(), ...s } : empty(); } catch { return empty(); } };
let store = read();
function write(next) {
  const used = new Set([next.profile.from?.logo, ...next.docs.map(d => d.from.logo)]); next.logos = Object.fromEntries(Object.entries(next.logos).filter(([k]) => used.has(k) || k === doc?.from.logo)); store = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); $('full').hidden = true; return true; } catch { $('full').hidden = false; return false; }
}
let doc = null, own = true;                     // own: started here just now, so another kind changes it instead of making a copy
const start = kind => newDoc(kind, store.docs, { ...guess(), ...store.profile });
function save() {
  const now = read(); now.logos = { ...now.logos, ...store.logos }; doc.changed = Date.now(); const i = now.docs.findIndex(d => d.id === doc.id), copy = structuredClone(doc);
  if (i >= 0) now.docs[i] = copy; else if (worthSaving(doc)) now.docs.push(copy); now.profile = structuredClone(profileOf(doc)); write(now); list();
}
let saving = 0; const later = () => { clearTimeout(saving); saving = setTimeout(flush, 400); }, flush = () => { if (!saving) return; clearTimeout(saving); saving = 0; save(); };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
addEventListener('storage', e => { if (e.key !== KEY) return; store = read(); const theirs = store.docs.find(d => d.id === doc.id); if (theirs && theirs.changed > doc.changed && !saving) { doc = structuredClone(theirs); show(); say(t('other')); } else list(); });

/* ---------- messages ---------- */
let hide = 0;
function say(text, undo) { const box = $('toast'); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo; box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 4500); }

/* ---------- the form ---------- */
const FIELDS = { 'from-name': ['from', 'name'], 'from-details': ['from', 'details'], 'from-tax': ['from', 'taxId'], 'to-name': ['to', 'name'], 'to-details': ['to', 'details'], number: ['number'], date: ['date'], due: ['due'], ref: ['ref'], currency: ['currency'], 'tax-name': ['tax', 'name'], 'tax-rate': ['tax', 'rate'], cut: ['discount', 'value'], 'cut-type': ['discount', 'type'], paid: ['paid'], included: ['included'], mixed: ['mixed'], method: ['method'], payment: ['payment'], notes: ['notes'], title: ['title'], color: ['color'], 'paper-size': ['paper'] };
const NUMBERS = new Set(['tax-rate', 'cut', 'paid']), check = (el, v) => { const bad = !!v.trim() && readNumber(v) === null; el.setAttribute('aria-invalid', bad); el.title = bad ? t('badNumber') : ''; };
const names = new Intl.DisplayNames([locale, 'en'], { type: 'currency' }); $('currency').append(...CURRENCIES.map(c => make('option', { value: c, textContent: `${c} · ${names.of(c)}` })));
for (const [id, path] of Object.entries(FIELDS)) $(id).addEventListener('input', () => {
  const el = $(id), num = NUMBERS.has(id), v = el.type === 'checkbox' ? el.checked : num ? tidy(el.value, comma) : el.value, last = path.at(-1); (path.length > 1 ? doc[path[0]] : doc)[last] = v; if (num) check(el, v); if (id === 'currency' || id === 'mixed') shapes(); if (id === 'number') sameNumber(); changed();
});
$('to-name').addEventListener('change', () => { const same = [...store.docs].reverse().find(d => d.id !== doc.id && (d.kind === 'order') === (doc.kind === 'order') && d.to.name.trim() === doc.to.name.trim()); if (same && !doc.to.details.trim()) { doc.to.details = $('to-details').value = same.to.details; changed(); } });

function itemRow(item) {
  const field = (key, name, cls, props) => { const input = make('input', { type: 'text', value: item[key], autocomplete: 'off', ...props }); input.dataset.key = key; if (key !== 'text') check(input, item[key]); input.addEventListener('input', () => { item[key] = key === 'text' ? input.value : tidy(input.value, comma); if (key !== 'text') check(input, item[key]); changed(); }); return make('label', { className: 'sb-field ' + cls }, make('span', { textContent: t(name) }), input); };
  const text = field('text', 'item', 'wide', {}), row = make('div', { className: 'item' }, text, field('qty', 'qty', '', { inputMode: 'decimal' }), field('price', 'price', 'priced', { inputMode: 'decimal' }), field('tax', 'tax', 'taxed priced', { inputMode: 'decimal', placeholder: doc.tax.rate }), make('output', { className: 'priced', ariaLabel: t('amount') }));
  text.lastChild.setAttribute('list', 'things'); text.lastChild.addEventListener('change', () => { if (item.price.trim()) return; for (const d of [...store.docs].reverse()) { const same = d.id !== doc.id && d.currency === doc.currency && (d.kind === 'order') === (doc.kind === 'order') && d.items.find(i => i.text.trim() === item.text.trim() && i.price.trim()); if (same) { item.price = same.price; row.querySelector('[data-key=price]').value = same.price; changed(); return; } } });
  const up = make('button', { type: 'button', className: 'mini icon', textContent: '↑', ariaLabel: t('up'), title: t('up'), onclick: () => { const i = doc.items.indexOf(item); if (!i) return; doc.items.splice(i, 1); doc.items.splice(i - 1, 0, item); items(); $('items').children[i - 1].querySelector('button').focus(); changed(); } });
  const off = make('button', { type: 'button', className: 'mini icon', textContent: '×', ariaLabel: t('removeItem'), title: t('removeItem'), onclick: () => { const i = doc.items.indexOf(item), here = doc; doc.items.splice(i, 1); if (!doc.items.length) doc.items.push({ text: '', qty: '1', price: '', tax: '' }); items(); $('add').focus(); changed(); if (item.text || item.price) say(t('removed', { n: item.text || t('item') }), () => { if (doc === here) { doc.items.splice(i, 0, item); items(); changed(); } }); } });
  row.append(make('div', { className: 'sb-row end', style: 'gap:6px;flex-wrap:nowrap' }, up, off)); return row;
}
const items = () => $('items').replaceChildren(...doc.items.map(itemRow));
$('add').onclick = () => { doc.items.push({ text: '', qty: '1', price: '', tax: '' }); items(); $('items').lastElementChild.querySelector('input').focus(); changed(); };

function sameNumber() { const n = doc.number.trim(), twin = n && store.docs.some(d => d.id !== doc.id && d.kind === doc.kind && d.number.trim() === n); $('same').hidden = !twin; $('same').textContent = twin ? t('same', { n }) : ''; }
/** Shows only the fields this kind of document uses. */
function shapes() {
  const k = doc.kind, priced = k !== 'delivery'; for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.kind === k); $('items-box').className = 'sb-card' + (priced ? (doc.mixed ? ' mixed' : '') : ' bare');
  $('to-title').textContent = t(k === 'order' ? 'supplier' : 'to'); $('due-box').hidden = k === 'receipt'; $('due-name').textContent = t({ invoice: 'due', quote: 'until' }[k] ?? 'wanted'); $('cur-box').hidden = $('money-box').hidden = !priced; document.querySelector('.paid').hidden = !takesPaid(k); $('method').parentElement.hidden = !takesPaid(k); $('pay-box').hidden = !['invoice', 'quote', 'order'].includes(k); $('cut-type').lastElementChild.textContent = doc.currency; $('title').placeholder = headingOf({ ...doc, title: '' });
}
function show() {
  for (const [id, path] of Object.entries(FIELDS)) { const el = $(id), v = path.reduce((o, p) => o[p], doc); if (el.type === 'checkbox') el.checked = v; else el.value = v; if (NUMBERS.has(id)) check(el, v); }
  items(); shapes(); showLogo(); page = 0; draw(); list();
}
$('kinds').append(...KINDS.map(k => { const b = make('button', { type: 'button', className: 'chip', textContent: t(k), onclick: () => { if (k === doc.kind) return; flush(); if (own && !doc.done) { const auto = doc.number === '' || doc.number === numberFor(doc.kind, store.docs.filter(d => d.id !== doc.id)); doc.kind = k; if (auto) doc.number = numberFor(k, store.docs.filter(d => d.id !== doc.id)); show(); if (worthSaving(doc)) save(); } else copyAs(k, doc); } }); b.dataset.kind = k; return b; }));
function copyAs(kind, from) { flush(); doc = turnInto(from, kind, store.docs); own = true; save(); show(); say(t('made', { n: doc.number, from: from.number })); scrollTo({ top: 0, behavior: 'smooth' }); }
const open = d => { flush(); doc = structuredClone(d); own = false; show(); scrollTo({ top: 0, behavior: 'smooth' }); };
$('fresh').onclick = () => { flush(); doc = start(doc.kind); own = true; show(); scrollTo({ top: 0, behavior: 'smooth' }); $('to-name').focus({ preventScroll: true }); };

/* ---------- logo ---------- */
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let logo = null, logoKey = '';
async function showLogo() {
  const key = doc.from.logo, src = store.logos[key]; $('logo-now').hidden = $('logo-off').hidden = !src; if (src) $('logo-now').src = src; if (key === logoKey) return; logoKey = key; logo = null;
  if (src) try { const i = await loadImage(src); if (logoKey !== key) return; const c = make('canvas', { width: i.naturalWidth, height: i.naturalHeight }); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0); logo = c; } catch { /* a damaged logo is left out */ } draw();
}
$('logo').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; const url = URL.createObjectURL(file); $('logo-bad').hidden = true;
  try { const i = await loadImage(url), w = i.naturalWidth || 600, h = i.naturalHeight || 300, k = Math.min(1, 680 / w, 260 / h), c = make('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); const data = c.toDataURL('image/png'); let n = 5381; for (let j = 0; j < data.length; j++) n = (n * 33 ^ data.charCodeAt(j)) >>> 0; const key = `${n.toString(36)}-${data.length}`; store.logos[key] = data; doc.from.logo = key; showLogo(); changed(); }
  catch { $('logo-bad').hidden = false; } finally { URL.revokeObjectURL(url); }
};
$('logo-off').onclick = () => { doc.from.logo = ''; showLogo(); changed(); $('logo').focus(); };

/* ---------- preview and PDF ---------- */
let fonts = null, page = 0, waiting = 0;
const changed = () => { later(); draw(); };
function draw() { if (!waiting) waiting = requestAnimationFrame(() => { waiting = 0; paint(); }); }
function paint() {
  const s = sums(doc), priced = doc.kind !== 'delivery'; let n = 0; doc.items.forEach((i, k) => { const full = i.text.trim() || i.price.trim(), out = $('items').children[k]?.querySelector('output'); if (out) out.textContent = full ? money(s.lines[n++].amount, doc.currency, locale) : ''; });
  $('total').textContent = priced ? `${t('pTotal')} ${money(s.total, doc.currency, locale)}` : headingOf(doc); if (!fonts) return;
  const p = lay(doc, fonts, logo, locale); page = Math.min(page, p.pages.length - 1); const c = $('paper'), k = Math.min(2, devicePixelRatio || 1) * Math.max(320, Math.min(640, c.parentElement.clientWidth - 40)) / p.w; c.width = Math.round(p.w * k); c.height = Math.round(p.h * k); p.draw(c.getContext('2d'), page, k);
  c.setAttribute('aria-label', `${t('preview')}: ${headingOf(doc)} ${doc.number}. ${$('total').textContent}`); $('pages').hidden = p.pages.length < 2; $('page-no').textContent = t('page', { n: page + 1, all: p.pages.length }); $('prev').disabled = !page; $('forward').disabled = page === p.pages.length - 1;
}
$('prev').onclick = () => { page--; draw(); }; $('forward').onclick = () => { page++; draw(); }; addEventListener('resize', draw);
const pdf = async () => new File([await lay(doc, fonts, logo, locale).pdf({ title: `${headingOf(doc)} ${doc.number}`.trim(), lang: 'en' })], fileName(doc), { type: 'application/pdf' });
const send = file => { const url = URL.createObjectURL(file); make('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
const finish = () => { doc.done = true; clearTimeout(saving); saving = 0; save(); };
$('download').onclick = async () => { $('download').disabled = true; try { const f = await pdf(); send(f); finish(); say(t('done', { n: f.name })); } catch (e) { console.error(e); say(t('failed')); } finally { $('download').disabled = false; } };
try { $('share').hidden = !navigator.canShare?.({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] }); } catch { /* sharing is not available */ }
$('share').onclick = async () => { try { await navigator.share({ files: [await pdf()] }); finish(); } catch (e) { if (e.name !== 'AbortError') say(t('failed')); } };

/* ---------- saved documents ---------- */
let most = 20;
function list() {
  sameNumber();
  const all = [...store.docs].sort((a, b) => b.made - a.made), q = $('find').value.trim().toLowerCase(), found = q ? all.filter(d => [d.number, d.to.name, d.ref, ...d.items.map(i => i.text)].some(s => s.toLowerCase().includes(q))) : all;
  $('none').hidden = all.length > 0 && found.length > 0; $('none').textContent = t(all.length ? 'noFind' : 'none'); $('find-box').hidden = all.length < 6 && !q; $('more').hidden = found.length <= most;
  const owed = {}; for (const d of all) if (d.kind === 'invoice' && !isSettled(d)) { const s = sums(d); if (s.left > 0n) owed[d.currency] = (owed[d.currency] ?? 0n) + s.left; } const sum = Object.entries(owed).map(([c, n]) => money(n, c, locale)).join(' + '); $('owed').hidden = !sum; $('owed').textContent = t('owed', { sum });
  const people = [...new Set(all.map(d => d.to.name.trim()).filter(Boolean))].slice(0, 200), things = [...new Set(all.flatMap(d => d.items.map(i => i.text.trim())).filter(Boolean))].slice(0, 300); $('people').replaceChildren(...people.map(value => make('option', { value }))); $('things').replaceChildren(...things.map(value => make('option', { value })));
  $('list').replaceChildren(...found.slice(0, most).map(d => {
    const n = d.number || t(d.kind), s = sums(d), btn = (key, onclick) => make('button', { type: 'button', className: 'mini', textContent: t(key), ariaLabel: `${t(key)}: ${n}`, onclick }), what = make('div', { className: 'what' }, make('strong', { textContent: `${n} · ${d.to.name.trim() || t('noName')}` }), make('div', { className: 'sb-muted', textContent: [t(d.kind), dateText(d.date, locale), d.kind !== 'delivery' && money(s.total, d.currency, locale)].filter(Boolean).join(' · ') })), li = make('li', {}, what);
    if (d.kind === 'invoice') { const paid = isSettled(d); if (paid && !d.settled) li.append(make('span', { className: 'tag ok', textContent: t('isPaid') })); else li.append(make('button', { type: 'button', className: 'mini', ariaLabel: t(paid ? 'markUnpaid' : 'markPaid', { n }), onclick: () => { flush(); const now = read(), it = now.docs.find(x => x.id === d.id); if (!it) return; it.settled = !paid; it.changed = Date.now(); if (doc.id === d.id) { doc.settled = !paid; doc.changed = it.changed; } write(now); list(); [...$('list').children].find(x => x.dataset.id === d.id)?.querySelector('button').focus(); } }, make('span', { className: 'tag' + (paid ? ' ok' : ''), textContent: t(paid ? 'isPaid' : 'unpaid') }))); }
    li.dataset.id = d.id; li.append(btn('open', () => open(d))); if (d.kind === 'quote') li.append(btn('toInvoice', () => copyAs('invoice', d))); if (d.kind === 'invoice') li.append(btn('toReceipt', () => copyAs('receipt', d))); li.append(btn('copy', () => copyAs(d.kind, d)));
    li.append(btn('remove', () => { flush(); const now = read(), gone = now.docs.find(x => x.id === d.id), logos = { ...store.logos }; now.docs = now.docs.filter(x => x.id !== d.id); write(now); if (doc.id === d.id) { doc = start(d.kind); own = true; show(); } else list(); $('fresh').focus(); say(t('removed', { n }), () => { const back = read(); if (gone && !back.docs.some(x => x.id === gone.id)) back.docs.push(gone); back.logos = { ...logos, ...back.logos }; write(back); list(); }); })); return li;
  }));
}
$('find').placeholder = t('find'); $('find').oninput = () => { most = 20; list(); }; $('more').onclick = () => { most += 50; list(); };
$('backup').onclick = () => { flush(); send(new File([JSON.stringify({ app: 'invoice-maker', version: 1, ...store })], `invoices-backup-${today()}.json`, { type: 'application/json' })); };
$('restore').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return; flush(); let extra = null; try { extra = readBackup(JSON.parse(await file.text())); } catch { /* not a backup */ } if (!extra) { say(t('restoreBad')); return; }
  const r = merge(read(), extra), blank = !worthSaving(doc); if (!write(r.store)) return; const mine = store.docs.find(d => d.id === doc.id); if (mine) doc = structuredClone(mine); else if (blank) doc = start(doc.kind); show(); say(t('restored', { n: r.changed }));
};

doc = start('invoice'); show();
openFonts(SB_FONT).then(f => { fonts = f; $('download').disabled = false; draw(); }, e => { console.error(e); say(t('failed')); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline-note').hidden = false; }).catch(() => {});
