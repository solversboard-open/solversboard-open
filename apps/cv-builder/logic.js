// What a CV is made of, and the word check. No browser features, so it can be tested in Node.
import { newId } from './keep.js';
import { t } from './words.js';

/** entries: jobs and schools. list: one per line. text: free text. */
export const SECTIONS = { experience: 'entries', education: 'entries', skills: 'list', languages: 'list', certificates: 'list', projects: 'entries', volunteering: 'entries', awards: 'list', interests: 'list', references: 'text', custom: 'text' };
export const DESIGNS = ['classic', 'modern', 'side'], SIZES = ['small', 'normal', 'large', 'fit1', 'fit2'];
export const entry = () => ({ title: '', org: '', where: '', from: '', to: '', text: '' });
export const section = type => ({ id: newId(), type, title: '', hidden: false, ...(SECTIONS[type] === 'entries' ? { items: [entry()] } : { text: '' }) });
export const headingOf = s => s.title.trim() || t(s.type);
export function newCv(paper = 'a4') {
  const now = Date.now(); return { id: newId(), label: '', name: '', headline: '', email: '', phone: '', place: '', links: '', photo: '', summary: '', sections: ['experience', 'education', 'skills', 'languages'].map(section), letter: { person: '', company: '', address: '', role: '', date: '', body: '', bye: '' }, advert: '', design: 'classic', color: '#5b21b6', size: 'normal', paper, made: now, changed: now };
}
const has = s => !!s?.trim(), entryHas = e => Object.values(e).some(has);
export const filled = s => (s.items ? s.items.some(entryHas) : has(s.text));
export const entriesOf = s => s.items.filter(entryHas);
/** Something worth showing or saving. */
export const cvHas = d => [d.name, d.headline, d.email, d.phone, d.place, d.links, d.summary, d.photo].some(has) || d.sections.some(filled);
export const letterHas = d => has(d.letter.body);
export const worthSaving = d => cvHas(d) || letterHas(d) || has(d.advert) || has(d.label);
export const shown = d => d.sections.filter(s => !s.hidden && filled(s));
export const linesOf = s => s.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
/** "- text" and "• text" are bullet points. */
export const bullet = l => { const m = /^\s*(?:[-*•–]\s+|•)(.*)$/.exec(l); return m ? m[1].trim() : null; };
export const dates = e => [e.from, e.to].map(s => s.trim()).filter(Boolean).join(' – ');
/** Contact details with the address each one opens. */
export function contacts(d) {
  const web = l => { const s = l.replace(/^https?:\/\//i, '').replace(/\/$/, ''); return { text: s, url: /^[^\s/]+\.[^\s/.]{2,}(\/\S*)?$/.test(s) ? (/^http:/i.test(l) ? 'http://' : 'https://') + l.replace(/^https?:\/\//i, '') : '' }; };
  const mail = d.email.trim(), phone = d.phone.trim(); return [...(mail ? [{ text: mail, url: /^\S+@\S+\.\S+$/.test(mail) ? 'mailto:' + mail : '' }] : []), ...(phone ? [{ text: phone, url: /^[+\d][\d\s().-]{5,}$/.test(phone) ? 'tel:' + phone.replace(/[^\d+]/g, '') : '' }] : []), ...(has(d.place) ? [{ text: d.place.trim(), url: '' }] : []), ...linesOf(d.links).map(web)];
}

/* ---------- as a Word file (blocks for docs.js) ---------- */
export function cvBlocks(d) {
  const out = [], h = (level, text) => out.push({ t: 'h', level, c: [{ text }] }), p = (...c) => out.push({ t: 'p', c }), li = text => out.push({ t: 'li', level: 0, c: [{ text }] }), top = contacts(d);
  if (has(d.name)) h(1, d.name.trim()); if (has(d.headline)) p({ text: d.headline.trim(), b: true }); if (top.length) p(...top.flatMap((c, i) => [...(i ? [{ text: '  |  ' }] : []), { text: c.text, href: c.url || undefined }])); if (has(d.summary)) { h(2, t('pProfile')); for (const l of linesOf(d.summary)) p({ text: l }); }
  for (const s of shown(d)) {
    h(2, headingOf(s)); if (!s.items) { for (const l of linesOf(s.text)) if (s.type === 'references' || s.type === 'custom') { const b = bullet(l); if (b === null) p({ text: l }); else li(b); } else li(bullet(l) ?? l); continue; }
    for (const e of entriesOf(s)) { const first = [e.title, e.org].map(x => x.trim()).filter(Boolean), more = [dates(e), e.where.trim()].filter(Boolean).join('  |  '); if (first.length) h(3, first.join(', ')); if (more) p({ text: more, i: true }); for (const l of linesOf(e.text)) li(bullet(l) ?? l); }
  }
  return out;
}
export const greeting = l => (has(l.person) ? t('pDear', { n: l.person.trim() }) : t('pDearAny'));
export function letterBlocks(d, dateText) {
  const l = d.letter, out = [], p = (c, b) => out.push({ t: 'p', c: Array.isArray(c) ? c : [{ text: c, b }] }), lines = list => list.flatMap((x, i) => [...(i ? [{ br: true }] : []), { text: x }]);
  if (has(d.name)) out.push({ t: 'h', level: 1, c: [{ text: d.name.trim() }] }); const top = contacts(d); if (top.length) p([{ text: top.map(c => c.text).join('  |  ') }]); if (dateText) p(dateText);
  const to = [l.person, l.company, ...l.address.split('\n')].map(x => x.trim()).filter(Boolean); if (to.length) p(lines(to)); p(greeting(l)); if (has(l.role)) p(t('pSubject', { n: l.role.trim() }), true); for (const para of l.body.split(/\n\s*\n/)) if (has(para)) p(lines(para.trim().split('\n'))); p(has(l.bye) ? l.bye.trim() : t('pBye')); if (has(d.name)) p(d.name.trim()); return out;
}
export const cvText = d => [d.headline, d.summary, ...shown(d).flatMap(s => [headingOf(s), ...(s.items ? entriesOf(s).flatMap(e => [e.title, e.org, e.where, e.text]) : [s.text])])].join('\n');

/* ---------- words in a job advert ---------- */
const COMMON = new Set(`a able about above across after again all along also always am among an and another any apply applicant applicants application applications apply are around as ask at be become been being below benefits best better between both bring but by can candidate candidates career company competitive could culture currently cv daily day days deliver did do does done during each either email employee employees employer employment ensure ensuring environment equal essential etc every excellent exciting experience experienced extensive family for from full fully further get give good great group grow growing growth had has have having he help helpful helping her here high highly him his hiring hours how i ideal if in including includes individual industry information into interested is it its join job jobs just keep key knowledge know known large level like located location looking made make making many may me member members minimum month monthly more most must my necessary need needed needs new no not of offer offers office on one only onsite open opportunities opportunity or organisation organization other our out over own package part people per person please plus position positions possess post preferred previous proven provide provides providing qualification qualifications qualified range relevant remote required requirement requirements requires responsibilities responsibility responsible role roles salary seeking send she should skill skills so some someone strong such suitable support take team teams than that the their them then there these they this those through time to together top town two under up upon us use used using variety various very want was way we week weekly well were what when where which while who will willing with within without work worked worker working works world would year years yes you your yourself ability apply good least across duties duty general include summary description title type date closing deadline contact call visit website www http https com`.split(/\s+/));
const words = s => (s.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+#&/.'’-]*/gu) ?? []).flatMap(w => (/^(ui\/ux|ci\/cd|a\/b|24\/7)$/.test(w) ? [w] : w.split('/'))).map(w => w.replace(/['’]s$/, '').replace(/[.'’&-]+$/, '')).filter(Boolean);
/** Forms of one word that count as the same: manage, manages, managed, managing, manager stay close enough only for simple endings. */
export function root(w) { if (w.length < 4 || /[^a-z]/.test(w)) return w; let r = w.replace(/ies$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^su])s$/, '$1'); if (r.length > 5) r = r.replace(/(ing|ed)$/, ''); return r.replace(/([bdgklmnprt])\1$/, '$1').replace(/e$/, ''); }
/** Main words and phrases of the advert, split into those the CV has and those it lacks. */
export function compare(cv, advert, max = 30) {
  const parts = advert.split(/[\n.;:,()•!?]+(?=\s|$)|\n/).map(words), usable = w => !COMMON.has(w) && !/^\d+$/.test(w) && w.length > 1, seen = new Map(), pairs = new Map(); let at = 0;
  for (const list of parts) list.forEach((w, i) => { at++; if (!usable(w)) return; const k = root(w), o = seen.get(k) ?? { word: w, n: 0, at }; o.n++; seen.set(k, o); const next = list[i + 1]; if (next && usable(next)) { const key = k + ' ' + root(next), q = pairs.get(key) ?? { word: `${w} ${next}`, n: 0, at, of: [k, root(next)] }; q.n++; pairs.set(key, q); } });
  const all = [...[...pairs.values()].filter(p => p.n > 1), ...[...seen].map(([k, o]) => ({ ...o, of: [k] }))], strong = all.filter(o => o.of.length > 1), covered = new Set(strong.flatMap(p => p.of.filter(k => seen.get(k).n <= p.n)));
  const main = all.filter(o => o.of.length > 1 || !covered.has(o.of[0])).sort((a, b) => b.n * b.of.length - a.n * a.of.length || a.at - b.at).slice(0, max), mine = words(cv).map(root), one = new Set(mine), line = ' ' + mine.join(' ') + ' ';
  const inCv = o => (o.of.length > 1 ? line.includes(' ' + o.of.join(' ') + ' ') : one.has(o.of[0])); return { found: main.filter(inCv).map(o => o.word), missing: main.filter(o => !inCv(o)).map(o => o.word) };
}

/* ---------- backups and names ---------- */
const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
export function readBackup(data) {
  if (data?.app !== 'cv-builder' || !Array.isArray(data.docs)) return null; const pick = (from, base) => Object.fromEntries(Object.keys(base).map(k => [k, str(from?.[k])]));
  return data.docs.filter(d => d && typeof d === 'object').map(d => { const e = newCv(), texts = pick(d, { label: 0, name: 0, headline: 0, email: 0, phone: 0, place: 0, links: 0, summary: 0, advert: 0 }); return { ...e, ...texts, id: str(d.id, 40) || e.id, photo: /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(d.photo) ? d.photo : '', sections: (Array.isArray(d.sections) ? d.sections : []).filter(s => Object.hasOwn(SECTIONS, s?.type)).slice(0, 60).map(s => ({ ...section(s.type), title: str(s.title, 200), hidden: !!s.hidden, ...(SECTIONS[s.type] === 'entries' ? { items: (Array.isArray(s.items) ? s.items : []).slice(0, 200).map(i => pick(i, entry())) } : { text: str(s.text) }) })), letter: pick(d.letter, e.letter), design: DESIGNS.includes(d.design) ? d.design : e.design, color: /^#[\da-f]{6}$/i.test(d.color) ? d.color : e.color, size: SIZES.includes(d.size) ? d.size : e.size, paper: d.paper === 'letter' ? 'letter' : 'a4', made: +d.made || 0, changed: +d.changed || 0 }; });
}
export function copyCv(d) { const now = Date.now(), n = structuredClone(d); return Object.assign(n, { id: newId(), label: '', advert: '', made: now, changed: now, letter: { ...n.letter, person: '', company: '', address: '', role: '' } }); }
export const fileName = (d, kind, end) => [d.name.trim(), t(kind), kind === 'letter' ? d.letter.company.trim() : ''].filter(Boolean).join(' ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').slice(0, 100) + '.' + end;

/** Shown until people type something. The person is made up. */
export function example(like) {
  const d = { ...newCv(like.paper), design: like.design, color: like.color, size: like.size }, job = (title, org, where, from, to, text) => ({ title, org, where, from, to, text });
  Object.assign(d, { name: 'Ada Example', headline: 'Accountant', email: 'ada@example.com', phone: '+234 800 000 0000', place: 'Lagos, Nigeria', links: 'example.com/ada', summary: 'Accountant with six years of experience in retail and logistics. Known for clean books, clear reports and calm month ends.' });
  d.sections[0].items = [job('Senior Accountant', 'Example Stores', 'Lagos', 'Mar 2022', 'Present', 'Cut the month-end close from nine days to four\nLead a team of three and train new staff'), job('Accounts Officer', 'Sample Logistics', 'Ibadan', 'Jan 2019', 'Feb 2022', 'Checked and paid over 200 supplier invoices a month\nFound and recovered duplicate payments')]; d.sections[1].items = [job('BSc Accounting', 'Example University', 'Ibadan', '2014', '2018', 'Second class upper')]; d.sections[2].text = 'Tools: Excel, QuickBooks, Sage\nWork: Payroll, budgeting, tax returns'; d.sections[3].text = 'English: fluent\nYoruba: native';
  Object.assign(d.letter, { person: 'Mr Sample', company: 'Example Bank', role: 'Finance Manager', body: 'I am applying for the role of Finance Manager. I have six years of experience in accounting, and I would like to bring it to a growing bank.\n\nAt Example Stores, I cut the month-end close from nine days to four.\n\nThank you for your time.' }); return d;
}
