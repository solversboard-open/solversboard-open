import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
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
  if (m.network === 'none' && m.models?.length) errs.push('network "none" cannot list models');
  if (m.network === 'model-download' && !m.models?.length) errs.push('network "model-download" must list models');
  if (m.status === 'stable' && !m.offline) errs.push('a stable app must work offline');
  return errs;
}
