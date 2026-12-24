// Cards, when they come back, practice tests, and reading cards from text and tables. No screen code here.
export const MOST = 3000;
export const LONG = 2000;                                                                     // letters in one text
const DAY = 86400000, MIN = 60000;
export const GRADES = ['again', 'hard', 'good', 'easy'];

/* ---------- days ---------- */
/** The number of the study day. A day begins at four in the morning, so late evenings still count for the same day. */
export const dayOf = (ms, zone = new Date(ms).getTimezoneOffset()) => Math.floor((ms - zone * MIN - 4 * 3600000) / DAY);
export const dayOfDate = s => Math.round(Date.parse(s + 'T00:00:00Z') / DAY);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/* ---------- decks and cards ---------- */
export const newDeck = (id, name = '', now = 0) => ({ id, name, changed: now, edited: now, exam: '', fresh: 20, mix: false, typing: false, voiceQ: '', voiceA: '', next: 1, cards: [], gone: {}, log: {}, tests: [] });
/** s: when each side comes back: [question side, answer side]. null means never seen. wrong: other choices; spot: where the right one stood among them. */
export function newCard(deck, more, now, tag = Math.random().toString(36).slice(2, 7)) { const c = { id: `${deck.next++}-${tag}`, q: '', a: '', wrong: [], spot: 0, why: '', topic: '', picQ: '', picA: '', both: false, star: false, off: false, at: now, s: [null, null], ...more }; deck.cards.push(c); return c; }
export const dropCard = (deck, id, now) => { deck.cards = deck.cards.filter(c => c.id !== id); deck.gone[id] = now; };
export const topics = deck => [...new Set(deck.cards.map(c => c.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
export const same = (a, b) => plain(a.q) === plain(b.q) && plain(a.a) === plain(b.a);
/** Adds cards from a list; cards that are there already are left alone. */
export function addCards(deck, list, now, more = {}) { const seen = new Set(deck.cards.map(c => plain(c.q) + '\n' + plain(c.a))); let added = 0, known = 0, full = 0; for (const x of list) { const k = plain(x.q) + '\n' + plain(x.a); if (seen.has(k)) { known++; continue; } if (deck.cards.length >= MOST) { full++; continue; } seen.add(k); newCard(deck, { ...more, ...x, topic: x.topic || more.topic || '' }, now); added++; } return { added, known, full }; }
export const choices = c => { const l = [...c.wrong]; l.splice(Math.min(c.spot, l.length), 0, c.a); return l; };
export const HARD = 5;                                                                       // forgotten this often: a card to look at again
export const missed = c => c.s.reduce((n, s) => n + (s?.m ?? 0), 0);
export const level = c => { const l = c.s.filter((s, i) => i === 0 || c.both); return l.every(s => !s) ? 'new' : l.some(s => !s || s.g < 21) ? 'learning' : 'known'; };

/* ---------- when a card comes back ---------- */
/** What happens to a side after an answer. With an exam, a card that would come back after it comes once more before; in the last ten days this stops, or all cards would come on the last day. s: { d: due (a day, or milliseconds while learning), g: gap in days (0 while learning), e: how fast the gap grows, k: step, b: gap after relearning, n: answers, m: times forgotten, l: last answer }. */
export function after(s, grade, now, { id = '', exam = 0, zone } = {}) {
  const today = dayOf(now, zone), o = s ? { ...s } : { d: 0, g: 0, e: 2.5, k: 0, b: 1, n: 0, m: 0, l: 0 }; o.n++; o.l = now; const step = (k, ms) => { o.g = 0; o.k = k; o.d = now + ms; return o; };
  const back = days => { let g = Math.max(1, Math.min(730, Math.round(days))); if (g > 3) g = Math.max(3, Math.round(g * (0.95 + 0.1 * hash(id + o.n)))); const left = exam - today; if (exam && left > 10 && g >= left) g = Math.max(1, Math.min(left - 1, Math.round(left * (0.5 + 0.4 * hash(id))))); o.g = g; o.d = today + g; o.k = 0; return o; };
  if (!o.g) { if (grade === 0) return step(0, MIN); if (grade === 1) return step(o.k, (o.k ? 10 : 5) * MIN); if (grade === 2 && o.k === 0) return step(1, 10 * MIN); return back(grade === 3 ? Math.max(4, o.b) : o.b); }
  if (grade === 0) { o.m++; o.e = Math.max(1.3, o.e - 0.2); o.b = Math.max(1, Math.round(o.g * 0.2)); return step(1, 10 * MIN); }
  const late = Math.max(0, today - o.d), gap = o.g, slow = gap * 1.2; o.b = 1; if (grade === 1) { o.e = Math.max(1.3, o.e - 0.15); return back(Math.max(gap + 1, slow)); } const good = Math.max(gap + 1, slow + 1, (gap + late / 2) * o.e); if (grade === 2) return back(good); o.e = Math.min(3.2, o.e + 0.15); return back(Math.max(good + 1, (gap + late) * o.e * 1.3));
}
/** Everything to do now: { learn, review, fresh } as [card, side]. */
export function queue(deck, now, zone) {
  const today = dayOf(now, zone), learn = [], review = [], fresh = [], started = deck.log[today]?.[3] ?? 0, room = Math.max(0, deck.fresh - started);
  for (const c of deck.cards) { if (c.off) continue; let used = false; const sides = c.both ? [0, 1] : [0]; for (const i of sides) { const s = c.s[i]; if (s && !s.g) { learn.push([c, i]); used = true; } } if (used) continue; for (const i of sides) { const s = c.s[i], o = c.both ? c.s[1 - i] : null; if (used || (o && dayOf(o.l, zone) === today)) continue; if (s ? s.d <= today : i === 0 || c.s[0]) { (s ? review : fresh).push([c, i]); used = true; } } }      // the two directions of a card never come on the same day
  learn.sort((a, b) => a[0].s[a[1]].d - b[0].s[b[1]].d); const order = ([c, i]) => (today - c.s[i].d + 1) / c.s[i].g; review.sort((a, b) => order(b) - order(a) || hash(a[0].id + today) - hash(b[0].id + today)); if (deck.mix) fresh.sort((a, b) => hash(a[0].id) - hash(b[0].id)); return { learn, review, fresh: fresh.slice(0, room), waiting: Math.max(0, fresh.length - room) };
}
/** The next card, or null when today is done. last: id of the card just shown. */
export function next(deck, now, last = '', zone) {
  const q = queue(deck, now, zone), ripe = q.learn.filter(([c, i]) => c.s[i].d <= now), other = l => l.find(([c]) => c.id !== last) ?? l[0]; if (ripe.length && (ripe[0][0].id !== last || ripe.length > 1 || !(q.review.length + q.fresh.length))) return other(ripe);
  const all = q.review.length + q.fresh.length; if (all) { const n = deck.log[dayOf(now, zone)]?.[0] ?? 0, part = q.fresh.length / all; return !q.review.length || (q.fresh.length && (n * part) % 1 + part >= 1) ? q.fresh[0] : q.review[0]; }
  return q.learn.length ? other(q.learn) : null;                                              // only cards that are waiting a few minutes are left: no need to wait
}
/** log: for each day [answers, known cards asked, of those remembered, new cards]. */
export function rate(deck, card, side, grade, now, zone) { const was = card.s[side], day = deck.log[dayOf(now, zone)] ??= [0, 0, 0, 0]; day[0]++; if (!was) day[3]++; else if (was.g) { day[1]++; if (grade) day[2]++; } card.s[side] = after(was, grade, now, { id: card.id + side, exam: deck.exam ? dayOfDate(deck.exam) : 0, zone }); const keep = Object.keys(deck.log); if (keep.length > 800) delete deck.log[keep.sort((a, b) => a - b)[0]]; }
/** The wait an answer would give: { min } or { days }. */
export function wait(deck, card, side, grade, now, zone) { const s = after(card.s[side], grade, now, { id: card.id + side, exam: deck.exam ? dayOfDate(deck.exam) : 0, zone }); return s.g ? { days: s.g } : { min: Math.round((s.d - now) / MIN) }; }
export function streak(deck, now, zone) { let d = dayOf(now, zone), n = 0; if (!deck.log[d]) d--; while (deck.log[d]) { n++; d--; } return n; }
export function remembered(deck, now, zone, days = 30) { const today = dayOf(now, zone); let all = 0, ok = 0; for (const [d, l] of Object.entries(deck.log)) if (d > today - days) { all += l[1]; ok += l[2]; } return all >= 5 ? Math.round(ok / all * 100) : null; }
/** Cards that come back today and on each of the next days. */
export function coming(deck, now, days = 7, zone) { const today = dayOf(now, zone), out = Array(days).fill(0); for (const c of deck.cards) if (!c.off) for (const i of c.both ? [0, 1] : [0]) { const s = c.s[i]; if (!s) continue; const k = s.g ? Math.max(0, s.d - today) : 0; if (k < days) out[k]++; } return out; }
/** New cards needed a day so that all are seen three days before the exam. */
export function pace(deck, now, zone) { if (!deck.exam) return null; const left = dayOfDate(deck.exam) - dayOf(now, zone); if (left < 1) return null; const n = deck.cards.reduce((k, c) => k + (c.off ? 0 : (c.both ? [0, 1] : [0]).filter(i => !c.s[i]).length), 0); return { left, need: Math.ceil(n / Math.max(1, left - 3)) }; }

/* ---------- comparing a typed answer ---------- */
export const plain = s => String(s).normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
const loose = s => plain(s).normalize('NFKC').replace(/[\^_]/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/−/g, '-').replace(/['"“”«»]/g, '').replace(/[.,!?;:¿¡](?!\d)|(?<!\d)[,!?;:]/g, ' ').replace(/(?<=\p{L})-(?=\p{L})/gu, ' ').replace(/\*\*|[{}]/g, '').replace(/\s+/g, ' ').trim().replace(/^(the|an?|to) (?=.)/, ''), bare = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function steps(a, b, most) { if (Math.abs(a.length - b.length) > most) return most + 1; let old = [], row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const now = [i]; for (let j = 1; j <= b.length; j++) { now[j] = Math.min(row[j] + 1, now[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], old[j - 2] + 1); } old = row; row = now; } return row[b.length]; }
/** 'right', 'near' (accents or a small slip) or 'wrong'. Several right answers are written with " / " or ";" between them; words in brackets may be left out. */
export function compare(typed, answer) {
  const x = loose(typed.slice(0, LONG)); if (!x) return 'wrong'; const list = [answer, ...answer.split(/ \/ |;/)].flatMap(a => [a, a.replace(/\([^()]*\)/g, ' ')]).map(loose).filter(Boolean); if (list.includes(x)) return 'right'; const y = bare(x); if (list.some(a => bare(a) === y)) return 'near'; if (/\d/.test(x) || x.length > 200) return 'wrong';
  return list.some(a => { const b = bare(a), most = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0; return most && !/\d/.test(b) && steps(y, b, most) <= most; }) ? 'near' : 'wrong';
}

/* ---------- practice tests ---------- */
export function shuffle(l, random = Math.random) { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
const ORDERED = /\b(above|below|neither|none of|all of|both [a-e]|[a-e] and [a-e]|[a-e] only)\b/i, number = s => { const n = /^\D{0,2}(-?\d[\d,]*(?:\.\d+)?)\D{0,6}$/.exec(s.trim()); return n ? +n[1].replace(/,/g, '') : null; };
const known = new Map(), key = s => { let k = known.get(s); if (k === undefined) { if (known.size > 9000) known.clear(); known.set(s, k = [loose(s), number(s)]); } return k; };
/** Choices for a card. When it has none of its own, answers of other cards that look alike are borrowed. */
export function options(card, deck, random = Math.random, many = 3) {
  const own = choices(card); if (card.wrong.length) return own.some(o => ORDERED.test(o)) ? own : shuffle(own, random); const seen = new Set([key(card.a)[0]]), n = key(card.a)[1], self = plain(card.q), pool = []; for (const c of shuffle(deck.cards, random)) { if (!c.a || c.wrong.length || c.id === card.id) continue; const [k, m] = key(c.a); if (seen.has(k) || (c.q.length === card.q.length && plain(c.q) === self)) continue; seen.add(k); pool.push([c.a, (c.topic === card.topic ? 0 : 3) + (n !== null ? (m === null ? 50 : Math.min(9, Math.abs(m - n) / (Math.abs(n) * 0.2 + 1))) : (m === null ? 0 : 50) + Math.min(9, Math.abs(c.a.length - card.a.length) / (card.a.length * 0.5 + 2)))]); }
  pool.sort((a, b) => a[1] - b[1]); return shuffle([card.a, ...shuffle(pool.slice(0, many * 2), random).slice(0, many).map(p => p[0])], random);
}
/** style: 'choose', 'type' or 'both'. only: '', 'hard' or 'star'. Cards with their own choices are always chosen from. */
export function makeTest(deck, { count = 20, topic = '', style = 'choose', only = '' }, random = Math.random) {
  const list = shuffle(testable(deck, topic, only), random).slice(0, count); return list.map((c, i) => { const type = !c.wrong.length && (style === 'type' || (style === 'both' && i % 2 === 1)), o = type ? [] : options(c, deck, random); return { id: c.id, q: c.q, a: c.a, why: c.why, topic: c.topic, picQ: c.picQ, picA: c.picA, options: o.length > 1 ? o : [], answer: '', flag: false, fixed: null }; });
}
export const testable = (deck, topic = '', only = '') => deck.cards.filter(c => !c.off && (!topic || c.topic === topic) && (only !== 'hard' || missed(c) > 0) && (only !== 'star' || c.star) && (c.a || c.wrong.length));
export const isRight = x => x.fixed ?? (x.options.length ? x.answer === x.a : x.answer.trim() !== '' && compare(x.answer, x.a) !== 'wrong');
export function mark(items) { const by = new Map(); let right = 0, blank = 0; for (const x of items) { const ok = isRight(x), t = by.get(x.topic) ?? [0, 0]; t[1]++; if (ok) { right++; t[0]++; } if (!x.answer.trim()) blank++; by.set(x.topic, t); } return { right, blank, total: items.length, percent: items.length ? Math.round(right / items.length * 100) : 0, topics: [...by].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]) }; }

/* ---------- reading cards ---------- */
const tidy = s => String(s ?? '').replace(/\u00a0/g, ' ').trim().slice(0, LONG), unhtml = s => (/<\/?(br|div|b|i|u|p|span|img|sub|sup|li|ul|font)\b[^<>]*>/i.test(s) ? s.replace(/<sub>([^<]*)<\/sub>/gi, '_{$1}').replace(/<sup>([^<]*)<\/sup>/gi, '^{$1}').replace(/<(br|\/div|\/p|\/li)\b[^<>]*>/gi, '\n').replace(/<[^<>]*>/g, '') : s).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const HEADS = [['q', /^(questions?|front|term|words?|card|prompt)\b/i], ['right', /^(correct|right|key|answer (key|letter|option)|ans\.?$)/i], ['a', /^(answers?|back|definition|meaning|translation|response)\b/i], ['why', /^(explanation|explain|why|reason|notes?|solution|comment)\b/i], ['topic', /^(topic|tags?|chapter|unit|subject|section|category|lesson)\b/i], ['option', /^((option|choice|wrong)\b.*|[a-f])$/i]];
const letter = s => { const m = /^\(?(?:option\s+)?([a-h])\)?[.)]?$/i.exec(s.trim()); return m ? m[1].toUpperCase().charCodeAt(0) - 65 : -1; };
/** Makes a question with choices, when the right one can be found. */
function chosen(q, list, right, more) { const o = list.map(tidy).filter(Boolean); let i = letter(right); if (i < 0 || i >= list.length || !tidy(list[i])) { i = o.findIndex(x => plain(x) === plain(right)); if (i < 0) return null; } else i = o.indexOf(tidy(list[i])); const a = o[i]; return { q: tidy(q), a, wrong: o.filter((x, k) => k !== i && plain(x) !== plain(a)).slice(0, 7), spot: i, ...more }; }
/** rows: a table. Returns { cards, bad: rows that could not be used }. */
export function readTable(rows) {
  const t = rows.map(r => r.map(c => tidy(unhtml(String(c ?? ''))))).filter(r => r.some(Boolean)), cards = [], bad = []; if (!t.length) return { cards, bad }; const at = t[0].map(h => HEADS.find(x => x[1].test(h))?.[0] ?? ''), headed = at.includes('q') && (at.includes('a') || at.includes('right')) && t[0].every(h => h.length < 40), col = k => at.indexOf(k), get = (r, k) => (col(k) < 0 ? '' : r[col(k)] ?? '');
  for (const [i, r] of t.entries()) {
    if (headed) { if (!i) continue; const more = { why: get(r, 'why'), topic: get(r, 'topic').slice(0, 60) }, q = get(r, 'q'), list = r.filter((_, k) => at[k] === 'option'), given = get(r, 'right') || get(r, 'a'), c = !q || !given ? null : list.some(Boolean) ? chosen(q, list, given, more) ?? (letter(given) < 0 ? { q, a: given, wrong: list.filter(Boolean).slice(0, 7), spot: 0, ...more } : null) : { q, a: given, ...more }; if (c) cards.push(c); else bad.push(i + 1); continue; }
    const last = r.findLastIndex(Boolean), k = last >= 3 ? letter(r[last]) : -1; if (k >= 0 && k < last - 1) { const c = chosen(r[0], r.slice(1, last), r[last], {}); if (c?.q) { cards.push(c); continue; } } if (r[0] && r[1]) cards.push({ q: r[0], a: r[1], why: r[2] ?? '' }); else bad.push(i + 1);
  }
  return { cards, bad };
}
const OPTION = /^\s*(\*?)\s*\(?([A-Ha-h])\s*[.):]\s*(.+)$/, ASK = /^\s*(?:q(?:uestion)?\s*)?(\d{1,4})\s*[.):]\s*(.*)$/i, ANSWER = /^\s*(?:the\s+)?(?:correct\s+|right\s+)?(?:answer|ans)(?:\s+is)?\s*[:.=\-–]?\s*(.+)$/i, WHY = /^\s*(?:explanation|reason|why|solution)\s*[:.\-–]\s*(.*)$/i, KEY = /^\s*(?:answers?(?:\s+key)?|key|correct answers|solutions)\s*[:.]?\s*$/i, PAIRS = /(\d{1,4})\s*[.):\-=]?\s*\(?([A-Ha-h])\b\)?/g;
/** Several choices written on one line: "A. red  B. blue  C. green". */
function inline(line) { const out = []; let rest = line, want = null; for (;;) { const m = OPTION.exec(rest); if (!m) break; const code = m[2].charCodeAt(0); if (want !== null && code !== want) break; want = code + 1; const next = String.fromCharCode(want), cut = new RegExp(`\\s\\*?\\(?${next}\\s*[.)]\\s*\\S`).exec(m[3]); if (!cut) { out.push([m[1], m[2], m[3]]); break; } out.push([m[1], m[2], m[3].slice(0, cut.index)]); rest = m[3].slice(cut.index); } return out; }
/** Past questions: numbered, with choices A to D, and the answer below each one or in a list at the end. */
export function readQuiz(text) {
  const items = []; let x = null, inWhy = false, key = false; const begin = (n, q) => { x = { n, q: [q].filter(Boolean), o: [], right: '', why: '' }; items.push(x); inWhy = false; };
  for (const line of text.split('\n')) {
    if (!line.trim()) { inWhy = false; continue; } if (KEY.test(line)) { key = true; continue; } const pairs = [...line.matchAll(PAIRS)], packed = /^\s*(?:answers?(?:\s+key)?|key)\s*[:.\-]?\s*\d/i.test(line); if ((packed && pairs.length) || (key && pairs.length)) { for (const p of pairs) { const it = items.find(i => i.n === +p[1] && !i.right); if (it) it.right = p[2]; } continue; }
    const o = OPTION.test(line) && x ? inline(line) : []; if (o.length && !x.right && (x.o.length || /^a$/i.test(o[0][1]))) { for (let [star, , s] of o) { const end = /\s*(\*|\(correct\)|✓|✔)\s*$/i.exec(s); if (end) s = s.slice(0, end.index); x.o.push(s.trim()); if (star || end) x.right = String.fromCharCode(64 + x.o.length); } continue; }
    const w = WHY.exec(line); if (w && x) { x.why = w[1]; inWhy = true; continue; } const a = ANSWER.exec(line); if (a && x && !x.right) { x.right = a[1].replace(/^\(?([A-Ha-h])[.):]\s+.+$/, '$1').trim(); continue; }
    const q = ASK.exec(line); if (q && (!x || x.o.length || x.right || +q[1] === (x.n ?? 0) + 1)) { begin(+q[1], q[2]); continue; } if (inWhy) { x.why += '\n' + line.trim(); continue; } if (!x || x.o.length || x.right) begin(null, line.trim()); else x.q.push(line.trim());
  }
  const cards = [], bad = []; for (const [i, it] of items.entries()) { const q = it.q.join('\n'), why = tidy(it.why), c = q && it.right ? (it.o.length > 1 ? chosen(q, it.o, it.right, { why }) : it.o.length ? null : { q: tidy(q), a: tidy(it.right), why }) : null; if (c) cards.push(c); else if (it.o.length || it.right || it.n) bad.push(it.n ?? i + 1); } return { cards, bad };
}
function readPairs(text) { const cards = []; let c = null, part = ''; for (const l of text.split('\n')) { const q = /^\s*Q(?:uestion)?\s*\d*\s*[:.]\s*(.*)$/i.exec(l), a = /^\s*A(?:nswer|ns)?\s*[:.]\s*(.*)$/i.exec(l); if (q) { cards.push(c = { q: q[1], a: '' }); part = 'q'; } else if (a && c) { c.a = a[1]; part = 'a'; } else if (c && l.trim()) c[part] += '\n' + l.trim(); } const good = cards.map(x => ({ q: tidy(x.q), a: tidy(x.a) })); return { cards: good.filter(x => x.q && x.a), bad: good.flatMap((x, i) => (x.q && x.a ? [] : [i + 1])) }; }
/** Finds out by itself how the cards are written. csv: reads a table with commas. */
export function readCards(text, csv) {
  const s = text.slice(0, 4e6).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/[^\S\n\t]{9,}/g, '        ').replace(/\t{30,}/g, '\t').split('\n').map(l => l.slice(0, 9000)).join('\n'), lines = s.split('\n').filter(l => l.trim()), some = r => lines.filter(l => r.test(l)).length; if (!lines.length) return { cards: [], bad: [] };
  if (some(/^\s*Q(uestion)?\s*\d*\s*[:.]\s*\S/i) && some(/^\s*A(nswer|ns)?\s*[:.]\s*\S/i) && !some(/^\s*\(?B\s*[.)]/i)) return readPairs(s); if (some(/^\s*\*?\s*\(?A\s*[.)]/i) && some(/(^|\s)\*?\(?B\s*[.)]/i)) return readQuiz(s); if (some(ASK) && some(/^\s*(correct\s+)?(answer|ans)\s*[:.=]/i)) return readQuiz(s);
  const body = lines.filter(l => !/^#(separator|html|tags|columns|notetype|deck|guid)\b/i.test(l)).join('\n'); if (body.includes('\t')) return readTable(csv('sep=\t\n' + body)); const rows = body.split('\n'), most = r => rows.filter(l => r.test(l)).length >= rows.length * 0.6;
  if (/^\s*"?(question|front|term|word)s?"?\s*[,;]/i.test(rows[0])) return readTable(csv(`sep=${rows[0].includes(';') ? ';' : ','}\n${body}`)); for (const r of [/ = /, / [-–—] /, /;/, /: /, /,/]) if (most(r)) { const cards = [], bad = []; rows.forEach((l, i) => { const m = r.exec(l), q = m && tidy(l.slice(0, m.index)), a = m && tidy(l.slice(m.index + m[0].length)); if (q && a) cards.push({ q, a }); else bad.push(i + 1); }); return { cards, bad }; }
  return { cards: [], bad: rows.map((_, i) => i + 1) };
}
export const toRows = (cards, w) => { const n = Math.max(0, ...cards.map(c => c.wrong.length)); const letters = Array.from({ length: n ? n + 1 : 0 }, (_, i) => String.fromCharCode(65 + i)); return [[w.question, w.answer, ...letters.map(l => `${w.option} ${l}`), w.why, w.topic], ...cards.map(c => { const o = c.wrong.length ? choices(c) : []; return [c.q, c.a, ...letters.map((_, i) => o[i] ?? ''), c.why, c.topic]; })]; };

/* ---------- saved decks ---------- */
const text = (v, n = LONG) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d), id = v => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : '');
const side = s => (s && typeof s === 'object' && Number.isFinite(s.d) && Number.isFinite(s.l) ? { d: s.d, g: num(s.g, 0, 1000, 0), e: num(s.e, 1.3, 3.2, 2.5), k: num(s.k, 0, 1, 0), b: num(s.b, 1, 1000, 1), n: num(s.n, 0, 1e6, 1), m: num(s.m, 0, 1e6, 0), l: s.l } : null);
export function clean(d) {
  if (!d || typeof d !== 'object' || !id(d.id)) return null; const o = newDeck(d.id, text(d.name, 120)); Object.assign(o, { changed: num(d.changed, 0, 1e14, 0), edited: num(d.edited, 0, 1e14, 0), exam: /^\d{4}-\d\d-\d\d$/.test(d.exam) && Number.isFinite(dayOfDate(d.exam)) ? d.exam : '', fresh: num(Math.round(d.fresh), 0, 999, 20), mix: !!d.mix, typing: !!d.typing, voiceQ: text(d.voiceQ, 20), voiceA: text(d.voiceA, 20) }); const seen = new Set();
  for (const c of Array.isArray(d.cards) ? d.cards : []) { if (!c || !id(c.id) || seen.has(c.id) || o.cards.length >= MOST) continue; seen.add(c.id); const wrong = (Array.isArray(c.wrong) ? c.wrong : []).map(x => text(x)).filter(Boolean).slice(0, 7); o.cards.push({ id: c.id, q: text(c.q), a: text(c.a), wrong, spot: num(c.spot, 0, wrong.length, 0), why: text(c.why), topic: text(c.topic, 60), picQ: id(c.picQ), picA: id(c.picA), both: !!c.both, star: !!c.star, off: !!c.off, at: num(c.at, 0, 1e14, 0), s: [side(c.s?.[0]), side(c.s?.[1])] }); }
  for (const [k, v] of Object.entries(d.gone ?? {})) if (id(k) && Number.isFinite(v) && !seen.has(k)) o.gone[k] = v; for (const [k, v] of Object.entries(d.log ?? {})) if (/^\d{1,6}$/.test(k) && Array.isArray(v)) o.log[k] = [0, 1, 2, 3].map(i => num(v[i], 0, 1e6, 0)); o.tests = (Array.isArray(d.tests) ? d.tests : []).filter(x => x && Number.isFinite(x.at) && x.total > 0).slice(-50).map(x => ({ at: x.at, right: num(x.right, 0, x.total, 0), total: x.total, secs: num(x.secs, 0, 1e6, 0) })); o.next = Math.max(num(d.next, 1, 1e9, 1), ...o.cards.map(c => (parseInt(c.id, 10) || 0) + 1)); return o;
}
/** Two copies of one deck, for example from two devices: later changes and later answers win, card by card. */
export function join(a, b) {
  const [old, late] = a.edited > b.edited ? [b, a] : [a, b], o = { ...structuredClone(late), changed: Math.max(a.changed, b.changed), next: Math.max(a.next, b.next), gone: { ...a.gone } }; for (const [k, v] of Object.entries(b.gone)) o.gone[k] = Math.max(v, o.gone[k] ?? 0); const map = new Map(old.cards.map(c => [c.id, c])), all = [...late.cards, ...old.cards.filter(c => !late.cards.some(x => x.id === c.id))]; o.cards = [];
  for (const c of all) { const x = map.get(c.id), y = x && x !== c ? x : c; if ((o.gone[c.id] ?? -1) >= Math.max(c.at, y.at)) continue; delete o.gone[c.id]; const win = structuredClone(y.at > c.at ? y : c); win.s = [0, 1].map(i => structuredClone((y.s[i]?.l ?? -1) > (c.s[i]?.l ?? -1) ? y.s[i] : c.s[i])); if (o.cards.length < MOST) o.cards.push(win); }
  o.log = structuredClone(a.log); for (const [k, v] of Object.entries(b.log)) o.log[k] = o.log[k] ? o.log[k].map((n, i) => Math.max(n, v[i])) : [...v]; o.tests = [...new Map([...a.tests, ...b.tests].map(x => [x.at, x])).values()].sort((x, y) => x.at - y.at).slice(-50); return o;
}
/** A copy to give to others: without your progress. */
export const share = d => ({ ...structuredClone(d), log: {}, tests: [], cards: d.cards.map(c => ({ ...structuredClone(c), s: [null, null], star: false, off: false })) });
export function readBackup(x) { if (x?.app !== 'flashcards' || !Array.isArray(x.decks)) return null; const pictures = {}; for (const [k, v] of Object.entries(x.pictures ?? {})) if (id(k) && typeof v === 'string' && v.length < 3e6 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v)) pictures[k] = v; return { decks: x.decks.map(clean).filter(Boolean), pictures }; }

/* ---------- small signs in a text ---------- */
/** Splits "H_2O is **water**, 10^{-3}" into [{ s, k }], k: '', 'sub', 'sup' or 'b'. */
export function pieces(s) { const out = [], r = /\*\*([^*\n]+)\*\*|\^(?:\{([^{}\n]{1,40})\}|([+-]?\d+|[+-]|[a-zA-Z](?![a-zA-Z])))|(?<=[\p{L}\p{N})\]}])_(?:\{([^{}\n]{1,40})\}|(\d+)(?![\w]*_))/gu; let i = 0; for (const m of s.matchAll(r)) { if (m.index > i) out.push({ s: s.slice(i, m.index), k: '' }); const [k, v] = m[1] ? ['b', m[1]] : m[2] ?? m[3] ? ['sup', m[2] ?? m[3]] : ['sub', m[4] ?? m[5]]; out.push({ s: v, k }); i = m.index + m[0].length; } if (i < s.length) out.push({ s: s.slice(i), k: '' }); return out; }
const UP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ' }, DOWN = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋' };
/** The same in ordinary letters, for paper and for reading aloud. */
export const flat = s => pieces(s).map(p => { const t = p.k === 'sup' ? UP : p.k === 'sub' ? DOWN : null; return !t ? p.s : [...p.s].every(c => t[c]) ? [...p.s].map(c => t[c]).join('') : (p.k === 'sup' ? '^' : '_') + p.s; }).join('');
