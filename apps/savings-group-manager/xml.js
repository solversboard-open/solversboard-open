// A small XML reader for the files inside Word and Excel documents: { n: name, a: attributes, c: [children and text] }.
const NAMED = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
export const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e) => (e[0] !== '#' ? NAMED[e] ?? all : String.fromCodePoint(Math.min(0x10ffff, e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)))));
export const escape = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function parseXml(s) {
  const root = { n: '', a: {}, c: [] }, stack = [root], re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<[?!][^>]*>|<\/[^>]*>|<([^\s\/>]+)((?:\s+[^\s=>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const m of s.matchAll(re)) {
    const top = stack.at(-1);
    if (m[5] !== undefined) top.c.push(decode(m[5])); else if (m[1] !== undefined) top.c.push(m[1]);
    else if (m[2]) { const node = { n: m[2], a: {}, c: [] }; for (const x of m[3].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.a[x[1]] = decode(x[2] ?? x[3]); top.c.push(node); if (!m[4]) stack.push(node); }
    else if (m[0].startsWith('</') && stack.length > 1) stack.pop();
  }
  return root;
}
export const kids = (node, name) => (node?.c ?? []).filter(x => x.n === name);
export const kid = (node, name) => (node?.c ?? []).find(x => x.n === name);
export function all(node, name, out = []) { for (const x of node?.c ?? []) if (x.n) { if (x.n === name) out.push(x); all(x, name, out); } return out; }
export const textOf = node => (typeof node === 'string' ? node : node.c.map(textOf).join(''));
