/**
 * Sree Fashions - Service Worker (PWA)
 */

const CACHE_NAME = 'sree-fashions-v1';
const STATIC_CACHE = 'sree-fashions-static-v1';
const DYNAMIC_CACHE = 'sree-fashions-dynamic-v1';

// Files to cache immediately
const STATIC_FILES = [
    '/',
    '/shop/',
    '/static/css/main.css',
    '/static/css/components.css',
    '/static/js/config.js',
    '/static/js/api.js',
    '/static/js/auth.js',
    '/static/js/cart.js',
    '/static/js/main.js',
    '/static/images/product-placeholder.png',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
    'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap',
];

// ==================== INSTALL ====================
self.addEventListener('install', event => {
    console.log('[SW] Installing Service Worker...');
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => {
                console.log('[SW] Caching static files');
                return cache.addAll(STATIC_FILES.map(url => {
                    return new Request(url, { mode: 'no-cors' });
                }));
            })
            .then(() => self.skipWaiting())
            .catch(err => console.log('[SW] Cache failed:', err))
    );
});

// ==================== ACTIVATE ====================
self.addEventListener('activate', event => {
    console.log('[SW] Activating Service Worker...');
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key => key !== STATIC_CACHE && key !== DYNAMIC_CACHE)
                    .map(key => {
                        console.log('[SW] Deleting old cache:', key);
                        return caches.delete(key);
                    })
            );
        }).then(() => self.clients.claim())
    );
});

// ==================== FETCH ====================
self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') return;

    // Skip API requests - always fetch from network
    if (url.pathname.startsWith('/api/')) {
        event.respondWith(
            fetch(request)
                .catch(() => new Response(
                    JSON.stringify({ success: false, message: 'Offline' }),
                    { headers: { 'Content-Type': 'application/json' } }
                ))
        );
        return;
    }

    // Skip admin panel
    if (url.pathname.startsWith('/admin')) return;

    // Cache-first for static files
    if (
        request.url.includes('/static/') ||
        request.url.includes('cdn.jsdelivr.net') ||
        request.url.includes('fonts.googleapis.com') ||
        request.url.includes('fonts.gstatic.com')
    ) {
        event.respondWith(
            caches.match(request)
                .then(cached => cached || fetch(request)
                    .then(response => {
                        const clone = response.clone();
                        caches.open(STATIC_CACHE).then(cache => cache.put(request, clone));
                        return response;
                    })
                )
                .catch(() => caches.match('/static/images/product-placeholder.png'))
        );
        return;
    }

    // Network-first for pages
    event.respondWith(
        fetch(request)
            .then(response => {
                const clone = response.clone();
                caches.open(DYNAMIC_CACHE)
                    .then(cache => cache.put(request, clone));
                return response;
            })
            .catch(() => caches.match(request)
                .then(cached => cached || caches.match('/'))
            )
    );
});

// ==================== PUSH NOTIFICATIONS ====================
self.addEventListener('push', event => {
    if (!event.data) return;

    const data = event.data.json();
    const options = {
        body: data.body || 'New notification from Sree Fashions',
        icon: '/static/images/icon-192.png',
        badge: '/static/images/icon-192.png',
        vibrate: [100, 50, 100],
        data: { url: data.url || '/' },
        actions: [
            { action: 'view', title: 'View' },
            { action: 'dismiss', title: 'Dismiss' },
        ]
    };

    event.waitUntil(
        self.registration.showNotification(
            data.title || 'Sree Fashions',
            options
        )
    );
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    if (event.action === 'view' || !event.action) {
        event.waitUntil(
            clients.openWindow(event.notification.data.url || '/')
        );
    }
});