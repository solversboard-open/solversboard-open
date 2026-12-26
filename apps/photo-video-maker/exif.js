// Reads the date a photo was taken from its hidden Exif part, and writes that date (nothing else) into a new JPEG. No browser features.
const word = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
/** "2026-03-15T14:25" or ''. b: the first (or last) part of a file; JPEG, WebP, PNG, HEIC and TIFF keep the date in the same way. */
export function dateTaken(b) {
  for (let i = 0; i < b.length - 12; i++) {
    const little = b[i] === 0x49 && b[i + 1] === 0x49 && b[i + 2] === 42 && b[i + 3] === 0, big = b[i] === 0x4d && b[i + 1] === 0x4d && b[i + 2] === 0 && b[i + 3] === 42; if (!little && !big) continue; const at = b.subarray(i), v = new DataView(at.buffer, at.byteOffset, at.length), u16 = p => (p + 2 <= at.length ? v.getUint16(p, little) : 0), u32 = p => (p + 4 <= at.length ? v.getUint32(p, little) : 0), found = {};
    const dir = p => { const n = u16(p); if (n > 200) return; for (let k = 0; k < n; k++) { const e = p + 2 + k * 12, tag = u16(e); if (tag === 0x8769 && !found.deep) { found.deep = true; dir(u32(e + 8)); } if ([0x9003, 0x9004, 0x132].includes(tag) && u16(e + 2) === 2) { const o = u32(e + 8), s = o + 19 <= at.length ? word(at, o, 19) : ''; const m = /^(\d{4})[:\-/](\d\d)[:\-/](\d\d)[ T](\d\d):(\d\d)/.exec(s); if (m && +m[1] > 1970 && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) found[tag] = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`; } } };
    dir(u32(4)); const d = found[0x9003] ?? found[0x9004] ?? found[0x132]; if (d) return d;
  } return '';
}
/** The JPEG with only the date taken in it. when: "2026-03-15T14:25". */
export function writeDate(jpeg, when) {
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(when ?? ''); if (!m || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg; const text = `${m[1]}:${m[2]}:${m[3]} ${m[4] ?? '12'}:${m[5] ?? '00'}:00\0`, t = new Uint8Array(8 + 2 + 24 + 4 + 2 + 12 + 4 + 20), v = new DataView(t.buffer), entry = (p, tag, type, n, val) => { v.setUint16(p, tag); v.setUint16(p + 2, type); v.setUint32(p + 4, n); v.setUint32(p + 8, val); };
  t.set([0x4d, 0x4d, 0, 42, 0, 0, 0, 8]); v.setUint16(8, 2); entry(10, 0x132, 2, 20, 56); entry(22, 0x8769, 4, 1, 38); v.setUint32(34, 0); v.setUint16(38, 1); entry(40, 0x9003, 2, 20, 56); v.setUint32(52, 0); [...text].forEach((c, i) => { t[56 + i] = c.charCodeAt(0); });
  const head = Uint8Array.of(0xff, 0xe1, 0, 0, 69, 120, 105, 102, 0, 0), size = t.length + 8; head[2] = size >> 8; head[3] = size & 255; const out = new Uint8Array(jpeg.length + head.length + t.length); let cut = 2; if (jpeg[2] === 0xff && jpeg[3] === 0xe0) cut = 4 + (jpeg[4] << 8 | jpeg[5]); /* after the JFIF part */ out.set(jpeg.subarray(0, cut)); out.set(head, cut); out.set(t, cut + head.length); out.set(jpeg.subarray(cut), cut + head.length + t.length); return out;
}
