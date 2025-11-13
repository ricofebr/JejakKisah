const CACHE_NAME = 'jejakKisah-v1';
const RUNTIME_CACHE = 'jejakKisah-runtime-v1';
const IMAGE_CACHE = 'jejakKisah-images-v1';
const urlsToCache = [
  '/',
  '/index.html',
];

// Install event - Cache app shell
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing Service Worker...', event);
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching app shell');
        // Cache files satu per satu, skip jika gagal untuk menghindari install failure
        return Promise.allSettled(
          urlsToCache.map(url => 
            cache.add(url).catch(err => {
              console.warn(`[Service Worker] Failed to cache ${url}:`, err);
            })
          )
        );
      })
      .then(() => {
        console.log('[Service Worker] Install complete');
      })
      .catch((error) => {
        console.error('[Service Worker] Install failed:', error);
      })
  );
  
  self.skipWaiting();
});

// Activate event - Clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating Service Worker...', event);
  
  const currentCaches = [CACHE_NAME, RUNTIME_CACHE, IMAGE_CACHE];
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (!currentCaches.includes(cacheName)) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  return self.clients.claim();
});

// Push event - Handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push notification received:', event);

  let notificationData = {
    title: 'JejakKisah - Cerita Baru! ',
    options: {
      body: 'Seseorang baru saja membagikan cerita menarik',
      icon: '/images/icons/icon-192x192.png',
      badge: '/images/icons/icon-96x96.png',
      vibrate: [200, 100, 200, 100, 200],
      tag: 'new-story',
      requireInteraction: false,
      data: {
        url: '/',
      },
      actions: [
        {
          action: 'open',
          title: 'Lihat Sekarang',
          icon: '/images/icons/icon-96x96.png'
        },
        {
          action: 'close',
          title: 'Tutup',
        },
      ],
    },
  };

  // Parse data dari push event
  if (event.data) {
    try {
      const data = event.data.json();
      console.log('[Service Worker] Push data received:', data);

      // Extract story information
      const creatorName = data.createdBy || data.creator || data.username || data.name || 'Seseorang';
      const storyDescription = data.description || data.body || 'Baru saja membagikan cerita menarik';
      const storyId = data.id || data.storyId;
      const photoUrl = data.photoUrl || data.photo;
      
      // Extract location data
      const latitude = data.lat || data.latitude;
      const longitude = data.lon || data.lng || data.longitude;
      const hasLocation = latitude && longitude;

      // Build notification body dengan deskripsi dan lokasi
      let notificationBody = storyDescription.length > 100 
        ? `${storyDescription.substring(0, 100)}...` 
        : storyDescription;
      
      // Tambahkan info lokasi jika ada
      if (hasLocation) {
        const locationEmoji = '📍';
        const locationInfo = `\n${locationEmoji} Lokasi: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        notificationBody += locationInfo;
      }

      notificationData = {
        title: `✨ ${creatorName} membagikan cerita baru!`,
        options: {
          body: notificationBody,
          icon: photoUrl || '/images/icons/icon-192x192.png',
          badge: '/images/icons/icon-96x96.png',
          image: photoUrl, // Large image preview dari foto story
          vibrate: [200, 100, 200, 100, 200],
          tag: storyId ? `story-${storyId}` : 'new-story',
          requireInteraction: true, // Keep notification visible until user interacts
          timestamp: Date.now(),
          data: {
            url: storyId ? `/#/detail/${storyId}` : '/#/',
            storyId: storyId,
            creatorName: creatorName,
            description: storyDescription,
            lat: latitude,
            lon: longitude,
            hasLocation: hasLocation,
          },
          actions: [
            {
              action: 'open',
              title: hasLocation ? '📍 Lihat Lokasi' : ' Baca Cerita',
              icon: '/images/icons/icon-96x96.png'
            },
            {
              action: 'close',
              title: ' Tutup',
            },
          ],
        },
      };
    } catch (error) {
      console.error('[Service Worker] Error parsing push data:', error);
    }
  }

  // Tampilkan notifikasi
  event.waitUntil(
    self.registration.showNotification(notificationData.title, notificationData.options)
  );
});

// Notification click event - Handle user clicking on notification
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked:', event);
  console.log('[Service Worker] Action:', event.action);
  console.log('[Service Worker] Notification data:', event.notification.data);

  const notification = event.notification;
  const action = event.action;

  // Close notification
  notification.close();

  if (action === 'close') {
    // User clicked close button
    console.log('[Service Worker] User closed the notification');
    return;
  }

  // User clicked on notification body or "open" action
  const urlToOpen = notification.data?.url || '/#/';
  const fullUrl = new URL(urlToOpen, self.location.origin).href;
  
  console.log('[Service Worker] Opening URL:', fullUrl);
  
  event.waitUntil(
    clients.matchAll({ 
      type: 'window', 
      includeUncontrolled: true 
    }).then((clientList) => {
      // Check if there's already a window open with our app
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        const clientUrl = new URL(client.url);
        const targetUrl = new URL(fullUrl);
        
        // If same origin, focus and navigate
        if (clientUrl.origin === targetUrl.origin && 'focus' in client) {
          console.log('[Service Worker] Focusing existing window and navigating');
          client.focus();
          if ('navigate' in client) {
            return client.navigate(fullUrl);
          }
          return client;
        }
      }
      
      // If no window is open, open a new one
      if (clients.openWindow) {
        console.log('[Service Worker] Opening new window');
        return clients.openWindow(fullUrl);
      }
    })
  );
});

// Fetch event - Implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  
  // Skip chrome-extension and other non-http requests
  if (!request.url.startsWith('http')) {
    return;
  }

  const url = new URL(request.url);

  // Strategy 1: Network First for static assets (CSS, JS, fonts)
  if (request.destination === 'style' || 
      request.destination === 'script' || 
      request.destination === 'font') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful responses
          if (response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => {
          // Fallback to cache if network fails
          return caches.match(request);
        })
    );
    return;
  }

  // Strategy 2: Cache First for images
  if (request.destination === 'image') {
    event.respondWith(
      caches.match(request).then((response) => {
        return response || fetch(request).then((fetchResponse) => {
          if (fetchResponse.status === 200) {
            const responseToCache = fetchResponse.clone();
            caches.open(IMAGE_CACHE).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return fetchResponse;
        }).catch(() => {
          // Return nothing if offline and not cached
          return new Response('', { status: 404 });
        });
      })
    );
    return;
  }

  if (url.origin === 'https://story-api.dicoding.dev') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Clone response karena response hanya bisa digunakan sekali
          const responseToCache = response.clone();
          
          // ✅ Cache GET requests yang sukses (stories, detail, dll)
          if (request.method === 'GET' && response.status === 200) {
            caches.open(RUNTIME_CACHE).then((cache) => {
              cache.put(request, responseToCache);
              console.log('[Service Worker] ✅ Cached API response:', request.url);
            });
          }
          
          return response;
        })
        .catch(() => {
          return caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
              console.log('[Service Worker] 📦 Returning cached API data (OFFLINE MODE)');
              console.log('[Service Worker] URL:', request.url);
              return cachedResponse;
            }
            
            console.warn('[Service Worker] ❌ No cache found for:', request.url);
            return new Response(
              JSON.stringify({ 
                error: false, 
                message: 'Data ditampilkan dari cache. Koneksi internet tidak tersedia.',
                listStory: [] 
              }),
              {
                headers: { 'Content-Type': 'application/json' },
                status: 200 
              }
            );
          });
        })
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(request).then((response) => {
            return response || caches.match('/index.html') || caches.match('/');
          });
        })
    );
    return;
  }

  event.respondWith(fetch(request));
});
