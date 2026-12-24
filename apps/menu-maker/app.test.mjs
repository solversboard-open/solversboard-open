import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ONE, LOOKS, SHOW, PAPERS, MOST, fresh, newSection, newItem, clean, readBackup, readMenu, readPrice, pricer, raise, toRows, toText, nameOf, itemFor, waNumber, linkOf, sides, allItems, shown } from './logic.js';
import { Type, layOut, sheetsOf, contrast, colours } from './layout.js';
import { webPage } from './page.js';
import { openFonts, Paper } from './paper.js';
import { writeXlsx, readXlsx } from './sheets.js';
import { t, EXAMPLE } from './words.js';

const at = f => readFileSync(new URL(f, import.meta.url), 'utf8'), box = {}; runInNewContext(at('vendor/noto-sans.js') + at('vendor/certificate-fonts.js'), box); const fonts = await openFonts({ ...box.SB_FONT, ...box.SB_FANCY }), type = new Type(new Paper(fonts));
const read = s => readMenu(s.split('\n').map(l => l.split('\t'))), brief = r => r.sections.map(s => [s.name, s.sizes.join('/'), s.items.map(i => `${i.name}|${i.about}|${i.prices.map(p => (p === null ? '-' : p / ONE)).join('/')}`)]);
const demo = (more = {}) => { const { sections, ...rest } = EXAMPLE; let n = 0; return fresh('demo', { ...rest, sections: sections.map(([name, note, sizes, items]) => newSection('s' + n++, { name, note, sizes, items: items.map(([a, about, marks, prices]) => newItem('i' + n++, { name: a, about, marks, prices: prices.map(p => p * ONE) })) })), ...more }); };

test('lists are read: headings, descriptions, several prices, bullets', () => {
  assert.deepEqual(brief(read('RICE\nJollof rice - N2,500\nwith chicken and plantain\nFried rice....... 2600\n\nDrinks:\nCoke 50cl 500\nWater 200 / 350')), [['RICE', '', ['Jollof rice|with chicken and plantain|2500', 'Fried rice||2600']], ['Drinks', 'Small/Large', ['Coke 50cl||500/-', 'Water||200/350']]]);
  assert.deepEqual(brief(read('Drinks\nCoke 300\nFanta 300\nSoups\nEgusi ₦1,500.00\nOha, with fish 2000')), [['Drinks', '', ['Coke||300', 'Fanta||300']], ['Soups', '', ['Egusi||1500', 'Oha, with fish||2000']]]);
  assert.deepEqual(brief(read('*Menu*\n• Rice: ₦2,000\n• Beans: ₦1,500')), [['Menu', '', ['Rice||2000', 'Beans||1500']]]); assert.deepEqual(brief(read('Bread\nMilk\nEggs')), [['', '', ['Bread||-', 'Milk||-', 'Eggs||-']]]); assert.equal(read('\n \n').n, 0);
  assert.deepEqual(brief(read('Bread\t800\tsliced\nDrinks\nCoke\t300')), [['', '', ['Bread|sliced|800']], ['Drinks', '', ['Coke||300']]]);
  assert.deepEqual(brief(read('Product Name\tCategory\tUnit price\tStock\nSoap\tHome\t1,200\t40\nRice\tFood\t9500\t3\nTowel\tHome\t\t1')), [['Home', '', ['Soap||1200', 'Towel||-']], ['Food', '', ['Rice||9500']]]);
  assert.equal(read(Array.from({ length: MOST + 50 }, (_, i) => `Thing number ${i}x 5`).join('\n')).n, MOST);
});
test('Excel and message: what is saved can be read back', async () => {
  const d = demo(); d.sections[0].items[1].was = 3000 * ONE; d.sections[0].items[2].off = true; d.sections[2].items[0].prices[0] = null; const head = { section: t('colSection'), name: t('name'), about: t('about'), price: t('price'), was: t('colOld'), marks: t('colMarks'), shown: t('colShown'), yes: t('yes'), no: t('no') };
  const book = await readXlsx(new Uint8Array(await (await writeXlsx([{ name: 'M', rows: toRows(d, head) }])).arrayBuffer())), r = readMenu((Array.isArray(book) ? book : book.sheets)[0].rows), of = x => x.sections.map(s => [s.name, s.sizes, s.items.map(i => [i.name, i.about, i.marks, i.prices, i.was, i.off])]); assert.deepEqual(of(r), of(d));
  const text = toText(d, pricer(d, 'en-NG')); assert.match(text, /^\*Mama Ada’s Kitchen\*\nHome cooking/); assert.match(text, /\*Rice dishes\*\n• Jollof rice: ₦2,500\n/); assert.match(text, /• Zobo: Large ₦1,200\n/); assert.doesNotMatch(text, /Coconut/);
});
test('prices: reading, showing, changing all', () => {
  assert.equal(readPrice(''), null); assert.equal(readPrice('abc'), undefined); assert.equal(readPrice('-5'), undefined); assert.equal(readPrice('₦2,500.50'), 25005000); const d = demo(), p = pricer(d, 'en-NG'); assert.equal(p(25000000), '₦2,500'); assert.equal(pricer({ ...d, sign: false }, 'en-NG')(25000000), '2,500'); d.sections[0].items[0].prices[0] += 5000; assert.equal(pricer(d, 'en-NG')(25000000), '₦2,500.00'); assert.equal(pricer(demo({ currency: 'JPY' }), 'en')(5000000), '¥500');
  assert.equal(pricer(demo({ currency: 'EUR' }), 'de')(25000000).replace(/\s/g, ' '), '2.500 €');
  const e = demo(); assert.equal(raise(e, 12.5, 50 * ONE), 16); assert.equal(e.sections[0].items[0].prices[0], 2800 * ONE); assert.ok(allItems(e).every(i => i.prices.every(v => v % (50 * ONE) === 0))); const f = fresh('x', { sections: [newSection('s', { items: [newItem('i', { prices: [ONE] })] })] }); raise(f, -90, 50 * ONE); assert.equal(f.sections[0].items[0].prices[0], 50 * ONE);
});
test('saved menus and backups are checked', () => {
  const d = clean({ ...demo(), look: 'evil', accent: 'red', currency: 'XXX', columns: '9', logo: 'javascript:1', sections: [{ sizes: ['A', 'B'], items: [{ name: 'x', prices: ['5', 7] }, null, 4] }, 'no'] }); assert.equal(d.look, 'classic'); assert.equal(d.logo, ''); assert.deepEqual(d.sections[0].items[0].prices, [null, 7]); assert.equal(d.sections.length, 1); assert.equal(clean(null), null); assert.deepEqual(clean(clean(demo())), clean(demo())); assert.equal(readBackup({ app: 'other', docs: [] }), null);
  const b = readBackup({ app: 'menu-maker', docs: [demo()], pictures: { a: 'data:image/jpeg;base64,AAAA', b: 'data:text/html,<script>' } }); assert.deepEqual(Object.keys(b.pictures), ['a']);
});
test('photos find their item; numbers and links are checked', () => {
  const d = demo(); assert.equal(itemFor(d, 'jollof-rice (2).JPG').name, 'Jollof rice'); assert.equal(itemFor(d, 'Puff puff.png').name, 'Puff-puff'); assert.equal(itemFor(d, 'zobo large.png').name, 'Zobo'); assert.equal(itemFor(d, 'IMG_2034.jpg'), null); assert.equal(itemFor(d, 'zobo.png', new Set([itemFor(d, 'zobo.png').id])), null); assert.deepEqual(['IMG_2034.jpg', 'red_dress-size 10.png', 'WhatsApp Image 2024-01-01 at 10.10.jpg', '20240101_101010.jpg', 'PXL_2024.jpg', 'imagine cake.jpg'].map(nameOf), ['', 'Red dress size 10', '', '', '', 'Imagine cake']);
  assert.equal(waNumber('+234 803 000 0000'), '2348030000000'); assert.equal(waNumber('0803 000 0000'), ''); assert.equal(waNumber('00234 803 000 0000'), '2348030000000'); assert.equal(linkOf('shop.example/menu'), 'https://shop.example/menu'); assert.equal(linkOf('javascript:alert(1)'), ''); assert.equal(linkOf('my page'), '');
});
test('folded sheets: every page once, neighbours right', () => { assert.deepEqual(sides(4, 2), [[3, 0], [1, 2]]); assert.deepEqual(sides(8, 2), [[7, 0], [1, 6], [5, 2], [3, 4]]); assert.deepEqual(sides(6, 3), [[4, 5, 0], [1, 2, 3]]); });
test('colours can always be read', () => { for (const look of LOOKS) for (const c of ['#ffff00', '#ffffff', '#000000', '#7c3aed', '#c0c0c0']) { const x = colours(look, c); assert.ok(contrast(x.strong, x.page) >= 4.5, look + c); assert.ok(contrast(x.onTint, x.tint) >= 4.5); assert.ok(contrast(x.onBand, x.band) >= 3.5); assert.ok(contrast(x.soft, x.page) >= 4.5); } });

const logo = { width: 300, height: 120 }, opts = d => ({ type, price: pricer(d, 'en-NG'), logo, has: id => id !== 'gone', art: () => ({ width: 1, height: 1 }) });
/** Draws every sheet and checks that nothing leaves it and no two texts of the list overlap. */
function check(d, label) {
  const l = layOut(d, opts(d)), seen = []; for (const s of sheetsOf(l)) { const p = new Paper(fonts, s.size); p.page(); s.draw(p); const [W, H] = s.size, texts = []; for (const o of p.pages[0]) { if (o.t === 'text') { const w = o.runs.reduce((n, r) => n + r.w, 0) * o.size / 1000; seen.push(o.runs.map(r => r.ink ?? r.glyphs.map(g => String.fromCodePoint(g.c)).join('')).join('')); assert.ok(l.tight || o.x >= -0.5 && o.x + w <= W + 0.5 && o.y - o.size * 0.7 >= -0.5 && o.y <= H + 0.5, `${label}: "${seen.at(-1)}" leaves the page`); texts.push([o.x, o.y - o.size * 0.62, o.x + w, o.y, seen.at(-1)]); } else if (o.t === 'picture') assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.w <= W + 0.5 && o.y + o.h <= H + 0.5, `${label}: picture`); }
    if (!l.tight) texts.forEach((a, i) => { for (const b of texts.slice(i + 1)) assert.ok(a[2] <= b[0] + 0.6 || b[2] <= a[0] + 0.6 || a[3] <= b[1] + 0.6 || b[3] <= a[1] + 0.6, `${label}: "${a[4]}" and "${b[4]}" overlap`); }); }
  return { l, seen: seen.join('\n') };
}
test('pages: all looks, papers and photo styles stay on the page', () => {
  const long = 'Extraordinarily long name of a dish with everything on top and more besides'; for (const paper of Object.keys(PAPERS)) for (const look of LOOKS) for (const show of SHOW) for (const fit of [0, 1]) { const d = demo({ paper, look, show, fit, cover: fit === 1 && show === 'small', qr: 'whatsapp', columns: look === 'clean' ? 3 : 0 }); d.sections[0].items[0].pic = 'a'; d.sections[1].items[2].pic = 'a'; d.sections[1].items[0].pic = 'gone'; d.sections[0].items[1].name = long; d.sections[0].items[3].was = 123456 * ONE; d.sections[2].items[1].name = long; const label = [paper, look, show, fit].join(), { l, seen } = check(clean(d), label), flat = seen.replace(/\s+/g, ' '); if (fit && !l.tight) assert.ok(l.pages.length <= l.per, label); if (l.fold) assert.equal(l.pages.length % l.per, 0); for (const i of allItems(d)) assert.ok(flat.includes(i.name.split(' ')[0]), label + ': ' + i.name); assert.match(flat, /Marina/); }
});
test('pages: big lists, small lists, odd ones', () => {
  const big = demo({ sections: Array.from({ length: 20 }, (_, s) => newSection('s' + s, { name: 'Section ' + s, items: Array.from({ length: 100 }, (_, i) => newItem(`${s}-${i}`, { name: `Product ${s}-${i}`, about: i % 3 ? '' : 'A short description of it', prices: [(i + 1) * 50 * ONE] })) })) }), time = performance.now(), l = layOut(big, opts(big)); assert.ok(performance.now() - time < 6000); assert.ok(l.pages.length > 10); let n = 0; for (const s of sheetsOf(l)) { const p = new Paper(fonts, s.size); p.page(); s.draw(p); n += p.pages[0].filter(o => o.t === 'text' && /^Product/.test(o.runs[0].glyphs?.map(g => String.fromCodePoint(g.c)).join('') ?? '')).length; } assert.equal(n, 2000);
  for (const paper of ['a4', 'three', 'post', 'half']) { check(fresh('x', { paper, sections: [newSection('s', { items: [newItem('i', { name: 'One' })] })] }), 'one ' + paper); check(fresh('x', { paper, name: 'W'.repeat(90), sections: [newSection('s', { name: 'X'.repeat(80), sizes: ['A'.repeat(24), 'B'.repeat(24)], items: [newItem('i', { name: 'Y'.repeat(120), about: 'Z'.repeat(500), prices: [99999999 * ONE, 99999999 * ONE] })] })] }), 'wide ' + paper); }
  const d = demo(); assert.ok(layOut(demo({ fit: 1, paper: 'a3' }), opts(d)).z > 1.2, 'a poster is filled'); assert.equal(shown(fresh('x', { sections: [newSection('s', { items: [newItem('i', { off: true, name: 'a' })] })] })).length, 0);
});
test('the web page is safe and complete', () => {
  const d = demo({ name: '<img src=x onerror=alert(1)>', note: '"><script>x</script>' }); d.sections[0].items[0].name = '</script><b>'; const h = webPage(d, { price: pricer(d, 'en-NG'), digits: 2, lang: 'en', pic: () => '', words: new Proxy({}, { get: (_, k) => String(k) }) }); assert.equal(h.match(/<script/g).length, 1); assert.equal(h.match(/<\/script/g).length, 1); assert.doesNotMatch(h, /<img src=x/); assert.match(h, /default-src 'none'/); assert.equal(h.match(/data-i="/g).length, 16); assert.doesNotMatch(webPage({ ...d, whatsapp: '0803' }, { price: () => '', digits: 2, lang: 'en', pic: () => '', words: new Proxy({}, { get: (_, k) => String(k) }) }), /data-i="|id="send"/);
});
test('every word is there, used once, and every file works offline', () => {
  const w = at('words.js'), code = at('app.js') + at('index.html') + at('logic.js') + at('layout.js'), keys = [...w.slice(0, w.indexOf('const LISTS')).matchAll(/(?:^|[ {])([a-zA-Z]\w*): '/gm)].map(m => m[1]), made = [...['pages', 'sheets', 'pics'].flatMap(k => [k + '1', k + 'N']), ...LOOKS, ...SHOW, ...Object.keys(PAPERS)]; assert.equal(new Set(keys).size, keys.length); for (const k of keys) assert.ok(new RegExp(`['"]${k}['"]`).test(code) || made.includes(k), `unused: ${k}`); for (const k of made) assert.ok(keys.includes(k), k); for (const m of [...code.matchAll(/\bt\('(\w+)'/g), ...code.matchAll(/data-(?:t|label|hint)="(\w+)"/g)]) assert.ok(keys.includes(m[1]), `missing: ${m[1]}`);
  for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(at('sw.js').includes(`'${f}'`), f); for (const m of at('index.html').matchAll(/data-k="([\w.]+)"/g)) assert.ok(Object.hasOwn(fresh('x'), m[1]), m[1]);
});
