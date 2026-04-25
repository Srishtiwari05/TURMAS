const CACHE_NAME = 'turmas-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/signup.html',
  '/admin-dashboard.html',
  '/affiliate-dashboard.html',
  '/operator-dashboard.html',
  '/css/style.css',
  '/js/utils.js',
  '/js/auth.js',
  '/js/admin.js',
  '/js/affiliate.js',
  '/js/operator.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  // Only intercept GET requests
  if (event.request.method !== 'GET') return;
  
  // For API calls, try network first, then cache
  if (event.request.url.includes('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
  } else {
    // For static assets, try cache first, then network
    event.respondWith(
      caches.match(event.request).then(response => {
        return response || fetch(event.request);
      })
    );
  }
});
