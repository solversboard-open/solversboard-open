// Publishes one GitHub Release per app version: tag "<slug>-v<version>" with a portable zip and a SHA-256 checksum.
// Skips versions that already have a tag. Usage: node scripts/release-apps.mjs [--dry-run] [--out=dir]
import { readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT, APPS_DIR, listApps } from './lib.mjs';
import { makeZip } from '../site/zip.mjs';
import { bundleClassic, localizeIcons } from './bundle-classic.mjs';

const dry = process.argv.includes('--dry-run');
const outDir = (process.argv.find(a => a.startsWith('--out=')) ?? '--out=release').slice(6);
mkdirSync(outDir, { recursive: true });
const walk = (d, acc = []) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p, acc) : acc.push(p); } return acc; };
const gh = (...a) => execFileSync('gh', a, { cwd: ROOT, encoding: 'utf8' });

for (const slug of listApps()) {
  const src = join(APPS_DIR, slug);
  const m = JSON.parse(readFileSync(join(src, 'app.json'), 'utf8'));
  const tag = `${slug}-v${m.version}`;
  const files = localizeIcons(bundleClassic(walk(src).filter(f => !f.endsWith('.test.mjs') && !f.endsWith('.old.md')).sort().map(f => ({ name: relative(src, f), data: readFileSync(f) }))), n => readFileSync(join(ROOT, 'site/assets/icons', n))).map(f => ({ ...f, name: `${slug}/${f.name}` }));
  const zip = makeZip(files), zipName = `${slug}-${m.version}-portable.zip`;
  const sum = createHash('sha256').update(zip).digest('hex');
  writeFileSync(join(outDir, zipName), zip);
  writeFileSync(join(outDir, zipName + '.sha256'), `${sum}  ${zipName}\n`);
  if (dry) { console.log(`[dry-run] ${tag}: ${zipName} (${zip.length} bytes) sha256 ${sum.slice(0, 12)}…`); continue; }
  let exists = true;
  try { gh('release', 'view', tag); } catch { exists = false; }
  if (exists) { console.log(`skip ${tag} (already released)`); continue; }
  gh('release', 'create', tag, join(outDir, zipName), join(outDir, zipName + '.sha256'), '--title', `${m.name} ${m.version}`, '--notes', `${m.tagline}\n\nPortable build. Unzip and open \`index.html\`. SHA-256: \`${sum}\``);
  console.log(`released ${tag}`);
}
