// Portable zips are opened from file://, where browsers refuse ES-module scripts.
// This turns the module graph of every page (app.js + relative imports) into one classic script, app.bundle.js, next to the page.
// Supported: `import {a, b as c} from './x.js'` (also '../x.js'), `export function|const|let|var|class name`, `export {a, b}`.
import { posix } from 'node:path';

const IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*['"](\.\.?\/[^'"]+)['"];?/g;
const EXPORT_DECL_RE = /^export\s+(async\s+function|function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;
/** The full name of what `file` imports as `from`. */
const reach = (file, from) => posix.join(posix.dirname(file), from);

function transformModule(src, name) {
  const exportsList = [];
  let out = src.replace(IMPORT_RE, (_, names, from) => {
    const dest = names.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ': ')).join(', ');
    return `const { ${dest} } = __m[${JSON.stringify(reach(name, from))}];`;
  });
  if (/^\s*import\s/m.test(out) || /import\.meta|export\s+default/.test(out)) throw new Error(`${name}: unsupported module syntax (only named imports of ./files and named exports)`);
  out = out.replace(EXPORT_DECL_RE, (_, kind, id) => { exportsList.push(id); return `${kind} ${id}`; });
  out = out.replace(/^export\s*\{([^}]*)\};?/gm, (_, names) => { names.split(',').map(s => s.trim()).filter(Boolean).forEach(s => exportsList.push(s)); return ''; });
  return { out, exportsList };
}

/** Names a module asks for: [[file, name]]. */
const wants = (src, file) => [...src.matchAll(IMPORT_RE)].flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean).map(n => [reach(file, m[2]), n]));

const deps = (src, file) => [...src.matchAll(IMPORT_RE)].map(m => reach(file, m[2]));

/** files: [{name, data: Buffer}] -> same list with a classic-script build of every page of the app. */
export function bundleClassic(files) {
  const text = n => files.find(f => f.name === n)?.data.toString('utf8'), drop = new Set(), pages = new Map(), added = [];
  for (const page of files.map(f => f.name).filter(n => posix.basename(n) === 'index.html')) {
    const html = text(page), m = html.match(/<script\s+type="module"\s+src="([^"]+)"\s*><\/script>/); if (!m) continue;
    const order = [], seen = new Set();
    const visit = n => { if (seen.has(n)) return; seen.add(n); const s = text(n); if (s == null) throw new Error(`missing module ${n}`); deps(s, n).forEach(visit); order.push(n); };
    visit(reach(page, m[1]));
    const has = new Map(), body = order.map(n => {
      const { out, exportsList } = transformModule(text(n), n); has.set(n, exportsList.map(s => s.split(/\s+as\s+/).at(-1)));
      // `export const A = 1, B = 2` only exports A here, so say so instead of shipping a broken app.
      for (const [file, name] of wants(text(n), n)) if (!has.get(file)?.includes(name)) throw new Error(`${n}: "${name}" is not exported on its own line in ${file} (write one export per name)`);
      return `__m[${JSON.stringify(n)}] = (function () {\n${out}\nreturn { ${exportsList.join(', ')} };\n})();`;
    }).join('\n');
    pages.set(page, html.replace(m[0], '<script src="app.bundle.js"></script>')); order.forEach(n => drop.add(n));
    added.push({ name: reach(page, 'app.bundle.js'), data: Buffer.from(`(function () {\n'use strict';\nconst __m = {};\n${body}\n})();\n`) });
  }
  if (!pages.size) return files;
  const result = files.filter(f => !drop.has(f.name)).map(f => {
    if (pages.has(f.name)) return { ...f, data: Buffer.from(pages.get(f.name)) };
    if (f.name === 'sw.js') {
      let s = f.data.toString('utf8');
      for (const n of drop) s = s.replace(new RegExp(`'${n.replace(/\./g, '\\.')}',\\s*`), '').replace(new RegExp(`,\\s*'${n.replace(/\./g, '\\.')}'`), '');
      for (const page of pages.keys()) s = s.replace(`'${page}'`, `'${page}', '${reach(page, 'app.bundle.js')}'`);
      return { ...f, data: Buffer.from(s) };
    }
    return f;
  });
  return [...result, ...added];
}

/** Portable zips have no website around them: copy the shared /icons/ files the app uses into the zip and point to them. */
export function localizeIcons(files, readIcon) {
  const used = new Set();
  const out = files.map(f => {
    if (posix.basename(f.name) !== 'index.html' && f.name !== 'sw.js') return f;
    const up = '../'.repeat(f.name.split('/').length - 1), s = f.data.toString('utf8').replace(/(["'])\/icons\/([\w.-]+)\1/g, (_, q, n) => { used.add(n); return `${q}${up}icons/${n}${q}`; });
    return { ...f, data: Buffer.from(s) };
  });
  return [...out, ...[...used].sort().map(n => ({ name: `icons/${n}`, data: readIcon(n) }))];
}
