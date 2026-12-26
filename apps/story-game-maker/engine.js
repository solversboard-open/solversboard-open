// The rules of a running story. `engine` is also written as text into the file for readers, so it may use nothing from outside.
/** data: see dataOf in logic.js. A state is { at, have: { thing: n }, seen: { page: 1 } }. */
export function engine(data) {
  const kind = new Map(data.items.map(i => [i.id, i])), fits = (st, c) => { if (!c) return true; if (c.k === 'been') return !!st.seen[c.page]; if (c.k === 'new') return !st.seen[c.page]; const n = st.have[c.item] ?? 0; return c.k === 'has' ? n >= c.n : n < c.n; };
  /** Arrives at a page: changes the state and returns what was got or lost, [[thing, how many]]. */
  const enter = (st, id) => { const p = data.pages[id], out = []; st.at = id; if (!p) return out; if (!(p.once && st.seen[id])) for (const g of p.gets) { const it = kind.get(g.item); if (!it) continue; const was = st.have[g.item] ?? 0, now = Math.max(0, Math.min(it.num ? 9999 : 1, was + g.n)); st.have[g.item] = now; if (now !== was) out.push([g.item, now - was]); } st.seen[id] = 1; return out; };
  const begin = at => { const st = { at: '', have: {}, seen: {} }; for (const i of data.items) if (i.start) st.have[i.id] = i.start; const got = enter(st, at ?? data.start); return { st, got }; }, paras = (st, name) => (data.pages[st.at]?.paras ?? []).filter(p => fits(st, p.if)).map(p => p.text.replace(/\{([^{}]{1,40})\}/g, (all, w) => { const k = w.trim().toLowerCase(); if (k === 'name') return name || data.noName; const it = data.items.find(i => i.name.toLowerCase() === k); return it ? String(st.have[it.id] ?? 0) : all; }));
  /** Where a choice leads. chance: a number from 0 to 1. */
  const target = (c, chance) => (c.luck && c.other && chance * 6 >= c.luck ? c.other : c.to);
  return { fits, enter, begin, paras, target };
}
