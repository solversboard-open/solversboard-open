// The camera screen: shows the page it sees, and takes pictures one after another.
import { findPage } from './find.js';

/** ui: { box, video, outline, tip, light, shoot }. on: { shot(canvas), say(key), closed() }. */
export function cameraScreen(ui, on) {
  let stream = null, timer = 0, open = false, taking = false; const look = document.createElement('canvas'), ctx = look.getContext('2d', { willReadFrequently: true });
  const stop = () => { open = false; clearTimeout(timer); for (const t of stream?.getTracks() ?? []) t.stop(); stream = null; ui.video.srcObject = null; }; ui.box.addEventListener('close', () => { stop(); on.closed(); });
  function watch() {
    if (!open) return; const v = ui.video, start = performance.now(); if (v.videoWidth && !taking) { const k = 330 / Math.max(v.videoWidth, v.videoHeight); look.width = Math.round(v.videoWidth * k); look.height = Math.round(v.videoHeight * k); ctx.drawImage(v, 0, 0, look.width, look.height); const seen = findPage(ctx.getImageData(0, 0, look.width, look.height).data, look.width, look.height, { lines: 14 }), good = seen && seen.sure > 0.35, c = ui.outline, r = v.getBoundingClientRect(), b = c.parentElement.getBoundingClientRect(); c.width = r.width; c.height = r.height; c.style.left = r.left - b.left + 'px'; c.style.top = r.top - b.top + 'px';
      if (good) { const x = c.getContext('2d'); x.beginPath(); for (const p of seen.corners) x.lineTo(p[0] / look.width * r.width, p[1] / look.height * r.height); x.closePath(); x.fillStyle = '#7c3aed40'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#a78bfa'; x.stroke(); } const say = good ? 'seen' : 'aim'; if (ui.tip.dataset.k !== say) { ui.tip.dataset.k = say; on.say(say); } }
    timer = setTimeout(watch, Math.max(160, (performance.now() - start) * 3));                                     // slow phones look less often
  }
  async function grab() {
    const v = ui.video, track = stream.getVideoTracks()[0]; if (typeof ImageCapture !== 'undefined') try { const blob = await Promise.race([new ImageCapture(track).takePhoto(), new Promise((_, no) => setTimeout(no, 5000, new Error('slow')))]), i = await createImageBitmap(blob); if (Math.max(i.width, i.height) >= Math.max(v.videoWidth, v.videoHeight) * 0.9) return i; } catch { /* use the video picture below */ }
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); return c;
  }
  ui.shoot.onclick = async () => { if (!stream || taking || !ui.video.videoWidth) return; taking = true; ui.shoot.disabled = true; ui.video.style.opacity = 0.4; try { const picture = await grab(); ui.video.style.opacity = 1; await on.shot(picture); } finally { taking = false; ui.shoot.disabled = false; ui.video.style.opacity = 1; } };
  ui.light.onclick = async () => { const now = ui.light.getAttribute('aria-pressed') !== 'true'; try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: now }] }); ui.light.setAttribute('aria-pressed', now); } catch { ui.light.hidden = true; } };
  return { async start() { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } }); ui.video.srcObject = stream; ui.box.showModal(); await ui.video.play().catch(() => {}); open = true; ui.light.hidden = !stream.getVideoTracks()[0].getCapabilities?.().torch; ui.light.setAttribute('aria-pressed', false); ui.shoot.focus(); watch(); }, stop: () => ui.box.close() };
}
