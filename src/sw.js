// Offline support: the app shell, fonts and Juz Amma are cached on install; any other story (and each section's data file) is cached the first time it is opened.
// Audio is streamed from the network (browsers request it in ranges).
const CACHE = 'qisas-__VERSION__';
const PRECACHE = "__PRECACHE__";

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('qisas-') && !k.startsWith('qisas-en-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Audio streams from the network; the extra explanations (api/) are always fetched fresh, the app keeps its own copy.
  if (url.origin !== location.origin || url.pathname.includes('/audio/') || url.pathname.includes('/api/')) return;
  // The Arabic worker's scope ("/") also covers the language editions (/en/, /id/...): leave those to their own worker
  // (or the network), so an English page is never kept as the Arabic shell and the other way round.
  if (!/^qisas-[a-z]{2}-/.test(CACHE) && /^\/[a-z]{2}(\/|$)/.test(url.pathname)) return;
  // The design proposals page (/themes) is not part of the app: never keep it as the app's offline shell.
  if (/^\/themes(\.html|\/)?$/.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    // Network first so a new version shows up, cached shell when offline.
    // A story's own address (/s/<slug>, or /kids) is served with that place's title and first lines in the page, so it
    // is not kept as the app's page; offline, the kept app opens on that place instead.
    // classic.html (the app as it was before, for what still opens from it) keeps a copy of its own.
    const classic = /\/classic\.html$/.test(url.pathname), page = classic ? './classic.html' : './';
    const own = /\/(?:s\/([a-z0-9-]+)|(kids))\/?$/.exec(url.pathname);
    e.respondWith(fetch(req).then(r => {
      if (r.ok && !own) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(page, copy)); } return r;
    }).catch(() => own ? Response.redirect(new URL('./', self.registration.scope).href + url.search + '#' + (own[1] || own[2])) : caches.match(page)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    // (app.<version>.js/.css: a page fetched by an older worker still finds its script offline)
    if (r.ok && (/\/app\.[0-9a-f]+\.(js|css)$/.test(url.pathname) || /\/(stories|tadabbur|prophets|quran|words|lataif|extra|saheeh|illustrations|covers|pictures|kids|mushaf|front)\//.test(url.pathname) || /\/wonders\.json$/.test(url.pathname))) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});

// رحلة ختمة: a tap on its reminder opens the app on the planner.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '#khatma', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { c.navigate ? c.navigate(url).catch(() => {}) : 0; return c.focus(); }
    return clients.openWindow(url);
  }));
});
