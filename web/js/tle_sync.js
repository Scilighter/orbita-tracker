/**
 * ORBITA — Live CelesTrak GP/TLE Synchronizer with Offline Cache
 * Pulls live orbital elements from CelesTrak when online, merges into OrbitalSystem,
 * and caches fresh TLEs in localStorage (valid for 4 hours to respect CelesTrak rate limits).
 */
(function () {
  "use strict";

  const CACHE_KEY = "orbita_live_tle_v2";
  const CACHE_TTL_MS = 4 * 3600 * 1000; // 4 hours

  const ENDPOINTS = [
    "https://celestrak.org/NORAD/elements/gp.php?NAME=RASSVET&FORMAT=tle",
    "https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle",
    "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle"
  ];

  async function fetchWithTimeout(url, timeoutMs = 9000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { signal: ctrl.signal, mode: "cors" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      return await resp.text();
    } finally {
      clearTimeout(timer);
    }
  }

  async function syncLiveCatalog(orbitalSystem, forceRefresh = false, onStatus = null) {
    const isEn = () => !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const notify = (state, msg) => {
      if (typeof onStatus === "function") onStatus(state, msg);
    };

    // 1. Check local cache first unless forceRefresh
    if (!forceRefresh) {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.ts && Date.now() - parsed.ts < CACHE_TTL_MS && parsed.tle) {
            const items = window.OrbitalMath.parseTleText(parsed.tle);
            if (items.length > 50) {
              const res = orbitalSystem.applyLiveTles(items);
              const n = res.updated + res.added;
              notify("live", isEn() ? `LIVE TLE · CelesTrak Cache (${n} sats)` : `LIVE TLE · Кэш CelesTrak (${n} КА)`);
              return { source: "cache", ...res };
            }
          }
        }
      } catch (_) {
        // Ignore storage errors on restricted file:// contexts
      }
    }

    // 2. Fetch live from CelesTrak
    notify("syncing", isEn() ? "Syncing orbits with CelesTrak..." : "Синхронизация орбит с CelesTrak...");
    const chunks = [];
    for (const url of ENDPOINTS) {
      try {
        const txt = await fetchWithTimeout(url, 9500);
        if (txt && txt.includes("1 ") && txt.includes("2 ")) {
          chunks.push(txt);
        }
      } catch (_) {
        // Individual endpoint failure shouldn't abort others
      }
    }

    if (chunks.length === 0) {
      notify("offline", isEn() ? "Offline Catalog · 2026" : "Автономный каталог · 2026");
      return { source: "offline", updated: 0, added: 0 };
    }

    const combined = chunks.join("\n");
    const items = window.OrbitalMath.parseTleText(combined);
    if (items.length === 0) {
      notify("offline", isEn() ? "Offline Catalog · 2026" : "Автономный каталог · 2026");
      return { source: "offline", updated: 0, added: 0 };
    }

    const res = orbitalSystem.applyLiveTles(items);
    try {
      // Save compact subset if huge, or full text up to ~2.5MB
      if (combined.length < 3200000) {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), tle: combined }));
      }
    } catch (_) {
      // Quota exceeded — ignore cleanly
    }

    const cntStr = orbitalSystem.count.toLocaleString(isEn() ? "en-US" : "ru-RU");
    notify("live", isEn() ? `LIVE TLE · CelesTrak (${cntStr} sats)` : `LIVE TLE · CelesTrak (${cntStr} КА)`);
    return { source: "network", ...res };
  }

  window.TleSync = { syncLiveCatalog };
})();
