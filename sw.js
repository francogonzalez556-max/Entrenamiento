/* Service worker: la app funciona sin internet.
   Con conexión siempre busca la versión más nueva (red primero);
   sin conexión usa la copia guardada. Al publicar cambios, sube VERSION. */
const VERSION = 'entreno-v48';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './css/tema.css', './fonts/anton-latin.woff2', './fonts/inter-latin.woff2',
  './js/data.js', './js/plan.js', './js/ejercicios_extra.js', './js/volumen.js', './js/foods.js', './js/comida_rapida.js', './js/marcas.js', './js/salud.js', './js/ficha.js', './js/motivacion.js', './js/celebra.js', './js/deportes.js', './js/gps.js', './js/anim.js', './js/anim3d.js', './js/anim_extra.js', './js/app.js', './js/semana.js', './js/menu.js', './js/tandas.js', './js/extras.js', './js/vacaciones.js', './js/excel.js', './js/vendor/barcode-detector.js', './js/vendor/zxing_reader.wasm',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' evita guardar archivos viejos desde la caché del navegador
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
  );
});
