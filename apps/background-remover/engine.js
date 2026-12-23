// Runs the AI model in a background worker, so the page stays responsive. Everything is loaded from this app's own vendor folder.
const FILES = { ort: 'vendor/ort.wasm.min.js', wasm: 'vendor/ort-wasm-simd.wasm', model: 'vendor/u2netp.onnx' };

// Browsers don't let a page opened from disk read files, so the portable zip holds each file as a script instead (<file>.js).
function loadFromScript(path) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = path + '.js';
    s.onload = () => {
      const text = atob(globalThis.SB_FILES[path]), bytes = new Uint8Array(text.length);
      for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
      delete globalThis.SB_FILES[path]; s.remove(); resolve(bytes.buffer);
    };
    s.onerror = () => reject(new Error('missing ' + path));
    document.head.append(s);
  });
}
async function loadFile(path) {
  if (location.protocol === 'file:') return loadFromScript(path);
  const r = await fetch(path);
  if (r.ok) return r.arrayBuffer();
  if (r.status === 404) return loadFromScript(path);
  throw new Error('could not load ' + path);
}

const WORKER = `
let session;
self.onmessage = async e => {
  const { id, wasm, model, input, size } = e.data;
  try {
    if (model) {
      ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.logLevel = 'error';
      ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })) };
      session = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
      return self.postMessage({ id });
    }
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, size, size]) });
    const mask = Float32Array.from(out[session.outputNames[0]].data);
    self.postMessage({ id, mask }, [mask.buffer]);
  } catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
};`;

let ready = null, worker = null, nextId = 1;
const waiting = new Map();
function ask(message, transfer) {
  return new Promise((resolve, reject) => { const id = nextId++; waiting.set(id, { resolve, reject }); worker.postMessage({ id, ...message }, transfer); });
}
function fail(message) { for (const w of waiting.values()) w.reject(new Error(message)); waiting.clear(); worker?.terminate(); worker = null; ready = null; }

/** Loads the engine once. If it fails (for example offline on a first visit), the next call tries again. */
export function prepare() {
  ready ??= (async () => {
    const [ort, wasm, model] = await Promise.all([loadFile(FILES.ort), loadFile(FILES.wasm), loadFile(FILES.model)]);
    const url = URL.createObjectURL(new Blob([ort, WORKER], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = e => {
      const w = waiting.get(e.data.id); if (!w) return;
      waiting.delete(e.data.id); e.data.error ? w.reject(new Error(e.data.error)) : w.resolve(e.data.mask);
    };
    worker.onerror = e => fail(e.message || 'worker stopped');
    await ask({ wasm, model }, [wasm, model]);
  })().catch(e => { fail(e.message); throw e; });
  return ready;
}

/** Model input (3 x size x size) -> raw mask (size x size). */
export async function findSubject(input, size) {
  await prepare();
  return ask({ input, size }, [input.buffer]);
}
