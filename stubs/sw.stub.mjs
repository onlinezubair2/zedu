// Minimal stub service worker. P0.6 replaces this with a Workbox generateSW
// build that precaches the full shell. Kept here so scripts/build-sw.mjs runs.
const CACHE = 'evalbee-v0';
self.addEventListener('install', (event) => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', () => {
  // Offline-first navigation fallback and opaque-runtime caching land in P0.6.
});
