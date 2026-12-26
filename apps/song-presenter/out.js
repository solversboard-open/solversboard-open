// The big screen, the singers' view and showing on this device. Windows of this app talk by messages, so it also works from a folder on the disk.
import { paint, paintStage } from './layout.js';
const APP = 'sb-song-presenter', to = location.origin === 'null' || location.protocol === 'file:' ? '*' : location.origin, ours = e => e.data?.app === APP && (to === '*' || e.origin === location.origin);
/** Two canvases on top of each other: a change fades from one to the other. role: 'screen' or 'stage'. */
export class Show {
  constructor(box, role, label) { this.box = box; this.role = role; this.label = label; this.blobs = new Map(); this.pics = new Map(); this.view = null; this.turn = 0; this.layers = [0, 1].map(() => { const c = document.createElement('canvas'); c.setAttribute('role', 'img'); box.prepend(c); return c; }); this.top = 0; this.get = id => this.pics.get(id) ?? null; this.size = () => { this.draw(this.layers[this.top]); }; addEventListener('resize', this.size); this.tick = setInterval(() => { if (this.view && (this.role === 'stage' || this.view.end !== undefined)) this.draw(this.layers[this.top]); }, 250); }
  /** Keeps the files, but only a few of them opened, because opened pictures need much memory. */
  async take(pics, view) { for (const [id, b] of Object.entries(pics ?? {})) this.blobs.set(id, b); const turn = ++this.turn; for (const id of view.needs) if (!this.pics.has(id) && this.blobs.has(id)) try { this.pics.set(id, await createImageBitmap(this.blobs.get(id))); } catch { /* not a picture */ } if (turn !== this.turn) return; for (const id of [...this.pics.keys()]) if (this.pics.size > 5 && !view.needs.includes(id) && !this.view?.needs?.includes(id)) { this.pics.get(id).close?.(); this.pics.delete(id); } this.show(view); }
  draw(c) { const k = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(this.box.clientWidth * k)), h = Math.max(1, Math.round(this.box.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } if (this.view) (this.role === 'stage' ? paintStage(c.getContext('2d'), w, h, this.view) : paint(c.getContext('2d'), w, h, this.view, this.get)); }
  /** Shows a view. The words also go into the label, for screen readers. */
  show(view) {
    const was = this.view; this.view = view; const same = was && was.key === view.key && was.mode === view.mode; if (same || this.role === 'stage' || !view.set.fade || !was) { this.draw(this.layers[this.top]); this.layers[this.top].style.opacity = 1; } else { const next = this.layers[1 - this.top]; this.draw(next); this.box.insertBefore(next, null); this.box.append(...[...this.box.children].filter(e => e.tagName !== 'CANVAS')); next.style.transition = 'none'; next.style.opacity = 0; next.getBoundingClientRect(); next.style.transition = 'opacity .3s linear'; next.style.opacity = 1; this.top = 1 - this.top; }
    this.layers[this.top].ariaLabel = view.mode === 'show' ? view.says : this.label; this.layers[1 - this.top].ariaLabel = '';
  }
  end() { clearInterval(this.tick); removeEventListener('resize', this.size); for (const c of this.layers) c.remove(); for (const p of this.pics.values()) p.close?.(); }
}
export const roleHere = () => { const m = /^#(screen|stage)$/.exec(location.hash); return m ? m[1] : null; };
/** Runs in the window for the projector or the singers. */
export function runScreen(role, { hint, alone, label }) {
  document.documentElement.classList.add('out'); const box = document.createElement('div'), note = document.createElement('button'); box.id = 'out'; note.type = 'button'; note.id = 'out-hint'; note.textContent = window.opener ? hint : alone; box.append(note); document.body.replaceChildren(box); const show = new Show(box, role, label), tell = m => { try { window.opener?.postMessage({ app: APP, role, ...m }, to); } catch { /* the app was closed */ } };
  addEventListener('message', async e => { if (e.source !== window.opener || !ours(e) || !e.data.view) return; await show.take(e.data.pics, e.data.view); document.body.dataset.shown = show.view.key; document.title = e.data.title; });
  const full = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* not allowed: the window can be made large by hand */ } }, look = () => { note.hidden = !!document.fullscreenElement || (window.opener && innerHeight >= screen.height); }; document.addEventListener('fullscreenchange', look); addEventListener('resize', look); note.onclick = e => { e.stopPropagation(); full(); }; box.ondblclick = full; look();
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'f' || e.key === 'F') { full(); e.preventDefault(); return; } if (e.key === 'Escape' || e.key === 'Tab' || (e.target === note && (e.key === 'Enter' || e.key === ' '))) return; e.preventDefault(); tell({ key: e.key }); });
  tell({ hello: true }); setInterval(() => tell({ alive: true }), 1500); addEventListener('pagehide', () => tell({ bye: true })); let hide = 0; addEventListener('mousemove', () => { box.style.cursor = ''; clearTimeout(hide); hide = setTimeout(() => { box.style.cursor = 'none'; }, 2000); });
}
/** The operator's side. onChange: a window came or went. onKey: a key was pressed in one of them. */
export class Outputs {
  constructor(onChange, onKey, onNew) { this.wins = new Map(); this.onChange = onChange; addEventListener('message', e => { if (!ours(e) || !['screen', 'stage'].includes(e.data.role) || e.source === window) return; const r = e.data.role, w = this.wins.get(r); if (e.data.bye) { if (w?.win === e.source) { w.at = 0; setTimeout(() => this.check(), 700); } return; } if (e.data.key) { onKey(e.data.key); return; } const fresh = !w || w.win !== e.source || e.data.hello || !w.at; if (fresh) this.wins.set(r, { win: e.source, at: Date.now(), sent: new Set() }); else w.at = Date.now(); if (fresh) { onNew(r); onChange(); } }); setInterval(() => this.check(), 1500); }
  check() { for (const [r, w] of this.wins) if (w.win.closed || (!w.at)) { this.wins.delete(r); this.onChange(); } }
  has(r) { return !!this.wins.get(r)?.at; }
  /** Opens the window, on the second screen when the browser can tell where it is. Returns 'open', 'blocked' or 'place' (drag it over yourself). */
  async open(r) {
    if (this.has(r)) { this.wins.get(r).win.focus(); return 'open'; } let at = null; try { if (window.getScreenDetails && screen.isExtended) { const s = await window.getScreenDetails(), l = s.screens.filter(x => x !== s.currentScreen); at = l[r === 'stage' ? l.length - 1 : 0] ?? null; if (r === 'stage' && l.length < 2) at = null; } } catch { /* the person said no */ }
    const size = at ? `left=${at.availLeft},top=${at.availTop},width=${at.availWidth},height=${at.availHeight}` : `width=${Math.round(Math.min(960, screen.availWidth * 0.7))},height=${Math.round(Math.min(560, screen.availHeight * 0.7))}`, w = window.open(location.href.split('#')[0] + '#' + r, `${APP}-${r}`, 'popup,' + size); return w ? (at ? 'open' : 'place') : 'blocked';
  }
  /** blobs: all pictures the view may need. Each window gets every picture once. */
  send(r, view, blobs, title) { const w = this.wins.get(r); if (!w) return; const pics = {}; for (const [id, b] of Object.entries(blobs)) if (!w.sent.has(id)) { pics[id] = b; w.sent.add(id); } try { w.win.postMessage({ app: APP, view, pics, title }, to); } catch (e) { console.warn(e?.message); } }
  close(r) { this.wins.get(r)?.win.close(); }
}
