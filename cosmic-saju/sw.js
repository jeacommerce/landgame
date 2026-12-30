/*
 * 우주 기운 충전소 (Cosmic Energy & Saju) — 전용 서비스 워커
 * 범위: /landgame/cosmic-saju/ 하위 요청만 다룹니다.
 * 루트(/landgame/sw.js)나 다른 게임의 캐시는 읽지도, 지우지도 않습니다.
 */
const SCOPE_PATH = '/landgame/cosmic-saju/';
const CACHE_PREFIX = 'cosmic-saju-';
const CACHE_NAME = CACHE_PREFIX + 'v23';

const PRECACHE_URLS = [
  SCOPE_PATH,
  SCOPE_PATH + 'index.html',
  SCOPE_PATH + 'manifest.json',
  SCOPE_PATH + 'privacy.html',
  SCOPE_PATH + 'terms.html',
  SCOPE_PATH + 'icon-192.png',
  SCOPE_PATH + 'icon-512.png',
  SCOPE_PATH + 'galaxy.jpg',
  SCOPE_PATH + 'charm-wood.jpg',
  SCOPE_PATH + 'charm-fire.jpg',
  SCOPE_PATH + 'charm-earth.jpg',
  SCOPE_PATH + 'charm-metal.jpg',
  SCOPE_PATH + 'charm-water.jpg',
  SCOPE_PATH + 'og-image.jpg',
  SCOPE_PATH + 'assets/funnel.css',
  SCOPE_PATH + 'assets/funnel.js?v=23',
  SCOPE_PATH + 'assets/char-master.jpg',
  SCOPE_PATH + 'assets/tarot-back.jpg',
  SCOPE_PATH + 'assets/ornament-gold.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // 자기 접두사(cosmic-saju-)로 시작하는, 현재 버전이 아닌 캐시만 정리합니다.
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // GET 요청만 다룹니다.
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }

  // 다른 출처(CDN·폰트·아이콘 라이브러리 등)는 가로채지 않습니다.
  if (url.origin !== self.location.origin) return;

  // 이 앱 폴더 밖(/landgame/, /landgame/claw-game/ 등)의 요청은 절대 건드리지 않습니다.
  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  // 페이지 이동은 네트워크 우선, 오프라인이면 캐시된 index.html로 응답합니다.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(SCOPE_PATH + 'index.html', fresh.clone());
          }
          return fresh;
        } catch (e) {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(request)) ||
            (await cache.match(SCOPE_PATH + 'index.html')) ||
            (await cache.match(SCOPE_PATH)) ||
            Response.error()
          );
        }
      })()
    );
    return;
  }

  // 그 밖의 정적 자원은 캐시 우선 + 백그라운드 갱신입니다.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // index.html이 부르는 버전 쿼리(?v=23)와 프리캐시 키를 먼저 맞추고,
      // 쿼리가 다른 요청도 같은 오프라인 캐시 안에서 찾을 수 있게 ignoreSearch로 한 번 더 확인합니다.
      const cached = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => null);

      return cached || (await network) || Response.error();
    })()
  );
});
