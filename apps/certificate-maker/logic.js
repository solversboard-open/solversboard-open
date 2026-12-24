// The certificate itself. No browser features, so it can be tested in Node.
import { gaps } from './people.js';

export const KINDS = ['completion', 'achievement', 'participation', 'attendance', 'appreciation', 'training', 'award'];
export const DESIGNS = ['classic', 'engraved', 'modern', 'waves', 'simple', 'band', 'own'];
export const TEXTS = ['org', 'title', 'lead', 'body', 'date', 'dateLabel', 'seal'];
export const MOST = 3000;
export const newCertificate = (id, words, { paper = 'a4', date = '' } = {}) => ({ id, changed: 0, label: '', kind: 'completion', paper, tall: false, design: 'classic', main: '#1f2a5c', accent: '#b8892f', tint: '#ffffff', back: '', nameFont: 'script', texts: { org: '', title: words.title, lead: words.lead, body: words.body, date, dateLabel: words.dateLabel, seal: '' }, showSeal: true, name: '', list: '', head: true, nameCol: -1, tidy: false, serial: '', qr: '', logos: ['', ''], signs: [{ name: '', role: words.signature ?? '', picture: '' }], moves: {} });

export const single = doc => ({ name: doc.name.trim(), row: {}, number: doc.serial });
export const problems = (doc, people) => gaps([doc.texts.org, doc.texts.title, doc.texts.lead, doc.texts.body, doc.qr, ...doc.signs.flatMap(s => [s.name, s.role])], people);

/* ---------- saved certificates ---------- */
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), hex = (v, or) => (/^#[\da-f]{6}$/i.test(v) ? v.toLowerCase() : or), pic = v => (typeof v === 'string' && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(v) && v.length < 3e6 ? v : ''), one = (v, list) => (list.includes(v) ? v : list[0]);
/** Makes a saved or restored certificate safe to use, or returns null. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.texts) return null; const n = newCertificate(d.id.slice(0, 40), { title: '', lead: '', body: '', dateLabel: '' }); n.changed = Number(d.changed) || 0; n.label = str(d.label, 80); n.kind = one(d.kind, KINDS); n.paper = one(d.paper, ['a4', 'letter']); n.design = one(d.design, DESIGNS); n.nameFont = one(d.nameFont, ['script', 'serif', 'bold']); n.main = hex(d.main, n.main); n.accent = hex(d.accent, n.accent); n.tint = hex(d.tint, n.tint); n.back = pic(d.back);
  n.tall = d.tall === true; n.showSeal = d.showSeal !== false; n.head = d.head !== false; n.tidy = d.tidy === true; for (const k of TEXTS) n.texts[k] = str(d.texts[k], 2000); n.name = str(d.name, 300); n.list = str(d.list, 2e6); n.serial = str(d.serial, 60); n.qr = str(d.qr, 500); n.nameCol = Number.isInteger(d.nameCol) ? d.nameCol : -1; n.logos = [0, 1].map(i => pic(d.logos?.[i]));
  n.signs = (Array.isArray(d.signs) ? d.signs : []).slice(0, 3).map(s => ({ name: str(s?.name, 200), role: str(s?.role, 200), picture: pic(s?.picture) })); for (const [k, m] of Object.entries(d.moves ?? {})) if (/^[a-z]+\d?$/.test(k) && [m?.x, m?.y, m?.s].every(Number.isFinite)) n.moves[k] = { x: m.x, y: m.y, s: Math.min(4, Math.max(0.25, m.s)) }; return n;
}
export const readBackup = d => (d?.app === 'certificate-maker' && Array.isArray(d.certificates) ? d.certificates.map(clean).filter(Boolean) : null);
