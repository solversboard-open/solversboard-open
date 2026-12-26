// Reads languages that are written as they are spoken: letters to sounds by rule, sounds made by a small model of the voice
// (a buzz or a hiss through four resonances, as speech machines did it in the 1970s). No AI, no recordings, no browser features.
const V = { i: [280, 2250, 2950], I: [390, 1980, 2580], e: [410, 2050, 2650], E: [580, 1820, 2520], a: [760, 1300, 2500], O: [580, 880, 2520], o: [430, 780, 2450], U: [430, 960, 2300], u: [300, 740, 2300], '@': [480, 1450, 2450] };
/** Consonants: how (stop, afr, fric, nasal, glide, tap, hum), places of the resonances, voice, hiss [middle, width, loudness], length in ms. */
const S = (how, f, voice, hiss, ms) => ({ how, f, voice, hiss, ms }), LAB = [200, 850, 2150], ALV = [200, 1780, 2650], PAL = [220, 2150, 2900], VEL = [200, 0, 2300], LV = [200, 640, 2100];
const CONS = {
  b: S('stop', LAB, 1, [900, 900, 0.25], 75), p: S('stop', LAB, 0, [900, 1000, 0.3], 85), d: S('stop', ALV, 1, [3600, 1500, 0.35], 65), t: S('stop', ALV, 0, [3900, 1500, 0.6], 80), D: S('stop', [200, 1500, 2000], 1, [2700, 1200, 0.35], 60), g: S('stop', VEL, 1, [1900, 800, 0.4], 65), k: S('stop', VEL, 0, [1900, 800, 0.7], 80), G: S('stop', LV, 1, [1000, 700, 0.35], 100), P: S('stop', LV, 0, [1000, 700, 0.45], 110), "'": S('stop', [500, 0, 2500], 0, null, 60), B: S('imp', LAB, 1, null, 85), Q: S('imp', ALV, 1, null, 80), K: S('ejec', VEL, 0, [1900, 700, 0.9], 120),
  J: S('afr', PAL, 1, [2900, 900, 0.55], 105), C: S('afr', PAL, 0, [3000, 900, 0.8], 125), c: S('afr', ALV, 0, [5200, 1500, 0.7], 120), z2: S('afr', ALV, 1, [5000, 1500, 0.45], 100), s: S('fric', ALV, 0, [5600, 1600, 0.8], 115), z: S('fric', ALV, 1, [5400, 1500, 0.4], 85), S: S('fric', PAL, 0, [2900, 1000, 0.9], 120), Z: S('fric', PAL, 1, [2800, 1000, 0.45], 90), f: S('fric', LAB, 0, [4200, 5000, 0.3], 100), v: S('fric', LAB, 1, [4000, 5000, 0.12], 75), F: S('fric', LAB, 0, [1500, 2500, 0.3], 100), W: S('fric', [300, 800, 2200], 1, [1300, 2000, 0.08], 75), x: S('fric', VEL, 0, [1700, 900, 0.6], 105), R: S('fric', [330, 0, 2300], 1, [1600, 900, 0.18], 75), h: S('breath', null, 0, null, 75),
  m: S('nasal', [260, 950, 2150], 1, null, 80), n: S('nasal', [260, 1700, 2550], 1, null, 70), N: S('nasal', [260, 1200, 2250], 1, null, 80), Y: S('nasal', [260, 2150, 2850], 1, null, 85), l: S('glide', [360, 1250, 2650], 1, null, 65), r: S('tap', [380, 1420, 1750], 1, null, 32), w: S('glide', [290, 640, 2150], 1, null, 70), y: S('glide', [260, 2200, 2950], 1, null, 70),
};
const BASE = { b: 'b', d: 'd', f: 'f', g: 'g', h: 'h', j: 'J', k: 'k', l: 'l', m: 'm', n: 'n', p: 'p', r: 'r', s: 's', t: 't', v: 'v', w: 'w', y: 'y', z: 'z', c: 'C', x: 'x', q: 'k', ŋ: 'N', ɲ: 'Y', "'": "'", a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', ɛ: 'E', ɔ: 'O', ẹ: 'E', ọ: 'O', ị: 'I', ụ: 'U', ə: '@' };
/** Letters of each language that sound different from the common list. The longest is looked for first. */
export const RULES = {
  yo: { p: 'P', gb: 'G', ṣ: 'S', nasal: true }, ig: { ch: 'C', gb: 'G', gh: 'R', gw: 'g w', kp: 'P', kw: 'k w', nw: 'N w', ny: 'Y', sh: 'S', ṅ: 'N', ñ: 'Y' },
  ha: { sh: 'S', ts: 'c', ɓ: 'B', ɗ: 'Q', ƙ: 'K', ƴ: "' y", "'y": "' y", f: 'F' }, edo: { gb: 'G', kp: 'P', gh: 'R', kh: 'x', vb: 'W', mw: 'm w', rh: 'r', rr: 'r', ny: 'Y', nw: 'N w', nasal: true }, efi: { kp: 'P', ny: 'Y', ñ: 'N', n̄: 'N', nw: 'N w' },
  ak: { ky: 'C', gy: 'J', hy: 'S', tw: 'C w', dw: 'J w', kw: 'k w', gw: 'g w', hw: 'S w', nw: 'Y w', ny: 'Y', nasal: true }, gaa: { gb: 'G', kp: 'P', ŋm: 'N m', ny: 'Y', sh: 'S', ts: 'C', tsw: 'C w', shw: 'S w', jw: 'J w', hw: 'h w' }, ee: { gb: 'G', kp: 'P', dz: 'z2', ts: 'c', ny: 'Y', ɖ: 'D', ƒ: 'F', ʋ: 'W', ɣ: 'R', x: 'x' },
};
const MARK = { '\u0301': [2, 2], '\u0300': [0, 0], '\u0304': [1, 1], '\u0302': [2, 0], '\u030c': [0, 2] };
/** Text → list of sounds: { s, tone: [from, to] | null, nasal, last } and { gap: ms }. */
export function sounds(text, lang) {
  const rule = RULES[lang]; if (!rule) return []; const out = [];
  for (const [token] of text.normalize('NFC').toLowerCase().replace(/[ʼʻ’]/g, "'").matchAll(/[\p{L}\p{M}'-]+|[.,;:!?…\n]+/gu)) {
    if (!/\p{L}/u.test(token)) { if (out.length) out.push({ gap: /[.!?\n]/.test(token) ? 380 : 220 }); continue; }
    const l = []; for (const [c] of token.normalize('NFC').matchAll(/\P{M}\p{M}*/gu)) { let d = c.normalize('NFD'), tone = null, nasal = false; for (const [m, v] of Object.entries(MARK)) if (d.includes(m) && !(lang === 'efi' && c.startsWith('n') && m === '\u0304')) { tone = v; d = d.replace(m, ''); } if (d.includes('\u0303') && !/^n/.test(d)) { nasal = true; d = d.replace('\u0303', ''); } l.push({ c: d.normalize('NFC').replace(/[\u0308\u0329\u0331]/g, ''), tone, nasal }); }
    const word = []; for (let i = 0; i < l.length;) { let n = 3; for (; n > 1; n--) if (rule[l.slice(i, i + n).map(x => x.c).join('')] && l.slice(i, i + n).every(x => !x.tone)) break; const key = l.slice(i, i + n).map(x => x.c).join(''), s = rule[key] ?? (n === 1 ? BASE[key] : ''); for (const one of (typeof s === 'string' ? s : '').split(' ').filter(Boolean)) word.push({ s: one, tone: l[i].tone, nasal: l[i].nasal }); i += n; }
    for (let i = 0; i < word.length; i++) { const x = word[i], a = word[i - 1], b = word[i + 1]; if (!/^[mnNY]$/.test(x.s) || (b && V[b.s] && !x.tone)) continue; if (x.tone || !a || !V[a.s]) x.long = true; else if (rule.nasal && x.s === 'n') { a.nasal = true; x.s = ''; } }
    const kept = word.filter(x => x.s); if (!kept.length) continue; kept.at(-1).last = true; if (out.length && !out.at(-1).gap) out.push({ gap: 45, soft: true }); out.push(...kept);
  } return out;
}
export const canRead = lang => !!RULES[lang];

const RATE = 22050, STEP = 110;     // a new shape every 5 ms
/** The voice: a list of sounds as samples between −1 and 1. pitch is the middle tone in Hz. */
export function make(list, { slow = 1, pitch = 125 } = {}) {
  const TONE = [pitch * 0.8, pitch, pitch * 1.24], frames = [], Z = [450, 1400, 2450]; let last = Z, t0 = pitch, drift = 1; const next = i => { for (let j = i + 1; j < list.length && !(list[j].gap > 100); j++) if (V[list[j].s]) return V[list[j].s]; return null; };
  const put = (ms, f) => { const n = Math.max(1, Math.round((ms * (f.fast ? 1 : slow)) / 5)); for (let k = 0; k < n; k++) frames.push({ f: last, av: 0, ah: 0, af: 0, hiss: null, nasal: 0, t: t0, ...f, ...(f.at?.(k / n, k) ?? {}) }); }, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), ease = k => k * k * (3 - 2 * k);
  list.forEach((x, i) => {
    if (x.gap) { put(x.gap, { av: 0 }); if (x.gap > 100) { drift = 1; last = Z; } else drift *= 0.985; return; } const v = V[x.s], after = list[i + 1];
    if (v || x.long) {
      const goal = v ?? CONS[x.s].f, level = x.tone ?? [1, 1], a = TONE[level[0]] * drift, b = TONE[level[1]] * drift, from = t0, was = last, ms = (v ? 140 : 150) + (x.last ? 60 : 0) + (level[0] !== level[1] ? 60 : 0), move = 0.32, out = after && CONS[after.s] && !after.long ? CONS[after.s].f : null;
      put(ms, { nasal: v ? (x.nasal ? 0.8 : 0) : 1, at: k => { const p = k < 0.45 ? from + (a - from) * ease(k / 0.45) : a + (b - a) * ease((k - 0.45) / 0.55), into = k < move ? mix(was, goal, ease(k / move)) : goal, f = out && k > 0.72 ? mix(into, out.map((y, q) => y || goal[q]), ease((k - 0.72) / 0.28) * 0.55) : into, end = x.last && (!after || after.gap) ? Math.min(1, (1 - k) * 4) : 1; return { t: p, f, av: (v ? 1 : 0.55) * Math.min(1, 0.45 + k * 5) * end }; } });
      last = out ? mix(goal, out.map((y, q) => y || goal[q]), 0.55) : goal; t0 = b; return;
    }
    const c = CONS[x.s]; if (!c) return; const nv = next(i) ?? V.a, f = c.f ? c.f.map((y, q) => y || nv[q]) : nv, ms = c.ms, way = { at: k => ({ f: mix(last, f, ease(Math.min(1, k * 2.5))) }) };
    if (c.how === 'stop') { put(ms, { av: c.voice ? 0.16 : 0, low: 1, ...way }); if (c.hiss) { put(c.voice ? 7 : 12, { af: c.hiss[2], hiss: c.hiss, f, fast: 1, av: c.voice ? 0.3 : 0 }); if (!c.voice) put(18, { ah: 0.35, f: mix(f, nv, 0.25), fast: 1 }); } }
    else if (c.how === 'imp') put(ms, { low: 1, at: k => ({ f: mix(last, f, ease(Math.min(1, k * 2.5))), av: 0.12 + 0.35 * k }) }); else if (c.how === 'ejec') { put(ms * 0.55, { av: 0, ...way }); put(14, { af: c.hiss[2], hiss: c.hiss, f, fast: 1 }); put(ms * 0.4, { av: 0, f }); }
    else if (c.how === 'afr') { put(ms * 0.45, { av: c.voice ? 0.16 : 0, low: 1, ...way }); put(ms * 0.55, { af: c.hiss[2], hiss: c.hiss, av: c.voice ? 0.3 : 0, f }); }
    else if (c.how === 'fric') put(ms, { hiss: c.hiss, at: k => ({ f: mix(last, f, ease(Math.min(1, k * 2))), af: c.hiss[2] * Math.min(1, Math.min(k, 1 - k) * 6 + 0.25), av: c.voice ? 0.4 : 0 }) }); else if (c.how === 'breath') put(ms, { at: k => ({ f: mix(last, nv, ease(k)), ah: 0.5 }) });
    else if (c.how === 'nasal') put(ms, { nasal: 1, av: 0.5, at: k => ({ f: mix(last, f, ease(Math.min(1, k * 4))) }) }); else if (c.how === 'tap') put(ms, { av: 0.25, f }); else put(ms, { av: 0.7, at: k => ({ f: mix(last, f, ease(Math.min(1, k * 2))) }) });
    last = f;
  });
  return speak(frames);
}
/** Frames → samples: buzz and breath through the resonances one after the other, hiss through its own. */
function speak(frames) {
  const out = new Float32Array(frames.length * STEP + 1200), mem = Array.from({ length: 7 }, () => [0, 0]), res = (n, x, f, bw) => { const r = Math.exp((-Math.PI * bw) / RATE), b = 2 * r * Math.cos((2 * Math.PI * f) / RATE), c = -r * r, m = mem[n], y = (1 - b - c) * x + b * m[0] + c * m[1]; m[1] = m[0]; m[0] = y; return y; };
  let was = 0, q = 12345, phase = 0, av = 0, ah = 0, af = 0, lastFlow = 0, f = [450, 1400, 2450], hum = 0, low = 0, soft = 0, pitch = frames[0]?.t ?? 120, hiss = [3000, 1000]; const noise = () => (q = (q * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let i = 0; i < out.length; i++) {
    const n = Math.floor(i / STEP), now = frames[n] ?? { f, av: 0, ah: 0, af: 0, nasal: 0, t: pitch }, ease = 0.012; av += (now.av - av) * ease; ah += (now.ah - ah) * ease; af += (now.af - af) * 0.03; hum += (now.nasal - hum) * ease; low += ((now.low ?? 0) - low) * 0.02; pitch += (now.t - pitch) * 0.004; for (let k = 0; k < 3; k++) f[k] += (now.f[k] - f[k]) * 0.012; if (now.hiss) hiss = now.hiss;
    phase += (pitch * (1 + 0.006 * Math.sin(i / 1900))) / RATE; if (phase >= 1) phase -= 1; const flow = phase < 0.6 ? (phase / 0.6) ** 2 * (1 - phase / 0.6) * 6.75 : 0, buzz = (flow - lastFlow) * 9; lastFlow = flow; soft += (buzz - soft) * (0.75 - 0.6 * low); const air = noise() * 0.18 * ah * 2.2 + noise() * 0.012 * av;
    const sharp = soft - 0.7 * was; was = soft; let x = sharp * 3 * av + air; x = res(0, x, f[0], 65 + 110 * hum); x = res(1, x, f[1], 95 + 70 * hum); x = res(2, x, f[2], 140 + 60 * hum); x = res(3, x, 3500, 230); x = res(4, x, 4500, 320); if (hum > 0.02) x = x * (1 - 0.35 * hum) + res(6, soft * av, 250, 90) * 0.5 * hum;
    out[i] = x * (1 - 0.6 * low) + res(5, noise(), Math.min(9000, hiss[0]), hiss[1]) * af * 0.3;
  }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); if (top) for (let i = 0; i < out.length; i++) out[i] *= 0.8 / top; return out;
}
export const READ_RATE = RATE;
/** The whole way: text to samples. */
export const readOut = (text, lang, more) => { const l = sounds(text, lang); return l.some(x => x.s) ? make(l, more) : null; };
