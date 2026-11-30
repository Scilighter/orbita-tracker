/**
 * ORBITA — Application Controller (v3 — Layers Tab, Altitude Scale Overlay, Space Ambient Audio,
 * Rich Hangar Articles + Wikipedia Links, Airy Liquid Glass & Multi-Hardware Adaptive Loop)
 */
(function () {
  "use strict";

  const COUNTRY_NAMES = {
    RU: "🇷🇺 Россия",
    US: "🇺🇸 США",
    CN: "🇨🇳 Китай",
    EU: "🇪🇺 Европа (ESA)",
    GB: "🇬🇧 Великобритания",
    JP: "🇯🇵 Япония",
    IN: "🇮🇳 Индия",
    BR: "🇧🇷 Бразилия",
    TR: "🇹🇷 Турция",
    SA: "🇸🇦 Саудовская Аравия"
  };

  const SEARCH_ALIASES = {
    "мкс": "ISS",
    "iss": "МКС",
    "бюро": "РАССВЕТ",
    "1440": "РАССВЕТ",
    "buro": "РАССВЕТ",
    "rassvet": "РАССВЕТ",
    "хаббл": "HUBBLE",
    "тяньгун": "TIANGONG",
    "глонасс": "ГЛОНАСС",
    "glonass": "ГЛОНАСС",
    "арктика": "АРКТИКА",
    "метеор": "МЕТЕОР",
    "экспресс": "ЭКСПРЕСС",
    "ямал": "ЯМАЛ",
    "ресурс": "РЕСУРС",
    "канопус": "КАНОПУС",
    "зоркий": "ЗОРКИЙ",
    "скиф": "СКИФ",
    "гонец": "ГОНЕЦ",
    "старлинк": "STARLINK",
    "уанвеб": "ONEWEB"
  };

  const TZ_COORDS = {
    "Europe/Moscow":       { lat: 55.7558, lon: 37.6173, city: "Москва" },
    "Europe/Kaliningrad":  { lat: 54.7104, lon: 20.4522, city: "Калининград" },
    "Europe/Samara":       { lat: 53.1959, lon: 50.1002, city: "Самара" },
    "Asia/Yekaterinburg":  { lat: 56.8389, lon: 60.6057, city: "Екатеринбург" },
    "Asia/Omsk":           { lat: 54.9885, lon: 73.3242, city: "Омск" },
    "Asia/Novosibirsk":    { lat: 55.0084, lon: 82.9357, city: "Новосибирск" },
    "Asia/Krasnoyarsk":    { lat: 56.0153, lon: 92.8932, city: "Красноярск" },
    "Asia/Irkutsk":        { lat: 52.2870, lon: 104.3050, city: "Иркутск" },
    "Asia/Yakutsk":        { lat: 62.0355, lon: 129.6755, city: "Якутск" },
    "Asia/Vladivostok":    { lat: 43.1155, lon: 131.8855, city: "Владивосток" },
    "Europe/Minsk":        { lat: 53.9006, lon: 27.5590, city: "Минск" },
    "Asia/Almaty":         { lat: 43.2389, lon: 76.8897, city: "Алматы" },
    "Europe/London":       { lat: 51.5074, lon: -0.1278, city: "Лондон" },
    "Europe/Berlin":       { lat: 52.5200, lon: 13.4050, city: "Берлин" },
    "Europe/Paris":        { lat: 48.8566, lon: 2.3522, city: "Париж" },
    "Asia/Dubai":          { lat: 25.2048, lon: 55.2708, city: "Дубай" },
    "Asia/Tokyo":          { lat: 35.6762, lon: 139.6503, city: "Токио" },
    "America/New_York":    { lat: 40.7128, lon: -74.0060, city: "Нью-Йорк" },
    "America/Los_Angeles": { lat: 34.0522, lon: -118.2437, city: "Лос-Анджелес" }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("globe-canvas");
    const sys = new window.OrbitalMath.OrbitalSystem(window.SAT_CATALOG);
    const meshes = window.SpacecraftLibrary.buildAllMeshes();
    const engine = new window.OrbitalEngine(canvas, sys, meshes);

    let simTimeMs = Date.now();
    let speedMult = 1.0;
    let isPaused = false;
    let lastFramePerf = performance.now();
    const appStartPerf = lastFramePerf;

    let activeFilter = "all";
    let activeOrbit = -1;
    let currentTopView = "globe"; // "globe" | "pin" | "hangar" | "analytics"
    let visibleIndices = [];
    let deferredInstallPrompt = null;
    let toastTimer = null;

    // Pin Observer ("Моя точка · Небо и Связь") state — defaults to Saint Petersburg!
    const pinState = {
      lat: 59.9386,
      lon: 30.3141,
      title: "Санкт-Петербург",
      scope: "now",       // "now" (>25° overhead) | "visible" (bright sunlit / naked-eye)
      tab: "sky",         // "sky" | "comm"
      onlyClearPasses: true,
      activeCommGroup: "buro1440",
      weather: null,
      passes7d: [],
      timeline24h: null,
      selectedPassIdx: -1,
      lastScan: null
    };
    const weatherService = window.ObserverSkyComm ? new window.ObserverSkyComm.WeatherCloudService() : null;
    let skyDome = null;

    // Precreate 6 reusable DOM elements for Altitude Scale Labels (zero DOM churn per frame!)
    const altLabelsContainer = document.getElementById("altitude-labels-layer");
    const altTagPool = [];
    for (let i = 0; i < 6; i++) {
      const div = document.createElement("div");
      div.className = "alt-scale-tag";
      div.style.display = "none";
      altLabelsContainer.appendChild(div);
      altTagPool.push(div);
    }

    const userSettings = {
      preset: "max",
      satDetail: "high",
      modelDistance: "far",
      earthDetail: "ultra",
      opticalFx: "on",
      uiStyle: "liquid"
    };

    function showToast(text) {
      const el = document.getElementById("toast-msg");
      el.textContent = text;
      el.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove("show"), 2700);
    }

    /** Symmetrical smooth open/close transition + display:none unmount when closed (eliminates WebKit backdrop ghost frames!) */
    function setPanelOpen(el, shouldOpen, displayType = "flex") {
      if (!el) return;
      if (el._hideTimer) {
        clearTimeout(el._hideTimer);
        el._hideTimer = null;
      }
      if (shouldOpen) {
        if (el.classList.contains("open")) return;
        el.style.display = displayType;
        void el.offsetWidth;
        el.classList.add("open");
      } else {
        if (!el.classList.contains("open")) {
          el.style.display = "none";
          return;
        }
        el.classList.remove("open");
        el._hideTimer = setTimeout(() => {
          if (!el.classList.contains("open")) {
            el.style.display = "none";
          }
        }, 460);
      }
    }

    sys.propagateAll(window.OrbitalMath.msToJulianDate(simTimeMs));

    // -------------------------------------------------------------------------
    // 1. ZEN / PURE FULLSCREEN BEAUTY MODE
    // -------------------------------------------------------------------------
    const zenBtn = document.getElementById("btn-zen-mode");
    const morePopover = document.getElementById("more-popover");
    const layersPopover = document.getElementById("layers-popover");
    const filterGroupPopover = document.getElementById("filter-group-popover");
    let openFilterGroupId = null;

    function closeFilterGroupPopover() {
      openFilterGroupId = null;
      setPanelOpen(filterGroupPopover, false, "flex");
      document.querySelectorAll(".chip.menu-open").forEach((b) => b.classList.remove("menu-open"));
    }

    function toggleZenMode() {
      const isZen = document.body.classList.toggle("zen-mode");
      zenBtn.textContent = isZen ? "👁" : "⛶";
      zenBtn.title = isZen
        ? "Вернуть интерфейс (клавиша H или Esc)"
        : "Чистый экран — скрыть интерфейс (клавиша H)";
      if (isZen) {
        setPanelOpen(morePopover, false, "flex");
        setPanelOpen(layersPopover, false, "flex");
        closeFilterGroupPopover();
      }
    }
    zenBtn.addEventListener("click", toggleZenMode);

    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "h" || e.key === "H" || e.key === "р" || e.key === "Р") {
        toggleZenMode();
      } else if (e.key === "Escape") {
        if (document.body.classList.contains("zen-mode")) {
          toggleZenMode();
        } else if (skyDomeCard.classList.contains("expanded")) {
          skyDomeCard.classList.remove("expanded");
          document.getElementById("btn-skydome-size").textContent = "⤢";
        } else {
          setPanelOpen(morePopover, false, "flex");
          setPanelOpen(layersPopover, false, "flex");
          closeFilterGroupPopover();
          setPanelOpen(document.getElementById("install-modal"), false, "flex");
        }
      }
    });

    // -------------------------------------------------------------------------
    // 2. DEDICATED LAYERS (🗂 СЛОИ) POPOVER & THREE-DOTS (⋯) MENU
    // -------------------------------------------------------------------------
    const btnMore = document.getElementById("btn-more-menu");
    const btnLayers = document.getElementById("btn-layers-menu");

    btnMore.addEventListener("click", (e) => {
      e.stopPropagation();
      setPanelOpen(layersPopover, false, "flex");
      closeFilterGroupPopover();
      setPanelOpen(morePopover, !morePopover.classList.contains("open"), "flex");
    });

    btnLayers.addEventListener("click", (e) => {
      e.stopPropagation();
      setPanelOpen(morePopover, false, "flex");
      closeFilterGroupPopover();
      const opening = !layersPopover.classList.contains("open");
      if (opening && typeof btnLayers.getBoundingClientRect === "function") {
        const r = btnLayers.getBoundingClientRect();
        const maxLeft = Math.max(16, (window.innerWidth || 1280) - 356);
        layersPopover.style.left = `${Math.max(16, Math.min(maxLeft, r.left))}px`;
        layersPopover.style.top = `${Math.max(64, r.bottom + 8)}px`;
      }
      setPanelOpen(layersPopover, opening, "flex");
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest("#more-popover") && !e.target.closest("#btn-more-menu")) {
        setPanelOpen(morePopover, false, "flex");
      }
      if (!e.target.closest("#layers-popover") && !e.target.closest("#btn-layers-menu")) {
        setPanelOpen(layersPopover, false, "flex");
      }
      if (!e.target.closest("#filter-group-popover") && !e.target.closest(".js-filter-group-btn")) {
        closeFilterGroupPopover();
      }
      if (!e.target.closest(".search-wrap")) {
        setPanelOpen(document.getElementById("search-results"), false, "block");
      }
      if (!e.target.closest(".pin-addr-wrap")) {
        document.getElementById("pin-addr-results").classList.remove("open");
      }
    });

    // Wire up Layers checkboxes
    const bindLayerToggle = (id, layerProp) => {
      const el = document.getElementById(id);
      el.addEventListener("change", () => {
        engine.setLayersConfig({ [layerProp]: el.checked });
      });
    };
    bindLayerToggle("lyr-alt-scale", "altitudeScale");
    bindLayerToggle("lyr-models3d", "models3D");
    bindLayerToggle("lyr-clouds", "clouds");
    bindLayerToggle("lyr-night", "nightLights");
    bindLayerToggle("lyr-terminator", "terminatorRing");
    bindLayerToggle("lyr-graticule", "graticule");

    // Wire up Calm Space Ambient Music controls inside ⋯ menu
    document.querySelectorAll("[data-music]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const turnOn = btn.dataset.music === "on";
        document.querySelectorAll("[data-music]").forEach((b) => {
          b.classList.toggle("active", b.dataset.music === btn.dataset.music);
        });
        if (window.SpaceAudio) {
          window.SpaceAudio.setEnabled(turnOn);
        }
        showToast(turnOn ? "🎵 Фоновая музыка Space Ambient включена" : "🔇 Фоновая музыка выключена");
      });
    });

    const volSlider = document.getElementById("music-vol-slider");
    volSlider.addEventListener("input", () => {
      if (window.SpaceAudio) {
        window.SpaceAudio.setVolume(parseInt(volSlider.value, 10) / 100.0);
      }
    });

    // Graphics Presets & Individual Settings
    function syncSettingsToEngineAndDOM() {
      engine.setGraphicsConfig({
        satDetail: userSettings.satDetail,
        modelDistance: userSettings.modelDistance,
        earthDetail: userSettings.earthDetail,
        opticalFx: userSettings.opticalFx === "on"
      });
      document.body.classList.toggle("classic-ui", userSettings.uiStyle === "classic");

      const isMax =
        userSettings.satDetail === "high" &&
        userSettings.modelDistance === "far" &&
        userSettings.earthDetail === "ultra" &&
        userSettings.opticalFx === "on" &&
        userSettings.uiStyle === "liquid";

      const isStd =
        userSettings.satDetail === "low" &&
        userSettings.modelDistance === "medium" &&
        userSettings.earthDetail === "standard" &&
        userSettings.opticalFx === "off";

      userSettings.preset = isMax ? "max" : (isStd ? "standard" : "custom");

      document.querySelectorAll("[data-preset]").forEach((b) => {
        b.classList.toggle("active", b.dataset.preset === userSettings.preset);
      });
      document.querySelectorAll("[data-cfg-detail]").forEach((b) => {
        b.classList.toggle("active", b.dataset.cfgDetail === userSettings.satDetail);
      });
      document.querySelectorAll("[data-cfg-dist]").forEach((b) => {
        b.classList.toggle("active", b.dataset.cfgDist === userSettings.modelDistance);
      });
      document.querySelectorAll("[data-cfg-earth]").forEach((b) => {
        b.classList.toggle("active", b.dataset.cfgEarth === userSettings.earthDetail);
      });
      document.querySelectorAll("[data-cfg-fx]").forEach((b) => {
        b.classList.toggle("active", b.dataset.cfgFx === userSettings.opticalFx);
      });
      document.querySelectorAll("[data-cfg-ui]").forEach((b) => {
        b.classList.toggle("active", b.dataset.cfgUi === userSettings.uiStyle);
      });
    }

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.preset;
        if (p === "max") {
          userSettings.satDetail = "high";
          userSettings.modelDistance = "far";
          userSettings.earthDetail = "ultra";
          userSettings.opticalFx = "on";
          userSettings.uiStyle = "liquid";
          syncSettingsToEngineAndDOM();
          showToast("Включён максимальный пресет детализации");
        } else if (p === "standard") {
          userSettings.satDetail = "low";
          userSettings.modelDistance = "medium";
          userSettings.earthDetail = "standard";
          userSettings.opticalFx = "off";
          syncSettingsToEngineAndDOM();
          showToast("Включён стандартный пресет графики");
        } else {
          userSettings.preset = "custom";
          document.querySelectorAll("[data-preset]").forEach((b) => {
            b.classList.toggle("active", b.dataset.preset === "custom");
          });
        }
      });
    });

    const bindSettingGroup = (attr, prop) => {
      document.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.addEventListener("click", () => {
          userSettings[prop] = btn.getAttribute(attr);
          syncSettingsToEngineAndDOM();
        });
      });
    };
    bindSettingGroup("data-cfg-detail", "satDetail");
    bindSettingGroup("data-cfg-dist", "modelDistance");
    bindSettingGroup("data-cfg-earth", "earthDetail");
    bindSettingGroup("data-cfg-fx", "opticalFx");
    bindSettingGroup("data-cfg-ui", "uiStyle");

    // Language switcher (RU / EN) in Settings popover
    function syncLanguageUI() {
      if (!window.OrbitaI18n) return;
      const lang = window.OrbitaI18n.getLang();
      document.querySelectorAll("[data-cfg-lang]").forEach((b) => {
        b.classList.toggle("active", b.dataset.cfgLang === lang);
      });
      window.OrbitaI18n.applyDomTranslations();
      renderChips();
      updateBottomCounter();
      updateFilterInfoCard();
      updateFollowButtonUI();
      if (typeof renderPinPresetChips === "function") renderPinPresetChips();
      if (currentTopView === "pin") {
        updatePinHeaderUI();
        updateLivePinUI();
        renderWeatherCardUI();
        renderPasses7dList();
      } else if (currentTopView === "hangar") {
        renderHangarPanel(engine.hangarModelKey);
      } else if (currentTopView === "analytics") {
        renderAnalyticsCharts();
      }
    }

    document.querySelectorAll("[data-cfg-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!window.OrbitaI18n) return;
        window.OrbitaI18n.setLang(btn.dataset.cfgLang);
        syncLanguageUI();
        showToast(btn.dataset.cfgLang === "en" ? "🌐 Language: English" : "🌐 Язык: Русский");
      });
    });

    // -------------------------------------------------------------------------
    // 3. MAPS-STYLE "МОЁ МЕСТОПОЛОЖЕНИЕ" & "ВЫРОВНЯТЬ СЕВЕР"
    // -------------------------------------------------------------------------
    const btnMyLoc = document.getElementById("btn-my-location");
    const btnAlignNorth = document.getElementById("btn-align-north");

    function fallbackLocationByTimezone() {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (TZ_COORDS[tz]) return TZ_COORDS[tz];
      const offsetHours = -new Date().getTimezoneOffset() / 60;
      return { lat: 55.7558, lon: Math.max(-180, Math.min(180, offsetHours * 15)), city: "Ваш часовой пояс" };
    }

    btnMyLoc.addEventListener("click", () => {
      const applyCoords = (lat, lon, label) => {
        setPinLocation(lat, lon, label, true);
        if (currentTopView !== "pin") {
          switchTopView("pin");
        }
        btnMyLoc.classList.add("loc-active");
        showToast(`📍 Булавка установлена: ${label} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`);
      };

      if ("geolocation" in navigator && location.protocol !== "file:") {
        navigator.geolocation.getCurrentPosition(
          (pos) => applyCoords(pos.coords.latitude, pos.coords.longitude, "Моя геопозиция"),
          () => {
            const fb = fallbackLocationByTimezone();
            applyCoords(fb.lat, fb.lon, fb.city);
          },
          { timeout: 3500, maximumAge: 600000 }
        );
      } else {
        const fb = fallbackLocationByTimezone();
        applyCoords(fb.lat, fb.lon, fb.city);
      }
    });

    btnAlignNorth.addEventListener("click", () => {
      const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
      engine.resetOrientation(jdNow);
      updateFollowButtonUI();
      showToast("🧭 Ориентация Земли выровнена по Северу");
    });

    // -------------------------------------------------------------------------
    // 4. GROUPED FILTER BAR (Countries · Companies & Comms · Navigation · Science & EO)
    // -------------------------------------------------------------------------
    const chipsContainer = document.getElementById("constellation-chips");
    let upperNameCache = [];
    function ensureUpperNameCache() {
      if (upperNameCache.length !== sys.count) {
        upperNameCache = new Array(sys.count);
        for (let i = 0; i < sys.count; i++) upperNameCache[i] = (sys.names[i] || "").toUpperCase();
      }
    }

    function matchesGroupFilter(i, filterKey) {
      if (filterKey === "all") return true;
      if (filterKey === "russia_all") return sys.countries[i] === "RU";
      if (filterKey.startsWith("country_")) return sys.countries[i] === filterKey.slice(8);

      // Direct built-in group keys
      if (
        filterKey === "buro1440" || filterKey === "starlink" || filterKey === "oneweb" ||
        filterKey === "gnss" || filterKey === "stations" || filterKey === "science" ||
        filterKey === "other_comms" || filterKey === "russia_gov"
      ) {
        return sys.groupKeys[i] === filterKey;
      }

      ensureUpperNameCache();
      const nm = upperNameCache[i];

      // Private satellite comms & operators
      if (filterKey === "op_qianfan")    return nm.includes("QIANFAN") || nm.includes("G60");
      if (filterKey === "op_kuiper")     return nm.includes("KUIPER");
      if (filterKey === "op_iridium")    return nm.includes("IRIDIUM");
      if (filterKey === "op_globalstar") return nm.includes("GLOBALSTAR");
      if (filterKey === "op_orbcomm")    return nm.includes("ORBCOMM");
      if (filterKey === "op_geo_intl")   return nm.includes("INTELSAT") || nm.includes("SES") || nm.includes("EUTELSAT") || nm.includes("INMARSAT");
      if (filterKey === "op_ru_comms")   return nm.includes("ЭКСПРЕСС") || nm.includes("EXPRESS") || nm.includes("ЯМАЛ") || nm.includes("YAMAL") || nm.includes("ГОНЕЦ") || nm.includes("GONETS");

      // Individual GNSS constellations
      if (filterKey === "nav_glonass") return nm.includes("ГЛОНАСС") || nm.includes("GLONASS");
      if (filterKey === "nav_gps")     return nm.includes("GPS") || nm.includes("NAVSTAR");
      if (filterKey === "nav_galileo") return nm.includes("GALILEO");
      if (filterKey === "nav_beidou")  return nm.includes("BEIDOU");

      // Science, EO, Weather & Special series
      if (filterKey === "sci_planet")     return nm.includes("FLOCK") || nm.includes("DOVE") || nm.includes("PLANET");
      if (filterKey === "sci_spire")      return nm.includes("LEMUR") || nm.includes("SPIRE");
      if (filterKey === "sci_ru_eo")      return nm.includes("МЕТЕОР") || nm.includes("METEOR") || nm.includes("КАНОПУС") || nm.includes("KANOPUS") || nm.includes("РЕСУРС") || nm.includes("RESURS") || nm.includes("АРКТИКА") || nm.includes("ARKTIKA");
      if (filterKey === "sci_cosmos")     return nm.includes("КОСМОС") || nm.includes("COSMOS");
      if (filterKey === "sci_telescopes") return sys.norad[i] === 20580 || nm.includes("HUBBLE") || nm.includes("SENTINEL") || nm.includes("LANDSAT") || nm.includes("NOAA") || sys.modelKeys[i] === "telescope";

      return sys.groupKeys[i] === filterKey;
    }

    const FILTER_DROPDOWN_GROUPS = [
      {
        id: "countries",
        title: "🌍 Страны",
        color: "#ff8a7a",
        items: [
          { key: "country_US", label: "🇺🇸 США", color: "#90c8ff" },
          { key: "country_GB", label: "🇬🇧 Великобритания", color: "#ff9e38" },
          { key: "country_CN", label: "🇨🇳 Китай", color: "#ff786b" },
          { key: "russia_all", label: "🇷🇺 Россия / СССР", color: "#ff5c57" },
          { key: "country_EU", label: "🇪🇺 Европа / ESA", color: "#68b5ff" },
          { key: "country_JP", label: "🇯🇵 Япония", color: "#ffb8c6" },
          { key: "country_IN", label: "🇮🇳 Индия", color: "#ffc266" },
          { key: "country_BR", label: "🇧🇷 Бразилия", color: "#5be89b" },
          { key: "country_TR", label: "🇹🇷 Турция", color: "#ff7e8a" },
          { key: "country_SA", label: "🇸🇦 Саудовская Аравия", color: "#5ce0a8" }
        ]
      },
      {
        id: "companies",
        title: "🏢 Компании и связь",
        color: "#57a3ff",
        items: [
          { key: "buro1440",      label: "⚡ Бюро 1440 («Рассвет»)", color: "#00e5ff" },
          { key: "starlink",      label: "🛰️ SpaceX Starlink", color: "#d6e6ff" },
          { key: "oneweb",        label: "🌐 Eutelsat OneWeb", color: "#ff9e38" },
          { key: "op_qianfan",    label: "🇨🇳 Qianfan / G60 (Spacesail)", color: "#ff8c69" },
          { key: "op_kuiper",     label: "📦 Amazon Kuiper", color: "#5ec8ff" },
          { key: "op_iridium",    label: "📡 Iridium NEXT", color: "#7ceeff" },
          { key: "op_globalstar", label: "📞 Globalstar", color: "#80b8ff" },
          { key: "op_orbcomm",    label: "📻 Orbcomm (IoT)", color: "#9ac2ff" },
          { key: "op_geo_intl",   label: "🌍 ГСО-операторы (Intelsat / SES / Eutelsat / Inmarsat)", color: "#57a3ff" },
          { key: "op_ru_comms",   label: "🇷🇺 РФ Связь («Экспресс» / «Ямал» / «Гонец»)", color: "#ff6e68" },
          { key: "other_comms",   label: "📶 Вся коммерческая связь", color: "#6aaeff" }
        ]
      },
      {
        id: "navigation",
        title: "🧭 Навигация",
        color: "#3df094",
        items: [
          { key: "gnss",        label: "🧭 Вся навигация GNSS", color: "#3df094" },
          { key: "nav_glonass", label: "🇷🇺 ГЛОНАСС (Россия)", color: "#ff665e" },
          { key: "nav_gps",     label: "🇺🇸 GPS (NAVSTAR)", color: "#60d8ff" },
          { key: "nav_galileo", label: "🇪🇺 Galileo (Европа)", color: "#7cb2ff" },
          { key: "nav_beidou",  label: "🇨🇳 BeiDou (Китай)", color: "#ffb25e" }
        ]
      },
      {
        id: "science",
        title: "🔭 Наука и ДЗЗ",
        color: "#c27aff",
        items: [
          { key: "science",        label: "🔭 Вся наука, погода и ДЗЗ", color: "#c27aff" },
          { key: "sci_planet",     label: "🌎 Planet Labs (Flock / Dove)", color: "#a4e672" },
          { key: "sci_spire",      label: "🌦 Spire Global (Lemur)", color: "#76d8ff" },
          { key: "sci_ru_eo",      label: "🇷🇺 РФ ДЗЗ и Метео («Метеор» / «Канопус» / «Арктика-М»)", color: "#ff7e66" },
          { key: "sci_cosmos",     label: "🛰️ Серия «Космос» (РФ)", color: "#ff6666" },
          { key: "sci_telescopes", label: "🌌 Телескопы и климат (Хаббл, Sentinel, Landsat, NOAA)", color: "#d49cff" }
        ]
      }
    ];

    function buildPinScopeSet() {
      if (currentTopView !== "pin" || !engine.userLocation || !pinState.lastScan) return null;
      if (pinState.scope === "visible") {
        return new Set(
          pinState.lastScan.above
            .filter((x) => x.norad === 25544 || (x.sunlit && x.mag <= 4.5))
            .map((x) => x.index)
        );
      }
      return new Set(pinState.lastScan.above.map((x) => x.index));
    }

    function matchesPinScope(i, overheadSet) {
      if (currentTopView !== "pin") return true;
      return overheadSet ? overheadSet.has(i) : true;
    }

    function countMatching(filterKey, orbitClass = -1) {
      let c = 0;
      const overheadSet = buildPinScopeSet();
      for (let i = 0; i < sys.count; i++) {
        if (orbitClass >= 0 && sys.orbitClass[i] !== orbitClass) continue;
        if (!matchesPinScope(i, overheadSet)) continue;
        if (matchesGroupFilter(i, filterKey)) c++;
      }
      return c;
    }

    const filterInfoCard = document.getElementById("filter-info-card");
    const filterInfoTitle = document.getElementById("filter-info-title");
    const filterInfoMeta = document.getElementById("filter-info-meta");
    const filterInfoSummary = document.getElementById("filter-info-summary");
    const filterInfoDiff = document.getElementById("filter-info-diff");
    const filterInfoWiki = document.getElementById("filter-info-wiki");
    let dismissedFilterInfoKey = null;

    document.getElementById("btn-filter-info-close").addEventListener("click", () => {
      dismissedFilterInfoKey = activeFilter;
      setPanelOpen(filterInfoCard, false, "flex");
    });

    function updateFilterInfoCard() {
      const info = activeFilter !== "all"
        ? (window.OrbitaI18n ? window.OrbitaI18n.getDossier(activeFilter) : (window.FILTER_DOSSIERS || {})[activeFilter])
        : null;
      const shouldShow =
        currentTopView === "globe" &&
        !!info &&
        dismissedFilterInfoKey !== activeFilter;

      if (!shouldShow) {
        setPanelOpen(filterInfoCard, false, "flex");
        return;
      }

      const isEn = window.OrbitaI18n && window.OrbitaI18n.isEn();
      const loc = isEn ? "en-US" : "ru-RU";
      const unit = isEn ? "sats" : "КА";
      filterInfoTitle.textContent = info.title;
      filterInfoMeta.textContent = `${info.meta} · ${visibleIndices.length.toLocaleString(loc)} ${unit}`;
      filterInfoSummary.textContent = info.summary;
      filterInfoDiff.innerHTML = `<strong>${isEn ? "Key Feature:" : "Особенность:"}</strong> ${info.diff}`;
      filterInfoWiki.href = info.wikiUrl;
      filterInfoWiki.textContent = isEn ? "📖 Read more on Wikipedia ↗" : "📖 Читать подробнее в Википедии ↗";
      setPanelOpen(filterInfoCard, true, "flex");
    }

    function selectFilterKey(key) {
      activeFilter = key;
      dismissedFilterInfoKey = null;
      closeFilterGroupPopover();
      applyFilters();
      if (key === "stations") {
        const issIdx = sys.noradToIndex.get(25544);
        if (issIdx !== undefined) selectSatellite(issIdx, false);
      } else if (key === "buro1440" && visibleIndices.length > 0) {
        selectSatellite(visibleIndices[0], false);
      }
    }

    function openFilterGroupPopover(groupDef, anchorBtn) {
      if (openFilterGroupId === groupDef.id && filterGroupPopover.classList.contains("open")) {
        closeFilterGroupPopover();
        return;
      }
      setPanelOpen(morePopover, false, "flex");
      setPanelOpen(layersPopover, false, "flex");
      openFilterGroupId = groupDef.id;
      document.querySelectorAll(".chip.menu-open").forEach((b) => b.classList.remove("menu-open"));
      anchorBtn.classList.add("menu-open");

      const i18n = window.OrbitaI18n;
      const loc = i18n && i18n.isEn() ? "en-US" : "ru-RU";
      filterGroupPopover.innerHTML =
        `<div class="filter-pop-head">${i18n ? i18n.filterGroupTitle(groupDef.id, groupDef.title) : groupDef.title}</div>` +
        groupDef.items.map((it) => {
          const cnt = countMatching(it.key, activeOrbit);
          const lbl = i18n ? i18n.filterItemLabel(it.key, it.label) : it.label;
          return `
            <button class="filter-pop-item ${activeFilter === it.key ? "active" : ""}" data-fkey="${it.key}">
              <span class="filter-pop-left">
                <span class="chip-dot" style="background:${it.color}; box-shadow:0 0 6px ${it.color}"></span>
                <span>${lbl}</span>
              </span>
              <span class="filter-pop-cnt">${cnt.toLocaleString(loc)}</span>
            </button>
          `;
        }).join("");

      filterGroupPopover.querySelectorAll(".filter-pop-item").forEach((el) => {
        el.addEventListener("click", () => selectFilterKey(el.dataset.fkey));
      });

      if (typeof anchorBtn.getBoundingClientRect === "function") {
        const r = anchorBtn.getBoundingClientRect();
        const maxLeft = Math.max(16, (window.innerWidth || 1280) - 336);
        filterGroupPopover.style.left = `${Math.max(16, Math.min(maxLeft, r.left))}px`;
        filterGroupPopover.style.top = `${Math.max(64, r.bottom + 7)}px`;
      }
      setPanelOpen(filterGroupPopover, true, "flex");
    }

    function renderChips() {
      const quickPills = [
        { key: "all",      label: "Все спутники",       color: "#ffffff", cls: "" },
        { key: "buro1440", label: "Бюро 1440 · Рассвет", color: "#00e5ff", cls: "featured-buro" },
        { key: "stations", label: "МКС и станции",      color: "#ffdb3d", cls: "" }
      ];

      chipsContainer.innerHTML = "";

      // 1. Quick 1-click pills
      const i18n = window.OrbitaI18n;
      const loc = i18n && i18n.isEn() ? "en-US" : "ru-RU";
      for (const d of quickPills) {
        const cnt = countMatching(d.key, activeOrbit);
        const lbl = i18n ? i18n.filterItemLabel(d.key, d.label) : d.label;
        const btn = document.createElement("button");
        btn.className = `chip glass-pill ${d.cls} ${activeFilter === d.key ? "active" : ""}`;
        btn.innerHTML = `
          <span class="chip-dot" style="background:${d.color}; box-shadow: 0 0 8px ${d.color}"></span>
          <span>${lbl}</span>
          <span class="chip-count">${cnt.toLocaleString(loc)}</span>
        `;
        btn.addEventListener("click", () => selectFilterKey(d.key));
        chipsContainer.appendChild(btn);
      }

      // 2. Grouped dropdown pills (Страны · Компании и связь · Навигация · Наука и ДЗЗ)
      for (const grp of FILTER_DROPDOWN_GROUPS) {
        const activeSub = grp.items.find((it) => it.key === activeFilter && it.key !== "buro1440");
        const btn = document.createElement("button");
        btn.className = `chip glass-pill js-filter-group-btn ${activeSub ? "active" : ""} ${openFilterGroupId === grp.id ? "menu-open" : ""}`;
        const grpTitle = i18n ? i18n.filterGroupTitle(grp.id, grp.title) : grp.title;
        const subLabel = activeSub ? (i18n ? i18n.filterItemLabel(activeSub.key, activeSub.label) : activeSub.label) : "";
        const labelHtml = activeSub
          ? `<span class="chip-dot" style="background:${activeSub.color}; box-shadow: 0 0 8px ${activeSub.color}"></span><span>${subLabel}</span><span class="chip-count">${visibleIndices.length.toLocaleString(loc)}</span>`
          : `<span>${grpTitle}</span>`;
        btn.innerHTML = `${labelHtml}<span class="chip-caret">▾</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openFilterGroupPopover(grp, btn);
        });
        chipsContainer.appendChild(btn);
      }
    }

    function applyFilters() {
      visibleIndices = [];
      const overheadSet = buildPinScopeSet();
      for (let i = 0; i < sys.count; i++) {
        const okGroup = matchesGroupFilter(i, activeFilter);
        const okOrbit = activeOrbit < 0 || sys.orbitClass[i] === activeOrbit;
        const okPin   = matchesPinScope(i, overheadSet);
        const vis = okGroup && okOrbit && okPin ? 1.0 : 0.0;
        sys.visibleMask[i] = vis;
        if (vis > 0.5) visibleIndices.push(i);
      }
      engine.updateVisibilityBuffer();
      renderChips();
      updateBottomCounter();
      updateFilterInfoCard();
      if (document.getElementById("analytics-overlay").classList.contains("open")) {
        renderAnalyticsCharts();
      }
    }

    document.querySelectorAll("[data-orbit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-orbit]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeOrbit = parseInt(btn.dataset.orbit, 10);
        applyFilters();
      });
    });

    // -------------------------------------------------------------------------
    // 5. VIEW MODES: GLOBE | PIN OBSERVER | 3D HANGAR | ANALYTICS
    // -------------------------------------------------------------------------
    const hangarPanel = document.getElementById("hangar-panel");
    const analyticsOverlay = document.getElementById("analytics-overlay");
    const pinPanel = document.getElementById("pin-panel");
    const skyDomeCard = document.getElementById("sky-dome-card");

    function switchTopView(mode) {
      currentTopView = mode;
      document.querySelectorAll("[data-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.view === mode);
      });
      setPanelOpen(pinPanel, mode === "pin", "flex");
      setPanelOpen(hangarPanel, mode === "hangar", "flex");
      setPanelOpen(analyticsOverlay, mode === "analytics", "grid");
      updateFilterInfoCard();

      engine.allowClickPinOnGlobe = mode === "pin";
      if (mode !== "pin") {
        engine.pinPickMode = false;
        engine.activeCommLinkIndices = [];
        document.getElementById("btn-pin-pick-globe").classList.remove("picking");
        setPanelOpen(skyDomeCard, false, "flex");
      }

      if (mode === "hangar") {
        engine.setMode("hangar");
        renderHangarPanel(engine.hangarModelKey);
      } else if (mode === "analytics") {
        if (engine.viewMode === "hangar") engine.setMode("globe");
        renderAnalyticsCharts();
      } else if (mode === "pin") {
        setPanelOpen(document.getElementById("inspector-card"), false, "block");
        engine.setMode("globe");
        if (!engine.userLocation) {
          engine.userLocation = { latDeg: pinState.lat, lonDeg: pinState.lon };
        }
        const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
        engine.flyToGeoLocation(pinState.lat, pinState.lon, jdNow);
        if (pinState.tab === "sky") {
          setPanelOpen(skyDomeCard, true, "flex");
        }
        refreshPinFullAnalysis();
      } else {
        engine.setMode("globe");
      }
      applyFilters();
      updateFollowButtonUI();
    }

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchTopView(btn.dataset.view));
    });

    // -------------------------------------------------------------------------
    // 6. SATELLITE SELECTION, FOLLOW CAMERA & LIVE INSPECTOR DRAWER
    // -------------------------------------------------------------------------
    const inspector = document.getElementById("inspector-card");
    const tooltip = document.getElementById("sat-tooltip");

    engine.onHover = (idx, clientX, clientY) => {
      if (idx < 0) {
        tooltip.style.display = "none";
        return;
      }
      const gInfo = sys.groups[sys.groupKeys[idx]];
      const alt = Math.round((Math.hypot(
        sys.positions[idx * 3],
        sys.positions[idx * 3 + 1],
        sys.positions[idx * 3 + 2]
      ) - 1.0) * window.OrbitalMath.R_EARTH_KM);
      document.getElementById("tt-name").textContent = sys.names[idx];
      document.getElementById("tt-sub").textContent = `NORAD ${sys.norad[idx]} · ${alt.toLocaleString("ru-RU")} км · ${gInfo ? gInfo.label : ""}`;
      tooltip.style.left = clientX + "px";
      tooltip.style.top = clientY + "px";
      tooltip.style.display = "block";
    };

    engine.onSelect = (idx) => {
      if (idx >= 0) selectSatellite(idx, false);
    };

    function selectSatellite(idx, enterFollow = false, openInspectorDrawer = true) {
      if (idx < 0 || idx >= sys.count) return;
      if (analyticsOverlay.classList.contains("open") || hangarPanel.classList.contains("open")) {
        switchTopView("globe");
      }
      if (enterFollow) {
        engine.focusOnSatellite(idx, true);
      } else if (currentTopView === "pin") {
        engine.selectedIdx = idx;
      } else {
        engine.focusOnSatellite(idx, false);
      }
      if (openInspectorDrawer) {
        if (skyDomeCard.classList.contains("open")) {
          setPanelOpen(skyDomeCard, false, "flex");
        }
        setPanelOpen(inspector, true, "block");
        populateInspectorStatic(idx);
      }
      updateFollowButtonUI();
    }

    function populateInspectorStatic(idx) {
      const jd = window.OrbitalMath.msToJulianDate(simTimeMs);
      const st = sys.getSatelliteState(idx, jd);
      const gInfo = sys.groups[st.group] || { label: st.group, hex: "#00e5ff", desc: "" };
      const mdlSpec = window.SpacecraftLibrary.MODEL_SPECS[st.model] || window.SpacecraftLibrary.MODEL_SPECS.buro1440;

      document.getElementById("insp-badge").innerHTML = `
        <span class="chip-dot" style="background:${gInfo.hex}"></span>
        <span>${gInfo.label}</span>
      `;
      document.getElementById("insp-title").textContent = st.name;
      document.getElementById("insp-norad").textContent =
        `NORAD ID: ${st.norad} · ${COUNTRY_NAMES[st.country] || st.country} · Запуск: ${st.launchYear} г.`;

      const dossier = document.getElementById("insp-dossier");
      if (st.meta) {
        dossier.innerHTML = `
          <div><strong>Оператор:</strong> ${st.meta.operator}</div>
          <div><strong>Запуск:</strong> ${st.meta.date} · ${st.meta.site}</div>
          <div><strong>3D-платформа:</strong> ${mdlSpec.title}</div>
          <div style="margin-top:5px;">${st.meta.role}</div>
        `;
      } else {
        dossier.innerHTML = `
          <div><strong>Страна / Регион:</strong> ${COUNTRY_NAMES[st.country] || st.country}</div>
          <div><strong>3D-платформа:</strong> ${mdlSpec.title}</div>
          <div style="margin-top:5px;">${gInfo.desc}</div>
        `;
      }

      const posInVis = visibleIndices.indexOf(idx);
      document.getElementById("insp-step-pos").textContent =
        posInVis >= 0
          ? `КА ${posInVis + 1} из ${visibleIndices.length.toLocaleString("ru-RU")}`
          : "Выбран КА";
    }

    function updateInspectorLive(st) {
      if (!st || !inspector.classList.contains("open")) return;
      document.getElementById("tele-alt").innerHTML =
        `${st.altKm.toFixed(1)} <span class="tele-unit">км</span>`;
      document.getElementById("tele-vel").innerHTML =
        `${st.speedKmS.toFixed(2)} <span class="tele-unit">км/с</span>`;
      document.getElementById("tele-period").innerHTML =
        `${st.periodMin.toFixed(1)} <span class="tele-unit">мин</span>`;
      document.getElementById("tele-inc").innerHTML =
        `${st.incDeg.toFixed(2)}<span class="tele-unit">°</span>`;
      document.getElementById("tele-apsides").innerHTML =
        `${Math.round(st.perigeeKm)} / ${Math.round(st.apogeeKm)} <span class="tele-unit">км</span>`;
      const latS = st.latDeg >= 0 ? `${st.latDeg.toFixed(2)}° с.ш.` : `${(-st.latDeg).toFixed(2)}° ю.ш.`;
      const lonS = st.lonDeg >= 0 ? `${st.lonDeg.toFixed(2)}° в.д.` : `${(-st.lonDeg).toFixed(2)}° з.д.`;
      document.getElementById("tele-coords").textContent = `${latS}, ${lonS}`;
    }

    function updateFollowButtonUI() {
      const btnFollow = document.getElementById("btn-insp-follow");
      const isFollowing = engine.viewMode === "follow";
      btnFollow.classList.toggle("following", isFollowing);
      btnFollow.textContent = isFollowing ? "🌍 Открепить камеру (Глобус)" : "🎥 Лететь рядом (3D Орбита)";
    }

    document.getElementById("btn-insp-follow").addEventListener("click", () => {
      if (engine.selectedIdx < 0) return;
      if (engine.viewMode === "follow") {
        engine.setMode("globe");
      } else {
        engine.focusOnSatellite(engine.selectedIdx, true);
      }
      updateFollowButtonUI();
    });

    document.getElementById("btn-insp-hangar").addEventListener("click", () => {
      if (engine.selectedIdx >= 0) {
        engine.hangarModelKey = sys.modelKeys[engine.selectedIdx] || "iss";
      }
      switchTopView("hangar");
    });

    document.getElementById("insp-close").addEventListener("click", () => {
      setPanelOpen(inspector, false, "block");
      if (engine.viewMode === "follow") engine.setMode("globe");
      engine.selectedIdx = -1;
      updateFollowButtonUI();
    });

    document.getElementById("btn-step-prev").addEventListener("click", () => {
      if (visibleIndices.length === 0) return;
      let cur = visibleIndices.indexOf(engine.selectedIdx);
      cur = (cur - 1 + visibleIndices.length) % visibleIndices.length;
      selectSatellite(visibleIndices[cur], engine.viewMode === "follow");
    });

    document.getElementById("btn-step-next").addEventListener("click", () => {
      if (visibleIndices.length === 0) return;
      let cur = visibleIndices.indexOf(engine.selectedIdx);
      cur = (cur + 1) % visibleIndices.length;
      selectSatellite(visibleIndices[cur], engine.viewMode === "follow");
    });

    const featuredNorads = [25544, 68360, 59779, 37847, 47719, 56005, 20580];
    let featuredCursor = 0;
    document.getElementById("btn-quick-follow").addEventListener("click", () => {
      if (activeFilter !== "all" && visibleIndices.length > 0) {
        const curPos = visibleIndices.indexOf(engine.selectedIdx);
        const nextIdx = visibleIndices[(curPos + 1) % visibleIndices.length];
        selectSatellite(nextIdx, true);
      } else {
        const nid = featuredNorads[featuredCursor % featuredNorads.length];
        featuredCursor++;
        const idx = sys.noradToIndex.get(nid) ?? 0;
        selectSatellite(idx, true);
      }
    });

    document.getElementById("chk-orbit").addEventListener("change", (e) => {
      engine.showOrbitPath = e.target.checked;
    });
    document.getElementById("chk-footprint").addEventListener("change", (e) => {
      engine.showFootprint = e.target.checked;
    });

    // -------------------------------------------------------------------------
    // 7. INSTANT BILINGUAL SEARCH BAR
    // -------------------------------------------------------------------------
    const searchInput = document.getElementById("search-input");
    const searchResults = document.getElementById("search-results");
    const searchClear = document.getElementById("search-clear");

    searchInput.addEventListener("input", () => {
      const raw = searchInput.value.trim();
      searchClear.style.display = raw.length > 0 ? "block" : "none";
      if (raw.length < 1) {
        setPanelOpen(searchResults, false, "block");
        return;
      }

      const qLow = raw.toLowerCase();
      let aliasUp = null;
      for (const [k, v] of Object.entries(SEARCH_ALIASES)) {
        if (qLow.includes(k)) { aliasUp = v.toUpperCase(); break; }
      }
      const qUp = raw.toUpperCase();

      const matches = [];
      for (let i = 0; i < sys.count && matches.length < 18; i++) {
        const nmUp = sys.names[i].toUpperCase();
        const nidStr = String(sys.norad[i]);
        if (nmUp.includes(qUp) || nidStr.startsWith(raw) || (aliasUp && nmUp.includes(aliasUp))) {
          matches.push(i);
        }
      }

      if (matches.length === 0) {
        searchResults.innerHTML = `<div class="search-item"><span class="search-meta">Ничего не найдено по запросу «${raw}»</span></div>`;
      } else {
        searchResults.innerHTML = matches.map((idx) => {
          const g = sys.groups[sys.groupKeys[idx]] || { hex: "#fff" };
          const alt = Math.round(sys.perigeeKm[idx]);
          return `
            <div class="search-item" data-idx="${idx}">
              <div class="search-item-left">
                <span class="search-dot" style="background:${g.hex}"></span>
                <span class="search-name">${sys.names[idx]}</span>
              </div>
              <span class="search-meta">#${sys.norad[idx]} · ~${alt} км</span>
            </div>
          `;
        }).join("");

        searchResults.querySelectorAll(".search-item[data-idx]").forEach((el) => {
          el.addEventListener("click", () => {
            const idx = parseInt(el.dataset.idx, 10);
            setPanelOpen(searchResults, false, "block");
            if (sys.visibleMask[idx] < 0.5) {
              activeFilter = "all";
              activeOrbit = -1;
              document.querySelectorAll("[data-orbit]").forEach((b) => b.classList.toggle("active", b.dataset.orbit === "-1"));
              applyFilters();
            }
            selectSatellite(idx, true);
          });
        });
      }
      setPanelOpen(searchResults, true, "block");
    });

    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      searchClear.style.display = "none";
      setPanelOpen(searchResults, false, "block");
    });

    // -------------------------------------------------------------------------
    // 8. 3D HANGAR SHOWCASE PANEL (MINI-ARTICLES + WIKIPEDIA LINK + COSMONAUT!)
    // -------------------------------------------------------------------------
    function renderHangarPanel(selectedKey) {
      engine.hangarModelKey = selectedKey;
      engine.targetDist = selectedKey === "iss" ? 4.65 : 3.50;
      const listEl = document.getElementById("hangar-list");
      const specsEl = document.getElementById("hangar-specs");
      const specsMap = window.SpacecraftLibrary.MODEL_SPECS;

      listEl.innerHTML = Object.values(specsMap).map((sp) => `
        <div class="hangar-item ${sp.id === selectedKey ? "active" : ""}" data-mkey="${sp.id}">
          <div class="hangar-item-title">${sp.title}</div>
          <div class="hangar-item-sub">${sp.subtitle}</div>
        </div>
      `).join("");

      listEl.querySelectorAll(".hangar-item").forEach((el) => {
        el.addEventListener("click", () => renderHangarPanel(el.dataset.mkey));
      });

      const cur = specsMap[selectedKey] || specsMap.iss;
      const evaCnt = selectedKey === "iss" ? Math.round((meshes._eva_cosmonaut?.vertexCount || 0) / 3) : 0;
      const triCnt = Math.round((meshes[cur.id]?.high.vertexCount || 0) / 3) + evaCnt;
      const evaBadge = selectedKey === "iss"
        ? `<div style="margin-top:6px; font-size:11.5px; color:#8ef5ff;">👨‍🚀 Снаружи станции у фермы S0 и модуля Destiny работает космонавт в скафандре «Орлан-МКС» (приблизьте камеру!)</div>`
        : "";

      specsEl.innerHTML = `
        <div class="hangar-spec-heading">${cur.title}</div>
        <div style="color:#6ceeff; font-size:11.5px; margin-top:3px;">
          ${cur.orbitInfo} · ${cur.mass} · ${triCnt.toLocaleString("ru-RU")} полигонов
        </div>
        ${evaBadge}
        <div class="hangar-story">${cur.story || ""}</div>
        <ul>
          ${cur.features.map((f) => `<li>${f}</li>`).join("")}
        </ul>
        <div class="wiki-btn-wrap">
          <a href="${cur.wikiUrl}" target="_blank" rel="noopener noreferrer" class="btn-action primary" style="width:100%;">
            📖 Читать подробнее в Википедии ↗
          </a>
        </div>
      `;
    }

    // -------------------------------------------------------------------------
    // 9. BOTTOM TIMELINE SPARKLINE & ANALYTICS CHARTS
    // -------------------------------------------------------------------------
    function drawSparkline() {
      const c = document.getElementById("sparkline-canvas");
      if (!c) return;
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth || 360;
      const h = c.clientHeight || 44;
      c.width = w * dpr;
      c.height = h * dpr;
      const ctx = c.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const hist = sys.history;
      const maxVal = Math.max(...hist.map((p) => p[1]), sys.count);
      const n = hist.length;

      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * (w - 8) + 4;
        const val = i === n - 1 ? sys.count : hist[i][1];
        const y = h - 4 - (val / maxVal) * (h - 10);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#6ce8ff";
      ctx.lineWidth = 1.9;
      ctx.stroke();

      ctx.lineTo(w - 4, h - 2);
      ctx.lineTo(4, h - 2);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(0, 229, 255, 0.36)");
      grad.addColorStop(1, "rgba(0, 229, 255, 0.02)");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(w - 4, 6, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }

    function renderAnalyticsCharts() {
      const barsEl = document.getElementById("constellation-bars");
      const items = [
        { key: "starlink",   label: "SpaceX Starlink", color: "#d6e6ff" },
        { key: "other_comms",label: "Коммерческая связь (GEO / Kuiper / Qianfan)", color: "#57a3ff" },
        { key: "oneweb",     label: "Eutelsat OneWeb", color: "#ff9e38" },
        { key: "science",    label: "Наука, Погода и ДЗЗ", color: "#c27aff" },
        { key: "russia_all", label: "🇷🇺 Российская группировка (всего)", color: "#ff5c57" },
        { key: "gnss",       label: "Глобальная навигация (ГЛОНАСС / GPS / Galileo / BeiDou)", color: "#3df094" },
        { key: "buro1440",   label: "⚡ Бюро 1440 («Рассвет-1/2/3»)", color: "#00e5ff" },
        { key: "stations",   label: "Пилотируемые станции (МКС / Тяньгун)", color: "#ffdb3d" }
      ];
      barsEl.innerHTML = items.map((it) => {
        const cnt = countMatching(it.key, -1);
        const pct = Math.max(1.2, (cnt / sys.count) * 100);
        return `
          <div class="cbar-row" data-fkey="${it.key}">
            <div class="cbar-head">
              <span style="color:#eef4ff">${it.label}</span>
              <span style="font-family:var(--font-mono); color:${it.color}">${cnt.toLocaleString("ru-RU")} КА</span>
            </div>
            <div class="cbar-track">
              <div class="cbar-fill" style="width:${pct}%; background:${it.color}"></div>
            </div>
          </div>
        `;
      }).join("");

      barsEl.querySelectorAll(".cbar-row").forEach((row) => {
        row.addEventListener("click", () => {
          activeFilter = row.dataset.fkey;
          applyFilters();
          switchTopView("globe");
        });
      });

      const hc = document.getElementById("history-chart-canvas");
      if (hc) {
        const dpr = window.devicePixelRatio || 1;
        const w = hc.clientWidth || 480, h = hc.clientHeight || 220;
        hc.width = w * dpr; hc.height = h * dpr;
        const ctx = hc.getContext("2d");
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        const hist = sys.history;
        const maxV = Math.max(...hist.map((x) => x[1]), sys.count);
        const padL = 44, padR = 14, padT = 16, padB = 26;
        const cw = w - padL - padR, ch = h - padT - padB;

        ctx.strokeStyle = "rgba(255,255,255,0.09)";
        ctx.fillStyle = "#9ab0d0";
        ctx.font = "11px monospace";
        for (let g = 0; g <= 4; g++) {
          const y = padT + (g / 4) * ch;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
          const val = Math.round(maxV * (1 - g / 4));
          ctx.fillText(val >= 1000 ? (val / 1000).toFixed(1) + "k" : String(val), 4, y + 4);
        }

        ctx.beginPath();
        hist.forEach((pt, idx) => {
          const x = padL + (idx / (hist.length - 1)) * cw;
          const v = idx === hist.length - 1 ? sys.count : pt[1];
          const y = padT + ch - (v / maxV) * ch;
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.lineTo(padL + cw, padT + ch);
        ctx.lineTo(padL, padT + ch);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padT, 0, padT + ch);
        grad.addColorStop(0, "rgba(0,229,255,0.34)");
        grad.addColorStop(1, "rgba(0,229,255,0.01)");
        ctx.fillStyle = grad;
        ctx.fill();

        for (const yr of [1957, 1975, 1995, 2015, 2026]) {
          const x = padL + ((yr - 1957) / (2026 - 1957)) * cw;
          ctx.fillStyle = "#9ab0d0";
          ctx.fillText(String(yr), x - 14, h - 7);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 10. TIME-WARP CONTROLS, CLOCK & COUNTER
    // -------------------------------------------------------------------------
    function updateBottomCounter() {
      document.getElementById("active-count").textContent = visibleIndices.length.toLocaleString("ru-RU");
      const labelMap = {
        all: "активных спутников на орбите",
        buro1440: "спутников Бюро 1440 («Рассвет»)",
        russia_all: "российских аппаратов на орбите",
        country_US: "спутников США на орбите",
        country_GB: "спутников Великобритании",
        country_CN: "спутников Китая на орбите",
        country_EU: "спутников Европы / ESA",
        country_JP: "спутников Японии",
        country_IN: "спутников Индии",
        country_BR: "спутников Бразилии",
        country_TR: "спутников Турции",
        country_SA: "спутников Саудовской Аравии",
        starlink: "аппаратов SpaceX Starlink",
        oneweb: "аппаратов Eutelsat OneWeb",
        op_qianfan: "аппаратов Qianfan / G60",
        op_kuiper: "аппаратов Amazon Kuiper",
        op_iridium: "аппаратов Iridium NEXT",
        op_globalstar: "аппаратов Globalstar",
        op_orbcomm: "аппаратов Orbcomm",
        op_geo_intl: "ГСО-спутников связи (Intelsat / SES / Eutelsat)",
        op_ru_comms: "российских КА связи («Экспресс» / «Ямал» / «Гонец»)",
        gnss: "навигационных спутников GNSS",
        nav_glonass: "навигационных спутников ГЛОНАСС",
        nav_gps: "навигационных спутников GPS",
        nav_galileo: "навигационных спутников Galileo",
        nav_beidou: "навигационных спутников BeiDou",
        stations: "орбитальных станций",
        science: "научных и метеоспутников",
        sci_planet: "спутников ДЗЗ Planet Labs (Flock / Dove)",
        sci_spire: "спутников Spire Global (Lemur)",
        sci_ru_eo: "российских КА ДЗЗ и метео («Метеор» / «Канопус» / «Арктика-М»)",
        sci_cosmos: "спутников серии «Космос»",
        sci_telescopes: "телескопов и климатических КА",
        other_comms: "спутников коммерческой связи"
      };
      const i18n = window.OrbitaI18n;
      const ruLbl = labelMap[activeFilter] || "объектов на орбите";
      document.getElementById("active-label").textContent = i18n ? i18n.counterLabel(activeFilter, ruLbl) : ruLbl;
    }

    const playBtn = document.getElementById("btn-play");
    playBtn.addEventListener("click", () => {
      isPaused = !isPaused;
      playBtn.textContent = isPaused ? "▶" : "❚❚";
    });

    document.querySelectorAll("[data-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-speed]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        speedMult = parseFloat(btn.dataset.speed);
        if (isPaused) {
          isPaused = false;
          playBtn.textContent = "❚❚";
        }
      });
    });

    document.getElementById("btn-now").addEventListener("click", () => {
      simTimeMs = Date.now();
      speedMult = 1.0;
      isPaused = false;
      playBtn.textContent = "❚❚";
      document.querySelectorAll("[data-speed]").forEach((b) => b.classList.toggle("active", b.dataset.speed === "1"));
    });

    // -------------------------------------------------------------------------
    // 11. CELESTRAK LIVE SYNC & INSTALL MODAL
    // -------------------------------------------------------------------------
    const statusDot = document.getElementById("tle-status-dot");
    const statusText = document.getElementById("tle-status-text");

    async function triggerTleSync(force = false) {
      const res = await window.TleSync.syncLiveCatalog(sys, force, (state, msg) => {
        statusDot.classList.toggle("syncing", state === "syncing");
        statusText.textContent = msg;
      });
      if (res.updated > 0 || res.added > 0) {
        engine.syncCatalogBuffers();
        applyFilters();
        drawSparkline();
        if (force) showToast(`Орбиты синхронизированы: ${sys.count.toLocaleString("ru-RU")} КА`);
      } else if (force) {
        showToast("Используется актуальный встроенный каталог");
      }
    }

    document.getElementById("btn-sync-tle").addEventListener("click", () => triggerTleSync(true));

    const installModal = document.getElementById("install-modal");
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      document.getElementById("btn-pwa-direct").style.display = "inline-flex";
    });

    document.getElementById("btn-open-install").addEventListener("click", () => {
      setPanelOpen(morePopover, false, "flex");
      setPanelOpen(installModal, true, "flex");
    });
    document.getElementById("btn-close-install").addEventListener("click", () => {
      setPanelOpen(installModal, false, "flex");
    });
    document.getElementById("btn-pwa-direct").addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
      }
    });

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    // -------------------------------------------------------------------------
    // 11B. PIN OBSERVER: SKY DOME, 7-DAY PASSES + CLOUD FORECAST & RADIO TELECOM
    // -------------------------------------------------------------------------
    const pinPlaceTitle = document.getElementById("pin-place-title");
    const pinPlaceCoords = document.getElementById("pin-place-coords");
    const pinAddrInput = document.getElementById("pin-addr-input");
    const pinAddrResults = document.getElementById("pin-addr-results");
    const btnPinPickGlobe = document.getElementById("btn-pin-pick-globe");
    const btnPinMyGps = document.getElementById("btn-pin-my-gps");
    const btnPinClear = document.getElementById("btn-pin-clear");
    const btnPinClose = document.getElementById("btn-pin-close");
    const pinPresetChips = document.getElementById("pin-preset-chips");

    if (window.ObserverSkyComm) {
      skyDome = new window.ObserverSkyComm.SkyDomeRenderer(
        document.getElementById("sky-dome-canvas"),
        (satIdx) => {
          selectSatellite(satIdx, false, false);
          showToast(`🛰️ Выбран в небе: ${sys.names[satIdx]}`);
        }
      );

      // Render quick 1-click preset chips (localized RU / EN!)
      function renderPinPresetChips() {
        const featuredPresets = window.ObserverSkyComm.PRESET_PLACES.filter((p) => p.featured);
        pinPresetChips.innerHTML = featuredPresets.map((p, idx) => {
          const dispName = window.OrbitaI18n ? window.OrbitaI18n.cityLabel(p.name) : p.name;
          return `
            <button class="pin-preset-chip ${idx === 0 ? "active" : ""}" data-plat="${p.lat}" data-plon="${p.lon}" data-pname="${p.name}">
              ${dispName}
            </button>
          `;
        }).join("");

        pinPresetChips.querySelectorAll(".pin-preset-chip").forEach((chip) => {
          chip.addEventListener("click", () => {
            const lat = parseFloat(chip.dataset.plat);
            const lon = parseFloat(chip.dataset.plon);
            setPinLocation(lat, lon, chip.dataset.pname, true);
          });
        });
      }
      renderPinPresetChips();
    }

    function formatLocalTimeRu(ms, lonDeg) {
      // Accurate Russian civil UTC offsets (SPb, Moscow, Simferopol, Murmansk = UTC+3; Vladivostok = UTC+10)
      let tzOffsetHours = Math.round(lonDeg / 15);
      if (lonDeg >= 27.0 && lonDeg < 44.0) tzOffsetHours = 3;
      else if (lonDeg >= 44.0 && lonDeg < 52.0) tzOffsetHours = 4;
      else if (lonDeg >= 52.0 && lonDeg < 66.0) tzOffsetHours = 5;
      else if (lonDeg >= 66.0 && lonDeg < 80.0) tzOffsetHours = 6;
      else if (lonDeg >= 80.0 && lonDeg < 97.0) tzOffsetHours = 7;
      else if (lonDeg >= 97.0 && lonDeg < 114.0) tzOffsetHours = 8;
      else if (lonDeg >= 114.0 && lonDeg < 127.0) tzOffsetHours = 9;
      else if (lonDeg >= 127.0 && lonDeg < 142.0) tzOffsetHours = 10;
      else if (lonDeg >= 142.0 && lonDeg < 155.0) tzOffsetHours = 11;
      else if (lonDeg >= 155.0 && lonDeg <= 180.0) tzOffsetHours = 12;

      const localDate = new Date(ms + tzOffsetHours * 3600000);
      const pad = (n) => String(n).padStart(2, "0");
      const nowLocal = new Date(Date.now() + tzOffsetHours * 3600000);
      const sameDay =
        localDate.getUTCFullYear() === nowLocal.getUTCFullYear() &&
        localDate.getUTCMonth() === nowLocal.getUTCMonth() &&
        localDate.getUTCDate() === nowLocal.getUTCDate();
      const tomorrow = new Date(nowLocal.getTime() + 86400000);
      const isTomorrow =
        localDate.getUTCFullYear() === tomorrow.getUTCFullYear() &&
        localDate.getUTCMonth() === tomorrow.getUTCMonth() &&
        localDate.getUTCDate() === tomorrow.getUTCDate();

      const months = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
      const dayLabel = sameDay
        ? "Сегодня"
        : (isTomorrow ? "Завтра" : `${localDate.getUTCDate()} ${months[localDate.getUTCMonth()]}`);
      const sign = tzOffsetHours >= 0 ? `+${tzOffsetHours}` : `${tzOffsetHours}`;
      return {
        dayLabel,
        hhmm: `${pad(localDate.getUTCHours())}:${pad(localDate.getUTCMinutes())}`,
        tzBadge: `UTC${sign}`
      };
    }

    function updatePinHeaderUI() {
      const hasPin = !!engine.userLocation;
      btnPinClear.style.display = hasPin ? "inline-flex" : "none";
      if (!hasPin) {
        pinPlaceTitle.textContent = "Булавка не установлена";
        pinPlaceCoords.textContent = "Выберите город, адрес или кликните на карту";
        pinPresetChips.querySelectorAll(".pin-preset-chip").forEach((c) => c.classList.remove("active"));
        return;
      }
      pinPlaceTitle.textContent = pinState.title;
      const ns = pinState.lat >= 0 ? `${pinState.lat.toFixed(2)}° с.ш.` : `${(-pinState.lat).toFixed(2)}° ю.ш.`;
      const ew = pinState.lon >= 0 ? `${pinState.lon.toFixed(2)}° в.д.` : `${(-pinState.lon).toFixed(2)}° з.д.`;
      pinPlaceCoords.textContent = `${ns}, ${ew}`;

      if (weatherService) {
        document.getElementById("pin-yandex-radar").href = weatherService.getYandexRadarUrl(pinState.lat, pinState.lon);
      }
      pinPresetChips.querySelectorAll(".pin-preset-chip").forEach((c) => {
        const d = Math.hypot(parseFloat(c.dataset.plat) - pinState.lat, parseFloat(c.dataset.plon) - pinState.lon);
        c.classList.toggle("active", d < 0.25);
      });
    }

    function clearPinLocation() {
      engine.userLocation = null;
      engine.activeCommLinkIndices = [];
      engine.pinPickMode = false;
      btnPinPickGlobe.classList.remove("picking");
      btnMyLoc.classList.remove("loc-active");
      pinState.selectedPassIdx = -1;
      pinState.lastScan = null;
      if (skyDome) skyDome.activePass = null;
      document.getElementById("sky-dome-pass-banner").style.display = "none";
      updatePinHeaderUI();
      applyFilters();
      showToast("📍 Булавка убрана с 3D-глобуса");
    }

    btnPinClear.addEventListener("click", clearPinLocation);
    btnPinClose.addEventListener("click", () => switchTopView("globe"));

    function setPinLocation(lat, lon, title, flyCamera = true) {
      pinState.lat = Math.max(-89.5, Math.min(89.5, lat));
      pinState.lon = ((lon + 540) % 360) - 180;
      pinState.title = title || window.ObserverSkyComm.nearestOfflinePlaceLabel(pinState.lat, pinState.lon);
      pinState.selectedPassIdx = -1;
      if (skyDome) skyDome.activePass = null;
      document.getElementById("sky-dome-pass-banner").style.display = "none";

      const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
      engine.userLocation = { latDeg: pinState.lat, lonDeg: pinState.lon };
      if (flyCamera) {
        engine.flyToGeoLocation(pinState.lat, pinState.lon, jdNow);
      }
      updatePinHeaderUI();
      applyFilters();
      refreshPinFullAnalysis();
    }

    // Click on 3D Earth Globe to place Pin!
    btnPinPickGlobe.addEventListener("click", () => {
      engine.pinPickMode = !engine.pinPickMode;
      btnPinPickGlobe.classList.toggle("picking", engine.pinPickMode);
      if (engine.pinPickMode) {
        showToast("📌 Кликните в любое место на 3D-Земле, чтобы поставить булавку");
      }
    });

    engine.onEarthPick = async (latDeg, lonDeg) => {
      engine.pinPickMode = false;
      btnPinPickGlobe.classList.remove("picking");
      const prelim = window.ObserverSkyComm.nearestOfflinePlaceLabel(latDeg, lonDeg);
      setPinLocation(latDeg, lonDeg, prelim, false);
      showToast(`📍 Булавка установлена: ${prelim}`);
      const exactTitle = await window.ObserverSkyComm.reverseGeocodeLabel(latDeg, lonDeg);
      if (Math.hypot(pinState.lat - latDeg, pinState.lon - lonDeg) < 0.02) {
        pinState.title = exactTitle;
        updatePinHeaderUI();
      }
    };

    btnPinMyGps.addEventListener("click", () => btnMyLoc.click());

    // Address / City Search Input with Debounce
    let addrTimer = null;
    pinAddrInput.addEventListener("input", () => {
      const q = pinAddrInput.value.trim();
      if (addrTimer) clearTimeout(addrTimer);
      if (q.length < 1) {
        pinAddrResults.classList.remove("open");
        return;
      }
      addrTimer = setTimeout(async () => {
        const hits = await window.ObserverSkyComm.searchPlaces(q);
        if (!hits.length) {
          pinAddrResults.innerHTML = `<div class="search-item"><span class="search-meta">Адрес не найден</span></div>`;
        } else {
          pinAddrResults.innerHTML = hits.map((h, i) => `
            <div class="search-item" data-hidx="${i}">
              <div class="search-item-left">
                <span>📍</span>
                <span class="search-name">${h.name}</span>
              </div>
              <span class="search-meta">${h.sub || ""}</span>
            </div>
          `).join("");
          pinAddrResults.querySelectorAll(".search-item[data-hidx]").forEach((el) => {
            el.addEventListener("click", () => {
              const item = hits[parseInt(el.dataset.hidx, 10)];
              pinAddrInput.value = "";
              pinAddrResults.classList.remove("open");
              setPinLocation(item.lat, item.lon, item.name, true);
              showToast(`📍 Выбрана точка: ${item.name}`);
            });
          });
        }
        pinAddrResults.classList.add("open");
      }, 240);
    });

    // Pin Globe Scope Switcher ("Сейчас над точкой" | "Видимые глазом")
    document.querySelectorAll("[data-pin-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pinState.scope = btn.dataset.pinScope;
        document.querySelectorAll("[data-pin-scope]").forEach((b) => {
          b.classList.toggle("active", b.dataset.pinScope === pinState.scope);
        });
        applyFilters();
        updateLivePinUI();
      });
    });

    // Pin Sub-tabs ("🔭 Небо и пролёты" vs "📡 Связь и Навигация")
    document.querySelectorAll("[data-pin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pinState.tab = btn.dataset.pinTab;
        document.querySelectorAll("[data-pin-tab]").forEach((b) => {
          b.classList.toggle("active", b.dataset.pinTab === pinState.tab);
        });
        document.getElementById("pin-tab-sky").style.display = pinState.tab === "sky" ? "flex" : "none";
        document.getElementById("pin-tab-comm").style.display = pinState.tab === "comm" ? "flex" : "none";
        if (pinState.tab === "sky") {
          engine.activeCommLinkIndices = [];
          setPanelOpen(skyDomeCard, true, "flex");
        } else {
          setPanelOpen(skyDomeCard, false, "flex");
          updateLivePinUI();
          if (pinState.timeline24h) {
            window.ObserverSkyComm.drawComm24hChart(document.getElementById("pin-comm-24h-canvas"), pinState.timeline24h);
          }
        }
      });
    });

    // Sky Dome Window Controls
    document.getElementById("btn-toggle-skydome").addEventListener("click", () => {
      const opening = !skyDomeCard.classList.contains("open");
      if (opening) setPanelOpen(inspector, false, "block");
      setPanelOpen(skyDomeCard, opening, "flex");
    });
    document.getElementById("btn-skydome-close").addEventListener("click", () => {
      setPanelOpen(skyDomeCard, false, "flex");
    });
    let skyDomeResizeRaf = null;
    function smoothRedrawSkyDomeDuringTransition() {
      if (skyDomeResizeRaf) cancelAnimationFrame(skyDomeResizeRaf);
      const tEnd = performance.now() + 640;
      const step = () => {
        if (skyDome && pinState.lastScan && skyDomeCard.classList.contains("open")) {
          skyDome.render(pinState.lastScan, engine.selectedIdx);
        }
        if (performance.now() < tEnd) {
          skyDomeResizeRaf = requestAnimationFrame(step);
        } else {
          skyDomeResizeRaf = null;
        }
      };
      skyDomeResizeRaf = requestAnimationFrame(step);
    }

    document.getElementById("btn-skydome-size").addEventListener("click", () => {
      const exp = skyDomeCard.classList.toggle("expanded");
      const btn = document.getElementById("btn-skydome-size");
      btn.textContent = exp ? "⤡" : "⤢";
      btn.title = exp ? "Свернуть карту неба" : "Увеличить карту неба";
      smoothRedrawSkyDomeDuringTransition();
    });

    document.getElementById("chk-skydome-all").addEventListener("change", (e) => {
      if (skyDome) {
        skyDome.showDimShadowed = e.target.checked;
        if (pinState.lastScan) skyDome.render(pinState.lastScan, engine.selectedIdx);
      }
    });

    document.getElementById("chk-only-clear-passes").addEventListener("change", (e) => {
      pinState.onlyClearPasses = e.target.checked;
      renderPasses7dList();
    });

    async function refreshPinFullAnalysis() {
      if (!window.ObserverSkyComm) return;
      updatePinHeaderUI();
      updateLivePinUI();

      // 1. Compute 24h Radio Coverage Timeline immediately
      pinState.timeline24h = window.ObserverSkyComm.computeComm24hTimeline(sys, pinState.lat, pinState.lon, Date.now());
      if (pinState.tab === "comm") {
        window.ObserverSkyComm.drawComm24hChart(document.getElementById("pin-comm-24h-canvas"), pinState.timeline24h);
      }

      // 2. Fetch 7-day 3-layer Cloud & Precipitation Forecast + Compute 7-day Visible Passes
      document.getElementById("pin-sky-status").textContent = "Обновление прогноза облачности и расчёт пролётов...";
      const latSnapshot = pinState.lat, lonSnapshot = pinState.lon;
      const weather = weatherService ? await weatherService.fetch7DayHourly(latSnapshot, lonSnapshot) : null;
      if (Math.hypot(pinState.lat - latSnapshot, pinState.lon - lonSnapshot) > 0.05) return;

      pinState.weather = weather;
      pinState.passes7d = window.ObserverSkyComm.computeVisiblePasses7Days(
        sys, pinState.lat, pinState.lon, Date.now(), weather
      );

      renderWeatherCardUI();
      renderPasses7dList();
    }

    function renderWeatherCardUI() {
      const statusEl = document.getElementById("pin-sky-status");
      const detailEl = document.getElementById("pin-cloud-detail");
      const winEl = document.getElementById("pin-clear-windows");
      const scan = pinState.lastScan;

      const sunTxt = scan
        ? (scan.sunElDeg < -12
            ? "🌑 Ночь (идеально для наблюдений)"
            : scan.sunElDeg < -4.5
              ? "🌆 Сумерки (отлично видны яркие КА)"
              : "☀️ Светлое время суток (глазом не видно)")
        : "";

      if (pinState.weather && pinState.weather.online) {
        const wNow = pinState.weather.getAtMs(simTimeMs) || pinState.weather.getAtMs(Date.now());
        if (wNow) {
          const skyIcon = wNow.eff <= 30 ? "🌟 Ясно" : (wNow.eff <= 68 ? "🌤 Переменная облачность" : "☁️ Пасмурно");
          statusEl.textContent = `${skyIcon} (${wNow.eff}%) · ${wNow.temp >= 0 ? "+" : ""}${wNow.temp}°C · ${sunTxt}`;
          detailEl.textContent = `Нижний ярус туч: ${wNow.low}% · Осадки: ${wNow.precip}% (модель ECMWF / ICON)`;
        } else {
          statusEl.textContent = `Метеопрогноз загружен · ${sunTxt}`;
        }

        const clearWins = window.ObserverSkyComm.findClearNightWindows(
          pinState.lat, pinState.lon, pinState.weather, Date.now()
        );
        if (clearWins.length > 0) {
          const items = clearWins.slice(0, 3).map((cw) => {
            const t0 = formatLocalTimeRu(cw.startMs, pinState.lon);
            const t1 = formatLocalTimeRu(cw.endMs, pinState.lon);
            return `<strong>${t0.dayLabel} ${t0.hhmm}–${t1.hhmm}</strong> (облака ~${cw.minCloud}%)`;
          });
          winEl.innerHTML = `✨ <strong>Ближайшие ночные прояснения:</strong> ${items.join(" · ")}`;
        } else {
          winEl.innerHTML = `☁️ На ближайшие ночи плотная облачность — ловите редкие просветы по радару осадков.`;
        }
      } else {
        statusEl.textContent = sunTxt || "Автономный астрономический расчёт";
        detailEl.textContent = "Оффлайн-режим: расчёт пролётов без онлайн-сводки облачности";
        winEl.innerHTML = "";
      }
    }

    function renderPasses7dList() {
      const listEl = document.getElementById("pin-passes-list");
      let passes = pinState.passes7d || [];
      if (pinState.onlyClearPasses) {
        passes = passes.filter((p) => p.weatherTier === "ideal" || p.weatherTier === "partly");
      }

      if (passes.length === 0) {
        listEl.innerHTML = `
          <div class="pin-sat-row" style="cursor:default;">
            <div class="pin-row-meta">
              ${pinState.onlyClearPasses
                ? "В ближайшие 7 дней нет ночных пролётов с ясной погодой — снимите галочку «Только с прояснением», чтобы увидеть все пролёты."
                : "В ближайшие 7 дней над этой широтой нет ночных освещённых пролётов ярких КА (например, идёт полярный день или полярная ночь)."}
            </div>
          </div>
        `;
        return;
      }

      listEl.innerHTML = passes.slice(0, 26).map((p, idx) => {
        const tMax = formatLocalTimeRu(p.maxMs, pinState.lon);
        let wBadge = `<span class="pin-row-badge ideal">Яркий пролёт</span>`;
        if (p.weatherTier === "ideal") {
          wBadge = `<span class="pin-row-badge ideal">🌟 Ясно (${p.weather.eff}%)</span>`;
        } else if (p.weatherTier === "partly") {
          wBadge = `<span class="pin-row-badge partly">🌤 Облака ${p.weather.eff}%</span>`;
        } else if (p.weatherTier === "cloudy") {
          wBadge = `<span class="pin-row-badge cloudy">☁️ Пасмурно ${p.weather.eff}%</span>`;
        }
        const eclTxt = p.eclipseEntryPt ? ` · 🌑 Уйдёт в тень на ${Math.round(p.eclipseEntryPt.elDeg)}° (${p.eclipseEntryPt.compass})` : "";
        const isIss = p.norad === 25544;
        const appColor = p.appearance?.colorHex || "#ffe680";
        const appHint = p.appearance?.hint || "";
        return `
          <div class="pin-pass-card ${pinState.selectedPassIdx === idx ? "active" : ""}" data-pidx="${idx}">
            <div class="pin-row-top">
              <span class="pin-row-name">${isIss ? "⭐ " : ""}${tMax.dayLabel}, ${tMax.hhmm} — ${p.name}</span>
              ${wBadge}
            </div>
            <div class="pin-row-meta">
              Макс. высота <strong>${p.maxEl}° (${p.maxCompass})</strong> · ${p.riseCompass} → ${p.setCompass} · ${p.durationMin} мин · блеск <strong>${p.mag.toFixed(1)}m</strong>${eclTxt}
              ${appHint ? `<br/><span style="color:#d8e9ff;"><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${appColor};box-shadow:0 0 6px ${appColor};margin-right:5px;vertical-align:middle;"></i>${appHint}</span>` : ""}
            </div>
          </div>
        `;
      }).join("");

      listEl.querySelectorAll(".pin-pass-card").forEach((card) => {
        card.addEventListener("click", () => {
          const pIdx = parseInt(card.dataset.pidx, 10);
          pinState.selectedPassIdx = pIdx;
          const chosen = passes[pIdx];
          renderPasses7dList();

          // Show trajectory arc on Starry Sky Dome & offer 1-click time jump!
          if (skyDome) {
            skyDome.activePass = chosen;
            setPanelOpen(inspector, false, "block");
            setPanelOpen(skyDomeCard, true, "flex");
            const tMax = formatLocalTimeRu(chosen.maxMs, pinState.lon);
            const banner = document.getElementById("sky-dome-pass-banner");
            banner.style.display = "flex";
            banner.innerHTML = `
              <span>Дуга: <strong>${chosen.name}</strong> (${tMax.dayLabel} ${tMax.hhmm}, макс. ${chosen.maxEl}°)</span>
              <button class="pin-mini-btn js-jump-pass-time">⏱ Смотреть пролёт</button>
            `;
            banner.querySelector(".js-jump-pass-time").addEventListener("click", () => {
              simTimeMs = chosen.riseMs;
              speedMult = 20.0;
              isPaused = false;
              playBtn.textContent = "❚❚";
              document.querySelectorAll("[data-speed]").forEach((b) => b.classList.toggle("active", b.dataset.speed === "20"));
              selectSatellite(chosen.satIdx, false, false);
              showToast(`⏱ Перенесено на восход ${chosen.name} (скорость 20×)`);
            });
          }
        });
      });
    }

    function updateLivePinUI() {
      if (currentTopView !== "pin" || !engine.userLocation || !window.ObserverSkyComm) return;
      const jd = window.OrbitalMath.msToJulianDate(simTimeMs);
      const scan = window.ObserverSkyComm.scanOverheadNow(sys, pinState.lat, pinState.lon, jd);
      pinState.lastScan = scan;

      applyFilters();

      if (pinState.tab === "sky") {
        const listToShow = pinState.scope === "visible"
          ? scan.above.filter((s) => s.norad === 25544 || (s.sunlit && s.mag <= 4.5))
          : scan.above;
        document.getElementById("pin-now-count").textContent = `${listToShow.length} КА`;
        const overEl = document.getElementById("pin-overhead-list");
        if (listToShow.length === 0) {
          overEl.innerHTML = `<div class="pin-sat-row"><div class="pin-row-meta">${
            pinState.scope === "visible"
              ? "Сейчас над точкой нет освещённых ярких спутников — переключитесь на «Сейчас над точкой», чтобы увидеть все пролетающие КА"
              : "Сейчас над точкой (>25°) нет активных КА"
          }</div></div>`;
        } else {
          overEl.innerHTML = listToShow.slice(0, 18).map((s) => {
            const flag = (COUNTRY_NAMES[s.country] || s.country).split(" ")[0];
            const visBadge = s.nakedEyeNow
              ? `<span class="pin-row-badge eye">👁 Виден глазом (${s.mag.toFixed(1)}m)</span>`
              : (s.sunlit
                  ? `<span class="pin-row-badge partly">☀️ Освещён · выс. ${Math.round(s.elDeg)}°</span>`
                  : `<span class="pin-row-badge cloudy">🌑 В тени · выс. ${Math.round(s.elDeg)}°</span>`);
            const appColor = s.appearance?.colorHex || "#d8e8ff";
            const appHint = s.appearance?.hint || "";
            return `
              <div class="pin-sat-row" data-sidx="${s.index}">
                <div class="pin-row-top">
                  <span class="pin-row-name">${flag} ${s.name}</span>
                  ${visBadge}
                </div>
                <div class="pin-row-meta">
                  Компас: <strong>${s.compass} (${Math.round(s.azDeg)}°)</strong> · Высота: <strong>${Math.round(s.elDeg)}°</strong> · ${s.altKm.toLocaleString("ru-RU")} км · ${s.role}
                  ${appHint ? `<br/><span style="color:#d8e9ff;"><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${appColor};box-shadow:0 0 6px ${appColor};margin-right:5px;vertical-align:middle;"></i>${appHint}</span>` : ""}
                </div>
              </div>
            `;
          }).join("");

          overEl.querySelectorAll(".pin-sat-row[data-sidx]").forEach((row) => {
            row.addEventListener("click", () => {
              const sIdx = parseInt(row.dataset.sidx, 10);
              selectSatellite(sIdx, false, !skyDomeCard.classList.contains("open"));
            });
          });
        }

        if (skyDome && skyDomeCard.classList.contains("open")) {
          skyDome.render(scan, engine.selectedIdx);
          const shownCnt = skyDome.lastRenderedCount || 0;
          document.getElementById("sky-dome-subtitle").textContent =
            `${pinState.title} · Видимых на куполе: ${shownCnt} КА (выше 25°: ${scan.above.length})`;
        }
      } else {
        // Radio Telecom & GNSS Navigation Live Snapshot
        const comm = window.ObserverSkyComm.computeCommSnapshot(sys, pinState.lat, pinState.lon, jd);
        const bk = comm.buckets;
        const cards = [
          { key: "buro1440", title: "⚡ Бюро 1440 («Рассвет»)", b: bk.buro1440, mask: ">15°" },
          { key: "starlink", title: "🛰️ SpaceX Starlink",      b: bk.starlink, mask: ">20°" },
          { key: "oneweb",   title: "🌐 Eutelsat OneWeb",      b: bk.oneweb,   mask: ">15°" },
          { key: "geo",      title: "📡 ГСО (Экспресс / Ямал)", b: bk.geo,      mask: ">8°" },
          { key: "heo_ru",   title: "❄️ Арктика-М (Молния)",    b: bk.heo_ru,   mask: ">15°" },
          { key: "glonass",  title: "🧭 ГЛОНАСС (РФ)",          b: bk.glonass,  mask: ">15°" }
        ];

        const activeBucket = bk[pinState.activeCommGroup] || bk.buro1440;
        engine.activeCommLinkIndices = activeBucket.indices || [];

        const cardsEl = document.getElementById("pin-comm-cards");
        cardsEl.innerHTML = cards.map((c) => {
          const cnt = c.b.count;
          const pingStr = c.b.pingMs !== null && c.b.pingMs !== undefined
            ? `~${c.b.pingMs} мс`
            : (c.key === "glonass" && cnt > 0 ? `макс. ${Math.round(c.b.maxEl)}°` : "нет КА");
          const statusSub = cnt > 0
            ? `На связи (${c.mask}): макс. ${Math.round(c.b.maxEl)}° · ${Math.round(c.b.minSlantKm).toLocaleString("ru-RU")} км`
            : (c.key === "geo" && Math.abs(pinState.lat) > 76
                ? "ГСО скрыта за кривизной Земли!"
                : "Ожидание пролёта следующего КА");
          return `
            <div class="pin-comm-card ${pinState.activeCommGroup === c.key ? "active" : ""}" data-ckey="${c.key}">
              <div class="pin-comm-title">
                <span>${c.title}</span>
              </div>
              <div class="pin-comm-val">${cnt} КА · <span style="color:#7ef7b8; font-size:12.5px;">${pingStr}</span></div>
              <div class="pin-comm-sub">${statusSub}</div>
            </div>
          `;
        }).join("");

        cardsEl.querySelectorAll(".pin-comm-card").forEach((el) => {
          el.addEventListener("click", () => {
            pinState.activeCommGroup = el.dataset.ckey;
            updateLivePinUI();
          });
        });

        // GNSS Navigation Geometry (GLONASS + GPS/Galileo/BeiDou above 15° + exact GDOP/PDOP!)
        const gnssEl = document.getElementById("pin-gnss-box");
        const dop = comm.dop;
        const qual = !dop
          ? "Недостаточно КА (<4)"
          : (dop.pdop < 1.8 ? "Идеальная геометрия (БПЛА / геодезия)" : dop.pdop < 3.0 ? "Хорошая точность" : "Умеренная точность");
        gnssEl.innerHTML = `
          <div style="color:#fff; font-weight:600; display:flex; justify-content:space-between;">
            <span>🧭 Навигация ГЛОНАСС + GPS (>15°)</span>
            <span style="color:#3df094; font-family:var(--font-mono);">${bk.gnssAll.count} КА (РФ: ${bk.glonass.count})</span>
          </div>
          <div style="margin-top:3px;">
            Статус: <strong style="color:#eafff4;">${qual}</strong>${comm.estPosAccuracyM ? ` · Оценка СКО: <strong>~${comm.estPosAccuracyM} м</strong>` : ""}
          </div>
          ${dop ? `<div style="margin-top:2px; font-family:var(--font-mono); font-size:11px; color:#9ceeff;">GDOP ${dop.gdop.toFixed(2)} · PDOP ${dop.pdop.toFixed(2)} · HDOP ${dop.hdop.toFixed(2)}</div>` : ""}
        `;
      }
    }

    // -------------------------------------------------------------------------
    // 12. SUBTLE 3D ALTITUDE SCALE LABELS UPDATER & MAIN RENDER LOOP
    // -------------------------------------------------------------------------
    function updateAltitudeScaleLabels() {
      const projs = engine.getScaleLabelProjections();
      for (let i = 0; i < altTagPool.length; i++) {
        const el = altTagPool[i];
        if (i < projs.length) {
          const p = projs[i];
          el.style.display = "block";
          el.style.left = `${p.x.toFixed(1)}px`;
          el.style.top = `${p.y.toFixed(1)}px`;
          const lbl = window.OrbitaI18n ? window.OrbitaI18n.altRingLabel(p.label) : p.label;
          if (el.textContent !== lbl) el.textContent = lbl;
        } else {
          el.style.display = "none";
        }
      }
    }

    syncSettingsToEngineAndDOM();
    if (window.OrbitaI18n) syncLanguageUI();
    applyFilters();
    drawSparkline();
    window.addEventListener("resize", drawSparkline);

    setTimeout(() => triggerTleSync(false), 450);

    let uiThrottle = 0;
    let pinThrottle = 0;
    function animate(nowPerf) {
      const dtRealSec = Math.min(0.1, (nowPerf - lastFramePerf) / 1000.0);
      lastFramePerf = nowPerf;
      const elapsedSec = (nowPerf - appStartPerf) / 1000.0;

      if (!isPaused) {
        simTimeMs += dtRealSec * 1000.0 * speedMult;
      }

      const jd = window.OrbitalMath.msToJulianDate(simTimeMs);
      sys.propagateAll(jd);
      const selState = engine.render(jd, dtRealSec, elapsedSec);

      updateAltitudeScaleLabels();

      uiThrottle += dtRealSec;
      if (uiThrottle > 0.065) {
        uiThrottle = 0;
        if (selState) updateInspectorLive(selState);
        if (currentTopView === "pin" && pinState.tab === "sky" && skyDome && skyDomeCard.classList.contains("open") && pinState.lastScan) {
          // Smooth 15 FPS updates on the Starry Sky Dome when time-warping!
          const liveScan = window.ObserverSkyComm.scanOverheadNow(sys, pinState.lat, pinState.lon, jd);
          pinState.lastScan = liveScan;
          skyDome.render(liveScan, engine.selectedIdx);
        }
        const d = new Date(simTimeMs);
        const pad = (n) => String(n).padStart(2, "0");
        document.getElementById("sim-clock").textContent =
          `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;
      }

      pinThrottle += dtRealSec;
      if (pinThrottle > 0.75) {
        pinThrottle = 0;
        if (currentTopView === "pin") {
          updateLivePinUI();
          renderWeatherCardUI();
        }
      }

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  });
})();
