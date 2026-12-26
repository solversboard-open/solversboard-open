import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { build } from '../site/build.mjs';
import { makeZip } from '../site/zip.mjs';
import { md } from '../site/markdown.mjs';
import { ROOT, wereApps } from '../scripts/lib.mjs';

test('site builds with roadmap entries and valid index', () => {
  const r = build();
  assert.ok(r.planned >= 0);
  const idx = JSON.parse(readFileSync(join(ROOT, 'dist/index.json'), 'utf8'));
  assert.deepEqual(Object.keys(idx.categories).sort(), JSON.parse(readFileSync(join(ROOT, 'schema/app.schema.json'), 'utf8')).properties.category.enum.toSorted());
  assert.ok(idx.apps.every(a => a.slug && a.name && idx.categories[a.category]));
  assert.match(readFileSync(join(ROOT, 'dist/index.html'), 'utf8'), /SolversBoard Open/);
});

test('the address of an app that became a tool still leads there', () => {
  const l = wereApps().filter(t => t.was !== t.app), idx = JSON.parse(readFileSync(join(ROOT, 'dist/index.json'), 'utf8')); assert.ok(l.length >= 3); assert.equal(idx.tools.length, l.length);
  for (const t of l) {
    const to = `${t.app}/${t.path.startsWith('#') ? '' : t.path ? t.path + '/' : ''}`, old = readFileSync(join(ROOT, `dist/launch/${t.was}/index.html`), 'utf8'); assert.ok(old.includes(`location.replace("../${to}"`), t.was); readFileSync(join(ROOT, `dist/launch/${to}index.html`));
    assert.match(readFileSync(join(ROOT, `dist/launch/${t.was}/sw.js`), 'utf8'), /unregister/); assert.ok(readFileSync(join(ROOT, `dist/a/${t.was}/index.html`), 'utf8').includes(`href="../../launch/${to}`));
  }
});

test('zip writer produces a readable archive', () => {
  const z = makeZip([{ name: 'a/hello.txt', data: Buffer.from('hello hello hello') }]);
  assert.equal(z.readUInt32LE(0), 0x04034b50);
  const nameLen = z.readUInt16LE(26), compLen = z.readUInt32LE(18);
  assert.equal(inflateRawSync(z.subarray(30 + nameLen, 30 + nameLen + compLen)).toString(), 'hello hello hello');
});

test('markdown escapes html and only allows https links', () => {
  const h = md('# T\n\n<script>x</script> [a](https://e.com) [b](javascript:alert(1))\n\n- one\n- two');
  assert.ok(!h.includes('<script>'));
  assert.ok(h.includes('<a href="https://e.com"'));
  assert.ok(!h.includes('href="javascript'));
  assert.ok(h.includes('<ul>'));
});
