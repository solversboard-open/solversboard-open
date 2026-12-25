// A page as plain data, and everything that can be worked out without a browser window. The page's HTML is made in page.js.
export const SITES = 40;
export const PARTS = 30;
export const ITEMS = 60;
export const PHOTOS = 80;
export const KINDS = ['business', 'person', 'event', 'group', 'links'];
export const LOOKS = ['clean', 'bold', 'soft', 'classic', 'night'];
export const FACES = ['', 'sans', 'serif', 'round'];
export const TOPS = ['words', 'beside', 'behind'];
export const DOES = ['', 'call', 'whatsapp', 'email', 'map', 'part', 'link'];
/** Fields of each part and of its items: s one line, l several lines, p photo. */
export const TYPES = {
  text: { fields: { title: 's', text: 'l', pic: 'p' } },
  cards: { fields: { title: 's', text: 'l' }, item: { a: 's', b: 'l', c: 's', pic: 'p' } },
  photos: { fields: { title: 's', text: 'l' }, item: { pic: 'p', a: 's' } },
  rows: { fields: { title: 's', text: 'l' }, item: { a: 's', b: 's', c: 'l' } },
  quotes: { fields: { title: 's' }, item: { a: 'l', b: 's' } },
  people: { fields: { title: 's', text: 'l' }, item: { a: 's', b: 's', pic: 'p' } },
  faq: { fields: { title: 's' }, item: { a: 's', b: 'l' } },
  hours: { fields: { title: 's', text: 'l' } },
  event: { fields: { title: 's', text: 'l' } },
  links: { fields: { title: 's', text: 'l' }, item: { a: 's', b: 's' } },
  contact: { fields: { title: 's', text: 'l' } },
};
export const TYPE = Object.keys(TYPES);
const LONG = 5000, SHORT = 300;

/* ---------- making and checking ---------- */
export const noPic = () => ({ id: '', alt: '', x: 50, y: 50 });
export function newItem(type, id, more = {}) { const o = { id }; for (const [k, v] of Object.entries(TYPES[type].item)) o[k] = v === 'p' ? noPic() : ''; return { ...o, ...more }; }
export function newPart(type, id, more = {}) {
  const o = { id, type, on: true }; for (const [k, v] of Object.entries(TYPES[type].fields)) o[k] = v === 'p' ? noPic() : ''; if (TYPES[type].item) o.items = [];
  if (type === 'text') o.side = 'right'; if (type === 'hours') o.days = ['', '', '', '', '', '', '']; if (type === 'event') Object.assign(o, { date: '', start: '', end: '', place: '', count: true }); if (type === 'contact') o.form = ''; return { ...o, ...more };
}
export const newSite = (id, more = {}) => ({ id, kind: 'business', name: '', line: '', lang: 'en', clock: '24', look: 'clean', face: '', accent: '#6d28d9', logo: noPic(), address: '', about: '', stay: '', top: { pic: noPic(), show: 'words', buttons: [] }, contact: { phone: '', whatsapp: '', email: '', place: '', map: '', zone: '', links: [] }, parts: [], say: {}, sign: newSign(), changed: 0, ...more });
export const newSign = () => ({ name: '', job: '', company: '', phone: '', whatsapp: '', email: '', web: '', place: '', pic: '', note: '', links: true, look: 'line' });
const isId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), str = (v, n = SHORT) => (typeof v === 'string' ? v.slice(0, n) : ''), one = (l, v, d = l[0]) => (l.includes(v) ? v : d), arr = v => (Array.isArray(v) ? v : []), pct = v => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50), pic = v => ({ id: isId(v?.id) ? v.id : '', alt: str(v?.alt), x: pct(v?.x), y: pct(v?.y) }), isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00Z')) && new Date(s + 'T00:00Z').toISOString().startsWith(s), isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const byField = (spec, v) => Object.fromEntries(Object.entries(spec).map(([k, f]) => [k, f === 'p' ? pic(v?.[k]) : str(v?.[k], f === 'l' ? LONG : SHORT)])), once = l => { const seen = new Set(); return l.filter(x => isId(x?.id) && !seen.has(x.id) && seen.add(x.id)); };
/** A saved page, made safe to use; null when it isn't one. */
export function clean(d) {
  if (!isId(d?.id) || !Array.isArray(d.parts)) return null; const c = d.contact ?? {}, g = d.sign ?? {}, fresh = newSign();
  return { id: d.id, kind: one(KINDS, d.kind), name: str(d.name, 120), line: str(d.line), lang: /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(d.lang) ? d.lang : 'en', clock: one(['24', '12'], d.clock), look: one(LOOKS, d.look), face: one(FACES, d.face), accent: /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent.toLowerCase() : '#6d28d9', logo: pic(d.logo), address: str(d.address), about: str(d.about), stay: one(['', 'whatsapp', 'call'], d.stay), top: { pic: pic(d.top?.pic), show: one(TOPS, d.top?.show), buttons: arr(d.top?.buttons).slice(0, 3).map(b => ({ do: one(DOES, b?.do), label: str(b?.label, 60), url: str(b?.url, 1000) })) },
    contact: { ...Object.fromEntries(['phone', 'whatsapp', 'email', 'place'].map(k => [k, str(c[k])])), map: str(c.map, 1000), zone: isZone(c.zone) ? c.zone : '', links: arr(c.links).slice(0, 12).map(l => ({ name: str(l?.name, 60), url: str(l?.url, 1000) })) },
    parts: once(d.parts).filter(p => TYPE.includes(p.type)).slice(0, PARTS).map(p => { const t = TYPES[p.type], o = { id: p.id, type: p.type, on: p.on !== false, ...byField(t.fields, p) }; if (t.item) o.items = once(arr(p.items)).slice(0, ITEMS).map(i => ({ id: i.id, ...byField(t.item, i) })); if (p.type === 'links' && o.items) for (const [n, i] of o.items.entries()) i.b = str(arr(p.items).filter(x => isId(x?.id))[n]?.b, 1000); if (p.type === 'text') o.side = one(['right', 'left'], p.side); if (p.type === 'hours') o.days = Array.from({ length: 7 }, (_, i) => str(arr(p.days)[i], 60)); if (p.type === 'event') Object.assign(o, { date: isDay(p.date) ? p.date : '', start: isTime(p.start) ? p.start : '', end: isTime(p.end) ? p.end : '', place: str(p.place), count: p.count !== false }); if (p.type === 'contact') o.form = one(['', 'whatsapp', 'email'], p.form); return o; }),
    say: Object.fromEntries(Object.entries(d.say && typeof d.say === 'object' ? d.say : {}).filter(([k, v]) => /^\w{1,20}$/.test(k) && typeof v === 'string').slice(0, 60).map(([k, v]) => [k, v.slice(0, 80)])), sign: { ...Object.fromEntries(Object.keys(fresh).map(k => [k, typeof fresh[k] === 'string' ? str(g[k], k === 'note' ? 1000 : k === 'pic' ? 1000 : SHORT) : g[k] !== false])), look: one(['line', 'words', 'top'], g.look) }, changed: Number.isFinite(d.changed) ? d.changed : 0 };
}
/** Every photo a page uses. */
export const picsOf = d => [...new Set([d.logo, d.top.pic, ...d.parts.flatMap(p => [p.pic, ...(p.items ?? []).map(i => i.pic)])].map(p => p?.id).filter(Boolean))];
export const readBackup = o => (o?.app === 'one-page-website-maker' && Array.isArray(o.docs) ? o.docs.map(clean).filter(Boolean) : null);

/* ---------- links ---------- */
/** A number as WhatsApp wants it, with the country code; '' when the code is missing. */
export function waNumber(s) { const plus = /^\s*(\+|00)/.test(s), n = s.replace(/\D/g, '').replace(/^00/, ''); return n.length < 8 || n.length > 15 || (!plus && n.startsWith('0')) ? '' : n; }
export const phoneOf = s => { const n = s.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, ''); return n.replace('+', '').length >= 3 ? n : ''; };
export const mailOf = s => { const v = s.trim(); return /^[^\s@<>"'?&:/]+@[^\s@<>"'?&:/]+\.[^\s@<>"'?&.]{2,}$/.test(v) ? v : ''; };
/** An address on the web, always http or https; '' for anything else. */
export function linkOf(s) { const v = s.trim(); if (!v || /\s/.test(v)) return ''; const u = /^https?:\/\//i.test(v) ? v : /^[^\s:/?#@]+(\.[^\s:/?#@]+)+([/?#].*)?$/.test(v) ? 'https://' + v : ''; try { const o = new URL(u); return /^https?:$/.test(o.protocol) && !o.username ? o.href : ''; } catch { return ''; } }
/** What an entry of a list of links opens: a web page, an e-mail or a phone call. */
export const anyLink = s => (mailOf(s) ? 'mailto:' + mailOf(s) : linkOf(s) || (/^\+?[\d\s()-]{6,20}$/.test(s.trim()) && phoneOf(s) ? 'tel:' + phoneOf(s) : ''));
export const mapLink = (place, map = '') => linkOf(map) || (place.trim() ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place.trim().replace(/\s*\n\s*/g, ', ')) : '');
const HOSTS = { 'instagram.com': 'Instagram', 'facebook.com': 'Facebook', 'fb.com': 'Facebook', 'x.com': 'X', 'twitter.com': 'X', 'tiktok.com': 'TikTok', 'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'linkedin.com': 'LinkedIn', 'github.com': 'GitHub', 'wa.me': 'WhatsApp', 't.me': 'Telegram', 'pinterest.com': 'Pinterest', 'behance.net': 'Behance', 'threads.net': 'Threads', 'threads.com': 'Threads' };
export const linkName = (name, url) => { if (name.trim()) return name.trim(); const u = linkOf(url); if (!u) return url.trim(); const h = new URL(u).hostname.replace(/^(www|m)\./, ''); return HOSTS[h] ?? h; };

/* ---------- text ---------- */
/** Text in paragraphs and lists: a line that starts with "- " or "* " is an entry of a list, an empty line starts a new paragraph. */
export function blocks(text) { const out = []; let open = null; for (const raw of text.replace(/\r/g, '').split('\n')) { const s = raw.trim(), li = /^[-*•]\s+(.+)$/.exec(s); if (!s) open = null; else if (li) { if (open?.list) open.list.push(li[1]); else out.push(open = { list: [li[1]] }); } else if (open?.lines) open.lines.push(s); else out.push(open = { lines: [s] }); } return out; }
/** Finds web and e-mail addresses inside a line: [[words, link or '']]. */
export function pieces(s) { const out = [], re = /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+|[^\s@<>"'(),;:]+@[^\s@<>"'(),;:]+\.[a-z]{2,})/gi; let at = 0; for (const m of s.matchAll(re)) { const w = m[0].replace(/[.,;:!?)\]]+$/, ''), url = anyLink(w); if (!url) continue; if (m.index > at) out.push([s.slice(at, m.index), '']); out.push([w, url]); at = m.index + w.length; } if (at < s.length) out.push([s.slice(at), '']); return out; }
/** Pasted lines for a list: parts are split by a tab or "|"; a price at the end of a line is found too. */
export function readLines(type, text) {
  const keys = Object.entries(TYPES[type].item).filter(x => x[1] !== 'p').map(x => x[0]); if (type === 'faq' && !/[|\t]/.test(text)) { const l = text.split('\n').map(s => s.trim()), out = []; for (const s of l) if (/\?$/.test(s)) out.push({ a: s, b: '' }); else if (s && out.length) out.at(-1).b += (out.at(-1).b ? '\n' : '') + s; return out.slice(0, ITEMS); }
  return text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, ITEMS).map(s => { let l = s.split(/\t|\s*\|\s*/).map(x => x.trim()); if (type === 'cards') { if (l.length === 1) { const m = /^(.+?)\s*(?:[:–—-]|\s)\s*((?:[^\d\s]{0,4}\s?)\d[\d.,]*(?:\s?[^\d\s]{1,4})?)$/.exec(s); if (m) l = [m[1], '', m[2]]; } else if (l.length === 2 && /^[^\d]{0,5}\d[\d.,\s]*[^\d]{0,5}$/.test(l[1])) l = [l[0], '', l[1]]; } if (type === 'rows' && l.length === 1) { const m = /^((?:\d{1,2}[:.]\d\d|\d{1,2})(?:\s?[ap]m)?(?:\s?[-–]\s?\d{1,2}(?:[:.]\d\d)?(?:\s?[ap]m)?)?|\d{4}(?:\s?[-–]\s?(?:\d{4}|now|today))?)[\s:,-]+(.+)$/i.exec(s); if (m) l = [m[1], m[2]]; } return Object.fromEntries(keys.map((k, i) => [k, i === keys.length - 1 ? l.slice(i).join(' ') : l[i] ?? ''])); });
}
/** Words in [square brackets], which are ready-made and wait to be replaced. */
const MARK = /\[[^[\]\n]{1,120}\]/g;
export const gaps = s => s.match(MARK) ?? [];

/* ---------- opening hours and dates ---------- */
export function isZone(z) { if (typeof z !== 'string' || !z || z.length > 60) return false; try { new Intl.DateTimeFormat('en', { timeZone: z }); return true; } catch { return false; } }
/** "9-5", "8:30am to 6pm, 7pm-10pm", "24 hours", '' (closed): [[from, to]] in minutes, null when it can't be read. Past midnight, "to" is over 1440. */
export function readHours(s) {
  const v = s.trim().toLowerCase(); if (!v || /^(closed|-|–)$/.test(v)) return []; if (/^(24 ?h(ou)?rs?|24\/7|all day|0?0:00\s?[-–]\s?24:00)$/.test(v)) return [[0, 1440]]; const out = [];
  for (const part of v.split(/\s*(?:,|;|&|\band\b|\/)\s*/)) { const m = /^(\d{1,2})(?:[:.h](\d\d)?)?\s*([ap])?\.?(?:m\.?)?\s*(?:-|–|—|to|till|until)\s*(\d{1,2})(?:[:.h](\d\d)?)?\s*([ap])?\.?(?:m\.?)?$/.exec(part); if (!m) return null; const at = (h, min, half) => { h = +h; if (h > 24 || +(min || 0) > 59 || (half && (h > 12 || !h))) return NaN; return ((half === 'p' ? h % 12 + 12 : half === 'a' ? h % 12 : h) * 60) + +(min || 0); }; let a = at(m[1], m[2], m[3]), b = at(m[4], m[5], m[6]); if (Number.isNaN(a) || Number.isNaN(b)) return null; if (!m[3] && m[6] === 'p' && a < 720 && a + 720 < b && +m[1] < 7) a += 720; if (m[3] !== 'p' && !m[6] && b <= a && +m[4] < 12 && b + 720 > a) b += 720; const last = out.at(-1)?.[1] ?? 0; if (!m[3] && !m[6] && a < last && a + 720 >= last && b + 720 <= 1440) { a += 720; b += 720; } if (b <= a) b += 1440; if (b - a > 1440) return null; out.push([a, b]); }
  return out.sort((x, y) => x[0] - y[0]);
}
/** Is it open? days: one list of ranges for each day from Sunday; day and minute: now, at the place itself. */
export const openAt = (days, day, minute) => days[day].some(([a, b]) => minute >= a && minute < b) || days[(day + 6) % 7].some(([, b]) => minute < b - 1440);
/** The same moment as a Date for a day and time in a place. */
export function toUtc(day, time, zone) { const want = Date.parse(`${day}T${time}:00Z`), f = new Intl.DateTimeFormat('en-GB', { timeZone: zone || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }), seen = t => { const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, x.value])); return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`); }; let t = want; for (let i = 0; i < 3; i++) t += want - seen(new Date(t)); return new Date(t); }
const nextDay = s => new Date(Date.parse(s + 'T00:00Z') + 86400000).toISOString().slice(0, 10), ics = s => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'), fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const k = new TextEncoder().encode(c).length; if (n + k > 74) { out.push(line); line = ' '; n = 1; } line += c; n += k; } out.push(line); return out.join('\r\n'); };
/** The event as a calendar file. */
export function calendar(d, p, now = new Date()) {
  if (!p.date) return ''; const z = d.contact.zone || 'UTC', utc = t => t.toISOString().replace(/[-:]|\.\d+/g, ''), flat = s => s.replaceAll('-', ''), when = p.start ? [`DTSTART:${utc(toUtc(p.date, p.start, z))}`, ...(p.end ? [`DTEND:${utc(toUtc(p.end <= p.start ? nextDay(p.date) : p.date, p.end, z))}`] : [])] : [`DTSTART;VALUE=DATE:${flat(p.date)}`, `DTEND;VALUE=DATE:${flat(nextDay(p.date))}`];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SolversBoard Open//One-Page Website Maker//EN', 'BEGIN:VEVENT', `UID:${p.id}-${d.id}@open.solversboard.com`, `DTSTAMP:${utc(now)}`, ...when, `SUMMARY:${ics(d.name.trim() || p.title.trim() || 'Event')}`, ...(p.place.trim() ? [`LOCATION:${ics(p.place.trim())}`] : []), ...(linkOf(d.address) ? [`URL:${linkOf(d.address)}`] : []), 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

/* ---------- what is shown, and what is still wrong ---------- */
const filled = (o, k) => (typeof o[k] === 'object' ? !!o[k]?.id : !!o[k]?.trim());
export const shownItems = p => (p.items ?? []).filter(i => (p.type === 'photos' ? !!i.pic.id : p.type === 'links' ? !!anyLink(i.b) : ['a', 'b', 'c', 'pic'].some(k => k in i && filled(i, k))));
/** What each button does: '' when the details for it are missing. */
export function target(d, b) { const c = d.contact; return b.do === 'call' ? (phoneOf(c.phone) ? 'tel:' + phoneOf(c.phone) : '') : b.do === 'whatsapp' ? (waNumber(c.whatsapp || c.phone) ? 'https://wa.me/' + waNumber(c.whatsapp || c.phone) : '') : b.do === 'email' ? (mailOf(c.email) ? 'mailto:' + mailOf(c.email) : '') : b.do === 'map' ? mapLink(c.place, c.map) : b.do === 'part' ? (shownParts(d).some(p => 'p-' + p.id === b.url) ? '#' + b.url : '') : b.do === 'link' ? anyLink(b.url) : ''; }
export const reach = c => !!(phoneOf(c.phone) || waNumber(c.whatsapp) || mailOf(c.email) || c.place.trim() || c.links.some(l => linkOf(l.url)));
export function isShown(d, p) { if (!p.on) return false; if (TYPES[p.type].item) return shownItems(p).length > 0; if (p.type === 'hours') return p.days.some(s => s.trim()); if (p.type === 'event') return !!(p.date || p.place.trim()); if (p.type === 'contact') return reach(d.contact); return filled(p, 'text') || filled(p, 'pic'); }
export const shownParts = d => d.parts.filter(p => isShown(d, p));
/** Things to look at before the page goes online: [{ k, at: part id, 'top' or 'contact', x }]. bad: true for those that surely are mistakes. */
export function check(d) {
  const out = [], add = (k, at, x = '', bad = false) => out.push({ k, at, x, bad }), c = d.contact, words = (o, at) => { const l = [...new Set(gaps(Object.values(o).filter(v => typeof v === 'string').join('\n')))]; if (l.length) add('gaps', at, l.slice(0, 3).join(' '), true); }; if (!d.name.trim()) add('name', 'top', '', true); words({ a: d.name, b: d.line, ...Object.fromEntries(d.top.buttons.map((b, i) => ['b' + i, b.label])) }, 'top'); words({ ...c }, 'contact'); if (gaps(d.about).length) add('gaps', 'about', gaps(d.about)[0], true);
  for (const b of d.top.buttons) if (b.do && !target(d, b)) add('button', 'top', b.label.trim() || b.do, true); if (c.whatsapp.trim() && !gaps(c.whatsapp).length && !waNumber(c.whatsapp)) add('wa', 'contact', c.whatsapp.trim(), true); if (c.email.trim() && !gaps(c.email).length && !mailOf(c.email)) add('mail', 'contact', c.email.trim(), true); for (const l of c.links) if (l.url.trim() && !gaps(l.url).length && !linkOf(l.url)) add('link', 'contact', l.url.trim(), true); if (d.stay && !target(d, { do: d.stay })) add('stay', 'contact', '', true);
  if (d.top.pic.id && d.top.show === 'beside' && !d.top.pic.alt.trim()) add('alt', 'top');
  for (const p of d.parts.filter(p => p.on)) { words(Object.fromEntries([...Object.entries(p), ...(p.items ?? []).flatMap((i, n) => Object.entries(i).map(([k, v]) => [k + n, v])), ...(p.days ?? []).map((s, i) => ['d' + i, s])]), p.id); if (p.type === 'hours') for (const s of p.days) if (!gaps(s).length && readHours(s) === null) add('hours', p.id, s, true); if (p.type === 'links') for (const i of p.items) if ((i.a.trim() || i.b.trim()) && !gaps(i.b).length && !anyLink(i.b)) add('link', p.id, i.b.trim() || i.a.trim(), true); if (p.type === 'contact' && p.form && !target(d, { do: p.form })) add('form', p.id, '', true); if (!isShown(d, p)) add('empty', p.id); const no = (p.pic?.id && !p.pic.alt.trim() ? 1 : 0) + (p.items ?? []).filter(i => i.pic?.id && !i.pic.alt.trim() && !i.a.trim()).length; if (no) add('alt', p.id, String(no)); }
  if (!d.about.trim()) add('about', 'about'); if (d.kind !== 'links' && !reach(c)) add('reach', 'contact'); return out;
}
/** A name for files made from words. */
export const fileName = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 60) || 'my page';
/** Swaps the ready-made titles for those of another language. */
export function changeLang(d, lang, old, now) { for (const p of d.parts) if (p.title === old['t_' + p.type]) p.title = now['t_' + p.type]; d.lang = lang; }
