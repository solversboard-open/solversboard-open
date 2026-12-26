// Tests for the parts that work without a page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LISTS, CHARTS, HUES, FILLS, GROUNDS, clean, pictures, isEmpty, wordsOf, titleOf, newSlide, newDeck, relay, tidyLines, fromText, fromBlocks, toText, toLines, fromLines, snap, moved, again } from './logic.js';
import { LAYS, LOOKS, COLORS, FORMS, theme, places, manner } from './look.js';
import { paragraphs, fitWords, drawSlide, stepsOf, newPaper, newType, handout, crop } from './draw.js';
import { graphOf, steps, foot } from './graph.js';
import { writePptx } from './pptx.js';
import { STARTERS } from './starters.js';
import { go } from './show.js';
import { openZip } from './zip.js';
import { openFonts, A4 } from './paper.js';
import { contrast } from './type.js';

const here1 = f => readFileSync(new URL(f, import.meta.url), 'utf8'), fonts = await openFonts(new Function(here1('vendor/noto-sans.js') + ';return SB_FONT')()), type = newType(fonts), deckOf = s => newDeck('d-' + s.id, s.name, { look: s.look, color: s.color, slides: s.slides.map(q => newSlide(...q)) }), same = x => JSON.parse(JSON.stringify(x));

test('presentations are cleaned and stay the same when cleaned again', () => {
  for (const s of STARTERS) { const d = deckOf(s); assert.deepEqual(same(clean(d)), same(d), s.id); assert.ok(d.slides.length >= 5, s.id); assert.ok(d.slides.every(q => Object.keys(LAYS[q.lay]).every(r => q.boxes.some(b => b.r === r))), s.id); }
  assert.equal(clean({ id: 'x', type: 'other' }), null); assert.equal(clean(null), null); const d = clean({ id: 'x', type: 'deck', color: 'red', look: '?', slides: [{ boxes: [{ k: 'pic', pic: '../a' }, { k: 'text', text: 5, at: [1, 2, 'x', 4] }, null] }, 7] }); assert.equal(d.color, COLORS[0]); assert.equal(d.look, 'clean'); assert.equal(d.slides.length, 1); assert.equal(d.slides[0].boxes.length, 2); assert.ok(!d.slides[0].boxes[0].pic.includes('/'));
  const a = newSlide('two', { t: 'A' }), b = again(a); assert.notEqual(a.id, b.id); assert.notEqual(a.boxes[0].id, b.boxes[0].id); assert.equal(titleOf(b), 'A');
  assert.deepEqual(pictures({ slides: [{ bg: 'pic', bgpic: 'p1', boxes: [{ pic: 'p2' }, { pic: 'p1' }, {}] }, { bg: '', bgpic: 'p3', boxes: [] }] }), ['p1', 'p2']);
});

test('changing the layout keeps every word', () => {
  const d = newDeck('d', 'x'), words = s => s.boxes.filter(b => b.k === 'text' && b.text.trim()).flatMap(b => b.text.split('\n')).filter(Boolean).sort();
  for (const from of Object.keys(LAYS)) for (const to of Object.keys(LAYS)) { const s = newSlide(from, { t: 'Title', s: 'Under', 0: LAYS[from][0] === 'text' ? 'one\ntwo' : '', 1: LAYS[from][1] === 'text' ? 'three' : '' }), n = relay(d, s, to); assert.equal(n.lay, to); assert.deepEqual(words(n), words(s), `${from} to ${to}`); assert.deepEqual(words(relay(d, n, from)), words(s), `${from} to ${to} and back`); }
});

test('slides from typed text, from Word and back to text', async () => {
  const l = fromText('# My talk\nAda Obi\n\n# Why it matters\n- First point\n  - under it\n- Second point\nNotes: tell the story\n\n# Last'); assert.equal(l.length, 3); assert.equal(l[0].lay, 'cover'); assert.equal(titleOf(l[1]), 'Why it matters'); assert.equal(l[1].notes, 'tell the story'); assert.equal(l[1].boxes.find(b => b.r === '0').text, 'First point\n  under it\nSecond point');
  const again1 = fromText(toText({ slides: l })); assert.deepEqual(again1.map(titleOf), l.map(titleOf)); assert.equal(again1[1].notes, l[1].notes); assert.equal(fromText('One thing.\n\nAnother thing.').length, 2); assert.equal(fromText('  \n').length, 0); assert.equal(tidyLines(['• one', '• two']).text, 'one\ntwo');
  const w = await fromBlocks([{ t: 'h', level: 1, c: [{ text: 'Part' }] }, { t: 'p', c: [{ text: 'Some words' }] }, { t: 'h', level: 2, c: [{ text: 'More' }] }, { t: 'li', c: [{ text: 'x' }] }, { t: 'table', rows: [['a', 'b'], ['c', 'd']] }], async () => ''); assert.ok(w.length >= 2); assert.ok(w.some(s => titleOf(s) === 'More')); assert.ok(w.some(s => s.boxes.some(b => b.k === 'table' && b.rows.length === 2)));
});

test('tables and charts from lines', () => {
  assert.deepEqual(fromLines('a | b\n1 | 2'), [['a', 'b'], ['1', '2']]); assert.deepEqual(fromLines('a\tb, c'), [['a', 'b, c']]); assert.equal(toLines([['a', 'b'], ['1', '']]), 'a | b\n1'); const g = graphOf(fromLines('Name | 2025 | 2026\nA | 1,200 | 5\nB | 3 | -2')); assert.deepEqual(g.names, ['A', 'B']); assert.deepEqual(g.series.map(s => s.name), ['2025', '2026']); assert.deepEqual(g.series[0].values, [1200, 3]); assert.equal(graphOf([['a', 'b']]), null);
  assert.deepEqual(steps(0, 10, 5), [0, 2, 4, 6, 8, 10]); assert.equal(foot(38, 60, 'line'), 38); assert.equal(foot(38, 60, 'column'), 0); assert.equal(foot(-5, 60, 'bar'), -5);
});

test('words, bold and points', () => {
  const p = paragraphs('**Head**\npoint with **bold** word\n  one step in'); assert.equal(p.length, 3); assert.ok(p[0].runs.every(r => r.b)); assert.equal(p[1].runs.length, 3); assert.equal(p[2].deep, 1); assert.equal(wordsOf(newSlide('text', { t: 'a b', 0: 'c d e' })), 5);
  const long = fitWords(type, paragraphs('word '.repeat(200)), 400, 200, { max: 32, min: 10 }), short = fitWords(type, paragraphs('word'), 400, 200, { max: 32, min: 10 }); assert.equal(short.size, 32); assert.ok(long.size < 20); assert.deepEqual(crop([200, 100], 100, 100, 'start').map(Math.round), [0, 0, 100, 100]); assert.deepEqual(crop([200, 100], 100, 100, 'end').map(Math.round), [100, 0, 100, 100]);
  assert.equal(stepsOf(newSlide('text', { t: 'a', 0: 'x\n  y\nz' }, { steps: true })), 2); assert.equal(stepsOf(newSlide('text', { t: 'a', 0: 'x\ny' })), 0);
});

test('every look and layout keeps its places on the slide, with words that can be read', () => {
  for (const shape of ['wide', 'old']) for (const look of LOOKS) for (const lay of Object.keys(LAYS)) for (const color of COLORS) { const d = { ...newDeck('d', 'x'), look, shape, color }, s = newSlide(lay), T = theme(d, s), P = places(T, lay), W = shape === 'old' ? 720 : 960; for (const [r, [x, y, w, h]] of Object.entries(P)) assert.ok(x >= 0 && y >= 0 && x + w <= W + 0.5 && y + h <= 540.5 && w > 60 && h > 30, `${shape} ${look} ${lay} ${r}`); const list = Object.entries(P); for (const [a, p] of list) for (const [b, q] of list) if (a < b && lay !== 'big') assert.ok(p[0] + p[2] <= q[0] + 1 || q[0] + q[2] <= p[0] + 1 || p[1] + p[3] <= q[1] + 1 || q[1] + q[3] <= p[1] + 1, `${look} ${lay} ${a} over ${b}`); for (const b of s.boxes) if (b.k === 'text' && lay !== 'big') { const m = manner(T, s, b); assert.ok(m.max >= 16); assert.ok(contrast(T.ink, T.face) > 7 || contrast(T.ink, T.bg) > 4, `${look} ${lay} ${color}`); } }
});

test('ready-made slides fit, steps hide points, handouts have all slides', () => {
  for (const s of STARTERS) { const d = deckOf(s), p = newPaper(fonts, d); d.slides.forEach((q, i) => { p.page(); const found = drawSlide(p, d, q, { pics: new Map(), type, no: i + 1, best: 2, show: String, other: 'Other' }); assert.deepEqual(found.map(x => x.kind), [], `${s.id} ${i + 1}`); }); for (const each of [1, 3, 6]) { const h = handout(fonts, type, p.pages, d.slides, { each, size: A4, words: { page: n => 'Page ' + n }, w: p.w }); assert.equal(h.pages.length, Math.ceil(d.slides.length / each)); } }
  const d = newDeck('d', 'x'), q = newSlide('text', { t: 'T', 0: 'one\ntwo\nthree' }, { steps: true }), count = upto => { const p = newPaper(fonts, d); p.page(); drawSlide(p, d, q, { pics: new Map(), type, no: 1, upto, best: 1, show: String, other: '' }); return p.pages[0].length; }; assert.ok(count(0) < count(1) && count(1) < count(3)); assert.equal(count(3), count(undefined)); assert.equal(drawSlide((() => { const p = newPaper(fonts, d); p.page(); return p; })(), d, newSlide('text', { t: 'T', 0: 'many words here '.repeat(300) }), { pics: new Map(), type, no: 1, best: 1, show: String, other: '' })[0].kind, 'over');
});

test('moving, lines to snap to and the way through a show', () => {
  assert.deepEqual(moved([1, 2, 3], 0, 1), [2, 1, 3]); assert.deepEqual(moved([1, 2, 3], 2, 9), [1, 2, 3]); assert.deepEqual(moved([1, 2, 3], 2, -9), [3, 1, 2]); assert.deepEqual(snap(46, 100, [48, 500]), [48, 48]); assert.equal(snap(20, 100, [48, 500])[1], null); assert.equal(snap(395, 100, [500])[0], 400);
  const st = [0, 2, 0]; let q = { i: 0, step: 0 }; const way = []; for (let n = 0; n < 5; n++) { q = go(q, 1, st); way.push(`${q.i}.${q.step}`); } assert.deepEqual(way, ['1.0', '1.1', '1.2', '2.0', '2.0']); q = go(q, -1, st); assert.deepEqual(q, { i: 1, step: 2 }); assert.deepEqual(go({ i: 2, step: 0 }, 1, st, true), { i: 0, step: 0 }); assert.deepEqual(go({ i: 0, step: 0 }, -1, st), { i: 0, step: 0 });
});

test('the PowerPoint file has all its parts and every link leads somewhere', async () => {
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
  for (const s of STARTERS) { const d = deckOf(s); for (const q of d.slides) for (const b of q.boxes) if (b.k === 'pic') Object.assign(b, { pic: 'p1', alt: 'A & B' }); d.slides[1].off = true; const f = await writePptx(d, new Map([['p1', { data: png, png: true, size: [1, 1] }]]), { type, words: { lay: l => l, slide: n => 'Slide ' + n } }), z = openZip(new Uint8Array(await f.arrayBuffer())), names = new Set(z.names); assert.ok(names.has('ppt/presentation.xml')); assert.equal(z.names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, d.slides.length); assert.match(await z.text('ppt/slides/slide2.xml'), /show="0"/);
    for (const n of z.names.filter(x => x.endsWith('.rels'))) { const base = n.replace(/_rels\/[^/]+$/, ''); for (const [, to] of (await z.text(n)).matchAll(/Target="([^"]+)"(?! TargetMode)/g)) { const path = to.startsWith('/') ? to.slice(1) : new URL(to, 'http://x/' + base).pathname.slice(1); assert.ok(names.has(path), `${s.id}: ${n} → ${to}`); } } }
});

test('every word used exists once, and every module is saved for offline use', () => {
  const src = here1('words.js').replace(/^\s*\/\/.*$/gm, ''), list = [...src.matchAll(/[{,]\s*(\w+): '/g)].map(m => m[1]), known = new Set(list); assert.equal(known.size, list.length, 'twice: ' + list.filter((k, i) => list.indexOf(k) !== i)); const js = ['app.js', 'show.js', 'desk.js'].map(here1).join('\n'), html = here1('index.html'); for (const m of [...html.matchAll(/data-(?:t|label|hint)="(\w+)"/g), ...js.matchAll(/\bt\('(\w+)'[),]/g), ...js.matchAll(/(?:label|hint|word): '(\w+)'/g), ...js.matchAll(/nothing\('(\w+)'\)/g), ...js.matchAll(/return \['(\w+)', /g)]) for (const k of m.slice(1).filter(Boolean)) assert.ok(known.has(k), k);
  const pre = (k, l) => l.map(x => k + x), made = ['noRoom', 'noKeep', ...pre('tab_', ['decks', 'edit', 'more']), ...pre('p_', LISTS), ...pre('a_', ['', 'left', 'center', 'right']), ...pre('c_', HUES), ...pre('f_', FILLS), ...pre('s_', FORMS), ...pre('t_', ['cover', 'contain']), ...pre('o_', ['mid', 'start', 'end']), ...pre('k_', CHARTS), ...pre('y_', Object.keys(LAYS)), ...pre('g_', GROUNDS), ...pre('v_', LOOKS), ...pre('sh_', ['wide', 'old']), ...pre('i_', ['over', 'small', 'numbers']), ...pre('b_', ['text', 'pic', 'table', 'chart', 'title', 'shape']), 'secs_0']; for (const k of made) assert.ok(known.has(k), k); assert.deepEqual([...known].filter(k => !made.includes(k) && !new RegExp(`['"]${k}['"]`).test(js + html)), [], 'not used');
  const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); const sw = here1('sw.js'), { version } = JSON.parse(here1('app.json')); assert.ok(sw.includes(`-v${version}'`)); for (const f of readdirSync(new URL('.', import.meta.url))) if (f.endsWith('.js') && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
});
