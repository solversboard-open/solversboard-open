(async function () {
  const $ = id => document.getElementById(id);
  const root = document.body.dataset.root || '';
  let data;
  try { data = await (await fetch(root + 'index.json')).json(); } catch { $('results').textContent = 'Could not load the app list.'; return; }
  const q = $('q'), cat = $('cat'), grid = $('results'), count = $('count');
  const cats = data.categories;
  cat.innerHTML = '<option value="">All categories</option>' + Object.entries(cats).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render() {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const list = data.apps.filter(a => (!cat.value || a.category === cat.value) &&
      terms.every(t => (a.name + ' ' + a.tagline + ' ' + (a.description || '') + ' ' + (a.tags || []).join(' ') + ' ' + cats[a.category]).toLowerCase().includes(t)));
    list.sort((a, b) => (a.planned - b.planned) || a.name.localeCompare(b.name));
    count.textContent = list.length + (list.length === 1 ? ' app' : ' apps');
    grid.innerHTML = list.length ? list.map(a => `
      <a class="card app ${a.planned ? 'planned' : ''}" ${a.planned ? '' : `href="${root}a/${a.slug}/"`}>
        <span class="cat">${esc(cats[a.category])}</span>
        <h3>${esc(a.name)}</h3><p>${esc(a.tagline)}</p>
        <span class="badges">${a.planned ? '<b class="b soon">Coming soon</b>' : `<b class="b ${a.status}">${a.status}</b>${a.offline ? '<b class="b">offline</b>' : ''}`}</span>
      </a>`).join('') : '<p class="muted">No apps match. <a href="https://github.com/solversboard-open/solversboard-open/issues/new?template=app-request.yml">Request one</a>.</p>';
  }
  q.addEventListener('input', render); cat.addEventListener('change', render);
  const p = new URLSearchParams(location.search); if (p.get('q')) q.value = p.get('q'); if (p.get('c') && cats[p.get('c')]) cat.value = p.get('c');
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(root + 'sw.js').catch(() => {});
})();
