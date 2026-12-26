// The page people type on: blocks of a part to a page and back. Citations, links and footnotes are small chips; tables, pictures and signature lines are cards. Both carry their data with them.
const make = (tag, ...kids) => { const e = document.createElement(tag); e.append(...kids); return e; };
/** A chip for { cite }, { ref } or { note }. */
export function chip(x, label) { const e = make('span', label(x)); e.className = `ch ${x.cite ? 'cite' : x.note ? 'fnote' : 'link'}`; e.contentEditable = 'false'; e.dataset.x = JSON.stringify(x); return e; }
/** A card for a table, picture, signature lines or a new page. */
export function card(b, draw) { const e = make('div'); e.className = 'thing ' + b.t; e.contentEditable = 'false'; e.dataset.x = JSON.stringify(b); draw(e, b); return e; }
const inside = (c, label) => { const out = c.flatMap((x, i) => { if (x.br) return [make('br')]; if (x.cite || x.ref || x.note) return [chip(x, label), ...(i === c.length - 1 ? ['\u200b'] : [])]; let e = document.createTextNode(x.text.replace(/ {2}/g, ' \u00a0')); if (x.v) e = make(x.v, e); if (x.u) e = make('u', e); if (x.i) e = make('i', e); if (x.b) e = make('b', e); return [e]; }); if (!c.length || c.at(-1).br) out.push(make('br')); return out; };
export function toNodes(blocks, { label, draw }) {
  const out = [], lists = []; for (const b of blocks) {
    if (b.t === 'li') { const tag = b.ordered ? 'ol' : 'ul', at = Math.min(b.level ?? 0, lists.length); lists.length = Math.min(lists.length, at + 1); let l = lists[at]; if (!l || l.localName !== tag) { l = make(tag); if (at) (lists[at - 1].lastElementChild ?? lists[at - 1]).append(l); else out.push(l); lists[at] = l; } l.append(make('li', ...inside(b.c, label))); continue; }
    lists.length = 0; if (['table', 'pic', 'sign', 'next'].includes(b.t)) { out.push(card(b, draw)); continue; } const e = make(b.t === 'h' ? (b.level === 1 ? 'h3' : 'h4') : b.t === 'quote' ? 'blockquote' : 'p', ...inside(b.c, label)); if (b.id) e.dataset.id = b.id; if (b.align) e.style.textAlign = b.align; out.push(e);
  } return out;
}
export const read = e => { try { return JSON.parse(e.dataset.x); } catch { return null; } };
export function fromNodes(root) {
  const out = [], ids = new Set(); let now = null;
  const end = keep => { if (!now) return; const c = now.c; while (c.length && c.at(-1).br) c.pop(); if (c.length || keep) out.push(now); now = null; }, begin = b => { end(false); now = { ...b, c: [] }; };
  const walk = (n, look, own) => {
    for (const x of n.childNodes) {
      if (x.nodeType === 3) { const s = x.data.replace(/\u00a0/g, ' ').replace(/[\r\n\t]+/g, ' ').replace(/[\u200b\ufeff]/g, ''); if (!now) { if (!s.trim()) continue; begin(own); } if (s) now.c.push({ text: s, ...look }); continue; } if (x.nodeType !== 1) continue; const tag = x.localName;
      if (x.dataset?.x) { const d = read(x); if (!d) continue; if (d.t) { end(false); out.push(d); continue; } if (!now) begin(own); now.c.push(d); continue; }
      if (tag === 'br') { if (!now) { begin(own); end(true); } else now.c.push({ br: true }); continue; } if (tag === 'ul' || tag === 'ol') { end(false); walk(x, look, { t: 'li', level: own.t === 'li' ? own.level + 1 : 0, ordered: tag === 'ol' }); end(false); continue; }
      if (/^(p|div|h[1-6]|li|blockquote|section|article|pre|tr|table|tbody)$/.test(tag)) {
        const side = x.style?.textAlign, h = /^h([1-6])$/.exec(tag), mine = h ? { t: 'h', level: +h[1] <= 3 ? 1 : 2 } : tag === 'blockquote' ? { t: 'quote' } : tag === 'li' ? own : tag === 'p' && own.t !== 'li' && own.t !== 'quote' ? { t: 'p' } : own; if (h) { const id = x.dataset.id; if (id && !ids.has(id)) { ids.add(id); mine.id = id; } } const it = { ...mine, ...(side === 'center' || side === 'right' ? { align: side } : {}) }, had = out.length; begin(it); const m = now; walk(x, h ? {} : look, it); if (now) end(now === m && tag !== 'div' && tag !== 'li' ? true : out.length === had); continue;
      }
      const st = x.style ?? {}, w = st.fontWeight, next = { ...look }; if (tag === 'b' || tag === 'strong' || w === 'bold' || +w >= 600) next.b = true; else if (w) delete next.b; if (tag === 'i' || tag === 'em' || st.fontStyle === 'italic') next.i = true; else if (st.fontStyle === 'normal') delete next.i; if (tag === 'u' || /underline/.test(st.textDecorationLine || st.textDecoration || '')) next.u = true; if (tag === 'sup' || st.verticalAlign === 'super') next.v = 'sup'; if (tag === 'sub' || st.verticalAlign === 'sub') next.v = 'sub'; walk(x, next, own);
    }
  }; walk(root, {}, { t: 'p' }); end(false); return out;
}
/* ---------- where the caret is, to put it back after drawing again ---------- */
const lengthTo = (top, node, offset) => { const r = document.createRange(); r.setStart(top, 0); r.setEnd(node, offset); return r.toString().length; };
export function caretIn(root) { const s = getSelection(); if (!s.rangeCount || !root.contains(s.focusNode)) return null; if (s.focusNode === root) return { i: s.focusOffset, at: 0 }; let e = s.focusNode; while (e.parentNode !== root) e = e.parentNode; return { i: [...root.childNodes].indexOf(e), at: lengthTo(e, s.focusNode, s.focusOffset) }; }
export function placeCaret(root, c) {
  const e = root.childNodes[Math.min(c?.i ?? 0, root.childNodes.length - 1)], s = getSelection(), r = document.createRange(); if (!e) return; if (e.dataset?.x) { r.setStartAfter(e); r.collapse(true); s.removeAllRanges(); s.addRange(r); return; } const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n, left = c?.at ?? 0, last = null; while ((n = w.nextNode())) { if (n.parentNode.closest('[data-x]')) { left -= n.data.length; continue; } last = n; if (n.data.length >= left) break; left -= n.data.length; }
  if (last) r.setStart(last, Math.max(0, Math.min(left, last.data.length))); else r.setStart(e, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r);
}
