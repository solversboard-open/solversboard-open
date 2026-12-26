// Builds the static directory site into dist/. No dependencies.
// Usage: node site/build.mjs [--base=https://open.solversboard.com]
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, APPS_DIR, listApps, validateApp, wereApps } from '../scripts/lib.mjs';
import { md } from './markdown.mjs';
import { iconFor } from './app-icons.mjs';

const REPO = 'https://github.com/solversboard-open/solversboard-open';
const MAIN = 'https://solversboard.com';
const DIST = join(ROOT, 'dist');
const categories = JSON.parse(readFileSync(join(ROOT, 'site/categories.json'), 'utf8'));
const roadmap = JSON.parse(readFileSync(join(ROOT, 'site/roadmap.json'), 'utf8'));
const css = readFileSync(join(ROOT, 'packages/ui/open.css'), 'utf8') + '\n' + readFileSync(join(ROOT, 'site/assets/site.css'), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function walk(dir, acc = []) {
  for (const n of readdirSync(dir)) { const p = join(dir, n); statSync(p).isDirectory() ? walk(p, acc) : acc.push(p); }
  return acc;
}

function shell({ title, desc, root, body, hero = '' }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#7c3aed">
<link rel="icon" type="image/png" href="${root}icons/icon-96.png"><link rel="apple-touch-icon" href="${root}icons/icon-192.png"><link rel="manifest" href="${root}site.webmanifest">
<link rel="stylesheet" href="${root}site.css"></head><body data-root="${root}">
<div class="navwrap"><nav class="nav" aria-label="Main"><a class="brand" href="${root}" aria-label="SolversBoard Open home"><img src="${root}icons/solversboard-wordmark.webp" alt="SolversBoard" width="104" height="32"><span>Open</span></a><a href="${root}about/">About</a><a href="${REPO}">GitHub</a><a href="${REPO}/issues/new?template=app-request.yml">Request an app</a><a class="main-link" href="${MAIN}">SolversBoard ↗</a></nav></div>
${hero}<main class="main">${body}</main>
<footer><div class="in"><div class="ask"><div><h2>Missing an app?</h2><p>Tell us the everyday problem. Good ideas join the wall.</p></div><a class="btn-ask" href="${REPO}/issues/new?template=app-request.yml">Request an app</a></div>
<p class="fine">SolversBoard Open · MIT licensed · No accounts, no ads, no tracking.<br>A project of the <a href="${MAIN}">SolversBoard</a> family, on separate infrastructure.</p></div></footer>
</body></html>`;
}

/** The page at the address of an app that became a tool of another one. */
const moved = (to, hash, name, app, old) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} · SolversBoard Open</title>
<link rel="canonical" href="${to}"><script>
// Takes the old offline copy away first (never anything people saved), then goes on.
var go = function () { go = function () {}; location.replace(${JSON.stringify(to)} + location.search + (location.hash || ${JSON.stringify(hash)})); };
var sw = navigator.serviceWorker; if (sw && sw.controller) { setTimeout(function () { go(); }, 1500); sw.getRegistration().then(function (r) { return r && r.unregister(); }).then(function () { return caches.keys(); }).then(function (l) { return Promise.all(l.filter(function (k) { return k.indexOf('sb-open-${old}-v') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { go(); }, function () { go(); }); } else go();
</script><noscript><meta http-equiv="refresh" content="0;url=${to}${hash}"></noscript></head>
<body style="font-family:system-ui,sans-serif;padding:24px"><p>${esc(name)} is now part of ${esc(app)}. <a href="${to}${hash}">Open it</a></p></body></html>`;

export function build() {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  writeFileSync(join(DIST, 'site.css'), css);
  cpSync(join(ROOT, 'site/assets/site.js'), join(DIST, 'site.js'));
  cpSync(join(ROOT, 'site/assets/icons'), join(DIST, 'icons'), { recursive: true });
  writeFileSync(join(DIST, 'site.webmanifest'), JSON.stringify({ name: 'SolversBoard Open', short_name: 'SB Open', description: 'Free, private, open-source apps for everyday problems.', start_url: './', scope: './', display: 'standalone', background_color: '#ffffff', theme_color: '#7c3aed', icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }));

  const apps = [];
  for (const slug of listApps()) {
    const errs = validateApp(APPS_DIR, slug);
    if (errs.length) throw new Error(`apps/${slug} is invalid: ${errs.join('; ')}`);
    const src = join(APPS_DIR, slug);
    const m = JSON.parse(readFileSync(join(src, 'app.json'), 'utf8'));
    const files = walk(src).filter(f => !f.endsWith('.test.mjs')).map(f => ({ name: relative(src, f), data: readFileSync(f) }));
    // Launch online + offline PWA
    for (const f of files) { const out = join(DIST, 'launch', slug, f.name); mkdirSync(join(out, '..'), { recursive: true }); writeFileSync(out, f.data); }
    // Portable zip: lives on GitHub Releases (see scripts/release-apps.mjs), not on the website, to keep hosting small.
    const zipName = `${slug}-${m.version}-portable.zip`;
    const zipUrl = `${REPO}/releases/download/${slug}-v${m.version}/${zipName}`;
    const readme = md(readFileSync(join(src, 'README.md'), 'utf8'));
    const badge = (c, t) => `<b class="b ${c}">${esc(t)}</b>`;
    const body = `<p><a href="../../">← All apps</a></p>
<span class="cat">${esc(categories[m.category])}</span><h1 style="margin:4px 0">${esc(m.name)}</h1><p class="muted" style="font-size:1.1rem">${esc(m.tagline)}</p>
<p class="badges">${badge(m.status, m.status)}${badge('', 'v' + m.version)}${m.offline ? badge('', 'works offline') : ''}${m.runsIn.map(r => badge('', r === 'browser' ? 'runs in browser' : 'best on desktop')).join('')}${badge('', 'no network use')}</p>
<div class="actions">
<a class="sb-btn" href="../../launch/${slug}/">Launch online</a>
<a class="sb-btn sb-secondary" href="${zipUrl}">Download (portable .zip)</a>
<a class="sb-btn sb-secondary" href="../../launch/${slug}/" title="Open it, then use Install in your browser's address bar">Install (PWA)</a>
<a class="sb-btn sb-secondary" href="${REPO}/tree/main/apps/${slug}">View source</a>
<a class="sb-btn sb-secondary" href="#docs">Documentation</a></div>
<div class="card"><p style="margin-top:0">${esc(m.description)}</p>
<dl class="facts"><dt>Version</dt><dd>${esc(m.version)}</dd><dt>Licence</dt><dd>${esc(m.license)}</dd><dt>Privacy</dt><dd>Never uses the network. Your files stay on your device.</dd>
<dt>Releases</dt><dd><a href="${REPO}/releases/tag/${slug}-v${m.version}">v${esc(m.version)} on GitHub</a> (checksums included)</dd><dt>Desktop installers</dt><dd>Windows, macOS and Linux installers: coming soon</dd></dl></div>
<div class="card doc" id="docs">${readme}</div>
<p class="muted"><a href="${REPO}/issues/new?template=bug-report.yml&title=${encodeURIComponent('[' + slug + '] ')}">Report a problem</a> · <a href="${REPO}/releases">Previous versions</a></p>`;
    mkdirSync(join(DIST, 'a', slug), { recursive: true });
    writeFileSync(join(DIST, 'a', slug, 'index.html'), shell({ title: `${m.name} · SolversBoard Open`, desc: m.tagline, root: '../../', body }));
    apps.push({ slug, name: m.name, tagline: m.tagline, description: m.description, category: m.category, tags: m.tags, status: m.status, offline: m.offline, planned: false });
  }
  for (const r of roadmap) if (!apps.some(a => a.slug === r.slug)) apps.push({ ...r, description: '', tags: [], status: 'planned', offline: false, planned: true });

  for (const a of apps) a.icon = iconFor(a.slug, a.category);
  // Tools that were apps of their own: a page about each (people look for "background remover"), and the old address opens the tool.
  const tools = wereApps().map(t => ({ slug: t.was, name: t.title, tagline: t.tagline, description: t.description, category: t.m.category, tags: t.m.tags, app: t.app, appName: t.appName, page: `${t.app}/${t.path && !t.path.startsWith('#') ? t.path + '/' : ''}`, hash: t.path.startsWith('#') ? t.path : '', icon: iconFor(t.was, t.m.category) }));
  for (const t of tools) {
    const open = `launch/${t.page}${t.hash}`;
    if (t.slug !== t.app) {
      const body = `<p><a href="../../">← All apps</a></p>
<span class="cat">${esc(categories[t.category])}</span><h1 style="margin:4px 0">${esc(t.name)}</h1><p class="muted" style="font-size:1.1rem">${esc(t.tagline)}</p>
<p class="badges">${['works offline', 'runs in browser', 'no network use'].map(x => `<b class="b">${x}</b>`).join('')}</p>
<div class="actions"><a class="sb-btn" href="../../${open}">Launch online</a><a class="sb-btn sb-secondary" href="../${t.app}/">All of ${esc(t.appName)}</a></div>
<div class="card"><p style="margin-top:0">${esc(t.description)}</p><p style="margin-bottom:0">It is one of the tools in <a href="../${t.app}/">${esc(t.appName)}</a>. There you also find the download, the documentation and the source.</p></div>`;
      mkdirSync(join(DIST, 'a', t.slug), { recursive: true });
      writeFileSync(join(DIST, 'a', t.slug, 'index.html'), shell({ title: `${t.name} · SolversBoard Open`, desc: t.tagline, root: '../../', body }));
      mkdirSync(join(DIST, 'launch', t.slug), { recursive: true });
      writeFileSync(join(DIST, 'launch', t.slug, 'index.html'), moved(`../${t.page}`, t.hash, t.name, t.appName, t.slug));
      writeFileSync(join(DIST, 'launch', t.slug, 'sw.js'), `// This app moved to ../${t.page}: the old offline copy takes itself away. What people saved is not touched.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sb-open-${t.slug}-v')).map(k => caches.delete(k)))).then(() => self.registration.unregister())));
`);
    }
  }

  writeFileSync(join(DIST, 'index.json'), JSON.stringify({ categories, apps, tools: tools.filter(t => t.slug !== t.app).map(({ page, hash, ...t }) => ({ ...t, open: page + hash })) }));
  const built = apps.filter(a => !a.planned).length;
  const planned = apps.length - built;
  // The wall: one block per real app, then planned apps, then open slots. It fills from the bottom as apps ship.
  const COLS = 5;
  const shown = [...apps.filter(a => !a.planned).slice(0, 15), ...apps.filter(a => a.planned).slice(0, 7)];
  const slots = Math.max(COLS * 4, Math.ceil(shown.length / COLS) * COLS + COLS) - shown.length;
  const blocks = shown.map((a, i) => a.planned
    ? `<li class="block next" style="--i:${i}" title="${esc(a.name)} (planned)">${a.icon}<span class="sb-sr">${esc(a.name)}, planned</span></li>`
    : `<li class="block built" style="--i:${i}"><a href="a/${a.slug}/" title="${esc(a.name)}" aria-label="${esc(a.name)}">${a.icon}</a></li>`).join('')
    + '<li class="block slot" aria-hidden="true"></li>'.repeat(slots);
  const hero = `<section class="hero home"><div class="in"><div class="pitch"><h1>Free apps for everyday problems, built in the open</h1>
<p>They run on your own device, so your files never leave it. No sign-up, no ads, no tracking.</p>
<div class="bar"><input id="q" type="search" placeholder="Search apps, e.g. pdf, resize, noise…" aria-label="Search apps"><select id="cat" aria-label="Category"></select></div></div>
<div class="wall"><ul aria-label="Apps built${planned ? ' and planned' : ''}">${blocks}</ul>
<p><b>${built} built</b>,${planned ? ` ${planned} planned,` : ''} room for 1,000+</p></div></div></section>`;
  const home = `<p class="sb-sr" id="count" aria-live="polite"></p><div id="results"></div>
<noscript><p>Please enable JavaScript to search. Apps are on <a href="${REPO}/tree/main/apps">GitHub</a>.</p></noscript><script src="site.js"></script>`;
  writeFileSync(join(DIST, 'index.html'), shell({ title: 'SolversBoard Open · Free, private, open-source apps', desc: 'Search practical open-source apps that run in your browser or on your desktop. No sign-up, no ads, no tracking.', root: '', body: home, hero }));

  const about = `<h1>About SolversBoard Open</h1>
<p>SolversBoard Open is an open-source collection of small, practical apps that solve everyday problems. The goal is 1,000+ apps, all free to use, with public source code.</p>
<h2>Our promises</h2><ul><li>No registration, ads, usage limits or subscriptions.</li><li>Private by default: your files are processed on your device.</li><li>Works offline wherever possible.</li><li>No AI: every app is plain, functional software that does its job by itself.</li><li>Plain, lightweight code you can read, change and share (MIT licence).</li></ul>
<h2>Keep your work safe</h2><p>Because nothing is sent to us, your saved work is only in your browser. <a href="/a/backup-and-move/">Backup and Move</a> saves the data of all apps in one file and brings it back on another device.</p>
<h2>Take part</h2><p><a href="${REPO}/issues/new?template=app-request.yml">Request an app</a> · <a href="${REPO}/blob/main/CONTRIBUTING.md">Contribute</a> · <a href="${REPO}">Source on GitHub</a></p>
<div class="card"><img src="../icons/solversboard-wordmark.webp" alt="SolversBoard" width="156" height="48"><p style="margin-bottom:0">SolversBoard Open shares a brand and a mission with <a href="${MAIN}">SolversBoard</a>, an AI whiteboard and tutor for students, families and schools. They run on separate, independent infrastructure: nothing here depends on, or sends data to, the main product. <a href="${MAIN}">Visit SolversBoard ↗</a></p></div>`;
  mkdirSync(join(DIST, 'about'), { recursive: true });
  writeFileSync(join(DIST, 'about', 'index.html'), shell({ title: 'About · SolversBoard Open', desc: 'About SolversBoard Open', root: '../', body: about }));

  // Offline-capable directory
  const swFiles = ['./', 'index.html', 'site.css', 'site.js', 'index.json', 'icons/solversboard-wordmark.webp'];
  writeFileSync(join(DIST, 'sw.js'), `const C='sb-open-site-${Date.now()}';const F=${JSON.stringify(swFiles)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('sb-open-site-')).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request)));});`);
  writeFileSync(join(DIST, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  return { built, planned };
}

if (import.meta.url === `file://${process.argv[1]}`) console.log('site built:', build());
