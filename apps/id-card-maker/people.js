// Lists of people from Excel, CSV or pasted text, and {words} that change for each person. No browser features, so it can be tested in Node.
import { parseCsv } from './sheets.js';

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
/** Everyone on the list, from doc's list, head, nameCol, tidy and serial: { columns, joined, people: [{ name, row: { column: value } }], blank, twice }. */
export function readPeople(doc, most = 3000) {
  const rows = readList(doc.list).slice(0, most + 1), head = doc.head && rows.length > 0, columns = (rows[0] ?? []).map((c, i) => (head && c) || `column ${i + 1}`), body = head ? rows.slice(1) : rows, first = columns.findIndex(c => FIRST.test(c)), last = columns.findIndex(c => LAST.test(c)), joined = head && first >= 0 && last >= 0; let col = doc.nameCol; if (col >= columns.length || col < -1) col = -1;
  if (col === -1 && !joined) { const exact = columns.findIndex(c => /^(full )?names?$/i.test(c)); col = Math.max(0, exact >= 0 ? exact : columns.findIndex(c => NAME.test(c))); }
  const people = [], seen = new Map(); let blank = 0; for (const r of body) { let name = col === -1 ? `${r[first]} ${r[last]}`.trim() : r[col] ?? ''; if (!name) { blank++; continue; } if (doc.tidy) name = tidyName(name); seen.set(name.toLowerCase(), (seen.get(name.toLowerCase()) ?? 0) + 1); people.push({ name, row: Object.fromEntries(columns.map((c, i) => [c.toLowerCase(), r[i] ?? ''])) }); }
  if (people.length > most) people.length = most; people.forEach((p, i) => { p.number = doc.serial ? nextNumber(doc.serial, i) : p.row.number ?? ''; }); return { columns, joined, col, people, blank, twice: [...seen.values()].filter(n => n > 1).length };
}

/* ---------- {words} that change per person ---------- */
/** Fills {name}, {number}, {date} and any column. Unknown ones stay as they are. */
export const fill = (text, person, doc) => text.replace(/\{([^{}\n]{1,60})\}/g, (all, k) => { const key = k.trim().toLowerCase(); if (Object.hasOwn(person.row, key)) return person.row[key]; return key === 'name' ? person.name : key === 'number' ? person.number : key === 'date' ? doc.texts?.date ?? '' : all; }).replace(/ +(?=[,.;:\n]|$)/g, '');
/** What needs a look before printing: { brackets, unknown: [..], empty: { column: count } }. */
export function gaps(texts, people) {
  const used = new Set(texts.flatMap(s => [...s.matchAll(/\{([^{}\n]{1,60})\}/g)].map(m => m[1].trim().toLowerCase()))), known = new Set(['name', 'number', 'date', ...Object.keys(people[0]?.row ?? {})]), empty = {};
  for (const k of used) if (people[0] && Object.hasOwn(people[0].row, k)) { const n = people.filter(p => !p.row[k]).length; if (n) empty[k] = n; } return { brackets: texts.some(s => /\[[^\]\n]+\]/.test(s)), unknown: [...used].filter(k => !known.has(k)), empty };
}
/** File names that are safe everywhere, and never the same twice. */
export function fileNames(people, word) { const used = new Set(); return people.map(p => { const base = `${p.name || word}`.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80) || word; let n = base; for (let i = 2; used.has(n.toLowerCase()); i++) n = `${base} (${i})`; used.add(n.toLowerCase()); return n; }); }
