// Lets Spirit-Bound Duels open without internet. Online, it always checks for a newer version first.
const CACHE = 'pm-duels-v1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  // only tidy up this game's own old copies: other games on the same site keep theirs
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pm-duels-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  const key = r.mode === 'navigate' ? './' : r;
  const fresh = fetch(r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache' }) : r).then(async res => {
    if (res.ok) { const copy = res.clone(); await caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); }
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const slow = new Promise(ok => setTimeout(ok, 5000)); // on a weak signal, use the saved copy
    const res = await Promise.race([fresh.catch(() => null), slow]);
    return res || (await caches.open(CACHE).then(c => c.match(key))) || fresh;
  })());
});
