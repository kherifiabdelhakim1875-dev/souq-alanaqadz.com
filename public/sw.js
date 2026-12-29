const CACHE_VERSION = 'dz-souq-alanaqa-v3';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const API_CACHE = `${CACHE_VERSION}-api`;

const APP_SHELL_URLS = ['/', '/index.html', '/manifest.json', '/icon.svg'];

const PRIVATE_OR_PRIVILEGED_API_PREFIXES = [
  '/api/finance/',
  '/api/treasury/',
  '/api/security/',
  '/api/owner/',
  '/api/platform-keys/',
  '/api/v1/',
  '/api/baridimob/',
  '/api/auth/',
  '/api/withdraw',
];

function isPrivateOrNoStoreApiPath(pathname) {
  return PRIVATE_OR_PRIVILEGED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(CACHE_VERSION))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isViteInternalPath(pathname) {
  return (
    pathname.startsWith('/@vite') ||
    pathname.startsWith('/@react-refresh') ||
    pathname.startsWith('/@id/') ||
    pathname.startsWith('/@fs/') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/node_modules/') ||
    pathname.startsWith('/ws/') ||
    /\.(?:tsx?|jsx?|mjs|map)$/i.test(pathname)
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (!request || request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (isViteInternalPath(url.pathname)) return;

  // Navigation requests: NetworkFirst with cached /index.html fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put('/index.html', clone)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match('/index.html');
          if (cached) return cached;
          return new Response(
            '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>الأناقة (Alanaqa) (وضع الاستمرارية)</title><body style="font-family:sans-serif;padding:2rem;text-align:center;background:#0c0a09;color:#fafaf9"><h1>الأناقة (Alanaqa)</h1><p>جاري العمل في وضع الاستمرارية دون تغطية بيانات؛ أعد فتح التطبيق عند عودة الشبكة للمزامنة.</p></body></html>',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        })
    );
    return;
  }

  // Private / Financial / Keyed API GET requests: strict Network-Only (Law 18-07 privacy boundary)
  if (url.pathname.startsWith('/api/') && isPrivateOrNoStoreApiPath(url.pathname)) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            JSON.stringify({
              success: false,
              offlineFallback: true,
              privacyGuarded: true,
              error: 'المسار المحمي يتطلب اتصالاً مباشراً بالخادم ولا يُخزن محلياً حفاظاً على الخصوصية (القانون 18-07).',
            }),
            {
              status: 503,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
              },
            }
          )
      )
    );
    return;
  }

  // Public Catalog / Audit API GET requests: NetworkFirst with Cache-Control: no-store respect
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(API_CACHE);
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 5000);
          const networkRes = await fetch(request, { signal: controller.signal });
          clearTimeout(timer);
          const cacheCtrl = (networkRes.headers.get('Cache-Control') || '').toLowerCase();
          if (networkRes && networkRes.ok && !cacheCtrl.includes('no-store') && !cacheCtrl.includes('private')) {
            cache.put(request, networkRes.clone()).catch(() => {});
          }
          return networkRes;
        } catch {
          const cached = await cache.match(request);
          if (cached) {
            const headers = new Headers(cached.headers);
            headers.set('X-Offline-Cache', 'true');
            const body = await cached.blob();
            return new Response(body, { status: cached.status, statusText: cached.statusText, headers });
          }
          return new Response(
            JSON.stringify({
              success: false,
              offlineFallback: true,
              error: 'تعذر الاتصال بالخادم حالياً مع عدم وجود بيانات مخبأة لهذا المسار.',
            }),
            { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Offline-Cache': 'synthetic' } }
          );
        }
      })()
    );
    return;
  }

  // Static images/assets/fonts: StaleWhileRevalidate
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/src/assets/') ||
    /\.(?:png|jpg|jpeg|webp|svg|css|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
  }
});
