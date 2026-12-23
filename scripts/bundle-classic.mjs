// Portable zips are opened from file://, where browsers refuse ES-module scripts.
// This turns an app's module graph (app.js + ./relative imports) into one classic script, app.bundle.js.
// Supported: `import {a, b as c} from './x.js'`, `export function|const|let|var|class name`, `export {a, b}`.

const IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*['"](\.\/[^'"]+)['"];?/g;
const EXPORT_DECL_RE = /^export\s+(async\s+function|function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;

function transformModule(src, name) {
  const exportsList = [];
  let out = src.replace(IMPORT_RE, (_, names, from) => {
    const dest = names.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ': ')).join(', ');
    return `const { ${dest} } = __m[${JSON.stringify(from.replace(/^\.\//, ''))}];`;
  });
  if (/^\s*import\s/m.test(out) || /import\.meta|export\s+default/.test(out)) throw new Error(`${name}: unsupported module syntax (only named imports of ./files and named exports)`);
  out = out.replace(EXPORT_DECL_RE, (_, kind, id) => { exportsList.push(id); return `${kind} ${id}`; });
  out = out.replace(/^export\s*\{([^}]*)\};?/gm, (_, names) => { names.split(',').map(s => s.trim()).filter(Boolean).forEach(s => exportsList.push(s)); return ''; });
  return { out, exportsList };
}

function deps(src) { return [...src.matchAll(IMPORT_RE)].map(m => m[2].replace(/^\.\//, '')); }

/** files: [{name, data: Buffer}] -> same list with a classic-script build of the app. */
export function bundleClassic(files) {
  const text = n => files.find(f => f.name === n)?.data.toString('utf8');
  const html = text('index.html');
  const m = html && html.match(/<script\s+type="module"\s+src="([^"]+)"\s*><\/script>/);
  if (!m) return files;
  const entry = m[1], order = [], seen = new Set();
  const visit = n => { if (seen.has(n)) return; seen.add(n); const s = text(n); if (s == null) throw new Error(`missing module ${n}`); deps(s).forEach(visit); order.push(n); };
  visit(entry);
  const body = order.map(n => {
    const { out, exportsList } = transformModule(text(n), n);
    return `__m[${JSON.stringify(n)}] = (function () {\n${out}\nreturn { ${exportsList.join(', ')} };\n})();`;
  }).join('\n');
  const bundle = `(function () {\n'use strict';\nconst __m = {};\n${body}\n})();\n`;
  const drop = new Set(order);
  const result = files.filter(f => !drop.has(f.name)).map(f => {
    if (f.name === 'index.html') return { ...f, data: Buffer.from(html.replace(m[0], '<script src="app.bundle.js"></script>')) };
    if (f.name === 'sw.js') {
      let s = f.data.toString('utf8');
      for (const n of drop) s = s.replace(new RegExp(`'${n.replace('.', '\\.')}',\\s*`), '').replace(new RegExp(`,\\s*'${n.replace('.', '\\.')}'`), '');
      s = s.replace("'index.html',", "'index.html', 'app.bundle.js',");
      return { ...f, data: Buffer.from(s) };
    }
    return f;
  });
  result.push({ name: 'app.bundle.js', data: Buffer.from(bundle) });
  return result;
}

/** Portable zips have no website around them: copy the shared /icons/ files the app uses into the zip and point to them. */
export function localizeIcons(files, readIcon) {
  const used = new Set();
  const out = files.map(f => {
    if (f.name !== 'index.html' && f.name !== 'sw.js') return f;
    const s = f.data.toString('utf8').replace(/(["'])\/icons\/([\w.-]+)\1/g, (_, q, n) => { used.add(n); return `${q}icons/${n}${q}`; });
    return { ...f, data: Buffer.from(s) };
  });
  return [...out, ...[...used].sort().map(n => ({ name: `icons/${n}`, data: readIcon(n) }))];
}

/** Pages opened from file:// cannot read data files, so vendor files marked "embed" in vendor.json become scripts (<file>.js) that fill SB_FILES. */
export function embedFiles(files) {
  const decl = files.find(f => f.name === 'vendor.json');
  const names = decl ? Object.entries(JSON.parse(decl.data.toString('utf8')).files).filter(([, v]) => v.embed).map(([n]) => `vendor/${n}`) : [];
  return files.map(f => {
    if (names.includes(f.name)) return { name: f.name + '.js', data: Buffer.from(`(self.SB_FILES=self.SB_FILES||{})[${JSON.stringify(f.name)}]="${f.data.toString('base64')}";\n`) };
    if (f.name === 'sw.js') return { ...f, data: Buffer.from(names.reduce((s, n) => s.replaceAll(`'${n}'`, `'${n}.js'`), f.data.toString('utf8'))) };
    return f;
  });
}
