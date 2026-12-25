// A design as plain data, and putting finished pages on other sheets. No browser features, so it can be tested in Node.
export const KINDS = ['letter', 'notice', 'poster', 'lost', 'sign'];
export const LOOKS = { letter: ['line', 'center', 'side', 'band', 'classic'], notice: ['line', 'frame', 'plain'], poster: ['band', 'full', 'frame', 'plain'], lost: ['band', 'full', 'frame', 'plain'], sign: ['full', 'frame', 'plain'] };
/** In points. square and tall are for phones: 1080 dots wide. */
export const SIZES = { a4: [595.276, 841.89], letter: [612, 792], a3: [841.89, 1190.551], a5: [419.528, 595.276], square: [810, 810], tall: [607.5, 1080] };
export const SCREEN = ['square', 'tall'];
export const FACES = ['plain', 'serif', 'script'];
export const SYMBOLS = ['none', 'left', 'right', 'up', 'down', 'warning', 'ban', 'info'];
export const PRINTS = ['one', 'two', 'four', 'big4', 'big9'];
export const COLORS = ['#6d28d9', '#1d4ed8', '#0f766e', '#15803d', '#b42318', '#c2410c', '#a21caf', '#17121f'];
export const PHOTOS = 4;
/** Every text field and its longest length. */
export const FIELDS = { org: 120, tagline: 160, address: 300, contact: 200, web: 200, reg: 300, ref: 80, date: 60, to: 600, subject: 200, body: 12000, closing: 80, signer: 100, role: 120, top: 120, title: 160, sub: 240, points: 1500, price: 60, old: 60, when: 160, where: 240, reward: 100, phone: 120, link: 400 };
const FLAGS = { qr: false, tear: false, crop: false, ruled: false, land: false }, str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), pic = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : ''), pick = (l, v, or = l[0]) => (l.includes(v) ? v : or);
export function fresh(id, more = {}) { return { id, changed: 0, name: '', kind: 'poster', look: 'band', color: COLORS[0], face: 'plain', paper: 'a4', print: 'one', symbol: 'none', letters: 11, logo: '', sign: '', photos: [], ...FLAGS, ...Object.fromEntries(Object.keys(FIELDS).map(k => [k, ''])), ...more }; }
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id) return null; const e = fresh(d.id.slice(0, 60)); e.changed = Number.isFinite(d.changed) && d.changed > 0 ? d.changed : 0; e.name = str(d.name, 100); e.kind = pick(KINDS, d.kind, 'poster'); e.look = pick(LOOKS[e.kind], d.look); e.color = /^#[0-9a-f]{6}$/i.test(d.color ?? '') ? d.color.toLowerCase() : COLORS[0]; e.face = pick(FACES, d.face); e.paper = pick(Object.keys(SIZES), d.paper); if (e.kind === 'letter' && !['a4', 'letter', 'a5'].includes(e.paper)) e.paper = 'a4'; e.print = pick(PRINTS, d.print); e.symbol = pick(SYMBOLS, d.symbol); e.letters = [10, 11, 12, 13].includes(d.letters) ? d.letters : 11; for (const k of Object.keys(FLAGS)) e[k] = d[k] === true; e.logo = pic(d.logo); e.sign = pic(d.sign); e.photos = (Array.isArray(d.photos) ? d.photos : []).map(pic).filter(Boolean).slice(0, PHOTOS); for (const [k, n] of Object.entries(FIELDS)) e[k] = str(d[k], n); return e;
}
/** Which parts each kind has, in the order of the form. */
export const USES = {
  letter: ['org', 'tagline', 'logo', 'address', 'contact', 'web', 'reg', 'date', 'ref', 'to', 'subject', 'body', 'closing', 'signer', 'role', 'sign', 'ruled'],
  notice: ['title', 'to', 'date', 'sub', 'body', 'signer', 'role', 'sign', 'org', 'tagline', 'logo', 'address', 'contact', 'web'],
  poster: ['top', 'title', 'sub', 'price', 'old', 'points', 'body', 'when', 'where', 'photos', 'crop', 'phone', 'link', 'qr', 'tear', 'org', 'logo', 'address', 'contact'],
  lost: ['top', 'title', 'sub', 'photos', 'crop', 'body', 'when', 'where', 'reward', 'phone', 'link', 'qr', 'tear'],
  sign: ['symbol', 'title', 'sub', 'body', 'org', 'logo'],
};
/** The design with only the parts its kind has. A letterhead without a letter is only a letterhead. */
export function only(d) { const e = structuredClone(d), use = new Set(USES[d.kind]); if (d.kind === 'letter' && !d.body.trim()) for (const k of ['date', 'ref', 'to', 'subject', 'closing', 'signer', 'role', 'sign']) use.delete(k); for (const k of Object.keys(FIELDS)) if (!use.has(k)) e[k] = ''; for (const k of ['logo', 'sign']) if (!use.has(k)) e[k] = ''; if (!use.has('photos')) e.photos = []; for (const k of ['qr', 'tear', 'crop', 'ruled']) if (!use.has(k)) e[k] = false; if (!use.has('symbol')) e.symbol = 'none'; return e; }
/** A web address typed without https:// still has to open from the code. */
export const codeText = s => { s = s.trim(); return /^[\w-]+(\.[\w-]+)+([/?#:].*)?$/.test(s) && !s.includes('@') ? 'https://' + s : s; };
/** The sheet a PDF is printed on when a design is repeated or spread. */
export const sheetOf = d => (d.paper === 'letter' ? SIZES.letter : d.paper === 'a3' && !d.print.startsWith('big') ? SIZES.a3 : SIZES.a4);
/** The ways to print that suit this design. */
export const printsFor = d => (SCREEN.includes(d.paper) ? ['one'] : d.kind === 'letter' ? ['one', 'two', 'four'] : PRINTS);
export const picturesOf = d => [d.logo, d.sign, ...d.photos].filter(Boolean);
export const readBackup = d => { if (d?.app !== 'poster-maker' || !Array.isArray(d.docs)) return null; const l = d.docs.map(clean).filter(Boolean); return l.length ? l : null; };
export const pageSize = d => { const [w, h] = SIZES[d.paper]; return d.land && d.kind !== 'letter' && !SCREEN.includes(d.paper) ? [h, w] : [w, h]; };
/** Is there something to print? */
export const filled = x => { const d = only(x); return (d.kind === 'letter' ? ['org', 'contact', 'address', 'body'] : ['title', 'body', 'sub', 'points', 'price', 'phone', 'top', 'when', 'where']).some(k => d[k].trim()) || d.photos.length > 0 || (d.kind === 'letter' && !!d.logo) || (d.kind === 'sign' && d.symbol !== 'none'); };
/** Words in [brackets] that still have to be replaced. */
export const open = d => [...new Set(Object.keys(FIELDS).flatMap(k => only(d)[k].match(/\[[^\]\n]{1,40}\]/g) ?? []))];

/* ---------- on other sheets ---------- */
const move = (o, k, dx, dy) => { const X = v => v * k + dx, Y = v => v * k + dy; if (o.t === 'path') { let i = 0; return { ...o, d: o.d.replace(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g, n => (i++ % 2 ? Y(+n) : X(+n)).toFixed(3)), line: o.line * k }; } if (o.t === 'text') return { ...o, x: X(o.x), y: Y(o.y), size: o.size * k }; return { ...o, x: X(o.x), y: Y(o.y), w: o.w * k, h: o.h * k }; };
/** Several copies of every page on one sheet, with lines to cut along. */
export function copies(from, to, n, sheet) { from.pages.forEach((ops, i) => { const [w, h] = from.sizes[i], tall = h >= w, [a, b] = [Math.min(...sheet), Math.max(...sheet)], [cols, rows, W, H] = n === 2 ? (tall ? [2, 1, b, a] : [1, 2, a, b]) : [2, 2, ...(tall ? [a, b] : [b, a])], cw = W / cols, ch = H / rows, k = Math.min(cw / w, ch / h); to.page([W, H]); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (const o of ops) if (o.t !== 'link') to.add(move(o, k, x * cw + (cw - w * k) / 2, y * ch + (ch - h * k) / 2)); if (cols > 1) to.path(`M${W / 2} 0L${W / 2} ${H}`, '#b9b2c6', { line: 0.4 }); if (rows > 1) to.path(`M0 ${H / 2}L${W} ${H / 2}`, '#b9b2c6', { line: 0.4 }); }); }
/** One page spread over side × side sheets. They overlap a little, so they can be glued. Returns the size of the whole in points. */
export function spread(from, to, side, sheet) {
  const [w, h] = from.sizes[0], [a, b] = [Math.min(...sheet), Math.max(...sheet)], [W, H] = h >= w ? [a, b] : [b, a], m = 24, over = 20, pw = W - 2 * m, ph = H - 2 * m, tw = side * pw - (side - 1) * over, th = side * ph - (side - 1) * over, k = Math.min(tw / w, th / h), dx = (tw - w * k) / 2, dy = (th - h * k) / 2;
  for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) { to.page([W, H]); for (const o of from.pages[0]) if (o.t !== 'link') to.add(move(o, k, m + dx - c * (pw - over), m + dy - r * (ph - over))); for (const x of [[0, 0, W, m], [0, H - m, W, m], [0, 0, m, H], [W - m, 0, m, H]]) to.box(...x, '#ffffff'); to.path(`M${m} ${m}L${W - m} ${m}L${W - m} ${H - m}L${m} ${H - m}Z`, '#b9b2c6', { line: 0.4 }); to.text(String.fromCharCode(65 + r) + (c + 1), m, m - 8, { size: 9, color: '#5b5468' }); } return [w * k, h * k];
}
