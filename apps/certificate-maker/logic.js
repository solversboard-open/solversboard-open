// The certificate itself, the list of names and the {words} that change per person. No browser features, so it can be tested in Node.
import { parseCsv } from './sheets.js';

export const KINDS = ['completion', 'achievement', 'participation', 'attendance', 'appreciation', 'training', 'award'];
export const DESIGNS = ['classic', 'engraved', 'modern', 'waves', 'simple', 'band', 'own'];
export const TEXTS = ['org', 'title', 'lead', 'body', 'date', 'dateLabel', 'seal'];
export const MOST = 3000;
export const newCertificate = (id, words, { paper = 'a4', date = '' } = {}) => ({ id, changed: 0, label: '', kind: 'completion', paper, tall: false, design: 'classic', main: '#1f2a5c', accent: '#b8892f', tint: '#ffffff', back: '', nameFont: 'script', texts: { org: '', title: words.title, lead: words.lead, body: words.body, date, dateLabel: words.dateLabel, seal: '' }, showSeal: true, name: '', list: '', head: true, nameCol: -1, tidy: false, serial: '', qr: '', logos: ['', ''], signs: [{ name: '', role: words.signature ?? '', picture: '' }], moves: {} });

/* ---------- the list ---------- */
const flat = v => String(v ?? '').replace(/[\t\r\n]+/g, ' ').trim(), NAME = /\b(full ?names?|names?|student|participant|recipient|attendee|employee|nom|nombre|nome|jina|orúkọ|suna|aha)\b/i, FIRST = /^(first|given|other) ?names?$/i, LAST = /^(last|family|sur) ?names?$/i;
/** Rows from a file become the text people see and edit: one person per line, columns with tabs between them. */
export const rowsToText = rows => rows.map(r => r.map(flat).join('\t').trimEnd()).filter(l => l.trim()).join('\n');
/** Pasted lines: from a spreadsheet (tabs), from a CSV file with headings, or just names. */
export function readList(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return []; if (lines.some(l => l.includes('\t'))) return pad(lines.map(l => l.split('\t').map(flat)));
  if (lines.length > 1 && /[,;]/.test(lines[0]) && lines[0].split(/[,;]/).some(c => NAME.test(c) || FIRST.test(c.trim()))) { const rows = parseCsv(lines.join('\n')); if (rows[0].length > 1) return pad(rows.map(r => r.map(flat))); } return lines.map(l => [flat(l)]);
}
const pad = rows => { const n = Math.max(...rows.map(r => r.length)); return rows.map(r => [...r, ...Array(n - r.length).fill('')]); };
export const looksLikeHeading = rows => rows.length > 1 && rows[0].some(c => c.length < 30 && (NAME.test(c) || FIRST.test(c) || LAST.test(c)));
/** ADA OBI and ada obi become Ada Obi. Names that already mix capitals are left alone. */
export const tidyName = s => (s !== s.toUpperCase() && s !== s.toLowerCase() ? s : s.toLowerCase().replace(/(^|[\s\-'’.(])(\p{L}\p{M}*)/gu, (_, a, b) => a + b.toUpperCase()));
/** ABC/2026/009 -> ABC/2026/010: counts on in the last group of digits. */
export function nextNumber(first, by) { const m = /^([\s\S]*?)(\d+)(\D*)$/.exec(first); if (!m) return by ? `${first}${by + 1}` : first; return m[1] + String(BigInt(m[2]) + BigInt(by)).padStart(m[2].length, '0') + m[3]; }
/** Everyone on the list: { columns, joined, people: [{ name, row: { column: value } }], blank, twice }. */
export function readPeople(doc) {
  const rows = readList(doc.list).slice(0, MOST + 1), head = doc.head && rows.length > 0, columns = (rows[0] ?? []).map((c, i) => (head && c) || `column ${i + 1}`), body = head ? rows.slice(1) : rows, first = columns.findIndex(c => FIRST.test(c)), last = columns.findIndex(c => LAST.test(c)), joined = head && first >= 0 && last >= 0; let col = doc.nameCol; if (col >= columns.length || col < -1) col = -1;
  if (col === -1 && !joined) { const exact = columns.findIndex(c => /^(full )?names?$/i.test(c)); col = Math.max(0, exact >= 0 ? exact : columns.findIndex(c => NAME.test(c))); }
  const people = [], seen = new Map(); let blank = 0; for (const r of body) { let name = col === -1 ? `${r[first]} ${r[last]}`.trim() : r[col] ?? ''; if (!name) { blank++; continue; } if (doc.tidy) name = tidyName(name); seen.set(name.toLowerCase(), (seen.get(name.toLowerCase()) ?? 0) + 1); people.push({ name, row: Object.fromEntries(columns.map((c, i) => [c.toLowerCase(), r[i] ?? ''])) }); }
  if (people.length > MOST) people.length = MOST; people.forEach((p, i) => { p.number = doc.serial ? nextNumber(doc.serial, i) : p.row.number ?? ''; }); return { columns, joined, col, people, blank, twice: [...seen.values()].filter(n => n > 1).length };
}
export const single = doc => ({ name: doc.name.trim(), row: {}, number: doc.serial });

/* ---------- {words} that change per person ---------- */
/** Fills {name}, {number}, {date} and any column. Unknown ones stay as they are. */
export const fill = (text, person, doc) => text.replace(/\{([^{}\n]{1,60})\}/g, (all, k) => { const key = k.trim().toLowerCase(); if (Object.hasOwn(person.row, key)) return person.row[key]; return key === 'name' ? person.name : key === 'number' ? person.number : key === 'date' ? doc.texts.date : all; }).replace(/ +(?=[,.;:\n]|$)/g, '');
/** Things to look at before printing: { brackets, unknown: [..], empty: { column: count } }. */
export function problems(doc, people) {
  const all = [doc.texts.org, doc.texts.title, doc.texts.lead, doc.texts.body, doc.qr, ...doc.signs.flatMap(s => [s.name, s.role])], used = new Set(all.flatMap(s => [...s.matchAll(/\{([^{}\n]{1,60})\}/g)].map(m => m[1].trim().toLowerCase()))), known = new Set(['name', 'number', 'date', ...Object.keys(people[0]?.row ?? {})]), empty = {};
  for (const k of used) if (people[0] && Object.hasOwn(people[0].row, k)) { const n = people.filter(p => !p.row[k]).length; if (n) empty[k] = n; } return { brackets: all.some(s => /\[[^\]\n]+\]/.test(s)), unknown: [...used].filter(k => !known.has(k)), empty };
}
/** File names that are safe everywhere, and never the same twice. */
export function fileNames(people, word) { const used = new Set(); return people.map(p => { const base = `${p.name || word}`.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80) || word; let n = base; for (let i = 2; used.has(n.toLowerCase()); i++) n = `${base} (${i})`; used.add(n.toLowerCase()); return n; }); }

/* ---------- saved certificates ---------- */
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), hex = (v, or) => (/^#[\da-f]{6}$/i.test(v) ? v.toLowerCase() : or), pic = v => (typeof v === 'string' && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(v) && v.length < 3e6 ? v : ''), one = (v, list) => (list.includes(v) ? v : list[0]);
/** Makes a saved or restored certificate safe to use, or returns null. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.texts) return null; const n = newCertificate(d.id.slice(0, 40), { title: '', lead: '', body: '', dateLabel: '' }); n.changed = Number(d.changed) || 0; n.label = str(d.label, 80); n.kind = one(d.kind, KINDS); n.paper = one(d.paper, ['a4', 'letter']); n.design = one(d.design, DESIGNS); n.nameFont = one(d.nameFont, ['script', 'serif', 'bold']); n.main = hex(d.main, n.main); n.accent = hex(d.accent, n.accent); n.tint = hex(d.tint, n.tint); n.back = pic(d.back);
  n.tall = d.tall === true; n.showSeal = d.showSeal !== false; n.head = d.head !== false; n.tidy = d.tidy === true; for (const k of TEXTS) n.texts[k] = str(d.texts[k], 2000); n.name = str(d.name, 300); n.list = str(d.list, 2e6); n.serial = str(d.serial, 60); n.qr = str(d.qr, 500); n.nameCol = Number.isInteger(d.nameCol) ? d.nameCol : -1; n.logos = [0, 1].map(i => pic(d.logos?.[i]));
  n.signs = (Array.isArray(d.signs) ? d.signs : []).slice(0, 3).map(s => ({ name: str(s?.name, 200), role: str(s?.role, 200), picture: pic(s?.picture) })); for (const [k, m] of Object.entries(d.moves ?? {})) if (/^[a-z]+\d?$/.test(k) && [m?.x, m?.y, m?.s].every(Number.isFinite)) n.moves[k] = { x: m.x, y: m.y, s: Math.min(4, Math.max(0.25, m.s)) }; return n;
}
export const readBackup = d => (d?.app === 'certificate-maker' && Array.isArray(d.certificates) ? d.certificates.map(clean).filter(Boolean) : null);
