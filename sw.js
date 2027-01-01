// Guarda el juego completo para abrirlo sin internet. Lo genera herramientas/web.mjs.
const C = 'orbo-1.15.1-7c44b4cd', L = ["index.html","manifest.webmanifest","css/style.css","js/account.js","js/art.js","js/audio.js","js/data.js","js/engine.js","js/input.js","js/linea.js","js/net.js","js/render.js","js/rig.js","js/room.js","js/save.js","js/sprites.js","js/stages.js","js/ui.js","fonts/figtree.woff2","fonts/jersey20.woff2","fonts/pixelify.woff2","iconos/180.png","iconos/192.png","iconos/512-borde.png","iconos/512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(L.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('orbo-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
