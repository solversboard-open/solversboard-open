// Money: reading what people type, and showing it. Amounts are whole small units (cents, kobo), so nothing is lost to rounding. (bill-splitter has an older copy of its own.)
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
