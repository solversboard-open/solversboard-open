// The page people type on: blocks (see docs.js) to a page and back. Only p, headings, lists, bold and underline are kept.
const make = (tag, ...kids) => { const e = document.createElement(tag); e.append(...kids); return e; };
const pieces = c => { const out = c.map(p => { if (p.br) return make('br'); let e = document.createTextNode(p.text.replace(/  /g, ' \u00a0')); if (p.u) e = make('u', e); if (p.b) e = make('b', e); return e; }); if (!c.length || c.at(-1).br) out.push(make('br')); return out; };
export function toNodes(blocks) {
  const out = [], lists = []; for (const b of blocks) {
    if (b.t === 'li') { const tag = b.ordered ? 'ol' : 'ul', at = Math.min(b.level ?? 0, lists.length); lists.length = Math.min(lists.length, at + 1); let l = lists[at]; if (!l || l.localName !== tag) { l = make(tag); if (at) (lists[at - 1].lastElementChild ?? lists[at - 1]).append(l); else out.push(l); lists[at] = l; } l.append(make('li', ...pieces(b.c))); if (b.align) l.lastElementChild.style.textAlign = b.align; continue; }
    lists.length = 0; const e = make(b.t === 'h' ? (b.level === 1 ? 'h3' : 'h4') : 'p', ...pieces(b.c ?? [])); if (b.align) e.style.textAlign = b.align; out.push(e);
  } return out;
}
export function fromNodes(root) {
  const out = []; let now = null;
  const end = keep => { if (!now) return; const c = []; for (const p of now.c) { const q = c.at(-1); if (!p.br && q && !q.br && !!q.b === !!p.b && !!q.u === !!p.u) q.text += p.text; else c.push(p); } if (c.length && c.at(-1).br) c.pop(); if (c.length || keep) { const { c: _, ...rest } = now; out.push({ ...rest, c: c.filter(p => p.br || p.text) }); } now = null; }, begin = b => { end(false); now = { ...b, c: [] }; }, side = (e, was) => { const a = e.style?.textAlign || e.getAttribute('align') || ''; return a === 'center' || a === 'right' ? a : a === 'left' || a === 'start' || a === 'justify' ? '' : was; };
  const walk = (n, look, block) => {
    for (const x of n.childNodes) {
      if (x.nodeType === 3) { const text = x.data.replace(/\u00a0/g, ' ').replace(/[\r\n\t]+/g, ' ').replace(/\u200b/g, ''); if (!now) { if (!text.trim()) continue; begin(block); } if (text) now.c.push({ text, ...(look.b && { b: true }), ...(look.u && { u: true }) }); continue; } if (x.nodeType !== 1) continue; const t = x.localName;
      if (t === 'br') { if (!now) { begin(block); end(true); } else now.c.push({ br: true }); continue; } if (t === 'ul' || t === 'ol') { end(false); walk(x, look, { ...block, t: 'li', level: block.t === 'li' ? block.level + 1 : 0, ordered: t === 'ol' }); end(false); continue; }
      if (/^(p|div|h[1-6]|li|blockquote|section|article|pre|tr|table|tbody)$/.test(t)) { const align = side(x, block.align), own = { ...(/^h[1-6]$/.test(t) ? { t: 'h', level: t === 'h4' || t === 'h5' || t === 'h6' ? 2 : 1 } : block), ...(align ? { align } : { align: undefined }) }; if (!own.align) delete own.align; const had = out.length; begin(own); const mine = now; walk(x, look, own); if (now) end(now === mine && t !== 'div' ? true : out.length === had); continue; }
      const weight = x.style?.fontWeight, line = x.style?.textDecorationLine || x.style?.textDecoration || ''; walk(x, { b: weight ? weight === 'bold' || +weight >= 600 : look.b || t === 'b' || t === 'strong', u: look.u || t === 'u' || /underline/.test(line) }, block);
    }
  }; walk(root, {}, { t: 'p' }); end(false); return out;
}
