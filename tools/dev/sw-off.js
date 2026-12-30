// The way back: published as sw.js, this removes every saved copy and then itself. Browsers look for a new sw.js at each visit.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { await caches.delete('blue-hollow-copy'); await self.registration.unregister(); })()));
