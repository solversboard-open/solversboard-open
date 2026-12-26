// Typed maths to a tree and back: as plain text and as MathML. The tree: { t: 'n', v } number, 'v' letter, '+ - * / ^' with a and b, 'neg', '!', '%', 'deg' with a, 'f' name with args, 'rel' with parts [tree, sign, tree, …].
export const FUNCS = ['asinh', 'acosh', 'atanh', 'sinh', 'cosh', 'tanh', 'asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'sec', 'cosec', 'cot', 'sqrt', 'cbrt', 'root', 'log2', 'log', 'ln', 'exp', 'abs', 'floor', 'ceil', 'round', 'min', 'max', 'mean', 'sum', 'hcf', 'gcd', 'lcm', 'ncr', 'npr', 'mod', 'sign'];
const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', csc: 'cosec', gcd: 'hcf', average: 'mean' }, WORDS = [...FUNCS, ...Object.keys(ALIAS), 'pi', 'ans'].sort((a, b) => b.length - a.length), UP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', 'ⁿ': 'n', 'ˣ': 'x' }, SIGNS = { '≤': '<=', '≥': '>=', '≠': '!=', '=<': '<=', '=>': '>=' };
export class Bad extends Error { constructor(key, at, more = {}) { super(key); this.key = key; this.at = at; this.more = more; } }
function tokens(s) {
  const out = []; let i = 0; const deep = [], push = (k, v, at) => out.push({ k, v, at });
  while (i < s.length) {
    const c = s[i], rest = s.slice(i); let m; if (/\s/.test(c)) { i++; continue; }
    if ((m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d.(])/.exec(rest))) { push('mix', [m[1], m[2], m[3]], i); i += m[0].length; continue; }
    if ((m = deep.includes('f') ? /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+(?![\w.]))?/.exec(rest) : /^(?:\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?|\d+(?:[.,]\d+)?\.?|\.\d+)(?:[eE][+-]?\d+(?![\w.]))?/.exec(rest))) { let v = m[0]; v = /^\d{1,3}(,\d{3})+(?!\d)/.test(v) ? v.replace(/,/g, '') : v.replace(',', '.'); push('n', v.replace(/\.(?=$|e)/i, '').replace(/^\./, '0.'), i); i += m[0].length; continue; }
    if (UP[c]) { let v = ''; const at = i; while (UP[s[i]]) v += UP[s[i++]]; push('up', v, at); continue; }
    if ((m = /^[a-zA-Z]+/.exec(rest))) { const w = m[0], low = w.toLowerCase(), name = WORDS.find(x => low.startsWith(x)); if (name) { push(name === 'pi' ? 'v' : name === 'ans' ? 'v' : 'f', name === 'pi' ? 'π' : name === 'ans' ? 'Ans' : ALIAS[name] ?? name, i); i += name.length; } else if ((m = /^([a-zA-Z])_?(\d)(?![\d.])/.exec(rest)) && /_/.test(m[0])) { push('v', m[1] + '_' + m[2], i); i += m[0].length; } else { push('v', c, i); i++; } continue; }
    if (/[πθαβγλμΔ]/.test(c)) { push('v', c, i); i++; continue; } if (c === '√' || c === '∛') { push('f', c === '√' ? 'sqrt' : 'cbrt', i); i++; continue; } if (c === '∞') throw new Bad('b_sign', i, { c });
    if ((m = /^(?:<=|>=|=<|=>|!=|==|[=<>≤≥≠])/.exec(rest))) { push('rel', SIGNS[m[0]] ?? (m[0] === '==' ? '=' : m[0]), i); i += m[0].length; continue; }
    if (rest.startsWith('**')) { push('^', '^', i); i += 2; continue; } const op = { '×': '*', '·': '*', '∙': '*', '⋅': '*', '÷': '/', ':': '/', '−': '-', '–': '-', '—': '-', '[': '(', ']': ')', '{': '(', '}': ')', ';': ',' }[c] ?? c;
    if (!'+-*/^()!%°|,'.includes(op)) throw new Bad('b_sign', i, { c }); if (op === '(') deep.push(out.at(-1)?.k === 'f' ? 'f' : '('); if (op === ')') deep.pop(); push(op, op, i); i++;
  }
  return out;
}
const N = v => ({ t: 'n', v: String(v) }), two = (t, a, b, i) => (i ? { t, a, b, i } : { t, a, b });
/** Throws Bad(key, place in the text). */
export function read(text) {
  const T = tokens(text); let i = 0, bars = 0; const is = k => T[i]?.k === k, take = k => (is(k) ? T[i++] : null), where = () => T[i]?.at ?? text.length, need = k => { if (!take(k)) throw new Bad(k === ')' ? 'b_open' : 'b_miss', where()); };
  const starts = () => { const k = T[i]?.k; return k === 'v' || k === 'f' || k === '(' || k === 'n' || k === 'mix' || (k === '|' && !bars); };
  const primary = () => {
    const x = T[i]; if (!x) throw new Bad('b_end', text.length); i++;
    if (x.k === 'n') return N(x.v); if (x.k === 'mix') return { t: 'mix', w: x.v[0], a: x.v[1], b: x.v[2] }; if (x.k === 'v') return { t: 'v', v: x.v }; if (x.k === '(') { const was = bars; bars = 0; const e = sum(); bars = was; need(')'); return e; }
    if (x.k === '|') { bars++; const e = sum(); bars--; need('|'); return { t: 'f', name: 'abs', args: [e] }; }
    if (x.k === 'f') {
      let name = x.v, up = null; if (is('up')) up = T[i++].v; else if (is('^') && !['sqrt', 'cbrt'].includes(name) && T[i + 1]?.k !== '(') { i++; const neg = !!take('-'); if (!is('n')) throw new Bad('b_miss', where()); up = (neg ? '-' : '') + T[i++].v; } if (up === '-1') { if (!['sin', 'cos', 'tan'].includes(name)) throw new Bad('b_miss', x.at); name = 'a' + name; up = null; }
      let args; if (take('(')) { const was = bars; bars = 0; args = [sum()]; while (take(',')) args.push(sum()); bars = was; need(')'); } else if (name === 'sqrt' || name === 'cbrt') args = [primary()]; else { let a = signed(true); while (starts() && !is('f') && !is('(')) a = two('*', a, power(), 1); args = [a]; } const f = { t: 'f', name, args }; return up ? two('^', f, read(up)) : f;
    }
    throw new Bad(x.k === ')' ? 'b_close' : 'b_miss', x.at);
  };
  const post = () => { let e = primary(); for (;;) { if (take('!')) e = { t: '!', a: e }; else if (is('%')) { i++; e = { t: '%', a: e }; } else if (take('°')) e = { t: 'deg', a: e }; else if (is('up')) e = two('^', e, read(T[i++].v)); else if (is('f') && /^n[cp]r$/.test(T[i].v)) { const name = T[i++].v; e = { t: 'f', name, args: [e, primary()] }; } else return e; } };
  const power = () => { const a = post(); return take('^') ? two('^', a, signed()) : a; };
  const signed = first => { if (take('-')) return { t: 'neg', a: signed(first) }; if (take('+')) return signed(first); return power(); };
  const product = () => { let a = signed(); for (;;) { if (take('*')) a = two('*', a, signed()); else if (take('/')) a = two('/', a, signed()); else if (starts()) { if (is('n') || is('mix')) { const b = T[i - 1]; if (b.k === 'n' || b.k === 'mix') throw new Bad('b_two', where()); } a = two('*', a, power(), 1); } else return a; } };
  const sum = () => { let a = product(); for (;;) { if (take('+')) a = two('+', a, product()); else if (take('-')) a = two('-', a, product()); else return a; } };
  if (!T.length) throw new Bad('b_end', 0); const parts = [sum()]; while (is('rel')) { parts.push(T[i++].v); parts.push(sum()); } if (i < T.length) throw new Bad(T[i].k === ')' ? 'b_close' : 'b_miss', where()); return parts.length > 1 ? { t: 'rel', parts } : parts[0];
}
export const kidsOf = e => (e.t === 'rel' ? e.parts.filter((_, i) => i % 2 === 0) : e.t === 'f' ? e.args : [e.a, e.b].filter(x => x && typeof x === 'object'));
/** The letters in a tree, without π and e. */
export function letters(e, out = new Set()) { if (e.t === 'v' && !['π', 'e', 'Ans'].includes(e.v)) out.add(e.v); kidsOf(e).forEach(k => letters(k, out)); return out; }

/* ---------- back to text ---------- */
const LEVEL = { rel: 0, '+': 1, '-': 1, neg: 2, '*': 2, '/': 2, '^': 4, '!': 5, '%': 5, deg: 5 }, level = e => (e.t === 'mix' ? 2 : e.t === 'n' && /e/i.test(e.v) ? 2 : LEVEL[e.t] ?? 6), SHOWN = { '<=': '≤', '>=': '≥', '!=': '≠' };
export function write(e) {
  const w = (x, min) => (level(x) < min ? `(${write(x)})` : write(x)); if (e.t === 'n') return e.v; if (e.t === 'v') return e.v; if (e.t === 'mix') return `${e.w} ${e.a}/${e.b}`; if (e.t === 'rel') return e.parts.map((p, i) => (i % 2 ? ` ${SHOWN[p] ?? p} ` : write(p))).join('');
  if (e.t === '+') return `${write(e.a)} + ${w(e.b, 2)}`; if (e.t === '-') return `${write(e.a)} − ${w(e.b, 2)}`; if (e.t === 'neg') return `−${w(e.a, 2)}`; if (e.t === '*') return e.i ? `${e.a.t === '/' ? `(${write(e.a)})` : w(e.a, 2)}${w(e.b, 3)}` : `${w(e.a, 2)} × ${w(e.b, 3)}`; if (e.t === '/') return `${w(e.a, 2)}/${w(e.b, 3)}`; if (e.t === '^') return `${w(e.a, 5)}^${w(e.b, 5)}`; if (e.t === 'f') return e.name === 'sqrt' ? `√${level(e.args[0]) === 6 && e.args[0].t !== 'f' ? write(e.args[0]) : `(${write(e.args[0])})`}` : e.name === 'abs' ? `|${write(e.args[0])}|` : `${e.name}(${e.args.map(write).join(', ')})`; return w(e.a, 5) + { '!': '!', '%': '%', deg: '°' }[e.t];
}
/* ---------- to MathML ---------- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), mo = (s, more = '') => `<mo${more}>${esc(s)}</mo>`, row = s => `<mrow>${s}</mrow>`, group = s => row(mo('(') + s + mo(')'));
const spaced = v => { const [a, b] = v.split('.'); return (a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : a) + (b === undefined ? '' : '.' + b); }, digits = v => { const m = /^([\d.]+)e([+-]?\d+)$/i.exec(v); return m ? row(`<mn>${spaced(m[1])}</mn>${mo('×')}<msup><mn>10</mn><mn>${m[2].replace('+', '').replace('-', '−')}</mn></msup>`) : `<mn>${spaced(v)}</mn>`; }, letter = v => { const [a, b] = v.split('_'); return b ? `<msub><mi>${a}</mi><mn>${b}</mn></msub>` : v === 'Ans' ? '<mi mathvariant="normal">Ans</mi>' : `<mi>${esc(v)}</mi>`; };
export function mathOf(e) {
  const m = (x, min) => (level(x) < min && x.t !== '/' ? group(mathOf(x)) : x.t === '/' && min > 4 ? group(mathOf(x)) : mathOf(x));
  switch (e.t) {
    case 'n': return digits(e.v); case 'v': return letter(e.v); case 'mix': return row(`<mn>${e.w}</mn><mfrac><mn>${e.a}</mn><mn>${e.b}</mn></mfrac>`); case 'rel': return row(e.parts.map((p, i) => (i % 2 ? mo(SHOWN[p] ?? p) : mathOf(p))).join('')); case '+': return row(mathOf(e.a) + mo('+') + m(e.b, 2)); case '-': return row(mathOf(e.a) + mo('−') + m(e.b, 2)); case 'neg': return row(mo('−', ' form="prefix"') + m(e.a, 2));
    case '*': return row(m(e.a, 2) + (e.i && !(e.b.t === '/' && e.a.t !== 'n') && !/^<mn/.test(m(e.b, 3)) ? mo('\u2062') : mo('×')) + m(e.b, 3)); case '/': return `<mfrac>${row(mathOf(e.a))}${row(mathOf(e.b))}</mfrac>`;
    case '^': return e.a.t === 'f' && ['sin', 'cos', 'tan'].includes(e.a.name) ? row(`<msup><mi>${e.a.name}</mi>${row(mathOf(e.b))}</msup>${mo('\u2061')}${group(mathOf(e.a.args[0]))}`) : `<msup>${row(m(e.a, 5))}${row(mathOf(e.b))}</msup>`; case '!': return row(m(e.a, 5) + mo('!')); case '%': return row(m(e.a, 5) + mo('%')); case 'deg': return row(m(e.a, 5) + mo('°'));
    case 'f': { const a = e.args.map(mathOf); if (e.name === 'sqrt') return `<msqrt>${a[0]}</msqrt>`; if (e.name === 'cbrt') return `<mroot>${row(a[0])}<mn>3</mn></mroot>`; if (e.name === 'root' && a.length === 2) return `<mroot>${row(a[1])}${row(a[0])}</mroot>`; if (e.name === 'abs') return row(mo('|', ' form="prefix"') + a[0] + mo('|', ' form="postfix"')); if (e.name === 'log' && a.length === 2) return row(`<msub><mi>log</mi>${row(a[1])}</msub>${mo('\u2061')}${group(a[0])}`); if (e.name === 'log2') return row(`<msub><mi>log</mi><mn>2</mn></msub>${mo('\u2061')}${group(a[0])}`); if (/^n[cp]r$/.test(e.name)) return row(`<msup><mrow></mrow>${row(a[0])}</msup><msub><mi mathvariant="normal">${e.name[1].toUpperCase()}</mi>${row(a[1])}</msub>`); const inverse = /^a(sin|cos|tan)$/.exec(e.name); return row((inverse ? `<msup><mi>${inverse[1]}</mi><mrow><mo form="prefix">−</mo><mn>1</mn></mrow></msup>` : `<mi>${{ hcf: 'HCF', lcm: 'LCM' }[e.name] ?? e.name}</mi>`) + mo('\u2061') + group(a.join(mo(',')))); }
    default: return '';
  }
}
const pieces = s => { const out = ['']; let deep = 0; for (let i = 0; i < s.length; i++) { const c = s[i], w = deep ? null : /^( or | and |, )/.exec(s.slice(i, i + 5)); if (w) { out.push(w[0], ''); i += w[0].length - 1; continue; } if (c === '(') deep++; if (c === ')') deep--; out[out.length - 1] += c; } return out; };
/** A line of maths as MathML. " or ", " and " and "," between pieces are kept as words. */
export const math = (s, block = false) => { let inner; try { inner = pieces(s).map((x, i) => (i % 2 ? `<mtext>\u00a0${x.trim()}\u00a0</mtext>` : mathOf(read(x)))).join(''); } catch { inner = `<mtext>${esc(s)}</mtext>`; } return `<math${block ? ' display="block"' : ''}>${row(inner)}</math>`; };
