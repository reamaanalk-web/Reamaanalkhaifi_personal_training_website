// Makes the app open instantly and work without signal.
// Shows the saved copy straight away and quietly downloads the latest version in the background,
// so an update appears the next time the app is opened. Database requests (Supabase) are never cached.
const CACHE = 'rt-app-v106';
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const SHELL = ['./', 'index.html', 'style.css', 'app.js?v=71', 'body.js?v=1', 'api.js?v=30', 'strings.js?v=46', 'library.js', 'config.js',
  'manifest.webmanifest', 'icons/favicon.svg', 'icons/icon-192.png', SUPABASE_JS];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const sameOrigin = url.origin === location.origin;
  const staticCdn = /^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname);
  if (!sameOrigin && !staticCdn) return; // e.g. Supabase: always live
  e.respondWith(caches.open(CACHE).then(async cache => {
    const key = req.mode === 'navigate' ? './' : req;
    const saved = await cache.match(key);
    const fresh = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (saved) { e.waitUntil(fresh); return saved; }       // instant: saved copy now, update in the background
    const res = await fresh;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('./')) || Response.error();   // offline: open the saved app
    return Response.error();
  }));
});
