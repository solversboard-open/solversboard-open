// Reads the sound of a video or sound file in stretches of about a minute, only to draw it and to find where somebody speaks. Nothing is kept.
import { inspect, soundOnly, layout } from './media.js';
import { placeMp4 } from './mp4.js';
import { meter } from './voice.js';
const RATE = 8000, PART = 60;
const decode = async blob => { const d = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer()); return Array.from({ length: Math.min(2, d.numberOfChannels) }, (_, i) => d.getChannelData(i)); };

/** { loud, peaks } with 50 values a second on the film's own clock, or null when there is no sound or this browser cannot read it. seconds: length as the player knows it. */
export async function listen(file, seconds, { progress = () => {}, stopped = () => false } = {}) {
  let m = null; try { m = await inspect(file); } catch { /* the player may still know it */ } if (m && !m.sound) return null; const g = meter(RATE);
  if (m && !m.sound.lumps && !m.sound.lace?.some(Boolean)) try {
    const t = m.sound, n = t.size.length, p = m.kind === 'mp4' ? placeMp4(m, t) : null; let c = 0; const starts = p ? t.dur.map(d => { const v = c / t.scale + p.delay - p.skip; c += d; return v; }) : t.time.map(v => v / 1000); let have = 0;
    for (let a = 0; a < n;) {
      if (stopped()) return null; let b = a + 1; while (b < n && starts[b] < starts[a] + PART) b++; if (n - b < 20) b = n; const lead = Math.min(a, 6), from = a - lead, pick = k => (t[k] ? t[k].slice(from, b) : t[k]);
      const part = { ...m, sound: { ...t, off: pick('off'), size: pick('size'), key: pick('key'), ...(p ? { dur: pick('dur'), cts: null, base: 0, edits: [] } : { time: pick('time'), lace: pick('lace'), frames: b - from }) } }, ch = await decode(await soundOnly(part)), len = ch[0].length;
      for (const q of layout(part, len, RATE)) { const at = q.at + Math.round((p ? starts[from] : 0) * RATE), skip = Math.max(0, have - at); if (at > have) { g.add([new Float32Array(Math.min(at - have, RATE * 3600))]); have = Math.max(have, at); } if (q.from + skip < q.to) { g.add(ch.map(x => x.subarray(q.from + skip, q.to))); have += q.to - q.from - skip; } }
      a = b; progress(a / n); await new Promise(r => setTimeout(r));
    }
    return g.done();
  } catch (e) { console.warn('piece by piece did not work:', e?.message); return null; }
  if (seconds > 7200 || (!seconds && file.size > 1.5e8) || file.size > 4e8) return null;
  try { const ch = await decode(m ? await soundOnly(m) : file); if (stopped()) return null; g.add(ch); progress(1); return g.done(); } catch { return null; }
}
