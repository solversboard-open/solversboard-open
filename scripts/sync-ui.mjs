// Copies the shared design (packages/ui/open.css) into every app and the template, and the shared
// code (packages/media, print, office, keep, codes, money, page, lock, puzzles, cite) over every file of the same name in an app,
// so each app folder stays fully standalone (portable zip, offline, desktop shell).
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, listApps, APPS_DIR } from './lib.mjs';

const css = readFileSync(join(ROOT, 'packages/ui/open.css'), 'utf8');
const targets = [join(ROOT, 'packages/template/open.css'), ...listApps().map(s => join(APPS_DIR, s, 'open.css'))].map(t => [t, css]);
// Shared code, file by file: media (video and sound), print (pages and PDF), office (Word, zip), keep (saving in the browser), codes (QR codes), page (dialog, lists, tabs), lock (passwords), puzzles (sudoku and repeatable chance), cite (references).
for (const kit of ['media', 'print', 'office', 'keep', 'codes', 'money', 'page', 'lock', 'puzzles', 'cite']) {
  const from = join(ROOT, 'packages', kit), files = readdirSync(from, { recursive: true }).map(String).filter(f => /\.(js|txt)$/.test(f));
  for (const s of listApps()) for (const f of files) if (existsSync(join(APPS_DIR, s, f))) targets.push([join(APPS_DIR, s, f), readFileSync(join(from, f), 'utf8')]);
}
// The names of all apps, for the backup of everything.
targets.push([join(APPS_DIR, 'backup-and-move/names.js'), `// Made by scripts/sync-ui.mjs from every app.json: slug and name.\nexport const APPS = [\n${listApps().filter(s => !s.startsWith('zz-')).map(s => `  ${JSON.stringify([s, JSON.parse(readFileSync(join(APPS_DIR, s, 'app.json'), 'utf8')).name])}`).join(',\n')}\n];\n`]);
const check = process.argv.includes('--check');
let stale = 0;
for (const [t, want] of targets) {
  const cur = existsSync(t) ? readFileSync(t, 'utf8') : null;
  if (cur === want) continue;
  stale++;
  if (check) console.error(`✗ out of date: ${t.replace(ROOT + '/', '')} (run npm run sync-ui)`);
  else writeFileSync(t, want);
}
if (check) { console.log(stale ? `${stale} stale` : 'shared design in sync'); process.exit(stale ? 1 : 0); }
console.log(`synced ${targets.length} copies`);
