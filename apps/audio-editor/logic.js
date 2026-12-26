// The edit list: which stretches of which sounds play one after the other. The sounds themselves are never changed. All places are whole samples at 48,000 a second.
export const RATE = 48000;
export const PEAKS = 200;
export const TICKS = 50;
export const SPEEDS = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 3];
/** src: which sound ('' is silence); from, to: place in it; db: louder or quieter; a, b: fade, from a at the start to b at the end (0 to 1); take: pieces of one recording move together. */
export const newPart = (src, from, to, take, more = {}) => ({ src, from, to, db: 0, a: 1, b: 1, speed: 1, take, ...more });
export const lengthOf = p => Math.max(0, Math.round((p.to - p.from) / p.speed));
export const total = l => l.reduce((n, p) => n + lengthOf(p), 0);
export const startsOf = l => { let n = 0; return l.map(p => { const v = n; n += lengthOf(p); return v; }); };
/** Follows on from the one before in the same sound, so no seam can be heard. */
export const follows = (p, q) => !!p && !!q && p.src === q.src && p.to === q.from && p.speed === q.speed;
const same = (p, q) => follows(p, q) && p.db === q.db && p.take === q.take && [p.a, p.b, q.a, q.b].every(v => v === 1);
/** Leaves out empty pieces and puts pieces together again that belong together. */
export function tidy(l) { const out = []; for (const p of l) { if (lengthOf(p) < 1) continue; const last = out.at(-1); if (last && ((same(last, p) && p.src) || (!p.src && !last.src && last.take === p.take))) out[out.length - 1] = { ...last, to: p.src ? p.to : last.to + p.to - p.from }; else out.push(p); } return out; }
/** Cuts one piece in two, `at` samples after its start. */
function halve(p, at) { const n = lengthOf(p), mid = Math.min(p.to, Math.max(p.from, p.from + Math.round(at * p.speed))), v = p.a + (p.b - p.a) * at / n; return [{ ...p, to: mid, b: v }, { ...p, from: mid, a: v }]; }
/** Makes sure a piece begins at t. Returns [list, number of that piece]. */
export function cutAt(l, t) { let at = 0; for (let i = 0; i < l.length; i++) { const n = lengthOf(l[i]); if (t <= at) return [l, i]; if (t < at + n) return [[...l.slice(0, i), ...halve(l[i], t - at), ...l.slice(i + 1)], i + 1]; at += n; } return [l, l.length]; }
export function stretch(l, s, e) { const [a, i] = cutAt(l, s), [b, j] = cutAt(a, e); return [b, i, j]; }
const change = (l, s, e, f) => { const [b, i, j] = stretch(l, s, e); return tidy(b.flatMap((p, k) => (k >= i && k < j ? f(p) : p))); };
export const remove = (l, s, e) => change(l, s, e, () => []);
export const pick = (l, s, e) => { const [b, i, j] = stretch(l, s, e); return tidy(b.slice(i, j)); };
export const silence = (l, s, e) => change(l, s, e, p => newPart('', 0, lengthOf(p), p.take));
export const paste = (l, t, more) => { const [b, i] = cutAt(l, t); return tidy([...b.slice(0, i), ...more, ...b.slice(i)]); };
export const louder = (l, s, e, db) => change(l, s, e, p => ({ ...p, db: Math.max(-40, Math.min(30, p.db + db)) }));
export const faster = (l, s, e, speed) => change(l, s, e, p => (p.src ? { ...p, speed } : p));
/** way 1: from nothing to full, -1: from full to nothing. Works on top of fades that are there. */
export function fade(l, s, e, way) { const [b, i, j] = stretch(l, s, e), st = startsOf(b), n = Math.max(1, e - s), f = t => { const k = Math.min(1, Math.max(0, (t - s) / n)); return way > 0 ? k : 1 - k; }; return tidy(b.map((p, k) => (k >= i && k < j ? { ...p, a: p.a * f(st[k]), b: p.b * f(st[k] + lengthOf(p)) } : p))); }
/** A new take begins at t, so what follows can be moved on its own. */
export function split(l, t, take) { const [b, i] = cutAt(l, t); if (i < 1 || i >= b.length) return l; const old = b[i].take; let on = true; return b.map((p, k) => { if (k < i) return p; if (p.take !== old) on = false; return on ? { ...p, take } : p; }); }
/** What stands in the list on the page: neighbouring pieces of one take. */
export function takes(l) { const out = [], st = startsOf(l); l.forEach((p, i) => { const last = out.at(-1); if (last && last.take === p.take) { last.to = i + 1; last.end = st[i] + lengthOf(p); } else out.push({ take: p.take, from: i, to: i + 1, start: st[i], end: st[i] + lengthOf(p), src: '' }); const o = out.at(-1); o.src ||= p.src; }); return out; }
/** Moves the k-th take one place earlier (-1) or later (1). */
export function shift(l, k, way) { const t = takes(l), a = t[Math.min(k, k + way)], b = t[Math.max(k, k + way)]; return a && b ? [...l.slice(0, a.from), ...l.slice(b.from, b.to), ...l.slice(a.from, a.to), ...l.slice(b.to)] : l; }

/* ---------- how loud ---------- */
/** Loudness as radio and streaming services measure it (LUFS), from the strength of every 1/50 second. null: nothing to hear. */
export function loudness(energy, a = 0, b = energy.length) { const l = []; for (let i = a; i + 20 <= b; i += 5) { let s = 0; for (let k = i; k < i + 20; k++) s += energy[k]; l.push(s / 20); } if (!l.length && b > a) { let s = 0; for (let k = a; k < b; k++) s += energy[k]; l.push(s / (b - a)); } const lufs = e => -0.691 + 10 * Math.log10(e), mean = x => x.reduce((n, v) => n + v, 0) / x.length, loud = l.filter(e => e > 0 && lufs(e) > -70); if (!loud.length) return null; const gate = mean(loud) / 10; return lufs(mean(loud.filter(e => e >= gate))); }
/** Brings every sound to the same loudness. */
export function evenOut(l, tapes, aim = -16) { const db = new Map(); for (const id of new Set(l.map(p => p.src).filter(Boolean))) { const t = tapes.get(id), parts = l.filter(p => p.src === id), e = Float32Array.from(parts.flatMap(p => [...t.energy.subarray(Math.floor(p.from / RATE * TICKS), Math.ceil(p.to / RATE * TICKS))])), v = loudness(e); db.set(id, v === null ? 0 : Math.round(Math.max(-30, Math.min(30, aim - v)) * 10) / 10); } return tidy(l.map(p => (p.src ? { ...p, db: db.get(p.src) } : p))); }
/** Makes pauses longer than `min` seconds as short as `keep` seconds. Returns { list, n, saved } with saved in samples, or null when speech and background can't be told apart. */
export function shorten(l, tapes, min, keep) {
  const S = RATE / TICKS, dbs = []; for (const p of l) if (p.src) { const e = tapes.get(p.src).energy; for (let i = Math.ceil(p.from / S); i < Math.floor(p.to / S); i++) dbs.push(Math.max(-90, 10 * Math.log10(e[i] + 1e-12))); } const own = l.some(p => !p.src); if (dbs.length < TICKS && !own) return null; dbs.sort((a, b) => a - b); const low = dbs[Math.floor(dbs.length * 0.05)] ?? 0, high = dbs[Math.floor(dbs.length * 0.95)] ?? 0, clear = high - low >= 10; if (!clear && !own) return null; const edge = !clear ? 0 : 10 ** (Math.max(low + (high - low) * 0.3, high - 40) / 10); let n = 0, saved = 0;
  const list = l.flatMap(p => { if (!p.src) { const len = lengthOf(p); if (len <= min * RATE) return p; n++; saved += len - Math.round(keep * RATE); return { ...p, from: 0, to: Math.round(keep * RATE) }; } const e = tapes.get(p.src).energy, out = [], first = Math.ceil(p.from / S), end = Math.floor(p.to / S), need = min * TICKS * p.speed, half = Math.round(keep * RATE * p.speed / 2), len = lengthOf(p); let from = p.from, run = first; const v = x => p.a + (p.b - p.a) * (x - p.from) / (p.to - p.from), add = (a, b) => b > a && out.push({ ...p, from: a, to: b, a: v(a), b: v(b) }); for (let i = first; i <= end; i++) { if (i < end && e[i] < edge) continue; if (i - run >= need) { const a = run * S + half, b = i * S - half; if (b > a) { add(from, a); from = b; n++; } } run = i + 1; } add(from, p.to); saved += len - total(out); return out; }); return { list: tidy(list), n, saved };
}

/* ---------- words and numbers ---------- */
/** Samples as "1:23.45" or "1:02:03.40". */
export function clock(v, digits = 1) { const p = 10 ** digits; let c = Math.round(v / RATE * p); const s = Math.floor(c / p), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); c %= p; return `${h ? `${h}:${two(Math.floor(s / 60) % 60)}` : Math.floor(s / 60)}:${two(s % 60)}${digits ? '.' + String(c).padStart(digits, '0') : ''}`; }
/** "1:23.4", "83,4" or "1:02:03" in samples. null when it is not a time. */
export function readClock(s) { const m = /^(?:(?:(\d+):)?(\d+):)?(\d+(?:[.,]\d*)?)$/.exec(s.trim()); if (!m) return null; const sec = Number(m[3].replace(',', '.')); return m[2] !== undefined && sec >= 60 ? null : Math.round((Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + sec) * RATE); }
export const fileName = (s, ext) => (s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80) || 'sound') + '.' + ext;
/** Saved work, checked piece by piece. has: ids of the sounds that are there. */
export function cleanWork(w, has) { const num = (v, a, b, or) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or), parts = (Array.isArray(w?.parts) ? w.parts : []).filter(p => p && (p.src === '' || has.has(p.src)) && Number.isInteger(p.from) && Number.isInteger(p.to) && p.from >= 0 && p.to > p.from).map(p => ({ src: p.src, from: p.from, to: p.src ? Math.min(p.to, has.get(p.src)) : p.to, db: num(p.db, -40, 30, 0), a: num(p.a, 0, 1, 1), b: num(p.b, 0, 1, 1), speed: SPEEDS.includes(p.speed) ? p.speed : 1, take: String(p.take) })), m = w?.music; return { parts: tidy(parts.filter(p => p.to > p.from)), music: m && has.has(m.src) ? { src: m.src, level: num(m.level, 0, 3, 1) } : null, title: String(w?.title ?? '').slice(0, 120), by: String(w?.by ?? '').slice(0, 120) }; }
