// Copies the shared design (packages/ui/open.css) into every app and the template,
// so each app folder stays fully standalone (portable zip, offline, desktop shell).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, listApps, APPS_DIR } from './lib.mjs';

const css = readFileSync(join(ROOT, 'packages/ui/open.css'), 'utf8');
const targets = [join(ROOT, 'packages/template/open.css'), ...listApps().map(s => join(APPS_DIR, s, 'open.css'))];
const check = process.argv.includes('--check');
let stale = 0;
for (const t of targets) {
  const cur = existsSync(t) ? readFileSync(t, 'utf8') : null;
  if (cur === css) continue;
  stale++;
  if (check) console.error(`✗ out of date: ${t.replace(ROOT + '/', '')} (run npm run sync-ui)`);
  else writeFileSync(t, css);
}
if (check) { console.log(stale ? `${stale} stale` : 'shared design in sync'); process.exit(stale ? 1 : 0); }
console.log(`synced ${targets.length} copies`);
