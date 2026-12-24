// Keeps an app's documents in this browser (localStorage). Every save reads the newest copy first, so two open tabs don't undo each other.
export class Keep {
  /** onOther runs when another tab saved something. */
  constructor(key, onOther) { this.key = key; this.docs = this.read(); if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === key || e.key === null) { this.docs = this.read(); onOther?.(); } }); }
  read() { try { const s = JSON.parse(localStorage.getItem(this.key)); return Array.isArray(s?.docs) ? s.docs : []; } catch { return []; } }
  /** Changes the newest copy. Returns false when the browser has no room or refuses to save; the change then stays in memory only. */
  change(edit) { const now = this.failed ? this.docs : this.read(); this.docs = edit(now) ?? now; try { localStorage.setItem(this.key, JSON.stringify({ docs: this.docs })); this.failed = false; } catch { this.failed = true; } return !this.failed; }
  put(doc) { const copy = structuredClone(doc); return this.change(docs => { const i = docs.findIndex(d => d.id === doc.id); if (i < 0) docs.push(copy); else docs[i] = copy; }); }
  drop(id) { return this.change(docs => docs.filter(d => d.id !== id)); }
  /** Adds documents from a backup; the newest version of each wins. Returns how many were added or updated. */
  merge(extra) { let n = 0; this.change(docs => { for (const d of extra) { const i = docs.findIndex(x => x.id === d.id); if (i < 0) docs.push(d); else if ((d.changed ?? 0) > (docs[i].changed ?? 0)) docs[i] = d; else continue; n++; } }); return n; }
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
