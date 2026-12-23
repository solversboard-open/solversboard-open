// Screenshot editor: draws shapes on top of a picture. The picture itself is never changed until it is saved.
import { BOXES, LINES, strokeWidth, textSize, stepRadius, rectOf, cropRect, constrain, arrowOutline, bounds, hit, handles, moved, nextStep, makeHistory } from './logic.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

export function createEditor({ canvas, stage, textBox, onChange }) {
  let base = null, W = 0, H = 0, hist = makeHistory({ shapes: [], crop: null }), draft = null, sel = null, drag = null, nextId = 1, typing = null, frame = 0;
  const opt = { tool: 'arrow', color: '#e11d48', size: 4 }, blurs = new Map();
  let otherColor = '#facc15';       // the highlighter keeps its own colour, yellow at first
  const state = () => hist.now, area = () => state().crop ?? { x: 0, y: 0, w: W, h: H };
  const shown = () => { const list = drag?.live ? state().shapes.map(s => (s.id === drag.live.id ? drag.live : s)) : state().shapes; return draft && draft.type !== 'crop' ? [...list, draft] : list; };
  const selected = () => shown().find(s => s.id === sel);
  const commit = shapes => { hist.set({ ...state(), shapes }); changed(); };
  const changed = () => { render(); onChange(); };

  /* ----- drawing ----- */
  function measure(ctx, s) {
    const px = textSize(s.size, W, H), lines = s.text.split('\n'); ctx.font = `700 ${px}px ${FONT}`;
    return { ...s, tw: Math.max(...lines.map(l => ctx.measureText(l).width)), th: lines.length * px * 1.25 };
  }
  function blurred(s) {        // big averaged tiles; cached because it is drawn on every frame
    const x = Math.max(0, Math.floor(rectOf(s).x)), y = Math.max(0, Math.floor(rectOf(s).y)), w = Math.min(W, Math.ceil(rectOf(s).x + rectOf(s).w)) - x, h = Math.min(H, Math.ceil(rectOf(s).y + rectOf(s).h)) - y;
    if (w < 1 || h < 1) return null;
    const key = [x, y, w, h].join(), old = blurs.get(s.id); if (old?.key === key) return old;
    const tile = Math.max(8, Math.max(W, H) / 80, Math.min(w, h) / 5), tw = Math.max(1, Math.round(w / tile)), th = Math.max(1, Math.round(h / tile));
    const data = base.getContext('2d').getImageData(x, y, w, h).data, sum = new Float64Array(tw * th * 4);
    for (let j = 0, i = 0; j < h; j++) { const row = Math.min(th - 1, Math.floor(j * th / h)) * tw; for (let k = 0; k < w; k++, i += 4) { const t = (row + Math.min(tw - 1, Math.floor(k * tw / w))) * 4; sum[t] += data[i]; sum[t + 1] += data[i + 1]; sum[t + 2] += data[i + 2]; sum[t + 3]++; } }
    const c = make(tw, th), img = new ImageData(tw, th); for (let t = 0; t < sum.length; t += 4) { for (let z = 0; z < 3; z++) img.data[t + z] = sum[t + z] / sum[t + 3]; img.data[t + 3] = 255; }
    c.getContext('2d').putImageData(img, 0, 0);
    const made = { key, c, x, y, w, h }; blurs.set(s.id, made); return made;
  }
  function drawShape(ctx, s) {
    const lw = strokeWidth(s.size, W, H), r = rectOf(s);
    ctx.save(); ctx.strokeStyle = ctx.fillStyle = s.color; ctx.lineWidth = lw; ctx.lineCap = ctx.lineJoin = 'round';
    if (s.type === 'box') ctx.strokeRect(r.x, r.y, r.w, r.h);
    else if (s.type === 'ellipse') { ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, 7); ctx.stroke(); }
    else if (s.type === 'line') { ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); }
    else if (s.type === 'arrow') { ctx.beginPath(); for (const p of arrowOutline(s.x1, s.y1, s.x2, s.y2, lw * 1.5)) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); }
    else if (s.pts) {
      if (s.type === 'highlight') { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.7; ctx.lineWidth = lw * 6; ctx.lineCap = 'butt'; }
      ctx.beginPath(); for (const p of s.pts) ctx.lineTo(...p); if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]); ctx.stroke();
    } else if (s.type === 'hide') { ctx.fillStyle = '#000'; ctx.fillRect(r.x, r.y, r.w, r.h); }
    else if (s.type === 'blur') { const b = blurred(s); if (b) { ctx.imageSmoothingEnabled = false; ctx.drawImage(b.c, b.x, b.y, b.w, b.h); } }
    else if (s.type === 'text') {
      const px = textSize(s.size, W, H); ctx.font = `700 ${px}px ${FONT}`; ctx.textBaseline = 'top'; ctx.lineWidth = px / 6; ctx.strokeStyle = outline(s.color);
      s.text.split('\n').forEach((l, i) => { const y = s.y1 + (i + 0.12) * px * 1.25; ctx.strokeText(l, s.x1, y); ctx.fillText(l, s.x1, y); });
    } else if (s.type === 'step') {
      const R = stepRadius(s.size, W, H); ctx.beginPath(); ctx.arc(s.x1, s.y1, R, 0, 7); ctx.fill(); ctx.lineWidth = R * 0.12; ctx.strokeStyle = outline(s.color); ctx.stroke();
      ctx.fillStyle = outline(s.color); ctx.font = `800 ${R * (s.n > 99 ? 0.8 : 1.1)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.n, s.x1, s.y1 + R * 0.06);
    }
    ctx.restore();
  }
  function outline(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114) > 160 ? '#1e1038' : '#ffffff'; }
  const drawAll = ctx => { ctx.drawImage(base, 0, 0); for (const s of shown()) if (s.id !== typing?.id) drawShape(ctx, s); };

  let scale = 1;       // screen pixels per picture pixel
  function render() { frame ||= requestAnimationFrame(() => { frame = 0; draw(); }); }
  function draw() {
    if (!base || !stage.clientWidth) return;
    const a = area(), dpr = Math.min(2, devicePixelRatio || 1);
    scale = Math.min((stage.clientWidth - 2) / a.w, Math.max(280, innerHeight * 0.68) / a.h, Math.max(1, 240 / Math.max(a.w, a.h)));
    canvas.style.width = a.w * scale + 'px'; canvas.style.height = a.h * scale + 'px';
    const cw = Math.round(a.w * scale * dpr), ch = Math.round(a.h * scale * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext('2d'), z = cw / a.w; ctx.setTransform(z, 0, 0, z, -a.x * z, -a.y * z); ctx.imageSmoothingQuality = 'high';
    drawAll(ctx);
    if (draft?.type === 'crop') {
      const r = rectOf(draft); ctx.fillStyle = 'rgba(30,16,56,.55)'; ctx.beginPath(); ctx.rect(a.x, a.y, a.w, a.h); ctx.rect(r.x, r.y, r.w, r.h); ctx.fill('evenodd');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / scale; ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    const s = selected();
    if (s && s.id !== typing?.id) {
      const b = bounds(s, W, H), pad = strokeWidth(s.size, W, H) / 2 + 5 / scale; ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 1.5 / scale; ctx.setLineDash([5 / scale, 4 / scale]); ctx.strokeRect(b.x - pad, b.y - pad, b.w + 2 * pad, b.h + 2 * pad); ctx.setLineDash([]);
      for (const [x, y] of handles(s)) { ctx.beginPath(); ctx.arc(s[x], s[y], 7 / scale, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); }
    }
    if (typing) placeTextBox();
  }

  /* ----- text ----- */
  function placeTextBox() {
    const a = area(), px = textSize(typing.size, W, H) * scale;
    Object.assign(textBox.style, { left: canvas.offsetLeft + (typing.x1 - a.x) * scale + 'px', top: canvas.offsetTop + (typing.y1 - a.y) * scale + 'px', font: `700 ${px}px/1.25 ${FONT}`, color: typing.color });
    textBox.style.width = '0'; textBox.style.width = Math.max(px * 3, textBox.scrollWidth + px * 0.5) + 'px'; textBox.style.height = '0'; textBox.style.height = textBox.scrollHeight + 'px';
  }
  function startTyping(s) { typing = s; sel = null; textBox.value = s.text; textBox.hidden = false; draw(); textBox.focus(); onChange(); }
  function finishTyping() {
    if (!typing) return;
    const s = typing, text = textBox.value.replace(/\s+$/, ''), old = state().shapes.find(x => x.id === s.id); typing = null; textBox.hidden = true; textBox.value = '';
    if (!old && !text) return changed();
    const rest = state().shapes, done = measure(make(1, 1).getContext('2d'), { ...s, text });
    if (old && old.text === text && old.color === s.color && old.size === s.size) return changed();
    commit(!text ? rest.filter(x => x.id !== s.id) : old ? rest.map(x => (x.id === s.id ? done : x)) : [...rest, done]);
  }
  textBox.addEventListener('input', placeTextBox); textBox.addEventListener('blur', finishTyping);
  textBox.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); finishTyping(); canvas.focus(); } });

  /* ----- pointer ----- */
  function at(e) { const r = canvas.getBoundingClientRect(), a = area(); return { x: a.x + (e.clientX - r.left - 1) / scale, y: a.y + (e.clientY - r.top - 1) / scale }; }
  canvas.addEventListener('pointerdown', e => {
    if (!base || drag || e.button) return;
    if (typing) { e.preventDefault(); finishTyping(); return; }
    e.preventDefault(); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId);
    const p = at(e), t = opt.tool, common = { id: nextId, x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: opt.color, size: opt.size };
    drag = { id: e.pointerId, from: p, moved: false };
    if (t === 'select') {
      const cur = selected(), reach = (e.pointerType === 'touch' ? 20 : 11) / scale, h = cur && handles(cur).find(([x, y]) => Math.hypot(cur[x] - p.x, cur[y] - p.y) < reach);
      const target = h ? cur : hit(state().shapes, p.x, p.y, (e.pointerType === 'touch' ? 14 : 6) / scale, W, H);
      sel = target?.id ?? null; Object.assign(drag, { shape: target, handle: h }); changed(); return;
    }
    sel = null;
    if (t === 'text') { drag = null; nextId++; startTyping({ ...common, type: 'text', text: '' }); return; }
    if (t === 'step') { nextId++; drag = null; commit([...state().shapes, { ...common, type: 'step', n: nextStep(state().shapes) }]); return; }
    draft = { ...common, type: t, ...((t === 'pen' || t === 'highlight') && { pts: [[p.x, p.y]] }) }; changed();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = at(e), dx = p.x - drag.from.x, dy = p.y - drag.from.y; if (Math.hypot(dx, dy) * scale > 3) drag.moved = true;
    if (draft) {
      if (draft.pts) { for (const q of e.getCoalescedEvents?.() ?? [e]) { const c = at(q); draft.pts.push([c.x, c.y]); } }
      else Object.assign(draft, { x2: p.x, y2: p.y }, e.shiftKey && draft.type !== 'crop' && constrain(draft.type, draft.x1, draft.y1, p.x, p.y));
    } else if (drag.shape && drag.moved) drag.live = drag.handle ? { ...drag.shape, [drag.handle[0]]: p.x, [drag.handle[1]]: p.y } : moved(drag.shape, dx, dy);
    render();
  });
  function end(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag, s = draft; drag = null; draft = null;
    if (cancelled) { blurs.clear(); return changed(); }
    if (d.live) return commit(state().shapes.map(x => (x.id === d.live.id ? d.live : x)));
    if (s?.type === 'crop') { const c = cropRect(s, W, H); if (c) hist.set({ ...state(), crop: c }); }
    else if (s && (d.moved || s.pts)) { nextId++; return commit([...state().shapes, s]); }
    changed();
  }
  canvas.addEventListener('pointerup', e => end(e)); canvas.addEventListener('pointercancel', e => end(e, true));
  canvas.addEventListener('dblclick', e => { const p = at(e), s = hit(state().shapes, p.x, p.y, 6 / scale, W, H); if (opt.tool === 'select' && s?.type === 'text') startTyping({ ...s }); });

  const remove = () => { if (selected()) { const id = sel; sel = null; commit(state().shapes.filter(s => s.id !== id)); } };
  const step = back => { finishTyping(); sel = null; back ? hist.undo() : hist.redo(); changed(); };
  function restyle(key, value) {
    opt[key] = value;
    if (typing) { typing[key] = value; draw(); onChange(); return; }
    const s = selected(); if (!s) return onChange();
    const next = { ...s, [key]: value }; commit(state().shapes.map(x => (x.id === s.id ? (s.type === 'text' ? measure(make(1, 1).getContext('2d'), next) : next) : x)));
  }
  canvas.addEventListener('keydown', e => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = selected();
    if (e.key === 'Delete' || e.key === 'Backspace') { if (s) { e.preventDefault(); remove(); } }
    else if (e.key === 'Escape') { sel = null; changed(); }
    else if (by && s) { e.preventDefault(); const n = e.shiftKey ? 10 : 1; commit(state().shapes.map(x => (x.id === s.id ? moved(s, by[0] * n, by[1] * n) : x))); }
  });

  return {
    opt, render, remove, finishTyping,
    undo: () => step(true), redo: () => step(false),
    get canUndo() { return hist.canUndo; }, get canRedo() { return hist.canRedo; }, get selection() { return selected(); }, get cropped() { return !!state().crop; }, get size() { return area(); }, get open() { return !!base; }, get edited() { return hist.canUndo; },
    load(picture) { base = picture; W = base.width; H = base.height; hist = makeHistory({ shapes: [], crop: null }); draft = drag = typing = sel = null; textBox.hidden = true; blurs.clear(); changed(); },
    setTool(t) { finishTyping(); if ((t === 'highlight') !== (opt.tool === 'highlight')) [opt.color, otherColor] = [otherColor, opt.color]; opt.tool = t; if (t !== 'select') sel = null; changed(); },
    setColor: c => restyle('color', c), setSize: n => restyle('size', n),
    uncrop() { finishTyping(); hist.set({ ...state(), crop: null }); changed(); },
    /** The finished picture at full size. */
    result() { finishTyping(); const a = area(), c = make(a.w, a.h), x = c.getContext('2d'); x.translate(-a.x, -a.y); drawAll(x); return c; },
  };
}
