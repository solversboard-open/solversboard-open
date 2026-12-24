// School letters as outlines: puts words together (with the right joins), and finds the middle of each stroke for dotted letters. Sizes are per 1000, y goes up from the writing line.
import { inflate } from './paper.js';
/** packed: SB_LETTERS from vendor/letter-shapes.js. */
export async function openLetters(packed) { return JSON.parse(new TextDecoder().decode(await inflate(Uint8Array.from(atob(packed), c => c.charCodeAt(0))))); }
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', BELOW = '\u0323\u0324\u0326\u0327\u0328\u0330\u0331';
const parse = d => [...d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)].map(m => [m[1], ...m[2].split(' ').filter(Boolean).map(Number)]);
const bounds = cmds => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const m of cmds) for (let i = 1; i < m.length; i += 2) { a = Math.min(a, m[i]); c = Math.max(c, m[i]); b = Math.min(b, m[i + 1]); d = Math.max(d, m[i + 1]); } return c < a ? null : [a, b, c, d]; };
const contours = cmds => { const out = []; for (const m of cmds) { if (m[0] === 'M') out.push([]); out.at(-1)?.push(m); } return out; };

/** The points of a filled shape's middle line, in writing order: lists of [x, y]. */
export function middle(cmds) {
  const box = bounds(cmds); if (!box) return []; const K = 0.14, pad = 3, ox = box[0] * K - pad, oy = box[1] * K - pad, W = Math.ceil((box[2] - box[0]) * K) + pad * 2 + 1, H = Math.ceil((box[3] - box[1]) * K) + pad * 2 + 1, px = new Uint8Array(W * H), edges = []; let x = 0, y = 0, sx = 0, sy = 0;
  const to = (a, b) => { if (b !== y) edges.push([x, y, a, b]); x = a; y = b; }, P = (m, i) => [m[i] * K - ox, m[i + 1] * K - oy];
  for (const m of cmds) { if (m[0] === 'M') { [x, y] = P(m, 1); sx = x; sy = y; } else if (m[0] === 'L') to(...P(m, 1)); else if (m[0] === 'Z') to(sx, sy); else { const q = m[0] === 'Q', a = [x, y], b = P(m, 1), c = P(m, 3), d = q ? c : P(m, 5); for (let i = 1; i <= 10; i++) { const s = i / 10, r = 1 - s; to(...(q ? [0, 1].map(k => r * r * a[k] + 2 * r * s * b[k] + s * s * c[k]) : [0, 1].map(k => r ** 3 * a[k] + 3 * r * r * s * b[k] + 3 * r * s * s * c[k] + s ** 3 * d[k]))); } } }
  for (let j = 0; j < H; j++) { const v = j + 0.5, cuts = []; for (const [a, b, c, d] of edges) if (b <= v !== d <= v) cuts.push(a + (v - b) / (d - b) * (c - a)); cuts.sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i += 2) for (let k = Math.max(0, Math.ceil(cuts[i] - 0.5)); k < cuts[i + 1] - 0.5; k++) px[j * W + k] = 1; }
  const N = [-W, -W + 1, 1, W + 1, W, W - 1, -1, -W - 1], whole = px.slice(), blobs = []; for (let i = 0; i < whole.length; i++) if (whole[i]) { const blob = [i]; whole[i] = 0; for (let k = 0; k < blob.length; k++) for (const o of N) if (whole[blob[k] + o]) { whole[blob[k] + o] = 0; blob.push(blob[k] + o); } blobs.push(blob); }
  let live = blobs.flat(); const [n0, n1, n2, n3, n4, n5, n6, n7] = N;
  for (let again = true; again;) { again = false; for (const odd of [0, 1]) { const off = []; for (const i of live) { const a = px[i + n0], b = px[i + n1], c = px[i + n2], d = px[i + n3], e = px[i + n4], f = px[i + n5], g = px[i + n6], h = px[i + n7], sum = a + b + c + d + e + f + g + h; if (sum < 2 || sum > 6 || (odd ? a & c & g || a & e & g : a & c & e || c & e & g)) continue; if ((a < b) + (b < c) + (c < d) + (d < e) + (e < f) + (f < g) + (g < h) + (h < a) === 1) off.push(i); } for (const i of off) px[i] = 0; if (off.length) { again = true; live = live.filter(i => px[i]); } } }
  for (const b of blobs) if (!b.some(i => px[i])) { const mean = f => b.reduce((n, i) => n + f(i), 0) / b.length; px[Math.round(mean(i => Math.floor(i / W))) * W + Math.round(mean(i => i % W))] = 1; }       // a round dot can wear away completely
  const list = []; for (let i = 0; i < px.length; i++) if (px[i]) list.push(i); const near = i => N.filter(o => px[i + o]).map(o => i + o), ends = list.filter(i => near(i).length < 2), out = [], real = i => [(i % W + 0.5 + ox) / K, (Math.floor(i / W) + 0.5 + oy) / K], starts = [...ends.sort((a, b) => b - a), ...list.sort((a, b) => b - a)];
  for (const s of starts) { if (!px[s]) continue; const todo = [s]; while (todo.length) { let i = todo.pop(), dir = 0; if (!px[i]) continue; const run = []; while (i !== undefined) { px[i] = 0; run.push(real(i)); const n = near(i); if (!n.length) break; const turn = o => { const a = N.indexOf(o - i), t = Math.abs(a - dir) % 8; return Math.min(t, 8 - t); }; n.sort((a, b) => turn(a) - turn(b)); todo.push(...n.slice(1)); dir = N.indexOf(n[0] - i); i = n[0]; } out.push(run); } } return out;
}

export class Hand {
  /** face: 'print', 'joined' or 'loops'. */
  constructor(data, face) { this.data = data; this.face = data[face]; this.cache = new Map(); const b = c => this.box(this.plain(c)), x = b('x'), l = b('l'), p = b('p'); this.x = x[3]; this.up = Math.max(l[3], b('H')[3]); this.down = -p[1]; }
  parsed(key, d) { if (!this.cache.has(key)) this.cache.set(key, parse(d)); return this.cache.get(key); }
  box(cmds) { return bounds(cmds); }
  plain(c) { const own = this.face.plain[c], g = own ?? this.data.print.plain[c]; return g ? this.parsed((own ? 'o' : 'p') + c, g[1]) : null; }
  /** Words to pieces: { list: [{ key, cmds, x, y }], w, missing: letters that can't be drawn }. */
  set(text) {
    const chars = []; for (const c of text.normalize('NFD').replace(/[\u2010\u2011]/g, '-').replace(/\u02bc/g, '’')) { if (/\p{M}/u.test(c)) { if (chars.length) chars.at(-1).marks.push(c); } else chars.push({ c, marks: [] }); } const list = [], missing = new Set(), { table, ways, parts } = this.face; let x = 0; const at = i => (chars[i] ? ABC.indexOf(chars[i].c) + 1 : 0);
    chars.forEach(({ c, marks }, i) => {
      if (/\s/.test(c)) { x += c === '\t' ? 1200 : 330; return; } const k = ABC.indexOf(c), before = list.length, from = x; let first = null;
      if (table && k >= 0) { for (const [g, w, dx, dy] of ways[table[(at(i - 1) * 52 + k) * 53 + at(i + 1)]]) { const cmds = this.parsed('g' + g, parts[g]); list.push({ key: 'g' + g, cmds, x: x + dx, y: dy }); x += w; } } else { const own = this.face.plain[c], g = own ?? this.data.print.plain[c]; if (!g) { missing.add(c); return; } list.push({ key: (own ? 'o' : 'p') + c, cmds: this.parsed((own ? 'o' : 'p') + c, g[1]), x, y: 0 }); x += g[0]; }
      if (!marks.length || list.length === before) return; first = list[before]; const high = marks.some(m => !BELOW.includes(m)); if (high && 'ij'.includes(c)) { const key = first.key + 'x'; if (!this.cache.has(key)) this.cache.set(key, contours(first.cmds).filter(q => bounds(q)[1] < this.x * 0.98).flat()); first.key = key; first.cmds = this.cache.get(key); }
      const b = bounds(first.cmds) ?? [0, 0, x - from, this.x]; let top = b[3] + first.y; for (const m of marks) { const g = this.data.print.marks[m]; if (!g) { missing.add(c + m); continue; } const cmds = this.parsed('m' + m, g[1]), q = bounds(cmds), under = BELOW.includes(m), y = under ? 0 : top + 60 - q[1], mx = m === '\u031b' ? b[2] : (b[0] + b[2]) / 2; list.push({ key: 'm' + m, cmds, x: first.x + mx - (q[0] + q[2]) / 2, y }); if (!under) top = q[3] + y; }
    }); let left = 0; for (const p of list) left = Math.min(left, (bounds(p.cmds)?.[0] ?? 0) + p.x); if (left < 0) { for (const p of list) p.x -= left; x -= left; } return { list, w: x, missing: [...missing] };     // some joined letters start with a stroke to the left
  }
  /** How high and low a set word really reaches. */
  reach(set) { let up = 0, down = 0; for (const p of set.list) { const b = this.box(p.cmds); if (b) { up = Math.max(up, b[3] + p.y); down = Math.min(down, b[1] + p.y); } } return [up, -down]; }
  /** Outlines for Paper.path, one for each piece. k: points per unit, (x, y) the start of the writing line. */
  outlines(set, x, y, k) {
    const f = v => String(Math.round(v * 100) / 100); return set.list.map(p => { let cx = 0, cy = 0; const X = v => x + (v + p.x) * k, Y = v => y - (v + p.y) * k, out = []; for (const m of p.cmds) { if (m[0] === 'Z') out.push('Z'); else if (m[0] === 'Q') { const [, a, b, c, d] = m; out.push(`C${[X(cx + (a - cx) * 2 / 3), Y(cy + (b - cy) * 2 / 3), X(c + (a - c) * 2 / 3), Y(d + (b - d) * 2 / 3), X(c), Y(d)].map(f).join(' ')}`); } else out.push(m[0] + m.slice(1).map((v, i) => f(i % 2 ? Y(v) : X(v))).join(' ')); if (m.length > 2) { cx = m.at(-2); cy = m.at(-1); } } return out.join(''); }).filter(Boolean);
  }
  /** Dots along the middle of the strokes, `gap` apart: [[x, y]] per 1000. */
  dots(set, gap) {
    if (set.dots?.gap === gap) return set.dots.list; const out = [], close = (x, y, r) => { for (let i = out.length - 1; i >= 0; i--) { const dx = out[i][0] - x, dy = out[i][1] - y; if (dx * dx + dy * dy < r * r) return true; } return false; };
    for (const p of set.list) { const key = 'd' + p.key; if (!this.cache.has(key)) this.cache.set(key, middle(p.cmds)); for (const run of this.cache.get(key)) { let gone = gap, last = null; run.forEach(([a, b], i) => { const x = a + p.x, y = b + p.y; if (last) gone += Math.hypot(x - last[0], y - last[1]); last = [x, y]; const end = i === run.length - 1; if ((gone >= gap && !close(x, y, gap * 0.78)) || (end && !close(x, y, gap * 0.7))) { out.push([x, y]); gone = 0; } }); } } set.dots = { gap, list: out }; return out;
  }
}
