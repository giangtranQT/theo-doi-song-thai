// Mạng trước, mất mạng thì dùng bản đã lưu: luôn có bản mới khi online, vẫn mở được khi offline.
const CACHE = 'songthai-v12';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'core.js', 'store.js', 'growth.js', 'fetusart.js', 'content.js', 'photos.js', 'firebase-config.js', 'vendor/firebase.js', 'manifest.webmanifest', 'icons/icon-180.png', 'moi/', 'moi/index.html', 'moi/app.js', 'moi/styles.css', 'moi/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
