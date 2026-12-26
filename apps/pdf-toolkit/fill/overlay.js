// Draws the filled boxes and the added items of one page onto a Paper page (which has the size of the page as people see it).
import { fitField, LEAD, BASE } from './logic.js';

/** The text shown in a box for its value. */
export const shownText = (f, v) => (f.kind === 'choice' ? [v].flat().map(x => f.options.find(o => o.value === x)?.text ?? x).join(f.many ? '\n' : '') : f.secret ? '•'.repeat([...v].length) : v);
export const shape = (f, size = f.size) => ({ w: f.box[2], h: f.box[3], size, multi: f.multi || f.many, cells: f.cells, align: f.align });

/** values: name -> value. own: ids of boxes to draw here. missing: chosen tick boxes the file has no drawing for. mark(kind, color) gives a picture. */
export function drawPage(paper, { fields, values, items, own, missing, mark }) {
  const page = paper.pages.length - 1, op = { page };
  for (const f of fields) {
    const [x, y, w, h] = f.box, v = values.get(f.name); if (missing.has(f.id)) { edge(paper, f, page); const s = Math.min(w, h) * 0.8; paper.picture(mark('tick', '#000000'), x + (w - s) / 2, y + (h - s) / 2, s, s, page); continue; } if (!own.has(f.id)) continue;
    edge(paper, f, page); const text = shownText(f, v ?? ''); if (!text) continue; const r = fitField(text, shape(f), (s, at) => paper.width(s, at)); for (const l of r.lines) paper.text(l.s, x + l.x, y + l.y, { size: r.size, color: f.color, ...op });
  }
  for (const i of items) {
    if (i.type !== 'text') { paper.picture(i.picture, i.x, i.y, i.w, i.h, page); continue; } i.text.split('\n').forEach((line, k) => { const base = i.y + i.size * (BASE + k * LEAD), o = { size: i.size, color: i.color, ...op }; if (!i.gap) { paper.text(line, i.x, base, o); return; } let x = i.x; for (const c of line.normalize('NFC')) { paper.text(c, x, base, o); x += paper.width(c, i.size) + i.gap; } });
  }
}
// A white background is left out: the page is white already, and it could cover printed lines.
function edge(paper, f, page) { const [x, y, w, h] = f.box, l = f.line; if (f.back && f.back !== '#ffffff') paper.box(x, y, w, h, f.back, page); if (!f.edge || !l) return; paper.box(x, y + h - l, w, l, f.edge, page); if (f.under) return; paper.box(x, y, w, l, f.edge, page); paper.box(x, y, l, h, f.edge, page); paper.box(x + w - l, y, l, h, f.edge, page); for (let i = 1; i < f.cells; i++) paper.box(x + w / f.cells * i - l / 2, y, l, h, f.edge, page); }
