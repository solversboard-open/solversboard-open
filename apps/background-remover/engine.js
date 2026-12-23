// Runs the cut-out maths in a background worker, so the page stays responsive.
// The worker is made from the function's own source, which also works in the portable zip opened from disk.
import { segment } from './cut.js';

const CODE = `const segment = ${segment.toString()};
onmessage = e => { const { id, rgba, w, h, marks, start, rounds, hold } = e.data; const label = segment(rgba, w, h, marks, start, rounds, hold); postMessage({ id, label }, [label.buffer]); };`;
let worker = null, nextId = 1;
const waiting = new Map();

export function splitInBackground(rgba, w, h, marks, start, rounds, hold = null) {
  if (!worker) {
    worker = new Worker(URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' })));
    worker.onmessage = e => { waiting.get(e.data.id)?.resolve(e.data.label); waiting.delete(e.data.id); };
    worker.onerror = e => { for (const x of waiting.values()) x.reject(new Error(e.message || 'worker stopped')); waiting.clear(); worker.terminate(); worker = null; };
  }
  return new Promise((resolve, reject) => { const id = nextId++; waiting.set(id, { resolve, reject }); worker.postMessage({ id, rgba, w, h, marks, start, rounds, hold }); });
}
