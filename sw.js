const CACHE = 'listobook-shell-v11';
const FONT_CACHE = 'listobook-fonts-v1';
const SHELL = [
  './',
  './index.html',
  './start.html',
  './css/app.css',
  './css/start.css',
  './js/app.js',
  './js/start.js',
  './js/domain.js',
  './js/plans.js',
  './js/messages.js',
  './js/insights.js',
  './js/manage.js',
  './js/i18n.js',
  './js/presets.js',
  './js/media-db.js',
  './widget.js',
  './manifest.webmanifest',
  './icon.svg',
  './logo.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];
const NET_TIMEOUT_MS = 3000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req, { cache: 'no-cache' }).then(
      res => { clearTimeout(timer); resolve(res); },
      err => { clearTimeout(timer); reject(err); }
    );
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONT_CACHE).then(cache =>
        cache.match(req).then(hit => {
          const net = fetch(req).then(res => {
            if (res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          }).catch(() => hit);
          return hit || net;
        })
      )
    );
    return;
  }

  if (
    url.origin !== location.origin ||
    url.pathname.includes('/api/') ||
    url.pathname.endsWith('/admin.html') ||
    url.pathname.endsWith('/admin.css') ||
    url.pathname.endsWith('/admin.js') ||
    url.pathname.endsWith('/admin-domain.js') ||
    url.pathname.endsWith('/analytics.js') ||
    url.searchParams.has('manage')
  ) return;

  e.respondWith(
    fetchWithTimeout(req, NET_TIMEOUT_MS)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(m => m || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
      )
  );
});
