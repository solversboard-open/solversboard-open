// Copies the shared design (packages/ui/open.css) into every app and the template, and the shared
// video code (packages/media/*.js) into every app that has a media.js,
// so each app folder stays fully standalone (portable zip, offline, desktop shell).
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, listApps, APPS_DIR } from './lib.mjs';

const css = readFileSync(join(ROOT, 'packages/ui/open.css'), 'utf8');
const targets = [join(ROOT, 'packages/template/open.css'), ...listApps().map(s => join(APPS_DIR, s, 'open.css'))].map(t => [t, css]);
const MEDIA = join(ROOT, 'packages/media');
for (const s of listApps()) if (existsSync(join(APPS_DIR, s, 'media.js'))) for (const f of readdirSync(MEDIA)) targets.push([join(APPS_DIR, s, f), readFileSync(join(MEDIA, f), 'utf8')]);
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
