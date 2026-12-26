// The book of members: people, families, groups, meetings, and who to visit, call or congratulate. No browser features, so it can be tested in Node.
export const KINDS = ['visitor', 'member', 'worker', 'former'];
export const ROLES = ['', 'head', 'partner', 'child', 'other'];
export const CALLS = ['call', 'visit', 'message', 'talk'];
export const MOST = 20000;
const str = (v, n) => String(v ?? '').slice(0, n), line = (v, n) => str(v, n).replace(/\s+/g, ' ').trim(), list = (v, n) => [...new Set((Array.isArray(v) ? v : []).slice(0, n).map(x => str(x, 60)).filter(Boolean))];
export const dayOf = s => (/^\d{4}-\d\d-\d\d$/.test(s ?? '') && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s ? s : '');
export const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** A day that comes back every year: 1990-05-12, or --05-12 when the year is not known. */
export const yearly = s => dayOf(s) || (/^--\d\d-\d\d$/.test(s ?? '') && dayOf('2000' + s.slice(1)) ? s : '');
export const plain = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const digits = s => String(s ?? '').replace(/\D/g, ''), sameNumber = (a, b) => { a = digits(a); b = digits(b); return a.length > 6 && b.length > 6 && a.slice(-9) === b.slice(-9); };

/** Makes any record whole, whatever a file says. */
export function clean(r) {
  if (!r?.id || typeof r.id !== 'string') return null; const o = { id: r.id, type: r.type, changed: Number(r.changed) || 0 };
  if (r.type === 'me') return { ...o, name: line(r.name, 120), address: line(r.address, 300), weeks: Math.min(52, Math.max(1, Math.round(Number(r.weeks)) || 3)), own: (Array.isArray(r.own) ? r.own : []).slice(0, 12).filter(f => f?.id && line(f.name, 60)).map(f => ({ id: str(f.id, 60), name: line(f.name, 60) })), paper: r.paper === 'letter' ? 'letter' : 'a4', wait: [1, 5, 15, 60].includes(r.wait) ? r.wait : 15, saved: Number(r.saved) || 0 };
  if (r.type === 'person') return { ...o, name: line(r.name, 120), kind: KINDS.includes(r.kind) ? r.kind : 'member', family: str(r.family, 60), role: ROLES.includes(r.role) ? r.role : '', sex: ['m', 'f'].includes(r.sex) ? r.sex : '', born: yearly(r.born), phone: line(r.phone, 80), email: line(r.email, 120), address: line(r.address, 300), since: dayOf(r.since), job: line(r.job, 120), groups: list(r.groups, 60), own: Object.fromEntries(Object.entries(r.own ?? {}).slice(0, 12).map(([k, v]) => [str(k, 60), line(v, 300)]).filter(x => x[1])), note: str(r.note, 4000), quiet: Boolean(r.quiet), pics: list(r.pics, 1), next: r.next && dayOf(r.next.day) ? { day: r.next.day, what: line(r.next.what, 200), who: line(r.next.who, 80) } : null, made: dayOf(r.made) };
  if (r.type === 'family') return { ...o, name: line(r.name, 120), phone: line(r.phone, 80), address: line(r.address, 300), wedding: yearly(r.wedding), note: str(r.note, 2000) };
  if (r.type === 'group') return { ...o, name: line(r.name, 80), leaders: list(r.leaders, 10), note: str(r.note, 1000) };
  if (r.type === 'contact') return dayOf(r.day) ? { ...o, person: str(r.person, 60), day: r.day, how: CALLS.includes(r.how) ? r.how : 'talk', by: line(r.by, 80), text: str(r.text, 2000) } : null;
  if (r.type === 'meet') return dayOf(r.day) ? { ...o, day: r.day, name: line(r.name, 120), group: str(r.group, 60), here: list(r.here, MOST), more: Math.min(1e6, Math.max(0, Math.round(Number(r.more)) || 0)), note: str(r.note, 1000) } : null;
  return null;
}
export const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
export const active = l => l.filter(p => p.kind !== 'former');

/* ---------- days ---------- */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], two = n => String(n).padStart(2, '0');
/** "12 May 1990", "12 May", "12/5", "1990-05-12", "May 12". null: something is there, but no day. */
export function readBorn(s, dayFirst = true) {
  const x = String(s ?? '').trim().toLowerCase().replace(/t\d\d:.*$/, ''); if (!x) return ''; if (yearly(x)) return x; let m, d, mo, y; if ((m = /^(\d{4})(\d\d)(\d\d)$/.exec(x))) return dayOf(`${m[1]}-${m[2]}-${m[3]}`) || null; if ((m = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/.exec(x))) [y, mo, d] = [m[1], +m[2], +m[3]];
  else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?[ .-]*(?:of )?([a-z]{3,9})\.?(?:,?[ -]*(\d{4}))?$/.exec(x))) [d, mo, y] = [+m[1], MONTHS.indexOf(m[2].slice(0, 3)) + 1, m[3]]; else if ((m = /^([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/.exec(x))) [d, mo, y] = [+m[2], MONTHS.indexOf(m[1].slice(0, 3)) + 1, m[3]]; else if ((m = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?$/.exec(x))) { [d, mo] = (dayFirst && +m[2] < 13) || +m[1] > 12 ? [+m[1], +m[2]] : [+m[2], +m[1]]; y = m[3]; } else return null;
  return yearly(y ? `${y}-${two(mo)}-${two(d)}` : `--${two(mo)}-${two(d)}`) || null;
}
/** The day in a year; the 29th of February is kept on the 28th in other years. */
export const inYear = (s, y) => dayOf(`${y}-${s.slice(-5)}`) || `${y}-02-28`;
export function age(born, day) { if (!dayOf(born) || born > day) return null; const y = +day.slice(0, 4) - +born.slice(0, 4); return inYear(born, day.slice(0, 4)) > day ? y - 1 : y; }
/** Birthdays and wedding days from a day on: [{ day, kind, person or family, years }]. */
export function coming(people, families, from, n) {
  const to = addDays(from, n), out = [], there = new Set(active(people).map(p => p.family)), add = (s, x) => { for (const y of [+from.slice(0, 4), +from.slice(0, 4) + 1]) { const day = inYear(s, y); if (day >= from && day <= to && (!dayOf(s) || day > s)) out.push({ ...x, day, years: dayOf(s) ? y - +s.slice(0, 4) : 0 }); } };
  for (const p of active(people)) if (p.born) add(p.born, { kind: 'birthday', person: p }); for (const f of families) if (f.wedding && there.has(f.id)) add(f.wedding, { kind: 'wedding', family: f }); return out.sort((a, b) => a.day.localeCompare(b.day) || byName((a.person ?? a.family).name, (b.person ?? b.family).name));
}

/* ---------- looking after people ---------- */
/** Whom to turn to: what was agreed (next), new visitors nobody spoke to, and people who came and then stopped coming. */
export function todo(people, contacts, meets, today, weeks = 3) {
  const last = new Map(); for (const c of contacts) if (!last.has(c.person) || last.get(c.person) < c.day) last.set(c.person, c.day); const l = active(people), agreed = l.filter(p => p.next && p.next.day <= addDays(today, 7)).sort((a, b) => a.next.day.localeCompare(b.next.day)), fresh = l.filter(p => p.kind === 'visitor' && !p.next && !last.has(p.id) && p.made && p.made >= addDays(today, -90));
  const all = meets.filter(m => !m.group && m.day <= today && m.here.length).sort((a, b) => b.day.localeCompare(a.day)), lately = all.slice(0, weeks), before = all.slice(weeks, weeks + 8), seen = new Map(); for (const m of [...before].reverse()) for (const id of m.here) { const x = seen.get(id) ?? { n: 0 }; seen.set(id, { n: x.n + 1, day: m.day }); } const here = new Set(lately.flatMap(m => m.here)), since = lately.at(-1)?.day;
  const missing = lately.length < weeks ? [] : l.filter(p => (seen.get(p.id)?.n ?? 0) >= 2 && !here.has(p.id) && !p.next && !(last.get(p.id) >= since)).map(person => ({ person, day: seen.get(person.id).day })).sort((a, b) => a.day.localeCompare(b.day)); return { agreed, fresh, missing, last };
}
/** Families with their people in order, and people without one, for the list and the printed directory. */
export function homes(people, families, { quiet = false } = {}) {
  const l = people.filter(p => quiet || !p.quiet), by = new Map(families.map(f => [f.id, { family: f, people: [] }])), alone = []; for (const p of l) (by.get(p.family)?.people ?? alone).push(p); const order = p => [1, 2, 3, 4, 0][['head', 'partner', 'child', 'other', ''].indexOf(p.role)] || 5;
  for (const h of by.values()) h.people.sort((a, b) => order(a) - order(b) || (a.born && b.born && dayOf(a.born) && dayOf(b.born) ? a.born.localeCompare(b.born) : 0) || byName(a.name, b.name)); return [...[...by.values()].filter(h => h.people.length), ...alone.map(p => ({ family: null, people: [p] }))].sort((a, b) => byName((a.family ?? a.people[0]).name, (b.family ?? b.people[0]).name));
}
export function find(people, families, text) { const w = plain(text).split(/\s+/).filter(Boolean), num = digits(text), fam = new Map(families.map(f => [f.id, f])); if (!w.length) return people; return people.filter(p => { const f = fam.get(p.family), s = plain([p.name, f?.name, p.address || f?.address, p.job, p.email, ...Object.values(p.own), p.note].join(' ')); return w.every(x => s.includes(x)) || (num.length > 3 && num.length === text.replace(/[\s+()-]/g, '').length && (digits(p.phone).includes(num) || digits(f?.phone).includes(num))); }); }
export function sums(people, meets, today) {
  const l = active(people), count = f => { const m = new Map(); for (const p of l) { const k = f(p); m.set(k, (m.get(k) ?? 0) + 1); } return m; }, ages = [[0, 12], [13, 17], [18, 25], [26, 35], [36, 50], [51, 65], [66, 200]].map(([a, b]) => [b === 200 ? '66+' : `${a}–${b}`, l.filter(p => { const n = age(p.born, today); return n !== null && n >= a && n <= b; }).length]);
  const years = new Map(); for (const p of l) if (p.since && p.since >= `${+today.slice(0, 4) - 9}`) years.set(p.since.slice(0, 4), (years.get(p.since.slice(0, 4)) ?? 0) + 1); return { all: l.length, kinds: KINDS.slice(0, 3).map(k => [k, l.filter(p => p.kind === k).length]), sex: count(p => p.sex), ages, unknown: l.filter(p => age(p.born, today) === null).length, years: [...years].sort(), meets: meets.filter(m => !m.group && m.day <= today).sort((a, b) => a.day.localeCompare(b.day)).slice(-12).map(m => [m, m.here.length + m.more]) };
}
/** {name}, {first} and {group} in a message. */
export const fillIn = (text, p, more = {}) => text.replace(/\{(name|first|group|age)\}/gi, (_, k) => ({ name: p.name, first: p.name.split(' ')[0], group: more.group ?? '', age: more.age ?? '' })[k.toLowerCase()]).replace(/ +([,.!?])/g, '$1');
/** A phone number for wa.me and other links: only with the country code. home: such as 234 for numbers that begin with 0. */
export function full(phone, home = '') { const s = String(phone).split(/[,;/]/)[0].trim(), d = digits(s); if (/^\+/.test(s) && d.length > 7) return d; if (/^00/.test(d) && d.length > 9) return d.slice(2); return home && /^0/.test(d) && d.length > 7 ? home + d.slice(1) : ''; }

/* ---------- lists from files ---------- */
const HEADS = { name: /^(names?|full ?names?|member|members|name of member|nom|nombre|nome|jina)$/, first: /^(first|given|other) ?names?$/, last: /^(last|family|sur) ?names?$/, family: /^(family|household|home|families)$/, role: /^(role in (the )?family|relationship|relation)$/, phone: /^(phones?|telephone|tel|mobile|whatsapp|phone ?(no|number)s?|contact|gsm|phone 1 - value|primary phone|mobile phone)$/, email: /^(e-?mails?|e-?mail ?address|mail|e-?mail 1 - value)$/, address: /^(address|home ?address|residence|house ?address|address 1 - formatted)$/, born: /^(born|birth ?days?|birth ?date|date of birth|d\.?o\.?b|birthday \(day and month\))$/, sex: /^(sex|gender|m\/f)$/, kind: /^(kind|status|membership|type|category)$/, since: /^(since|joined|date joined|member since|join date|membership date)$/, job: /^(job|occupation|work|profession)$/, groups: /^(groups?|departments?|dept|units?|ministry|ministries|society|cell|house ?fellowship)$/, note: /^(notes?|remarks?|comments?)$/ };
const S = v => (v === null || v === undefined ? '' : String(v?.date ?? v).replace(/\s+/g, ' ').trim());
/** People from a table. there: { people, families, groups, me }. Somebody with the same name and no other phone number is brought up to date. Columns that are not known become own fields when own is true. */
export function readPeople(rows, there, newId, { today, dayFirst = true, kind = 'member', own = true } = {}) {
  let at = -1, col = {}, head = []; for (let i = 0; i < Math.min(10, rows.length) && at < 0; i++) { const c = {}; rows[i].forEach((v, k) => { const w = S(v).toLowerCase().replace(/[.:*#]+$/, '').trim(); for (const [n, re] of Object.entries(HEADS)) if (!(n in c) && re.test(w)) { c[n] = k; return; } }); if ('name' in c || 'first' in c || 'last' in c) { col = c; at = i; head = rows[i].map(S); } } if (at < 0) col = { name: 0, phone: 1 };
  const known = new Set(Object.values(col)), extra = own && at >= 0 ? head.map((h, k) => [h, k]).filter(([h, k]) => h && !known.has(k) && !/^(s\/?n|no|nos|number|id|#)\.?$/i.test(h) && rows.slice(at + 1).some(r => S(r[k]))) : [], fields = [...there.me.own], cols = []; for (const [h, k] of extra) { let f = fields.find(x => plain(x.name) === plain(h)); if (!f && fields.length < 12) { f = { id: newId(), name: h }; fields.push(f); } if (f) cols.push([f.id, k]); }
  const people = new Map(there.people.map(p => [p.id, p])), names = new Map(); for (const p of there.people) names.set(plain(p.name), [...(names.get(plain(p.name)) ?? []), p.id]); const fams = new Map(there.families.map(f => [plain(f.name), f])), groups = new Map(there.groups.map(g => [plain(g.name), g])), put = new Map(), fresh = [], out = { fresh: 0, same: 0, skipped: 0, days: 0 };
  for (const r of rows.slice(at + 1)) {
    const g = k => (k in col ? S(r[col[k]]) : ''), name = g('name') || `${g('first')} ${g('last')}`.trim(); if (!name) { if (r.some(v => S(v))) out.skipped++; continue; } if (people.size >= MOST) { out.skipped++; continue; } const day = k => { const d = readBorn(g(k), dayFirst); if (d === null) out.days++; return d ?? ''; }, w = plain(g('kind')), sx = plain(g('sex')), born = day('born'), since = dayOf(day('since')), v = { name, phone: g('phone'), email: g('email'), address: g('address'), born, since, job: g('job'), note: g('note'), sex: /^(m|male|man|h|homme|boy)$/.test(sx) ? 'm' : /^(f|female|woman|femme|girl)$/.test(sx) ? 'f' : '', kind: !w ? '' : /visit|guest|new|first/.test(w) ? 'visitor' : /work|leader|pastor|staff|officer|volunteer/.test(w) ? 'worker' : /former|left|inactive|moved|dece/.test(w) ? 'former' : 'member' };
    const rel = plain(g('role')); v.role = !rel ? '' : /head|father|husband/.test(rel) ? 'head' : /wife|spouse|partner|mother/.test(rel) ? 'partner' : /child|son|daughter/.test(rel) ? 'child' : 'other'; if (g('family')) { const k = plain(g('family')); let f = fams.get(k); if (!f) { f = clean({ id: newId(), type: 'family', name: g('family') }); fams.set(k, f); fresh.push(f); } v.family = f.id; }
    const ids = g('groups').split(/\s*[,;/]\s*/).filter(Boolean).map(n => { let q = groups.get(plain(n)); if (!q) { q = clean({ id: newId(), type: 'group', name: n }); groups.set(plain(n), q); fresh.push(q); } return q.id; }), more = Object.fromEntries(cols.map(([id, k]) => [id, S(r[k])]).filter(x => x[1]));
    const old = (names.get(plain(name)) ?? []).map(id => people.get(id)).find(p => !p.phone || !v.phone || sameNumber(p.phone, v.phone)), base = old ?? { id: newId(), type: 'person', kind, made: today }, p = clean({ ...base, ...Object.fromEntries(Object.entries(v).filter(x => x[1] && !(old && x[0] === 'name'))), groups: [...(base.groups ?? []), ...ids], own: { ...base.own, ...more } }); if (old) out.same++; else { out.fresh++; names.set(plain(name), [...(names.get(plain(name)) ?? []), p.id]); } people.set(p.id, p); put.set(p.id, p);
  }
  return { ...out, records: [...(fields.length > there.me.own.length ? [clean({ ...there.me, own: fields })] : []), ...fresh, ...put.values()] };
}
/** Contacts from a phone (.vcf) as a table for readPeople. */
export function readVcf(text) {
  const rows = [['name', 'phone', 'email', 'address', 'birthday', 'note']], free = s => s.replace(/\\n/gi, ' ').replace(/\\([\\,;:])/g, '$1').trim(), quoted = s => { try { return new TextDecoder().decode(Uint8Array.from(s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})|([^=])/gi, (_, h, c) => (h ? String.fromCharCode(parseInt(h, 16)) : unescape(encodeURIComponent(c)))), c => c.charCodeAt(0))); } catch { return s; } };
  for (const card of text.replace(/=\r?\n/g, '').replace(/\r?\n[ \t]/g, '').split(/BEGIN:VCARD/i).slice(1)) { const g = {}; for (const l of card.split(/\r?\n/)) { const m = /^(?:item\d+\.)?([A-Za-z-]+)((?:;[^:]*)?):(.*)$/.exec(l); if (!m) continue; const k = m[1].toUpperCase(); (g[k] ??= []).push(/QUOTED-PRINTABLE/i.test(m[2]) ? quoted(m[3]) : m[3]); } const name = free(g.FN?.[0] ?? '') || free((g.N?.[0] ?? '').split(';').slice(0, 2).reverse().join(' ')); if (name) rows.push([name, (g.TEL ?? []).slice(0, 2).map(s => free(s.replace(/^tel:/i, ''))).join(', '), free(g.EMAIL?.[0] ?? ''), free((g.ADR?.[0] ?? '').split(/(?<!\\);/).filter(Boolean).join(', ')), g.BDAY?.[0]?.replace(/^--(\d\d)(\d\d)$/, '--$1-$2') ?? '', free(g.NOTE?.[0] ?? '')]); }
  return rows;
}
/** Contacts for a phone. */
export function writeVcf(people, families, org = '') { const safe = s => s.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r?\n/g, ' ').trim(), fam = new Map(families.map(f => [f.id, f])); return people.map(p => { const f = fam.get(p.family), phone = p.phone || f?.phone || '', home = p.address || f?.address || '', w = p.name.split(' '); return ['BEGIN:VCARD', 'VERSION:3.0', `N:${safe(w.length > 1 ? w.at(-1) : '')};${safe(w.length > 1 ? w.slice(0, -1).join(' ') : p.name)};;;`, `FN:${safe(p.name)}`, ...(org ? [`ORG:${safe(org)}`] : []), ...phone.split(/\s*[,;/]\s*/).filter(Boolean).map(x => `TEL;TYPE=CELL:${x.replace(/[^\d+]/g, '')}`), ...(p.email ? [`EMAIL:${safe(p.email)}`] : []), ...(home ? [`ADR;TYPE=HOME:;;${safe(home)};;;;`] : []), ...(dayOf(p.born) ? [`BDAY:${p.born}`] : []), 'END:VCARD'].join('\r\n'); }).join('\r\n') + '\r\n'; }
