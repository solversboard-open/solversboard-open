// Reports on paper: a title, big numbers, tables that go on over pages, bars, plain words and lines to sign. Shared: edit only packages/print/report.js.
export const PAPERS = { a4: [595.276, 841.89], letter: [612, 792] };
const INK = '#17121f', SOFT = '#5b5468', LINE = '#c9c3d4', MAIN = '#6d28d9', PALE = '#f2ecfd', RED = '#b42318', M = 40, f = v => (Math.round(v * 100) / 100).toString();

export class Report {
  /** p: a Paper, type: a Type. name: who it is from, small on every page. */
  constructor(p, type, { paper = 'a4', name = '', wide = false } = {}) { this.p = p; this.type = type; const s = PAPERS[paper] ?? PAPERS.a4; this.size = wide ? [s[1], s[0]] : s; this.name = name; this.first = p.pages.length; this.y = 0; this.w = this.size[0] - 2 * M; this.low = this.size[1] - M - 14; this.head = ''; }
  cut(s, room, z, bold) { if (this.type.wide(s, bold) * z <= room) return s; const c = [...s]; while (c.length > 1 && this.type.wide(c.join('').trimEnd() + '…', bold) * z > room) c.pop(); return c.join('').trimEnd() + '…'; }
  fit(s, room, z, bold) { return Math.min(z, room / Math.max(0.01, this.type.wide(s, bold))); }
  say(s, x, top, z, { bold = false, color = INK, align = 'left', room = 0 } = {}) { if (s) this.p.text(s, align === 'center' ? x + room / 2 : align === 'right' ? x + room : x, top + z * 0.93, { size: z, bold, color, align }); }
  line(x, a, x2, b, c = LINE, k = 0.5) { this.p.path(`M${f(x)} ${f(a)}L${f(x2)} ${f(b)}`, c, { line: k }); }
  page() { this.p.page(this.size); this.y = M; if (this.head) { this.say(this.cut([this.name, this.head].filter(Boolean).join('  ·  '), this.w, 8.5), M, M - 10, 8.5, { color: SOFT }); this.y += 6; } }
  need(h) { if (this.p.pages.length > this.first && this.y + h <= this.low) return false; this.page(); return true; }
  /** Starts a page with a large title. */
  title(s, sub = '') { this.head = ''; this.page(); if (this.name) { this.say(this.cut(this.name, this.w, 11, true), M, this.y, 11, { bold: true, color: SOFT }); this.y += 17; } for (const l of this.type.lines(s, this.w, 19, true).slice(0, 3)) { this.say(l, M, this.y, 19, { bold: true, color: MAIN }); this.y += 25; } for (const l of sub ? this.type.lines(sub, this.w, 10) : []) { this.say(l, M, this.y, 10, { color: SOFT }); this.y += 14; } this.y += 8; this.head = s; return this; }
  heading(s, keep = 60) { this.need(keep); this.y += 6; for (const l of this.type.lines(s, this.w, 12.5, true)) { this.say(l, M, this.y, 12.5, { bold: true }); this.y += 17; } this.y += 3; return this; }
  words(s, { z = 10, soft = false, bold = false } = {}) { for (const l of this.type.lines(String(s), this.w, z, bold)) { this.need(z * 1.4); this.say(l, M, this.y, z, { color: soft ? SOFT : INK, bold }); this.y += z * 1.4; } this.y += 4; return this; }
  /** Big numbers in boxes: [[name, value, warn]], four in a row. */
  facts(list) { for (let i = 0; i < list.length; i += 4) { const l = list.slice(i, i + 4), bw = (this.w - 8 * 3) / 4; this.need(46); l.forEach(([k, v, bad], j) => { const x = M + j * (bw + 8); this.p.box(x, this.y, bw, 38, PALE); this.say(k, x, this.y + 6, this.fit(k, bw - 10, 8.5), { color: SOFT, align: 'center', room: bw }); this.say(v, x, this.y + 18, this.fit(v, bw - 10, 12.5, true), { bold: true, color: bad ? RED : MAIN, align: 'center', room: bw }); }); this.y += 46; } this.y += 4; return this; }
  /** cols: [{ word, w: points or 0 for the rest, align, bold }], rows: texts; a row with strong = true stands out. tall: more room for writing by hand. */
  grid(cols, rows, { z = 9.5, tall = 0, lines = 4 } = {}) {
    const w = this.w, rest = w - cols.reduce((n, c) => n + c.w, 0), free = cols.filter(q => !q.w).length, xs = []; let x = M; for (const c of cols) { const cw = c.w || rest / free; xs.push([x, cw]); x += cw; }
    const hh = z * 1.25 + 7, head = () => { this.p.box(M, this.y, w, hh, PALE); cols.forEach((c, i) => { const hz = this.fit(c.word, xs[i][1] - 6, z * 0.95, true); this.say(c.word, xs[i][0] + 3, this.y + (hh - hz * 1.2) / 2, hz, { bold: true, color: MAIN, align: c.align ?? 'left', room: xs[i][1] - 6 }); }); this.y += hh; this.line(M, this.y, M + w, this.y, MAIN, 0.8); }; this.need(hh + 26 + tall); head();
    for (const r of rows) { const l = cols.map((c, i) => { const v = String(r[i] ?? ''); return c.align ? [v] : this.type.lines(v, xs[i][1] - 7, z, c.bold || r.strong).slice(0, lines); }), h = Math.max(1, ...l.map(v => v.length)) * z * 1.25 + 4 + tall; if (this.need(h)) head(); l.forEach((v, i) => v.forEach((s, k) => { const bold = cols[i].bold || r.strong, q = cols[i].align ? this.fit(s, xs[i][1] - 5, z, bold) : z; this.say(s, xs[i][0] + 3, this.y + (h - v.length * q * 1.25) / 2 + k * z * 1.25, q, { bold, align: cols[i].align ?? 'left', room: xs[i][1] - 6 }); })); this.y += h; if (tall) for (const [cx] of xs.slice(1)) this.line(cx, this.y - h, cx, this.y, LINE, 0.4); this.line(M, this.y, M + w, this.y, LINE, 0.4); }
    this.y += 10; return this;
  }
  /** Bars beside names: [[name, value, words]]. */
  bars(list) { const most = Math.max(1e-9, ...list.map(x => Math.abs(x[1]))), room = this.w * 0.42; for (const [name, v, words] of list) { this.need(16); this.say(this.cut(name, this.w * 0.3, 9.5), M, this.y + 1, 9.5); this.p.box(M + this.w * 0.32, this.y + 1.5, Math.max(1, Math.abs(v) / most * room), 9.5, v < 0 ? RED : MAIN); this.say(words, M + this.w * 0.32 + Math.max(1, Math.abs(v) / most * room) + 6, this.y + 1, 9.5); this.y += 16; } this.y += 6; return this; }
  /** Lines to sign on, side by side. */
  sign(list) { this.need(54); this.y += 34; const w = (this.w - 24 * (list.length - 1)) / list.length; list.forEach((s, i) => { const x = M + i * (w + 24); this.line(x, this.y, x + w, this.y, SOFT); this.say(this.cut(s, w, 8.5), x, this.y + 3, 8.5, { color: SOFT }); }); this.y += 20; return this; }
  /** Page numbers at the bottom, when there is more than one page. */
  done(foot = '') { const n = this.p.pages.length - this.first; for (let i = 0; i < n; i++) { const o = { size: 8, color: SOFT, page: this.first + i }; if (foot) this.p.text(this.cut(foot, this.w - 60, 8), M, this.size[1] - 22, o); if (n > 1) this.p.text(`${i + 1} / ${n}`, M + this.w, this.size[1] - 22, { ...o, align: 'right' }); } return n; }
}
