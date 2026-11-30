const CACHE_NAME = "orbita-pwa-v14";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./assets/icon.png",
  "./assets/SpaceAgeCyrillic.ttf",
  "./assets/earth_textures.js",
  "./data/catalog.js",
  "./js/propagator.js",
  "./js/tle_sync.js",
  "./js/space_audio.js",
  "./js/spacecraft_models.js",
  "./js/observer_sky_comm.js",
  "./js/filter_dossiers.js",
  "./js/i18n.js",
  "./js/webgl_engine.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;
  if (
    url.includes("celestrak.org") ||
    url.includes("unpkg.com") ||
    url.includes("fonts.googleapis.com") ||
    url.includes("fonts.gstatic.com") ||
    url.includes("open-meteo.com") ||
    url.includes("openstreetmap.org")
  ) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
