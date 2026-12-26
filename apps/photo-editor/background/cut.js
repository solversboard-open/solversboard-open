/**
 * Splits a small photo into subject and background with GrabCut: no AI, just colour statistics and a minimum graph cut.
 * rgba: w*h*4 bytes. marks: w*h bytes, 0 = decide for me, 1 = background for sure, 2 = subject for sure.
 * start: optional earlier result to continue from. hold: optional, how strongly each pixel should stay as it was in start.
 * Returns w*h bytes, 1 = subject.
 * The function is self-contained on purpose: app.js turns it into a background worker with toString().
 */
export function segment(rgba, w, h, marks, start = null, rounds = 4, hold = null) {
  const n = w * h, K = 5, GAMMA = 50, px = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { px[i * 3] = rgba[i * 4]; px[i * 3 + 1] = rgba[i * 4 + 1]; px[i * 3 + 2] = rgba[i * 4 + 2]; }

  /* ----- colour models: each side is described by up to K clusters of similar colours ----- */
  function fit(list) {
    const m = list.length, k = Math.min(K, m), group = new Uint8Array(m), centre = new Float64Array(k * 3);
    // spread the starting centres out: each one is the colour furthest from those already chosen
    const far = new Float32Array(m).fill(Infinity);
    let pick = m >> 1;
    for (let c = 0; c < k; c++) {
      const p = list[pick] * 3; centre[c * 3] = px[p]; centre[c * 3 + 1] = px[p + 1]; centre[c * 3 + 2] = px[p + 2];
      let best = -1;
      for (let j = 0; j < m; j++) {
        const q = list[j] * 3, d = (px[q] - px[p]) ** 2 + (px[q + 1] - px[p + 1]) ** 2 + (px[q + 2] - px[p + 2]) ** 2;
        if (d < far[j]) far[j] = d;
        if (far[j] > best) { best = far[j]; pick = j; }
      }
    }
    for (let it = 0; it < 8; it++) {
      const sum = new Float64Array(k * 4);
      for (let j = 0; j < m; j++) {
        const q = list[j] * 3; let b = 0, bd = Infinity;
        for (let c = 0; c < k; c++) { const d = (px[q] - centre[c * 3]) ** 2 + (px[q + 1] - centre[c * 3 + 1]) ** 2 + (px[q + 2] - centre[c * 3 + 2]) ** 2; if (d < bd) { bd = d; b = c; } }
        group[j] = b; sum[b * 4] += px[q]; sum[b * 4 + 1] += px[q + 1]; sum[b * 4 + 2] += px[q + 2]; sum[b * 4 + 3]++;
      }
      for (let c = 0; c < k; c++) if (sum[c * 4 + 3]) for (let z = 0; z < 3; z++) centre[c * 3 + z] = sum[c * 4 + z] / sum[c * 4 + 3];
    }
    const out = [];
    for (let c = 0; c < k; c++) {
      let cnt = 0, a = 0, b = 0, d = 0, e = 0, f = 0, g = 0; const [r0, g0, b0] = [centre[c * 3], centre[c * 3 + 1], centre[c * 3 + 2]];
      for (let j = 0; j < m; j++) if (group[j] === c) { const q = list[j] * 3, x = px[q] - r0, y = px[q + 1] - g0, z = px[q + 2] - b0; cnt++; a += x * x; b += x * y; d += x * z; e += y * y; f += y * z; g += z * z; }
      if (!cnt) continue;
      a = a / cnt + 12; e = e / cnt + 12; g = g / cnt + 12; b /= cnt; d /= cnt; f /= cnt;
      const A = e * g - f * f, B = d * f - b * g, D = b * f - d * e, det = a * A + b * B + d * D;
      out.push({ r0, g0, b0, k: cnt / m / Math.sqrt(det), a: A / det, b: B / det, d: D / det, e: (a * g - d * d) / det, f: (b * d - a * f) / det, g: (a * e - b * b) / det });
    }
    return out;
  }
  function cost(model, i) {   // how badly this colour fits: 0 = perfect
    const r = px[i * 3], gg = px[i * 3 + 1], bb = px[i * 3 + 2]; let p = 1e-30;
    for (const m of model) { const x = r - m.r0, y = gg - m.g0, z = bb - m.b0; p += m.k * Math.exp(-0.5 * (x * x * m.a + y * y * m.e + z * z * m.g + 2 * (x * y * m.b + x * z * m.d + y * z * m.f))); }
    return -Math.log(p);
  }

  /* ----- links between neighbours: cheap to cut where the colour changes, dear where it doesn't ----- */
  // The grid has a one-pixel empty frame, so neighbours never need a bounds check. Direction d and d ^ 1 are opposites.
  const W = w + 2, N = W * (h + 2), step = [1, -1, W, -W, W + 1, -W - 1, W - 1, 1 - W], at = i => (Math.floor(i / w) + 1) * W + (i % w) + 1;
  const link = new Int32Array(N * 8), inside = new Int32Array(N).fill(-1);
  for (let i = 0; i < n; i++) inside[at(i)] = i;
  const diff = (i, j) => (px[i * 3] - px[j * 3]) ** 2 + (px[i * 3 + 1] - px[j * 3 + 1]) ** 2 + (px[i * 3 + 2] - px[j * 3 + 2]) ** 2;
  let total = 0, pairs = 0;
  for (let p = 0; p < N; p++) if (inside[p] >= 0) for (let d = 0; d < 8; d += 2) { const q = inside[p + step[d]]; if (q >= 0) { total += diff(inside[p], q); pairs++; } }
  const beta = total > 0 ? pairs / (2 * total) : 0;
  for (let p = 0; p < N; p++) if (inside[p] >= 0) for (let d = 0; d < 8; d += 2) {
    const q = inside[p + step[d]]; if (q < 0) continue;
    link[p * 8 + d] = link[(p + step[d]) * 8 + (d ^ 1)] = Math.round(100 * GAMMA / (d < 4 ? 1 : Math.SQRT2) * Math.exp(-beta * diff(inside[p], q))) + 1;
  }

  /* ----- minimum cut (Boykov-Kolmogorov). t > 0 pulls towards subject, t < 0 towards background ----- */
  function minCut(t) {
    const cap = link.slice(), tree = new Uint8Array(N), par = new Int8Array(N).fill(-1), dist = new Int32Array(N), stampOf = new Int32Array(N);
    const ROOT = 8, ORPHAN = 9, queue = new Int32Array(N + 1), queued = new Uint8Array(N);
    let head = 0, tail = 0, time = 0, orphans = [];
    const wake = p => { if (!queued[p]) { queued[p] = 1; queue[tail] = p; tail = tail === N ? 0 : tail + 1; } };
    for (let p = 0; p < N; p++) if (t[p]) { tree[p] = t[p] > 0 ? 1 : 2; par[p] = ROOT; dist[p] = 1; wake(p); }
    const room = (p, d) => (tree[p] === 1 ? cap[p * 8 + d] : cap[(p + step[d]) * 8 + (d ^ 1)]);   // can p's tree still grow this way?
    const orphan = p => { par[p] = ORPHAN; orphans.push(p); };

    function augment(a, d) {              // a is on the subject side, a + step[d] on the background side
      const b = a + step[d]; let flow = cap[a * 8 + d], p, x;
      for (p = a; par[p] !== ROOT; p += step[par[p]]) flow = Math.min(flow, cap[(p + step[par[p]]) * 8 + (par[p] ^ 1)]);
      flow = Math.min(flow, t[p]);
      for (p = b; par[p] !== ROOT; p += step[par[p]]) flow = Math.min(flow, cap[p * 8 + par[p]]);
      flow = Math.min(flow, -t[p]);
      cap[a * 8 + d] -= flow; cap[b * 8 + (d ^ 1)] += flow;
      for (p = a; par[p] !== ROOT; p = x) { x = p + step[par[p]]; const down = x * 8 + (par[p] ^ 1); cap[p * 8 + par[p]] += flow; if (!(cap[down] -= flow)) orphan(p); }
      if (!(t[p] -= flow)) orphan(p);
      for (p = b; par[p] !== ROOT; p = x) { x = p + step[par[p]]; const up = p * 8 + par[p]; cap[x * 8 + (par[p] ^ 1)] += flow; if (!(cap[up] -= flow)) orphan(p); }
      if (!(t[p] += flow)) orphan(p);
    }
    function adopt(p) {
      const side = tree[p]; let best = -1, bestD = Infinity;
      for (let d = 0; d < 8; d++) {
        const q = p + step[d];
        if (tree[q] !== side || par[q] === ORPHAN || !room(q, d ^ 1)) continue;
        let j = q, len = 0;                // does q still lead to the root?
        while (true) {
          if (stampOf[j] === time) { len += dist[j]; break; }
          const pj = par[j]; len++;
          if (pj === ROOT) { stampOf[j] = time; dist[j] = 1; break; }
          if (pj === ORPHAN || pj < 0) { len = Infinity; break; }
          j += step[pj];
        }
        if (len === Infinity) continue;
        if (len < bestD) { bestD = len; best = d; }
        for (j = q; stampOf[j] !== time; j += step[par[j]]) { stampOf[j] = time; dist[j] = len--; }
      }
      if (best >= 0) { par[p] = best; stampOf[p] = time; dist[p] = bestD + 1; return; }
      for (let d = 0; d < 8; d++) {
        const q = p + step[d]; if (tree[q] !== side) continue;
        if (room(q, d ^ 1)) wake(q);
        if (par[q] < 8 && par[q] >= 0 && q + step[par[q]] === p) orphan(q);
      }
      tree[p] = 0; par[p] = -1;
    }
    while (head !== tail) {
      const p = queue[head]; let again = true;
      while (again) {
        again = false;
        if (!tree[p]) break;
        for (let d = 0; d < 8; d++) {
          if (!room(p, d)) continue;
          const q = p + step[d];
          if (!tree[q]) { tree[q] = tree[p]; par[q] = d ^ 1; stampOf[q] = stampOf[p]; dist[q] = dist[p] + 1; wake(q); }
          else if (tree[q] !== tree[p]) {
            if (tree[p] === 1) augment(p, d); else augment(q, d ^ 1);
            time++; for (let o = 0; o < orphans.length; o++) adopt(orphans[o]); orphans = [];
            again = true; break;
          } else if (stampOf[q] <= stampOf[p] && dist[q] > dist[p] && par[q] !== ROOT) { par[q] = d ^ 1; stampOf[q] = stampOf[p]; dist[q] = dist[p] + 1; }
        }
      }
      queued[p] = 0; head = head === N ? 0 : head + 1;
    }
    return tree;
  }

  /* ----- alternate: learn colours from the current split, then find the best split for those colours ----- */
  const label = new Uint8Array(n);
  for (let i = 0; i < n; i++) label[i] = marks[i] ? marks[i] - 1 : start ? start[i] : 1;
  for (let round = 0; round < rounds; round++) {
    const side = [[], []]; for (let i = 0; i < n; i++) side[label[i]].push(i);
    if (!side[0].length || !side[1].length) break;
    const back = fit(side[0]), front = fit(side[1]), t = new Int32Array(N), SURE = 100 * GAMMA * 9;
    for (let i = 0; i < n; i++) t[at(i)] = marks[i] === 1 ? -SURE : marks[i] === 2 ? SURE : Math.max(-SURE, Math.min(SURE, Math.round(100 * (cost(back, i) - cost(front, i) + (hold ? (start[i] ? hold[i] : -hold[i]) : 0)))));
    const tree = minCut(t); let changed = 0;
    for (let i = 0; i < n; i++) { const v = marks[i] ? marks[i] - 1 : tree[at(i)] === 1 ? 1 : 0; if (v !== label[i]) { label[i] = v; changed++; } }
    if (changed < n * 0.0005) break;
  }
  return label;
}
