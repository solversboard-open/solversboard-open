// Hunts: steps with a clue and a lock. Reading answers, secret writing, checking, the results.
export const KINDS = ['card', 'digits', 'word', 'pick', 'arrows', 'colors', 'go'];
export const SECRETS = ['none', 'back', 'shift', 'numbers', 'signs', 'morse'];
export const COLORS = { R: '#c62828', B: '#1557b0', G: '#1b7a3d', Y: '#f2c200', O: '#e8710a', P: '#7b3fbf' };
export const MOST = 40;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), idOf = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : ''), arr = v => (Array.isArray(v) ? v : []), num = (v, a, b, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or);
/** The small code on a hidden card: no letters and numbers that look alike. */
export function newCode(taken = []) { const L = 'ACDEFHJKLMNPRTUVWXY3479'; for (;;) { const r = crypto.getRandomValues(new Uint32Array(4)), c = [...r].map(v => L[v % L.length]).join(''); if (!taken.includes(c)) return c; } }
export function cleanStep(s) { const id = idOf(s?.id); if (!id) return null; const kind = KINDS.includes(s.kind) ? s.kind : 'word'; return { id, kind, place: str(s.place, 120).trim(), clue: str(s.clue, 1500).trim(), pic: idOf(s.pic), hide: str(s.hide, 300).trim(), how: SECRETS.includes(s.how) ? s.how : 'none', key: s.key === true, answer: str(s.answer, 600).trim(), hints: arr(s.hints).map(h => str(h, 400).trim()).filter(Boolean).slice(0, 5), after: str(s.after, 600).trim(), code: /^[A-Z0-9]{4}$/.test(s.code ?? '') ? s.code : '' }; }
export function clean(r) {
  if (!r || typeof r !== 'object' || !idOf(r.id)) return null; const base = { id: r.id, type: r.type, changed: num(r.changed, 0, 1e15, 0) };
  if (r.type === 'me') return { ...base, id: 'me', sound: r.sound !== false, paper: r.paper === 'letter' ? 'letter' : 'a4' };
  if (r.type === 'result') return idOf(r.hunt) ? { ...base, hunt: r.hunt, team: str(r.team, 60).trim(), start: num(r.start, 0, 1e15, 0), ms: num(r.ms, 0, 1e10, 0), extra: num(r.extra, 0, 1e10, 0), hints: num(r.hints, 0, 999, 0), wrong: num(r.wrong, 0, 9999, 0) } : null;
  if (r.type === 'run') { const h = clean(r.hunt); return h?.type === 'hunt' && r.state && typeof r.state === 'object' ? { ...base, id: 'run', hunt: h, state: r.state } : null; }
  if (r.type !== 'hunt' || !str(r.name, 120).trim()) return null; const seen = new Set(), codes = []; const steps = arr(r.steps).map(cleanStep).filter(s => s && !seen.has(s.id) && seen.add(s.id)).slice(0, MOST); for (const s of steps) { if (!s.code || codes.includes(s.code)) s.code = newCode(codes); codes.push(s.code); }
  return { ...base, name: str(r.name, 120).trim(), intro: str(r.intro, 1500).trim(), ending: str(r.ending, 1500).trim(), limit: Math.round(num(r.limit, 0, 600, 0)), cost: Math.round(num(r.cost, 0, 30, 0)), turn: r.turn === true, steps };
}

/* ---------- answers ---------- */
/** An answer without what doesn't matter: capital letters, accents, spaces, signs and a leading article. Written into the players' file: uses nothing from outside. */
export function norm(s) { return String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/^(the|an?) +(?=\S)/, '').replace(/[^\p{L}\p{N}]/gu, ''); }
/** A short fingerprint, so that answers don't stand readable in the players' file. Not real protection. Written into the players' file. */
export function sumOf(text, salt) { const s = salt + '\n' + norm(text); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); }
const ARROW = { U: ['u', 'up', '↑', 'north', 'n'], D: ['d', 'down', '↓', 'south', 's'], L: ['l', 'left', '←', 'west', 'w'], R: ['r', 'right', '→', 'east', 'e'] }, COLOR = { R: ['r', 'red'], B: ['b', 'blue'], G: ['g', 'green'], Y: ['y', 'yellow'], O: ['o', 'orange'], P: ['p', 'purple', 'violet'] };
/** up up right → UUR. Returns '' when something is not understood. */
export function sequence(text, kind) { const M = kind === 'arrows' ? ARROW : COLOR, l = String(text).toLowerCase().replace(/([↑↓←→])/g, ' $1 ').split(/[\s,;+–-]+/).filter(Boolean); let out = ''; for (const w of l) { const m = /^(\d)\s*[x×]?([a-z]+)$/.exec(w), word = m ? m[2] : w, k = Object.keys(M).find(c => M[c].includes(word)); if (k) out += k.repeat(m ? Number(m[1]) : 1); else if ([...w].every(c => Object.keys(M).includes(c.toUpperCase()))) out += w.toUpperCase(); else return ''; } return out.length <= 12 ? out : ''; }
/** All answers that open a lock, or [] when there is none that works. */
export function answersOf(s) {
  if (s.kind === 'card') return [s.code]; if (s.kind === 'go') return ['go']; if (s.kind === 'arrows' || s.kind === 'colors') { const q = sequence(s.answer, s.kind); return q ? [q] : []; }
  if (s.kind === 'digits') { const d = s.answer.replace(/[\s.,:-]/g, ''); return /^\d{1,10}$/.test(d) ? [d] : []; } const l = s.answer.split(s.kind === 'pick' ? '\n' : /[|\n]/).map(x => x.trim()).filter(x => norm(x)); return s.kind === 'pick' ? (l.length >= 2 ? [l[0]] : []) : l;
}
/** What can be chosen, always in the same mixed order. */
export const optionsOf = s => (s.kind === 'pick' ? [...new Set(s.answer.split('\n').map(x => x.trim()).filter(Boolean))].slice(0, 8).sort((a, b) => (sumOf(a, s.id) < sumOf(b, s.id) ? -1 : 1)) : []);

/* ---------- secret writing ---------- */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', MORSE = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(' ').map(m => m.replace(/\./g, '·').replace(/-/g, '–')), plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
/** The sign of a letter (pigpen) as a path in a square of 1 × 1. */
export function sign(c) { const i = ABC.indexOf(c); if (i < 0) return ''; const a = 0.12, b = 0.88, dot = 'M.46 .46L.54 .46L.54 .54L.46 .54Z'; if (i < 18) { const k = i % 9, x = k % 3, y = Math.floor(k / 3); let d = ''; if (x > 0) d += `M${a} ${a}L${a} ${b}`; if (x < 2) d += `M${b} ${a}L${b} ${b}`; if (y > 0) d += `M${a} ${a}L${b} ${a}`; if (y < 2) d += `M${a} ${b}L${b} ${b}`; return d + (i > 8 ? dot : ''); } const k = (i - 18) % 4, m = 0.5, p = [`M${a} ${a}L${m} ${b}L${b} ${a}`, `M${a} ${a}L${b} ${m}L${a} ${b}`, `M${b} ${a}L${a} ${m}L${b} ${b}`, `M${a} ${b}L${m} ${a}L${b} ${b}`][k]; return p + (i > 21 ? ['M.46 .28L.54 .28L.54 .36L.46 .36Z', 'M.28 .46L.36 .46L.36 .54L.28 .54Z', 'M.64 .46L.72 .46L.72 .54L.64 .54Z', 'M.46 .64L.54 .64L.54 .72L.46 .72Z'][k] : ''); }
/** A text in secret writing: { text } or, for signs, { words: [[path or letter]] }. */
export function secret(text, how) {
  const s = plain(text); if (how === 'signs') return { words: s.split(/\s+/).filter(Boolean).map(w => [...w].map(c => sign(c) || c)) };
  if (how === 'back') return { text: [...text.normalize('NFC')].reverse().join('') }; if (how === 'shift') return { text: s.replace(/[A-Z]/g, c => ABC[(ABC.indexOf(c) + 3) % 26]) };
  if (how === 'numbers') return { text: s.split(/\s+/).filter(Boolean).map(w => [...w].map(c => (ABC.includes(c) ? String(ABC.indexOf(c) + 1) : /\p{L}|\p{N}/u.test(c) ? c : '')).filter(Boolean).join('-')).join('   ') };
  if (how === 'morse') return { text: s.split(/\s+/).filter(Boolean).map(w => [...w].map(c => MORSE[ABC.indexOf(c)] ?? (/\p{L}|\p{N}/u.test(c) ? c : '')).filter(Boolean).join('   ')).join('   /   ') }; return { text };
}
/** The key to a secret writing: [[sign, letter]]. */
export const keyOf = how => (['none', 'back'].includes(how) ? [] : [...ABC].map((c, i) => [how === 'numbers' ? String(i + 1) : how === 'shift' ? c : how === 'morse' ? MORSE[i] : sign(c), how === 'shift' ? ABC[(i + 23) % 26] : c]));

/* ---------- the hunt as a whole ---------- */
/** What is missing: [[number of the step or 0, word, must]]. must: the hunt can't be played like this. */
export function check(h) {
  const out = [], seen = new Map(); if (!h.steps.length) return [[0, 'c_noSteps', true]]; if (/\[[^\]]+\]/.test(h.intro + h.ending)) out.push([0, 'c_brackets', false]);
  h.steps.forEach((s, i) => { const n = i + 1, a = answersOf(s); if (!s.clue && !s.pic && !(s.hide && s.how !== 'none')) out.push([n, 'c_noClue', true]); if (!a.length) out.push([n, s.kind === 'pick' ? 'c_noPick' : s.kind === 'arrows' || s.kind === 'colors' ? 'c_noOrder' : 'c_noAnswer', true]); if (/\[[^\]]+\]/.test([s.clue, s.hide, s.answer, s.place, ...s.hints].join(' '))) out.push([n, 'c_brackets', false]); if (['word', 'digits'].includes(s.kind) && a.some(x => norm(x).length > 3 && s.clue.toLowerCase().split(/[^\p{L}\p{N}]+/u).map(norm).includes(norm(x)))) out.push([n, 'c_inClue', false]);
    if (s.kind === 'card') { if (!s.place) out.push([n, 'c_noPlace', false]); else if (seen.has(norm(s.place))) out.push([n, 'c_samePlace', false]); else seen.set(norm(s.place), n); } if (!s.hints.length && s.kind !== 'go') out.push([n, 'c_noHint', false]); }); if (!h.ending) out.push([0, 'c_noEnding', false]); return out;
}
/** What the players' page needs, without readable answers. */
export function dataOf(h, pic) { return { id: h.id, title: h.name, intro: h.intro, ending: h.ending, limit: h.limit, cost: h.cost, turn: h.turn && h.steps.length > 2, steps: h.steps.map(s => { const a = answersOf(s), secretly = s.hide && s.how !== 'none'; return { id: s.id, kind: s.kind, clue: s.clue, pic: (s.pic && pic(s.pic)) || '', secret: secretly ? secret(s.hide, s.how) : s.hide ? { text: s.hide } : null, key: secretly && s.key ? keyOf(s.how) : [], signs: s.how === 'signs', len: ['digits', 'arrows', 'colors', 'card'].includes(s.kind) ? a[0]?.length ?? 0 : 0, sums: a.map(x => sumOf(x, s.id)), opts: optionsOf(s), hints: s.hints, after: s.after }; }) }; }
export const total = r => r.ms + r.extra;
/** One line each: clue | answer | hint, or clue = answer. where: the second part is a place where the next card lies. */
export function readLines(text, where) { const out = []; for (const raw of String(text).split(/\r?\n/)) { const line = raw.trim().replace(/^(?:\d{1,2}[.)]|[-•*])\s+/, ''); if (!line) continue; const p = (line.includes('|') ? line.split('|') : line.includes('\t') ? line.split('\t') : line.includes(' = ') ? line.split(' = ') : [line]).map(x => x.trim()), [clue, b = '', ...hints] = p; if (!clue) continue; out.push(where ? { kind: 'card', clue, place: b, hints } : { kind: /^\d[\d\s:.-]*$/.test(b) ? 'digits' : 'word', clue, answer: b.replace(/\s+\/\s+/g, ' | '), hints }); } return out; }
