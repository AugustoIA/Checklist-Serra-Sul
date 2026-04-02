const CACHE_NAME = 'serrasul-v4';
const ASSETS = [
    'index.html',
    'css/styles.css',
    'css/premium.css',
    'css/test-mode.css',
    'js/core.js',
    'js/app.js',
    'js/db.js',
    'js/google-sheets.js',
    'js/checklist-data.js',
    'js/os-module.js',
    'js/os-pdf.js',
    'js/pdf-generator.js',
    'js/property-module.js',
    'js/dashboard-module.js',
    'js/signature.js',
    'assets/vale-logo.png',
    'assets/logo.png',
    'assets/icon-192.png',
    'assets/icon-512.png',
    'manifest.json'
];

// Install Event
self.addEventListener('install', event => {
    console.log('[SW v4] Installing...');
    // skipWaiting forces new SW to be active immediately
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW v4] Caching assets');
                return cache.addAll(ASSETS);
            })
    );
});

// Activate Event
self.addEventListener('activate', event => {
    console.log('[SW v4] Activating — claiming clients');
    event.waitUntil(
        Promise.all([
            // Delete old caches
            caches.keys().then(keys => {
                return Promise.all(
                    keys.filter(key => key !== CACHE_NAME)
                        .map(key => {
                            console.log('[SW v4] Deleting old cache:', key);
                            return caches.delete(key);
                        })
                );
            }),
            // Take control of all open tabs immediately
            self.clients.claim()
        ])
    );
});

// Fetch Event - Network First, then Cache fallback
self.addEventListener('fetch', event => {
    // Skip non-GET and external requests
    if (event.request.method !== 'GET') return;
    if (event.request.url.includes('script.google.com') ||
        event.request.url.includes('googleusercontent.com') ||
        event.request.url.includes('google.com') ||
        event.request.url.includes('googleapis.com')) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then(networkResponse => {
                // Update cache with fresh version
                if (networkResponse && networkResponse.status === 200) {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                // Fallback to cache when offline
                return caches.match(event.request).then(cached => {
                    return cached || new Response('Offline - recurso não disponível', { status: 503 });
                });
            })
    );
});
