// Days as whole numbers (days since 1 January 1970), and the days that can be worked out: holidays by rule, other calendars, the moon. No browser features beyond Intl.
export const day = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);
export function parts(n) { const x = new Date(n * 864e5); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), w: x.getUTCDay() }; }          // w: 0 is Sunday
export const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
export function fromIso(s) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m) return null; const n = day(+m[1], +m[2], +m[3]); return iso(n) === s ? n : null; }
export const monthLength = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** The nth (1 to 5, or -1 for the last) weekday of a month, or null. */
export function nth(y, m, w, n) { if (n < 0) { const last = day(y, m, monthLength(y, m)); return last - (parts(last).w - w + 7) % 7; } const first = day(y, m, 1), d = first + (w - parts(first).w + 7) % 7 + (n - 1) * 7; return parts(d).m === m ? d : null; }
/** Western Easter Sunday. */
export function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, k = Math.floor((a + 11 * h + 22 * l) / 451), m = h + l - 7 * k + 114; return day(y, Math.floor(m / 31), m % 31 + 1); }
/** Week number: the week with the year's first Thursday is week 1. */
export function weekOf(n) { const th = n - (parts(n).w + 6) % 7 + 3; return Math.floor((th - day(parts(th).y, 1, 1)) / 7) + 1; }

/* ---------- other calendars, from the browser ---------- */
export const OTHERS = { islamic: 'islamic-umalqura', hebrew: 'hebrew', chinese: 'chinese', persian: 'persian', ethiopic: 'ethiopic', indian: 'indian' };
const readers = new Map();
/** { d, m, name, y } of a day in another calendar, or null when this browser doesn't know it. name: the month, in `lang`. */
export function other(kind, n, lang = 'en') {
  const id = OTHERS[kind], k = id + lang; if (!readers.has(k)) { try { const f = o => new Intl.DateTimeFormat(`${lang}-u-ca-${id}-nu-latn`, { timeZone: 'UTC', ...o }), num = f({ day: 'numeric', month: 'numeric', year: 'numeric' }); readers.set(k, num.resolvedOptions().calendar === id ? [num, f({ month: 'long' }), new Map()] : null); } catch { readers.set(k, null); } }
  const r = readers.get(k); if (!r) return null; let v = r[2].get(n); if (!v && kind === 'chinese') { const start = newMoon(n), mid = start + 14; if (n !== mid) { v = { ...other(kind, mid, lang), d: n - start + 1 }; r[2].set(n, v); return v; } } if (!v) { const at = n * 864e5, p = Object.fromEntries(r[0].formatToParts(at).map(x => [x.type, x.value])); v = { d: parseInt(p.day, 10), m: p.month, y: p.year ?? p.relatedYear ?? '', name: r[1].formatToParts(at).find(x => x.type === 'month')?.value ?? '' }; if (kind === 'chinese') v.d = 15; r[2].set(n, v); } return v;
}
/** First day of a Chinese month: the new moon in Beijing. Worked out here, because browsers can be a day off when it falls close to midnight (New Year 2027). */
function newMoon(n) { let k = Math.floor((n - 10960) / 29.530588861) + 2; for (;; k--) { const s = Math.floor(moonTime(k, 0) + 8 / 24); if (s <= n) return s; } }
const inYear = (kind, y, wanted) => { const out = []; for (let n = day(y, 1, 1); n <= day(y, 12, 31); n++) { const o = other(kind, n); if (!o) return []; for (const [key, m, d] of wanted) if (o.d === d && o.m === m) out.push([n, key]); } return out; };

/* ---------- holidays ---------- */
const EID = [['eidFitr', '10', 1], ['eidAdha', '12', 10], ['mawlid', '3', 12]], both = l => l.flatMap(([n, k]) => [[n, k], [n + 1, k + '2']]);
/** Holidays that fall on a Sunday are kept on the Monday after it (unless that is a holiday already). */
const monday = l => [...l, ...l.filter(([n]) => parts(n).w === 0 && !l.some(x => x[0] === n + 1)).map(([n, k]) => [n + 1, k, true])];
/** Each: year => [[day, name in words.js, true when it is the day off for a holiday at the weekend]]. */
export const SETS = {
  ng: y => [[day(y, 1, 1), 'newYear'], [easter(y) - 2, 'goodFriday'], [easter(y) + 1, 'easterMonday'], [day(y, 5, 1), 'workers'], [day(y, 6, 12), 'democracy'], [day(y, 10, 1), 'independence'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'boxing'], ...both(inYear('islamic', y, EID.slice(0, 2))), ...inYear('islamic', y, EID.slice(2))],
  gh: y => [[day(y, 1, 1), 'newYear'], [day(y, 1, 7), 'constitution'], [day(y, 3, 6), 'independence'], [easter(y) - 2, 'goodFriday'], [easter(y) + 1, 'easterMonday'], [day(y, 5, 1), 'workers'], [day(y, 7, 1), 'republic'], [day(y, 9, 21), 'founders'], [nth(y, 12, 5, 1), 'farmers'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'boxing'], ...inYear('islamic', y, EID.slice(0, 2)), ...inYear('islamic', y, [['shaqq', '10', 2]])],
  ke: y => [...monday([[day(y, 1, 1), 'newYear'], [day(y, 5, 1), 'labour'], [day(y, 6, 1), 'madaraka'], [day(y, 10, 10), 'mazingira'], [day(y, 10, 20), 'mashujaa'], [day(y, 12, 12), 'jamhuri'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'boxing']]), [easter(y) - 2, 'goodFriday'], [easter(y) + 1, 'easterMonday'], ...inYear('islamic', y, EID.slice(0, 1))],
  za: y => monday([[day(y, 1, 1), 'newYear'], [day(y, 3, 21), 'humanRights'], [easter(y) - 2, 'goodFriday'], [easter(y) + 1, 'family'], [day(y, 4, 27), 'freedom'], [day(y, 5, 1), 'workers'], [day(y, 6, 16), 'youth'], [day(y, 8, 9), 'womenZa'], [day(y, 9, 24), 'heritage'], [day(y, 12, 16), 'reconciliation'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'goodwill']]),
  gb: y => { const w = parts(day(y, 12, 25)).w, ny = parts(day(y, 1, 1)).w; return [[day(y, 1, 1), 'newYear'], ...(ny === 6 ? [[day(y, 1, 3), 'newYear', true]] : ny === 0 ? [[day(y, 1, 2), 'newYear', true]] : []), [easter(y) - 2, 'goodFriday'], [easter(y) + 1, 'easterMonday'], [nth(y, 5, 1, 1), 'earlyMay'], [nth(y, 5, 1, -1), 'spring'], [nth(y, 8, 1, -1), 'summer'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'boxing'], ...(w === 6 ? [[day(y, 12, 27), 'christmas', true], [day(y, 12, 28), 'boxing', true]] : w === 0 ? [[day(y, 12, 27), 'christmas', true]] : w === 5 ? [[day(y, 12, 28), 'boxing', true]] : [])]; },
  ie: y => [[day(y, 1, 1), 'newYear'], [parts(day(y, 2, 1)).w === 5 ? day(y, 2, 1) : nth(y, 2, 1, 1), 'brigid'], [day(y, 3, 17), 'patrick'], [easter(y) + 1, 'easterMonday'], [nth(y, 5, 1, 1), 'mayDay'], [nth(y, 6, 1, 1), 'juneDay'], [nth(y, 8, 1, 1), 'augustDay'], [nth(y, 10, 1, -1), 'octoberDay'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'stephen']],
  us: y => { const l = [[day(y, 1, 1), 'newYear'], [nth(y, 1, 1, 3), 'mlk'], [nth(y, 2, 1, 3), 'washington'], [nth(y, 5, 1, -1), 'memorial'], [day(y, 6, 19), 'juneteenth'], [day(y, 7, 4), 'independence'], [nth(y, 9, 1, 1), 'labor'], [nth(y, 10, 1, 2), 'columbus'], [day(y, 11, 11), 'veterans'], [nth(y, 11, 4, 4), 'thanksgiving'], [day(y, 12, 25), 'christmas'], ...(parts(day(y + 1, 1, 1)).w === 6 ? [[day(y, 12, 31), 'newYear', true]] : [])]; return [...l, ...l.filter(x => !x[2]).flatMap(([n, k]) => { const w = parts(n).w; return w === 0 ? [[n + 1, k, true]] : w === 6 && k !== 'newYear' ? [[n - 1, k, true]] : []; })]; },
  ca: y => [[day(y, 1, 1), 'newYear'], [easter(y) - 2, 'goodFriday'], [day(y, 5, 24) - (parts(day(y, 5, 24)).w + 6) % 7, 'victoria'], [day(y, 7, 1), 'canada'], [nth(y, 9, 1, 1), 'labour'], [day(y, 9, 30), 'truth'], [nth(y, 10, 1, 2), 'thanksgiving'], [day(y, 11, 11), 'remembrance'], [day(y, 12, 25), 'christmas'], [day(y, 12, 26), 'boxing']],
  in: y => [[day(y, 1, 26), 'republic'], [day(y, 8, 15), 'independence'], [day(y, 10, 2), 'gandhi']],
  christian: y => { const e = easter(y), c = day(y, 12, 25); return [[day(y, 1, 6), 'epiphany'], [e - 46, 'ashWednesday'], [e - 7, 'palmSunday'], [e - 3, 'maundy'], [e - 2, 'goodFriday'], [e, 'easterSunday'], [e + 1, 'easterMonday'], [e + 39, 'ascension'], [e + 49, 'pentecost'], [day(y, 11, 1), 'allSaints'], [c - (parts(c).w || 7) - 21, 'advent'], [c - 1, 'christmasEve'], [c, 'christmas']]; },
  islamic: y => inYear('islamic', y, [['islamicYear', '1', 1], ['ashura', '1', 10], ['ramadan', '9', 1], ...EID]),
  jewish: y => { const l = inYear('hebrew', y, [['roshHashanah', 'Tishri', 1], ['yomKippur', 'Tishri', 10], ['sukkot', 'Tishri', 15], ['hanukkah', 'Kislev', 25]]), rosh = l.find(x => x[1] === 'roshHashanah'); return rosh ? [...l, [rosh[0] - 163, 'passover'], [rosh[0] - 113, 'shavuot'], [rosh[0] - 193, 'purim']] : []; },
  chinese: y => inYear('chinese', y, [['chineseYear', '1', 1], ['midAutumn', '8', 15]]),
  more: y => [[day(y, 2, 14), 'valentine'], [day(y, 3, 8), 'women'], [easter(y) - 21, 'mothering'], [nth(y, 5, 0, 2), 'mothers'], [nth(y, 6, 0, 3), 'fathers'], [day(y, 10, 31), 'halloween'], [day(y, 12, 31), 'newYearsEve']],
};
export const MOVING = new Set(['eidFitr', 'eidFitr2', 'eidAdha', 'eidAdha2', 'mawlid', 'shaqq', 'islamicYear', 'ashura', 'ramadan']);          // depend on seeing the moon

/* ---------- the moon ---------- */
/** New moon (phase 0), first quarter (1), full moon (2) or last quarter (3) nearest to lunation k, as a time in days since 1970 (UTC). After Meeus, Astronomical Algorithms, chapter 49; good to a few minutes. */
export function moonTime(k0, phase) {
  const k = k0 + phase / 4, T = k / 1236.85, rad = Math.PI / 180, E = 1 - 0.002516 * T, M = (2.5534 + 29.1053567 * k) * rad, N = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * rad, F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * rad, O = (124.7746 - 1.56375588 * k) * rad, s = Math.sin, c = Math.cos; let j = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T;
  if (phase % 2 === 0) { const a = phase === 0 ? [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208] : [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]; j += a[0] * s(N) + a[1] * E * s(M) + a[2] * s(2 * N) + a[3] * s(2 * F) + a[4] * E * s(N - M) + a[5] * E * s(N + M) + a[6] * E * E * s(2 * M) - 0.00111 * s(N - 2 * F) - 0.00057 * s(N + 2 * F) + 0.00056 * E * s(2 * N + M) - 0.00042 * s(3 * N) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * N - M) - 0.00017 * s(O); }
  else { const W = 0.00306 - 0.00038 * E * c(M) + 0.00026 * c(N) - 0.00002 * c(N - M) + 0.00002 * c(N + M) + 0.00002 * c(2 * F); j += -0.62801 * s(N) + 0.17172 * E * s(M) - 0.01183 * E * s(N + M) + 0.00862 * s(2 * N) + 0.00804 * s(2 * F) + 0.00454 * E * s(N - M) + 0.00204 * E * E * s(2 * M) - 0.0018 * s(N - 2 * F) - 0.0007 * s(N + 2 * F) - 0.0004 * s(3 * N) - 0.00034 * E * s(2 * N - M) + 0.00032 * E * s(M + 2 * F) + 0.00032 * E * s(M - 2 * F) + (phase === 1 ? W : -W); }
  const year = 2000 + k / 12.3685, u = year - 2000, late = year < 2050 ? 62.92 + 0.32217 * u + 0.005589 * u * u : 93 + (year - 2050) * 0.6; return j - late / 86400 - 2440587.5;
}
/** Phases between two days: Map of day => phase. offset: hours the place is ahead of UTC on that day. */
export function moons(from, to, offset = () => 0) { const out = new Map(); for (let k = Math.floor((from - 10960) / 29.530588861) - 2; k < (to - 10960) / 29.530588861 + 2; k++) for (let p = 0; p < 4; p++) { const at = moonTime(k, p), n = Math.floor(at + offset(at) / 24); if (n >= from && n <= to) out.set(n, p); } return out; }
