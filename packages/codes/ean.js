// Makes the barcodes on shop goods: EAN-13, UPC-A (12 digits) and EAN-8. No browser features, so it also runs in Node.
const L = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' '), FIRST = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' '), flip = s => s.replace(/./g, c => 1 - c), back = s => [...s].reverse().join('');
/** The last digit, worked out from the ones before it. */
export function checkDigit(s) { let n = 0; [...s].reverse().forEach((c, i) => { n += c * (i % 2 ? 1 : 3); }); return String((10 - n % 10) % 10); }
/** Text to a full number with its last digit, or null. 7, 11 or 12 digits get the last one added; a wrong last digit is refused. */
export function readEan(text) { const s = String(text).replace(/[\s-]/g, ''); if (!/^\d+$/.test(s)) return null; if (s.length === 7 || s.length === 11) return s + checkDigit(s); if (![8, 12, 13].includes(s.length)) return null; if (checkDigit(s.slice(0, -1)) === s.at(-1)) return s; return s.length === 12 ? s + checkDigit(s) : null; }
/** { bits: 95 or 67 modules as 0 and 1, digits, long: which modules reach lower } or null. */
export function makeEan(text) {
  const digits = readEan(text); if (!digits) return null; if (digits.length === 8) return { digits, bits: '101' + [...digits.slice(0, 4)].map(c => L[c]).join('') + '01010' + [...digits.slice(4)].map(c => flip(L[c])).join('') + '101', long: i => i < 3 || i > 63 || (i > 30 && i < 36) };
  const s = digits.padStart(13, '0'); return { digits, bits: '101' + [...s.slice(1, 7)].map((c, i) => (FIRST[s[0]][i] === 'L' ? L[c] : back(flip(L[c])))).join('') + '01010' + [...s.slice(7)].map(c => flip(L[c])).join('') + '101', long: i => i < 3 || i > 91 || (i > 44 && i < 50) };
}
