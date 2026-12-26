(async function () {
  const $ = id => document.getElementById(id);
  const root = document.body.dataset.root || '';
  let data;
  try { data = await (await fetch(root + 'index.json')).json(); } catch { $('results').textContent = 'Could not load the app list.'; return; }
  const q = $('q'), cat = $('cat'), grid = $('results'), count = $('count');
  const cats = data.categories;
  cat.innerHTML = '<option value="">All categories</option>' + Object.entries(cats).filter(([k]) => data.apps.some(a => a.category === k)).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render() {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const list = data.apps.filter(a => (!cat.value || a.category === cat.value) &&
      terms.every(t => (a.name + ' ' + a.tagline + ' ' + (a.description || '') + ' ' + (a.tags || []).join(' ') + ' ' + cats[a.category]).toLowerCase().includes(t)));
    const inside = terms.length ? (data.tools || []).filter(a => (!cat.value || a.category === cat.value) && terms.every(t => (a.name + ' ' + a.tagline + ' ' + a.description).toLowerCase().includes(t))) : [];
    list.sort((a, b) => (a.planned - b.planned) || a.name.localeCompare(b.name));
    count.textContent = list.length + (list.length === 1 ? ' app' : ' apps');
    const built = list.filter(a => !a.planned), next = list.filter(a => a.planned);
    const section = (title, cls, items, card) => items.length ? `<section><h2>${title}</h2><div class="${cls}">${items.map(card).join('')}</div></section>` : '';
    grid.innerHTML = list.length || inside.length ? section('Ready to use', 'grid', built, a => `
      <article class="card app"><span class="tile">${a.icon}</span>
        <h3><a class="cover" href="${root}a/${a.slug}/">${esc(a.name)}</a></h3><p>${esc(a.tagline)}</p>
        <div class="foot"><a class="sb-btn" href="${root}launch/${a.slug}/" aria-label="Open ${esc(a.name)}">Open app</a>
        <span class="badges"><b class="b ${a.status}">${a.status}</b>${a.offline ? '<b class="b">works offline</b>' : ''}</span></div>
      </article>`) + section('Tools inside these apps', 'grid', inside, a => `
      <article class="card app"><span class="tile">${a.icon}</span>
        <h3><a class="cover" href="${root}a/${a.slug}/">${esc(a.name)}</a></h3><p>${esc(a.tagline)}</p>
        <div class="foot"><a class="sb-btn" href="${root}launch/${a.open}" aria-label="Open ${esc(a.name)}">Open tool</a><span class="badges"><b class="b">in ${esc(a.appName)}</b></span></div>
      </article>`) + section('Coming next', 'nextlist', next, a => `
      <article class="planned"><span class="tile">${a.icon}</span><div><h3>${esc(a.name)}</h3><p>${esc(a.tagline)}</p></div></article>`)
      : '<p class="muted">No apps match. <a href="https://github.com/solversboard-open/solversboard-open/issues/new?template=app-request.yml">Request one</a>.</p>';
  }
  q.addEventListener('input', render); cat.addEventListener('change', render);
  const p = new URLSearchParams(location.search); if (p.get('q')) q.value = p.get('q'); if (p.get('c') && cats[p.get('c')]) cat.value = p.get('c');
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(root + 'sw.js').catch(() => {});
})();
