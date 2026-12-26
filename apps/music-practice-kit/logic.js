// What the app keeps, instruments for the tuner, practice time. No browser features.
import { cleanBeat } from './beat.js';
import { toneOf, KEYS, STRINGS } from './notes.js';
const str = (v, n) => String(v ?? '').slice(0, n), one = (v, l) => (l.includes(v) ? v : l[0]), whole = (v, a, b, d) => { const n = Math.round(Number(v)); return v !== '' && v !== null && v !== undefined && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
/** Notes written as "E2 A2 D3" → midi numbers; null when something can't be read. */
export function readNotes(s) { const l = s.trim().split(/[\s,;]+/).filter(Boolean), out = []; for (const x of l) { const m = /^([A-Ga-g][#♯b♭]?)(-?\d)$/.exec(x); if (!m) return null; let n = toneOf(m[1]) + 12 * (Number(m[2]) + 1); if (/^[Cc][b♭]/.test(m[1])) n -= 12; if (/^[Bb][#♯]/.test(m[1])) n += 12; out.push(n); } return out.length ? out.slice(0, 12) : null; }
/** Strings of instruments, lowest first. Empty: every note counts. */
export const TUNINGS = { free: '', guitar: 'E2 A2 D3 G3 B3 E4', half: 'Eb2 Ab2 Db3 Gb3 Bb3 Eb4', dropd: 'D2 A2 D3 G3 B3 E4', dadgad: 'D2 A2 D3 G3 A3 D4', openg: 'D2 G2 D3 G3 B3 D4', bass: 'E1 A1 D2 G2', bass5: 'B0 E1 A1 D2 G2', ukulele: 'G4 C4 E4 A4', violin: 'G3 D4 A4 E5', viola: 'C3 G3 D4 A4', cello: 'C2 G2 D3 A3', dbass: 'E1 A1 D2 G2', mandolin: 'G3 D4 A4 E5', banjo: 'G4 D3 G3 B3 D4', own: '' };
export const stringsOf = me => (me.tuning === 'own' ? readNotes(me.ownTuning) ?? [] : readNotes(TUNINGS[me.tuning]) ?? []);
/** The string a sound belongs to: the nearest one, or the one that was chosen. */
export const stringFor = (list, midi, picked = -1) => (list[picked] ? picked : list.reduce((b, m, i) => (Math.abs(m - midi) < Math.abs(list[b] - midi) ? i : b), 0));
/** Instruments that sound lower or higher than written: half steps from sound to written note. */
export const SHIFTS = { c: 0, bb: 2, eb: 9, f: 7 };
export const VIEWS = ['chords', 'numbers', 'words'];
export const INSTRUMENTS = [...Object.keys(STRINGS), 'piano'];
export function clean(r) {
  const id = str(r.id, 60);
  if (r.type === 'song') return { id, type: 'song', title: str(r.title, 120), artist: str(r.artist, 120), text: str(r.text, 60000), key: KEYS.includes(r.key) ? r.key : '', by: whole(r.by, -11, 11, 0), capo: whole(r.capo, 0, 11, 0), bpm: whole(r.bpm, 0, 320, 0), secs: whole(r.secs, 0, 1800, 0), note: str(r.note, 2000), at: Number(r.at) || 0 };
  if (r.type === 'tempo') return { id, type: 'tempo', name: str(r.name, 80), beat: cleanBeat(r.beat) };
  if (r.type === 'piece') return { id, type: 'piece', name: str(r.name, 100), now: whole(r.now, 0, 320, 0), goal: whole(r.goal, 0, 320, 0), note: str(r.note, 1000), done: !!r.done };
  if (r.type === 'time') return { id, type: 'time', day: /^\d{4}-\d\d-\d\d$/.test(r.day) ? r.day : '2000-01-01', secs: whole(r.secs, 1, 86400, 60), piece: str(r.piece, 60) };
  return { id, type: 'me', tuning: one(r.tuning, ['guitar', ...Object.keys(TUNINGS)]), ownTuning: str(r.ownTuning, 80), a4: whole(r.a4, 400, 480, 440), shift: one(r.shift, Object.keys(SHIFTS)), flats: !!r.flats, beat: cleanBeat(r.beat), plays: one(r.plays, INSTRUMENTS), left: !!r.left, view: one(r.view, VIEWS), shapes: r.shapes !== false, size: whole(r.size, 12, 40, 17), key: KEYS.includes(r.key) ? r.key : 'C', chord: str(r.chord ?? 'C', 20), week: whole(r.week, 0, 6000, 0), run: r.run && Number(r.run.at) ? { at: Number(r.run.at), piece: str(r.run.piece, 60) } : null };
}
const add = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Minutes of practice: the last seven days, this week, all, and days in a row until today (or yesterday). */
export function practised(times, today) {
  const by = new Map(); for (const x of times) by.set(x.day, (by.get(x.day) ?? 0) + x.secs); const week = Array.from({ length: 7 }, (_, i) => { const day = add(today, i - 6); return { day, secs: by.get(day) ?? 0 }; }); let day = by.has(today) ? today : add(today, -1), row = 0; while (by.has(day)) { row++; day = add(day, -1); } return { week, last7: week.reduce((a, x) => a + x.secs, 0), all: times.reduce((a, x) => a + x.secs, 0), row };
}
export const clock = secs => { const s = Math.max(0, Math.round(secs)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
/** How fast a song must move so that it ends after some seconds: points a second. */
export const pace = (height, seen, secs) => Math.max(1, height - seen) / Math.max(10, secs);
