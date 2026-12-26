// Voices of this device, recordings, and sounds made in the page. Only voices that work without the internet are used.
const talk = globalThis.speechSynthesis; let ctx = null, now = null, turn = 0;
export const voices = () => { try { return (talk?.getVoices() ?? []).filter(v => v.localService); } catch { return []; } };
export const onVoices = f => { try { talk?.addEventListener?.('voiceschanged', f); } catch { /* no voices here */ } };
/** A voice of this device for one of the languages, or null. */
export const voiceFor = names => { const of = v => v.lang.replace('_', '-').toLowerCase().split('-')[0]; for (const n of names) { const l = voices().filter(v => of(v) === n); if (l.length) return l.find(v => v.default) ?? l[0]; } return null; };
export function hush() { turn++; try { talk?.cancel(); } catch { /* silent */ } try { now?.stop(); } catch { /* ended */ } now = null; }
const sound = () => { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
const speak = (text, voice, rate, mine) => new Promise(done => { const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.rate = rate; u.onend = () => done(mine === turn); u.onerror = () => done(mine === turn); globalThis.lastSaid = u; talk.speak(u); });
const run = (buffer, mine) => new Promise(done => { if (mine !== turn) { done(false); return; } const c = sound(), s = c.createBufferSource(); s.buffer = buffer; s.connect(c.destination); s.onended = () => done(mine === turn); now = s; s.start(); });
/** Plays parts one after another: { blob }, { make: () => samples, rate } or { text, voice, rate }. True when it was not stopped. */
export async function playParts(list) {
  hush(); const mine = turn; sound(); for (const p of list) { let ok = true; if (p.blob) ok = await run(await sound().decodeAudioData(await p.blob.arrayBuffer()), mine); else if (p.make) { const x = p.make(); if (!x) continue; const b = sound().createBuffer(1, x.length, p.rate); b.copyToChannel(x, 0); ok = await run(b, mine); } else if (p.voice) ok = await speak(p.text, p.voice, p.rate, mine); if (!ok || mine !== turn) return false; } return true;
}
export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
/** Cuts silence away and makes quiet recordings louder; null when nothing was heard. */
export function trim(x, rate) { let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); if (top < 0.004) return null; const step = Math.round(rate / 100), quiet = Math.max(0.006, top * 0.06), loud = i => { let m = 0; for (let j = i; j < Math.min(x.length, i + step); j++) m = Math.max(m, Math.abs(x[j])); return m > quiet; }; let a = 0, b = x.length; while (a < b && !loud(a)) a += step; while (b > a && !loud(Math.max(a, b - step))) b -= step; a = Math.max(0, a - step * 6); b = Math.min(x.length, b + step * 14); const k = Math.min(8, 0.85 / top); return x.slice(a, b).map(v => v * k); }
/** Samples as a WAV file, which every browser can play. */
export function wav(x, rate) { const d = new DataView(new ArrayBuffer(44 + x.length * 2)), w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, x.length * 2, true); x.forEach((v, i) => d.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true)); return new Uint8Array(d.buffer); }
/** Starts recording. stop() gives a WAV file, or null when nothing was heard. */
export async function record() {
  hush(); const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } }), off = () => stream.getTracks().forEach(x => x.stop()); let r; try { r = new MediaRecorder(stream); } catch (e) { off(); throw e; } const list = []; r.ondataavailable = e => { if (e.data.size) list.push(e.data); }; const end = new Promise(f => { r.onstop = f; }); r.start();
  return { stop: async () => { if (r.state !== 'inactive') r.stop(); await end; off(); const b = await sound().decodeAudioData(await new Blob(list, { type: r.mimeType }).arrayBuffer()), rate = 22050, o = new OfflineAudioContext(1, Math.max(1, Math.ceil(b.duration * rate)), rate), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); const x = trim((await o.startRendering()).getChannelData(0), rate); return x ? new Blob([wav(x, rate)], { type: 'audio/wav' }) : null; }, drop: () => { try { r.stop(); } catch { /* ended */ } off(); } };
}
