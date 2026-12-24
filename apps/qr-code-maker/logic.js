// What goes into a code, what comes out of one, and how it looks. No browser features, so it can be tested in Node.
export const KINDS = {
  link: ['url'], text: ['text'], wifi: ['ssid', 'pass', 'security', 'hidden'], contact: ['first', 'last', 'org', 'job', 'tel', 'tel2', 'email', 'url', 'address', 'note'],
  whatsapp: ['tel', 'message'], phone: ['tel'], sms: ['tel', 'message'], email: ['email', 'subject', 'message'], event: ['title', 'start', 'end', 'where', 'note'], place: ['lat', 'lng'],
};
const NEEDS = { link: ['url'], text: ['text'], wifi: ['ssid'], contact: [], whatsapp: ['tel'], phone: ['tel'], sms: ['tel'], email: ['email'], event: ['title', 'start'], place: ['lat', 'lng'] };
export const newCode = id => ({ id, kind: 'link', fields: {}, look: { ink: '#1e1038', paper: '#ffffff', clear: false, dots: 'square', logo: '', logoSize: 20, caption: '', level: 'M' } });

const digits = s => s.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, ''), wesc = s => s.replace(/([\\;,":])/g, '\\$1'), vesc = s => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1'), stamp = s => s.replace(/[-:]/g, '').slice(0, 13) + '00';
/** Adds https:// where it is missing. Returns null when it can't be a web address. */
export function webAddress(s) { s = s.trim(); if (!s || /\s/.test(s)) return null; const scheme = /^([a-z][a-z\d+.-]*):/i.exec(s); if (!scheme || /^[^/]*:\d+(\/|$)/.test(s)) s = 'https://' + s; else if (!/^https?$/i.test(scheme[1])) return /^(javascript|data|vbscript|file|blob)$/i.test(scheme[1]) ? null : s; try { const u = new URL(s); return u.hostname.includes('.') || u.hostname === 'localhost' ? s : null; } catch { return null; } }
/** Returns { text } to put in the code, or { missing: field } or { wrong: field }. */
export function payload(kind, fields) {
  const f = k => String(fields[k] ?? '').trim(), lack = NEEDS[kind].find(k => !f(k)); if (lack) return { missing: lack };
  if (['tel', 'tel2'].some(k => KINDS[kind].includes(k) && f(k) && !/^\+?\d{3,15}$/.test(digits(f(k))))) return { wrong: KINDS[kind].find(k => k.startsWith('tel') && f(k) && !/^\+?\d{3,15}$/.test(digits(f(k)))) };
  if (KINDS[kind].includes('email') && f('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f('email'))) return { wrong: 'email' };
  const web = KINDS[kind].includes('url') && f('url') ? webAddress(f('url')) : ''; if (web === null) return { wrong: 'url' };
  switch (kind) {
    case 'link': return { text: web };
    case 'text': return { text: String(fields.text) };
    case 'wifi': { const open = fields.security === 'nopass', pass = String(fields.pass ?? ''); if (!open && !pass) return { missing: 'pass' }; if (!open && fields.security !== 'WEP' && pass.length < 8) return { wrong: 'pass' }; return { text: `WIFI:T:${open ? 'nopass' : fields.security || 'WPA'};S:${wesc(String(fields.ssid))};${open ? '' : `P:${wesc(pass)};`}${fields.hidden ? 'H:true;' : ''};` }; }
    case 'contact': { const name = [f('first'), f('last')].filter(Boolean).join(' ') || f('org'); if (!name) return { missing: 'first' }; const l = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vesc(f('last'))};${vesc(f('first'))};;;`, `FN:${vesc(name)}`]; const add = (k, tag) => { if (f(k)) l.push(tag + vesc(f(k))); }; add('org', 'ORG:'); add('job', 'TITLE:'); if (f('tel')) l.push('TEL;TYPE=CELL:' + digits(f('tel'))); if (f('tel2')) l.push('TEL;TYPE=WORK:' + digits(f('tel2'))); add('email', 'EMAIL:'); if (web) l.push('URL:' + web); if (f('address')) l.push(`ADR:;;${vesc(f('address'))};;;;`); add('note', 'NOTE:'); l.push('END:VCARD'); return { text: l.join('\r\n') }; }
    case 'whatsapp': { const n = digits(f('tel')).replace(/^\+|^00/, ''); if (n.startsWith('0') || n.length < 8) return { wrong: 'tel', why: 'countryCode' }; return { text: `https://wa.me/${n}${f('message') ? '?text=' + encodeURIComponent(f('message')) : ''}` }; }
    case 'phone': return { text: 'tel:' + digits(f('tel')) };
    case 'sms': return { text: `SMSTO:${digits(f('tel'))}${f('message') ? ':' + f('message') : ''}` };
    case 'email': { const q = [['subject', f('subject')], ['body', f('message')]].filter(x => x[1]).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); return { text: `mailto:${f('email')}${q ? '?' + q : ''}` }; }
    case 'event': { if (f('end') && f('end') <= f('start')) return { wrong: 'end' }; return { text: ['BEGIN:VEVENT', `SUMMARY:${vesc(f('title'))}`, `DTSTART:${stamp(f('start'))}`, ...(f('end') ? [`DTEND:${stamp(f('end'))}`] : []), ...(f('where') ? [`LOCATION:${vesc(f('where'))}`] : []), ...(f('note') ? [`DESCRIPTION:${vesc(f('note'))}`] : []), 'END:VEVENT'].join('\r\n') }; }
    case 'place': { const a = Number(f('lat')), b = Number(f('lng')); if (!(Math.abs(a) <= 90)) return { wrong: 'lat' }; if (!(Math.abs(b) <= 180)) return { wrong: 'lng' }; return { text: `geo:${a},${b}` }; }
  }
}

/* ---------- reading ---------- */
const unesc = s => s.replace(/\\(.)/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));
const card = text => { const out = []; for (const line of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) { const m = /^(?:[\w-]+\.)?([A-Z-]+)((?:;[^:]*)?):(.*)$/i.exec(line); if (m) out.push([m[1].toUpperCase(), m[3], m[2]]); } return out; };
/** Warnings about a web address: things used to fool people. */
export function linkRisks(url) { const u = new URL(url), out = []; if (u.username || u.password) out.push('riskAt'); if (/(^|\.)xn--/.test(u.hostname)) out.push('riskLetters'); if (/^[\d.]+$/.test(u.hostname) || u.hostname.startsWith('[')) out.push('riskNumber'); if (u.protocol === 'http:') out.push('riskPlain'); if (/^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|ow\.ly|shorturl\.at|rebrand\.ly|qrco\.de|t\.ly)$/i.test(u.hostname)) out.push('riskShort'); return out; }
/** What a scanned text means: { kind, rows: [[label, value]], open: address or null, host, risks, file: { name, type, text } }. */
export function understand(text) {
  const trimmed = text.trim(), head = /^([a-z][a-z\d+.-]*):/i.exec(trimmed)?.[1].toLowerCase(), plain = { kind: 'text', rows: [], open: null, risks: [] };
  if (head === 'http' || head === 'https') { try { const u = new URL(trimmed); return { ...plain, kind: 'link', open: u.href, host: u.hostname, risks: linkRisks(u.href) }; } catch { return plain; } }
  if (head === 'wifi') { const g = {}; for (const m of trimmed.slice(5).matchAll(/([A-Z\d]+):((?:\\.|[^;\\])*);/gi)) g[m[1].toUpperCase()] = unesc(m[2]); if (!g.S) return plain; const open = !g.T || /^nopass$/i.test(g.T); return { ...plain, kind: 'wifi', rows: [['ssid', g.S.replace(/^"([\da-f]+)"$/i, '$1')], ...(open ? [] : [['pass', g.P ?? '']]), ['security', open ? 'nopass' : /wep/i.test(g.T) ? 'WEP' : 'WPA']] }; }
  if (/^BEGIN:VCARD/i.test(trimmed) || head === 'mecard') {
    let list = card(trimmed); if (head === 'mecard') list = [...trimmed.slice(7).matchAll(/([A-Z]+):((?:\\.|[^;\\])*);/gi)].map(m => [m[1].toUpperCase() === 'N' ? 'FN' : m[1].toUpperCase(), m[1].toUpperCase() === 'N' ? m[2].split(',').reverse().join(' ').trim() : m[2], '']); const names = { FN: 'name', ORG: 'org', TITLE: 'job', TEL: 'tel', EMAIL: 'email', URL: 'url', ADR: 'address', NOTE: 'note' }, rows = []; if (!list.some(x => x[0] === 'FN')) list = list.map(x => (x[0] === 'N' ? ['FN', x[1].split(';').slice(0, 2).reverse().join(' '), ''] : x));
    for (const [k, v] of list) if (names[k]) { const s = unesc(k === 'ADR' || k === 'ORG' ? v.split(/(?<!\\);/).filter(Boolean).join(', ') : v).trim(); if (s) rows.push([names[k], s.replace(/^tel:/i, '')]); } const file = head === 'mecard' ? ['BEGIN:VCARD', 'VERSION:3.0', ...rows.map(([k, v]) => `${Object.keys(names).find(x => names[x] === k)}:${k === 'address' ? ';;' : ''}${vesc(v)}`), 'END:VCARD'].join('\r\n') : trimmed; return { ...plain, kind: 'contact', rows, file: { name: 'contact.vcf', type: 'text/vcard', text: file + '\r\n' } };
  }
  if (/^BEGIN:(VEVENT|VCALENDAR)/i.test(trimmed)) { const g = Object.fromEntries(card(trimmed).map(([k, v]) => [k, unesc(v)])), at = s => (s ? s.replace(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d*(Z?))?.*$/, (_, y, m, d, h, i, z) => `${y}-${m}-${d}${h ? ` ${h}:${i}${z ? ' UTC' : ''}` : ''}`) : ''); let body = trimmed; if (!/^BEGIN:VCALENDAR/i.test(body)) { if (!/^UID:/im.test(body)) body = body.replace(/^BEGIN:VEVENT/i, m => `${m}\r\nUID:${(g.DTSTART ?? '').replace(/\W/g, '')}-${[...trimmed].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7)}@qr\r\nDTSTAMP:${(g.DTSTART ?? '').slice(0, 8) || '20250101'}T000000Z`); body = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SolversBoard Open//QR//EN\r\n${body}\r\nEND:VCALENDAR`; } return { ...plain, kind: 'event', rows: [['title', g.SUMMARY], ['start', at(g.DTSTART)], ['end', at(g.DTEND)], ['where', g.LOCATION], ['note', g.DESCRIPTION]].filter(x => x[1]), file: { name: 'event.ics', type: 'text/calendar', text: body.replace(/\r?\n/g, '\r\n') + '\r\n' } }; }
  if (head === 'tel') return { ...plain, kind: 'phone', rows: [['tel', trimmed.slice(4)]], open: 'tel:' + trimmed.slice(4).replace(/[^\d+*#]/g, '').replace(/#/g, '%23') };
  if (head === 'smsto' || head === 'sms') { const m = /^sms(?:to)?:([^:?]*)(?::|\?body=)?([\s\S]*)$/i.exec(trimmed); let body = m[2]; if (/\?body=/i.test(trimmed)) try { body = decodeURIComponent(body); } catch { /* keep as it is */ } return { ...plain, kind: 'sms', rows: [['tel', m[1]], ['message', body]].filter(x => x[1]), open: `sms:${m[1].replace(/[^\d+]/g, '')}${body ? '?body=' + encodeURIComponent(body) : ''}` }; }
  if (head === 'mailto') { try { const u = new URL(trimmed), q = new URLSearchParams(u.search.replace(/\+/g, '%2B')); return { ...plain, kind: 'email', rows: [['email', decodeURIComponent(u.pathname)], ['subject', q.get('subject')], ['message', q.get('body')]].filter(x => x[1]), open: u.href }; } catch { return plain; } }
  if (head === 'geo') { const m = /^geo:(-?[\d.]+),(-?[\d.]+)/i.exec(trimmed); if (m) return { ...plain, kind: 'place', rows: [['lat', m[1]], ['lng', m[2]]], open: `geo:${m[1]},${m[2]}` }; }
  if (/^www\.[^\s]+\.[^\s]+$/i.test(trimmed)) return understand('https://' + trimmed); return plain;
}

/* ---------- the look ---------- */
const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Contrast from 1 to 21; negative when the code is lighter than its background, which many scanners can't read. */
export const contrast = (ink, paper) => { const a = lum(ink), b = lum(paper); return a <= b ? (b + 0.05) / (a + 0.05) : -(a + 0.05) / (b + 0.05); };
const r3 = v => Math.round(v * 1000) / 1000;
function rounded(x, y, w, h, [a, b, c, d]) { const arc = (r, ex, ey) => (r ? `a${r} ${r} 0 0 1 ${ex} ${ey}` : ''); return `M${r3(x + a)} ${r3(y)}h${r3(w - a - b)}${arc(b, b, b)}v${r3(h - b - c)}${arc(c, -c, c)}h${r3(-(w - c - d))}${arc(d, -d, -d)}v${r3(-(h - d - a))}${arc(a, a, -a)}z`; }
/** Everything needed to draw a code, measured in dots: { w, h, path, logo: { x, y, size }, caption: { y, size } }. path is the dots (touching ones overlap a little, so no hairlines show); eyes is the three corners and uses the even-odd rule. */
export function shapes(qr, { dots = 'square', logo = '', logoSize = 20, caption = '' }) {
  const n = qr.size, q = 4, eye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7), hole = logo ? Math.min(Math.round(n * logoSize / 100) | 1, n - 16) + 2 : 0, from = (n - hole) / 2, inHole = (x, y) => hole && x >= from && x < from + hole && y >= from && y < from + hole, on = (x, y) => qr.dark(x, y) && !inHole(x, y); let path = '', eyes = '';
  if (dots === 'square') { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) { let w = 1; while (on(x + w, y)) w++; path += `M${x + q} ${y + q}h${w}v1h${-w}z`; x += w; } }
  else { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y) && !eye(x, y)) { if (dots === 'dots') { path += rounded(x + q + 0.04, y + q + 0.04, 0.92, 0.92, [0.46, 0.46, 0.46, 0.46]); continue; } const l = on(x - 1, y), r = on(x + 1, y), u = on(x, y - 1), d = on(x, y + 1); path += rounded(x + q, y + q, r ? 1.02 : 1, d ? 1.02 : 1, [l || u ? 0 : 0.5, r || u ? 0 : 0.5, r || d ? 0 : 0.5, l || d ? 0 : 0.5]); } for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) eyes += rounded(x + q, y + q, 7, 7, [2, 2, 2, 2]) + rounded(x + q + 1, y + q + 1, 5, 5, [1.2, 1.2, 1.2, 1.2]) + rounded(x + q + 2, y + q + 2, 3, 3, [0.9, 0.9, 0.9, 0.9]); }
  const w = n + q * 2, size = w * 0.085; return { w, h: caption ? w + size * 1.25 : w, path, eyes, logo: hole ? { x: q + from + 1, y: q + from + 1, size: hole - 2 } : null, caption: caption ? { y: w - 1.2 + size * 0.8, size } : null };
}
const xml = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** ratio: width / height of the logo. */
export function toSvg(qr, look, ratio = 1) { const s = shapes(qr, look), h = r3(s.h), logo = s.logo, W = logo && Math.min(1, ratio) * logo.size, H = logo && Math.min(1, 1 / ratio) * logo.size; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${h}" width="${s.w * 10}" height="${Math.round(h * 10)}">${look.clear ? '' : `<rect width="${s.w}" height="${h}" fill="${look.paper}"/>`}<path fill="${look.ink}"${look.dots === 'square' ? ' shape-rendering="crispEdges"' : ''} d="${s.path}"/>${s.eyes ? `<path fill="${look.ink}" fill-rule="evenodd" d="${s.eyes}"/>` : ''}${logo ? `<image x="${r3(logo.x + (logo.size - W) / 2)}" y="${r3(logo.y + (logo.size - H) / 2)}" width="${r3(W)}" height="${r3(H)}" href="${xml(look.logo)}"/>` : ''}${s.caption ? `<text x="${s.w / 2}" y="${r3(s.caption.y)}" font-family="system-ui, Arial, sans-serif" font-weight="700" font-size="${r3(s.caption.size)}" text-anchor="middle" fill="${look.ink}"${look.captionWide ? ` textLength="${r3(s.w - 4)}" lengthAdjust="spacingAndGlyphs"` : ''}>${xml(look.caption)}</text>` : ''}</svg>`; }
/** The smallest width in centimetres that phones read easily from about 25 cm away. */
export const printWidth = size => Math.max(2, Math.ceil((size + 8) * 0.05 * 2) / 2);
export const fileName = (kind, fields) => 'qr-' + (String(fields[{ link: 'url', text: 'text', wifi: 'ssid', contact: 'first', event: 'title', email: 'email' }[kind]] ?? '').replace(/^https?:\/\/(www\.)?/, '').normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 40) || kind).toLowerCase();

/** Makes saved or restored codes safe to use, or null. */
export function clean(d) {
  if (!d || typeof d !== 'object' || !KINDS[d.kind] || typeof d.id !== 'string') return null; const n = newCode(d.id.slice(0, 40)), l = d.look ?? {}, hex = (v, or) => (/^#[\da-f]{6}$/i.test(v) ? v : or); n.kind = d.kind; for (const k of KINDS[d.kind]) { const v = d.fields?.[k]; if (typeof v === 'string') n.fields[k] = v.slice(0, 3000); else if (typeof v === 'boolean') n.fields[k] = v; }
  n.look = { ink: hex(l.ink, n.look.ink), paper: hex(l.paper, n.look.paper), clear: l.clear === true, dots: ['square', 'rounded', 'dots'].includes(l.dots) ? l.dots : 'square', logo: typeof l.logo === 'string' && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(l.logo) && l.logo.length < 4e5 ? l.logo : '', logoSize: Math.min(26, Math.max(12, Number(l.logoSize) || 20)), caption: typeof l.caption === 'string' ? l.caption.slice(0, 60) : '', level: ['M', 'Q', 'H'].includes(l.level) ? l.level : 'M' }; n.name = typeof d.name === 'string' ? d.name.slice(0, 80) : ''; n.changed = Number(d.changed) || 0; return n;
}
export const readBackup = d => (d?.app === 'qr-code-maker' && Array.isArray(d.codes) ? d.codes.map(clean).filter(Boolean) : null);
