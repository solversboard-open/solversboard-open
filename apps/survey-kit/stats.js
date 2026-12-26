// The usual statistics, worked out exactly enough for a report. Checked against SciPy. No browser features, so it can be tested in Node.
const G = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
/** Logarithm of the gamma function. */
export function lgamma(x) { if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x); x -= 1; let a = 0.99999999999980993; const t = x + 7.5; G.forEach((g, i) => { a += g / (x + i + 1); }); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); }
/** Regularised incomplete beta function, by its continued fraction. */
export function ibeta(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1; const front = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); if (x > (a + 1) / (a + b + 2)) return 1 - ibeta(1 - x, b, a);
  const tiny = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < tiny ? tiny : d); let h = d;
  for (let m = 1; m < 500; m++) { let k = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny; h *= d * c; k = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny; const step = d * c; h *= step; if (Math.abs(step - 1) < 1e-14) break; }
  return front * h / a;
}
/** Upper part of the regularised incomplete gamma function. */
export function gammaUpper(a, x) {
  if (x <= 0) return 1; const front = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) { let sum = 1 / a, term = sum; for (let n = 1; n < 2000; n++) { term *= x / (a + n); sum += term; if (Math.abs(term) < Math.abs(sum) * 1e-15) break; } return 1 - sum * front; }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 2000; i++) { const an = -i * (i - a); b += 2; d = 1 / (an * d + b || 1e-300); c = b + an / c || 1e-300; const step = d * c; h *= step; if (Math.abs(step - 1) < 1e-15) break; } return front * h;
}
export const chiP = (x, df) => gammaUpper(df / 2, x / 2);
/** Two-sided p for t. */
export const tP = (t, df) => (Number.isFinite(t) ? ibeta(df / (df + t * t), df / 2, 0.5) : 0);
export const fP = (f, a, b) => (Number.isFinite(f) ? ibeta(b / (b + a * f), b / 2, a / 2) : 0);
/** Two-sided p for a normal value. */
export const zP = z => (z === 0 ? 1 : gammaUpper(0.5, z * z / 2));
/** The t value with `p` left over on both sides together. */
export function tFor(p, df) { let lo = 0, hi = 1000; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (tP(m, df) > p) lo = m; else hi = m; } return (lo + hi) / 2; }

export const sum = l => l.reduce((a, b) => a + b, 0);
export const mean = l => sum(l) / l.length;
export const variance = l => { const m = mean(l); return sum(l.map(x => (x - m) ** 2)) / (l.length - 1); };
/** Value below which a part q of the sorted list lies (as Excel does it). */
export const quantile = (sorted, q) => { const i = (sorted.length - 1) * q, lo = Math.floor(i); return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (i - lo); };
export function describe(l) { if (!l.length) return { n: 0 }; const s = [...l].sort((a, b) => a - b), n = l.length, m = mean(l), sd = n > 1 ? Math.sqrt(variance(l)) : null; return { n, mean: m, sd, min: s[0], max: s[n - 1], median: quantile(s, 0.5), q1: quantile(s, 0.25), q3: quantile(s, 0.75), sum: sum(l), half: sd === null ? null : tFor(0.05, n - 1) * sd / Math.sqrt(n) }; }

/** Places in order, equal values share the average place. ties: sum of t^3 - t. */
export function ranks(l) { const order = l.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), out = Array(l.length); let ties = 0; for (let i = 0; i < order.length;) { let j = i; while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++; for (let k = i; k <= j; k++) out[order[k][1]] = (i + j) / 2 + 1; const t = j - i + 1; ties += t ** 3 - t; i = j + 1; } return { r: out, ties }; }

/** Two separate groups, spread may differ (Welch). */
export function welch(a, b) { const na = a.length, nb = b.length, va = variance(a) / na, vb = variance(b) / nb, se = Math.sqrt(va + vb), diff = mean(a) - mean(b), df = (va + vb) ** 2 / (va ** 2 / (na - 1) + vb ** 2 / (nb - 1)), t = se ? diff / se : diff ? Infinity : 0, pooled = Math.sqrt(((na - 1) * variance(a) + (nb - 1) * variance(b)) / (na + nb - 2)), half = se ? tFor(0.05, df) * se : 0; return { t, df: se ? df : na + nb - 2, p: se ? tP(t, df) : diff ? 0 : 1, diff, low: diff - half, high: diff + half, d: pooled ? diff / pooled : 0 }; }
/** The same people twice. */
export function paired(a, b) { const l = a.map((x, i) => x - b[i]), n = l.length, sd = Math.sqrt(variance(l)), diff = mean(l), se = sd / Math.sqrt(n), t = se ? diff / se : diff ? Infinity : 0, half = se ? tFor(0.05, n - 1) * se : 0; return { t, df: n - 1, n, p: se ? tP(t, n - 1) : diff ? 0 : 1, diff, low: diff - half, high: diff + half, d: sd ? diff / sd : 0 }; }
/** Order instead of size, two groups (normal approximation with ties and continuity). */
export function mannWhitney(a, b) { const { r, ties } = ranks([...a, ...b]), n1 = a.length, n2 = b.length, n = n1 + n2, u = sum(r.slice(0, n1)) - n1 * (n1 + 1) / 2, s = Math.sqrt(n1 * n2 / 12 * (n + 1 - ties / (n * (n - 1)))), z = s ? Math.max(0, Math.abs(u - n1 * n2 / 2) - 0.5) / s : 0; return { u, z, p: zP(z), r: Math.abs(2 * u / (n1 * n2) - 1) }; }
/** Order instead of size, the same people twice. */
export function wilcoxon(a, b) { const l = a.map((x, i) => x - b[i]).filter(x => x !== 0), n = l.length; if (!n) return { w: 0, n, z: 0, p: 1 }; const { r, ties } = ranks(l.map(Math.abs)), up = sum(r.filter((_, i) => l[i] > 0)), w = Math.min(up, n * (n + 1) / 2 - up), s = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - ties / 48), z = s ? Math.abs(w - n * (n + 1) / 4) / s : 0; return { w, n, z, p: zP(z) }; }
/** Three or more groups. */
export function anova(groups) { const every = groups.flat(), n = every.length, k = groups.length, m = mean(every), between = sum(groups.map(g => g.length * (mean(g) - m) ** 2)), within = sum(groups.map(g => sum(g.map(x => (x - mean(g)) ** 2)))), f = within ? between / (k - 1) / (within / (n - k)) : between ? Infinity : 0; return { f, a: k - 1, b: n - k, p: within ? fP(f, k - 1, n - k) : between ? 0 : 1, eta: between + within ? between / (between + within) : 0 }; }
export function kruskal(groups) { const every = groups.flat(), n = every.length, { r, ties } = ranks(every); let at = 0, h = 0; for (const g of groups) { h += sum(r.slice(at, at + g.length)) ** 2 / g.length; at += g.length; } h = 12 / (n * (n + 1)) * h - 3 * (n + 1); const fix = 1 - ties / (n ** 3 - n); h = fix ? h / fix : 0; return { h, df: groups.length - 1, p: fix ? chiP(h, groups.length - 1) : 1 }; }
/** Raises p values for testing many pairs at once (Holm). */
export function holm(ps) { const order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), out = []; let top = 0; order.forEach(([p, i], k) => { top = Math.max(top, Math.min(1, p * (ps.length - k))); out[i] = top; }); return out; }

/** Two sets of answers counted against each other. rows: counts. Empty rows and columns must be left out before. */
export function chiSquare(rows) { const r = rows.map(sum), c = rows[0].map((_, j) => sum(rows.map(x => x[j]))), n = sum(r); let x = 0, low = 0, least = Infinity; rows.forEach((row, i) => row.forEach((v, j) => { const e = r[i] * c[j] / n; x += (v - e) ** 2 / e; if (e < 5) low++; least = Math.min(least, e); })); const df = (r.length - 1) * (c.length - 1); return { x, df, n, p: chiP(x, df), v: Math.sqrt(x / (n * Math.min(r.length - 1, c.length - 1))), low: low / (r.length * c.length), least }; }
/** Exact test for a table of two by two. */
export function fisher([[a, b], [c, d]]) { const r1 = a + b, r2 = c + d, c1 = a + c, n = r1 + r2, ln = k => lgamma(k + 1), p = x => Math.exp(ln(r1) + ln(r2) + ln(c1) + ln(n - c1) - ln(n) - ln(x) - ln(r1 - x) - ln(c1 - x) - ln(r2 - c1 + x)), here = p(a); let out = 0; for (let x = Math.max(0, c1 - r2); x <= Math.min(r1, c1); x++) { const q = p(x); if (q <= here * (1 + 1e-7)) out += q; } return Math.min(1, out); }

/** Do two numbers go together? */
export function pearson(x, y) { const n = x.length, mx = mean(x), my = mean(y), sxy = sum(x.map((v, i) => (v - mx) * (y[i] - my))), sxx = sum(x.map(v => (v - mx) ** 2)), syy = sum(y.map(v => (v - my) ** 2)); if (!sxx || !syy) return null; const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))), left = 1 - r * r, t = left < 1e-14 ? Infinity : r * Math.sqrt((n - 2) / left), slope = sxy / sxx, half = 1.959964 / Math.sqrt(Math.max(1, n - 3)), z = Math.atanh(Math.max(-0.9999999, Math.min(0.9999999, r))); return { r, n, t, df: n - 2, p: n > 2 ? tP(t, n - 2) : 1, slope, start: my - slope * mx, low: n > 3 ? Math.tanh(z - half) : -1, high: n > 3 ? Math.tanh(z + half) : 1 }; }
export const spearman = (x, y) => pearson(ranks(x).r, ranks(y).r);
/** Do several statements measure the same thing? rows: one list of numbers per person, all complete. */
export function cronbach(rows) { const k = rows[0]?.length ?? 0; if (k < 2 || rows.length < 2) return null; const cols = Array.from({ length: k }, (_, j) => rows.map(r => r[j])), of = c => { const total = variance(c[0].map((_, i) => sum(c.map(x => x[i])))); return total ? c.length / (c.length - 1) * (1 - sum(c.map(variance)) / total) : 0; }; return { alpha: of(cols), n: rows.length, k, without: k > 2 ? cols.map((_, j) => of(cols.filter((_, i) => i !== j))) : [] }; }

const Z = { 90: 1.644854, 95: 1.959964, 99: 2.575829 };
/** How many people to ask. margin and share in percent; all: how many there are, or 0 when unknown; back: percent who will answer. */
export function sampleSize({ all = 0, margin = 5, sure = 95, share = 50, back = 100 }) { const z = Z[sure], p = share / 100, e = margin / 100, big = z * z * p * (1 - p) / (e * e), n = all ? big / (1 + (big - 1) / all) : big, need = Math.ceil(n - 1e-9), yamane = all ? Math.ceil(all / (1 + all * e * e) - 1e-9) : 0; return { need: all ? Math.min(all, need) : need, ask: Math.min(all || Infinity, Math.ceil(need / (back / 100) - 1e-9)), yamane }; }
/** How far a percentage may be off, in percent. */
export const marginOf = ({ n, all = 0, sure = 95, share = 50 }) => { const p = share / 100, fix = all > 1 && n < all ? Math.sqrt((all - n) / (all - 1)) : all && n >= all ? 0 : 1; return Z[sure] * Math.sqrt(p * (1 - p) / n) * fix * 100; };
/** Shares n places over groups by their size; the total is exact. */
export function shareOut(n, sizes) { const total = sum(sizes); if (!total) return sizes.map(() => 0); const raw = sizes.map(s => n * s / total), out = raw.map(Math.floor); let left = n - sum(out); for (const i of raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[1])) { if (left <= 0) break; out[i]++; left--; } return out; }
