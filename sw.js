/* 디알레고 대시보드 서비스워커 (2026-12-03)
   목적: 홈 화면 앱 아이콘으로 열 때 앱처럼(standalone) 뜨고, 화면은 항상 최신으로 받아 온다.
   전략: 네트워크 우선. 성공한 화면(HTML)만 캐시에 남겨 두었다가 오프라인일 때만 쓴다. */
var CACHE = 'dialego-dashboard-v1';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                 // 쓰기 요청은 건드리지 않는다
  if (new URL(req.url).origin !== self.location.origin) return;   // 다른 사이트는 그대로

  e.respondWith(
    fetch(req, { cache: 'no-store' }).then(function (res) {
      if (res && res.ok && req.mode === 'navigate') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || Response.error();             // 오프라인 + 캐시 없음
      });
    })
  );
});
