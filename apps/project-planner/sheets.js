// Tables: CSV, JSON and Excel. A sheet is { name, rows: [[string | number | boolean | null]] }.
import { parseXml, kid, kids, all, textOf, escape } from './xml.js';
import { openZip, makeZip } from './zip.js';

export function parseCsv(s) {
  s = s.replace(/^\ufeff/, ''); const hint = s.match(/^sep=(.)\r?\n/i); if (hint) s = s.slice(hint[0].length);
  let mark = hint?.[1]; if (!mark) { const count = { ',': 0, ';': 0, '\t': 0, '|': 0 }; let quoted = false, lines = 0; for (let i = 0; i < s.length && lines < 10; i++) { if (s[i] === '"') quoted = !quoted; else if (!quoted) { if (s[i] === '\n') lines++; if (s[i] in count) count[s[i]]++; } } mark = Object.keys(count).reduce((a, b) => (count[b] > count[a] ? b : a)); }
  const rows = []; let row = [], cell = '', quoted = false, fresh = true;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && fresh) { quoted = true; fresh = false; }
    else if (c === mark) { row.push(cell); cell = ''; fresh = true; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; fresh = true; }
    else { cell += c; fresh = false; }
  }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows;
}
export const toCsv = rows => rows.map(r => r.map(v => { const s = v == null ? '' : typeof v === 'boolean' ? String(v).toUpperCase() : String(v); return /[",\r\n]|^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n') + '\r\n';
/** Turns "12.5" into a number, but leaves codes such as 007, +234... and very long numbers as text. */
export const asNumber = v => (typeof v === 'string' && /^-?(0|[1-9]\d{0,14})(\.\d+)?(e[+-]?\d{1,2})?$/i.test(v) && v.replace(/\D/g, '').length <= 15 ? Number(v) : v);

export function rowsToObjects(rows) {
  const used = new Set(), names = (rows[0] ?? []).map((h, i) => { const base = String(h ?? '').trim() || 'column ' + (i + 1); let n = base; for (let k = 2; used.has(n); k++) n = `${base} ${k}`; used.add(n); return n; });
  return rows.slice(1).filter(r => r.some(v => v !== '' && v != null)).map(r => Object.fromEntries(names.map((n, i) => [n, r[i] === '' || r[i] == null ? null : asNumber(r[i])])));
}
export function objectsToRows(data) {
  if (data && !Array.isArray(data) && typeof data === 'object') { const lists = Object.values(data).filter(Array.isArray); data = lists.length === 1 && Object.keys(data).length <= 3 ? lists[0] : [data]; }
  if (!Array.isArray(data)) data = [data]; if (data.length && data.every(Array.isArray)) return data.map(r => r.map(plain));
  const names = new Set(), flat = data.map(o => { const out = {}; const walk = (v, path) => { if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) for (const k of Object.keys(v)) walk(v[k], path ? `${path}.${k}` : k); else { names.add(path || 'value'); out[path || 'value'] = plain(v); } }; walk(o, ''); return out; });
  const list = [...names]; return [list, ...flat.map(o => list.map(n => (Object.hasOwn(o, n) ? o[n] : null)))];
}
const plain = v => (v && typeof v === 'object' ? JSON.stringify(v) : v ?? null);

/* ---------- Excel ---------- */
const column = ref => [...ref.replace(/\d+/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const letters = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const isDate = code => /[dyhs]|m/i.test(code.replace(/"[^"]*"|\\.|\[(?!h|m|s)[^\]]*\]|_.|general|e[+-]/gi, ''));
/** Excel stores dates as days since 1900 (or 1904). */
export function excelDate(n, from1904) {
  const ms = Math.round((n + (from1904 ? 1462 : 0) - 25569 + (n < 60 && !from1904 ? 1 : 0)) * 86400) * 1000, s = new Date(ms).toISOString(); return n < 1 && n >= 0 ? s.slice(11, 19) : n % 1 ? s.slice(0, 19).replace('T', ' ') : s.slice(0, 10);
}
export async function readXlsx(bytes) {
  const zip = openZip(bytes); const bookText = zip && await zip.text('xl/workbook.xml'); if (!bookText) return null;
  const book = parseXml(bookText), rels = Object.fromEntries(all(parseXml(await zip.text('xl/_rels/workbook.xml.rels') ?? ''), 'Relationship').map(r => [r.a.Id, r.a.Target])), wide = /date1904="(1|true)"/.test(bookText);
  const run = si => all({ c: si.c.filter(x => x.n !== 'rPh') }, 't').map(textOf).join(''), shared = all(parseXml(await zip.text('xl/sharedStrings.xml') ?? ''), 'si').map(run), styles = parseXml(await zip.text('xl/styles.xml') ?? '');
  const own = Object.fromEntries(all(styles, 'numFmt').map(f => [f.a.numFmtId, f.a.formatCode ?? ''])), date = kids(all(styles, 'cellXfs')[0], 'xf').map(x => { const id = +x.a.numFmtId; return own[id] !== undefined ? isDate(own[id]) : (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (id >= 27 && id <= 36) || (id >= 50 && id <= 58); }), out = [];
  for (const s of all(book, 'sheet')) {
    const target = rels[s.a['r:id']]; if (!target) continue; const xml = await zip.text(target.startsWith('/') ? target.slice(1) : 'xl/' + target); if (!xml) continue; const rows = [];
    for (const r of kids(all(parseXml(xml), 'sheetData')[0], 'row')) {
      const at = r.a.r ? +r.a.r - 1 : rows.length, row = []; if (at > 1048576) continue;
      for (const c of kids(r, 'c')) {
        const x = c.a.r ? column(c.a.r) : row.length, raw = kid(c, 'v')?.c.length ? textOf(kid(c, 'v')) : null; if (x > 16384) continue; let v = null;
        if (c.a.t === 'inlineStr') v = run(kid(c, 'is') ?? { c: [] }); else if (raw === null) v = null; else if (c.a.t === 's') v = shared[+raw] ?? ''; else if (c.a.t === 'b') v = raw === '1'; else if (['str', 'e', 'd'].includes(c.a.t)) v = raw; else { const n = Number(Number(raw).toPrecision(15)); v = date[+c.a.s] && n >= 0 && n < 2958466 ? excelDate(n, wide) : n; }
        while (row.length < x) row.push(null); row[x] = v;
      }
      while (rows.length < at) rows.push([]); rows[at] = row;
    }
    while (rows.length && !rows.at(-1).some(v => v !== null && v !== '')) rows.pop(); const width = rows.reduce((n, r) => Math.max(n, r.length), 0); rows.forEach(r => { while (r.length < width) r.push(null); }); if (rows.length) out.push({ name: s.a.name ?? 'Sheet', rows });
  }
  return out;
}
const file = (name, s) => ({ name, data: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + s) }), M = 'http://schemas.openxmlformats.org/', O = M + 'officeDocument/2006/relationships';
/** sheets: [{ name, rows }]. Texts that are numbers become numbers; { text: '0123' } stays a text, for account numbers; { date: '2026-04-20 14:30' } becomes a real date. */
export async function writeXlsx(sheets) {
  const seen = new Set(), name = (s, i) => { const base = s.replace(/[\\/?*[\]:]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 28) || 'Sheet' + (i + 1); let n = base; for (let k = 2; seen.has(n.toLowerCase()); k++) n = base + ' ' + k; seen.add(n.toLowerCase()); return n; };
  let dates = false; const day = s => Date.parse(s.replace(' ', 'T').padEnd(11, 'T').padEnd(16, '00:00').slice(0, 19) + 'Z') / 864e5 + 25569;
  const cell = (v, x, y) => { if (v?.date) { const n = day(v.date); if (n >= 61) { dates = true; return `<c r="${letters(x)}${y + 1}" s="${n % 1 ? 2 : 1}"><v>${Number(n.toFixed(9))}</v></c>`; } v = { text: v.date }; } v = v?.text ?? asNumber(v); const r = `r="${letters(x)}${y + 1}"`; return v === null || v === undefined || v === '' ? '' : typeof v === 'number' && Number.isFinite(v) ? `<c ${r}><v>${v}</v></c>` : typeof v === 'boolean' ? `<c ${r} t="b"><v>${+v}</v></c>` : `<c ${r} t="inlineStr"><is><t xml:space="preserve">${escape(String(v).slice(0, 32767))}</t></is></c>`; };
  const list = sheets.map((s, i) => ({ name: name(s.name, i), rows: s.rows.slice(0, 1048576) }));
  const pages = list.map((s, i) => file(`xl/worksheets/sheet${i + 1}.xml`, `<worksheet xmlns="${M}spreadsheetml/2006/main"><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => cell(v, x, y)).join('')}</row>`).join('')}</sheetData></worksheet>`));
  return makeZip([
    file('[Content_Types].xml', `<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${list.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}${dates ? '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' : ''}</Types>`),
    file('_rels/.rels', `<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    file('xl/workbook.xml', `<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${O}"><sheets>${list.map((s, i) => `<sheet name="${escape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    file('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${M}package/2006/relationships">${list.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${O}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}${dates ? `<Relationship Id="rId${list.length + 1}" Type="${O}/styles" Target="styles.xml"/>` : ''}</Relationships>`),
    ...pages, ...(dates ? [file('xl/styles.xml', `<styleSheet xmlns="${M}spreadsheetml/2006/main"><fonts count="1"><font/></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf numFmtId="14" applyNumberFormat="1"/><xf numFmtId="22" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`)] : []),
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
