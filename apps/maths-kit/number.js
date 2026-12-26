// Exact numbers: fractions, and sums of fractions times roots and powers of π. Plus working out a tree, exactly or with decimals.
import { kidsOf } from './read.js';
const big = a => (a < 0n ? -a : a);
export const gcd = (a, b) => { a = big(a); b = big(b); while (b) [a, b] = [b, a % b]; return a; };
export const F = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (!d) return null; if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; };
export const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => F(a.n * b.n, a.d * b.d);
export const div = (a, b) => (b.n ? F(a.n * b.d, a.d * b.n) : null);
export const neg = a => ({ n: -a.n, d: a.d });
export const cmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const same = (a, b) => a.n === b.n && a.d === b.d;
export const ZERO = F(0);
export const ONE = F(1);
/** 12.5e3 as a fraction. */
export function parse(s) { const m = /^(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(s); if (!m) return null; const e = +(m[3] ?? 0) - (m[2]?.length ?? 0); if (Math.abs(e) > 400) return null; const n = BigInt(m[1] + (m[2] ?? '')); return e >= 0 ? F(n * 10n ** BigInt(e)) : F(n, 10n ** BigInt(-e)); }
/** A fraction as a number, also when both parts are huge. */
export function real(f) { const a = Number(f.n), b = Number(f.d); if (Number.isFinite(a) && Number.isFinite(b)) return a / b; const k = BigInt(Math.max(0, Math.min(f.n.toString().length, f.d.toString().length) - 25)), q = 10n ** k; return Number(f.n / q) / Number(f.d / q || 1n); }
export const say = f => (f.d === 1n ? String(f.n) : `${f.n}/${f.d}`).replace('-', '−');
/** How often each prime divides n (n from 2). null when that takes too long. */
export function primes(n) { const out = []; n = BigInt(n); for (let p = 2n; p * p <= n; p += p === 2n ? 1n : 2n) { if (p > 2000000n) return null; if (n < 9007199254740991n) { let m = Number(n); for (let q = Number(p); q * q <= m; q += q === 2 ? 1 : 2) { if (q > 30000000) return null; let k = 0; while (m % q === 0) { m /= q; k++; } if (k) out.push([BigInt(q), k]); } if (m > 1) out.push([BigInt(m), 1]); return out; } let k = 0; while (n % p === 0n) { n /= p; k++; } if (k) out.push([p, k]); } if (n > 1n) out.push([n, 1]); return out; }

/* ---------- roots and π ---------- */
// { "3|0": 1/2, "1|1": 2 } is ½√3 + 2π
const clean = m => { for (const k of Object.keys(m)) if (!m[k].n) delete m[k]; return m; };
export const exact = f => clean({ '1|0': f });
export const rational = e => { const k = Object.keys(e); return !k.length ? ZERO : k.length === 1 && k[0] === '1|0' ? e['1|0'] : null; };
/** The square root of a whole number as [outside, inside]. */
function pull(n) { if (n < 2n) return [1n, n]; const l = primes(n); if (!l) return null; let a = 1n, b = 1n; for (const [p, k] of l) { a *= p ** BigInt(k >> 1); if (k & 1) b *= p; } return [a, b]; }
export const eAdd = (a, b) => { const out = { ...a }; for (const k in b) out[k] = out[k] ? add(out[k], b[k]) : b[k]; return clean(out); };
export function eMul(a, b) { let out = {}; for (const j in a) for (const k in b) { const [r, p] = j.split('|'), [s, q] = k.split('|'), R = BigInt(r), Q = BigInt(s), g = gcd(R, Q); out = eAdd(out, { [`${(R / g) * (Q / g)}|${+p + +q}`]: mul(mul(a[j], b[k]), F(g)) }); } return Object.keys(out).length > 40 ? null : out; }
export function eInv(a) { const k = Object.keys(a); if (k.length === 1) { const [r, p] = k[0].split('|'); return { [`${r}|${-p}`]: div(ONE, mul(a[k[0]], F(BigInt(r)))) }; } if (k.length !== 2 || k.some(x => !x.endsWith('|0'))) return null; const turned = { [k[0]]: a[k[0]], [k[1]]: neg(a[k[1]]) }, d = rational(eMul(a, turned)); return d && d.n ? eMul(turned, exact(div(ONE, d))) : null; }
export function eRoot(a, n = 2) { const f = rational(a); if (!f || (f.n < 0n && n % 2 === 0)) return null; if (!f.n) return {}; if (n === 2) { const r = pull(f.n * f.d); return r && clean({ [`${r[1]}|0`]: F(r[0], f.d) }); } const one = v => { const s = v < 0n ? -1n : 1n, x = BigInt(Math.round(Math.pow(Number(big(v)), 1 / n))); return x ** BigInt(n) === big(v) ? s * x : null; }, p = one(f.n), q = one(f.d); return p === null || q === null ? null : exact(F(p, q)); }
export function ePow(a, k) { if (k < 0) { const i = eInv(a); return i && ePow(i, -k); } let out = exact(ONE), base = a; const f = rational(a); if (f) { if (Math.max(String(f.n).length, String(f.d).length) * k > 3000) return null; return exact(F(f.n ** BigInt(k), f.d ** BigInt(k))); } if (k > 60) return null; for (; k; k >>= 1) { if (k & 1) out = out && eMul(out, base); if (k > 1) base = base && eMul(base, base); } return out; }
export const eReal = a => Object.entries(a).reduce((s, [k, f]) => { const [r, p] = k.split('|'); return s + real(f) * Math.sqrt(Number(r)) * Math.PI ** +p; }, 0);
/** "(1 + √5)/2", as text the reader understands. */
export function eSay(a) {
  const l = Object.entries(a).sort(([x], [y]) => { const [r, p] = x.split('|').map(Number), [s, q] = y.split('|').map(Number); return p - q || r - s; }); if (!l.length) return '0'; const up = l.findIndex(([, f]) => f.n > 0n); if (up > 0 && l[0][1].n < 0n) l.unshift(...l.splice(up, 1)); const d = l.reduce((m, [, f]) => m * f.d / gcd(m, f.d), 1n), minus = l.every(([, f]) => f.n < 0n) || (l.length === 1 && l[0][1].n < 0n);
  const term = ([k, f]) => { const [r, p] = k.split('|'), n = big(f.n * (d / f.d)), root = r === '1' ? '' : `√${r}`, pi = +p > 0 ? `π${p === '1' ? '' : `^${p}`}` : ''; return (n === 1n && (root || pi) ? '' : n) + root + pi; }, low = l.length === 1 ? Math.max(0, -l[0][0].split('|')[1]) : 0; if (l.some(([k]) => k.split('|')[1] < 0) && l.length > 1) return null;
  const top = l.map((x, i) => { const s = x[1].n < 0n !== minus; return `${i ? (s ? ' − ' : ' + ') : s ? '−' : ''}${term(x)}`; }).join(''), under = low ? `${d === 1n ? '' : d}π${low > 1 ? `^${low}` : ''}` : d === 1n ? '' : String(d), many = l.length > 1; return `${minus ? '−' : ''}${under ? `${many ? `(${top})` : top}/${/^\d+$|^π$/.test(under) ? under : `(${under})`}` : minus && many ? `(${top})` : top}`;
}

/* ---------- working out a tree ---------- */
const HALF = F(1, 2), SIN = { 0: exact(ZERO), 30: exact(HALF), 45: { '2|0': HALF }, 60: { '3|0': HALF }, 90: exact(ONE), 15: { '6|0': F(1, 4), '2|0': F(-1, 4) }, 75: { '6|0': F(1, 4), '2|0': F(1, 4) } }, minus = a => eMul(a, exact(F(-1)));
const sine = d => { d = ((d % 360) + 360) % 360; if (d >= 180) return minus(sine(d - 180)); return SIN[d > 90 ? 180 - d : d]; };
const factorial = n => { let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return r; }, whole = e => { const f = e && rational(e); return f && f.d === 1n ? f.n : null; };
/** Exact value as { key: fraction } or null when there is none. env: letter → exact value. deg: angles in degrees. */
export function exactly(e, env = {}, deg = true) {
  const x = k => exactly(k, env, deg); let a, b;
  switch (e.t) {
    case 'n': return (a = parse(e.v)) && exact(a); case 'mix': return e.b === '0' ? null : exact(add(F(e.w), F(e.a, e.b))); case 'v': return e.v === 'π' ? { '1|1': ONE } : e.v === 'e' && !env.e ? null : env[e.v] ?? null; case 'neg': return (a = x(e.a)) && minus(a); case 'deg': return (a = x(e.a)) && (deg ? a : eMul(a, { '1|1': F(1, 180) })); case '%': return (a = x(e.a)) && eMul(a, exact(F(1, 100)));
    case '+': case '-': if (e.b.t === '%') { a = x(e.a); b = x(e.b); return a && b && eMul(a, eAdd(exact(ONE), e.t === '+' ? b : minus(b))); } a = x(e.a); b = a && x(e.b); return b && eAdd(a, e.t === '+' ? b : minus(b)); case '*': a = x(e.a); b = a && x(e.b); return b && eMul(a, b); case '/': a = x(e.a); b = a && x(e.b); if (!b || !Object.keys(b).length) return null; b = eInv(b); return b && eMul(a, b);
    case '^': { a = x(e.a); b = a && x(e.b); const f = b && rational(b); if (!f) return null; if (f.d === 1n) { if (big(f.n) > 3000n || (!Object.keys(a).length && f.n <= 0n)) return null; return ePow(a, Number(f.n)); } if (f.d > 12n || big(f.n) > 60n || (rational(a)?.n ?? 0n) < 0n) return null; a = eRoot(a, Number(f.d)); return a && ePow(a, Number(f.n)); } case '!': { const n = whole(x(e.a)); return n === null || n < 0n || n > 800n ? null : exact(F(factorial(n))); }
    case 'f': { const l = e.args.map(x); if (l.some(v => !v)) return null; const [p, q] = l, f = rational(p), n = l.map(whole), ints = n.every(v => v !== null);
      switch (e.name) { case 'sqrt': return eRoot(p); case 'cbrt': return eRoot(p, 3); case 'root': return n[0] > 0n && n[0] < 40n ? eRoot(q, Number(n[0])) : null; case 'abs': return eReal(p) < 0 ? minus(p) : p; case 'sin': case 'cos': case 'tan': { let d = null; if (deg) d = whole(p); else { const k = Object.keys(p); if (!k.length) d = 0n; else if (k.length === 1 && k[0] === '1|1') { const v = mul(p[k[0]], F(180)); if (v.d === 1n) d = v.n; } } if (d === null || d % 15n) return null; d = Number(d % 360n); const s = sine(d), c = sine(d + 90); if (e.name === 'sin') return s; if (e.name === 'cos') return c; const i = Object.keys(c).length ? eInv(c) : null; return i && eMul(s, i); }
        case 'hcf': return ints ? exact(F(n.reduce(gcd))) : null; case 'lcm': return ints && n.every(v => v) ? exact(F(n.reduce((s, v) => big(s * v) / gcd(s, v)))) : null; case 'ncr': case 'npr': { if (!ints || n.length !== 2 || n[1] < 0n || n[1] > n[0] || n[0] > 2000n) return null; let r = 1n; for (let i = 0n; i < n[1]; i++) r *= n[0] - i; return exact(F(r, e.name === 'ncr' ? factorial(n[1]) : 1n)); }
        case 'sum': return l.reduce((s, v) => eAdd(s, v)); case 'mean': return eMul(l.reduce((s, v) => eAdd(s, v)), exact(F(1, l.length))); case 'min': case 'max': return l.reduce((s, v) => ((eReal(v) < eReal(s)) === (e.name === 'min') ? v : s)); case 'floor': case 'ceil': case 'round': { if (!f || q) return null; const d = f.d, m = ((f.n % d) + d) % d, low = (f.n - m) / d; return exact(F(e.name === 'floor' || !m ? low : e.name === 'ceil' ? low + 1n : 2n * m >= d ? low + 1n : low)); }
        case 'mod': return ints && n[1] ? exact(F(((n[0] % n[1]) + n[1]) % n[1])) : null; case 'log': case 'log2': { if (!f || f.n <= 0n) return null; const base = e.name === 'log2' ? F(2) : q ? rational(q) : F(10); if (!base || base.n <= 0n || same(base, ONE)) return null; const v = Math.round(Math.log(real(f)) / Math.log(real(base))); return Math.abs(v) < 400 && same(rational(ePow(exact(base), v)) ?? ZERO, f) ? exact(F(v)) : null; } case 'ln': return f && same(f, ONE) ? {} : null; case 'sign': return exact(F(Math.sign(eReal(p)))); default: return null; } }
    default: return null;
  }
}
const R = Math.PI / 180, fact = n => { if (n < 0 || !Number.isInteger(n)) return NaN; let r = 1; for (let i = 2; i <= n && r < Infinity; i++) r *= i; return r; }, tidy = v => (Math.abs(v) < 1e-15 ? 0 : v), choose = (n, k, p) => { if (![n, k].every(Number.isInteger) || k < 0 || n < 0) return NaN; let r = 1; for (let i = 0; i < k; i++) r *= (n - i) / (p ? 1 : i + 1); return p ? r : Math.round(r); };
const DO = { sqrt: Math.sqrt, cbrt: Math.cbrt, root: (n, v) => (v < 0 && n % 2 === 1 ? -Math.pow(-v, 1 / n) : Math.pow(v, 1 / n)), log2: Math.log2, log: (v, b) => (b === undefined ? Math.log10(v) : Math.log(v) / Math.log(b)), ln: Math.log, exp: Math.exp, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: (v, n = 0) => Math.round(v * 10 ** n) / 10 ** n, min: Math.min, max: Math.max, sum: (...l) => l.reduce((a, b) => a + b, 0), mean: (...l) => l.reduce((a, b) => a + b, 0) / l.length, hcf: (...l) => l.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); }), lcm: (...l) => l.reduce((a, b) => Math.abs(a * b) / DO.hcf(a, b)), ncr: (n, k) => choose(n, k), npr: (n, k) => choose(n, k, true), mod: (a, b) => ((a % b) + b) % b, sign: Math.sign, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh };
/** Turns a tree into a function of { letter: number }. Fast enough for graphs. */
export function compile(e, deg = true) {
  const c = k => compile(k, deg), k = deg ? R : 1; let a, b;
  switch (e.t) {
    case 'n': { const v = Number(e.v); return () => v; } case 'mix': { const v = +e.w + e.a / e.b; return () => v; } case 'v': return e.v === 'π' ? () => Math.PI : e.v === 'e' ? env => env.e ?? Math.E : env => env[e.v] ?? NaN; case 'neg': a = c(e.a); return s => -a(s); case 'deg': a = c(e.a); return s => a(s) * (deg ? 1 : R); case '%': a = c(e.a); return s => a(s) / 100;
    case '+': a = c(e.a); b = c(e.b); return e.b.t === '%' ? s => a(s) * (1 + b(s)) : s => a(s) + b(s); case '-': a = c(e.a); b = c(e.b); return e.b.t === '%' ? s => a(s) * (1 - b(s)) : s => a(s) - b(s); case '*': a = c(e.a); b = c(e.b); return s => a(s) * b(s); case '/': a = c(e.a); b = c(e.b); return s => { const d = b(s); return d === 0 ? NaN : a(s) / d; };
    case '^': { a = c(e.a); b = c(e.b); const odd = e.b.t === '/' && e.b.a.t === 'n' && e.b.b.t === 'n' && +e.b.b.v % 2 === 1 ? [+e.b.a.v, +e.b.b.v] : null; return s => { const x = a(s), y = b(s); if (x < 0 && odd) return Math.pow(-x, y) * (odd[0] % 2 ? -1 : 1); return x === 0 && y < 0 ? NaN : Math.pow(x, y); }; } case '!': a = c(e.a); return s => fact(a(s));
    case 'f': { const l = e.args.map(c), g = l[0]; switch (e.name) { case 'sin': return s => tidy(Math.sin(g(s) * k)); case 'cos': return s => tidy(Math.cos(g(s) * k)); case 'tan': return s => { const x = g(s) * k, d = Math.cos(x); return Math.abs(d) < 1e-14 ? NaN : tidy(Math.sin(x) / d); }; case 'sec': return s => 1 / tidy(Math.cos(g(s) * k)); case 'cosec': return s => 1 / tidy(Math.sin(g(s) * k)); case 'cot': return s => Math.cos(g(s) * k) / tidy(Math.sin(g(s) * k)); case 'asin': return s => Math.asin(g(s)) / k; case 'acos': return s => Math.acos(g(s)) / k; case 'atan': return s => Math.atan(g(s)) / k; default: { const f = DO[e.name]; return s => f(...l.map(q => q(s))); } } }
    default: return () => NaN;
  }
}
/** A number for people: up to n figures, very large and small ones as 1.2e30. */
export function show(v, n = 10) { if (!Number.isFinite(v)) return Number.isNaN(v) ? '' : v > 0 ? '∞' : '−∞'; if (v === 0) return '0'; const a = Math.abs(v), s = a >= 1e15 || a < 1e-6 ? a.toExponential(n - 1).replace(/\.?0+e/, 'e').replace('e+', 'e') : String(+a.toPrecision(n)); return (v < 0 ? '−' : '') + (s.includes('e') ? s.replace(/^([\d.]+)e([+-]?\d+)$/, (x, m, k) => `${+m}e${k.replace('+', '')}`) : s); }
/** The decimal form of a fraction: { text, whole: true when that is all of it, turn: digits that go on for ever }. */
export function decimal(f, most = 12) { let d = f.d, a = 0, b = 0; while (d % 2n === 0n) { d /= 2n; a++; } while (d % 5n === 0n) { d /= 5n; b++; } const n = big(f.n), int = n / f.d, sign = f.n < 0n ? '−' : ''; let r = n % f.d, s = ''; const seen = new Map(); if (d === 1n && Math.max(a, b) <= 40) { while (r) { r *= 10n; s += r / f.d; r %= f.d; } return { text: `${sign}${int}${s && '.' + s}`, whole: true, turn: '' }; } while (r && s.length < 30 && !seen.has(r)) { seen.set(r, s.length); r *= 10n; s += r / f.d; r %= f.d; } return { text: sign + (String(int).length > 14 ? show(Math.abs(real(f))) : show(Math.abs(real(f)), most)), whole: false, turn: seen.has(r) ? s.slice(seen.get(r)) : '', lead: `${sign}${int}.${s.slice(0, seen.get(r) ?? 0)}` }; }
export const hasLetter = (e, v) => (e.t === 'v' && e.v === v) || kidsOf(e).some(k => hasLetter(k, v));
