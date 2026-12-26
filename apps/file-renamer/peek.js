// Shows the app itself at work, filled with a made-up example, under a start page that would be nearly empty. Shared: edit only packages/page/peek.js.
// It must be the FIRST import of app.js: with #example in the address the app gets a private store of its own, before anything else looks into the real one.
const SAY = { title: 'See it with an example', hint: 'This is the app itself with made-up data. Press anything: nothing is kept, and your own work starts empty.', large: 'Open it large', frame: 'Example of this app', bar: 'Example with made-up data. Nothing you change here is kept.', own: 'Start my own' };
const inside = location.hash === '#example', alone = inside && window.top === window;
if (inside) closeOff();

/** From here on this page can neither see nor change what the person has saved. */
function closeOff() {
  const store = () => { const m = new Map(); return { getItem: k => m.get(String(k)) ?? null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { value: store(), configurable: true });
  window.BroadcastChannel = class { postMessage() {} close() {} addEventListener() {} };
  const db = window.indexedDB; if (!db) return; const day = 86400000, end = `~example-${Date.now()}`, used = new Set(), open = db.open.bind(db), drop = db.deleteDatabase.bind(db);
  db.open = (name, v) => { used.add(name + end); return v === undefined ? open(name + end) : open(name + end, v); }; db.deleteDatabase = name => drop(name + end);
  addEventListener('pagehide', () => { for (const n of used) drop(n); });
  db.databases?.().then(l => { for (const { name } of l) { const at = /~example-(\d+)$/.exec(name ?? '')?.[1]; if (at && Date.now() - at > day) drop(name); } }).catch(() => {});
}

/** start: the start page (seen only while nothing is saved). run: fills the app with the example, or a list of what to press for that (selectors, one after the other; [selector, words] types something). empty: needed where the start page stays when something is saved. */
export function peek(start, run, empty = () => true) {
  if (!inside) { offer(start, empty); return; }
  document.documentElement.classList.add('sb-inside'); const body = document.body, calm = {};
  if (alone) { const b = document.createElement('button'), p = document.createElement('p'); b.type = 'button'; b.textContent = SAY.own; b.onclick = () => { history.replaceState(null, '', location.pathname); location.reload(); }; p.className = 'sb-example-bar'; p.append(SAY.bar, ' ', b); body.prepend(p); }
  else {   // a page inside a page must not pull the reader down to it
    for (const k of ['focus', 'scrollIntoView']) { calm[k] = HTMLElement.prototype[k]; HTMLElement.prototype[k] = () => {}; } const back = () => { delete HTMLElement.prototype.scrollIntoView; HTMLElement.prototype.focus = calm.focus; }; for (const k of ['pointerdown', 'keydown']) addEventListener(k, back, { once: true, capture: true });
  }
  const from = Date.now(), wait = async () => { if (!body.dataset.ready && Date.now() - from < 4000) { setTimeout(wait, 60); return; } await (Array.isArray(run) ? press(run) : run()); setTimeout(() => { const note = document.getElementById('toast'); if (note) note.hidden = true; scrollTo(0, 0); body.dataset.example = '1'; }, 120); }; wait();
}
async function press(list) { for (const step of list) for (let i = 0; i < 60; i++) { const e = [...document.querySelectorAll(step[0].length > 1 ? step[0] : step)].find(x => x.getClientRects().length); if (e) { if (step[0].length > 1) { e.value = step[1]; e.dispatchEvent(new Event('input', { bubbles: true })); } else e.click(); await new Promise(r => setTimeout(r, 90)); break; } await new Promise(r => setTimeout(r, 50)); } }
function offer(start, empty) {
  const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, src = 'index.html#example'; let frame = null;
  const box = make('section', { className: 'sb-card sb-peek', hidden: true }, make('div', { className: 'sb-peek-top' }, make('h2', { textContent: SAY.title }), make('a', { href: src, target: '_blank', textContent: SAY.large })), make('p', { className: 'sb-muted', textContent: SAY.hint })); start.after(box);
  const look = () => { const on = start.getClientRects().length > 0 && empty(); if (box.hidden === !on) return; box.hidden = !on; if (on) { frame = make('iframe', { title: SAY.frame, loading: 'lazy', src }); box.append(frame); } else { frame?.remove(); frame = null; } };
  new ResizeObserver(look).observe(start); document.addEventListener('click', () => setTimeout(look, 250)); look();
}
