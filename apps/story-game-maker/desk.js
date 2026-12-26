// Parts that every newer app page needs: finding and making elements, messages with undo, one dialog for all forms, lists, tabs, saving files.
// Shared: edit only packages/page/desk.js, `npm run sync-ui` copies it. The words come from the app's words.js (keys: undo, undone, copied, failed, savedAs, save, close, remove, more).
export const $ = id => document.getElementById(id);
export const all = (s, from = document) => [...from.querySelectorAll(s)];
export const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
export const locale = (typeof navigator !== 'undefined' && navigator.language) || 'en';
export const region = (() => { try { return new Intl.Locale(locale).region ?? ''; } catch { return ''; } })();
export const pad = n => String(n).padStart(2, '0');
export const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDay(new Date());
export const showNumber = (v, most = 2) => new Intl.NumberFormat(locale, { maximumFractionDigits: most }).format(v);
/** A day such as 2026-04-20 in the reader's own way. */
export const showDay = (s, look = { day: 'numeric', month: 'short', year: 'numeric' }) => (s ? new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...look }).format(Date.parse(s.slice(0, 10))) : '');
export const joined = (...l) => l.filter(Boolean).join(' · ');
export const option = (value, textContent) => make('option', { value, textContent });
export const button = (textContent, onclick, more = {}) => make('button', { type: 'button', className: 'mini', textContent, onclick, ...more });
/** A name that every system accepts as a file name. */
export const fileName = (s, other = 'file') => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 70) || other;
/** Fills a select with [value, words] pairs and keeps what was chosen when it still exists. */
export const choices = (select, list, value = select.value) => { select.replaceChildren(...list.map(([v, s]) => option(v, s))); if (list.some(([v]) => v === value)) select.value = value; };
export const breathe = () => new Promise(r => setTimeout(r, 30));
export const bytesOf = async blob => new Uint8Array(await blob.arrayBuffer());

/** One field of a dialog: { k, label (key) or text, type, value, options, hint (key), max, sample, list, rows, pair }. */
function control(f, id) {
  const more = { ...(f.max && { maxLength: f.max }), ...(f.sample && { placeholder: f.sample }) };
  if (f.type === 'select') { const s = make('select', { id }, ...f.options.map(o => option(...o))); if (f.options.some(([v]) => v === f.value)) s.value = f.value; return s; }
  if (f.type === 'area') return make('textarea', { id, rows: f.rows ?? 3, value: f.value ?? '', ...more });
  if (f.type === 'check') return make('input', { id, type: 'checkbox', checked: !!f.value });
  if (f.type === 'date' || f.type === 'time' || f.type === 'color') return make('input', { id, type: f.type, value: f.value ?? '', ...(f.type === 'date' && { min: '1900-01-01', max: '2199-12-31' }) });
  const x = make('input', { id, type: 'text', autocomplete: 'off', value: f.value ?? '', ...more }); if (f.type === 'number') x.inputMode = 'decimal'; if (f.type === 'whole') x.inputMode = 'numeric'; if (f.list) x.setAttribute('list', f.list); return x;
}

/** Everything that shows words. t(key, values) comes from words.js. */
export function page(t) {
  let hide = 0;
  for (const e of all('[data-t]')) e.textContent = t(e.dataset.t); for (const e of all('[data-label]')) e.ariaLabel = t(e.dataset.label); for (const e of all('[data-hint]')) e.placeholder = t(e.dataset.hint);
  /** A short message at the bottom; undo puts the last change back. */
  function say(text, undo) {
    const box = $('toast'); (($('d').open && $('d')) || document.body).append(box); Object.assign(box.style, $('d').open ? { top: '8px', bottom: 'auto' } : { top: '', bottom: '' }); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo;
    box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 5000);
  }
  function give(name, blob) { const url = URL.createObjectURL(blob), a = make('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); say(t('savedAs', { name })); }
  const copyOut = async s => { try { await navigator.clipboard.writeText(s); say(t('copied')); } catch { say(t('failed')); } };
  /** Runs something that may fail and says so. */
  const work = async job => { try { return await job(); } catch (e) { if (e?.name !== 'AbortError') { console.warn(e?.message); say(t('failed')); } return undefined; } };
  const nothing = key => make('p', { className: 'hint', textContent: t(key) });
  const fact = (big, small, warn) => make('div', { className: 'fact' + (warn ? ' warn' : '') }, make('b', { textContent: big }), make('span', { textContent: small }));
  /** One line of a list: a name, small words under it, and what stands before and after. */
  function row(name, small, onclick, { before = [], after = [], warn = false, off = false } = {}) {
    const words = make('span', {}, make('strong', { textContent: name }), small && make('small', { textContent: small, className: warn ? 'warn' : '' }));
    return make('div', { className: `row${off ? ' off' : ''}` }, ...before, onclick ? make('button', { type: 'button', className: 'open', onclick }, words) : make('div', { className: 'still' }, words), ...after);
  }
  /** Draws the first ones of a long list, and more on demand. */
  function many(box, list, draw, empty, first = 60) { if (!list.length) { box.replaceChildren(nothing(empty)); return; } const show = n => { box.replaceChildren(...list.slice(0, n).map(draw)); if (list.length > n) box.append(button(t('more', { n: showNumber(Math.min(200, list.length - n)) }), () => show(n + 200), { className: 'mini gapup' })); }; show(first); }
  /** The dialog. save returns [word, field, values] when something is wrong, nothing when all is well. shape runs after every change. again: a second save button that keeps the dialog going. */
  function ask({ title, fields = [], body = [], save, drop, again, shape, word = 'save' }) {
    const inputs = {}, nodes = []; let pair = null;
    for (const f of fields) {
      const x = control(f, 'f-' + f.k), name = make('span', { textContent: f.text ?? t(f.label) }), label = f.type === 'check' ? make('label', { className: 'check' }, x, name) : make('label', { className: 'sb-field' }, name, x), box = make('div', {}, label); x.box = box; x.named = name; inputs[f.k] = x;
      if (f.hint) { const h = make('p', { className: 'hint', id: `f-${f.k}-h`, textContent: t(f.hint) }); x.setAttribute('aria-describedby', h.id); box.append(h); }
      if (!f.pair) { pair = null; nodes.push(box); continue; } if (pair?.no !== f.pair) { pair = make('div', { className: 'pair' }); pair.no = f.pair; nodes.push(pair); } pair.append(box);
    }
    const values = () => Object.fromEntries(Object.entries(inputs).map(([k, x]) => [k, x.type === 'checkbox' ? x.checked : x.value])), wrongAt = (key, k, more) => { $('d-bad').textContent = t(key, more); inputs[k]?.focus(); };
    const done = async () => { const wrong = await save?.(values()); if (wrong) wrongAt(...wrong); return !wrong; };
    $('d-title').textContent = title; $('d-body').replaceChildren(...nodes, ...body); $('d-bad').textContent = ''; $('d-save').textContent = t(word); $('d-save').hidden = !save; $('d-drop').hidden = !drop; $('d-again').hidden = !again;
    $('d-form').onsubmit = async e => { e.preventDefault(); if (await done()) $('d').close(); }; $('d-again').onclick = async () => { const v = values(); if (await done()) again(v); }; $('d-drop').onclick = () => { $('d').close(); drop(); };
    $('d-body').oninput = () => { $('d-bad').textContent = ''; shape?.(inputs, values()); }; shape?.(inputs, values()); if (!$('d').open) $('d').showModal(); $('d').querySelector('.inner').scrollTop = 0; return inputs;
  }
  $('d-close').onclick = () => $('d').close(); $('d').addEventListener('close', () => { document.body.append($('toast')); Object.assign($('toast').style, { top: '', bottom: '' }); });     // a message shown over the dialog, above so that it hides no buttons, stays after it
  /** Tabs from the keys of `parts` (each draws its tab). Elements with data-in belong to one or several tabs. */
  function tabs(parts, { start, shown = () => true } = {}) {
    let now = start ?? Object.keys(parts)[0]; $('tabs').replaceChildren(...Object.keys(parts).map(k => { const b = make('button', { type: 'button', className: 'chip', textContent: t('tab_' + k), onclick: () => go(k) }); b.dataset.v = k; return b; }));
    const render = () => { if (!shown(now)) now = Object.keys(parts)[0]; for (const e of all('[data-in]')) e.hidden = !e.dataset.in.split(' ').includes(now); for (const b of $('tabs').children) { b.hidden = !shown(b.dataset.v); b.ariaPressed = String(b.dataset.v === now); } parts[now](); }, go = k => { now = k; render(); };
    return { go, render, now: () => now };
  }
  /** Saves the app for offline use and says when that is done. */
  const offline = () => { if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline-note').hidden = false; }).catch(() => {}); };
  return { say, give, copyOut, work, nothing, fact, row, many, ask, tabs, offline };
}
/** What was chosen in a file button; the button can then be used for the same file again. */
export const picked = (id, job) => { $(id).onchange = async e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) await job(files); }; };
