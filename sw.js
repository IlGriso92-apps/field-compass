// Opens from the saved copy at once, then refreshes that copy when online.
// Network requests skip the browser's own cache so updates are never stale.
const CACHE = 'field-compass-v5';
const FILES = ['./', 'index.html', 'themes.css', 'themes.js', 'fell.woff2', 'pirata.woff2', 'caslon.woff2', 'app.webmanifest', 'compass-192.png', 'compass-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('field-compass-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const saved = () => caches.open(CACHE).then(c => c.match(e.request, {ignoreSearch: true}));
  const fresh = fetch(e.request.url, {cache: 'no-cache'}).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  // App settings (colours, icon) come from the network first.
  if (url.pathname.endsWith('.webmanifest')) e.respondWith(fresh.catch(saved));
  else e.respondWith(saved().then(hit => hit || fresh));
});
