// Ayo, also called oware: twelve holes with four seeds each. Two common ways to play.
/** Holes 0 to 5 belong to the first player, 6 to 11 to the second. oware: 2 or 3 seeds in the last hole on the other side are taken. ayoayo: sowing goes on until the last seed falls into an empty hole; on one's own side the seeds opposite are taken. */
export const AYO = ['oware', 'ayoayo'];
/** Sows from a hole. Returns { b, got, way: the holes in the order of the seeds }. */
export function sow(b0, from, me, kind) {
  const b = b0.slice(), way = []; let i = from, n = b[i], got = 0; b[i] = 0; const mine = k => (k < 6) === (me === 0);
  if (kind === 'ayoayo') { let start = from; for (let lap = 0; lap < 60; lap++) { while (n) { i = (i + 1) % 12; if (i === start) continue; b[i]++; n--; way.push(i); } if (b[i] === 1) { if (mine(i)) { const over = 11 - i; if (b[over]) { got = b[over]; b[over] = 0; } } break; } if (lap === 59) break; n = b[i]; b[i] = 0; start = i; } return { b, got, way }; }
  while (n) { i = (i + 1) % 12; if (i === from) continue; b[i]++; n--; way.push(i); } const c = b.slice(); let k = i, sum = 0; while (!mine(k) && (c[k] === 2 || c[k] === 3)) { sum += c[k]; c[k] = 0; k = (k + 11) % 12; } const rest = c.reduce((a, v, j) => a + (mine(j) ? 0 : v), 0); /* taking everything the other has is not allowed: then nothing is taken */ return sum && rest ? { b: c, got: sum, way } : { b, got: 0, way };
}
const side = (b, p) => b.slice(p * 6, p * 6 + 6).reduce((a, v) => a + v, 0);
export const ayo = {
  start: o => ({ b: Array(12).fill(4), got: [0, 0], p: 0, kind: o.kind, quiet: 0, last: null }), turn: s => s.p, id: s => s.b.join() + s.p + '|' + s.got.join(),
  moves(s) { const own = [0, 1, 2, 3, 4, 5].map(i => i + s.p * 6).filter(i => s.b[i]); if (side(s.b, 1 - s.p) || !own.length) return own.map(i => ({ id: String(i), from: i })); /* the other must get something to play with */ return own.filter(i => side(sow(s.b, i, s.p, s.kind).b, 1 - s.p)).map(i => ({ id: String(i), from: i })); },
  play(s, m) { const r = sow(s.b, m.from, s.p, s.kind), got = s.got.slice(); got[s.p] += r.got; return { ...s, b: r.b, got, p: 1 - s.p, quiet: r.got ? 0 : s.quiet + 1, last: { from: m.from, way: r.way, got: r.got } }; },
  /** Seeds that are left belong to the player on whose side they lie. */ final: s => [0, 1].map(p => s.got[p] + side(s.b, p)),
  end(s) { const w = ([a, b], why) => ({ win: a === b ? -1 : a > b ? 0 : 1, why, points: [a, b] }); if (s.got[0] > 24 || s.got[1] > 24) return w(s.got, 'w_most'); if (!ayo.moves(s).length || s.quiet >= 60) return w(ayo.final(s), s.quiet >= 60 ? 'w_quiet' : 'w_seeds'); return null; },
  value(s) { const me = s.p, o = 1 - me; let v = (s.got[me] - s.got[o]) * 100; for (let i = 0; i < 6; i++) { const a = s.b[me * 6 + i], b = s.b[o * 6 + i]; if (s.kind === 'oware') v += (b === 1 || b === 2 ? 9 : 0) - (a === 1 || a === 2 ? 9 : 0); v += (a ? 6 : 0) - (b ? 6 : 0); } return v; }, wild: [260, 5, 0],
};
