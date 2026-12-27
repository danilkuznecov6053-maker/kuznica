/* Кузнечная артель — офлайн-кэш.
   Стратегия: stale-while-revalidate. Первый загрузка качает всё, дальше игра
   стартует мгновенно и офлайн, а обновлённые файлы подтягиваются в фоне.
   Ключ кармана меняем вместе с версией сборки, чтобы игроков не держало на старом кэше. */
const CACHE = 'artel-web-1.2.2';
const CORE = ['./', './index.html', './manifest.json', './icon.png', './apple-touch-icon.png', './ios-manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(CORE.map((r) => c.add(new Request(r, { cache: 'reload' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    self.clients.claim();
  })());
});

// В этом репозитории рядом лежат старые попытки мобильных сборок (/mobile-1/, /mobile-2/).
// Worker стоит в корне, поэтому явно их не трогаем — иначе кэш игры начал быserve-ить и их.
const FOREIGN = ['/mobile-1/', '/mobile-2/'];

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (FOREIGN.some((p) => new URL(req.url).pathname.includes(p))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const refresh = fetch(req)
      .then((res) => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      })
      .catch(() => null);
    if (hit) {
      e.waitUntil(refresh);
      return hit;
    }
    const net = await refresh;
    if (net) return net;
    if (req.mode === 'navigate') {
      const page = await cache.match('./index.html');
      if (page) return page;
    }
    return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  })());
});
