// Four in a row: seven columns, six rows; a piece falls to the lowest free place.
const LINES = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (x + 3 * a < 7 && y + 3 * b < 6 && y + 3 * b >= 0) LINES.push([0, 1, 2, 3].map(i => (y + i * b) * 7 + x + i * a)); const THROUGH = Array.from({ length: 42 }, (_, i) => LINES.filter(l => l.includes(i)));
/** Places are counted from the top left; 1 is the first player, 2 the second. */
export const four = {
  start: () => ({ b: '0'.repeat(42), p: 0, n: 0, last: -1 }), turn: s => s.p, id: s => s.b,
  moves: s => [3, 2, 4, 1, 5, 0, 6].filter(x => s.b[x] === '0').map(x => ({ id: String(x), x })),
  play(s, m) { let y = 5; while (s.b[y * 7 + m.x] !== '0') y--; const i = y * 7 + m.x; return { b: s.b.slice(0, i) + (s.p + 1) + s.b.slice(i + 1), p: 1 - s.p, n: s.n + 1, last: i }; },
  row: s => (s.last < 0 ? null : THROUGH[s.last].find(l => l.every(i => s.b[i] === s.b[s.last])) ?? null),
  end: s => (four.row(s) ? { win: 1 - s.p, why: 'w_four' } : s.n === 42 ? { win: -1, why: 'w_full' } : null),
  value(s) { const me = String(s.p + 1); let v = 0; for (const l of LINES) { let a = 0, b = 0; for (const i of l) { const c = s.b[i]; if (c === '0') continue; if (c === me) a++; else b++; } if (a && b) continue; v += [0, 1, 6, 30][a] - [0, 1, 6, 30][b]; } return v; }, wild: [14, 0, 0],
};
