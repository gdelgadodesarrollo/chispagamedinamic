// Deja el juego guardado en el aparato: con red trae siempre la última versión y sin red abre la guardada.
const CAJA = 'refugio-1', PIEZAS = ['./', 'manifest.webmanifest', 'iconos/icono-192.png', 'iconos/icono-512.png'], PACIENCIA = 6000;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CAJA).then((c) => c.addAll(PIEZAS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((L) => Promise.all(L.filter((k) => k.startsWith('refugio-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  const clave = e.request.mode === 'navigate' ? './' : e.request;
  const red = fetch(e.request, { cache: 'no-cache' }).then(async (r) => { if (r.ok) await (await caches.open(CAJA)).put(clave, r.clone()); return r; });
  e.waitUntil(red.catch(() => {}));
  // si la red tarda demasiado, se abre lo guardado y lo nuevo queda para la próxima vez
  e.respondWith(new Promise((da, falla) => { let listo = false; const fin = (r) => { if (!listo && r) { listo = true; da(r); } }, guardado = () => caches.match(clave); const reloj = setTimeout(() => guardado().then(fin), PACIENCIA); red.then((r) => { clearTimeout(reloj); fin(r); }, async (err) => { clearTimeout(reloj); const r = await guardado(); if (r) fin(r); else if (!listo) falla(err); }); }));
});
