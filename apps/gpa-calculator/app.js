import { SCALES, scaleOf, num, two, maxOf, gradeFor, semesterOf, totals, classOf, needed, classNeeds, examOf, examNeed, examGrades, course, semester, part, newDoc, clean, readBackup, toCsv } from './logic.js';
import { Keep } from './keep.js';
import { t } from './words.js';

const $ = id => document.getElementById(id), make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '', home = { 'Africa/Lagos': 'ng5', 'Africa/Accra': 'gh4', 'Asia/Kolkata': 'in10', 'Asia/Calcutta': 'in10' }[zone] ?? (zone.startsWith('Australia/') ? 'au7' : 'us4');

/* ---------- saving ---------- */
const keep = new Keep('sb-open-gpa-calculator', () => { const d = keep.docs[0]; if (d && d.changed > doc.changed && !saving) { doc = load(d); show(); say(t('other')); } });
const load = d => ({ ...clean(d), changed: +d.changed || 0 }); let doc = keep.docs[0] ? load(keep.docs[0]) : newDoc(home), tab = 'grades', saving = 0;
function flush() { if (!saving) return; clearTimeout(saving); saving = 0; doc.changed = Date.now(); $('full').hidden = keep.put(doc); }
const changed = () => { clearTimeout(saving); saving = setTimeout(flush, 400); results(); };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
let hide = 0;
function say(text, undo) { const box = $('toast'); box.hidden = false; box.firstElementChild.textContent = text; box.lastElementChild.hidden = !undo; box.lastElementChild.onclick = () => { box.hidden = true; undo?.(); }; clearTimeout(hide); hide = setTimeout(() => { box.hidden = true; }, undo ? 9000 : 4500); }

/* ---------- small building parts ---------- */
const check = (el, max = Infinity) => { const v = num(el.value), bad = !!el.value.trim() && (v === null || v > max); el.setAttribute('aria-invalid', bad); el.title = bad ? t('bad') : ''; };
function field(box, key, label, { number, max, list } = {}) {
  const el = make('input', { type: 'text', value: box[key], autocomplete: 'off', maxLength: number ? 12 : 120 }); el.dataset.key = key; if (number) { el.inputMode = 'decimal'; check(el, max); }
  el.addEventListener('input', () => { box[key] = el.value; if (number) check(el, max); list?.(el); changed(); }); return make('label', { className: 'sb-field' }, make('span', { textContent: label }), el);
}
const cross = (label, onclick) => make('button', { type: 'button', className: 'mini icon', textContent: '×', ariaLabel: label, title: label, onclick });
/** Takes something out of a list, with a way back. */
function takeOut(all, i, name, redraw, focus) { const [x] = all.splice(i, 1), here = doc; redraw(); changed(); $(focus)?.focus(); say(t('removed', { n: name }), () => { if (doc !== here) return; all.splice(i, 0, x); redraw(); changed(); }); }
const chips = (box, keys, get, set) => box.append(...keys.map(([k, label]) => { const b = make('button', { type: 'button', className: 'chip', textContent: t(label), onclick: () => { set(k); for (const x of box.children) x.setAttribute('aria-pressed', x.dataset.k === get()); } }); b.dataset.k = k; return b; }));
const press = (box, k) => { for (const x of box.children) x.setAttribute('aria-pressed', x.dataset.k === k); };

/* ---------- grading scale ---------- */
$('scale').append(...Object.keys(SCALES).map(k => make('option', { value: k, textContent: t(k) })), make('option', { value: 'custom', textContent: t('custom') }));
$('scale').onchange = () => { const id = $('scale').value; if (id === 'custom') { doc.scale.id = 'custom'; $('edit').open = true; } else doc.scale = scaleOf(id); show(); changed(); };
const own = () => { doc.scale.id = 'custom'; $('scale').value = 'custom'; };
function scaleRows() {
  const s = doc.scale, edited = again => { own(); if (again) semesters(); };
  $('grades').replaceChildren(...s.grades.map((g, i) => make('div', { className: 'row g' }, field(g, 'g', t('grade'), { list: el => { const old = el.dataset.was ?? ''; for (const m of doc.semesters) for (const c of m.courses) if (old && c.grade === old) c.grade = g.g; el.dataset.was = g.g; edited(true); } }), field(g, 'p', t('points'), { number: true, list: () => edited(true) }), field(g, 'min', t('min'), { number: true, max: 100, list: () => edited(true) }), cross(t('removeGrade', { n: g.g }), () => takeOut(s.grades, i, g.g || t('grade'), () => { edited(true); scaleRows(); }, 'add-grade')))));
  for (const el of $('grades').querySelectorAll('[data-key=g]')) el.dataset.was = el.value;
  $('classes').replaceChildren(...s.classes.map((c, i) => make('div', { className: 'row k' }, field(c, 'n', t('class_'), { list: () => edited() }), field(c, 'min', t('from'), { number: true, list: () => edited() }), cross(t('removeClass', { n: c.n }), () => takeOut(s.classes, i, c.n || t('class_'), () => { edited(); scaleRows(); }, 'add-class'))))); $('no-classes').hidden = s.classes.length > 0;
}
$('add-grade').onclick = () => { own(); doc.scale.grades.push({ g: '', p: '', min: '' }); scaleRows(); $('grades').lastElementChild.querySelector('input').focus(); changed(); };
$('add-class').onclick = () => { own(); doc.scale.classes.push({ n: '', min: '' }); scaleRows(); $('classes').lastElementChild.querySelector('input').focus(); changed(); };

/* ---------- semesters ---------- */
function gradePick(c) {
  const el = make('select', {}, make('option', { value: '', textContent: t('pick') }), ...doc.scale.grades.filter(g => g.g.trim()).map(g => make('option', { value: g.g, textContent: g.p ? `${g.g} (${g.p})` : g.g }))); el.value = doc.scale.grades.some(g => g.g === c.grade) ? c.grade : ''; el.dataset.key = 'grade';
  el.onchange = () => { c.grade = el.value; changed(); }; return make('label', { className: 'sb-field' }, make('span', { textContent: t('grade') }), el);
}
function scoreField(c) { const mark = make('small'), put = () => { mark.textContent = gradeFor(doc.scale, c.score)?.g ?? ''; }, f = field(c, 'score', t('score'), { number: true, max: 100, list: put }); f.firstElementChild.append(' ', mark); put(); return f; }
function courseRow(s, c, i, again) {
  const count = make('input', { type: 'checkbox', checked: !c.off, onchange: () => { c.off = !count.checked; row.classList.toggle('off', c.off); changed(); } });
  const row = make('div', { className: 'row c' + (c.off ? ' off' : '') }, field(c, 'name', t('course')), field(c, 'units', t('units'), { number: true }), doc.enter === 'score' ? scoreField(c) : gradePick(c), make('label', { className: 'check' }, make('span', { textContent: t('count') }), count), cross(t('removeCourse'), () => { s.courses.splice(i, 1); again(); changed(); (again.box.children[i] ?? again.box.lastElementChild)?.querySelector('input')?.focus(); if (c.name || c.units || c.grade || c.score) { const here = doc; say(t('removed', { n: c.name || t('course') }), () => { if (doc !== here) return; s.courses.splice(i, 0, c); again(); changed(); }); } })); return row;
}
const nameOf = (s, i) => s.name.trim() || t('semester', { n: i + 1 });
function semesterBox(s, i) {
  const box = make('div', { className: 'rows' }), again = () => box.replaceChildren(...s.courses.map((c, k) => courseRow(s, c, k, again))); again.box = box; again();
  const name = field(s, 'name', t('semesterName')); name.querySelector('input').placeholder = t('semester', { n: i + 1 }); const plan = make('input', { type: 'checkbox', checked: s.planned, onchange: () => { s.planned = plan.checked; card.classList.toggle('plan', s.planned); changed(); } });
  const add = make('button', { type: 'button', className: 'mini', textContent: t('addCourse'), onclick: () => { s.courses.push(course()); again(); box.lastElementChild.querySelector('input').focus(); changed(); } }), card = make('section', { className: 'sb-card' + (s.planned ? ' plan' : ''), ariaLabel: nameOf(s, i) }, make('div', { className: 'sem-head' }, name, make('span', { className: 'sem-gpa' })), box, make('p', { className: 'hint skipped', hidden: true }), make('div', { className: 'sb-row', style: 'margin-top:12px' }, add, make('button', { type: 'button', className: 'mini', textContent: t('removeSemester'), ariaLabel: `${t('removeSemester')}: ${nameOf(s, i)}`, onclick: () => takeOut(doc.semesters, i, nameOf(s, i), semesters, 'add-semester') })), make('label', { className: 'check' }, plan, make('span', { textContent: t('planned') }))); return card;
}
const semesters = () => $('semesters').replaceChildren(...doc.semesters.map(semesterBox));
$('add-semester').onclick = () => { doc.semesters.push(semester()); semesters(); $('semesters').lastElementChild.querySelector('.row input').focus(); changed(); };
chips($('enter'), [['grade', 'enterGrade'], ['score', 'enterScore']], () => doc.enter, k => { doc.enter = k; semesters(); changed(); });

/* ---------- exam parts and single fields ---------- */
const parts = () => $('parts').replaceChildren(...doc.exam.parts.map((p, i) => make('div', { className: 'row p' }, field(p, 'name', t('part')), field(p, 'got', t('got'), { number: true }), field(p, 'of', t('of'), { number: true }), field(p, 'weight', t('weight'), { number: true, max: 100 }), cross(t('removePart'), () => takeOut(doc.exam.parts, i, p.name || t('part'), parts, 'add-part')))));
$('add-part').onclick = () => { doc.exam.parts.push(part()); parts(); $('parts').lastElementChild.querySelector('input').focus(); changed(); };
const SINGLE = { 'base-gpa': [() => doc.base, 'gpa'], 'base-units': [() => doc.base, 'units'], goal: [() => doc, 'goal'], left: [() => doc, 'left'], 'exam-weight': [() => doc.exam, 'weight', 100], want: [() => doc.exam, 'want', 100] };
for (const [id, [of, key, max]] of Object.entries(SINGLE)) $(id).addEventListener('input', () => { of()[key] = $(id).value; check($(id), max); changed(); });
$('base-on').onchange = () => { doc.base.on = $('base-on').checked; $('base-box').hidden = !doc.base.on; changed(); };

/* ---------- results ---------- */
const p = (text, className = '') => make('p', { textContent: text, className }), table = rows => make('table', {}, make('tbody', {}, ...rows.map(r => make('tr', {}, ...r.map(c => make('td', { textContent: c })))))), nice = n => String(Math.round(n * 100) / 100);
function results() {
  const all = totals(doc), max = maxOf(doc.scale);
  doc.semesters.forEach((s, i) => { const r = semesterOf(s, doc), card = $('semesters').children[i]; if (!card) return; card.querySelector('.sem-gpa').textContent = r.units ? `${t('gpa')} ${two(r)}` : ''; const note = card.querySelector('.skipped'); note.hidden = !r.skipped; note.textContent = t(doc.enter === 'score' ? 'skippedScore' : 'skipped', { n: r.skipped }); });
  $('base-bad').hidden = !all.bad; $('base-bad').textContent = t('badBase', { max: nice(max) });
  if (tab === 'grades') { const k = classOf(doc.scale, all.now), bar = []; if (all.now.units) { bar.push(make('strong', { textContent: t('cgpaNow', { n: two(all.now) }) }), make('span', { textContent: t('totalUnits', { n: nice(all.now.units / 100) }) })); if (k) bar.push(make('span', { className: 'tag', textContent: k.name })); if (k?.up) bar.push(p(t('rounded', { n: two(all.now), c: k.name }), 'hint')); } else bar.push(make('span', { textContent: t('noGpa') })); if (doc.semesters.some(s => s.planned) && all.plan.units > all.now.units) { const q = classOf(doc.scale, all.plan); bar.push(make('span', { textContent: t('ifPlan', { n: two(all.plan) }) + (q ? ` (${q.name})` : '') })); } $('bar').replaceChildren(...bar); }
  if (tab === 'target') target(all, max); if (tab === 'exam') exam();
}
function target(all, max) {
  const has = all.now.units > 0; $('now').textContent = has ? t('now', { gpa: two(all.now), units: nice(all.now.units / 100) }) : t('nowNone'); $('h-left').textContent = all.planned ? t('leftHint', { n: nice(all.planned / 100) }) : ''; $('left').placeholder = all.planned ? nice(all.planned / 100) : ''; check($('goal'), max);
  const typed = num(doc.left), left = doc.left.trim() ? Math.round((typed ?? 0) * 100) : all.planned, goal = num(doc.goal), units = nice(left / 100), out = []; if (!left) { $('target-out').replaceChildren(p(t('fillGoal'), 'sb-muted')); return; }
  if (doc.goal.trim() && (goal === null || goal > max)) out.push(p(t('badGoal', { max: nice(max) }), 'bad')); else if (goal) { const r = needed(all.now, goal, left, max); out.push(p(r.state === 'need' ? t('need', { n: r.avg, units }) : r.state === 'safe' ? t('needNone', { goal: doc.goal.trim(), units }) : t('cannot', { units, n: r.top }), 'big')); }
  const total = all.now.units + left; out.push(p(t('range', { a: two({ sum: all.now.sum, units: total }), b: two({ sum: all.now.sum + Math.round(max * 1000) * left, units: total }) }))); const list = classNeeds(doc, all.now, left); if (list.length) out.push(make('h3', { textContent: t('each') }), table(list.map(c => [`${c.name} (${c.min})`, c.state === 'need' ? t('needShort', { n: c.avg }) : t(c.state === 'safe' ? 'sure' : 'never')]))); $('target-out').replaceChildren(...out);
}
function exam() {
  const x = examOf(doc.exam), goal = num(doc.exam.want), out = [], left = nice(x.left); $('h-weight').textContent = t('examWeightHint', { n: nice(x.rest) }); $('exam-weight').placeholder = nice(x.rest); if (x.bad) out.push(p(t('badPart'), 'bad')); if (Math.abs(x.total - 100) > 0.01) out.push(p(t('over', { n: nice(x.total) }), 'bad'));
  if (!x.left) out.push(p(t('noLeft', { n: nice(x.have) }), 'big')); else { if (goal !== null && goal <= 100) { const r = examNeed(x, goal); out.push(p(r.state === 'need' ? t('examNeed', { n: r.percent, marks: r.marks, left }) : r.state === 'safe' ? t('examSafe', { goal: nice(goal) }) : t('examNever', { n: r.top }), 'big')); } out.push(p(t('soFar', { n: nice(x.have), left }))); const list = examGrades(doc, x); if (list.length) out.push(make('h3', { textContent: t('eachGrade') }), table(list.map(g => [t('gradeRow', { g: g.g, min: g.min }), g.state === 'need' ? t('needPercent', { n: g.percent }) : t(g.state === 'safe' ? 'sure' : 'never')]))); }
  $('exam-out').replaceChildren(...out);
}

/* ---------- pages, files ---------- */
chips($('tabs'), ['grades', 'target', 'exam'].map(k => [k, k]), () => tab, k => { tab = k; panels(); });
function panels() { for (const k of ['grades', 'target', 'exam']) $('panel-' + k).hidden = k !== tab; results(); }
function show() { $('scale').value = Object.hasOwn(SCALES, doc.scale.id) ? doc.scale.id : 'custom'; scaleRows(); $('base-on').checked = doc.base.on; $('base-box').hidden = !doc.base.on; for (const [id, [of, key, max]] of Object.entries(SINGLE)) { $(id).value = of()[key]; check($(id), max); } press($('enter'), doc.enter); press($('tabs'), tab); semesters(); parts(); panels(); }
const send = (name, text, type) => { const url = URL.createObjectURL(new Blob([text], { type })); make('a', { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000); }, day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
$('backup').onclick = () => send(`gpa-backup-${day()}.json`, JSON.stringify({ app: 'gpa-calculator', version: 1, doc }), 'application/json');
$('csv').onclick = () => send(`gpa-${day()}.csv`, toCsv(doc, { semester: t('semesterName'), course: t('course'), units: t('units'), score: t('score'), grade: t('grade'), points: t('points'), gpa: t('gpa'), cgpa: t('cgpa'), name: n => t('semester', { n }) }), 'text/csv');
const swap = (next, text) => { const old = doc; doc = next; show(); changed(); say(text, () => { doc = old; show(); changed(); }); };
$('clear').onclick = () => swap(newDoc(Object.hasOwn(SCALES, doc.scale.id) ? doc.scale.id : home), t('cleared'));
$('restore').onchange = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; let d = null; try { d = readBackup(JSON.parse(await file.text())); } catch { /* not a backup */ } if (d) swap(d, t('restored')); else say(t('restoreBad')); };

show();
if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { $('offline-note').hidden = false; }); }
