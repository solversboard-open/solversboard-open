import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APPS_DIR, listApps } from '../scripts/lib.mjs';
import { bundleClassic, localizeIcons } from '../scripts/bundle-classic.mjs';

const f = (name, s) => ({ name, data: Buffer.from(s) });

test('bundles a module graph into one classic script that runs', () => {
  const out = bundleClassic([
    f('index.html', '<script type="module" src="app.js"></script>'),
    f('sw.js', "const FILES = ['./', 'index.html', 'app.js', 'logic.js', 'open.css'];"),
    f('logic.js', 'export const twice = n => n * 2;\nexport function add(a, b) { return a + b; }'),
    f('app.js', "import { twice, add as plus } from './logic.js';\nexport function run(x) { return plus(twice(x), 1); }\nglobalThis.result = run(5);"),
  ]);
  const names = out.map(x => x.name).sort();
  assert.deepEqual(names, ['app.bundle.js', 'index.html', 'sw.js']);
  assert.match(out.find(x => x.name === 'index.html').data.toString(), /<script src="app.bundle.js">/);
  const sw = out.find(x => x.name === 'sw.js').data.toString();
  assert.ok(sw.includes('app.bundle.js') && !sw.includes("'logic.js'") && !sw.includes("'app.js'"));
  const ctx = {}; runInNewContext(out.find(x => x.name === 'app.bundle.js').data.toString(), ctx);
  assert.equal(ctx.result, 11);
});

test('rejects unsupported syntax', () => {
  assert.throws(() => bundleClassic([f('index.html', '<script type="module" src="app.js"></script>'), f('app.js', 'export default 1;')]), /unsupported/);
});

test('rejects names that would silently go missing', () => {
  assert.throws(() => bundleClassic([f('index.html', '<script type="module" src="app.js"></script>'), f('a.js', 'export const A = 1, B = 2;'), f('app.js', "import { A, B } from './a.js';")]), /"B" is not exported/);
});

test('every app in the repository can be bundled', () => {
  for (const slug of listApps()) { const dir = join(APPS_DIR, slug); assert.ok(bundleClassic(readdirSync(dir, { recursive: true }).map(String).filter(n => /\.(js|html)$/.test(n)).map(n => ({ name: n, data: readFileSync(join(dir, n)) }))).length, slug); }
});

test('leaves apps without module scripts alone', () => {
  const files = [f('index.html', '<script src="x.js"></script>')];
  assert.equal(bundleClassic(files), files);
});

test('portable zip carries the shared icons it uses', () => {
  const files = [{ name: 'index.html', data: Buffer.from('<img src="/icons/a.webp"><link href="/icons/b.png">') }, { name: 'app.js', data: Buffer.from('x') }];
  const out = localizeIcons(files, n => Buffer.from('icon ' + n));
  assert.equal(out[0].data.toString(), '<img src="icons/a.webp"><link href="icons/b.png">');
  assert.deepEqual(out.map(f => f.name), ['index.html', 'app.js', 'icons/a.webp', 'icons/b.png']);
});

test('an app with several pages gets a script for each of them', () => {
  const f = (name, s) => ({ name, data: Buffer.from(s) }), page = '<script type="module" src="app.js"></script><img src="/icons/a.png">';
  const out = localizeIcons(bundleClassic([f('index.html', page), f('app.js', "import { a } from './both.js';\nglobalThis.one = a;"), f('both.js', 'export const a = 7;'), f('x/index.html', page), f('x/app.js', "import { a } from '../both.js';\nimport { b } from './own.js';\nglobalThis.two = a + b;"), f('x/own.js', 'export const b = 1;'), f('sw.js', "const FILES = ['./', 'index.html', 'x/', 'app.js', 'both.js', 'x/app.js', 'x/index.html', 'x/own.js'];")]), () => Buffer.from('i'));
  const get = n => out.find(x => x.name === n)?.data.toString(); assert.deepEqual(out.map(x => x.name).sort(), ['app.bundle.js', 'icons/a.png', 'index.html', 'sw.js', 'x/app.bundle.js', 'x/index.html']);
  (0, eval)(get('app.bundle.js')); (0, eval)(get('x/app.bundle.js')); assert.equal(globalThis.one, 7); assert.equal(globalThis.two, 8); assert.match(get('x/index.html'), /src="\.\.\/icons\/a\.png"/); assert.match(get('x/index.html'), /src="app\.bundle\.js"/);
  const files = (0, eval)(get('sw.js').replace('const FILES = ', '')); assert.deepEqual([...files].sort(), ['./', 'app.bundle.js', 'index.html', 'x/', 'x/app.bundle.js', 'x/index.html']);
});
