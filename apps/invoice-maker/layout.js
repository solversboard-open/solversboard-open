// Puts a document on paper. Used for both the preview and the PDF.
import { Paper, A4, LETTER } from './paper.js';
import { sums, money, plain, dateText, decimals, takesPaid } from './logic.js';
import { t } from './words.js';

const INK = '#1c1530', SOFT = '#645c78', LINE = '#ddd8e8', M = 46;
const NAME = { invoice: 'pInvoice', quote: 'pQuote', receipt: 'pReceipt', order: 'pOrder', delivery: 'pDelivery' }, WHO = { invoice: 'pBill', quote: 'pFor', receipt: 'pFromWhom', order: 'pSupplier', delivery: 'pDeliver' }, WHEN = { invoice: 'pDue', quote: 'pUntil', order: 'pWanted', delivery: 'pWanted' };
export const headingOf = d => d.title.trim() || t(NAME[d.kind]);

/** logo: a canvas or null. */
export function lay(doc, fonts, logo, locale) {
  const p = new Paper(fonts, doc.paper === 'letter' ? LETTER : A4).page(), W = p.w, R = W - M, end = p.h - 58, s = sums(doc), priced = doc.kind !== 'delivery', cash = n => money(n, doc.currency, locale), unit = 10n ** BigInt(decimals(doc.currency)), price = n => (n * unit % 10000n ? plain(n, locale) : cash(n * unit / 10000n)), paid = takesPaid(doc.kind) && doc.paid.trim(); let y = M;
  const lines = (text, x, room, o = {}) => { for (const l of p.wrap(text, room, o.size ?? 9.5, o.bold)) { room_(1.45 * (o.size ?? 9.5)); y += 1.45 * (o.size ?? 9.5); p.text(l, x, y - 0.4 * (o.size ?? 9.5), { color: INK, size: 9.5, ...o }); } }, room_ = h => { if (y + h > end) { p.page(); y = M; } };

  // top: logo and business on the left, what this is on the right
  const half = (R - M) * 0.52; if (logo) { const k = Math.min(170 / logo.width, 62 / logo.height), w = logo.width * k, h = logo.height * k; p.picture(logo, M, y, w, h); y += h + 12; }
  if (doc.from.name.trim()) lines(doc.from.name.trim(), M, half, { size: logo ? 11.5 : 17, bold: true }); if (doc.from.details.trim()) { y += 2; lines(doc.from.details.trim(), M, half, { color: SOFT }); } if (doc.from.taxId.trim()) lines(doc.from.taxId.trim(), M, half, { color: SOFT });
  const leftEnd = y, room = (R - M) * 0.44; y = M; let size = 25; const title = headingOf(doc); while (size > 14 && p.width(title, size, true) > room) size--; for (const l of p.wrap(title, room, size, true)) { y += size; p.text(l, R, y - 2, { size, bold: true, color: doc.color, align: 'right' }); y += 4; } y += 8;
  const facts = [[t('pNumber'), doc.number.trim()], [t('pDate'), dateText(doc.date, locale)], [WHEN[doc.kind] && t(WHEN[doc.kind]), dateText(doc.due, locale)], [t('pRef'), doc.ref.trim()]].filter(f => f[0] && f[1]);
  for (const [k, v] of facts) p.wrap(v, room - 80, 9.5, true).forEach((l, i) => { y += 14; if (!i) p.text(k, R - room, y - 4, { color: SOFT, size: 9.5 }); p.text(l, R, y - 4, { color: INK, bold: true, size: 9.5, align: 'right' }); });
  y = Math.max(y, leftEnd) + 24;
  if (doc.to.name.trim() || doc.to.details.trim()) { lines(t(WHO[doc.kind]), M, half, { size: 8.5, bold: true, color: doc.color }); y += 1; if (doc.to.name.trim()) lines(doc.to.name.trim(), M, half, { size: 11.5, bold: true }); if (doc.to.details.trim()) lines(doc.to.details.trim(), M, half, { color: SOFT }); y += 22; }

  // items
  const mixed = priced && doc.mixed, most = (list, least) => Math.max(least, ...list.map(v => p.width(v, 9.5) + 14)), qty = s.lines.map(l => plain(l.qty, locale)), cost = s.lines.map(l => price(l.price)), sum = s.lines.map(l => cash(l.amount)), rate = s.lines.map(l => plain(l.rate, locale) + '%');
  const wide = { sum: priced ? most([...sum, t('pAmount') + ' '], 70) : 0, rate: mixed ? most([...rate, t('pTax')], 44) : 0, cost: priced ? most([...cost, t('pPrice')], 64) : 0, qty: most([...qty, t('pQty')], 40) }, at = {}; let x = R; for (const k of ['sum', 'rate', 'cost', 'qty']) { at[k] = x; x -= wide[k]; } const text = Math.max(90, x - M - 8);
  const head = () => { y += 14; const o = { size: 8.5, bold: true, color: doc.color, align: 'right' }; p.text(t('pItem'), M, y - 4, { ...o, align: 'left' }); p.text(t('pQty'), at.qty, y - 4, o); if (priced) { p.text(t('pPrice'), at.cost, y - 4, o); if (mixed) p.text(t('pTax'), at.rate, y - 4, o); p.text(t('pAmount'), at.sum, y - 4, o); } y += 3; p.box(M, y, R - M, 1.2, doc.color); y += 5; };
  if (s.lines.length) {
    room_(60); head();
    s.lines.forEach((l, i) => {
      const rows = p.wrap(l.text.trim(), text, 9.5); if (y + Math.min(rows.length, 3) * 13.5 + 8 > end) { p.page(); y = M; head(); } y += 13.5; p.text(qty[i], at.qty, y - 3, { size: 9.5, color: INK, align: 'right' }); if (priced) { p.text(cost[i], at.cost, y - 3, { size: 9.5, color: INK, align: 'right' }); if (mixed) p.text(rate[i], at.rate, y - 3, { size: 9.5, color: SOFT, align: 'right' }); p.text(sum[i], at.sum, y - 3, { size: 9.5, color: INK, align: 'right' }); }
      rows.forEach((r, k) => { if (k) { if (y + 13.5 > end) { p.page(); y = M; head(); } y += 13.5; } p.text(r, M, y - 3, { size: 9.5, color: INK }); }); y += 5; p.box(M, y, R - M, 0.6, LINE); y += 4;
    });
  }

  // totals
  if (priced && s.lines.length) {
    const name = doc.tax.name.trim() || t('pDefaultTax'), list = []; if (s.discount || s.taxes.length) list.push([t('pSubtotal'), cash(s.subtotal)]);
    if (s.discount) list.push([t('pDiscount') + (doc.discount.type === 'percent' ? ` ${doc.discount.value.trim().replace(/%/g, '')}%` : ''), cash(-s.discount)]); for (const g of s.taxes) list.push([doc.included ? t('pIncl', { tax: `${name} ${plain(g.rate, locale)}%` }) : `${name} ${plain(g.rate, locale)}%`, cash(g.tax)]);
    const later = paid || doc.kind === 'receipt' ? [[t('pPaid'), cash(s.paid)], ...(s.left !== 0n ? [[t('pLeft'), cash(s.left), true]] : [])] : [], from = R - Math.max(200, 24 + Math.max(...[...list, ...later].map(([a, b]) => p.width(a, 9.5) + p.width(b, 9.5)), 0), 24 + p.width(`${t('pTotal')} (${doc.currency})`, 12.5, true) + p.width(cash(s.total), 12.5, true));
    room_((list.length + later.length) * 16 + 44); y += 6; const row = ([a, b, strong]) => { y += 16; p.text(a, from, y - 4, { size: 9.5, bold: !!strong, color: strong ? INK : SOFT }); p.text(b, R, y - 4, { size: 9.5, bold: !!strong, color: INK, align: 'right' }); }; list.forEach(row);
    y += 5; p.box(from, y, R - from, 1.2, doc.color); y += 21; p.text(`${t('pTotal')} (${doc.currency})`, from, y - 4, { size: 12.5, bold: true, color: INK }); p.text(cash(s.total), R, y - 4, { size: 12.5, bold: true, color: INK, align: 'right' }); later.forEach(row);
  }
  const part = (k, v) => { if (!v.trim()) return; room_(44); y += 18; lines(t(k), M, R - M, { size: 8.5, bold: true, color: doc.color }); y += 1; lines(v.trim(), M, (R - M) * 0.8); };
  if (doc.kind === 'receipt' || paid) part('pMethod', doc.method); if (['invoice', 'quote', 'order'].includes(doc.kind)) part('pPay', doc.payment); part('pNotes', doc.notes);
  if (doc.kind === 'delivery') { room_(80); y += 58; const w = (R - M - 30) / 3; ['pGot', 'pSign', 'pDate'].forEach((k, i) => { const a = M + i * (w + 15); p.box(a, y, w, 0.8, SOFT); p.text(t(k), a, y + 13, { size: 8.5, color: SOFT }); }); }
  if (p.pages.length > 1) p.pages.forEach((_, i) => { p.text(t('pPage', { n: i + 1, all: p.pages.length }), R, p.h - 30, { size: 8.5, color: SOFT, align: 'right', page: i }); p.text([headingOf(doc), doc.number.trim()].filter(Boolean).join(' '), M, p.h - 30, { size: 8.5, color: SOFT, page: i }); });
  return p;
}
