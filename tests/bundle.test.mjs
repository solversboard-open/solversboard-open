import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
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
