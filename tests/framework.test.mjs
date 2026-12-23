import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { validate, schema, validateApp, ROOT, APPS_DIR } from '../scripts/lib.mjs';
import { scanText } from '../scripts/check-privacy.mjs';

const good = {
  slug: 'demo-app', name: 'Demo App', tagline: 'Does one small useful thing',
  description: 'A demo app that exists only to prove the manifest schema accepts a valid file.',
  category: 'everyday-utilities', tags: ['demo'], version: '1.0.0', license: 'MIT',
  status: 'beta', runsIn: ['browser'], offline: true, network: 'none',
};

test('schema accepts a valid manifest', () => assert.deepEqual(validate(good, schema), []));
test('schema rejects unknown field, bad category and bad slug', () => {
  const errs = validate({ ...good, extra: 1, category: 'nope', slug: 'Bad Slug' }, schema);
  assert.ok(errs.some(e => e.includes('unknown field "extra"')));
  assert.ok(errs.some(e => e.includes('category')));
  assert.ok(errs.some(e => e.includes('slug')));
});
test('schema reports missing fields', () => {
  assert.ok(validate({ slug: 'x' }, schema).some(e => e.includes('missing "name"')));
});

test('privacy scanner flags trackers, eval and remote calls', () => {
  assert.equal(scanText('const x = 1;').length, 0);
  assert.equal(scanText('eval("1")').length, 1);
  assert.equal(scanText('fetch("https://evil.example/x")').length, 1);
  assert.equal(scanText('<script src="https://cdn.example/a.js"></script>').length, 1);
  assert.equal(scanText("gtag('config')").length, 1);
});

test('scaffolded app passes every gate', () => {
  const slug = 'zz-scaffold-test';
  const dir = join(APPS_DIR, slug);
  try {
    execFileSync('node', ['scripts/new-app.mjs', slug, 'Scaffold Test', 'A throwaway app for framework tests'], { cwd: ROOT });
    execFileSync('node', ['scripts/sync-ui.mjs'], { cwd: ROOT });
    assert.deepEqual(validateApp(APPS_DIR, slug), []);
    execFileSync('node', ['scripts/check-privacy.mjs'], { cwd: ROOT });
    execFileSync('node', ['--test', join(dir, 'app.test.mjs')], { cwd: ROOT });
    assert.ok(existsSync(join(dir, 'open.css')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('validateApp catches a missing file and slug mismatch', () => {
  const slug = 'zz-broken-test';
  const dir = join(APPS_DIR, slug);
  try {
    execFileSync('node', ['scripts/new-app.mjs', slug, 'Broken', 'A throwaway broken app for tests'], { cwd: ROOT });
    rmSync(join(dir, 'sw.js'));
    const errs = validateApp(APPS_DIR, slug);
    assert.ok(errs.some(e => e.includes('missing file: sw.js')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('vendored files must be declared and match their checksum', () => {
  const slug = 'zz-vendor-test', dir = join(APPS_DIR, slug);
  try {
    execFileSync('node', ['scripts/new-app.mjs', slug, 'Vendor Test', 'A throwaway app for vendor checks'], { cwd: ROOT });
    execFileSync('node', ['scripts/sync-ui.mjs'], { cwd: ROOT });
    mkdirSync(join(dir, 'vendor'));
    writeFileSync(join(dir, 'vendor', 'lib.min.js'), 'var x=1;');
    assert.ok(validateApp(APPS_DIR, slug).some(e => e.includes('vendor.json')));
    const sha = createHash('sha256').update('var x=1;').digest('hex');
    const entry = { name: 'lib', version: '1.0.0', license: 'MIT', source: 'https://example.com', why: 'test', sha256: sha };
    writeFileSync(join(dir, 'vendor.json'), JSON.stringify({ files: { 'lib.min.js': entry } }));
    assert.deepEqual(validateApp(APPS_DIR, slug), []);
    writeFileSync(join(dir, 'vendor', 'lib.min.js'), 'var x=2;');
    assert.ok(validateApp(APPS_DIR, slug).some(e => e.includes('does not match')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
