const CACHE_NAME = "orbita-pwa-v26";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./assets/icon.png",
  "./assets/textures/earth_day_8k.jpg",
  "./assets/textures/earth_maps_4k.jpg",
  "./assets/textures/earth_night_8k.jpg",
  "./assets/textures/moon_surface_8k.jpg",
  "./assets/textures/moon_bump_4k.jpg",
  "./assets/centers/itu_ext.jpg",
  "./assets/centers/itu_int.jpg",
  "./assets/centers/roscosmos_ext.jpg",
  "./assets/centers/roscosmos_int.jpg",
  "./assets/centers/nasa_ext.jpg",
  "./assets/centers/nasa_int.jpg",
  "./assets/centers/spacex_ext.jpg",
  "./assets/centers/spacex_int.jpg",
  "./assets/centers/bacc_ext.jpg",
  "./assets/centers/bacc_int.jpg",
  "./assets/centers/esoc_ext.jpg",
  "./assets/centers/esoc_int.jpg",
  "./assets/centers/isro_int.jpg",
  "./assets/centers/jaxa_ext.jpg",
  "./assets/centers/jaxa_int.jpg",
  "./assets/models/manifest.json",
  "./assets/models/iss.glb",
  "./assets/models/orlan_mks.glb",
  "./assets/models/tiangong.glb",
  "./assets/models/buro1440.glb",
  "./assets/models/starlink.glb",
  "./assets/models/leo_flat_comms.glb",
  "./assets/models/cubesat.glb",
  "./assets/models/cubesat_ais.glb",
  "./assets/models/glonass.glb",
  "./assets/models/russian_eo.glb",
  "./assets/models/meteor_m.glb",
  "./assets/models/oneweb.glb",
  "./assets/models/geo_comms.glb",
  "./assets/models/telescope.glb",
  "./assets/models/lunar_orbiter.glb",
  "./assets/models/queqiao_relay.glb",
  "./assets/models/cosmonaut_orlan.glb",
  "./data/catalog.js",
  "./data/moon_catalog.js",
  "./data/ground_centers.js",
  "./data/spacecraft_specs.js",
  "./data/spacecraft_anatomy.js",
  "./js/propagator.js",
  "./js/tle_sync.js",
  "./js/space_audio.js",
  "./js/spacecraft_models.js",
  "./js/glb_loader.js",
  "./js/shaders.js",
  "./js/observer_sky_comm.js",
  "./js/filter_dossiers.js",
  "./js/i18n.js",
  "./js/knowledge_hub.js",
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
  const req = event.request;
  if (req.method !== "GET") return;
  const url = req.url;

  // Live external telemetry/weather APIs always bypass SW cache
  if (
    url.includes("celestrak.org") ||
    url.includes("unpkg.com") ||
    url.includes("fonts.googleapis.com") ||
    url.includes("fonts.gstatic.com") ||
    url.includes("open-meteo.com") ||
    url.includes("api.met.no") ||
    url.includes("openstreetmap.org")
  ) {
    return;
  }

  // Network-First on localhost and for editable .glb/.jpg assets so Blender edits show up immediately on refresh!
  const isLocalOrEditable =
    url.includes("127.0.0.1") ||
    url.includes("localhost") ||
    url.includes("/assets/models/") ||
    url.includes("/assets/textures/");

  if (isLocalOrEditable) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
