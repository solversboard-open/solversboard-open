// What can become what, and names. No browser features, so it can be tested in Node.
const KINDS = {
  image: ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'avif', 'ico', 'svg', 'heic', 'heif', 'tif', 'tiff'], video: ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'avi', 'wmv', 'flv', 'mpg', 'mpeg', '3gp'], audio: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'weba', 'wma', 'aif', 'aiff', 'amr'],
  pdf: ['pdf'], docx: ['docx'], md: ['md', 'markdown'], html: ['html', 'htm'], txt: ['txt'], csv: ['csv', 'tsv'], xlsx: ['xlsx', 'xlsm'], json: ['json'],
};
const TO = { image: ['jpg', 'png', 'webp', 'pdf', 'gif', 'ico', 'bmp'], video: ['mp4', 'webm', 'gif', 'mp3', 'm4a', 'wav'], audio: ['mp3', 'm4a', 'wav'], pdf: ['jpg', 'png', 'txt'], docx: ['html', 'md', 'txt'], md: ['docx', 'html', 'txt'], html: ['docx', 'md', 'txt'], txt: ['docx', 'html'], csv: ['xlsx', 'json'], xlsx: ['csv', 'json'], json: ['csv', 'xlsx'] };
const SAME = { jpeg: 'jpg', jfif: 'jpg', htm: 'html', markdown: 'md' };
export const LABELS = { jpg: 'JPG picture', png: 'PNG picture', webp: 'WebP picture', gif: 'GIF', ico: 'ICO icon', bmp: 'BMP picture', pdf: 'PDF', mp4: 'MP4 video', webm: 'WebM video', mp3: 'MP3 sound', m4a: 'M4A sound', wav: 'WAV sound', txt: 'Plain text', html: 'Web page', md: 'Markdown', docx: 'Word (DOCX)', xlsx: 'Excel (XLSX)', csv: 'CSV table', json: 'JSON data' };
export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon', bmp: 'image/bmp', pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', txt: 'text/plain', html: 'text/html', md: 'text/markdown', csv: 'text/csv', json: 'application/json' };
export const extension = name => (name.match(/\.([^.\\/]+)$/)?.[1] ?? '').toLowerCase();
/** 'image', 'video', ... or null. */
export function kindOf(name, type = '') {
  const e = extension(name), k = Object.keys(KINDS).find(x => KINDS[x].includes(e)); if (k) return k === 'video' && e === 'webm' && type.startsWith('audio/') ? 'audio' : k;
  const t = type.split(';')[0]; return Object.keys(MIME).find(x => MIME[x] === t && TO[x]) ?? (/^(image|video|audio)\//.exec(t)?.[1] ?? null);
}
export function targets(name, kind) { const e = SAME[extension(name)] ?? extension(name); return (TO[kind] ?? []).filter(t => t !== e); }
export function outputName(name, to, extra = '') { return (name.replace(/\.[^.]*$/, '') || 'file') + (extra && '-' + extra) + '.' + to; }
/** Adds (2), (3)... so two results never share a name. */
export function uniqueNames(names) { const used = new Set(); return names.map(n => { const [, a, b] = n.match(/^(.*?)(\.[^.]*)?$/s); let v = n; for (let k = 2; used.has(v.toLowerCase()); k++) v = `${a} (${k})${b ?? ''}`; used.add(v.toLowerCase()); return v; }); }
export function formatBytes(n) { return n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : (n / 1e9).toFixed(2) + ' GB'; }
/** Text of unknown origin: UTF-8 or UTF-16 when it is valid, otherwise the old Windows alphabet. */
export function readable(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
/** Lines of text from the loose pieces a PDF page holds: [{ str, x, y, w, h, end }]. */
export function pageText(items) {
  let s = '', last = null; const lines = [];
  for (const t of items) { if (!t.str.trim()) continue; const l = lines.at(-1); if (l && Math.abs(l[0].y - t.y) <= Math.max(4, l[0].h) * 0.5) l.push(t); else lines.push([t]); }
  // Letters in a different font can be stored out of order, so each line is read from left to right (not for Arabic and Hebrew).
  for (const l of lines) if (!l.some(t => /[\u0590-\u08ff\ufb1d-\ufefc]/.test(t.str))) l.sort((a, b) => a.x - b.x);
  for (const t of lines.flat()) { if (last && t.str) { const size = Math.max(4, last.h || t.h), drop = Math.abs(t.y - last.y); if (drop > size * 0.5) s = s.replace(/[ \t]+$/, '') + (drop > size * 1.9 ? '\n\n' : '\n'); else if (t.x - (last.x + last.w) > size * 0.15 && !/\s$/.test(s) && !/^\s/.test(t.str)) s += t.x - (last.x + last.w) > size * 1.5 ? '\t' : ' '; } if (t.str) { s += t.str; last = t; } }
  return s.trim();
}
