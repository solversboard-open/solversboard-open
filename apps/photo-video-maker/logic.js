// A film as plain data, and everything that follows from it: when which picture is seen, which piece of music plays and how loud.
export const RATE = 48000;
export const SHAPES = { wide: [16, 9], tall: [9, 16], square: [1, 1], post: [4, 5] };
export const QUALITY = { small: 480, normal: 720, high: 1080 };
export const CHANGES = ['fade', 'none', 'push', 'slide', 'zoom', 'wipe', 'circle', 'black'];
export const MOVES = ['auto', 'none', 'in', 'out', 'left', 'right', 'up', 'down'];
export const FACES = ['clear', 'book', 'hand', 'type'];
export const CAPS = ['shade', 'box', 'plain'];
export const PLACES = ['bottom', 'middle', 'top'];
export const TONES = ['', 'bw', 'warm'];
export const MOST = 300;
/** Ready-made looks: face of large words, face of captions, colour of the words, two colours of the ground, how pictures change. */
export const LOOKS = {
  clean: { big: 'clear', face: 'clear', ink: '#ffffff', a: '#6d28d9', b: '#4c1d95', cap: 'shade', change: 'fade' },
  gold: { big: 'hand', face: 'book', ink: '#f7e3b5', a: '#2b221c', b: '#120e0b', cap: 'shade', change: 'fade' },
  party: { big: 'clear', face: 'clear', ink: '#ffffff', a: '#db2777', b: '#ea580c', cap: 'box', change: 'push' },
  calm: { big: 'book', face: 'book', ink: '#ffffff', a: '#475569', b: '#1e293b', cap: 'shade', change: 'fade' },
  shop: { big: 'clear', face: 'clear', ink: '#ffffff', a: '#111827', b: '#111827', cap: 'box', change: 'wipe' },
  green: { big: 'book', face: 'clear', ink: '#ffffff', a: '#166534', b: '#14532d', cap: 'shade', change: 'slide' },
  paper: { big: 'hand', face: 'book', ink: '#3b2a1a', a: '#fbf3df', b: '#f1e3c1', cap: 'box', change: 'fade' },
};
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const text = (s, n) => (typeof s === 'string' ? s.replace(/\r\n?/g, '\n').slice(0, n) : ''), num = (v, a, b, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or), one = (v, l, or = l[0]) => (l.includes(v) ? v : or), id = s => (typeof s === 'string' && /^[\w-]{1,60}$/.test(s) ? s : ''), color = (s, or) => (/^#[\da-f]{6}$/i.test(s) ? s.toLowerCase() : or);
/** One picture or page of words. secs 0: as long as the others. voice: { pic: where the sound is kept, secs }. */
export function cleanSlide(s) {
  if (!s || typeof s !== 'object') return null; const pic = id(s.pic), kind = pic ? 'photo' : 'words', voice = id(s.voice?.pic) && num(s.voice.secs, 0.1, 600, 0) ? { pic: s.voice.pic, secs: s.voice.secs } : null;
  return { id: id(s.id) || newId(), kind, pic, name: text(s.name, 200), day: /^\d{4}-\d\d-\d\d( \d\d:\d\d(:\d\d)?)?$/.test(s.day) ? s.day : '', big: text(s.big, 300), small: text(s.small, 600), place: one(s.place, PLACES, kind === 'words' ? 'middle' : 'bottom'), scale: num(s.scale, 0.5, 2, 1), secs: num(s.secs, 0, 120, 0), move: one(s.move, MOVES), fit: one(s.fit, ['auto', 'fill', 'whole']), x: num(s.x, 0, 1, 0.5), y: num(s.y, 0, 1, 0.42), turn: num(Math.round(s.turn ?? 0), 0, 3, 0), change: s.change && CHANGES.includes(s.change) ? s.change : '', voice };
}
const cleanSound = s => (id(s?.pic) ? { id: id(s.id) || newId(), pic: s.pic, name: text(s.name, 200), secs: num(s.secs, 0, 36000, 0), from: num(s.from, 0, 36000, 0), to: num(s.to, 0, 36000, 0) } : null);
export function clean(d) {
  if (!d || !id(d.id)) return null; const base = { id: d.id, changed: num(d.changed, 0, 1e15, 0) }; if (d.id === 'me') return { ...base, type: 'me', quality: one(d.quality, Object.keys(QUALITY), 'normal') }; if (d.type !== 'film') return null; const kind = LOOKS[d.look?.kind] ? d.look.kind : 'clean', L = LOOKS[kind], l = d.look ?? {}, seen = new Set(), slides = (Array.isArray(d.slides) ? d.slides : []).slice(0, MOST).map(cleanSlide).filter(Boolean); for (const s of slides) { if (seen.has(s.id)) s.id = newId(); seen.add(s.id); }
  return { ...base, type: 'film', name: text(d.name, 200).trim() || 'Film', made: num(d.made, 0, 1e15, 0), shape: one(d.shape, Object.keys(SHAPES), 'wide'), look: { kind, big: one(l.big, FACES, L.big), face: one(l.face, FACES, L.face), ink: color(l.ink, L.ink), a: color(l.a, L.a), b: color(l.b, L.b), cap: one(l.cap, CAPS, L.cap), tone: one(l.tone, TONES) }, change: one(d.change, CHANGES, L.change), soft: num(d.soft, 0.2, 2, 0.8), secs: num(d.secs, 1, 30, 4), move: d.move !== false, pace: one(d.pace, ['secs', 'music']), beat: d.beat === true, slides, sounds: (Array.isArray(d.sounds) ? d.sounds : []).slice(0, 20).map(cleanSound).filter(Boolean), loop: d.loop !== false, loud: num(d.loud, 0, 1, 0.8), under: num(d.under, 0, 1, 0.25), fade: d.fade !== false };
}
export const kept = d => [...new Set((d.slides ?? []).flatMap(s => [s.pic, s.voice?.pic]).concat((d.sounds ?? []).map(s => s.pic)).filter(Boolean))];
/** The size in pixels: even numbers, the shorter side as asked. */
export function sizeOf(shape, quality) { const [a, b] = SHAPES[shape], s = QUALITY[quality], k = s / Math.min(a, b), even = v => Math.round(v * k / 2) * 2; return { w: even(a), h: even(b) }; }
export const lengthOf = s => Math.max(0, (s.to > s.from ? Math.min(s.to, s.secs || s.to) : s.secs) - s.from);
export const musicOf = d => d.sounds.reduce((n, s) => n + lengthOf(s), 0);

/**
 * When what is seen. beats: { step, first } in seconds of the film, or null. Gives { total, list: [{ s, i, a, b, from, to, soft, change }] }:
 * a..b is the slide's own time; it is already seen from `from` (coming in) and still seen until `to` (going out).
 */
export function line(d, beats = null) {
  const n = d.slides.length; if (!n) return { total: 0, list: [] }; const least = s => (s.voice ? s.voice.secs + 0.8 : 0), music = musicOf(d), auto = d.slides.filter(s => !s.secs), fixed = d.slides.reduce((m, s) => m + (s.secs ? Math.max(s.secs, least(s)) : 0), 0); let each = d.secs;
  if (d.pace === 'music' && music > 0 && auto.length) { let l = auto, room = music - fixed; for (let k = 0; k < 6; k++) { each = room / l.length; const big = l.filter(s => least(s) > each); if (!big.length || big.length === l.length) break; room -= big.reduce((m, s) => m + least(s), 0); l = l.filter(s => !big.includes(s)); } each = Math.min(30, Math.max(1, each)); }
  const list = []; let at = 0, want = 0; for (const [i, s] of d.slides.entries()) {
    want = Math.max(want, at) + Math.max(s.secs || each, least(s)); let end = d.beat && beats ? Math.max(want, at + least(s)) : want; if (d.beat && beats?.step > 0 && !s.secs) { const k = (end - beats.first) / beats.step, up = least(s) > (s.secs || each) - 0.01 && s.voice; end = beats.first + beats.step * (up ? Math.ceil(k - 1e-6) : Math.round(k)); while (end < at + Math.max(0.8, least(s)) - 1e-6) end += beats.step; } if (i === n - 1 && d.pace === 'music' && music > at + 0.8 + least(s) && Math.abs(end - music) < 1.5) end = music; list.push({ s, i, a: at, b: end }); at = end;
  }
  const total = at; for (const [i, x] of list.entries()) { x.change = i ? x.s.change || d.change : 'none'; const soft = i && x.change !== 'none' ? Math.min(d.soft, (x.b - x.a) * 0.7, (list[i - 1].b - list[i - 1].a) * 0.7) : 0; x.soft = soft; x.from = x.a - soft / 2; x.to = x.b; if (i) list[i - 1].to = x.a + soft / 2; } return { total, list };
}
/** What is seen at a moment: { now, next, k }: k is how far the change from now to next has come. */
export function at(l, t) { const list = l.list; if (!list.length) return null; let lo = 0, hi = list.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (list[m].from <= t) lo = m; else hi = m - 1; } const x = list[lo]; if (lo && t < x.from + x.soft) return { now: list[lo - 1], next: x, k: Math.max(0, Math.min(1, (t - x.from) / x.soft)) }; return { now: x, next: null, k: 0 }; }

/** The music along the film: [{ pic, from (in the song), at, secs, in, out }] in seconds. */
export function musicLine(d, total) {
  const songs = d.sounds.filter(s => lengthOf(s) > 0.05), out = []; if (!songs.length || !total) return out; let t = 0; for (let k = 0; t < total - 0.05 && k < 5000; k++) { if (k >= songs.length && !d.loop) break; const s = songs[k % songs.length], secs = Math.min(lengthOf(s), total - t); out.push({ pic: s.pic, from: s.from, at: t, secs, in: s.from > 0 || k ? 0.4 : 0.02, out: 0.4 }); t += secs; }
  if (out.length) { const e = out.at(-1), end = e.at + e.secs; e.out = d.fade && end > total - 0.1 ? Math.min(3, e.secs * 0.5) : Math.min(0.4, e.secs * 0.5); } return out;
}
export const voiceLine = l => l.list.filter(x => x.s.voice).map(x => ({ pic: x.s.voice.pic, at: x.a + 0.3, secs: x.s.voice.secs }));
/** How loud the music is at t: it goes down while somebody speaks. */
export function duck(voices, t, under) { let g = 1; for (const v of voices) { const d = t < v.at ? v.at - t : t > v.at + v.secs ? t - v.at - v.secs : 0; if (d < 0.6) g = Math.min(g, under + (1 - under) * d / 0.6); } return g; }

/** Finds the beat of a piece of music. x: sound with one channel. Gives { step, first, sure (0 to 1) } in seconds, or null when there is no clear beat. */
export function beatOf(x, rate) {
  const hop = Math.round(rate / 100), n = Math.floor(x.length / hop) - 1; if (n < 400) return null; const e = new Float32Array(n), low = new Float32Array(n); let f = 0; const a = 1 - Math.exp(-2 * Math.PI * 160 / rate); for (let i = 0; i < n; i++) { let s = 0, q = 0; for (let k = i * hop, z = k + hop; k < z; k++) { f += a * (x[k] - f); s += x[k] * x[k]; q += f * f; } e[i] = Math.log(1e-5 + s / hop); low[i] = Math.log(1e-5 + q / hop); }
  const o = new Float32Array(n); for (let i = 2; i < n; i++) o[i] = Math.max(0, e[i] - (e[i - 1] + e[i - 2]) / 2) + 1.5 * Math.max(0, low[i] - (low[i - 1] + low[i - 2]) / 2); let run = 0; const w = 60, m = new Float32Array(n); for (let i = 0; i < n + w; i++) { if (i < n) run += o[i]; if (i >= 2 * w) run -= o[i - 2 * w]; if (i >= w) m[i - w] = run / (2 * w); } for (let i = 0; i < n; i++) o[i] = Math.max(0, o[i] - m[i]);
  let power = 0; for (const v of o) power += v * v; if (power < 1e-3) return null; const auto = g => { let s = 0; for (let i = g; i < n; i++) s += o[i] * o[i - g]; return s; }, lag = []; for (let g = 28; g <= 110; g++) lag[g] = auto(g) * Math.exp(-0.5 * (Math.log2(g / 52) / 0.9) ** 2); let best = 28; for (let g = 28; g <= 110; g++) if (lag[g] > lag[best]) best = g;
  // The exact length, from how well a comb of beats fits over the whole piece.
  const fit = (step, first) => { let s = 0, k = 0; for (let t = first; t < n - 2; t += step, k++) { const i = Math.round(t); s += Math.max(o[i], o[i + 1] * 0.8, o[i - 1] * 0.8 || 0); } return s / Math.max(1, k); }; let top = { v: 0, step: best, first: 0 }; for (let step = best - 1.2; step <= best + 1.2; step += 0.02) for (let p = 0; p < step; p += 1) { const v = fit(step, p); if (v > top.v) top = { v, step, first: p }; } const smooth = t => { let q = 0, k = 0; for (let d = -3; d <= 3; d++) { const w = 4 - Math.abs(d), i = Math.floor(t) + d; q += w * ((o[i] || 0) + ((o[i + 1] || 0) - (o[i] || 0)) * (t - Math.floor(t))); k += w; } return q / k; }, soft = Float32Array.from({ length: n * 4 }, (_, i) => smooth(i / 4)); let fine = { v: 0, step: top.step, first: top.first }; for (let step = top.step - 0.4; step <= top.step + 0.4; step += 0.004) for (let p = top.first - 5; p <= top.first + 5; p += 0.5) { let q = 0; for (let t = p < 0 ? p + step : p; t < n - 2; t += step) q += soft[Math.round(t * 4)]; if (q > fine.v) fine = { v: q, step, first: p }; } fine.first = ((fine.first % fine.step) + fine.step) % fine.step;
  let mean = 0; for (const v of o) mean += v; mean /= n; const sure = Math.max(0, Math.min(1, (top.v / (mean || 1) - 1.5) / 6)); return sure < 0.45 ? null : { step: fine.step * hop / rate, first: fine.first * hop / rate, sure };
}
/** Beats of a song as beats of the film: the song may start later than its beginning. */
export const beatsOnFilm = (beat, song) => { if (!beat) return null; const k = Math.ceil((song.from - beat.first) / beat.step - 1e-6); return { step: beat.step, first: beat.first + k * beat.step - song.from }; };

/** Bits per second that look good for photos that move slowly. */
export const bitsFor = (w, h, fps) => Math.round(Math.max(600000, w * h * fps * 0.075));
export const bytesFor = (d, l, size, fps) => Math.round(l.total * (bitsFor(size.w, size.h, fps) * (d.move ? 0.7 : 0.25) + (d.sounds.length || d.slides.some(s => s.voice) ? 160000 : 0)) / 8);
/** Where the photo lies: { x, y, w, h } on a frame of W × H. k: 0 to 1, how far its time has gone. */
export function placePhoto(s, iw, ih, W, H, k, moving, no = 0) {
  if (s.turn % 2) [iw, ih] = [ih, iw]; const off = (iw / ih) / (W / H), whole = s.fit === 'whole' || (s.fit === 'auto' && (off > 1.45 || off < 1 / 1.45)); let move = moving ? s.move : 'none'; if (s.move !== 'auto' && s.move !== 'none') move = s.move; if (move === 'auto') move = whole ? 'in' : off > 1.25 ? (no % 2 ? 'left' : 'right') : off < 0.8 ? 'up' : ['in', 'out', 'right', 'in', 'left', 'out'][no % 6];
  const pan = ['left', 'right', 'up', 'down'].includes(move), most = whole ? 0.06 : 0.14, z = move === 'in' ? 1 + most * k : move === 'out' ? 1 + most * (1 - k) : pan ? 1 + (whole ? 0.03 : 0.12) : 1, c = (whole ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih)) * z, w = iw * c, h = ih * c, ox = w - W, oy = h - H; if (whole) { const d = 0.02 * (k - 0.5) * 2; return { x: -ox / 2 + (move === 'left' ? d * W : move === 'right' ? -d * W : 0), y: -oy / 2 + (move === 'up' ? -d * H : move === 'down' ? d * H : 0), w, h, whole }; }
  const go = (f, over, size, back) => { if (over <= 0.01) return f; const span = Math.min(1, 0.32 * size / over), a = Math.max(0, Math.min(1 - span, f - span / 2)), q = back ? 1 - k : k; return a + span * q; }, fx = move === 'left' || move === 'right' ? go(s.x, ox, W, move === 'left') : s.x, fy = move === 'up' || move === 'down' ? go(s.y, oy, H, move === 'up') : s.y; return { x: -ox * fx, y: -oy * fy, w, h, whole };
}
/** Cuts words into lines no wider than room. wide(s) measures. */
export function wrap(s, room, wide) { const out = []; for (const p of s.split('\n')) { let l = ''; for (const w of p.split(/\s+/).filter(Boolean)) { const q = l ? l + ' ' + w : w; if (!l || wide(q) <= room) l = q; else { out.push(l); l = w; } while (wide(l) > room && [...l].length > 1) { const c = [...l]; let k = c.length - 1; while (k > 1 && wide(c.slice(0, k).join('')) > room) k--; out.push(c.slice(0, k).join('')); l = c.slice(k).join(''); } } out.push(l); } while (out.length && !out.at(-1)) out.pop(); return out; }
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** "1:05", "65" or "65.5" as seconds; null when it is none of these. */
export function readClock(s) { const m = /^\s*(?:(\d{1,3}):)?(\d{1,5})(?:[.,](\d+))?\s*$/.exec(s); return m ? (+(m[1] ?? 0)) * 60 + +m[2] + (m[3] ? +('0.' + m[3]) : 0) : null; }
/** Lines of words become slides: a line, or a line and smaller words after |. */
export const readWords = s => s.split('\n').map(q => q.trim()).filter(Boolean).slice(0, 100).map(q => { const [big, ...small] = q.split('|').map(x => x.trim()); return { big, small: small.join('\n') }; });
export const moved = (l, i, to) => { const q = [...l], [x] = q.splice(i, 1); q.splice(Math.max(0, Math.min(q.length, to)), 0, x); return q; };
export const sorted = (l, by) => { const fixed = l.filter(s => s.kind === 'words' && l.indexOf(s) === 0), end = l.filter(s => s.kind === 'words' && l.indexOf(s) === l.length - 1 && l.length > 1), mid = l.filter(s => !fixed.includes(s) && !end.includes(s)), key = by === 'day' ? s => s.day || '9999' : s => s.name; return [...fixed, ...mid.map((s, i) => [s, i]).sort((a, b) => key(a[0]).localeCompare(key(b[0]), undefined, { numeric: true }) || a[1] - b[1]).map(x => x[0]), ...end]; };
