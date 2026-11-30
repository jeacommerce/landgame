/* 땅거지 부자되기 4D: 인생역전 — 서비스워커
   최소 구성: 설치 시 핵심 파일 캐시, 활성화 즉시 제어(skipWaiting/clients.claim),
   탐색 요청은 네트워크 우선(실패 시 캐시), 정적 파일은 캐시 우선 + 백그라운드 갱신. */
const CACHE = 'landgame-v3';
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './og-image.png',
  './favicon.ico'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  // 외부 CDN(three.js, tailwind, 폰트)은 브라우저 기본 동작에 맡깁니다.
  if (url.origin !== self.location.origin) return;

  // 페이지 이동: 네트워크 우선 → 실패하면 캐시된 index.html
  // 땅거지 4D 본체(/landgame/ 또는 /landgame/index.html)를 열 때만 오프라인용
  // index.html 캐시를 갱신한다. /menu-game/, /claw-game/ 방문으로 덮어써지지 않게 함.
  if (req.mode === 'navigate') {
    const isAppShell =
      url.pathname === '/landgame/' || url.pathname === '/landgame/index.html';
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (isAppShell && res && res.ok) {
            const cache = await caches.open(CACHE);
            await cache.put('./index.html', res.clone());
          }
          return res;
        } catch (e) {
          const cache = await caches.open(CACHE);
          return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
        }
      })()
    );
    return;
  }

  // 정적 파일: 캐시 우선, 백그라운드에서 갱신(stale-while-revalidate)
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      const res = await network;
      return res || Response.error();
    })()
  );
});
