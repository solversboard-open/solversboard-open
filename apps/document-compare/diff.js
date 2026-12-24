// Compares two documents word by word. A document is a list of paragraphs: { k: kind, lead: bullet or number, text, page }. No browser features, so it also runs in Node.
const WORD = /[\p{L}\p{M}\p{N}]+(?:['’.,\-‐‑/:@_][\p{L}\p{M}\p{N}]+)*|\.{3}|\S/gu, SOLO = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff]/, LEAD = /^\s*(?:[•◦▪‣·●○■□*–-]|\(?(?:\d+(?:\.\d+)*|[a-z]|[ivxlc]+)[.)]|\d+(?:\.\d+)+)\s+(?=\S)/i;
const SAME = { '‘': "'", '’': "'", '‚': "'", '`': "'", '´': "'", '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '–': '-', '—': '-', '−': '-', '‐': '-', '‑': '-', '…': '...', 'ﬀ': 'ff', 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬃ': 'ffi', 'ﬄ': 'ffl', 'ﬅ': 'st', 'ﬆ': 'st' };
/** How a word is compared: the same letters, quotes, dashes and joined letters count as equal however they are typed. */
export const keyOf = (s, o = {}) => { let k = s.normalize('NFC').replace(/[‘’‚`´“”„«»–—−‐‑…ﬀ-ﬆ]/g, c => SAME[c] ?? c); if (o.marks) k = k.replace(/(?<![\p{N}])[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+(?![\p{N}])/gu, '') || k; return o.letters ? k.toLowerCase() : k; };
/** All words of a document: { s: as written, gap: what stands before it, key, p: paragraph, start, end: first or last of its paragraph, word: letters or digits in it }. */
export function words(paras, o = {}) {
  const out = []; paras.forEach((para, p) => {
    let text = para.text, lead = para.lead ?? ''; if (o.lists && !lead) { const m = LEAD.exec(text); if (m) { lead = m[0].trim(); text = text.slice(m[0].length); } } const list = []; let at = 0, held = ''; const add = (s, i) => { const gap = i > at ? (text.slice(at, i).includes('\t') ? '\t' : ' ') : ''; at = i + s.length; const word = /[\p{L}\p{N}]/u.test(s); if (o.marks && !word && !/\p{S}/u.test(s)) { if (list.length) list.at(-1).s += gap + s; else held += gap + s; return; } list.push({ s: held + s, gap, key: keyOf(s, o), p, word }); held = ''; };
    for (const m of text.matchAll(WORD)) if (SOLO.test(m[0])) { let i = m.index; for (const c of m[0].match(/\P{M}\p{M}*/gu) ?? [m[0]]) { add(c, i); i += c.length; } } else add(m[0], m.index);
    if (held) list.push({ s: held, gap: '', key: keyOf(held, o), p, word: false }); if (!list.length) return; list[0].start = true; list[0].gap = ''; list[0].lead = lead; list.at(-1).end = true; for (const w of list) out.push(w);
  }); return out;
}
/** A word cut at the end of a PDF line ("agree-" + "ment") is written with \u00ad. Decides by the other document whether the hyphen belongs to it. */
export function mend(paras, other) { const seen = new Set(); if (!paras.some(p => p.text.includes('\u00ad'))) return paras; for (const p of other) for (const m of p.text.matchAll(WORD)) seen.add(keyOf(m[0]).toLowerCase()); return paras.map(p => ({ ...p, text: p.text.replace(/[\p{L}\p{N}\-']*[\p{L}\p{N}]\u00ad[\p{L}\p{N}][\p{L}\p{N}\-']*/gu, w => { const whole = w.replace(/\u00ad/g, ''), split = w.replace(/\u00ad/g, '-'); return !seen.has(whole.toLowerCase()) && seen.has(split.toLowerCase()) ? split : whole; }).replace(/\u00ad/g, '') })); }

/* ---------- which words belong together ---------- */
/** For every number of A the place of its partner in B, or -1. The order is kept. */
export function align(A, B) {
  const to = new Int32Array(A.length).fill(-1), todo = [[0, A.length, 0, B.length]];
  while (todo.length) {
    let [a0, a1, b0, b1] = todo.pop(); while (a0 < a1 && b0 < b1 && A[a0] === B[b0]) to[a0++] = b0++; while (a0 < a1 && b0 < b1 && A[a1 - 1] === B[b1 - 1]) to[--a1] = --b1; if (a0 === a1 || b0 === b1) continue;
    let pins = null; if (a1 - a0 + b1 - b0 > 600) for (const n of [8, 4, 2]) if ((pins = anchors(A, B, a0, a1, b0, b1, n)).length) break; if (!pins?.length) { if (shortest(A, B, a0, a1, b0, b1, to)) continue; pins = anchors(A, B, a0, a1, b0, b1, 1); if (!pins.length) continue; }
    let a = a0, b = b0; for (const [i, j, n] of pins) { if (i < a || j < b) continue; todo.push([a, i, b, j]); for (let k = 0; k < n; k++) to[i + k] = j + k; a = i + n; b = j + n; } todo.push([a, a1, b, b1]);
  } return to;
}
/** Stretches of n words found exactly once on both sides, in the longest order that fits both. */
function anchors(A, B, a0, a1, b0, b1, n) {
  const once = (X, x0, x1) => { const m = new Map(); for (let i = x0; i + n <= x1; i++) { let k = ''; for (let j = 0; j < n; j++) k += X[i + j] + ','; m.set(k, m.has(k) ? -1 : i); } return m; }, b = once(B, b0, b1), pairs = []; for (const [k, i] of once(A, a0, a1)) { const j = b.get(k); if (i >= 0 && j >= 0) pairs.push([i, j, n]); } pairs.sort((x, y) => x[0] - y[0]);
  const tails = [], before = []; pairs.forEach((p, i) => { let lo = 0, hi = tails.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pairs[tails[m]][1] < p[1]) lo = m + 1; else hi = m; } before[i] = lo ? tails[lo - 1] : -1; tails[lo] = i; }); const out = []; for (let i = tails.at(-1) ?? -1; i >= 0; i = before[i]) out.push(pairs[i]); return out.reverse();
}
/** The fewest words to take out and put in (Myers). False when the two sides differ too much for it. */
function shortest(A, B, a0, a1, b0, b1, to) {
  const n = a1 - a0, m = b1 - b0, most = Math.min(n + m, 2200), mid = most + 1, V = new Int32Array(2 * most + 3), trail = [];
  for (let d = 0; d <= most; d++) {
    trail.push(V.slice(mid - d - 1, mid + d + 2)); for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && V[mid + k - 1] < V[mid + k + 1]) ? V[mid + k + 1] : V[mid + k - 1] + 1, y = x - k; while (x < n && y < m && A[a0 + x] === B[b0 + y]) { x++; y++; } V[mid + k] = x; if (x < n || y < m) continue;
for (let e = d; e >= 0; e--) { const v = trail[e], q = x - y, at = s => v[s + e + 1], from = q === -e || (q !== e && at(q - 1) < at(q + 1)) ? q + 1 : q - 1, px = at(from), py = px - from; while (x > px && y > py) { x--; y--; to[a0 + x] = b0 + y; } if (e) { x = px; y = py; } } return true;
    }
  } return false;
}

/* ---------- changes people can read ---------- */
/** Runs in turn: { eq, a0, a1, b0, b1 }. */
function runsOf(to, n) { const out = []; let a = 0, b = 0; while (a < to.length || b < n) { let i = a; while (i < to.length && to[i] < 0) i++; const j = i < to.length ? to[i] : n; if (i > a || j > b) out.push({ eq: false, a0: a, a1: i, b0: b, b1: j }); a = i; b = j; while (a < to.length && to[a] === b) { a++; b++; } if (a > i) out.push({ eq: true, a0: i, a1: a, b0: j, b1: b }); } return out; }
/** A few equal words between two rewritten parts only make a puzzle, so they join the change. A whole paragraph that stayed is never swallowed. */
function calm(runs, a, b) { const size = (w, i, j) => { let n = 0; for (; i < j; i++) n += w[i].s.length + 1; return n; }, big = r => Math.max(size(a, r.a0, r.a1), size(b, r.b0, r.b1)), out = []; for (const r of runs) { out.push(r); while (out.length >= 3 && !out.at(-1).eq) { const [x, e, y] = out.slice(-3); if (!e?.eq || x.eq) break; let n = 0; for (let i = e.a0; i < e.a1; i++) if (a[i].word) n++; const len = size(a, e.a0, e.a1); let whole = false, open = false; for (let i = e.a0, j = e.b0; i < e.a1; i++, j++) { if (a[i].start && b[j].start) open = true; if (open && a[i].end && b[j].end) whole = true; if (a[i].end || b[j].end) open = false; } if (whole || n > 4 || len > big(x) || len > big(y)) break; out.splice(-3, 3, { eq: false, a0: x.a0, a1: y.a1, b0: x.b0, b1: y.b1 }); } } return out; }
/** "the {old the} house" or "{the old} the house": moves a change to where a paragraph or sentence starts or ends. */
function settle(runs, a, b) {
  for (let i = 0; i < runs.length; i++) { const r = runs[i]; if (r.eq) continue; const add = r.a0 === r.a1; if (!add && r.b0 !== r.b1) continue; const w = add ? b : a, f = add ? ['b0', 'b1'] : ['a0', 'a1'], prev = runs[i - 1], next = runs[i + 1], s = r[f[0]], e = r[f[1]], lo = prev ? Math.min(400, prev.a1 - prev.a0) : 0, hi = next ? Math.min(400, next.a1 - next.a0) : 0; let least = 0, most = 0; while (least < lo && w[s - least - 1].key === w[e - least - 1].key) least++; while (most < hi && w[s + most].key === w[e + most].key) most++; if (!least && !most) continue;
    const score = d => { const x = s + d, y = e + d - 1; return (w[x].start ? 4 : 0) + (w[y].end ? 4 : 0) + (x > 0 && /[.!?;:]$/.test(w[x - 1].s) ? 2 : 0) + (/[.!?;:,]$/.test(w[y].s) ? 1 : 0) + (w[x].word ? 0.5 : 0); }; let best = 0, top = score(0); for (let d = -least; d <= most; d++) { const v = score(d); if (v > top) { top = v; best = d; } } if (!best) continue; for (const k of ['a0', 'a1', 'b0', 'b1']) r[k] += best; if (prev) { prev.a1 += best; prev.b1 += best; } if (next) { next.a0 += best; next.b0 += best; } }
  return runs.filter(r => r.a0 < r.a1 || r.b0 < r.b1);
}
const parts = (w, i, j) => { const out = []; for (; i < j; i++) if (!out.length || w[i].start) out.push([i, i + 1]); else out.at(-1)[1]++; return out; };
/** Which removed paragraph belongs to which added one: the most alike, in order. */
function couple(D, I, a, b) {
  if (D.length === I.length || !D.length || !I.length) return Array.from({ length: Math.max(D.length, I.length) }, (_, i) => [D[i], I[i]]); const bag = (w, [i, j]) => { const s = new Set(); for (; i < j; i++) if (w[i].word) s.add(w[i].key); return s; }, x = D.map(p => bag(a, p)), y = I.map(p => bag(b, p)), like = (p, q) => { let n = 0; for (const k of p) if (q.has(k)) n++; return p.size + q.size ? 2 * n / (p.size + q.size) : 0; }; if (D.length * I.length > 40000) return [...D.map(p => [p]), ...I.map(p => [undefined, p])];
  const w = I.length + 1, best = new Float32Array((D.length + 1) * w); for (let i = D.length - 1; i >= 0; i--) for (let j = I.length - 1; j >= 0; j--) { const v = like(x[i], y[j]); best[i * w + j] = Math.max(best[(i + 1) * w + j], best[i * w + j + 1], v > 0.2 ? v + best[(i + 1) * w + j + 1] : 0); }
  const out = []; let i = 0, j = 0; while (i < D.length || j < I.length) { const now = best[i * w + j]; if (i < D.length && j < I.length && now > 0 && now !== best[(i + 1) * w + j] && now !== best[i * w + j + 1]) out.push([D[i++], I[j++]]); else if (i < D.length && (j >= I.length || now === best[(i + 1) * w + j])) out.push([D[i++]]); else out.push([undefined, I[j++]]); } return out;
}
/** Where paragraphs were added or removed, a word or two that happens to match can tie the wrong ones together. Lines up whole paragraphs first and compares inside each pair again. */
function regroup(runs, a, b, A, B) {
  const out = []; for (let n = 0; n < runs.length; n++) {
    const r = { ...runs[n] }, next = runs[n + 1]; if (r.eq || parts(a, r.a0, r.a1).length === parts(b, r.b0, r.b1).length) { out.push(r); continue; } const prev = out.at(-1), few = (i, j) => { let k = 0; for (; i < j; i++) if (a[i].word) k++; return k <= 4; };
    if (prev?.eq) for (let i = prev.a1 - 1, j = prev.b1 - 1; i >= prev.a0 && few(i, prev.a1); i--, j--) if (a[i].start && b[j].start) { if (a[prev.a1 - 1].end && b[prev.b1 - 1].end) break; r.a0 = prev.a1 = i; r.b0 = prev.b1 = j; if (i === prev.a0) out.pop(); break; } else if (a[i].end || b[j].end) break;
    if (next?.eq) for (let i = next.a0, j = next.b0; i < next.a1 && few(next.a0, i + 1); i++, j++) { if (a[i].start && b[j].start) break; if (a[i].end && b[j].end) { r.a1 = next.a0 = i + 1; r.b1 = next.b0 = j + 1; break; } }
    const D = parts(a, r.a0, r.a1), I = parts(b, r.b0, r.b1), first = [], last = []; if (D.length && I.length && !a[r.a1 - 1].end && !b[r.b1 - 1].end) last.push([D.pop(), I.pop()]);     // both run on into the same paragraph
    if (D.length && I.length && !a[r.a0].start && !b[r.b0].start) first.push([D.shift(), I.shift()]);
    let i = r.a0, j = r.b0; for (const [d, k] of [...first, ...couple(D, I, a, b), ...last]) { const p = d ? d[1] : i, q = k ? k[1] : j; if (d && k) for (const x of settle(calm(runsOf(align(A.subarray(i, p), B.subarray(j, q)), q - j), a.slice(i, p), b.slice(j, q)), a.slice(i, p), b.slice(j, q))) out.push({ eq: x.eq, a0: x.a0 + i, a1: x.a1 + i, b0: x.b0 + j, b1: x.b1 + j }); else out.push({ eq: false, a0: i, a1: p, b0: j, b1: q }); i = p; j = q; }
  } return out.filter(r => r.a0 < r.a1 || r.b0 < r.b1);
}
const isNumber = w => /\p{N}/u.test(w.s);
/** Compares two lists of paragraphs. { rows: [{ a, b: paragraph numbers or null, bits: [{ t: 'eq' | 'del' | 'ins', a, b: text on each side, c: change }], changes }], changes: [{ del, ins: words, numbers, moved: partner, row }], added, removed, moved, same: 0 to 1, words: [n, m] } */
export function compare(first, second, o = {}) {
  const a = words(mend(first, second), o), b = words(mend(second, first), o), ids = new Map(), id = w => { let n = ids.get(w.key); if (n === undefined) ids.set(w.key, n = ids.size); return n; }, A = Int32Array.from(a, id), B = Int32Array.from(b, id), runs = regroup(settle(calm(runsOf(align(A, B), B.length), a, b), a, b), a, b, A, B), rows = [], changes = []; let row = null, shut = false;
  const fresh = () => { row = { a: null, b: null, bits: [], changes: [] }; rows.push(row); shut = false; }, say = (w, i, j, part) => { let s = ''; for (; i < j; i++) s += (w[i].start && part ? ' ' : w[i].gap) + w[i].s; return s; }, put = bit => { const last = row.bits.at(-1); if (last && last.t === bit.t && last.c === bit.c) { last.a += bit.a; last.b += bit.b; } else row.bits.push(bit); };
  for (const r of runs) {
    if (r.eq) { for (let i = r.a0, j = r.b0; i < r.a1; i++, j++) { const x = a[i], y = b[j]; if (!row || (y.start && row.b !== null) || (x.start && y.start && row.bits.length) || (x.start && row.a !== null && row.b === null) || (shut && (x.start || y.start))) fresh(); put({ t: 'eq', a: x.start && row.a !== null ? ' ' + x.s : x.gap + x.s, b: y.start && row.b !== null ? ' ' + y.s : y.gap + y.s }); row.a ??= x.p; row.b ??= y.p; } continue; }
    for (const [d, n] of couple(parts(a, r.a0, r.a1), parts(b, r.b0, r.b1), a, b)) {
      const c = changes.length, one = { del: 0, ins: 0, numbers: false, moved: null }, count = (w, p) => { let k = 0; if (p) for (let i = p[0]; i < p[1]; i++) if (w[i].word) k++; return k; }, nums = (w, p) => (p ? w.slice(...p).filter(isNumber).map(q => q.key).join(' ') : ''); one.del = count(a, d); one.ins = count(b, n); one.numbers = nums(a, d) !== nums(b, n); one.keyD = d && one.del >= 4 ? a.slice(...d).filter(q => q.word).map(q => q.key).join(' ') : ''; one.keyI = n && one.ins >= 4 ? b.slice(...n).filter(q => q.word).map(q => q.key).join(' ') : ''; changes.push(one);
      if (d) { if (!row || shut || (a[d[0]].start && row.bits.length)) fresh(); put({ t: 'del', a: say(a, ...d, false), b: '', c }); row.a ??= a[d[0]].p; } if (n) { if (!row || shut || (b[n[0]].start && row.b !== null)) fresh(); put({ t: 'ins', a: '', b: say(b, ...n, false), c }); row.b ??= b[n[0]].p; } one.row = rows.length - 1; if (!row.changes.includes(c)) row.changes.push(c); if ((!d || !n) && (d ? a[d[1] - 1].end : b[n[1] - 1].end) && (d ? a[d[0]].start : b[n[0]].start)) shut = true;
    }
  }
  const gone = new Map(); changes.forEach((c, i) => { if (c.keyD) gone.set(c.keyD, [...(gone.get(c.keyD) ?? []), i]); }); let moved = 0; changes.forEach((c, i) => { const l = c.keyI && gone.get(c.keyI); if (!l?.length) return; const from = l.shift(); if (from === i) return; c.from = from; changes[from].to = i; moved++; });
  let eq = 0, added = 0, removed = 0; for (const r of runs) if (r.eq) for (let i = r.a0; i < r.a1; i++) if (a[i].word) eq++; for (const c of changes) { if (c.from === undefined) added += c.ins; if (c.to === undefined) removed += c.del; delete c.keyD; delete c.keyI; delete c.moved; } const n = [a, b].map(w => w.reduce((k, q) => k + (q.word ? 1 : 0), 0)); const leads = [new Map(), new Map()]; [a, b].forEach((w, i) => w.forEach(q => { if (q.lead) leads[i].set(q.p, q.lead); }));
  for (const r of rows) { r.leadA = r.a === null ? '' : leads[0].get(r.a) ?? ''; r.leadB = r.b === null ? '' : leads[1].get(r.b) ?? ''; } return { rows, changes, added, removed, moved, same: n[0] + n[1] ? 2 * eq / (n[0] + n[1]) : 1, words: n };
}
/** The result as paragraphs for a Word file with tracked changes. */
export function tracked(result, first, second) { return result.rows.map(r => { const p = r.b === null ? first[r.a] : second[r.b], lead = r.b === null ? r.leadA : r.leadB, dot = /^[•◦▪]$/.test(lead), c = r.bits.map(q => ({ text: (q.t === 'del' ? q.a : q.b), ...(q.t !== 'eq' && { [q.t]: true }) })); if (lead && !dot) c.unshift({ text: lead + ' ', ...(r.a === null ? { ins: true } : r.b === null ? { del: true } : {}) }); return { t: p.k === 'h' ? 'h' : dot ? 'li' : 'p', level: p.k === 'h' ? p.level ?? 2 : 0, ordered: false, c, mark: r.a === null ? 'ins' : r.b === null ? 'del' : undefined }; }); }
