// What the metronome plays next, and the sounds it makes.
const one = (v, l) => (l.includes(v) ? v : l[0]), whole = (v, a, b, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
export const LOW = 20;
export const HIGH = 320;
export const SOUNDS = ['wood', 'click', 'beep', 'drum'];
/** marks: one for each part of each beat: 3 strong, 2 normal, 1 soft, 0 silent. */
export const plainMarks = (beats, sub) => Array.from({ length: beats * sub }, (_, i) => (i ? (i % sub ? 1 : 2) : 3));
export function cleanBeat(b = {}) {
  const beats = whole(b.beats, 1, 16, 4), sub = whole(b.sub, 1, 4, 1), marks = Array.isArray(b.marks) && b.marks.length === beats * sub ? b.marks.map(x => whole(x, 0, 3, 2)) : plainMarks(beats, sub);
  return { bpm: whole(b.bpm, LOW, HIGH, 90), beats, sub, marks, sound: one(b.sound, SOUNDS), loud: whole(b.loud, 0, 100, 70), faster: !!b.faster, to: whole(b.to, LOW, HIGH, 120), by: whole(b.by, 1, 40, 5), every: whole(b.every, 1, 64, 4), gaps: !!b.gaps, play: whole(b.play, 1, 32, 3), rest: whole(b.rest, 1, 32, 1) };
}
const P = s => [...s].map(Number);
/** Ready-made patterns: [name, beats, sub, marks]. */
export const RHYTHMS = [['b_24', 2, 1, P('32')], ['b_34', 3, 1, P('322')], ['b_44', 4, 1, P('3222')], ['b_54', 5, 1, P('32232')], ['b_68', 2, 3, P('311211')], ['b_78', 7, 1, P('3131311')], ['b_98', 3, 3, P('311211211')], ['b_128', 4, 3, P('311211211211')], ['b_swing', 4, 3, P('301201201201')], ['b_bell', 4, 3, P('302022020202')], ['b_clave', 4, 4, P('3002002000202000')]];
/** The speed in a bar, when it goes faster (or slower) bit by bit. */
export const speedAt = (b, bar) => { if (!b.faster) return b.bpm; const up = b.to >= b.bpm ? 1 : -1, v = b.bpm + up * b.by * Math.floor(bar / b.every); return up > 0 ? Math.min(b.to, v) : Math.max(b.to, v); };
/** Gives one sound after the other: { t seconds from the start, mark, beat, part, bar, bpm }. Changes to `b` count from the next one. */
export class Beats {
  constructor(b) { this.b = b; this.i = 0; this.bar = 0; this.t = 0; }
  next() {
    const b = this.b, n = b.beats * b.sub; if (this.i >= n) { this.i = 0; this.bar++; } const bpm = speedAt(b, this.bar), quiet = b.gaps && this.bar % (b.play + b.rest) >= b.play, i = this.i, x = { t: this.t, mark: quiet ? 0 : b.marks[i], quiet, beat: Math.floor(i / b.sub), part: i % b.sub, i, bar: this.bar, bpm };
    this.i++; this.t += 60 / bpm / b.sub; return x;
  }
}
/** The speed that somebody taps: from the times of the taps in seconds. */
export function tapped(times) { const l = []; for (let i = times.length - 1; i > 0; i--) { const d = times[i] - times[i - 1]; if (d > 3.1) break; l.push(d); if (l.length === 8) break; } if (!l.length) return null; const mid = [...l].sort((a, b) => a - b)[l.length >> 1], ok = l.filter(d => Math.abs(d - mid) < mid * 0.3); return Math.min(HIGH, Math.max(LOW, Math.round(60 / (ok.reduce((a, d) => a + d, 0) / ok.length)))); }
/** The usual word for a speed. */
export const tempoWord = bpm => (bpm < 45 ? 'Grave' : bpm < 60 ? 'Largo' : bpm < 72 ? 'Adagio' : bpm < 92 ? 'Andante' : bpm < 112 ? 'Moderato' : bpm < 140 ? 'Allegro' : bpm < 176 ? 'Vivace' : 'Presto');

/* ---------- sounds ---------- */
/** One stroke of the metronome in an audio context. */
export function stroke(ac, out, at, mark, sound, loud) {
  if (!mark) return; const v = (loud / 100) ** 2 * [0, 0.28, 0.6, 1][mark], g = ac.createGain(); g.connect(out); const osc = (type, f, to, len, vol = 1) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + len); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(vol, at + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(e).connect(g); o.start(at); o.stop(at + len + 0.02); };
  g.gain.value = v; const s = mark === 3 ? 1.5 : 1;
  if (sound === 'wood') { osc('sine', 1150 * s, 900 * s, 0.05); osc('triangle', 2300 * s, 1900 * s, 0.018, 0.4); } else if (sound === 'click') osc('square', 2000 * s, 1200 * s, 0.014, 0.6); else if (sound === 'beep') osc('sine', 880 * s, 880 * s, 0.08, 0.8); else { osc('sine', mark === 3 ? 170 : 330, mark === 3 ? 55 : 190, 0.13, 1); osc('triangle', 1500, 500, 0.012, 0.3); }
}
/** A tone like a soft organ, for tuning by ear. Gives a function that stops it. */
export function hold(ac, out, hz, loud = 0.5) { const g = ac.createGain(), now = ac.currentTime, parts = [[1, 0.6], [2, 0.22], [3, 0.1], [4, 0.05]].map(([k, v]) => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = hz * k; e.gain.value = v; o.connect(e).connect(g); o.start(); return o; }); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(loud, now + 0.04); g.connect(out); return () => { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.08); for (const o of parts) o.stop(t + 0.1); }; }
/** A plucked note for chords. */
export function pluck(ac, out, hz, at, loud = 0.3) { for (const [k, v, len] of [[1, 1, 1.8], [2, 0.45, 1.1], [3, 0.22, 0.7], [4, 0.1, 0.45]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = hz * k; e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(loud * v, at + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(e).connect(out); o.start(at); o.stop(at + len + 0.05); } }
