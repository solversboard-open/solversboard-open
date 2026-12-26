// Notes, keys and chords. A pitch is a midi number (69 is A4), a tone 0 to 11 (0 is C). No browser features.
const LETTERS = 'CDEFGAB', BASE = [0, 2, 4, 5, 7, 9, 11], mod = (a, n = 12) => ((a % n) + n) % n;
export const MAJORS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const MINORS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** The tone of a name such as Bb, F♯ or C##. */
export function toneOf(s) { const m = /^([A-Ga-g])([#♯b♭x]*)$/.exec(s); if (!m) return null; let n = BASE[LETTERS.indexOf(m[1].toUpperCase())]; for (const c of m[2]) n += c === 'x' ? 2 : /[#♯]/.test(c) ? 1 : -1; return mod(n); }
/** A key written as text: "Bb" or "F#m". */
export function readKey(s) { const m = /^\s*([A-Ga-g][#♯b♭]?)\s*(minor|min|moll|m(?!aj))?(?:major|maj|dur)?\s*$/.exec(s ?? ''); return m ? { tone: toneOf(m[1]), minor: !!m[2] } : null; }
export const keyName = k => (k.minor ? MINORS[k.tone] + 'm' : MAJORS[k.tone]);
export const moveKey = (k, n) => ({ ...k, tone: mod(k.tone + n) });
/** Every key there is, as text. */
export const KEYS = [...MAJORS, ...MINORS.map(x => x + 'm')];
const STEPS = [[0, 0], [1, 1], [1, 2], [2, 3], [2, 4], [3, 5], [3, 6], [4, 7], [5, 8], [5, 9], [6, 10], [6, 11]], SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
export const scaleOf = k => SCALE[k.minor ? 'minor' : 'major'].map(n => mod(k.tone + n));
/** The name a tone has in a key: C# in A, Db in Ab. */
export function spell(tone, k) {
  const home = (k.minor ? MINORS : MAJORS)[k.tone], far = mod(tone - k.tone), [step] = STEPS[far], letter = LETTERS[mod(LETTERS.indexOf(home[0]) + step, 7)], off = mod(tone - BASE[LETTERS.indexOf(letter)] + 6) - 6, name = letter + (off < 0 ? 'b'.repeat(-off) : '#'.repeat(off));
  return Math.abs(off) > 1 || (/^(Cb|Fb|E#|B#)$/.test(name) && !scaleOf(k).includes(tone)) ? (off < 0 ? MAJORS : SHARPS)[tone] : name;
}

/* ---------- chords ---------- */
/** Kinds of chord: [name, steps from the root, other ways to write it]. */
export const TYPES = [
  ['', [0, 4, 7], 'maj M major'], ['m', [0, 3, 7], 'min - mi minor'], ['7', [0, 4, 7, 10], 'dom7'], ['maj7', [0, 4, 7, 11], 'M7 Maj7 j7 Δ Δ7 major7'], ['m7', [0, 3, 7, 10], 'min7 -7 mi7'], ['6', [0, 4, 7, 9], 'add6 maj6 M6'], ['m6', [0, 3, 7, 9], 'min6 -6'],
  ['sus4', [0, 5, 7], 'sus 4'], ['sus2', [0, 2, 7], '2'], ['7sus4', [0, 5, 7, 10], '7sus sus7'], ['add9', [0, 4, 7, 14], 'add2'], ['madd9', [0, 3, 7, 14], 'm(add9) madd2'], ['5', [0, 7], 'no3 (no3)'],
  ['dim', [0, 3, 6], '° o mb5'], ['dim7', [0, 3, 6, 9], '°7 o7'], ['m7b5', [0, 3, 6, 10], 'ø ø7 min7b5 -7b5 m7-5 m7(b5)'], ['aug', [0, 4, 8], '+ #5 (#5)'], ['7#5', [0, 4, 8, 10], 'aug7 +7 7+ 7+5'], ['mmaj7', [0, 3, 7, 11], 'mM7 m(maj7) -maj7 minmaj7 mMaj7'],
  ['9', [0, 4, 7, 10, 14], ''], ['maj9', [0, 4, 7, 11, 14], 'M9 Maj9'], ['m9', [0, 3, 7, 10, 14], 'min9 -9'], ['69', [0, 4, 7, 9, 14], '6/9 6add9'], ['11', [0, 4, 7, 10, 14, 17], ''], ['m11', [0, 3, 7, 10, 14, 17], 'min11'], ['13', [0, 4, 7, 10, 14, 21], ''], ['maj13', [0, 4, 7, 11, 14, 21], 'M13'], ['m13', [0, 3, 7, 10, 14, 21], ''],
  ['7b5', [0, 4, 6, 10], '7-5 7(b5)'], ['7b9', [0, 4, 7, 10, 13], '7(b9) 7-9'], ['7#9', [0, 4, 7, 10, 15], '7(#9) 7+9'], ['9sus4', [0, 5, 7, 10, 14], '9sus'], ['7#11', [0, 4, 7, 10, 18], '7(#11)'], ['maj7#11', [0, 4, 7, 11, 18], 'M7#11'],
];
const KIND = new Map(TYPES.flatMap(([n, l, o]) => [[n, l], ...o.split(' ').filter(Boolean).map(x => [x, l])]));
const CHORD = /^([A-G][#♯b♭]?)((?:maj|min|major|minor|Maj|M|mi|m|dim|aug|sus|add|omit|no|dom|alt|j|[°øo+Δ-]|[#♯b♭]?\d{1,2}|\((?:[^()\s]{1,8})\)|\/9)*)(?:\/([A-G][#♯b♭]?))?$/;
/** A chord as text → { root, kind, bass }, or null when it isn't one. */
export function readChord(s) { const m = CHORD.exec(s.trim()); if (!m) return null; const kind = m[2].replace(/♯/g, '#').replace(/♭/g, 'b'); return { root: toneOf(m[1]), kind, bass: m[3] ? toneOf(m[3]) : null, steps: KIND.get(kind) ?? null }; }
export const chordName = (c, k) => spell(c.root, k) + c.kind + (c.bass === null ? '' : '/' + spell(c.bass, k));
/** A chord moved by n half steps, spelled for the new key. Anything else stays as it is. */
export function moveChord(s, n, k) { const c = readChord(s); return c ? chordName({ ...c, root: mod(c.root + n), bass: c.bass === null ? null : mod(c.bass + n) }, k) : s; }
const DEGREES = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];
/** A chord as a number of the key: G in C is 5, Am is 6m. In a minor key the numbers follow the major key with the same notes. */
export function numberOf(s, k) { const c = readChord(s); if (!c) return s; const home = k.minor ? k.tone + 3 : k.tone, d = x => DEGREES[mod(x - home)]; return d(c.root) + (/^\d/.test(c.kind) ? `(${c.kind})` : c.kind) + (c.bass === null ? '' : '/' + d(c.bass)); }
/** The key a list of chords is most likely in. */
export function guessKey(list) {
  const chords = list.map(readChord).filter(Boolean); if (!chords.length) return null; let best = null;
  for (const minor of [false, true]) for (let tone = 0; tone < 12; tone++) { const k = { tone, minor }, own = keyChords(k).map(x => x.root + (x.kind === 'm' ? 'm' : x.kind === 'dim' ? 'd' : '')); let n = 0; const like = c => c.root + (/^(m(?!aj|M)|min|-)/.test(c.kind) ? (/b5/.test(c.kind) ? 'd' : 'm') : /^(dim|°|ø|o)/.test(c.kind) ? 'd' : ''); for (const c of chords) n += own.includes(like(c)) ? 1 : minor && like(c) === String(mod(tone + 7)) ? 1 : -0.5; const home = tone + (minor ? 'm' : ''); n /= chords.length; if (like(chords[0]) === home) n += 0.25; if (like(chords.at(-1)) === home) n += 0.35; n += chords.filter(c => like(c) === home).length / chords.length * 0.3; if (!minor && chords.some(c => like(c) === mod(tone + 7) + '' && c.kind.startsWith('7'))) n += 0.1; if (!best || n > best.n + 1e-9) best = { n, k }; }
  return best.k;
}
/** The seven chords of a key. */
export const keyChords = k => (k.minor ? ['m', 'dim', '', 'm', 'm', '', ''] : ['', 'm', 'm', '', '', 'm', 'dim']).map((kind, i) => ({ root: scaleOf(k)[i], kind, bass: null }));
export const SOLFA = { major: ['do', 're', 'mi', 'fa', 'so', 'la', 'ti'], minor: ['la', 'ti', 'do', 're', 'mi', 'fa', 'so'] };
/** The chord names that a set of tones can have; the lowest tone first. */
export function whichChord(pitches) {
  const low = Math.min(...pitches) % 12, have = [...new Set(pitches.map(p => mod(p)))], out = []; if (have.length < 2) return [];
  for (const [kind, steps] of TYPES) for (const root of have) { const want = new Set(steps.map(s => mod(root + s))); if (want.size === have.length && have.every(x => want.has(x))) out.push({ root, kind, bass: root === low ? null : low, simple: (root === low ? 0 : 10) + kind.length }); } return out.sort((a, b) => a.simple - b.simple).slice(0, 4);
}

/* ---------- where to put the fingers ---------- */
/** Instruments with strings, lowest string first. */
export const STRINGS = { guitar: [40, 45, 50, 55, 59, 64], ukulele: [67, 60, 64, 69] };
/** The ways most players know, put first. Written for the root as a tone. */
const USUAL = { 6: ['11m x24432', '1m x46654', '11 x24442', '7m 355333', '5maj7 xx3210', '2sus2 xx0230'], 4: ['4m 0432', '4 4442', '3 0331', '2 2220', '5maj7 2413', '2m7 2213', '11m 4222'] };
/** Ways to play a chord: lists of frets, −1 is a string that isn't played. The easiest first. */
export function shapes(chord, tuning, most = 6) {
  if (!chord.steps) return []; const all = [...new Set(chord.steps.map(s => mod(chord.root + s)))], low = chord.bass ?? chord.root, may = new Set([...all, low]), need = new Set(all.length > 3 ? all.filter(x => x !== mod(chord.root + 7)) : all), n = tuning.length, deep = n > 4, found = new Map();
  if (need.size > n) for (const x of [...need].slice(3, -1)) { if (need.size <= n - 1) break; need.delete(x); }
  for (let at = 1; at <= 10; at++) {
    const can = tuning.map(p => { const l = [-1]; if (may.has(mod(p))) l.push(0); for (let f = at; f < at + 4; f++) if (may.has(mod(p + f))) l.push(f); return l; });
    const go = (i, frets) => {
      if (i === n) { check(frets); return; } for (const f of can[i]) { if (f === -1 && (!deep || frets.some(x => x >= 0))) continue; go(i + 1, [...frets, f]); }
    }; go(0, []);
  }
  function check(fr) {
    const id = fr.join(); if (found.has(id)) return; const on = fr.map((f, i) => [f, i]).filter(([f]) => f >= 0); if (on.length < Math.min(4, n)) return; const tones = new Set(on.map(([f, i]) => mod(tuning[i] + f))); for (const x of need) if (!tones.has(x)) return; if (deep && mod(tuning[on[0][1]] + on[0][0]) !== low) return;
    const held = on.filter(([f]) => f > 0), min = Math.min(...held.map(x => x[0])), first = held.filter(x => x[0] === min), bar = held.length > 1 && first.length > 1 && fr.slice(first[0][1], first.at(-1)[1] + 1).every(f => f >= min), count = held.length ? held.filter(x => x[0] > min).length + (bar ? 1 : first.length) : 0; if (count > 4) return;
    const full = bar && first[0][1] === on[0][1] && first.at(-1)[1] === n - 1, span = held.length ? Math.max(...held.map(x => x[0])) - min : 0, open = on.length - held.length; if (!full && open && held.length && min > 3) return;
    found.set(id, { frets: fr, bar: bar && count > 3 - (first.length > 2) ? { fret: min, from: first[0][1], to: first.at(-1)[1] } : null, cost: (held.length ? Math.max(...held.map(x => x[0])) : 0) * 1.1 + count * 0.9 + span * 0.8 + (n - on.length) * 0.9 - open * 1.2 + (bar && held.length > 3 ? 1.2 : 0) + (tones.size < all.length ? 1.5 : 0) + held.filter(([f, i]) => i && fr[i - 1] > f + 2).length });
  }
  for (const u of USUAL[n] ?? []) { const [name, fr] = u.split(' '); if (chord.bass === null && name === chord.root + chord.kind) { const x = found.get([...fr].map(c => (c === 'x' ? -1 : Number(c))).join()); if (x) x.cost = -9; } }
  const list = [...found.values()].sort((a, b) => a.cost - b.cost), out = []; for (const s of list) { if (out.some(o => o.frets.every((f, i) => f === s.frets[i] || s.frets[i] === -1 || f === -1))) continue; out.push(s); if (out.length === most) break; } return out;
}
/** Half steps to move down so that easy open chords can be played with a capo: [capo, key]. */
export function easyCapo(list, k) { const easy = new Set(['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'A7', 'D7', 'E7', 'G7', 'C7', 'B7', 'Cadd9', 'Dsus4', 'Asus4', 'Asus2', 'Dsus2', 'Am7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'G/B', 'D/F#', 'C/G']); let best = null; for (let c = 0; c <= 7; c++) { const to = moveKey(k, -c), bad = list.filter(x => !easy.has(moveChord(x, -c, to))).length / (list.length || 1) + c * 0.012; if (!best || bad < best.bad - 1e-9) best = { capo: c, bad }; } return best.capo; }

/* ---------- sound ---------- */
export const hertz = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);
/** The nearest note to a sound: { midi, cents }. */
export function nearest(hz, a4 = 440) { const m = 69 + 12 * Math.log2(hz / a4), midi = Math.round(m); return { midi, cents: (m - midi) * 100 }; }
export const octave = midi => Math.floor(midi / 12) - 1;
export const noteName = (midi, flats = false) => (flats ? ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] : SHARPS)[mod(midi)];
