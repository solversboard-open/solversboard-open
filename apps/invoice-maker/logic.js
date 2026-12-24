// Money and document rules. No browser features, so it can be tested in Node. All sums use whole numbers, so nothing is lost to rounding.
export const KINDS = ['invoice', 'quote', 'receipt', 'order', 'delivery'];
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
/** A quantity or rate as text, without needless zeros. */
export const plain = (n, locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 4, numberingSystem: 'latn' }).format(Number(n) / 10000).replace(/[\u202f\u00a0]/g, ' ');

export const takesPaid = kind => kind === 'invoice' || kind === 'receipt';
/** Numbers are kept the English way. In places that write 1.234,50 this turns "1.234" into 1234 and "1,234" into 1.234. */
export const tidy = (v, comma) => { const s = v.trim(); return !comma ? v : /^[1-9]\d{0,2}\.\d{3}$/.test(s) ? s.replace('.', '') : /^\d{1,3},\d{3}$/.test(s) ? s.replace(',', '.') : v; };
export const hasContent = i => !!(i.text?.trim() || i.price?.trim());
/** All sums of a document, in small units of its currency. */
export function sums(doc) {
  const unit = 10n ** BigInt(decimals(doc.currency)), own = readNumber(doc.tax.rate) ?? 0n, items = doc.items.filter(hasContent);
  const lines = items.map(i => { const qty = i.qty?.trim() ? readNumber(i.qty) ?? 0n : 10000n, price = readNumber(i.price) ?? 0n, own_ = doc.mixed && i.tax?.trim() ? readNumber(i.tax) ?? own : own; return { text: i.text ?? '', qty, price, rate: own_ < 0n ? 0n : own_, amount: over(qty * price * unit, 100000000n) }; });
  const subtotal = lines.reduce((n, l) => n + l.amount, 0n), cut = readNumber(doc.discount.value) ?? 0n; let discount = doc.discount.type === 'percent' ? over(subtotal * cut, 1000000n) : over(cut * unit, 10000n); if (discount < 0n || subtotal <= 0n) discount = 0n; if (discount > subtotal) discount = subtotal > 0n ? subtotal : 0n;
  const groups = new Map(); for (const l of lines) groups.set(l.rate, (groups.get(l.rate) ?? 0n) + l.amount); let left = discount; const rates = [...groups.keys()].sort((a, b) => (a < b ? 1 : -1));
  const taxes = rates.map((rate, k) => { const all = groups.get(rate), share = k === rates.length - 1 ? left : subtotal ? over(discount * all, subtotal) : 0n; left -= share; const net = all - share; return { rate, net, tax: doc.included ? over(net * rate, 1000000n + rate) : over(net * rate, 1000000n) }; }).filter(g => g.rate > 0n);
  const tax = taxes.reduce((n, g) => n + g.tax, 0n), total = subtotal - discount + (doc.included ? 0n : tax), typed = takesPaid(doc.kind) ? readNumber(doc.paid) : null; const paid = doc.kind === 'receipt' && typed === null ? total : typed === null ? 0n : over(typed * unit, 10000n);
  return { lines, subtotal, discount, taxes, tax, total, paid, left: total - paid };
}

/** INV-009 -> INV-010. The next free number after the ones in use. */
export function nextNumber(last, used = []) {
  let n = last; const taken = new Set(used); for (let i = 0; i < 100000; i++) { const m = n.match(/^(.*?)(\d+)(\D*)$/s); n = m ? m[1] + String(BigInt(m[2]) + 1n).padStart(m[2].length, '0') + m[3] : n + '-2'; if (!taken.has(n)) return n; } return n;
}
const FIRST = { invoice: 'INV-001', quote: 'QUO-001', receipt: 'REC-001', order: 'PO-001', delivery: 'DN-001' };
/** docs: newest last. */
export function numberFor(kind, docs) { const same = docs.filter(d => d.kind === kind && d.number); const last = same.reduce((a, d) => (!a || (d.made ?? 0) >= (a.made ?? 0) ? d : a), null); return last ? nextNumber(last.number, same.map(d => d.number)) : FIRST[kind]; }
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dateText(s, locale) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); return m ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn', calendar: 'gregory' }).format(new Date(Date.UTC(+m[1], m[2] - 1, +m[3]))) : ''; }
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function newDoc(kind, docs = [], profile = {}) {
  const made = Date.now(); return { id: id(), kind, title: '', number: numberFor(kind, docs), date: today(), due: '', ref: '', from: { name: '', details: '', taxId: '', logo: '', ...profile.from }, to: { name: '', details: '' }, currency: profile.currency ?? 'USD', items: [{ text: '', qty: '1', price: '', tax: '' }], tax: { name: '', rate: '', ...profile.tax }, mixed: false, included: profile.included ?? false, discount: { value: '', type: 'percent' }, paid: '', method: '', payment: profile.payment ?? '', notes: '', color: profile.color ?? '#6d28d9', paper: profile.paper ?? 'a4', made, changed: made };
}
/** The same content as another kind, such as a quote that becomes an invoice. */
export function turnInto(doc, kind, docs) {
  const made = Date.now(), n = structuredClone(doc); Object.assign(n, { id: id(), kind, title: kind === doc.kind ? doc.title : '', number: numberFor(kind, docs), date: today(), due: '', made, changed: made, paid: '', settled: false }); delete n.done;
  if (kind !== doc.kind && doc.number) n.ref = doc.number; if ((kind === 'order') !== (doc.kind === 'order')) n.to = { name: '', details: '' };        // a supplier is not a customer
  return n;
}
/** What to remember for the next document. */
export const profileOf = d => ({ from: d.from, currency: d.currency, tax: d.tax, included: d.included, payment: d.payment, color: d.color, paper: d.paper });
export const worthSaving = d => !!(d.to.name.trim() || d.to.details.trim() || d.items.some(hasContent) || d.notes.trim());
export const isSettled = d => !!d.settled || (d.kind === 'invoice' && sums(d).total > 0n && sums(d).left <= 0n);

/** Puts a backup into what is already there. The newest version of each document wins. */
export function merge(now, extra) {
  const byId = new Map(now.docs.map(d => [d.id, d])); let changed = 0; for (const d of extra.docs) { const o = byId.get(d.id); if (!o || (d.changed ?? 0) > (o.changed ?? 0)) { byId.set(d.id, d); changed++; } }
  return { store: { ...now, profile: Object.keys(now.profile ?? {}).length ? now.profile : extra.profile ?? {}, docs: [...byId.values()], logos: { ...extra.logos, ...now.logos } }, changed };
}
const str = (v, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' ? String(v) : '');
/** Checks a backup file and keeps only what belongs. Null when it is something else. */
export function readBackup(data) {
  if (data?.app !== 'invoice-maker' || !Array.isArray(data.docs)) return null; const logos = Object.fromEntries(Object.entries(data.logos ?? {}).filter(([, v]) => typeof v === 'string' && /^data:image\/png;base64,[\w+/=]+$/.test(v)));
  const docs = data.docs.filter(d => d && KINDS.includes(d.kind)).map(d => { const e = newDoc(d.kind); return { ...e, id: str(d.id, 40) || e.id, title: str(d.title, 100), number: str(d.number, 60), date: str(d.date, 10), due: str(d.due, 10), ref: str(d.ref, 200), from: { name: str(d.from?.name, 200), details: str(d.from?.details), taxId: str(d.from?.taxId, 100), logo: str(d.from?.logo, 80) }, to: { name: str(d.to?.name, 200), details: str(d.to?.details) }, currency: CURRENCIES.includes(d.currency) ? d.currency : 'USD', items: (Array.isArray(d.items) ? d.items : []).slice(0, 2000).map(i => ({ text: str(i?.text), qty: str(i?.qty, 40), price: str(i?.price, 40), tax: str(i?.tax, 40) })), tax: { name: str(d.tax?.name, 60), rate: str(d.tax?.rate, 40) }, mixed: !!d.mixed, included: !!d.included, discount: { value: str(d.discount?.value, 40), type: d.discount?.type === 'amount' ? 'amount' : 'percent' }, paid: str(d.paid, 40), method: str(d.method, 200), payment: str(d.payment), notes: str(d.notes), color: /^#[\da-f]{6}$/i.test(d.color) ? d.color : e.color, paper: d.paper === 'letter' ? 'letter' : 'a4', settled: !!d.settled, done: !!d.done, made: +d.made || 0, changed: +d.changed || 0 }; });
  const last = docs.reduce((a, d) => (!a || d.changed > a.changed ? d : a), null); return { docs, logos, profile: last ? profileOf(last) : {} };
}
export const fileName = d => [d.number, d.to.name].map(s => s.trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')).filter(Boolean).join(' ').slice(0, 100) + '.pdf';
