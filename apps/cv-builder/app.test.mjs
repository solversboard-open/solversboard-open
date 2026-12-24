import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newCv, section, example, contacts, bullet, dates, compare, root, readBackup, copyCv, cvBlocks, letterBlocks, cvText, fileName, worthSaving, shown } from './logic.js';
import { openFonts } from './paper.js';
import { lay, onColor } from './layout.js';
import { readDocx, writeDocx } from './docs.js';
import { Keep } from './keep.js';
import { t } from './words.js';

const fonts = await openFonts(new Function(readFileSync(new URL('./vendor/noto-sans.js', import.meta.url), 'utf8') + ';return SB_FONT;')()), pages = (d, o) => lay(d, fonts, o).paper;
const long = n => { const d = example(newCv()); d.sections[0].items = Array.from({ length: n }, (_, i) => ({ title: `Job ${i} with quite a long title that may wrap over lines`, org: 'Company', where: 'Lagos', from: 'Jan 2010', to: 'Feb 2012', text: Array(6).fill('Did something useful that takes more than one line to describe, because people do write long points in a CV').join('\n') })); return d; };

test('contact details get working addresses, odd ones stay plain text', () => {
  const c = contacts({ ...newCv(), email: 'a@b.com', phone: '+234 (0) 80-12', place: 'Lagos', links: 'https://www.linkedin.com/in/ada/\nbehance.net/ada\nmy page\njavascript:alert(1)' }); assert.deepEqual(c.map(x => x.url), ['mailto:a@b.com', 'tel:+23408012', '', 'https://www.linkedin.com/in/ada/', 'https://behance.net/ada', '', '']); assert.equal(c[3].text, 'www.linkedin.com/in/ada');
});
test('bullets and dates', () => { assert.equal(bullet('- a'), 'a'); assert.equal(bullet('• b'), 'b'); assert.equal(bullet('-5% cost'), null); assert.equal(bullet('plain'), null); assert.equal(dates({ from: '2019', to: '' }), '2019'); assert.equal(dates({ from: '2019', to: 'Present' }), '2019 – Present'); });
test('word forms match', () => { for (const [a, b] of [['managing', 'managed'], ['reports', 'report'], ['budgets', 'budgeting'], ['companies', 'company'], ['processes', 'process'], ['planning', 'plan'.padEnd(4)]]) if (b.length > 4) assert.equal(root(a), root(b), a + ' ' + b); assert.equal(root('sales'), root('sale')); assert.equal(root('c++'), 'c++'); assert.equal(root('excel'), root('excel')); });
test('finds missing and present advert words', () => {
  const r = compare('Prepared budgets and tax returns in Excel. Project management.', 'We are looking for an accountant with strong budgeting and QuickBooks skills. Project management experience. You will handle payroll in QuickBooks. Project management is key. Knowledge of Excel, IFRS.');
  assert.ok(r.found.includes('project management') && r.found.includes('excel') && r.found.includes('budgeting')); assert.ok(r.missing.includes('quickbooks') && r.missing.includes('payroll') && r.missing.includes('ifrs')); assert.equal(r.missing[0], 'quickbooks'); for (const w of ['strong', 'skills', 'you', 'project']) assert.ok(![...r.found, ...r.missing].includes(w), w); assert.deepEqual(compare('x', 'we are the and'), { found: [], missing: [] });
});
test('hidden and empty sections stay out', () => { const d = example(newCv()); d.sections[2].hidden = true; d.sections.push(section('custom')); assert.deepEqual(shown(d).map(s => s.type), ['experience', 'education', 'languages']); assert.ok(!cvText(d).includes('QuickBooks')); });
test('every design keeps text inside the paper, on short and long CVs', () => {
  for (const design of ['classic', 'modern', 'side']) for (const paper of ['a4', 'letter']) for (const d of [example(newCv()), long(14), { ...newCv(), name: 'x'.repeat(150), links: 'example.com/' + 'y'.repeat(200) }]) {
    const p = pages({ ...d, design, paper }); assert.ok(p.pages.length < 12); p.pages.forEach((page, n) => { for (const o of page) if (o.t === 'text') { const w = o.runs.reduce((s, r) => s + r.w, 0) * o.size / 1000; assert.ok(o.x >= 20 && o.x + w <= p.w - 20 && o.y > 10 && o.y < p.h - 15, `${design} page ${n} ${JSON.stringify([o.x, w, o.y])}`); } });
  }
});
test('a job title is never left alone at the bottom of a page', () => {
  for (const design of ['classic', 'modern', 'side']) for (let n = 3; n < 9; n++) { const p = pages({ ...long(n), design }); for (const page of p.pages.slice(0, -1)) { const main = page.filter(o => o.t === 'text' && o.x > (design === 'side' ? 190 : 0) && o.y < p.h - 30), low = main.reduce((a, o) => (o.y > a.y ? o : a)); assert.ok(!low.bold, design + n); } }
});
test('fits on one page when it can, and says so when it cannot', () => { const d = long(4); assert.ok(pages(d).pages.length > 1); assert.equal(lay({ ...example(newCv()), size: 'fit1' }, fonts).fits, true); const r = lay({ ...long(14), size: 'fit1' }, fonts); assert.equal(r.fits, false); for (const page of r.paper.pages) for (const o of page) if (o.t === 'text') assert.ok(o.size >= 7.8); assert.ok(lay({ ...long(5), size: 'fit2' }, fonts).paper.pages.length <= 2); });
test('text on the coloured band stays readable', () => { assert.equal(onColor('#5b21b6'), '#ffffff'); assert.equal(onColor('#ffe066'), '#1c1530'); });
test('the PDF has links', async () => { const s = Buffer.from(await (await pages(example(newCv())).pdf()).arrayBuffer()).toString('latin1'); assert.match(s, /\/URI\(mailto:ada@example\.com\)/); });
test('the Word file has the same content', async () => {
  const d = example(newCv()), b = await readDocx(new Uint8Array(await (await writeDocx(cvBlocks(d))).arrayBuffer())), text = b.map(x => x.c.map(y => y.text).join('')); assert.equal(b[0].t, 'h'); assert.equal(text[0], 'Ada Example'); assert.ok(text.includes('Senior Accountant, Example Stores')); assert.ok(b.some(x => x.t === 'li')); assert.ok(b.some(x => x.c.some(y => y.href === 'mailto:ada@example.com')));
  const l = letterBlocks(d, '1 May 2026').map(x => x.c.map(y => y.text ?? '\n').join('')); assert.ok(l.includes('Dear Mr Sample,') && l.includes('Application for Finance Manager') && l.at(-1) === 'Ada Example');
});
test('letters run over pages and greet without a name', () => { const d = newCv(); d.letter.body = 'word '.repeat(3000); assert.ok(pages(d, { kind: 'letter' }).pages.length > 2); assert.ok(letterBlocks(d, '').some(b => b.c[0].text === t('pDearAny'))); });
test('backups are checked', () => {
  assert.equal(readBackup({ docs: [] }), null); const d = example(newCv()), [same] = readBackup(JSON.parse(JSON.stringify({ app: 'cv-builder', docs: [d] }))); assert.deepEqual(same.sections.map(s => s.items ?? s.text), d.sections.map(s => s.items ?? s.text)); assert.equal(same.id, d.id);
  const [bad] = readBackup({ app: 'cv-builder', docs: [{ name: 5, photo: 'https://x/y.png', sections: [{ type: 'zzz' }, { type: 'constructor' }, { type: 'experience', items: 'x' }], color: 'red', letter: null }] }); assert.equal(bad.photo, ''); assert.equal(bad.sections.length, 1); assert.ok(pages(bad).pages.length === 1);
});
test('copies are separate; file names are safe', () => { const d = example(newCv()), c = copyCv(d); c.sections[0].items[0].title = 'x'; assert.notEqual(d.sections[0].items[0].title, 'x'); assert.notEqual(c.id, d.id); assert.equal(c.letter.company, ''); assert.equal(fileName({ ...d, name: 'A/B' }, 'cv', 'pdf'), 'A-B CV.pdf'); assert.equal(worthSaving(newCv()), false); });
test('storage merges what another tab saved, and survives a full browser', () => {
  let box = null, full = false; globalThis.localStorage = { getItem: () => box, setItem: (_, v) => { if (full) throw new Error('full'); box = v; } }; const a = new Keep('k'), b = new Keep('k'); a.put({ id: '1', changed: 1 }); b.put({ id: '2', changed: 1 }); assert.equal(new Keep('k').docs.length, 2);
  assert.equal(a.merge([{ id: '1', changed: 0 }, { id: '2', changed: 5 }, { id: '3' }]), 2); full = true; assert.equal(a.put({ id: '4' }), false); a.put({ id: '5' }); assert.equal(a.docs.length, 5); full = false; assert.equal(a.put({ id: '4' }), true); assert.equal(b.read().length, 5); delete globalThis.localStorage;
});
test('every word used exists', () => { for (const f of ['app.js', 'layout.js', 'logic.js', 'index.html']) for (const m of readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/data-t="(\w+)"|\bt\('(\w+)'\s*[,)]/g)) { const k = m[1] ?? m[2]; assert.notEqual(t(k), k, `${f}: ${k}`); } });
