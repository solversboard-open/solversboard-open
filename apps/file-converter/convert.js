// Runs one conversion. Returns { files: [{ name, blob }], notes: [text] }.
import { inspect, withSound } from './media.js';
import { examine, compress, repack, decodeSound, toStereo, canCompress, eachFrame, Friendly, Stopped } from './compress.js';
import { pickCodec, encode } from './encode.js';
import { writeBmp, writeIco, writePdf, writeWav, toInt16, pickColors, Gif } from './formats.js';
import { readDocx, writeDocx, readMarkdown, readText, readPage, toHtml, toMarkdown, toText } from './docs.js';
import { parseCsv, toCsv, rowsToObjects, objectsToRows, readXlsx, writeXlsx } from './sheets.js';
import { MIME, outputName, extension, readable, pageText } from './logic.js';

const QUALITY = { high: { q: 0.93, kbps: 192, dpi: 200, video: 'high' }, balanced: { q: 0.82, kbps: 128, dpi: 150, video: 'balanced' }, small: { q: 0.65, kbps: 96, dpi: 100, video: 'small' } }, RATE = 48000, MAX_PIXELS = 60e6;
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });      // lets the screen update; not slowed down in hidden tabs
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const bytesOf = async f => new Uint8Array(await f.arrayBuffer());

/** Encodes at once. canvas.toBlob may wait until the page is idle. */
function picture(c, type, q) {
  const url = c.toDataURL(MIME[type], q); if (!url.startsWith('data:' + MIME[type])) throw new Friendly(type === 'webp' ? 'This browser cannot make WebP pictures. Choose PNG or JPG.' : 'This picture is too large for your browser.');
  const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b;
}

/* ---------- pictures ---------- */
async function openPicture(file) {
  const e = extension(file.name);
  if (e !== 'svg' && file.type !== 'image/svg+xml') try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); return { source: b, w: b.width, h: b.height }; } catch { /* some kinds open only the other way */ }
  const url = URL.createObjectURL(e === 'svg' ? new Blob([await sizedSvg(file)], { type: 'image/svg+xml' }) : file), img = new Image();
  try { img.src = url; await img.decode(); } catch { throw new Friendly(/^(heic|heif)$/.test(e) ? 'This browser cannot open HEIC photos. Safari can. On an iPhone you can also choose Settings, Camera, Formats, Most Compatible for new photos.' : /^tiff?$/.test(e) ? 'This browser cannot open TIFF pictures. Safari can.' : 'This picture could not be opened. It may be damaged.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return { source: img, w: img.naturalWidth, h: img.naturalHeight };
}
/** Drawings have no real size: give them at least 1024 pixels on the longest side. */
async function sizedSvg(file) {
  const doc = new DOMParser().parseFromString(readable(await bytesOf(file)), 'image/svg+xml'), s = doc.documentElement; if (s.nodeName.toLowerCase() !== 'svg') throw new Friendly('This drawing could not be opened. It may be damaged.');
  const box = (s.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number), px = k => { const v = s.getAttribute(k) ?? ''; return /^[\d.]+(px)?$/.test(v.trim()) ? parseFloat(v) : 0; }; const w = px('width') || (box[2] > 0 ? box[2] : 300), h = px('height') || (box[3] > 0 ? box[3] : 150), k = Math.max(1, 1024 / Math.max(w, h));
  if (box.length !== 4) s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', Math.round(w * k)); s.setAttribute('height', Math.round(h * k)); return new XMLSerializer().serializeToString(doc);
}
async function fromPicture(file, to, q) {
  const p = await openPicture(file), notes = [], solid = ['jpg', 'pdf', 'bmp'].includes(to), k = Math.min(1, Math.sqrt(MAX_PIXELS / (p.w * p.h))), w = Math.max(1, Math.round(p.w * k)), h = Math.max(1, Math.round(p.h * k));
  const draw = (cw, ch, fit) => { const c = canvas(cw, ch), x = c.getContext('2d'); if (solid) { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); } x.imageSmoothingQuality = 'high'; const s = fit ? Math.min(cw / p.w, ch / p.h) : 0; if (fit) x.drawImage(p.source, (cw - p.w * s) / 2, (ch - p.h * s) / 2, p.w * s, p.h * s); else x.drawImage(p.source, 0, 0, cw, ch); return c; };
  if (k < 1) notes.push(`Very large, so it was reduced to ${w} × ${h} pixels.`); if (/^gif$/.test(extension(file.name))) notes.push('Only the first frame of a moving GIF is kept.'); let out;
  if (to === 'ico') { out = writeIco([16, 32, 48, 256].map(size => ({ size, png: picture(draw(size, size, true), 'png') }))); }
  else { const c = draw(w, h); if (to === 'bmp' || to === 'gif') { const d = c.getContext('2d').getImageData(0, 0, w, h).data; if (to === 'bmp') out = writeBmp(d, w, h); else { const g = new Gif(w, h, pickColors([d])); g.add(d); return { files: [{ name: outputName(file.name, to), blob: g.done() }], notes }; } } else if (to === 'pdf') out = writePdf(picture(c, 'jpg', q.q), w, h); else out = picture(c, to, q.q); c.width = 0; }
  p.source.close?.(); return { files: [{ name: outputName(file.name, to), blob: new Blob([out], { type: MIME[to] }) }], notes };
}

/* ---------- sound and video ---------- */
const NO_VIDEO = 'This kind of video file is not supported. The app opens MP4, MOV, WebM and MKV.';
async function soundOf(file, kind) {
  let m = null; try { m = await inspect(file); } catch (e) { if (kind === 'video') throw e; }
  if (kind === 'video' && !m) throw new Friendly(NO_VIDEO); if (m && !m.sound) throw new Friendly('There is no sound in this video.');
  try { if (m) return await decodeSound(m); } catch (e) { if (kind === 'video') throw new Friendly('This browser cannot read the sound in this video. It may also be too long.'); }
  try { return await toStereo(await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer())); } catch { throw new Friendly('This browser cannot read this sound file. It may be damaged, too long, or a kind this browser does not know.'); }
}
async function toSound(file, kind, to, q, hooks) {
  hooks.progress(0.02); const ch = await soundOf(file, kind); if (hooks.stopped()) throw new Stopped(); const done = (parts, type) => ({ files: [{ name: outputName(file.name, to), blob: parts instanceof Blob ? parts : new Blob(parts, { type }) }], notes: [] });
  if (to === 'wav') return done([writeWav(ch, RATE)], MIME.wav);
  if (to === 'm4a') { const codec = await pickCodec(['aac'], ch.length); if (!codec) throw new Friendly('This browser cannot make M4A sound. Choose MP3 or WAV, or use Chrome or Edge on Windows or Mac.'); return done(await withSound(null, await encode(ch, codec, p => hooks.progress(0.1 + p * 0.9), q.kbps * 1000))); }
  const enc = new lamejs.Mp3Encoder(ch.length, RATE, ch.length === 1 ? Math.max(64, q.kbps / 2) : q.kbps), parts = [], step = 1152 * 60, pcm = ch.map(c => toInt16(c));
  for (let at = 0; at < pcm[0].length; at += step) { const b = enc.encodeBuffer(...pcm.map(c => c.subarray(at, at + step))); if (b.length) parts.push(new Uint8Array(b)); hooks.progress(0.1 + 0.9 * at / pcm[0].length); await breathe(); if (hooks.stopped()) throw new Stopped(); }
  const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end)); return done(parts, MIME.mp3);
}
async function toVideo(file, to, q, hooks) {
  const m = await inspect(file); if (!m) throw new Friendly(NO_VIDEO); if (!m.video[0]) throw new Friendly('There is no video in this file, only sound. Choose MP3 or WAV.');
  const name = outputName(file.name, to), opusNote = 'This browser can only put Opus sound in MP4, which QuickTime and some older players cannot play.';
  const quick = await repack(m, to, hooks).catch(e => { if (e instanceof Stopped) throw e; console.warn(e); return null; });
  if (quick) return { files: [{ name, blob: quick.blob }], notes: ['The pictures were kept exactly as they were.', ...(quick.opus ? [opusNote] : []), ...(/hvc1|hev1/.test(m.video[0].codec) ? ['This video uses HEVC, which some devices cannot play.'] : [])] };
  if (!canCompress) throw new Friendly('This browser cannot convert video. Use the latest Chrome, Edge, Safari or Firefox on a computer.');
  const src = await examine(m, file.size), r = await compress(m, src, { quality: q.video, limit: 0, short: 4320, fps: 0, format: to, mute: false }, { progress: hooks.progress, stopped: hooks.stopped });
  return { files: [{ name, blob: r.blob }], notes: r.opus && to === 'mp4' ? [opusNote] : [] };
}
const GIF_RATE = 12.5, TOO_LATE = 'The GIF starts after the end of this video. Choose an earlier start.';
const gifResult = (file, g, n) => ({ files: [{ name: outputName(file.name, 'gif'), blob: g.done() }], notes: [`${g.w} × ${g.h} pixels, ${(n / GIF_RATE).toFixed(1)} seconds.`] });
/** Quick way: read the pictures directly. Null when this browser can't, so the slow way gets a try. */
async function quickGif(file, opts, hooks) {
  if (!canCompress) return null; let m, src; try { m = await inspect(file); if (!m) return null; if (!m.video[0]) throw new Friendly('There is no video in this file, only sound.'); src = await examine(m, file.size); } catch (e) { if (m && !m.video?.[0]) throw e; return null; }
  const from = opts.gifStart, to = Math.min(src.seconds, from + opts.gifLength); if (from >= src.seconds) throw new Friendly(TOO_LATE); const turned = src.turns % 2, W = turned ? src.h : src.w, H = turned ? src.w : src.h, k = Math.min(1, opts.gifWidth / W), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), n = Math.max(1, Math.round((to - from) * GIF_RATE)), x = canvas(w, h).getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
  const draw = f => { x.setTransform(1, 0, 0, 1, 0, 0); x.translate(w / 2, h / 2); x.rotate(src.turns * Math.PI / 2); const a = turned ? h : w, b = turned ? w : h; x.drawImage(f, -a / 2, -b / 2, a, b); return x.getImageData(0, 0, w, h).data; };
  /** Calls use(picture) once for each of `count` evenly spaced moments. */
  const visit = async (count, use, share) => { let i = 0, held = false; const moment = j => from + (j + 0.5) * (to - from) / count; await eachFrame(m, src, Math.max(0, from - 1), to, (f, at) => { while (held && i < count && at > moment(i)) use(i++, x.getImageData(0, 0, w, h).data); if (i < count) { draw(f); held = true; } share(i / count); }, hooks.stopped); while (held && i < count) use(i++, x.getImageData(0, 0, w, h).data); return i; };
  try {
    const looks = []; await visit(Math.min(8, n), (_, d) => looks.push(d), v => hooks.progress(v * 0.3)); if (!looks.length) return null; const g = new Gif(w, h, pickColors(looks), true);
    await visit(n, (_, d) => g.add(d, Math.round(100 / GIF_RATE)), v => hooks.progress(0.3 + v * 0.7)); return gifResult(file, g, n);
  } catch (e) { if (e instanceof Stopped) throw e; console.warn(e); return null; }
}
async function toGif(file, opts, hooks) {
  const quick = await quickGif(file, opts, hooks); if (quick) return quick;
  const v = document.createElement('video'), url = URL.createObjectURL(file), when = (ok, ms = 15000) => new Promise((yes, no) => { const t = setTimeout(() => no(new Error('slow')), ms), end = f => { clearTimeout(t); v.removeEventListener(ok, good); v.removeEventListener('error', bad); f(); }, good = () => end(yes), bad = () => end(() => no(new Error('unreadable'))); v.addEventListener(ok, good); v.addEventListener('error', bad); });
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    const ready = when('loadeddata'); v.src = url; try { await ready; } catch { throw new Friendly('This browser cannot play this video, so it cannot make a GIF from it.'); } if (!v.videoWidth) throw new Friendly('This browser cannot read the pictures in this video.');
    const start = Math.max(0, opts.gifStart), length = Math.min(opts.gifLength, Number.isFinite(v.duration) ? v.duration - start : opts.gifLength); if (!(length > 0)) throw new Friendly(TOO_LATE);
    const fps = GIF_RATE, n = Math.max(1, Math.round(length * fps)), k = Math.min(1, opts.gifWidth / v.videoWidth), w = Math.max(1, Math.round(v.videoWidth * k)), h = Math.max(1, Math.round(v.videoHeight * k)), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    const frame = async i => { const t = start + (i + 0.5) / fps; if (Math.abs(v.currentTime - t) > 0.001) { const p = when('seeked'); v.currentTime = t; await p; } x.drawImage(v, 0, 0, w, h); if (hooks.stopped()) throw new Stopped(); return x.getImageData(0, 0, w, h).data; };
    const looks = []; for (let i = 0, s = Math.min(8, n); i < s; i++) { looks.push(await frame(Math.floor((i + 0.5) * n / s))); hooks.progress(0.1 * i / s); }
    const g = new Gif(w, h, pickColors(looks), true); for (let i = 0; i < n; i++) { g.add(await frame(i), Math.round(100 / fps)); hooks.progress(0.1 + 0.9 * i / n); await breathe(); }
    return gifResult(file, g, n);
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}

/* ---------- documents and tables ---------- */
async function fromPdf(file, to, q, hooks) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; let pdf; const task = pdfjsLib.getDocument({ data: await bytesOf(file), isEvalSupported: false });
  try { pdf = await task.promise; } catch (e) { throw new Friendly(e?.name === 'PasswordException' ? 'This PDF is locked with a password.' : 'This PDF could not be opened. It may be damaged.'); }
  try {
    const files = [], pages = [], digits = String(pdf.numPages).length;
    for (let i = 1; i <= pdf.numPages; i++) {
      if (hooks.stopped()) throw new Stopped(); const page = await pdf.getPage(i);
      if (to === 'txt') { const t = await page.getTextContent(); pages.push(pageText(t.items.filter(x => x.str !== undefined).map(x => ({ str: x.str, x: x.transform[4], y: x.transform[5], w: x.width, h: x.height || Math.abs(x.transform[3]) })))); }
      else { const one = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(q.dpi / 72, Math.sqrt(25e6 / (one.width * one.height))) }), c = canvas(Math.round(vp.width), Math.round(vp.height)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: x, viewport: vp }).promise; files.push({ name: outputName(file.name, to, pdf.numPages > 1 ? 'page-' + String(i).padStart(digits, '0') : ''), blob: new Blob([picture(c, to, q.q)], { type: MIME[to] }) }); c.width = 0; }
      page.cleanup(); hooks.progress(i / pdf.numPages);
    }
    if (to !== 'txt') return { files, notes: [] }; if (!pages.some(Boolean)) throw new Friendly('There is no text in this PDF, only pictures of pages. This app cannot read text from pictures.');
    return { files: [{ name: outputName(file.name, to), blob: textFile(pages.join('\n\n') + '\n', to) }], notes: ['Only the words are kept, not the layout.'] };
  } finally { task.destroy(); }
}
const textFile = (s, to) => new Blob([to === 'csv' ? '\ufeff' + s : s], { type: MIME[to] + ';charset=utf-8' });       // the mark in front makes Excel read accents correctly
async function fromDocument(file, kind, to) {
  const data = await bytesOf(file), notes = []; let blocks;
  if (kind === 'docx') { blocks = await readDocx(data).catch(e => { console.warn(e); return null; }); if (!blocks) throw new Friendly('This Word file could not be opened. It may be damaged or locked with a password.'); }
  else { const s = readable(data); blocks = kind === 'md' ? readMarkdown(s) : kind === 'txt' ? readText(s) : readPage(new DOMParser().parseFromString(s, 'text/html').body); }
  if (!blocks.length) throw new Friendly('There is no text in this file.'); const some = f => blocks.some(b => (b.c ?? (b.rows ?? []).flat(2)).some(f)); if (to !== 'html' && some(x => x.img)) notes.push('Pictures are left out.'); if (kind === 'docx') notes.push('Text, headings, lists and tables are kept, not the page layout.');
  const title = file.name.replace(/\.[^.]*$/, ''); return { files: [{ name: outputName(file.name, to), blob: to === 'docx' ? await writeDocx(blocks) : textFile(to === 'html' ? toHtml(blocks, title) : to === 'md' ? toMarkdown(blocks) : toText(blocks), to) }], notes };
}
async function fromTable(file, kind, to) {
  const data = await bytesOf(file), title = file.name.replace(/\.[^.]*$/, ''), notes = []; let sheets;
  if (kind === 'xlsx') { sheets = await readXlsx(data).catch(e => { console.warn(e); return null; }); if (!sheets) throw new Friendly('This Excel file could not be opened. It may be damaged or locked with a password.'); if (to === 'csv') notes.push('Values are kept, not colours, formulas or charts.'); }
  else if (kind === 'csv') sheets = [{ name: title, rows: parseCsv(readable(data)) }];
  else { let v; try { v = JSON.parse(readable(data).replace(/^\ufeff/, '')); } catch (e) { throw new Friendly('This is not valid JSON: ' + e.message); } sheets = [{ name: title, rows: objectsToRows(v) }]; }
  sheets = sheets.filter(s => s.rows.length); if (!sheets.length) throw new Friendly('There is nothing in this table.');
  if (to === 'xlsx') return { files: [{ name: outputName(file.name, to), blob: await writeXlsx(sheets) }], notes };
  if (to === 'json') { const v = sheets.length === 1 ? rowsToObjects(sheets[0].rows) : Object.fromEntries(sheets.map(s => [s.name, rowsToObjects(s.rows)])); return { files: [{ name: outputName(file.name, to), blob: textFile(JSON.stringify(v, null, 2) + '\n', to) }], notes: ['The first row was used for the names.'] }; }
  return { files: sheets.map(s => ({ name: outputName(file.name, to, sheets.length > 1 ? s.name.replace(/[\\/:*?"<>|]/g, ' ').trim() : ''), blob: textFile(toCsv(s.rows), to) })), notes };
}

export async function convert(file, kind, to, opts, hooks) {
  const q = QUALITY[opts.quality];
  if (kind === 'image') return fromPicture(file, to, q); if (kind === 'pdf') return fromPdf(file, to, q, hooks); if (['docx', 'md', 'html', 'txt'].includes(kind)) return fromDocument(file, kind, to); if (['csv', 'xlsx', 'json'].includes(kind)) return fromTable(file, kind, to);
  if (to === 'gif') return toGif(file, opts, hooks); return to === 'mp4' || to === 'webm' ? toVideo(file, to, q, hooks) : toSound(file, kind, to, q, hooks);
}
