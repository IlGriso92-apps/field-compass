// Opens from the saved copy at once, then refreshes that copy when online.
// Network requests skip the browser's own cache so updates are never stale.
const CACHE = 'field-compass-v12';
const FILES = ['./', 'index.html', 'ship.css', 'ship.js', 'north.js', 'geo.js', 'quest.js', 'map.css', 'map.js', 'chart.js', 'ink.js', 'life.js', 'seek.js', 'path.js', 'share.js', 'link.js', 'fondamento.woff2', 'maplibre/maplibre-gl.css', 'maplibre/maplibre-gl.mjs', 'maplibre/maplibre-gl-worker.mjs', 'fell.woff2', 'pirata.woff2', 'caslon.woff2', 'app.webmanifest', 'ship-192.png', 'ship-512.png'];

// Map areas already viewed stay available offline, up to a limit.
const TILES = 'field-compass-tiles', TILE_LIMIT = 3000;
let added = 0;
// Tile addresses contain the map's build date. Leaving it out lets older copies still match.
const tileKey = url => 'https://tiles.openfreemap.org/' + (url.pathname.match(/\d+\/\d+\/\d+\.pbf$/)?.[0] || url.pathname.slice(1));
async function tile(e, url) {
  const box = await caches.open(TILES), key = tileKey(url);
  const net = fetch(e.request).then(async r => {
    if (r.ok) {
      await box.put(key, r.clone());
      if (++added % 100 === 0) { const all = await box.keys(); for (const k of all.slice(0, Math.max(0, all.length - TILE_LIMIT))) await box.delete(k); }
    }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const old = await box.match(key);
  if (!old) return net;
  // With a poor signal, use the saved copy instead of waiting.
  return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(done => setTimeout(done, 2500, old))]);
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('field-compass-') && k !== CACHE && k !== TILES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && url.hostname === 'tiles.openfreemap.org') { e.respondWith(tile(e, url)); return; }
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
