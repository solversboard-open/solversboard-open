// Finds QR codes in pictures and in the camera, with jsQR (a classic algorithm, no AI). The global jsQR comes from vendor/jsQR.js.
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const search = (...a) => { try { return jsQR(...a); } catch { return null; } };                                                    // jsQR fails on some empty pictures
const textOf = r => { if (!r) return null; if (r.data) return r.data; return r.binaryData?.length ? new TextDecoder('latin1').decode(Uint8Array.from(r.binaryData)) : null; };                     // old codes that are not UTF-8
/** Looks at an image, canvas or video frame. Tries several sizes, because codes can be tiny or huge in a picture. Returns the text or null. */
export async function findIn(source, w, h) {
  const seen = new Set(); for (const side of [900, 1600, 500, 2600, 300]) { const k = Math.min(1, side / Math.max(w, h)), key = Math.round(w * k); if (seen.has(key)) continue; seen.add(key); const pad = 24, c = canvas(w * k + pad * 2, h * k + pad * 2), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(source, pad, pad, w * k, h * k); const d = x.getImageData(0, 0, c.width, c.height), t = textOf(search(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' })); if (t !== null) return t; await new Promise(r => setTimeout(r)); } return null;
}
export async function findInFile(file) { const url = URL.createObjectURL(file); try { const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = url; }); return await findIn(i, i.naturalWidth || 1000, i.naturalHeight || 1000); } finally { URL.revokeObjectURL(url); } }
/** Does this drawing scan? Looks for a dark code on light, as the simplest phones do. */
export function reads(c, text) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), r = search(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' }); return r?.data === text; }

/** Shows the camera and looks for codes. onText(text) ends the search, unless it returns true: then it goes on to the next code. */
export class Camera {
  constructor(video, onText) { this.video = video; this.onText = onText; this.on = 0; this.facing = 'environment'; }
  async start() {
    this.stop(); const mine = ++this.on, stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 720 } } }); if (mine !== this.on) { stream.getTracks().forEach(s => s.stop()); return false; }
    this.stream = stream; this.video.srcObject = stream; await this.video.play(); let turn = 0; const c = canvas(1, 1), x = c.getContext('2d', { willReadFrequently: true });
    const look = () => { if (mine !== this.on) return; const v = this.video, began = performance.now(); if (v.readyState >= 2 && v.videoWidth) { const near = ++turn % 2, side = Math.min(v.videoWidth, v.videoHeight), cw = near ? side : v.videoWidth, ch = near ? side : v.videoHeight, k = Math.min(1, 720 / Math.max(cw, ch)); c.width = cw * k; c.height = ch * k; x.drawImage(v, (v.videoWidth - cw) / 2, (v.videoHeight - ch) / 2, cw, ch, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), t = textOf(search(d.data, d.width, d.height, { inversionAttempts: turn % 5 ? 'dontInvert' : 'onlyInvert' })); if (t !== null && this.onText(t) !== true) return; } setTimeout(look, Math.max(60, performance.now() - began)); }; look(); return true;       // rests as long as it works, to stay kind to slow phones and batteries
  }
  get track() { return this.stream?.getVideoTracks()[0]; }
  get hasTorch() { try { return !!this.track?.getCapabilities?.().torch; } catch { return false; } }
  async torch() { this.lit = !this.lit; await this.track?.applyConstraints({ advanced: [{ torch: this.lit }] }).catch(() => { this.lit = false; }); return this.lit; }
  stop() { this.on++; this.lit = false; this.stream?.getTracks().forEach(s => s.stop()); this.stream = null; this.video.srcObject = null; }
}
