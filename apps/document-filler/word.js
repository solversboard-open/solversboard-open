// Fills words into somebody's own Word file. Everything else in the file stays exactly as it is.
import { parseXml, escape, kid, kids, all } from './xml.js';
import { openZip, makeZip, pack } from './zip.js';
import { drawing } from './docs.js';
import { fillText, joinWords, tokens } from './logic.js';

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', enc = s => new TextEncoder().encode(s), DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', LINE = '\ue000', T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const THINGS = new Set(['w:drawing', 'w:pict', 'w:object', 'w:sym', 'w:footnoteReference', 'w:endnoteReference', 'm:oMath', 'w:instrText', 'w:ptab', 'mc:AlternateContent']), attrs = n => Object.entries(n.a).map(([k, v]) => ` ${k}="${escape(v).replace(/\n/g, '&#10;').replace(/\t/g, '&#9;')}"`).join('');
export const toXml = n => (typeof n === 'string' ? escape(n) : n.n === '' ? n.c.map(toXml).join('') : n.c.length ? `<${n.n}${attrs(n)}>${n.c.map(toXml).join('')}</${n.n}>` : `<${n.n}${attrs(n)}/>`);
const isLine = n => (n.n === 'w:br' && (!n.a['w:type'] || n.a['w:type'] === 'textWrapping')) || n.n === 'w:cr', node = (n, a, ...c) => ({ n, a, c });

/* ---------- getting a file ready ---------- */
/** Fields made by Word's own mail merge become plain {words}. */
function unfield(p) {
  const nameOf = s => /^\s*MERGEFIELD\s+(?:"([^"]+)"|(\S+))/i.exec(s), word = (m, look) => node('w:r', {}, ...(look ? [look] : []), node('w:t', { 'xml:space': 'preserve' }, `{${(m[1] ?? m[2]).replace(/_/g, ' ')}}`));
  const walk = n => {
    const out = []; let deep = 0, from = 0, code = '', look = null, after = false;
    for (const x of n.c) {
      if (x.n === 'w:fldSimple') { const m = nameOf(x.a['w:instr'] ?? ''); if (m) { out.push(word(m, all(x, 'w:rPr')[0])); continue; } } const mark = x.n === 'w:r' ? kid(x, 'w:fldChar')?.a['w:fldCharType'] : null;
      if (mark === 'begin') { if (!deep++) { from = out.length; code = ''; look = null; after = false; } } else if (mark === 'separate' && deep === 1) after = true; else if (deep && x.n === 'w:r') { if (deep === 1 && !after) code += kids(x, 'w:instrText').map(t => t.c.join('')).join(''); else if (after) look ??= kid(x, 'w:rPr') ?? null; }
      if (x.n && x.n !== 'w:r' && x.n !== 'w:rPr' && x.n !== 'w:pPr') walk(x); out.push(x); if (mark === 'end' && deep && !--deep) { const m = nameOf(code); if (m) out.splice(from, out.length, word(m, look ?? kid(out[from], 'w:rPr'))); }
    } n.c = out;
  }; walk(p);
}
/** Text pieces of one paragraph, without those of text boxes inside it. */
function pieces(p, out = []) { for (const x of p.c) { if (!x.n || x.n === 'w:p' || x.n === 'w:pPr' || x.n === 'w:rPr') continue; if (x.n === 'w:t') out.push(x); else if (isLine(x) || x.n === 'w:tab' || THINGS.has(x.n)) { out.push(null); if (THINGS.has(x.n)) continue; } else pieces(x, out); } return out; }
function ready(root, square) {
  const texts = []; for (const p of all(root, 'w:p')) { unfield(p); const l = pieces(p), s = joinWords(l.map(x => (x ? x.c.join('') : '\n')), square); l.forEach((x, i) => { if (x) { x.c = s[i] ? [s[i]] : []; x.a['xml:space'] = 'preserve'; } }); texts.push(s.join('')); }
  /* k: has words to fill, full: has something to see, t: has text or line breaks, s: the finished text of parts that never change */
  const mark = n => { if (!n.n) return; n.k = n.n === 'w:t' && tokens(n.c.join(''), square).length > 0; n.full = THINGS.has(n.n) || (n.n === 'w:t' && /\S/.test(n.c.join(''))); n.t = n.n === 'w:t' || isLine(n) || THINGS.has(n.n); for (const x of n.c) { mark(x); n.k ||= !!x.k; n.full ||= !!x.full; n.t ||= !!x.t; } }; for (const x of root.c) mark(x); return texts;
}

/* ---------- writing it for one person ---------- */
const sections = n => all(n, 'w:sectPr').map(toXml).join('');
function write(n, x) {
  if (!n.n) return escape(n); if (n.n === 'w:sectPr') return (n.s ??= toXml(n)); const open = x.gate.open;
  if (!n.k && (!x.para || !n.t)) { if (!open) { if (x.para) { return n.n === 'w:pPr' || n.n === 'w:rPr' || n.n.startsWith('w:bookmark') ? (n.s ??= toXml(n)) : ''; } if (x.row) x.row.touched = true; const s = n.n === 'w:p' || n.n === 'w:tbl' ? sections(n) : ''; return s ? `<w:p><w:pPr>${s}</w:pPr></w:p>` : ''; } if (x.row && n.full) x.row.full = true; return (n.s ??= toXml(n)); }
  const inside = () => n.c.map(c => write(c, x)).join(''), wrap = s => (s ? `<${n.n}${attrs(n)}>${s}</${n.n}>` : `<${n.n}${attrs(n)}/>`);
  if (n.n === 'w:t') {
    const q = x.para; q.x.gate = x.gate; q.x.line = q.lines.at(-1); let s = ''; for (const p of fillText(n.c.join(''), q.x)) { if (p.img) { x.signs = (x.signs ?? 0) + 1; s += x.main ? `</w:t>${drawing('sbSign', 90000 + x.signs, p.w, p.h)}<w:t xml:space="preserve">` : ''; continue; } s += p.text.split('\n').map(l => escape(l).replace(/\t/g, ' ')).join('</w:t><w:br/><w:t xml:space="preserve">'); } return s ? `<w:t xml:space="preserve">${s}</w:t>` : '';
  }
  if (isLine(n)) { if (!open) { x.para.lines.at(-1).touched = true; return ''; } x.para.lines.push({ touched: false, full: false }); return LINE; }
  if (THINGS.has(n.n)) { const q = x.para, l = q?.lines.at(-1); if (!open) { if (l) l.touched = true; return ''; } if (l) l.full = true; if (!n.k) return (n.s ??= toXml(n)); x.para = null; const row = x.row; x.row = null; const s = wrap(inside()); x.para = q; x.row = row; return s; }
  if (n.n === 'w:p') {
    const outer = x.para, q = x.para = { lines: [{ touched: !open, full: false }], x: { value: x.value, square: x.square } }; let s = inside(); x.para = outer; const gone = l => l.touched && !l.full, kept = q.lines.map((l, i) => (gone(l) ? -1 : i)).filter(i => i >= 0); if (x.row) { x.row.touched ||= q.lines.some(l => l.touched); x.row.full ||= q.lines.some(l => l.full); }
    if (!kept.length) { const own = kid(kid(n, 'w:pPr'), 'w:sectPr'); return own ? `<w:p><w:pPr>${toXml(own)}</w:pPr></w:p>` : ''; } let i = 0; const last = kept.at(-1), stay = new Set(kept); s = s.replaceAll(LINE, () => (stay.has(i) && i++ < last ? '<w:br/>' : (i++, ''))); return wrap(s);
  }
  if (n.n === 'w:tr') { const outer = x.row, r = x.row = { touched: false, full: false }, s = inside(); x.row = outer; if (outer) { outer.touched ||= r.touched; outer.full ||= r.full; } return r.touched && !r.full ? '' : wrap(s); }
  const s = inside(); if (n.n === 'w:tbl' && !s.includes('<w:tr')) return ''; if ((n.n === 'w:tc' && !/<\/w:p>$|<w:p(?: [^>]*)?\/>$/.test(s)) || (['w:txbxContent', 'w:hdr', 'w:ftr', 'w:sdtContent'].includes(n.n) && !s.includes('<w:p') && !s.includes('<w:r') && !s.includes('<w:t'))) return wrap(n.n === 'w:sdtContent' && x.para ? s : s + '<w:p/>'); return wrap(s);
}

/* ---------- opening ---------- */
const OLD = [0xd0, 0xcf, 0x11, 0xe0];
/** Opens a Word file: { texts, notes, blocksFile(), make(x), join(list, o) }, or { bad: 'old' | 'macro' | 'other' }. */
export async function openWord(bytes, square) {
  if (OLD.every((b, i) => bytes[i] === b)) return { bad: 'old' }; const zip = bytes[0] === 0x50 ? openZip(bytes) : null; let types = zip && await zip.text('[Content_Types].xml'); if (!types || !zip.names.includes('word/document.xml')) return { bad: 'other' }; if (/macroEnabled/.test(types)) return { bad: 'macro' };
  types = types.replace('wordprocessingml.template.main+xml', 'wordprocessingml.document.main+xml'); const parts = {}, texts = [], others = zip.names.filter(n => /^word\/(header|footer)\d*\.xml$/.test(n)), notes = {}; for (const n of ['word/document.xml', ...others]) { const root = parseXml(await zip.text(n)), t = ready(root, square); parts[n] = root; texts.push(...t); }
  const foot = (await Promise.all(['word/footnotes.xml', 'word/endnotes.xml'].map(n => zip.text(n)))).filter(Boolean).map(s => all(parseXml(s), 'w:t').map(t => t.c.join('')).join('')).join('\n'); if (tokens(foot, square).length) notes.foot = true;
  const main = parts['word/document.xml'], body = all(main, 'w:body')[0]; if (!body) return { bad: 'other' }; if (all(main, 'w:instrText').some(t => /^\s*(IF|NEXT|NEXTIF|SKIPIF|ASK|FILLIN|SET|MERGEREC|MERGESEQ)\b/i.test(t.c.join(''))) || all(main, 'w:fldSimple').some(t => /^\s*(IF|NEXT)/i.test(t.a['w:instr'] ?? ''))) notes.rules = true;
  const numbering = parseXml(await zip.text('word/numbering.xml') ?? ''), styles = parseXml(await zip.text('word/styles.xml') ?? ''), used = new Set(all(main, 'w:pStyle').map(s => s.a['w:val'])), bullets = new Set(all(numbering, 'w:abstractNum').filter(a => /^(bullet|none)$/.test(kid(kid(a, 'w:lvl'), 'w:numFmt')?.a['w:val'] ?? '')).map(a => a.a['w:abstractNumId'])), nums = Object.fromEntries(all(numbering, 'w:num').map(n => [n.a['w:numId'], kid(n, 'w:abstractNumId')?.a['w:val']]));
  if (all(styles, 'w:style').some(s => used.has(s.a['w:styleId']) && all(s, 'w:numId').some(i => nums[i.a['w:val']] !== undefined && !bullets.has(nums[i.a['w:val']])))) notes.styles = true;
  let settings = await zip.text('word/settings.xml'), setRels = await zip.text('word/_rels/settings.xml.rels'); const ours = {}; if (settings && /<w:mailMerge>/.test(settings)) { ours['word/settings.xml'] = settings.replace(/<w:mailMerge>[\s\S]*?<\/w:mailMerge>/, ''); if (setRels) ours['word/_rels/settings.xml.rels'] = setRels.replace(/<Relationship\s[^>]*\/(?:mailMergeSource|mailMergeHeaderSource)"[^>]*>/g, ''); }
  const rels = await zip.text('word/_rels/document.xml.rels') ?? `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`, addRel = (s, more) => (/<\/Relationships>\s*$/.test(s) ? s.replace(/<\/Relationships>\s*$/, more + '</Relationships>') : s.replace(/\/>\s*$/, `>${more}</Relationships>`)), whole = (root, s) => HEAD + (s ?? toXml(root));
  const writePart = (n, x) => HEAD + parts[n].c.map(c => write(c, { ...x, para: null, row: null, main: n === 'word/document.xml' })).join('');
  const addType = (s, more) => s.replace('</Types>', more + '</Types>'), png = s => (/Extension="png"/i.test(s) ? s : s.replace(/(<Types[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>'));
  let still = null; const rest = async skip => { still ??= zip.names.filter(n => !n.endsWith('/')).map(n => zip.raw(n)); return still.filter(f => !skip.has(f.name)); }, finish = async (mine, sign) => { const all = { ...ours, ...mine }, order = ['[Content_Types].xml', ...Object.keys(all).filter(n => n !== '[Content_Types].xml')], own = await Promise.all(order.map(n => pack({ name: n, data: enc(all[n]) }))); return makeZip([own[0], ...await rest(new Set([...order, 'word/media/sb-sign.png'])), ...own.slice(1), ...(sign ? [{ name: 'word/media/sb-sign.png', data: sign }] : [])], DOCX); };
  const withSign = (r, t, sign) => (sign ? [addRel(r, `<Relationship Id="sbSign" Type="${T}/image" Target="media/sb-sign.png"/>`), png(t)] : [r, t]);
  return {
    texts, notes, count: all(main, 'w:p').length,
    /** The file with its words joined together, for reading it as blocks. */
    plain: () => finish(Object.fromEntries([['[Content_Types].xml', types], ...Object.entries(parts).map(([n, p]) => [n, whole(p)])])),
    /** One finished file. gate: from gateFor in logic.js, sign: PNG bytes or null. */
    make(gate, sign) { const mine = {}; for (const n of Object.keys(parts)) { gate.gate.stack = []; mine[n] = writePart(n, gate); } [mine['word/_rels/document.xml.rels'], mine['[Content_Types].xml']] = withSign(rels, types, sign); return finish(mine, sign); },
    /** One file with a letter for everybody, each in its own section. gates: one function per person that gives its gate. odd: each letter starts on a right-hand page. */
    async join(gates, sign, { odd = false, step } = {}) {
      const last = kid(body, 'w:sectPr') ?? node('w:sectPr', {}), content = body.c.filter(c => c !== last), many = all({ n: '', a: {}, c: content }, 'w:sectPr').length > 0, own = others.filter(n => parts[n].c.some(c => c.k)), marks = [...new Set(all(main, 'w:bookmarkStart').map(b => b.a['w:name']))], source = toXml(main), wanted = marks.filter(m => m && m.length > 3 && source.split(m).length > 2), numIds = [...new Set(all(main, 'w:numId').map(i => i.a['w:val']))].filter(i => nums[i] !== undefined && !bullets.has(nums[i]));
      const relOf = Object.fromEntries([...rels.matchAll(/<Relationship\s[^>]*>/g)].map(m => [/Target="\/?(?:word\/)?([^"]+)"/.exec(m[0])?.[1], /\sId="([^"]+)"/.exec(m[0])?.[1]])); let newRels = '', newTypes = '', newNums = '', id = 100000, numAt = Math.max(0, ...Object.keys(nums).map(Number)); const mine = {}, bodies = [];
      const startOf = a => { const abs = all(numbering, 'w:abstractNum').find(x => x.a['w:abstractNumId'] === a); return kids(abs, 'w:lvl').map(l => `<w:lvlOverride w:ilvl="${l.a['w:ilvl']}"><w:startOverride w:val="${kid(l, 'w:start')?.a['w:val'] ?? 1}"/></w:lvlOverride>`).join(''); };
      /** How a section starts and that its pages count from one. */
      const opened = (s, k) => { const LATER = /<w:(cols|formProt|vAlign|noEndnote|titlePg|textDirection|bidi|rtlGutter|docGrid|printerSettings|sectPrChange)\b/, before = (t, re, add) => { const i = t.search(re); return i < 0 ? t.replace(/<\/w:sectPr>$/, add + '</w:sectPr>') : t.slice(0, i) + add + t.slice(i); }; s = s.replace(/^<w:sectPr([^>]*)\/>$/, '<w:sectPr$1></w:sectPr>').replace(/<w:type\b[^>]*\/>/, ''); if (k) s = before(s, /<w:(pgSz|pgMar|paperSrc|pgBorders|lnNumType|pgNumType|cols|formProt|vAlign|noEndnote|titlePg|textDirection|bidi|rtlGutter|docGrid|printerSettings|sectPrChange)\b/, `<w:type w:val="${odd ? 'oddPage' : 'nextPage'}"/>`); const m = /<w:pgNumType\b[^>]*\/>/.exec(s); return m ? s.replace(m[0], /w:start=/.test(m[0]) ? m[0] : m[0].replace('/>', ' w:start="1"/>')) : before(s, LATER, '<w:pgNumType w:start="1"/>'); };
      for (let k = 0; k < gates.length; k++) {
        const gate = gates[k](); let s = ''; const x = { ...gate, para: null, row: null, main: true, signs: k * 50 }; for (const c of content) s += write(c, x); let end = toXml(last);
        for (const n of own) { const g = gates[k](), base = n.slice(5), from = relOf[base]; if (!from) continue; const to = `${base.replace('.xml', '')}-sb${k + 1}.xml`; mine['word/' + to] = writePart(n, g); const r = await zip.text(`word/_rels/${base}.rels`); if (r) mine[`word/_rels/${to}.rels`] = r; newRels += `<Relationship Id="sb${from}k${k + 1}" Type="${T}/${/^header/.test(base) ? 'header' : 'footer'}" Target="${to}"/>`; newTypes += `<Override PartName="/word/${to}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${/^header/.test(base) ? 'header' : 'footer'}+xml"/>`; const swap = t => t.replace(/<w:(?:header|footer)Reference\b[^>]*>/g, y => y.replace(`r:id="${from}"`, `r:id="sb${from}k${k + 1}"`)); s = swap(s); end = swap(end); }
        s = s.replace(/ w14:(?:paraId|textId)="[^"]*"/g, '').replace(/<w:comment(?:RangeStart|RangeEnd|Reference)\b[^>]*\/>/g, '').replace(/(<wp:docPr\b[^>]*?\sid=")\d+"/g, (_, a) => `${a}${++id}"`); const kept = new Map(); s = s.replace(/<w:bookmarkStart\b[^>]*\/>/g, y => { const name = /w:name="([^"]*)"/.exec(y)?.[1]; if (!wanted.includes(name)) return ''; const old = /w:id="([^"]*)"/.exec(y)[1]; kept.set(old, ++id); return y.replace(`w:id="${old}"`, `w:id="${id}"`); }).replace(/<w:bookmarkEnd\b[^>]*\/>/g, y => { const old = /w:id="([^"]*)"/.exec(y)[1]; return kept.has(old) ? `<w:bookmarkEnd w:id="${kept.get(old)}"/>` : ''; }); if (k) for (const m of wanted) s = s.replaceAll(m, `${m}_${k + 1}`);
        if (k) for (const i of numIds) { numAt++; newNums += `<w:num w:numId="${numAt}"><w:abstractNumId w:val="${nums[i]}"/>${startOf(nums[i])}</w:num>`; s = s.replaceAll(`<w:numId w:val="${i}"/>`, `<w:numId w:val="#${numAt}"/>`); } s = s.replace(/w:val="#(\d+)"/g, 'w:val="$1"');
        if (many) { let first = true; s = s.replace(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g, y => { if (!first) return y; first = false; return opened(y, k); }); } else { end = opened(end, k); s = s.replace(/(<w:instrText[^>]*>[^<]*)NUMPAGES/g, '$1SECTIONPAGES'); }
        if (k < gates.length - 1) { const at = s.lastIndexOf('<w:p>') > s.lastIndexOf('<w:p ') ? s.lastIndexOf('<w:p>') : s.lastIndexOf('<w:p '), tail = at >= 0 ? s.slice(at) : '', simple = /^<w:p(?: [^>]*)?>(?:(?!<w:p[ >]).)*<\/w:p>$/s.test(tail) && !tail.includes('<w:sectPr'); if (!simple) s += `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${end}</w:pPr></w:p>`; else { const tag = /^<w:p(?: [^>]*)?>/.exec(tail)[0], more = tail.slice(tag.length); let done; if (/^<w:pPr\/>/.test(more)) done = `<w:pPr>${end}</w:pPr>` + more.slice(8); else if (more.startsWith('<w:pPr>')) { const cut = [more.indexOf('<w:pPrChange'), more.indexOf('</w:pPr>')].filter(i => i > 0).sort((a, b) => a - b)[0]; done = more.slice(0, cut) + end + more.slice(cut); } else done = `<w:pPr>${end}</w:pPr>` + more; s = s.slice(0, at) + tag + done; } } else s += end;
        bodies.push(s); if (step && k % 20 === 19) await step(k + 1);
      }
      const root = parts['word/document.xml'].c.find(c => c.n === 'w:document'); mine['word/document.xml'] = `${HEAD}<${root.n}${attrs(root)}>${root.c.filter(c => c !== body).map(toXml).join('')}<w:body>${bodies.join('')}</w:body></${root.n}>`; for (const n of others) if (!own.includes(n)) mine[n] = whole(parts[n]).replace(many ? /$^/ : /(<w:instrText[^>]*>[^<]*)NUMPAGES/g, '$1SECTIONPAGES'); if (!many) for (const n of Object.keys(mine)) if (/-sb\d+\.xml$/.test(n)) mine[n] = mine[n].replace(/(<w:instrText[^>]*>[^<]*)NUMPAGES/g, '$1SECTIONPAGES');
      for (const n of own) mine[n] = writePart(n, gates[0]()); if (newNums) { const s = await zip.text('word/numbering.xml'), i = s.lastIndexOf('</w:num>') + 8; mine['word/numbering.xml'] = s.slice(0, i) + newNums + s.slice(i); } [mine['word/_rels/document.xml.rels'], mine['[Content_Types].xml']] = withSign(newRels ? addRel(rels, newRels) : rels, newTypes ? addType(types, newTypes) : types, sign); return finish(mine, sign);
    },
  };
}
