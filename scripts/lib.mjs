import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const APPS_DIR = join(ROOT, 'apps');
export const schema = JSON.parse(readFileSync(join(ROOT, 'schema', 'app.schema.json'), 'utf8'));

export function listApps(dir = APPS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(n => statSync(join(dir, n)).isDirectory()).sort();
}

// Minimal JSON-schema subset validator (no dependencies).
export function validate(value, sch, path = '$') {
  const errs = [];
  const t = sch.type;
  const typeOk = !t || (t === 'array' ? Array.isArray(value) : t === 'object' ? value && typeof value === 'object' && !Array.isArray(value) : typeof value === t);
  if (!typeOk) return [`${path}: expected ${t}`];
  if (sch.enum && !sch.enum.includes(value)) errs.push(`${path}: must be one of ${sch.enum.join(', ')}`);
  if (typeof value === 'string') {
    if (sch.minLength && value.length < sch.minLength) errs.push(`${path}: too short (min ${sch.minLength})`);
    if (sch.maxLength && value.length > sch.maxLength) errs.push(`${path}: too long (max ${sch.maxLength})`);
    if (sch.pattern && !new RegExp(sch.pattern).test(value)) errs.push(`${path}: does not match ${sch.pattern}`);
  }
  if (Array.isArray(value)) {
    if (sch.minItems && value.length < sch.minItems) errs.push(`${path}: needs at least ${sch.minItems} item(s)`);
    if (sch.maxItems && value.length > sch.maxItems) errs.push(`${path}: at most ${sch.maxItems} items`);
    if (sch.items) value.forEach((v, i) => errs.push(...validate(v, sch.items, `${path}[${i}]`)));
  }
  if (t === 'object') {
    for (const k of sch.required ?? []) if (!(k in value)) errs.push(`${path}: missing "${k}"`);
    for (const [k, v] of Object.entries(value)) {
      if (sch.properties?.[k]) errs.push(...validate(v, sch.properties[k], `${path}.${k}`));
      else if (sch.additionalProperties === false) errs.push(`${path}: unknown field "${k}"`);
    }
  }
  return errs;
}

/** Every page of an app: '' and the folders of its other tools. */
export const pagesOf = m => ['', ...new Set((m.tools ?? []).map(t => t.path).filter(p => p && !p.startsWith('#')).map(p => p + '/'))];
/** Tools with a page of their own on the website: they were apps before. */
export const wereApps = (dir = APPS_DIR) => listApps(dir).flatMap(slug => { let m; try { m = JSON.parse(readFileSync(join(dir, slug, 'app.json'), 'utf8')); } catch { return []; } return (m.tools ?? []).filter(t => t.was).map(t => ({ ...t, app: slug, appName: m.name, m })); });

export const REQUIRED_FILES = ['index.html', 'app.js', 'app.json', 'README.md', 'manifest.webmanifest', 'sw.js', 'open.css', 'app.test.mjs'];

export function validateApp(dir, slug) {
  const errs = [];
  const base = join(dir, slug);
  for (const f of REQUIRED_FILES) if (!existsSync(join(base, f))) errs.push(`missing file: ${f}`);
  if (!existsSync(join(base, 'app.json'))) return errs;
  let m;
  try { m = JSON.parse(readFileSync(join(base, 'app.json'), 'utf8')); } catch (e) { return [...errs, `app.json is not valid JSON: ${e.message}`]; }
  errs.push(...validate(m, schema));
  if (m.slug !== slug) errs.push(`slug "${m.slug}" must equal folder name "${slug}"`);
  // Several tools: each has its page, and everything is kept for offline use.
  for (const p of pagesOf(m).slice(1)) for (const f of ['index.html', 'app.js']) if (!existsSync(join(base, p, f))) errs.push(`missing file: ${p}${f}`);
  for (const t of m.tools ?? []) if (t.was && (!t.title || !t.tagline || !t.description)) errs.push(`tool "${t.name}" needs title, tagline and description`); else if (t.was && t.was !== slug && existsSync(join(dir, t.was))) errs.push(`${t.was} is still an app of its own`);
  if (m.tools && existsSync(join(base, 'sw.js'))) { const sw = readFileSync(join(base, 'sw.js'), 'utf8'); for (const f of readdirSync(base, { recursive: true }).map(String).filter(f => /\.(html|js|css|webmanifest)$/.test(f) && f !== 'sw.js')) if (!sw.includes(`'${f}'`)) errs.push(`sw.js does not keep ${f}`); for (const p of pagesOf(m).slice(1)) if (!sw.includes(`'${p}'`)) errs.push(`sw.js does not keep ${p}`); }
  // Project rule: no AI. Apps are plain, functional software, so model files are refused.
  const all = readdirSync(base, { recursive: true }).map(String);
  for (const f of all.filter(n => /\.(onnx|ort|tflite|gguf|ggml|safetensors|pt|pth|pb|mlmodel)$/i.test(n))) errs.push(`${f}: AI model files are not allowed`);
  // Vendored libraries must be declared in vendor.json (name, version, license, source, why, sha256) and match their checksum.
  const vdir = join(base, 'vendor');
  if (existsSync(vdir)) {
    let vj = null;
    try { vj = JSON.parse(readFileSync(join(base, 'vendor.json'), 'utf8')); } catch { errs.push('vendor/ exists but vendor.json is missing or invalid'); }
    if (vj) {
      for (const f of readdirSync(vdir).filter(n => /\.(js|mjs|css|wasm)$/.test(n))) {
        const e = vj.files?.[f];
        if (!e) { errs.push(`vendor/${f} is not declared in vendor.json`); continue; }
        for (const k of ['name', 'version', 'license', 'source', 'why', 'sha256']) if (!e[k]) errs.push(`vendor.json: ${f} is missing "${k}"`);
        const sum = createHash('sha256').update(readFileSync(join(vdir, f))).digest('hex');
        if (sum !== e.sha256) errs.push(`vendor/${f} does not match its sha256 in vendor.json`);
        for (const [, name] of readFileSync(join(vdir, f), 'latin1').slice(0, 600).matchAll(/see (LICENSE-[\w.-]+\.(?:txt|md))/g)) if (!existsSync(join(vdir, name))) errs.push(`vendor/${name} is missing: the licence text must travel with ${f}`);
      }
      for (const f of Object.keys(vj.files ?? {})) if (!existsSync(join(vdir, f))) errs.push(`vendor.json lists ${f} but the file is missing`);
    }
  }
  if (m.status === 'stable' && !m.offline) errs.push('a stable app must work offline');
  return errs;
}
