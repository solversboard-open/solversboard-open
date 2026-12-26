// Reading word lists: one word or pair on each line, "word: clue", "word - clue", "word = clue" or two columns from Excel.
const cut = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
/** The signs of a word as people count them, so ẹ́ is one. */
export const signs = s => (cut ? [...cut.segment(s.normalize('NFC'))].map(x => x.segment) : [...s.normalize('NFC')]);
export const loud = s => s.toLocaleUpperCase().normalize('NFC');
/** Letters without their marks: É becomes E. */
export const bare = s => s.normalize('NFD').replace(/\p{M}+/gu, '').replace(/[ØøŁłĐđƁɓƊɗƘƙƳƴ]/g, c => ({ Ø: 'O', ø: 'o', Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', Ɓ: 'B', ɓ: 'b', Ɗ: 'D', ɗ: 'd', Ƙ: 'K', ƙ: 'k', Ƴ: 'Y', ƴ: 'y' })[c]);
export function readList(text, most = 200) { const out = []; for (const raw of String(text).split(/\r?\n/)) { const line = raw.replace(/^\s*(?:\d{1,3}[.)]|[-•*])\s+/, '').trim(); if (!line) continue; const m = /^([^\t]+)\t+(.+)$/.exec(line) ?? /^(.+?)\s*[:=]\s+(.+)$/.exec(line) ?? /^(.+?)\s+[-–—=]\s+(.+)$/.exec(line) ?? (/:\/\/|^\d+[:=]\d+$/.test(line) ? null : /^([^,]{1,60}?)\s*[=:]\s*(.+)$/.exec(line)); if (m) out.push({ word: m[1].trim().slice(0, 80), clue: m[2].trim().slice(0, 300) }); else for (const w of !/\s[-–]\s/.test(line) && /[,;]/.test(line) && line.split(/[,;]/).every(x => x.trim().length < 30) ? line.split(/[,;]/) : [line]) if (w.trim()) out.push({ word: w.trim().slice(0, 80), clue: '' }); if (out.length >= most) break; } return out.slice(0, most); }
/** The letters that go into boxes: no spaces, hyphens or signs. marks: keep É and the like. */
export const boxes = (word, marks = true) => signs(loud(marks ? word : bare(word))).filter(c => /[\p{L}\p{N}]/u.test(c));
/** Words for a grid: each once, with 2 letters or more. Returns { list: [{ word, clue, l }], left: [words that can't be used] }. */
export function forGrid(items, marks, most = 25) { const seen = new Set(), list = [], left = []; for (const x of items) { const l = boxes(x.word, marks), k = l.join(''); if (seen.has(k)) continue; seen.add(k); if (l.length < 2 || l.length > most) left.push(x.word); else list.push({ ...x, l }); } return { list, left }; }
