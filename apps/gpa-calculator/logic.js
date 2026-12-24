// Grading scales and all sums. No browser features, so it can be tested in Node.
// Averages are kept as whole-number fractions (points x 1000, units x 100), so 4.495 is never lost to decimals.
const G = (...list) => list.map(([g, p, min]) => ({ g, p: String(p), min: String(min) })), C = (...list) => list.map(([n, min]) => ({ n, min: min.toFixed(2) }));
/** Common versions of each scale. Schools differ, so the app says to check and lets people change them. */
export const SCALES = {
  ng5: { grades: G(['A', 5, 70], ['B', 4, 60], ['C', 3, 50], ['D', 2, 45], ['E', 1, 40], ['F', 0, 0]), classes: C(['First Class', 4.5], ['Second Class Upper', 3.5], ['Second Class Lower', 2.4], ['Third Class', 1.5]) },
  ngpoly: { grades: G(['A', 4, 75], ['AB', 3.5, 70], ['B', 3.25, 65], ['BC', 3, 60], ['C', 2.75, 55], ['CD', 2.5, 50], ['D', 2.25, 45], ['E', 2, 40], ['F', 0, 0]), classes: C(['Distinction', 3.5], ['Upper Credit', 3], ['Lower Credit', 2.5], ['Pass', 2]) },
  gh4: { grades: G(['A', 4, 80], ['B+', 3.5, 75], ['B', 3, 70], ['C+', 2.5, 65], ['C', 2, 60], ['D+', 1.5, 55], ['D', 1, 50], ['E', 0.5, 45], ['F', 0, 0]), classes: C(['First Class', 3.6], ['Second Class Upper', 3], ['Second Class Lower', 2], ['Third Class', 1.5], ['Pass', 1]) },
  us4: { grades: G(['A', 4, 93], ['A-', 3.7, 90], ['B+', 3.3, 87], ['B', 3, 83], ['B-', 2.7, 80], ['C+', 2.3, 77], ['C', 2, 73], ['C-', 1.7, 70], ['D+', 1.3, 67], ['D', 1, 63], ['D-', 0.7, 60], ['F', 0, 0]), classes: [] },
  us4s: { grades: G(['A', 4, 90], ['B', 3, 80], ['C', 2, 70], ['D', 1, 60], ['F', 0, 0]), classes: [] },
  us43: { grades: G(['A+', 4.3, 97], ['A', 4, 93], ['A-', 3.7, 90], ['B+', 3.3, 87], ['B', 3, 83], ['B-', 2.7, 80], ['C+', 2.3, 77], ['C', 2, 73], ['C-', 1.7, 70], ['D+', 1.3, 67], ['D', 1, 63], ['D-', 0.7, 60], ['F', 0, 0]), classes: [] },
  au7: { grades: G(['HD', 7, 85], ['D', 6, 75], ['C', 5, 65], ['P', 4, 50], ['F', 0, 0]), classes: [] },
  in10: { grades: G(['O', 10, 90], ['A+', 9, 80], ['A', 8, 70], ['B+', 7, 60], ['B', 6, 50], ['C', 5, 45], ['P', 4, 40], ['F', 0, 0]), classes: [] },
};
export const scaleOf = id => ({ id, ...structuredClone(SCALES[id]) });

/** "3,5" or "3.5" to a number that is 0 or more; null for anything else. */
export function num(v) { const s = String(v ?? '').trim().replace(',', '.').replace(/%$/, ''); return /^(\d{1,7}(\.\d*)?|\.\d+)$/.test(s) ? parseFloat(s) : null; }
const whole = (v, k) => Math.round(v * k);
/** a / b with two decimals, halves up, worked out without decimals. */
export const two = ({ sum, units }) => (Math.floor((200 * sum + units * 1000) / (2 * units * 1000)) / 100).toFixed(2);
export const maxOf = scale => Math.max(0, ...scale.grades.map(g => num(g.p) ?? 0));

export function gradeFor(scale, score) { const n = num(score); if (n === null || n > 100) return null; return scale.grades.filter(g => g.g.trim() && num(g.p) !== null && num(g.min) !== null && num(g.min) <= n).sort((a, b) => num(b.min) - num(a.min))[0] ?? null; }
export const started = c => !!(c.name.trim() || c.units.trim() || c.grade || c.score.trim());
/** The points of a course, or null when something is missing. */
export function pointsOf(c, doc) { const g = doc.enter === 'score' ? gradeFor(doc.scale, c.score) : doc.scale.grades.find(x => x.g.trim() && x.g === c.grade); return g ? num(g.p) : null; }
const add = (a, b) => ({ sum: a.sum + b.sum, units: a.units + b.units });
export function semesterOf(s, doc) {
  let r = { sum: 0, units: 0 }, skipped = 0; for (const c of s.courses) { if (c.off || !started(c)) continue; const u = num(c.units), p = pointsOf(c, doc); if (!u || p === null) { if (c.units.trim() || c.grade || c.score.trim()) skipped++; continue; } r = add(r, { sum: whole(u, 100) * whole(p, 1000), units: whole(u, 100) }); } return { ...r, skipped };
}
/** What people had before the semesters they list. bad: filled in wrongly. */
export function baseOf(doc) { if (!doc.base.on) return { sum: 0, units: 0, bad: false }; const g = num(doc.base.gpa), u = num(doc.base.units); if (g === null || !u || g > maxOf(doc.scale)) return { sum: 0, units: 0, bad: !!(doc.base.gpa.trim() || doc.base.units.trim()) }; return { sum: whole(g, 1000) * whole(u, 100), units: whole(u, 100), bad: false }; }
export function totals(doc) { const base = baseOf(doc); let now = { sum: base.sum, units: base.units }, plan = { ...now }, planned = 0; for (const s of doc.semesters) { const r = semesterOf(s, doc); plan = add(plan, r); if (s.planned) planned += s.courses.reduce((n, c) => n + (c.off ? 0 : whole(num(c.units) ?? 0, 100)), 0); else now = add(now, r); } return { now, plan, planned, bad: base.bad }; }

const classList = scale => scale.classes.filter(c => c.n.trim() && num(c.min) !== null).sort((a, b) => num(b.min) - num(a.min));
/** The class a CGPA falls in, using two decimals as most transcripts do. up: only reached because of rounding. */
export function classOf(scale, r) { if (!r.units) return null; const shown = +two(r), c = classList(scale).find(x => num(x.min) <= shown); return c ? { name: c.n.trim(), up: r.sum < whole(num(c.min), 1000) * r.units } : null; }

/** What average is needed over the units left. state: 'need', 'safe' or 'never'. */
export function needed(now, goal, left, max) {
  const total = now.units + left, want = whole(goal, 1000) * total - now.sum, top = { sum: now.sum + whole(max, 1000) * left, units: total }; if (want <= 0) return { state: 'safe' };
  if (want > whole(max, 1000) * left) return { state: 'never', top: two(top) }; return { state: 'need', avg: (Math.ceil(want / left / 10 - 1e-9) / 100).toFixed(2) };                                    // rounded up, so reaching it is always enough
}
export const classNeeds = (doc, now, left) => classList(doc.scale).map(c => ({ name: c.n.trim(), min: c.min, ...needed(now, num(c.min), left, maxOf(doc.scale)) }));

/** Exam: marks so far, what is left, and what is needed. */
export function examOf(e) {
  let have = 0, open = 0, used = 0, bad = false;
  for (const p of e.parts) { if (![p.got, p.weight].some(v => v.trim())) continue; const got = num(p.got), of = num(p.of), w = num(p.weight); if (!w) { bad = true; continue; } if (!p.got.trim()) { open += w; used += w; continue; } if (got === null || !of || got > of) { bad = true; continue; } have += got / of * w; used += w; }
  const rest = Math.max(0, Math.round((100 - used) * 1000) / 1000), own = num(e.weight), exam = own ?? rest, left = open + exam; return { have, left, rest, total: Math.round((used + exam) * 1000) / 1000, bad };
}
const up = n => Math.ceil(n * 10 - 1e-6) / 10;
export function examNeed(x, goal) { const need = goal - x.have; if (need <= 1e-9) return { state: 'safe' }; if (!x.left || need > x.left + 1e-9) return { state: 'never', top: Math.floor((x.have + x.left) * 10 + 1e-6) / 10 }; return { state: 'need', percent: up(need / x.left * 100), marks: up(need) }; }
export const examGrades = (doc, x) => doc.scale.grades.filter(g => g.g.trim() && num(g.min) > 0).sort((a, b) => num(b.min) - num(a.min)).map(g => ({ g: g.g.trim(), min: g.min, ...examNeed(x, num(g.min)) }));

/* ---------- the document ---------- */
export const course = () => ({ name: '', units: '', grade: '', score: '', off: false });
export const semester = (planned = false) => ({ name: '', planned, courses: Array.from({ length: 4 }, course) });
export const part = () => ({ name: '', got: '', of: '', weight: '' });
export const newDoc = (scale = 'us4') => ({ id: 'main', scale: scaleOf(scale), enter: 'grade', base: { on: false, gpa: '', units: '' }, semesters: [semester()], goal: '', left: '', exam: { parts: [part()], weight: '', want: '' }, changed: 0 });
const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : ''), rows = (v, make, max) => (Array.isArray(v) ? v : []).slice(0, max).filter(x => x && typeof x === 'object').map(make), texts = (from, keys) => Object.fromEntries(keys.map(k => [k, str(from?.[k])]));
/** Keeps only what belongs in a document; used for backups. */
export function clean(d) {
  const e = newDoc(), id = d.scale?.id, grades = rows(d.scale?.grades, g => texts(g, ['g', 'p', 'min']), 60); return { ...e, scale: grades.length ? { id: Object.hasOwn(SCALES, id) ? id : 'custom', grades, classes: rows(d.scale?.classes, c => texts(c, ['n', 'min']), 30) } : e.scale, enter: d.enter === 'score' ? 'score' : 'grade', base: { on: !!d.base?.on, ...texts(d.base, ['gpa', 'units']) }, goal: str(d.goal), left: str(d.left),
    semesters: rows(d.semesters, s => ({ name: str(s.name), planned: !!s.planned, courses: rows(s.courses, c => ({ ...texts(c, ['name', 'units', 'grade', 'score']), off: !!c.off }), 300) }), 100), exam: { parts: rows(d.exam?.parts, p => texts(p, ['name', 'got', 'of', 'weight']), 100), ...texts(d.exam, ['weight', 'want']) } };
}
export const readBackup = data => (data?.app === 'gpa-calculator' && data.doc && typeof data.doc === 'object' ? clean(data.doc) : null);
/** A table for spreadsheets. Text that a spreadsheet could run as a formula is made harmless. */
export function toCsv(doc, words) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s) && !/^[-+]$/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s; }, out = [[words.semester, words.course, words.units, words.score, words.grade, words.points]];
  doc.semesters.forEach((s, i) => { const n = s.name.trim() || words.name(i + 1); for (const c of s.courses) { if (!started(c)) continue; const p = pointsOf(c, doc); out.push([n, c.name, c.units, doc.enter === 'score' ? c.score : '', doc.enter === 'score' ? gradeFor(doc.scale, c.score)?.g : p === null ? '' : c.grade, p ?? '']); } const r = semesterOf(s, doc); if (r.units) out.push([n, words.gpa, r.units / 100, '', '', two(r)]); }); const all = totals(doc).now; if (all.units) out.push(['', words.cgpa, all.units / 100, '', '', two(all)]); return '\ufeff' + out.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
