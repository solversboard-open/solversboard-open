// Screen capture and recording. Nothing is uploaded: the video is put together in this browser tab.
import { pickFormat, videoBitrate, makeClock, cameraSpot, addWebmDuration } from './logic.js';

export const canCapture = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;
export const canRecord = canCapture && typeof MediaRecorder !== 'undefined';
const stopAll = (...streams) => streams.forEach(s => s?.getTracks().forEach(t => t.stop()));

export function friendly(e, what = 'screen') {
  if (e.name === 'NotAllowedError' || e.name === 'AbortError') return what === 'screen' ? 'Nothing was shared, so nothing was captured. On a Mac, your browser also needs Screen Recording permission in System Settings.' : `Your ${what} is blocked. Allow it in the address bar, or untick it and try again.`;
  if (e.name === 'NotFoundError') return what === 'screen' ? 'No screen could be captured.' : `No ${what} was found. Plug one in, or untick it and try again.`;
  return `Your ${what} could not be used (${e.message || e.name}).`;
}
async function ask(what, promise) { try { return await promise; } catch (e) { throw new Error(friendly(e, what)); } }

function screen(audio) {
  return ask('screen', navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 60 } }, audio, systemAudio: audio ? 'include' : 'exclude', surfaceSwitching: 'include', selfBrowserSurface: 'exclude' }));
}
async function playing(stream) {
  const v = Object.assign(document.createElement('video'), { srcObject: stream, muted: true, playsInline: true });
  await v.play();
  if (!v.videoWidth) await new Promise(r => { v.onresize = r; });
  return v;
}

/** One still picture of the screen, as a canvas. `wait(seconds)` runs after the user has chosen what to share. */
export async function grabScreen(wait) {
  const stream = await screen(false);
  try {
    const v = await playing(stream);
    await wait();
    await new Promise(r => { v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : 0; setTimeout(r, 400); });
    const c = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight });
    c.getContext('2d').drawImage(v, 0, 0);
    return c;
  } finally { stopAll(stream); }
}

/** Timers in a hidden tab slow down to once a second, but not in a worker. The camera overlay needs a steady beat. */
function steadyBeat(fps, fn) {
  const w = new Worker(URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${1000 / fps})`], { type: 'text/javascript' })));
  w.onmessage = fn;
  return () => w.terminate();
}

/**
 * opts: { sound, mic, camera, corner, quality, format }. hooks: { countdown(), ended(result) }.
 * Returns { pause, resume, stop, time, state, ext }.
 */
export async function startRecording(opts, hooks) {
  let display, mic, cam, audioCtx, stopBeat, canvasStream;
  const cleanUp = () => { stopBeat?.(); stopAll(display, mic, cam, canvasStream); audioCtx?.close().catch(() => {}); };
  try {
    display = await screen(opts.sound);            // must come first: browsers only allow it straight after a click
    if (opts.mic) mic = await ask('microphone', navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }));
    if (opts.camera) cam = await ask('camera', navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 640 } } }));

    let video = display.getVideoTracks()[0];
    const set = video.getSettings(), size = { w: set.width || 1920, h: set.height || 1080 };
    if (cam) {
      const [sv, cv] = await Promise.all([playing(display), playing(cam)]);
      const c = Object.assign(document.createElement('canvas'), { width: sv.videoWidth & ~1, height: sv.videoHeight & ~1 }), x = c.getContext('2d', { alpha: false });
      size.w = c.width; size.h = c.height;
      const draw = () => {
        const f = Math.min(c.width / sv.videoWidth, c.height / sv.videoHeight), w = sv.videoWidth * f, h = sv.videoHeight * f;   // the shared window may be resized
        if (w < c.width - 1 || h < c.height - 1) { x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(sv, (c.width - w) / 2, (c.height - h) / 2, w, h);
        const s = cameraSpot(c.width, c.height, opts.corner), r = s.d / 2, side = Math.min(cv.videoWidth, cv.videoHeight);
        x.save(); x.beginPath(); x.arc(s.x + r, s.y + r, r, 0, 7); x.fillStyle = '#fff'; x.fill();
        x.beginPath(); x.arc(s.x + r, s.y + r, r * 0.96, 0, 7); x.clip();
        x.translate(s.x + s.d, s.y); x.scale(-1, 1);                                                      // mirrored, as people expect to see themselves
        x.drawImage(cv, (cv.videoWidth - side) / 2, (cv.videoHeight - side) / 2, side, side, 0, 0, s.d, s.d); x.restore();
      };
      draw(); canvasStream = c.captureStream(30); stopBeat = steadyBeat(30, draw); video = canvasStream.getVideoTracks()[0];
    }

    const sounds = [display, mic].filter(s => s?.getAudioTracks().length);
    let audio = sounds[0]?.getAudioTracks()[0];
    if (sounds.length > 1) {
      audioCtx = new AudioContext(); await audioCtx.resume();
      const out = audioCtx.createMediaStreamDestination();
      for (const s of sounds) audioCtx.createMediaStreamSource(s).connect(out);
      audio = out.stream.getAudioTracks()[0];
    }
    const fmt = pickFormat(opts.format, !!audio, t => MediaRecorder.isTypeSupported(t));
    if (!fmt) throw new Error('This browser cannot save recordings. Try the latest Chrome, Edge, Firefox or Safari.');

    let gone = false; display.getVideoTracks()[0].addEventListener('ended', () => { gone = true; });
    await hooks.countdown();
    if (gone) throw new Error('Sharing was stopped before the recording began.');

    const rec = new MediaRecorder(new MediaStream(audio ? [video, audio] : [video]), { mimeType: fmt.mimeType, videoBitsPerSecond: videoBitrate(size.w, size.h, opts.quality), audioBitsPerSecond: 160000 });
    const chunks = [], clock = makeClock(); let failed = null;
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onerror = e => { failed = e.error?.message || 'unknown error'; if (rec.state !== 'inactive') rec.stop(); };
    rec.onstop = async () => {
      clock.pause(performance.now()); cleanUp();
      const type = fmt.mimeType.split(';')[0], ms = clock.read(0); let blob = new Blob(chunks, { type });
      if (fmt.ext === 'webm') {
        const n = Math.min(blob.size, 65536), head = addWebmDuration(new Uint8Array(await blob.slice(0, n).arrayBuffer()), ms);
        if (head) blob = new Blob([head, blob.slice(n)], { type });
      }
      hooks.ended({ blob, ms, ext: fmt.ext, failed });
    };
    const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
    display.getVideoTracks()[0].addEventListener('ended', stop);      // the browser's own "Stop sharing" button
    rec.start(1000); clock.start(performance.now());
    return {
      stop, get state() { return rec.state; }, time: () => clock.read(performance.now()), hasSound: !!audio, missedSound: opts.sound && !display.getAudioTracks().length,
      pause() { if (rec.state === 'recording') { rec.pause(); clock.pause(performance.now()); } },
      resume() { if (rec.state === 'paused') { rec.resume(); clock.start(performance.now()); } },
    };
  } catch (e) { cleanUp(); throw e; }
}
