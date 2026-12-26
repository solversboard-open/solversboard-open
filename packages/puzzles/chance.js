// Chance that can be repeated: the same number always gives the same puzzle.
export function chance(seed) { let a = (seed >>> 0) || 1; const next = () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; const below = n => Math.floor(next() * n); return { next, below, pick: l => l[below(l.length)], mix: l => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = below(i + 1); [c[i], c[j]] = [c[j], c[i]]; } return c; } }; }
/** Own numbers for the first, second, third sheet of one puzzle. */
export const another = (seed, i) => (Math.imul(seed + i * 7919, 2654435761) >>> 0) % 1000003 + 1;
