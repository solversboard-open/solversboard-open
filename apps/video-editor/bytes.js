// Reading and writing big files piece by piece, so a long video never has to fit in memory.

const WINDOW = 4 << 20;
/** Reads parts of a file through a small window. Neighbouring reads are fast. */
export class Reader {
  constructor(file) { this.file = file; this.size = file.size; this.from = 0; this.buf = new Uint8Array(0); }
  async bytes(at, n) {
    if (at + n > this.size) throw new Error('The file is incomplete.');
    if (at < this.from || at + n > this.from + this.buf.length) {
      this.buf = new Uint8Array(await this.file.slice(at, Math.min(this.size, at + Math.max(n, WINDOW))).arrayBuffer()); this.from = at;
    }
    return this.buf.subarray(at - this.from, at - this.from + n);
  }
}

/** Collects small pieces and hands them to the browser in large lumps, which it can keep on disk. */
export class Sink {
  constructor() { this.parts = []; this.buf = new Uint8Array(WINDOW); this.used = 0; }
  add(b) {
    if (this.used + b.length > this.buf.length) this.flush();
    if (b.length > this.buf.length) { this.parts.push(new Blob([b])); return; }
    this.buf.set(b, this.used); this.used += b.length;
  }
  flush() { if (this.used) { this.parts.push(new Blob([this.buf.subarray(0, this.used)])); this.used = 0; } }
  done(type) { this.flush(); this.buf = null; return new Blob(this.parts, { type }); }
}

export function join(list) {
  const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0)); let at = 0;
  for (const a of list) { out.set(a, at); at += a.length; }
  return out;
}
/** Whole number as `n` bytes, highest first. */
export function int(v, n) { const b = new Uint8Array(n); for (let i = n - 1; i >= 0; i--) { b[i] = v % 256; v = Math.floor(v / 256); } return b; }
export function text(s) { return Uint8Array.from(s, c => c.charCodeAt(0)); }
