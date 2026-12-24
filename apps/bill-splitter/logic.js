// Splitting and settling rules. No browser features, so it can be tested in Node. Money is counted in whole small units (cents, kobo), so nothing is lost to rounding.
export const CURRENCIES = 'NGN USD EUR GBP AED ARS AUD BDT BRL BWP CAD CDF CHF CLP CNY COP CRC CZK DKK DOP DZD EGP ETB GEL GHS GMD GTQ HKD HUF IDR ILS INR IQD ISK JMD JOD JPY KES KRW KWD KZT LKR LRD MAD MMK MUR MWK MXN MYR MZN NAD NOK NPR NZD OMR PEN PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SEK SGD SLE THB TND TRY TTD TWD TZS UAH UGX UYU UZS VND XAF XOF ZAR ZMW'.split(' ');
/** Reads what people type: "1,200.50", "1.200,50", "1 200", "₦500". Returns ten-thousandths as a BigInt, or null. */
export function readNumber(v) {
  let s = String(v ?? '').replace(/[^\d.,\-−]/g, '').replace(/−/g, '-'); if (!/\d/.test(s) || /[a-z]{4}/i.test(String(v))) return null;
  const minus = s.startsWith('-'); s = s.replace(/-/g, ''); const dot = s.lastIndexOf('.'), comma = s.lastIndexOf(','); let mark = -1;
  if (dot >= 0 && comma >= 0) mark = Math.max(dot, comma); else if (dot >= 0) mark = s.indexOf('.') === dot ? dot : -1; else if (comma >= 0) mark = s.indexOf(',') === comma && !/^[1-9]\d{0,2},\d{3}$/.test(s) ? comma : -1;
  const whole = (mark < 0 ? s : s.slice(0, mark)).replace(/\D/g, '') || '0', part = mark < 0 ? '' : s.slice(mark + 1).replace(/\D/g, ''); if (whole.length > 13) return null;
  let n = BigInt(whole) * 10000n + BigInt((part + '0000').slice(0, 4)); if (part[4] >= '5') n += 1n; return minus ? -n : n;
}
/** a / b, rounded to the nearest whole number, halves away from zero. */
export function over(a, b) { const neg = a < 0n !== b < 0n; a = a < 0n ? -a : a; b = b < 0n ? -b : b; const r = (2n * a + b) / (2n * b); return neg ? -r : r; }

export function decimals(currency) { try { return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits; } catch { return 2; } }
/** Money in small units (cents, kobo) as text, such as ₦1,200.50. */
export function money(n, currency, locale) {
  const d = decimals(currency), neg = n < 0n, s = String(neg ? -n : n).padStart(d + 1, '0'), exact = d ? s.slice(0, -d) + '.' + s.slice(-d) : s; let out;
  try { out = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', numberingSystem: 'latn', minimumFractionDigits: d, maximumFractionDigits: d }).format(neg ? '-' + exact : exact); } catch { out = `${currency} ${neg ? '-' : ''}${exact}`; }
  return out.replace(/[\u202f\u00a0]/g, ' ');
}
export const tidy = (v, comma) => { const s = v.trim(); return !comma ? v : /^[1-9]\d{0,2}\.\d{3}$/.test(s) ? s.replace('.', '') : /^\d{1,3},\d{3}$/.test(s) ? s.replace(',', '.') : v; };
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dateText(s, locale) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); return m ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn', calendar: 'gregory' }).format(new Date(Date.UTC(+m[1], m[2] - 1, +m[3]))) : ''; }

export const MODES = ['equal', 'shares', 'percent', 'exact', 'items'];
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const units = (v, currency) => { const n = readNumber(v); return n === null ? null : over(n * 10n ** BigInt(decimals(currency)), 10000n); };
/** An exchange rate as an exact fraction [top, bottom], or null. Keeps up to 12 decimals: 1 NGN can be 0.00065 USD. */
export function readRate(v) {
  const s = String(v ?? '').replace(/[\s\u00a0\u202f']/g, ''); if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null; const dot = s.lastIndexOf('.'), comma = s.lastIndexOf(','); let mark = -1;
  if (dot >= 0 && comma >= 0) mark = Math.max(dot, comma); else if (dot >= 0) mark = s.indexOf('.') === dot ? dot : -1; else if (comma >= 0) mark = s.indexOf(',') === comma && !/^[1-9]\d{0,2},\d{3}$/.test(s) ? comma : -1;
  const whole = (mark < 0 ? s : s.slice(0, mark)).replace(/\D/g, ''), part = mark < 0 ? '' : s.slice(mark + 1).replace(/\D/g, '').slice(0, 12); if (whole.length > 13) return null; const top = BigInt(whole + part || '0'); return top > 0n ? [top, 10n ** BigInt(part.length)] : null;
}
/** Value of one unit of `currency` in the group's own currency, as a fraction, or null when it is not known. */
export function rateOf(group, currency) { if (currency === group.home) return [1n, 1n]; const r = group.rates.find(x => x.c === currency), f = r && readRate(r.r); return f ? (r.flip ? [f[1], f[0]] : f) : null; }
const toHome = (n, group, currency) => { const r = rateOf(group, currency); return r && over(n * r[0] * 10n ** BigInt(decimals(group.home)), r[1] * 10n ** BigInt(decimals(currency))); };
/** Makes another currency the group's own one and works out the rates again. */
export function changeHome(group, home) {
  const old = group.home; if (home === old) return; const base = rateOf(group, home), was = group.rates.find(x => x.c === home), rates = [];
  for (const x of group.rates) { if (x.c === home) continue; const f = rateOf(group, x.c), v = f && base ? Number(f[0] * base[1]) / Number(f[1] * base[0]) : 0; if (!v) { rates.push({ c: x.c, r: '', flip: false }); continue; } const flip = v < 1; rates.push({ c: x.c, r: String(+(flip ? 1 / v : v).toFixed(12 - Math.min(12, Math.max(0, Math.ceil(Math.log10(flip ? 1 / v : v)))))), flip }); }
  if (group.entries.some(e => e.currency === old) || was?.r) rates.push({ c: old, r: was?.r ?? '', flip: !was?.flip }); group.home = home; group.rates = rates;
}
/** Currencies used by expenses, besides the group's own. */
export const foreign = group => [...new Set(group.entries.map(e => e.currency))].filter(c => c !== group.home).sort();

/** Shares a whole number out by weight. Left-over cents go to the largest remainders; ties are broken by `seed`, so that it is not always the same person. */
export function split(total, weights, seed = 0) {
  const all = weights.reduce((a, b) => a + b, 0n); if (all <= 0n) return weights.map(() => 0n); const neg = total < 0n, n = neg ? -total : total, out = weights.map(w => n * w / all), rest = weights.map(w => n * w % all); let left = Number(n - out.reduce((a, b) => a + b, 0n));
  const turn = i => (i + weights.length - seed % weights.length) % weights.length; const order = weights.map((_, i) => i).sort((a, b) => (rest[a] === rest[b] ? turn(a) - turn(b) : rest[a] > rest[b] ? -1 : 1)); for (const i of order) { if (left <= 0) break; if (rest[i] > 0n) { out[i]++; left--; } } return neg ? out.map(x => -x) : out;
}
const seedOf = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, sum = a => a.reduce((x, y) => x + y, 0n);

/** Works out one entry. Returns { error, ... } when something is missing, or { total, home, paid: Map, owed: Map } with money in the group's currency.
 *  `due` is the full amount with tip, in the entry's own currency; `gap` is what is still to be shared out. */
export function work(e, group) {
  const amount = units(e.amount, e.currency), out = { due: null, gap: null, extra: null }, no = (error, more) => Object.assign(out, { error }, more); if (amount === null || amount <= 0n) return no('amount');
  const tip = e.kind === 'pay' || !e.tip.trim() ? 0n : readNumber(e.tip); if (tip === null || tip < 0n || tip > 10000000n) return no('tip'); const due = out.due = amount + over(amount * tip, 1000000n), ids = group.people.map(p => p.id), seed = seedOf(e.id);
  if (e.kind === 'pay') { const from = e.payers[0]?.p; if (!ids.includes(from) || !ids.includes(e.to)) return no('payer'); if (from === e.to) return no('same'); const home = toHome(due, group, e.currency); return home === null ? no('rate') : Object.assign(out, { home, paid: new Map([[from, home]]), owed: new Map([[e.to, home]]) }); }
  const read = list => { const m = []; for (const x of list) { if (!x.v.trim()) continue; const n = units(x.v, e.currency); if (n === null || n < 0n) return null; if (n) m.push([x.p, n]); } return m; };
  let payers; if (!e.payers.length) return no('payer'); if (!e.several) payers = [[e.payers[0].p, 1n]]; else { payers = read(e.payers); if (!payers) return no('number'); const gap = due - sum(payers.map(x => x[1])); if (gap) return no('payersSum', { gap }); }
  let parts; if (e.mode === 'equal') parts = e.who.map(p => [p, 1n]);
  else if (e.mode === 'exact') { parts = read(e.vals); if (!parts) return no('number'); const gap = due - sum(parts.map(x => x[1])); if (gap) return no('exactSum', { gap }); }
  else if (e.mode === 'items') {
    const m = new Map(); let used = 0n; for (const [k, x] of e.items.entries()) { if (!x.what.trim() && !x.price.trim()) continue; const n = units(x.price, e.currency); if (n === null || n < 0n) return no('itemPrice', { n: k + 1 }); if (!x.who.length) return no('itemWho', { n: k + 1 }); used += n; split(n, x.who.map(() => 1n), seed + k).forEach((v, i) => m.set(x.who[i], (m.get(x.who[i]) ?? 0n) + v)); }
    parts = [...m]; if (!used) return no('itemsNone'); out.extra = due - used;
  } else { parts = []; for (const x of e.vals) { if (!x.v.trim()) continue; const n = readNumber(x.v); if (n === null || n < 0n) return no('number'); if (n) parts.push([x.p, n]); } if (e.mode === 'percent') { const gap = 1000000n - sum(parts.map(x => x[1])); if (gap) return no('percentSum', { gap }); } }
  if (!parts.length) return no('who'); const order = l => l.sort((a, b) => ids.indexOf(a[0]) - ids.indexOf(b[0])); order(parts); const own = split(due, parts.map(x => x[1]), seed); out.own = new Map(parts.map((x, i) => [x[0], own[i]]));
  const home = toHome(due, group, e.currency); if (home === null) return no('rate'); const put = l => { const s = split(home, l.map(x => x[1]), seed); return new Map(l.map((x, i) => [x[0], s[i]])); }; return Object.assign(out, { home, paid: put(order(payers)), owed: put(parts) });
}

/** Everyone's totals: { people: [{ id, name, paid, share, sent, got, balance }], spent, wrong: entries that could not be counted }. A balance above zero means money to get back. */
export function balances(group) {
  const m = new Map(group.people.map(p => [p.id, { ...p, paid: 0n, share: 0n, sent: 0n, got: 0n, balance: 0n }])), wrong = []; let spent = 0n;
  for (const e of group.entries) { const r = work(e, group); if (r.error) { wrong.push({ entry: e, error: r.error }); continue; } const pay = e.kind === 'pay'; if (!pay) spent += r.home; for (const [p, n] of r.paid) { const x = m.get(p); x[pay ? 'sent' : 'paid'] += n; x.balance += n; } for (const [p, n] of r.owed) { const x = m.get(p); x[pay ? 'got' : 'share'] += n; x.balance -= n; } }
  return { people: [...m.values()], spent, wrong };
}

export const EXACT = 16;
/** The payments that settle everything: [{ from, to, n }]. With up to 16 open balances the number of payments is the smallest possible: people are first divided into as many groups as possible that come out even among themselves. */
export function settle(list) {
  const open = list.filter(p => p.balance !== 0n).map(p => ({ id: p.id, n: p.balance })), pays = [], big = open.some(p => p.n > 10n ** 14n || p.n < -(10n ** 14n));
  const close = g => { const up = g.filter(p => p.n > 0n).map(p => ({ ...p })), down = g.filter(p => p.n < 0n).map(p => ({ id: p.id, n: -p.n })), top = l => l.reduce((a, b) => (b.n > a.n ? b : a), l[0]); while (up.some(p => p.n) && down.some(p => p.n)) { const a = top(down), b = up.find(p => p.n === a.n) ?? top(up), n = a.n < b.n ? a.n : b.n; pays.push({ from: a.id, to: b.id, n }); a.n -= n; b.n -= n; } };
  if (open.length > EXACT || big) { const rest = [...open]; for (const p of open) { const i = rest.indexOf(p), j = i < 0 ? -1 : rest.findIndex(q => q.n === -p.n); if (j >= 0) { close([p, rest[j]]); rest.splice(Math.max(i, j), 1); rest.splice(Math.min(i, j), 1); } } close(rest); return { pays, fewest: false }; }
  const k = open.length, all = 1 << k, v = open.map(p => Number(p.n)), total = new Float64Array(all), best = new Uint8Array(all); for (let m = 1; m < all; m++) { const low = 31 - Math.clz32(m & -m); total[m] = total[m & (m - 1)] + v[low]; let b = 0; for (let i = 0; i < k; i++) if (m >> i & 1) b = Math.max(b, best[m ^ 1 << i]); best[m] = b + (total[m] === 0 ? 1 : 0); }
  let m = all - 1, group = []; while (m) { if (total[m] === 0 && group.length) { close(group); group = []; } const want = best[m] - (total[m] === 0 ? 1 : 0); let i = 0; while (!(m >> i & 1) || best[m ^ 1 << i] !== want) i++; group.push(open[i]); m ^= 1 << i; } if (group.length) close(group); return { pays, fewest: true };
}

/* ---------- groups ---------- */
export const newGroup = home => ({ id: newId(), name: '', home, rates: [], people: [], entries: [], changed: Date.now() });
export function newEntry(group, kind = 'spend') { const last = group.entries.filter(e => e.kind === 'spend').at(-1), p = group.people.some(x => x.id === last?.payers[0]?.p) ? last.payers[0].p : group.people[0]?.id; return { id: newId(), kind, what: '', amount: '', tip: '', currency: kind === 'spend' && last ? last.currency : group.home, date: today(), payers: p ? [{ p, v: '' }] : [], several: false, mode: 'equal', who: group.people.map(x => x.id), vals: [], items: [], to: group.people.find(x => x.id !== p)?.id ?? '' }; }
/** Entries in which someone takes part. */
export const usedIn = (group, id) => group.entries.filter(e => (e.kind === 'pay' ? e.payers[0]?.p === id || e.to === id : e.payers.some(x => x.p === id && (!e.several || x.v.trim())) || (e.mode === 'equal' ? e.who.includes(id) : e.mode === 'items' ? e.items.some(i => i.who.includes(id)) : e.vals.some(x => x.p === id && x.v.trim())))).length;
/** Splits typed or pasted names: "Ada, Bola" or one per line. */
export const names = s => [...new Set(String(s).split(/[,;\n\t]+/).map(x => x.trim().slice(0, 40)).filter(Boolean))];

const ID = /^[a-z0-9]{1,30}$/, str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), list = (v, n) => (Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === 'object') : []), realDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); if (!m) return false; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3]; };
/** Checks a group that comes from storage or a file. Returns null when it is not one. */
export function clean(g) {
  if (!g || typeof g !== 'object' || !ID.test(g.id) || !Array.isArray(g.people)) return null; const home = CURRENCIES.includes(g.home) ? g.home : 'USD', seen = new Set(), people = list(g.people, 200).filter(p => ID.test(p.id) && !seen.has(p.id) && seen.add(p.id)).map(p => ({ id: p.id, name: str(p.name, 40) })), ok = new Set(people.map(p => p.id)), ids = v => [...new Set((Array.isArray(v) ? v : []).filter(x => ok.has(x)))], vals = v => { const had = new Set(); return list(v, 200).filter(x => ok.has(x.p) && !had.has(x.p) && had.add(x.p)).map(x => ({ p: x.p, v: str(x.v, 24) })); }, once = new Set(), cs = new Set();
  return { id: g.id, name: str(g.name, 80), home, people, changed: Number.isFinite(g.changed) ? g.changed : 0, rates: list(g.rates, 100).filter(r => CURRENCIES.includes(r.c) && r.c !== home && !cs.has(r.c) && cs.add(r.c)).map(r => ({ c: r.c, r: str(r.r, 24), flip: r.flip === true })),
    entries: list(g.entries, 5000).filter(e => ID.test(e.id) && !once.has(e.id) && once.add(e.id)).map(e => { const payers = vals(e.payers), several = e.several === true && e.kind !== 'pay'; return { id: e.id, kind: e.kind === 'pay' ? 'pay' : 'spend', what: str(e.what, 120), amount: str(e.amount, 24), tip: str(e.tip, 12), currency: CURRENCIES.includes(e.currency) ? e.currency : home, date: realDate(e.date) ? e.date : '', payers: several ? payers : payers.slice(0, 1), several, mode: MODES.includes(e.mode) ? e.mode : 'equal', who: ids(e.who), vals: vals(e.vals), items: list(e.items, 200).map(i => ({ what: str(i.what, 80), price: str(i.price, 24), who: ids(i.who) })), to: ok.has(e.to) ? e.to : '' }; }) };
}
export const readBackup = data => { if (data?.app !== 'bill-splitter' || !Array.isArray(data.groups)) return null; const l = data.groups.map(clean).filter(Boolean); return l.length ? l : null; };
export const byDate = entries => entries.map((e, i) => [e, i]).sort((a, b) => (a[0].date === b[0].date ? b[1] - a[1] : a[0].date < b[0].date ? 1 : -1)).map(x => x[0]);
export const fileName = (s, or) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 60) || or;

/** The result as plain text, ready for a chat. say(key, values) gives the words. */
export function asText(group, say, locale) {
  const b = balances(group), { pays } = settle(b.people), m = n => money(n, group.home, locale), who = id => group.people.find(p => p.id === id)?.name ?? '', out = [group.name.trim() || say('group'), say('textTotal', { n: m(b.spent) }), ''];
  for (const p of b.people) out.push(say('textPerson', { n: p.name, paid: m(p.paid), share: m(p.share) })); out.push('', pays.length ? say('textSettle') : say('even')); for (const x of pays) out.push(say('textPay', { a: who(x.from), b: who(x.to), n: m(x.n) })); if (b.wrong.length) out.push('', say('wrong', { n: b.wrong.length })); return out.join('\n');
}
/** Every expense and each person's share, for a spreadsheet. */
export function toCsv(group, say) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s; }, d = decimals(group.home), num = n => { const s = String(n < 0n ? -n : n).padStart(d + 1, '0'); return (n < 0n ? '-' : '') + (d ? s.slice(0, -d) + '.' + s.slice(-d) : s); }, who = id => group.people.find(p => p.id === id)?.name ?? '';
  const own = (n, c) => { const k = decimals(c), s = String(n).padStart(k + 1, '0'); return k ? s.slice(0, -k) + '.' + s.slice(-k) : s; }, out = [[say('date'), say('what'), say('amount'), say('currency'), group.home, say('paidBy'), ...group.people.map(p => p.name)]];
  for (const e of byDate(group.entries).reverse()) { const r = work(e, group), what = e.kind === 'pay' ? say('payTo', { n: who(e.to) }) : e.what || say('untitled'); out.push(r.error ? [e.date, what, e.amount, e.currency, say('notCounted')] : [e.date, what, own(r.due, e.currency), e.currency, num(r.home), [...r.paid.keys()].map(who).join(' + '), ...group.people.map(p => (r.owed.has(p.id) ? num(r.owed.get(p.id)) : ''))]); }
  const b = balances(group); out.push(['', say('balance'), '', '', '', '', ...b.people.map(p => num(p.balance))]); return '\ufeff' + out.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
