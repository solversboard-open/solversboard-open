// Usage: npm run new-app -- <slug> "<Name>" "<One-line tagline>"
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, APPS_DIR } from './lib.mjs';

const [slug, name, tagline] = process.argv.slice(2);
if (!slug || !name || !tagline) { console.error('Usage: npm run new-app -- <slug> "<Name>" "<Tagline (10+ chars)>"'); process.exit(1); }
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) { console.error('slug must be lowercase letters, numbers, hyphens'); process.exit(1); }
const dest = join(APPS_DIR, slug);
if (existsSync(dest)) { console.error(`apps/${slug} already exists`); process.exit(1); }
cpSync(join(ROOT, 'packages/template'), dest, { recursive: true });
for (const f of readdirSync(dest)) {
  const p = join(dest, f);
  if (statSync(p).isFile()) writeFileSync(p, readFileSync(p, 'utf8').replaceAll('__SLUG__', slug).replaceAll('__NAME__', name).replaceAll('__TAGLINE__', tagline).replaceAll('__VERSION__', '0.1.0'));
}
console.log(`Created apps/${slug}. Edit app.json (description, category, tags), then run: npm run check`);
