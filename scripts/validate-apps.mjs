import { listApps, validateApp, APPS_DIR } from './lib.mjs';
let bad = 0;
const apps = listApps();
for (const slug of apps) {
  const errs = validateApp(APPS_DIR, slug);
  if (errs.length) { bad++; console.error(`✗ ${slug}`); errs.forEach(e => console.error(`    ${e}`)); }
  else console.log(`✓ ${slug}`);
}
console.log(`${apps.length} app(s) checked, ${bad} with problems`);
process.exit(bad ? 1 : 0);
