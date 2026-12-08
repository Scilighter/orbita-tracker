/**
 * ORBITA — Application Controller (v3 — Layers Tab, Altitude Scale Overlay, Space Ambient Audio,
 * Rich Hangar Articles + Wikipedia Links, Airy Liquid Glass & Multi-Hardware Adaptive Loop)
 */
(function () {
  "use strict";

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const COUNTRY_NAMES = {
    RU: "🇷🇺 Россия",
    US: "🇺🇸 США",
    CN: "🇨🇳 Китай",
    EU: "🇪🇺 Европа (ESA)",
    GB: "🇬🇧 Великобритания",
    JP: "🇯🇵 Япония",
    IN: "🇮🇳 Индия",
    KR: "🇰🇷 Южная Корея",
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
    "уанвеб": "ONEWEB",
    "лро": "LRO",
    "луна": "LRO",
    "цюэцяо": "QUEQIAO",
    "тяньду": "TIANDU",
    "чандраян": "CHANDRAYAAN",
    "данури": "DANURI",
    "капстоун": "CAPSTONE",
    "артемис": "ARTEMIS"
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
    const earthSys = new window.OrbitalMath.OrbitalSystem(window.SAT_CATALOG);
    const moonSys = window.MOON_CATALOG ? new window.OrbitalMath.OrbitalSystem(window.MOON_CATALOG) : null;
    let sys = earthSys;
    let activeBody = "earth"; // "earth" | "moon"
    const isMoonBody = () => activeBody === "moon";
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
    let activeGroundCenter = null;
    let activeGcPhotoView = "ext";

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
      satDetail: "max",
      modelDistance: "far",
      earthDetail: "ultra",
      opticalFx: "on",
      uiStyle: "liquid"
    };

    const SETTINGS_STORAGE_KEY = "orbita_settings_v1";
    function loadSavedSettings() {
      try {
        const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch (_) {
        return null;
      }
    }
    function saveCurrentSettings() {
      try {
        const volEl = document.getElementById("music-vol-slider");
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({
          userSettings,
          layers: engine.layers,
          musicVol: volEl ? parseInt(volEl.value, 10) : 22
        }));
      } catch (_) {}
    }

    const savedState = loadSavedSettings();
    if (savedState && savedState.userSettings) {
      const s = savedState.userSettings;
      if (s.satDetail === "low") userSettings.satDetail = "normal";
      else if (s.satDetail === "normal" || s.satDetail === "high" || s.satDetail === "max") userSettings.satDetail = s.satDetail;
      if (s.modelDistance === "near" || s.modelDistance === "medium" || s.modelDistance === "far") userSettings.modelDistance = s.modelDistance;
      if (s.earthDetail === "standard" || s.earthDetail === "ultra") userSettings.earthDetail = s.earthDetail;
      if (s.opticalFx === "on" || s.opticalFx === "off") userSettings.opticalFx = s.opticalFx;
      if (s.uiStyle === "liquid" || s.uiStyle === "classic") userSettings.uiStyle = s.uiStyle;
    }

    let forcePropagateOnce = true;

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

    function isEn() {
      return !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    }
    function nLoc() {
      return isEn() ? "en-US" : "ru-RU";
    }
    function dispSatName(raw) {
      return window.OrbitaI18n ? window.OrbitaI18n.satName(raw) : raw;
    }

    function toggleZenMode() {
      const isZen = document.body.classList.toggle("zen-mode");
      zenBtn.textContent = isZen ? "👁" : "⛶";
      zenBtn.title = isZen
        ? (isEn() ? "Restore UI (H or Esc)" : "Вернуть интерфейс (клавиша H или Esc)")
        : (isEn() ? "Clean View — Hide UI (H)" : "Чистый экран — скрыть интерфейс (клавиша H)");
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
      } else if ((e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (engine.isPanned()) {
          engine.resetPan(false);
          showToast(isEn() ? "🏠 Camera focus re-centered" : "🏠 Фокус камеры возвращён в центр");
        }
      } else if (e.key === "Escape") {
        if (engine.panMode) {
          engine.setPanMode(false);
        } else if (document.body.classList.contains("zen-mode")) {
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

    // Wire up Layers checkboxes (restore saved state first if present)
    const layerInputs = [
      ["lyr-alt-scale", "altitudeScale"],
      ["lyr-models3d", "models3D"],
      ["lyr-trails", "trails"],
      ["lyr-clouds", "clouds"],
      ["lyr-night", "nightLights"],
      ["lyr-terminator", "terminatorRing"],
      ["lyr-ground-centers", "groundCenters"],
      ["lyr-graticule", "graticule"]
    ];
    if (savedState && savedState.layers) {
      engine.setLayersConfig(savedState.layers);
    }
    for (const [id, layerProp] of layerInputs) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (savedState && savedState.layers && typeof savedState.layers[layerProp] === "boolean") {
        el.checked = savedState.layers[layerProp];
      }
      el.addEventListener("change", () => {
        engine.setLayersConfig({ [layerProp]: el.checked });
        if (layerProp === "groundCenters" && !el.checked && typeof closeGroundCenterCard === "function") {
          closeGroundCenterCard();
        }
        saveCurrentSettings();
      });
    }

    // Wire up Calm Space Ambient Music controls inside ⋯ menu
    let musicUserEnabled = true;
    document.querySelectorAll("[data-music]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const turnOn = btn.dataset.music === "on";
        musicUserEnabled = turnOn;
        document.querySelectorAll("[data-music]").forEach((b) => {
          b.classList.toggle("active", b.dataset.music === btn.dataset.music);
        });
        if (window.SpaceAudio) {
          window.SpaceAudio.setEnabled(turnOn);
        }
        showToast(turnOn
          ? (isEn() ? "🎵 Space Ambient music enabled" : "🎵 Фоновая музыка Space Ambient включена")
          : (isEn() ? "🔇 Background music muted" : "🔇 Фоновая музыка выключена"));
      });
    });

    const volSlider = document.getElementById("music-vol-slider");
    if (savedState && typeof savedState.musicVol === "number" && Number.isFinite(savedState.musicVol)) {
      volSlider.value = String(Math.max(2, Math.min(55, savedState.musicVol)));
      if (window.SpaceAudio) window.SpaceAudio.setVolume(parseInt(volSlider.value, 10) / 100.0);
    }
    volSlider.addEventListener("input", () => {
      if (window.SpaceAudio) {
        window.SpaceAudio.setVolume(parseInt(volSlider.value, 10) / 100.0);
      }
      saveCurrentSettings();
    });

    // Graphics Presets & Individual Settings (3-tier 3D detail: normal / high / max)
    function syncSettingsToEngineAndDOM(persist = false) {
      engine.setGraphicsConfig({
        satDetail: userSettings.satDetail,
        modelDistance: userSettings.modelDistance,
        earthDetail: userSettings.earthDetail,
        opticalFx: userSettings.opticalFx === "on"
      });
      document.body.classList.toggle("classic-ui", userSettings.uiStyle === "classic");

      const isMax =
        userSettings.satDetail === "max" &&
        userSettings.modelDistance === "far" &&
        userSettings.earthDetail === "ultra" &&
        userSettings.opticalFx === "on" &&
        userSettings.uiStyle === "liquid";

      const isStd =
        userSettings.satDetail === "normal" &&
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
      if (persist) saveCurrentSettings();
    }

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.preset;
        if (p === "max") {
          userSettings.satDetail = "max";
          userSettings.modelDistance = "far";
          userSettings.earthDetail = "ultra";
          userSettings.opticalFx = "on";
          userSettings.uiStyle = "liquid";
          syncSettingsToEngineAndDOM(true);
          showToast(isEn() ? "Maximum detail preset enabled" : "Включён максимальный пресет детализации");
        } else if (p === "standard") {
          userSettings.satDetail = "normal";
          userSettings.modelDistance = "medium";
          userSettings.earthDetail = "standard";
          userSettings.opticalFx = "off";
          syncSettingsToEngineAndDOM(true);
          showToast(isEn() ? "Standard graphics preset enabled" : "Включён стандартный пресет графики");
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
          syncSettingsToEngineAndDOM(true);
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
      if (typeof syncBodyHudUI === "function") syncBodyHudUI();
      renderChips();
      updateBottomCounter();
      updateFilterInfoCard();
      updateFollowButtonUI();
      if (typeof refreshGroundCentersLang === "function") refreshGroundCentersLang();
      if (engine.selectedIdx >= 0 && inspector.classList.contains("open")) {
        populateInspectorStatic(engine.selectedIdx);
        const st = sys.getSatelliteState(engine.selectedIdx, window.OrbitalMath.msToJulianDate(simTimeMs));
        updateInspectorLive(st);
      }
      if (statusText && statusText.textContent) {
        if (isEn() && statusText.textContent.includes("Автономный каталог")) {
          statusText.textContent = "Offline Catalog · 2026";
        } else if (!isEn() && statusText.textContent.includes("Offline Catalog")) {
          statusText.textContent = "Автономный каталог · 2026";
        }
      }
      if (typeof renderPinPresetChips === "function") renderPinPresetChips();
      if (currentTopView === "pin") {
        updatePinHeaderUI();
        updateLivePinUI();
        renderWeatherCardUI();
        renderPasses7dList();
      } else if (currentTopView === "hangar") {
        renderHangarPanel(engine.hangarModelKey, true);
        if (engine.hangarSelectedPartId > 0 && typeof openHangarAnatomyPart === "function") {
          openHangarAnatomyPart(engine.hangarSelectedPartId);
        }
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
    const btnPanMode = document.getElementById("btn-pan-mode");
    const btnRecenterPan = document.getElementById("btn-recenter-pan");

    engine.onPanStateChange = (isPanned, panMode) => {
      if (btnRecenterPan) btnRecenterPan.classList.toggle("visible", !!isPanned);
      if (btnPanMode) {
        btnPanMode.classList.toggle("pan-active", !!panMode);
        btnPanMode.textContent = panMode ? "✋" : "🔄";
      }
    };
    engine.onPanRecenter = () => {
      showToast(isEn() ? "🏠 Camera focus re-centered" : "🏠 Фокус камеры возвращён в центр");
    };

    if (btnPanMode) {
      btnPanMode.addEventListener("click", () => {
        const next = !engine.panMode;
        engine.setPanMode(next);
        showToast(next
          ? (isEn()
              ? "✋ Free pan ON — drag to shift · Hold Space/Shift to rotate"
              : "✋ Свободный сдвиг ВКЛ — тяните сцену · Удерживайте Пробел/Shift для вращения")
          : (isEn()
              ? "🔄 Orbit mode — camera re-centered"
              : "🔄 Обычный режим — камера отцентрирована"));
      });
    }

    if (btnRecenterPan) {
      btnRecenterPan.addEventListener("click", () => {
        engine.resetPan(false);
        if (engine.panMode) engine.setPanMode(false);
        showToast(isEn() ? "🏠 Camera focus re-centered" : "🏠 Фокус камеры возвращён в центр");
      });
    }

    // Delayed concise hover explanation for all 4 dock buttons (420 ms hover pause)
    const fabHoverTip = document.getElementById("fab-hover-tip");
    if (fabHoverTip) {
      let tipTimer = null;
      const getFabTipText = (id) => {
        const en = isEn();
        if (id === "btn-recenter-pan") {
          return en
            ? "🏠 Return camera focus to center (or double-click space / press R)"
            : "🏠 Вернуть фокус камеры в центр (или двойной клик / клавиша R)";
        }
        if (id === "btn-pan-mode") {
          return engine.panMode
            ? (en
                ? "✋ Free pan mode · Hold Space or Shift to rotate without switching · Click to re-center"
                : "✋ Свободный сдвиг · Держите Пробел или Shift для вращения без переключения · Клик — в центр")
            : (en
                ? "🔄 Orbit rotation · Hold Space or Shift while dragging to pan (or click for ✋ mode)"
                : "🔄 Обычное вращение · Держите Пробел или Shift при движении для сдвига (или клик для ✋)");
        }
        if (id === "btn-my-location") {
          return en
            ? "📍 My location — fly camera to me and open sky passes"
            : "📍 Моё местоположение — навести камеру на меня и открыть пролёты";
        }
        if (id === "btn-align-north") {
          return en
            ? "🧭 Align view to North and re-center the camera"
            : "🧭 Выровнять вид по Северу и вернуть камеру в центр";
        }
        return "";
      };
      const hideFabTip = () => {
        if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
        fabHoverTip.classList.remove("visible");
        fabHoverTip.setAttribute("aria-hidden", "true");
      };
      [btnRecenterPan, btnPanMode, btnMyLoc, btnAlignNorth].forEach((btn) => {
        if (!btn) return;
        btn.addEventListener("pointerenter", () => {
          hideFabTip();
          tipTimer = setTimeout(() => {
            const text = getFabTipText(btn.id);
            if (!text) return;
            fabHoverTip.textContent = text;
            fabHoverTip.style.top = `${btn.offsetTop + btn.offsetHeight * 0.5}px`;
            fabHoverTip.classList.add("visible");
            fabHoverTip.setAttribute("aria-hidden", "false");
          }, 420);
        });
        btn.addEventListener("pointerleave", hideFabTip);
        btn.addEventListener("pointerdown", hideFabTip);
      });
    }

    function fallbackLocationByTimezone() {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (TZ_COORDS[tz]) return TZ_COORDS[tz];
      const offsetHours = -new Date().getTimezoneOffset() / 60;
      return { lat: 55.7558, lon: Math.max(-180, Math.min(180, offsetHours * 15)), city: "Ваш часовой пояс" };
    }

    btnMyLoc.addEventListener("click", () => {
      const applyCoords = (lat, lon, label) => {
        const dispLabel = window.OrbitaI18n ? window.OrbitaI18n.cityLabel(label) : label;
        setPinLocation(lat, lon, label, true);
        if (currentTopView !== "pin") {
          switchTopView("pin");
        }
        btnMyLoc.classList.add("loc-active");
        showToast(isEn()
          ? `📍 Pin set: ${dispLabel} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`
          : `📍 Булавка установлена: ${dispLabel} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`);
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
      showToast(isEn() ? "🧭 Earth orientation aligned to North" : "🧭 Ориентация Земли выровнена по Северу");
    });

    // Smooth +/- Zoom Pill (tap for step zoom, press-and-hold for continuous zoom)
    const btnZoomIn = document.getElementById("btn-zoom-in");
    const btnZoomOut = document.getElementById("btn-zoom-out");
    function bindZoomHoldButton(btn, stepFactor, holdFactorPerFrame) {
      if (!btn) return;
      let holdTimer = null;
      let holdRaf = 0;
      let holding = false;

      const stopHold = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        if (holdRaf) {
          cancelAnimationFrame(holdRaf);
          holdRaf = 0;
        }
        holding = false;
      };

      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        stopHold();
        engine.zoomBy(stepFactor);
        holdTimer = setTimeout(() => {
          holding = true;
          const tick = () => {
            if (!holding) return;
            engine.zoomBy(holdFactorPerFrame);
            holdRaf = requestAnimationFrame(tick);
          };
          holdRaf = requestAnimationFrame(tick);
        }, 210);
      });

      btn.addEventListener("pointerup", stopHold);
      btn.addEventListener("pointerleave", stopHold);
      btn.addEventListener("pointercancel", stopHold);
      btn.addEventListener("lostpointercapture", stopHold);
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          engine.zoomBy(stepFactor);
        }
      });
    }
    bindZoomHoldButton(btnZoomIn, 0.78, 0.968);
    bindZoomHoldButton(btnZoomOut, 1.28, 1.033);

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
      if (currentTopView !== "pin" || !engine.userLocation) return null;
      const addTracked = (s) => {
        if (engine.selectedIdx >= 0) s.add(engine.selectedIdx);
        if (skyDome && skyDome.activePass && skyDome.activePass.satIdx >= 0) s.add(skyDome.activePass.satIdx);
        return s;
      };
      if (pinState.tab === "comm") {
        const s = new Set();
        if (pinState.lastScan && pinState.lastScan.above) {
          for (const x of pinState.lastScan.above) s.add(x.index);
        }
        if (engine.activeCommLinkIndices && engine.activeCommLinkIndices.length) {
          for (const idx of engine.activeCommLinkIndices) s.add(idx);
        }
        return addTracked(s);
      }
      if (!pinState.lastScan) return null;
      if (pinState.scope === "visible") {
        return addTracked(new Set(
          pinState.lastScan.above
            .filter((x) => x.norad === 25544 || (x.sunlit && x.mag <= 4.5))
            .map((x) => x.index)
        ));
      }
      return addTracked(new Set(pinState.lastScan.above.map((x) => x.index)));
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
      const dossierKey = (isMoonBody() && activeFilter.startsWith("country_"))
        ? `moon_${activeFilter}`
        : activeFilter;
      const info = activeFilter !== "all"
        ? (window.OrbitaI18n ? window.OrbitaI18n.getDossier(dossierKey) : (window.FILTER_DOSSIERS || {})[dossierKey])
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

    function computeQuickChipCounts(overheadSet) {
      let cAll = 0, cBuro = 0, cStations = 0;
      for (let i = 0; i < sys.count; i++) {
        if (activeOrbit >= 0 && sys.orbitClass[i] !== activeOrbit) continue;
        if (!matchesPinScope(i, overheadSet)) continue;
        cAll++;
        const gk = sys.groupKeys[i];
        if (gk === "buro1440") cBuro++;
        else if (gk === "stations") cStations++;
      }
      return { all: cAll, buro1440: cBuro, stations: cStations };
    }

    function renderChips(overheadSetArg = undefined) {
      const overheadSet = overheadSetArg === undefined ? buildPinScopeSet() : overheadSetArg;
      chipsContainer.innerHTML = "";
      const i18n = window.OrbitaI18n;
      const en = isEn();
      const loc = en ? "en-US" : "ru-RU";

      // Dedicated Lunar Filter Bar when orbiting the Moon!
      if (isMoonBody()) {
        const moonPills = [
          { key: "all",           label: en ? "All Lunar Sats" : "Все КА Луны",             color: "#ffffff" },
          { key: "moon_science",  label: en ? "🔭 Science & Mapping" : "🔭 Наука и разведка", color: "#59e0ff" },
          { key: "moon_relay",    label: en ? "📡 Relay (Queqiao-2)" : "📡 Связь (Цюэцяо-2)", color: "#ffc747" },
          { key: "moon_cislunar", label: en ? "🌌 Halo NRHO & DRO" : "🌌 Гало NRHO и DRO",   color: "#c285ff" },
          { key: "country_US",    label: en ? "🇺🇸 NASA (USA)" : "🇺🇸 NASA (США)",           color: "#90c8ff" },
          { key: "country_CN",    label: en ? "🇨🇳 China (CNSA)" : "🇨🇳 Китай (CNSA)",       color: "#ff786b" },
          { key: "country_IN",    label: en ? "🇮🇳 India (ISRO)" : "🇮🇳 Индия (ISRO)",       color: "#ffc266" },
          { key: "country_KR",    label: en ? "🇰🇷 S. Korea (KARI)" : "🇰🇷 Корея (KARI)",    color: "#7ceeff" }
        ];
        for (const d of moonPills) {
          const cnt = countMatching(d.key, activeOrbit);
          const btn = document.createElement("button");
          btn.className = `chip glass-pill ${activeFilter === d.key ? "active" : ""}`;
          btn.innerHTML = `
            <span class="chip-dot" style="background:${d.color}; box-shadow: 0 0 8px ${d.color}"></span>
            <span>${d.label}</span>
            <span class="chip-count" data-chip-cnt="${d.key}">${cnt.toLocaleString(loc)}</span>
          `;
          btn.addEventListener("click", () => selectFilterKey(d.key));
          chipsContainer.appendChild(btn);
        }
        return;
      }

      const quickPills = [
        { key: "all",      label: "Все спутники",  color: "#ffffff", cls: "" },
        { key: "stations", label: "МКС и станции", color: "#ffdb3d", cls: "" }
      ];

      const quickCounts = computeQuickChipCounts(overheadSet);

      // 1. Quick 1-click pills
      for (const d of quickPills) {
        const cnt = quickCounts[d.key] || 0;
        const lbl = i18n ? i18n.filterItemLabel(d.key, d.label) : d.label;
        const btn = document.createElement("button");
        btn.className = `chip glass-pill ${d.cls} ${activeFilter === d.key ? "active" : ""}`;
        btn.innerHTML = `
          <span class="chip-dot" style="background:${d.color}; box-shadow: 0 0 8px ${d.color}"></span>
          <span>${lbl}</span>
          <span class="chip-count" data-chip-cnt="${d.key}">${cnt.toLocaleString(loc)}</span>
        `;
        btn.addEventListener("click", () => selectFilterKey(d.key));
        chipsContainer.appendChild(btn);
      }

      // 2. Grouped dropdown pills (Страны · Компании и связь · Навигация · Наука и ДЗЗ)
      for (const grp of FILTER_DROPDOWN_GROUPS) {
        const activeSub = grp.items.find((it) => it.key === activeFilter);
        const btn = document.createElement("button");
        btn.className = `chip glass-pill js-filter-group-btn ${activeSub ? "active" : ""} ${openFilterGroupId === grp.id ? "menu-open" : ""}`;
        const grpTitle = i18n ? i18n.filterGroupTitle(grp.id, grp.title) : grp.title;
        const subLabel = activeSub ? (i18n ? i18n.filterItemLabel(activeSub.key, activeSub.label) : activeSub.label) : "";
        const labelHtml = activeSub
          ? `<span class="chip-dot" style="background:${activeSub.color}; box-shadow: 0 0 8px ${activeSub.color}"></span><span>${subLabel}</span><span class="chip-count" data-chip-cnt="__active_sub">${visibleIndices.length.toLocaleString(loc)}</span>`
          : `<span>${grpTitle}</span>`;
        btn.innerHTML = `${labelHtml}<span class="chip-caret">▾</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openFilterGroupPopover(grp, btn);
        });
        chipsContainer.appendChild(btn);
      }

      // 3. Dedicated Ground Control Centers & ITU dropdown pill
      if (Array.isArray(window.GROUND_CENTERS) && window.GROUND_CENTERS.length > 0) {
        const gcActive = activeGroundCenter;
        const btn = document.createElement("button");
        btn.className = `chip glass-pill js-filter-group-btn ${gcActive ? "active" : ""} ${openFilterGroupId === "__centers" ? "menu-open" : ""}`;
        const gcTitle = en ? "🏛 MCCs & ITU" : "🏛 ЦУПы и МСЭ";
        const labelHtml = gcActive
          ? `<span class="chip-dot" style="background:${gcActive.color}; box-shadow: 0 0 8px ${gcActive.color}"></span><span>${en ? gcActive.en.shortLabel : gcActive.ru.shortLabel}</span>`
          : `<span>${gcTitle}</span><span class="chip-count">${window.GROUND_CENTERS.length}</span>`;
        btn.innerHTML = `${labelHtml}<span class="chip-caret">▾</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (typeof openGroundCentersPopover === "function") openGroundCentersPopover(btn);
        });
        chipsContainer.appendChild(btn);
      }
    }

    function updateChipCountsInPlace(overheadSet) {
      const quickCounts = isMoonBody() ? null : computeQuickChipCounts(overheadSet);
      const loc = nLoc();
      chipsContainer.querySelectorAll("[data-chip-cnt]").forEach((el) => {
        const k = el.dataset.chipCnt;
        const val = k === "__active_sub"
          ? visibleIndices.length
          : (isMoonBody() ? countMatching(k, activeOrbit) : (quickCounts[k] || 0));
        const txt = val.toLocaleString(loc);
        if (el.textContent !== txt) el.textContent = txt;
      });
    }

    function applyFilters(inPlaceChips = false) {
      visibleIndices = [];
      const overheadSet = buildPinScopeSet();
      const commForcedSet = (currentTopView === "pin" && pinState.tab === "comm" && engine.activeCommLinkIndices && engine.activeCommLinkIndices.length)
        ? new Set(engine.activeCommLinkIndices)
        : null;
      for (let i = 0; i < sys.count; i++) {
        const forcedComm = commForcedSet && commForcedSet.has(i);
        const okGroup = matchesGroupFilter(i, activeFilter);
        const okOrbit = activeOrbit < 0 || sys.orbitClass[i] === activeOrbit;
        const okPin   = matchesPinScope(i, overheadSet);
        const vis = (forcedComm || (okGroup && okOrbit && okPin)) ? 1.0 : 0.0;
        sys.visibleMask[i] = vis;
        if (vis > 0.5) visibleIndices.push(i);
      }
      engine.updateVisibilityBuffer();
      if (inPlaceChips && chipsContainer.children.length > 0) {
        updateChipCountsInPlace(overheadSet);
      } else {
        renderChips(overheadSet);
      }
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
    const btnHangarCollapse = document.getElementById("btn-hangar-collapse");
    const btnHangarExpand = document.getElementById("btn-hangar-expand");
    const analyticsOverlay = document.getElementById("analytics-overlay");
    const pinPanel = document.getElementById("pin-panel");
    const skyDomeCard = document.getElementById("sky-dome-card");

    function setHangarCollapsed(collapsed) {
      if (!hangarPanel) return;
      hangarPanel.classList.toggle("collapsed", collapsed);
      if (btnHangarExpand) {
        btnHangarExpand.classList.toggle("visible", collapsed && currentTopView === "hangar");
      }
    }
    if (btnHangarCollapse) btnHangarCollapse.addEventListener("click", () => setHangarCollapsed(true));
    if (btnHangarExpand) btnHangarExpand.addEventListener("click", () => setHangarCollapsed(false));

    function switchTopView(mode) {
      currentTopView = mode;
      document.querySelectorAll("[data-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.view === mode);
      });
      setPanelOpen(pinPanel, mode === "pin", "flex");
      setPanelOpen(hangarPanel, mode === "hangar", "flex");
      if (mode !== "hangar") {
        setHangarCollapsed(false);
        if (typeof closeHangarAnatomyDrawer === "function") closeHangarAnatomyDrawer();
        if (typeof hideHangarTooltip === "function") hideHangarTooltip();
        const anatHint = document.getElementById("hangar-anat-hint");
        if (anatHint) anatHint.classList.remove("visible");
      } else {
        if (btnHangarExpand) {
          btnHangarExpand.classList.toggle("visible", hangarPanel.classList.contains("collapsed"));
        }
        const anatHint = document.getElementById("hangar-anat-hint");
        if (anatHint) anatHint.classList.toggle("visible", engine.hangarSelectedPartId <= 0);
      }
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
        if (engine.viewMode === "hangar" || engine.viewMode === "follow") engine.setMode("globe");
        forcePropagateOnce = true;
        renderAnalyticsCharts();
      } else if (mode === "pin") {
        setPanelOpen(document.getElementById("inspector-card"), false, "block");
        engine.setMode("globe");
        forcePropagateOnce = true;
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
        forcePropagateOnce = true;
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

    function syncBodyHudUI() {
      const moon = isMoonBody();
      const en = isEn();
      document.querySelectorAll("[data-body]").forEach((b) => {
        b.classList.toggle("active", b.dataset.body === activeBody);
      });

      // Update Orbit Regime buttons between Earth (LEO/MEO/GEO/HEO) & Moon (LLO/ELFO/HEO-Halo)
      const orbGroup = document.getElementById("orbit-regime-group");
      if (orbGroup) {
        const bAll = orbGroup.querySelector('[data-orbit="-1"]');
        const b0 = orbGroup.querySelector('[data-orbit="0"]');
        const b1 = orbGroup.querySelector('[data-orbit="1"]');
        const b2 = orbGroup.querySelector('[data-orbit="2"]');
        const b3 = orbGroup.querySelector('[data-orbit="3"]');
        if (moon) {
          if (bAll) bAll.textContent = en ? "All Orbits" : "Все орбиты";
          if (b0) { b0.textContent = "LLO"; b0.title = en ? "Low Lunar Orbit (< 500 km: LRO, Chandrayaan-2, Danuri)" : "Низкая лунная орбита (< 500 км: LRO, Чандраян-2, Danuri)"; }
          if (b1) { b1.textContent = en ? "Relay" : "Связь"; b1.title = en ? "Elliptical Frozen Lunar Relay Orbit (Queqiao-2, Tiandu)" : "Эллиптическая орбита связи (Цюэцяо-2, Тяньду)"; }
          if (b2) { b2.textContent = en ? "Halo / DRO" : "Гало / DRO"; b2.title = en ? "Cislunar NRHO Halo, ARTEMIS & DRO orbits" : "Гало-орбита NRHO (CAPSTONE), ARTEMIS и DRO"; }
          if (b3) b3.style.display = "none";
        } else {
          if (bAll) bAll.textContent = en ? "All Orbits" : "Все высоты";
          if (b0) { b0.textContent = "LEO"; b0.title = en ? "Low Earth Orbit (< 2,000 km)" : "Низкая околоземная орбита (< 2000 км)"; }
          if (b1) { b1.textContent = "MEO"; b1.title = en ? "Medium Earth Orbit (GLONASS / GPS)" : "Средняя орбита (ГЛОНАСС / GPS)"; }
          if (b2) { b2.textContent = "GEO"; b2.title = en ? "Geostationary Belt (~35,786 km)" : "Геостационарный пояс (~35 786 км)"; }
          if (b3) { b3.style.display = ""; b3.textContent = en ? "HEO · Molniya" : "HEO · Молния"; }
        }
      }

      // Hide Earth-only Analytics button on the Moon; adapt Pin button label
      const btnAn = document.querySelector('[data-view="analytics"]');
      if (btnAn) btnAn.style.display = moon ? "none" : "";
      const btnPin = document.querySelector('[data-view="pin"]');
      if (btnPin) {
        btnPin.textContent = moon
          ? (en ? "📍 Lunar Point · Overhead" : "📍 Точка на Луне")
          : (en ? "📍 My Point · Sky & Comm" : "📍 Моя точка · Небо и Связь");
      }
      const btnGlobe = document.querySelector('[data-view="globe"]');
      if (btnGlobe) {
        btnGlobe.textContent = moon
          ? (en ? "🌙 3D Moon" : "🌙 3D Луна")
          : (en ? "🌍 3D Globe" : "🌍 3D Глобус");
      }

      // Simplify Pin Observer panel on the Moon (no comm tab, no weather, no 7-day passes — just "Overhead Now"!)
      const hideOnMoon = (id, displayWhenEarth) => {
        const el = document.getElementById(id);
        if (el) el.style.display = moon ? "none" : displayWhenEarth;
      };
      hideOnMoon("pin-tabs-bar", "flex");
      hideOnMoon("pin-weather-card", "flex");
      hideOnMoon("pin-scope-bar", "flex");
      hideOnMoon("pin-passes-section", "block");
      hideOnMoon("pin-addr-wrap", "block");
      hideOnMoon("btn-pin-my-gps", "inline-flex");
      const pinTabSky = document.getElementById("pin-tab-sky");
      const pinTabComm = document.getElementById("pin-tab-comm");
      if (moon) {
        pinState.tab = "sky";
        pinState.scope = "now";
        if (pinTabSky) pinTabSky.style.display = "flex";
        if (pinTabComm) pinTabComm.style.display = "none";
      }
      if (typeof renderPinPresetChips === "function") renderPinPresetChips();
    }

    function flyToCelestialBody(targetBody, afterArrivalCb = null) {
      if (!moonSys) return;
      if (targetBody === activeBody) {
        if (currentTopView !== "globe") switchTopView("globe");
        if (typeof afterArrivalCb === "function") afterArrivalCb();
        return;
      }
      const en = isEn();
      tooltip.style.display = "none";
      setPanelOpen(inspector, false, "block");
      setPanelOpen(morePopover, false, "flex");
      setPanelOpen(layersPopover, false, "flex");
      closeFilterGroupPopover();
      if (currentTopView !== "globe") switchTopView("globe");

      showToast(targetBody === "moon"
        ? (en ? "🚀 Trans-lunar injection — flying to the Moon..." : "🚀 Перелёт на орбиту Луны...")
        : (en ? "🚀 Returning to Earth orbit..." : "🚀 Возвращение на орбиту Земли..."));

      engine.flyToBody(targetBody, (newBody) => {
        activeBody = newBody;
        sys = newBody === "moon" ? moonSys : earthSys;
        upperNameCache = [];
        activeFilter = "all";
        activeOrbit = -1;
        dismissedFilterInfoKey = null;
        document.querySelectorAll("[data-orbit]").forEach((b) => b.classList.toggle("active", b.dataset.orbit === "-1"));

        const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
        sys.propagateAll(jdNow);
        engine.setActiveBody(newBody, sys);
        forcePropagateOnce = true;

        // Default lunar surface pin to South Pole (Shackleton) when switching to Moon, SPb on Earth
        if (newBody === "moon") {
          pinState.lat = -89.5;
          pinState.lon = 0.0;
          pinState.title = "Южный полюс (Шеклтон)";
        } else {
          pinState.lat = 59.9386;
          pinState.lon = 30.3141;
          pinState.title = "Санкт-Петербург";
        }
        pinState.lastScan = null;
        if (skyDome) skyDome.activePass = null;

        syncBodyHudUI();
        applyFilters();
        updateFollowButtonUI();

        if (typeof afterArrivalCb === "function") {
          setTimeout(afterArrivalCb, 920);
        }
      });
    }

    document.querySelectorAll("[data-body]").forEach((btn) => {
      btn.addEventListener("click", () => flyToCelestialBody(btn.dataset.body));
    });

    engine.onCompanionHover = (compBody, clientX, clientY) => {
      if (!compBody) {
        if (engine.hoveredIdx < 0) tooltip.style.display = "none";
        return;
      }
      const en = isEn();
      if (compBody === "moon") {
        document.getElementById("tt-name").textContent = en ? "🌙 The Moon (8K NASA LRO)" : "🌙 Луна (8K NASA LRO)";
        document.getElementById("tt-sub").textContent = en ? "Click to fly to Lunar Orbit & satellites 🚀" : "Нажмите, чтобы перелететь на орбиту Луны 🚀";
      } else {
        document.getElementById("tt-name").textContent = en ? "🌍 Planet Earth" : "🌍 Планета Земля";
        document.getElementById("tt-sub").textContent = en ? "Click to return to Earth Orbit 🚀" : "Нажмите, чтобы вернуться на орбиту Земли 🚀";
      }
      tooltip.style.left = clientX + "px";
      tooltip.style.top = clientY + "px";
      tooltip.style.display = "block";
    };

    engine.onCompanionClick = (compBody) => {
      flyToCelestialBody(compBody);
    };

    engine.onHover = (idx, clientX, clientY) => {
      if (idx < 0) {
        if (!engine.hoveredCompanion && engine.hoveredGroundCenterIdx < 0) tooltip.style.display = "none";
        return;
      }
      const gKey = sys.groupKeys[idx];
      const gInfo = sys.groups[gKey];
      const gLbl = gInfo ? (window.OrbitaI18n ? window.OrbitaI18n.groupLabel(gKey, gInfo.label) : gInfo.label) : "";
      const bodyR = sys.bodyRadiusKm || window.OrbitalMath.R_EARTH_KM;
      const alt = Math.round((Math.hypot(
        sys.positions[idx * 3],
        sys.positions[idx * 3 + 1],
        sys.positions[idx * 3 + 2]
      ) - 1.0) * bodyR);
      document.getElementById("tt-name").textContent = dispSatName(sys.names[idx]);
      const idPrefix = isMoonBody() ? "🌙 " : `NORAD ${sys.norad[idx]} · `;
      document.getElementById("tt-sub").textContent = `${idPrefix}${alt.toLocaleString(nLoc())} ${isEn() ? "km" : "км"} · ${gLbl}`;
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
        if (typeof closeGroundCenterCard === "function") closeGroundCenterCard();
        if (skyDomeCard.classList.contains("open")) {
          setPanelOpen(skyDomeCard, false, "flex");
        }
        setPanelOpen(inspector, true, "block");
        populateInspectorStatic(idx);
      }
      updateFollowButtonUI();
    }

    function populateInspectorStatic(idx) {
      const i18n = window.OrbitaI18n;
      const en = isEn();
      const jd = window.OrbitalMath.msToJulianDate(simTimeMs);
      const st = sys.getSatelliteState(idx, jd);
      const gInfo = sys.groups[st.group] || { label: st.group, hex: "#00e5ff", desc: "" };
      const gLabel = i18n ? i18n.groupLabel(st.group, gInfo.label) : gInfo.label;
      const gDesc = i18n ? i18n.groupDesc(st.group, gInfo.desc) : gInfo.desc;
      const rawMdlSpec = window.SpacecraftLibrary.MODEL_SPECS[st.model] || window.SpacecraftLibrary.MODEL_SPECS.buro1440;
      const mdlSpec = i18n ? i18n.modelSpec(rawMdlSpec.id, rawMdlSpec) : rawMdlSpec;
      const countryStr = i18n ? i18n.countryName(st.country, COUNTRY_NAMES[st.country] || st.country) : (COUNTRY_NAMES[st.country] || st.country);

      document.getElementById("insp-badge").innerHTML = `
        <span class="chip-dot" style="background:${gInfo.hex}"></span>
        <span>${gLabel}</span>
      `;
      document.getElementById("insp-title").textContent = dispSatName(st.name);
      const moon = isMoonBody();
      document.getElementById("insp-norad").textContent = moon
        ? (en
            ? `🌙 Lunar Orbit · ${countryStr} · Launch: ${st.launchYear}`
            : `🌙 Орбита Луны · ${countryStr} · Запуск: ${st.launchYear} г.`)
        : (en
            ? `NORAD ID: ${st.norad} · ${countryStr} · Launch: ${st.launchYear}`
            : `NORAD ID: ${st.norad} · ${countryStr} · Запуск: ${st.launchYear} г.`);

      // Update apsides & coordinates labels for Moon (Perilune/Apolune + Selenographic) vs Earth
      const apLbl = document.querySelector('[data-i18n="tele_apsides"]');
      if (apLbl) {
        apLbl.textContent = moon
          ? (en ? "Perilune / Apolune" : "Периселений / Апоселений")
          : (en ? "Perigee / Apogee" : "Перигей / Апогей");
      }
      const coLbl = document.querySelector('[data-i18n="tele_coords"]');
      if (coLbl) {
        coLbl.textContent = moon
          ? (en ? "Selenographic Point" : "Селенографические коорд.")
          : (en ? "Sub-Satellite Point" : "Подспутниковая точка");
      }

      const dossier = document.getElementById("insp-dossier");
      if (st.meta) {
        const meta = i18n ? i18n.satMeta(st.meta) : st.meta;
        const wikiBtn = meta.wikiUrl
          ? `<div style="margin-top:8px;"><a href="${meta.wikiUrl}" target="_blank" rel="noopener noreferrer" class="btn-action" style="width:100%; font-size:11.5px;">${en ? "📖 Read more on Wikipedia ↗" : "📖 Подробнее в Википедии ↗"}</a></div>`
          : "";
        dossier.innerHTML = en
          ? `
            <div><strong>Operator:</strong> ${meta.operator}</div>
            <div><strong>Launch:</strong> ${meta.date} · ${meta.site}</div>
            <div><strong>3D Platform:</strong> ${mdlSpec.title}</div>
            <div style="margin-top:5px;">${meta.role}</div>
            ${wikiBtn}
          `
          : `
            <div><strong>Оператор:</strong> ${meta.operator}</div>
            <div><strong>Запуск:</strong> ${meta.date} · ${meta.site}</div>
            <div><strong>3D-платформа:</strong> ${mdlSpec.title}</div>
            <div style="margin-top:5px;">${meta.role}</div>
            ${wikiBtn}
          `;
      } else {
        dossier.innerHTML = en
          ? `
            <div><strong>Country / Region:</strong> ${countryStr}</div>
            <div><strong>3D Platform:</strong> ${mdlSpec.title}</div>
            <div style="margin-top:5px;">${gDesc}</div>
          `
          : `
            <div><strong>Страна / Регион:</strong> ${countryStr}</div>
            <div><strong>3D-платформа:</strong> ${mdlSpec.title}</div>
            <div style="margin-top:5px;">${gDesc}</div>
          `;
      }

      const posInVis = visibleIndices.indexOf(idx);
      document.getElementById("insp-step-pos").textContent =
        posInVis >= 0
          ? (en
              ? `Sat ${posInVis + 1} of ${visibleIndices.length.toLocaleString("en-US")}`
              : `КА ${posInVis + 1} из ${visibleIndices.length.toLocaleString("ru-RU")}`)
          : (en ? "Selected Sat" : "Выбран КА");
    }

    function updateInspectorLive(st) {
      if (!st || !inspector.classList.contains("open")) return;
      const en = isEn();
      document.getElementById("tele-alt").innerHTML =
        `${st.altKm.toFixed(1)} <span class="tele-unit">${en ? "km" : "км"}</span>`;
      document.getElementById("tele-vel").innerHTML =
        `${st.speedKmS.toFixed(2)} <span class="tele-unit">${en ? "km/s" : "км/с"}</span>`;
      document.getElementById("tele-period").innerHTML =
        `${st.periodMin.toFixed(1)} <span class="tele-unit">${en ? "min" : "мин"}</span>`;
      document.getElementById("tele-inc").innerHTML =
        `${st.incDeg.toFixed(2)}<span class="tele-unit">°</span>`;
      document.getElementById("tele-apsides").innerHTML =
        `${Math.round(st.perigeeKm)} / ${Math.round(st.apogeeKm)} <span class="tele-unit">${en ? "km" : "км"}</span>`;
      const latS = st.latDeg >= 0
        ? `${st.latDeg.toFixed(2)}° ${en ? "N" : "с.ш."}`
        : `${(-st.latDeg).toFixed(2)}° ${en ? "S" : "ю.ш."}`;
      const lonS = st.lonDeg >= 0
        ? `${st.lonDeg.toFixed(2)}° ${en ? "E" : "в.д."}`
        : `${(-st.lonDeg).toFixed(2)}° ${en ? "W" : "з.д."}`;
      document.getElementById("tele-coords").textContent = `${latS}, ${lonS}`;
    }

    function updateFollowButtonUI() {
      const btnFollow = document.getElementById("btn-insp-follow");
      const isFollowing = engine.viewMode === "follow";
      btnFollow.classList.toggle("following", isFollowing);
      btnFollow.textContent = isFollowing
        ? (isEn() ? "🌍 Unpin Camera (Globe)" : "🌍 Открепить камеру (Глобус)")
        : (isEn() ? "🎥 Follow Alongside (3D Orbit)" : "🎥 Лететь рядом (3D Орбита)");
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

      // Search across BOTH Earth and Moon satellites (clicking a hit on the other body flies straight there!)
      const matches = [];
      const searchSystems = isMoonBody() ? [moonSys, earthSys] : [earthSys, moonSys];
      for (const s of searchSystems) {
        if (!s) continue;
        for (let i = 0; i < s.count && matches.length < 18; i++) {
          const nmUp = s.names[i].toUpperCase();
          const dispUp = dispSatName(s.names[i]).toUpperCase();
          const nidStr = String(s.norad[i]);
          if (nmUp.includes(qUp) || dispUp.includes(qUp) || nidStr.startsWith(raw) || (aliasUp && nmUp.includes(aliasUp))) {
            matches.push({ body: s.bodyId, idx: i, sysObj: s });
          }
        }
      }

      if (matches.length === 0) {
        const safeRaw = escapeHtml(raw);
        searchResults.innerHTML = `<div class="search-item"><span class="search-meta">${isEn() ? `No satellites found for "${safeRaw}"` : `Ничего не найдено по запросу «${safeRaw}»`}</span></div>`;
      } else {
        const kmUnit = isEn() ? "km" : "км";
        searchResults.innerHTML = matches.map((m) => {
          const s = m.sysObj;
          const g = s.groups[s.groupKeys[m.idx]] || { hex: "#fff" };
          const alt = Math.round(s.perigeeKm[m.idx]);
          const bodyTag = m.body === "moon" ? "🌙 " : "";
          const metaStr = m.body === "moon"
            ? `${isEn() ? "Moon" : "Луна"} · ~${alt.toLocaleString(nLoc())} ${kmUnit}`
            : `#${s.norad[m.idx]} · ~${alt} ${kmUnit}`;
          return `
            <div class="search-item" data-idx="${m.idx}" data-sbody="${m.body}">
              <div class="search-item-left">
                <span class="search-dot" style="background:${g.hex}"></span>
                <span class="search-name">${bodyTag}${escapeHtml(dispSatName(s.names[m.idx]))}</span>
              </div>
              <span class="search-meta">${metaStr}</span>
            </div>
          `;
        }).join("");

        searchResults.querySelectorAll(".search-item[data-idx]").forEach((el) => {
          el.addEventListener("click", () => {
            const idx = parseInt(el.dataset.idx, 10);
            const targetBody = el.dataset.sbody || "earth";
            setPanelOpen(searchResults, false, "block");
            const focusHit = () => {
              if (sys.visibleMask[idx] < 0.5) {
                activeFilter = "all";
                activeOrbit = -1;
                document.querySelectorAll("[data-orbit]").forEach((b) => b.classList.toggle("active", b.dataset.orbit === "-1"));
                applyFilters();
              }
              selectSatellite(idx, true);
            };
            if (targetBody !== activeBody) {
              flyToCelestialBody(targetBody, focusHit);
            } else {
              focusHit();
            }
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
    // 8. 3D HANGAR SHOWCASE & INTERACTIVE ANATOMY EXPLORER
    // -------------------------------------------------------------------------
    const hangarTooltipEl = document.getElementById("hangar-part-tooltip");
    const hptDotEl = document.getElementById("hpt-dot");
    const hptNameEl = document.getElementById("hpt-name");
    const hptShortEl = document.getElementById("hpt-short");
    const hangarAnatHintEl = document.getElementById("hangar-anat-hint");
    const hangarAnatDrawerEl = document.getElementById("hangar-anatomy-drawer");
    const btnAnatClose = document.getElementById("btn-anat-close");
    const btnAnatJump = document.getElementById("btn-anat-jump");
    let currentAnatJumpModel = null;

    function hideHangarTooltip() {
      if (hangarTooltipEl) {
        hangarTooltipEl.classList.remove("visible");
        hangarTooltipEl.setAttribute("aria-hidden", "true");
      }
      if (canvas) canvas.style.cursor = "";
    }

    function updateHangarTooltip(partId, clientX, clientY) {
      if (currentTopView !== "hangar" || !partId || !window.SpacecraftAnatomy) {
        hideHangarTooltip();
        return;
      }
      const part = window.SpacecraftAnatomy.getPart(engine.hangarModelKey, partId);
      if (!part || !hangarTooltipEl) {
        hideHangarTooltip();
        return;
      }
      const lang = isEn() ? "en" : "ru";
      const cat = window.SpacecraftAnatomy.getCategoryInfo(part.cat, lang);
      if (hptDotEl) {
        hptDotEl.style.background = cat.color;
        hptDotEl.style.color = cat.color;
      }
      if (hptNameEl) hptNameEl.textContent = lang === "en" ? part.nameEn : part.nameRu;
      if (hptShortEl) hptShortEl.textContent = lang === "en" ? part.shortEn : part.shortRu;

      const pad = 16;
      const tipW = Math.min(310, hangarTooltipEl.offsetWidth || 260);
      const tipH = hangarTooltipEl.offsetHeight || 56;
      let x = clientX + 18;
      let y = clientY - tipH - 14;
      if (x + tipW + pad > window.innerWidth) x = clientX - tipW - 18;
      if (x < pad) x = pad;
      if (y < 92) y = clientY + 22;
      if (y + tipH + pad > window.innerHeight) y = window.innerHeight - tipH - pad;

      hangarTooltipEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) scale(1)`;
      hangarTooltipEl.classList.add("visible");
      hangarTooltipEl.setAttribute("aria-hidden", "false");
      if (canvas) canvas.style.cursor = "pointer";
    }

    function closeHangarAnatomyDrawer() {
      engine.hangarSelectedPartId = 0;
      currentAnatJumpModel = null;
      if (hangarAnatDrawerEl) setPanelOpen(hangarAnatDrawerEl, false, "flex");
      if (hangarAnatHintEl) hangarAnatHintEl.classList.toggle("visible", currentTopView === "hangar");
    }

    function openHangarAnatomyPart(partId) {
      if (!window.SpacecraftAnatomy || !hangarAnatDrawerEl) return;
      const modelKey = engine.hangarModelKey;
      const parts = window.SpacecraftAnatomy.getParts(modelKey);
      const part = window.SpacecraftAnatomy.getPart(modelKey, partId) || parts[0];
      if (!part) {
        closeHangarAnatomyDrawer();
        return;
      }
      engine.hangarSelectedPartId = part.id;
      const lang = isEn() ? "en" : "ru";
      const cat = window.SpacecraftAnatomy.getCategoryInfo(part.cat, lang);

      const badgeEl = document.getElementById("anat-cat-badge");
      const numEl = document.getElementById("anat-part-num");
      const titleEl = document.getElementById("anat-title");
      const shortEl = document.getElementById("anat-short");
      const jumpWrap = document.getElementById("anat-jump-wrap");
      const bpWrap = document.getElementById("anat-blueprint-wrap");
      const matEl = document.getElementById("anat-materials");
      const specsGrid = document.getElementById("anat-specs-grid");
      const descEl = document.getElementById("anat-desc");
      const srcLink = document.getElementById("anat-source-link");
      const chipsWrap = document.getElementById("anat-parts-chips");

      if (badgeEl) {
        badgeEl.textContent = cat.label;
        badgeEl.style.color = cat.color;
        badgeEl.style.borderColor = `${cat.color}66`;
        badgeEl.style.background = `${cat.color}1e`;
      }
      if (numEl) numEl.textContent = `#${part.id} / ${parts.length}`;
      if (titleEl) titleEl.textContent = lang === "en" ? part.nameEn : part.nameRu;
      if (shortEl) shortEl.textContent = lang === "en" ? part.shortEn : part.shortRu;

      currentAnatJumpModel = part.jumpModel || null;
      if (jumpWrap) jumpWrap.style.display = currentAnatJumpModel ? "block" : "none";

      if (bpWrap) bpWrap.innerHTML = window.SpacecraftAnatomy.renderSchematicSVG(part.schematic, lang);
      if (matEl) matEl.textContent = lang === "en" ? part.matEn : part.matRu;

      const specs = lang === "en" ? part.specsEn : part.specsRu;
      if (specsGrid) {
        specsGrid.innerHTML = (specs || []).map(([k, v]) => `
          <div class="anat-spec-row">
            <span class="anat-spec-k">${k}</span>
            <span class="anat-spec-v">${v}</span>
          </div>
        `).join("");
      }
      if (descEl) descEl.textContent = lang === "en" ? part.descEn : part.descRu;
      if (srcLink) {
        srcLink.textContent = `${part.sourceLabel} ↗`;
        srcLink.href = part.sourceUrl || "#";
      }
      if (chipsWrap) {
        chipsWrap.innerHTML = parts.map((p) => {
          const shortLbl = lang === "en" ? p.shortEn : p.shortRu;
          return `<button type="button" class="anat-chip ${p.id === part.id ? "active" : ""}" data-pid="${p.id}">
            <span class="anat-chip-idx">${p.id}</span><span>${shortLbl}</span>
          </button>`;
        }).join("");
        chipsWrap.querySelectorAll(".anat-chip").forEach((chip) => {
          const pid = Number(chip.dataset.pid) || 0;
          chip.addEventListener("mouseenter", () => {
            if (currentTopView === "hangar") engine.hangarHoverPartId = pid;
          });
          chip.addEventListener("mouseleave", () => {
            if (currentTopView === "hangar" && engine.hangarHoverPartId === pid) engine.hangarHoverPartId = 0;
          });
          chip.addEventListener("click", () => openHangarAnatomyPart(pid));
        });
      }

      if (hangarAnatHintEl) hangarAnatHintEl.classList.remove("visible");
      setPanelOpen(hangarAnatDrawerEl, true, "flex");
    }

    if (btnAnatClose) btnAnatClose.addEventListener("click", closeHangarAnatomyDrawer);
    if (btnAnatJump) {
      btnAnatJump.addEventListener("click", () => {
        if (currentAnatJumpModel) {
          renderHangarPanel(currentAnatJumpModel);
          openHangarAnatomyPart(1);
        }
      });
    }
    if (canvas) {
      canvas.addEventListener("mouseleave", () => {
        if (currentTopView === "hangar") {
          engine.hangarHoverPartId = 0;
          hideHangarTooltip();
        }
      });
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && currentTopView === "hangar" && engine.hangarSelectedPartId > 0) {
        closeHangarAnatomyDrawer();
      }
    });

    engine.onHangarPartHover = (_modelKey, partId, clientX, clientY) => {
      updateHangarTooltip(partId, clientX, clientY);
    };
    engine.onHangarPartSelect = (_modelKey, partId) => {
      if (currentTopView !== "hangar") return;
      if (partId > 0) openHangarAnatomyPart(partId);
      else closeHangarAnatomyDrawer();
    };

    const HANGAR_CAM_DIST = {
      iss: 4.65,
      orlan_mks: 2.55,
      tiangong: 4.20,
      starlink: 4.35,
      cubesat: 2.85,
      cubesat_ais: 2.85
    };

    function renderHangarPanel(selectedKey, preservePart = false) {
      const modelChanged = engine.hangarModelKey !== selectedKey;
      engine.hangarModelKey = selectedKey;
      engine.targetDist = HANGAR_CAM_DIST[selectedKey] || 3.55;
      if (!preservePart || modelChanged) {
        if (modelChanged) engine.resetPan(false);
        engine.hangarHoverPartId = 0;
        hideHangarTooltip();
        closeHangarAnatomyDrawer();
      }
      const i18n = window.OrbitaI18n;
      const en = isEn();
      const listEl = document.getElementById("hangar-list");
      const specsEl = document.getElementById("hangar-specs");
      const specsMap = window.SpacecraftLibrary.MODEL_SPECS;

      listEl.innerHTML = Object.values(specsMap).map((rawSp) => {
        const sp = i18n ? i18n.modelSpec(rawSp.id, rawSp) : rawSp;
        return `
          <div class="hangar-item ${sp.id === selectedKey ? "active" : ""}" data-mkey="${sp.id}">
            <div class="hangar-item-title">${sp.title}</div>
            <div class="hangar-item-sub">${sp.subtitle}</div>
          </div>
        `;
      }).join("");

      listEl.querySelectorAll(".hangar-item").forEach((el) => {
        el.addEventListener("click", () => renderHangarPanel(el.dataset.mkey));
      });

      const rawCur = specsMap[selectedKey] || specsMap.iss;
      const cur = i18n ? i18n.modelSpec(rawCur.id, rawCur) : rawCur;
      let evaVerts = 0;
      if (selectedKey === "iss" && engine.evaRigVAOs) {
        for (const p of Object.values(engine.evaRigVAOs)) evaVerts += p.count || 0;
      }
      const mainVerts = engine.meshVAOsMax?.[cur.id]?.count || meshes[cur.id]?.max?.vertexCount || meshes[cur.id]?.high?.vertexCount || 0;
      const triCnt = Math.round((mainVerts + evaVerts) / 3);
      const glbName = rawCur.glbFile || `${cur.id}.glb`;
      const partsList = window.SpacecraftAnatomy ? window.SpacecraftAnatomy.getParts(cur.id) : [];
      const evaBadge = selectedKey === "iss"
        ? `<div style="margin-top:6px; font-size:11.5px; color:#8ef5ff;">${en
            ? "👨‍🚀 Outside the station near the S0 truss and Destiny module, a cosmonaut in an Orlan-MKS spacesuit is performing an EVA spacewalk — click him to inspect the full spacesuit!"
            : "👨‍🚀 Снаружи станции у фермы S0 и модуля Destiny работает космонавт в скафандре «Орлан-МКС» — кликните по нему, чтобы изучить скафандр целиком!"}</div>`
        : "";

      specsEl.innerHTML = `
        <div class="hangar-spec-heading">${cur.title}</div>
        <div style="color:#6ceeff; font-size:11.5px; margin-top:3px;">
          ${cur.orbitInfo} · ${cur.mass} · ${triCnt.toLocaleString(nLoc())} ${en ? "polygons" : "полигонов"} · <span style="opacity:0.85;">${glbName}</span>
        </div>
        ${evaBadge}
        <div class="hangar-story">${cur.story || ""}</div>
        <ul>
          ${cur.features.map((f) => `<li>${f}</li>`).join("")}
        </ul>
        <div class="wiki-btn-wrap" style="display:flex; flex-direction:column; gap:7px;">
          ${partsList.length > 0 ? `<button type="button" id="btn-hangar-open-anatomy" class="btn-action primary" style="width:100%;">
            ${en ? `🔬 Inspect All ${partsList.length} Components & Blueprints` : `🔬 Изучить все ${partsList.length} узлов и чертежи`}
          </button>` : ""}
          <a href="${cur.wikiUrl}" target="_blank" rel="noopener noreferrer" class="btn-action" style="width:100%;">
            ${en ? "📖 Read more on Wikipedia ↗" : "📖 Читать подробнее в Википедии ↗"}
          </a>
        </div>
      `;
      const openAnatBtn = document.getElementById("btn-hangar-open-anatomy");
      if (openAnatBtn && partsList.length > 0) {
        openAnatBtn.addEventListener("click", () => openHangarAnatomyPart(partsList[0].id));
      }
      if (hangarAnatHintEl) {
        hangarAnatHintEl.classList.toggle("visible", currentTopView === "hangar" && engine.hangarSelectedPartId <= 0);
      }
    }

    // Custom .glb live preview (File picker + Drag-and-Drop onto 3D Hangar!)
    async function handleCustomGlbFile(file) {
      if (!file || !window.OrbitaGlbLoader) return;
      if (!file.name.toLowerCase().endsWith(".glb")) {
        showToast(isEn() ? "Please drop a binary .glb (glTF 2.0) file" : "Поддерживаются бинарные файлы .glb (glTF 2.0)");
        return;
      }
      try {
        const res = await window.OrbitaGlbLoader.previewCustomGlbFile(
          file, engine.hangarModelKey, engine, window.SpacecraftLibrary.MODEL_SPECS
        );
        if (currentTopView !== "hangar") switchTopView("hangar");
        else renderHangarPanel(engine.hangarModelKey);
        showToast(isEn()
          ? `✅ Loaded ${file.name} (${res.triangles.toLocaleString("en-US")} tris)`
          : `✅ Загружена модель ${file.name} (${res.triangles.toLocaleString("ru-RU")} полигонов)`);
      } catch (err) {
        showToast(isEn() ? `GLB load error: ${err.message}` : `Ошибка чтения .glb: ${err.message}`);
      }
    }

    const btnHangarGlb = document.getElementById("btn-hangar-glb");
    const hangarGlbInput = document.getElementById("hangar-glb-input");
    if (btnHangarGlb && hangarGlbInput) {
      btnHangarGlb.addEventListener("click", () => hangarGlbInput.click());
      hangarGlbInput.addEventListener("change", () => {
        if (hangarGlbInput.files && hangarGlbInput.files[0]) {
          handleCustomGlbFile(hangarGlbInput.files[0]);
          hangarGlbInput.value = "";
        }
      });
    }
    for (const dropTarget of [hangarPanel, canvas]) {
      dropTarget.addEventListener("dragover", (e) => {
        if (currentTopView !== "hangar") return;
        e.preventDefault();
        hangarPanel.classList.add("drag-over");
      });
      dropTarget.addEventListener("dragleave", () => hangarPanel.classList.remove("drag-over"));
      dropTarget.addEventListener("drop", (e) => {
        if (currentTopView !== "hangar") return;
        e.preventDefault();
        hangarPanel.classList.remove("drag-over");
        const f = e.dataTransfer?.files?.[0];
        if (f) handleCustomGlbFile(f);
      });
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
      const en = isEn();
      const barsEl = document.getElementById("constellation-bars");
      const items = [
        { key: "starlink",   label: "SpaceX Starlink", color: "#d6e6ff" },
        { key: "other_comms",label: en ? "Commercial Comms (GEO / Kuiper / Qianfan)" : "Коммерческая связь (GEO / Kuiper / Qianfan)", color: "#57a3ff" },
        { key: "oneweb",     label: "Eutelsat OneWeb", color: "#ff9e38" },
        { key: "science",    label: en ? "Science, Weather & Earth Observation" : "Наука, Погода и ДЗЗ", color: "#c27aff" },
        { key: "russia_all", label: en ? "🇷🇺 Russian Fleet (total)" : "🇷🇺 Российская группировка (всего)", color: "#ff5c57" },
        { key: "gnss",       label: en ? "Global Navigation (GLONASS / GPS / Galileo / BeiDou)" : "Глобальная навигация (ГЛОНАСС / GPS / Galileo / BeiDou)", color: "#3df094" },
        { key: "buro1440",   label: en ? "⚡ Buro 1440 (Rassvet-1/2/3)" : "⚡ Бюро 1440 («Рассвет-1/2/3»)", color: "#00e5ff" },
        { key: "stations",   label: en ? "Crewed Space Stations (ISS / Tiangong)" : "Пилотируемые станции (МКС / Тяньгун)", color: "#ffdb3d" }
      ];
      const satUnit = en ? "sats" : "КА";
      barsEl.innerHTML = items.map((it) => {
        const cnt = countMatching(it.key, -1);
        const pct = Math.max(1.2, (cnt / sys.count) * 100);
        return `
          <div class="cbar-row" data-fkey="${it.key}">
            <div class="cbar-head">
              <span style="color:#eef4ff">${it.label}</span>
              <span style="font-family:var(--font-mono); color:${it.color}">${cnt.toLocaleString(nLoc())} ${satUnit}</span>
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

      if (window.OrbitaKnowledgeHub) {
        window.OrbitaKnowledgeHub.refresh(sys);
        return;
      }

      const hc = document.getElementById("history-chart-canvas");
      if (hc) {
        const dpr = window.devicePixelRatio || 1;
        const w = hc.clientWidth || 480, h = hc.clientHeight || 220;
        hc.width = w * dpr; hc.height = h * dpr;
        const ctx = hc.getContext("2d");
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        const hist = sys.history;
        const maxV = Math.max(...hist.map((x) => x[1]));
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
          const v = pt[1];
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
      document.getElementById("active-count").textContent = visibleIndices.length.toLocaleString(nLoc());
      if (isMoonBody()) {
        const en = isEn();
        const moonLabels = {
          all: en ? "active satellites in lunar orbit" : "активных спутников на орбите Луны",
          moon_science: en ? "lunar science & mapping orbiters" : "научных орбитеров Луны",
          moon_relay: en ? "lunar relay satellites (Queqiao-2 / Tiandu)" : "лунных ретрансляторов связи",
          moon_cislunar: en ? "cislunar NRHO Halo & DRO spacecraft" : "аппаратов на орбитах NRHO и DRO",
          country_US: en ? "NASA lunar orbiters" : "лунных аппаратов NASA (США)",
          country_CN: en ? "Chinese lunar orbiters (CNSA / CAS)" : "лунных аппаратов Китая (CNSA)",
          country_IN: en ? "Indian lunar orbiter (ISRO)" : "лунных аппаратов Индии (ISRO)",
          country_KR: en ? "South Korean lunar orbiter (KARI)" : "лунных аппаратов Кореи (KARI)"
        };
        document.getElementById("active-label").textContent = moonLabels[activeFilter] || moonLabels.all;
        return;
      }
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
      forcePropagateOnce = true;
      playBtn.textContent = "❚❚";
      document.querySelectorAll("[data-speed]").forEach((b) => b.classList.toggle("active", b.dataset.speed === "1"));
    });

    // -------------------------------------------------------------------------
    // 11. CELESTRAK LIVE SYNC & INSTALL MODAL
    // -------------------------------------------------------------------------
    const statusDot = document.getElementById("tle-status-dot");
    const statusText = document.getElementById("tle-status-text");
    let tleSyncInFlight = false;

    async function triggerTleSync(force = false) {
      if (tleSyncInFlight) return;
      tleSyncInFlight = true;
      try {
        const res = await window.TleSync.syncLiveCatalog(earthSys, force, (state, msg) => {
          statusDot.classList.toggle("syncing", state === "syncing");
          statusText.textContent = msg;
        });
        if (res.updated > 0 || res.added > 0) {
          forcePropagateOnce = true;
          if (!isMoonBody()) {
            engine.syncCatalogBuffers();
            applyFilters();
            if (currentTopView === "pin" && engine.userLocation) refreshPinFullAnalysis();
          }
          drawSparkline();
          if (force) showToast(isEn()
            ? `Orbits synced: ${earthSys.count.toLocaleString("en-US")} sats`
            : `Орбиты синхронизированы: ${earthSys.count.toLocaleString("ru-RU")} КА`);
        } else if (force) {
          showToast(isEn() ? "Using up-to-date built-in catalog" : "Используется актуальный встроенный каталог");
        }
      } finally {
        tleSyncInFlight = false;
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
          showToast(isEn()
            ? `🛰️ Selected in sky: ${dispSatName(sys.names[satIdx])}`
            : `🛰️ Выбран в небе: ${dispSatName(sys.names[satIdx])}`);
        }
      );

      // Render quick 1-click preset chips (Earth cities OR Lunar Landmarks when orbiting the Moon!)
      function renderPinPresetChips() {
        const en = isEn();
        if (isMoonBody() && moonSys && moonSys.landmarks && moonSys.landmarks.length) {
          pinPresetChips.innerHTML = moonSys.landmarks.map((p, idx) => {
            const dispName = en ? (p.enName || p.name) : p.name;
            return `
              <button class="pin-preset-chip ${idx === 0 ? "active" : ""}" data-plat="${p.lat}" data-plon="${p.lon}" data-pname="${dispName}">
                ${dispName}
              </button>
            `;
          }).join("");
        } else {
          const featuredPresets = window.ObserverSkyComm.PRESET_PLACES.filter((p) => p.featured);
          pinPresetChips.innerHTML = featuredPresets.map((p, idx) => {
            const dispName = window.OrbitaI18n ? window.OrbitaI18n.cityLabel(p.name) : p.name;
            return `
              <button class="pin-preset-chip ${idx === 0 ? "active" : ""}" data-plat="${p.lat}" data-plon="${p.lon}" data-pname="${p.name}">
                ${dispName}
              </button>
            `;
          }).join("");
        }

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

    function formatLocalTimeRu(ms, lonDeg, latDeg = 55) {
      // Accurate Russian & Eurasian civil UTC offsets (Kaliningrad UTC+2, SPb/Moscow UTC+3, Yakutsk/Tiksi/Vostochny/Tokyo UTC+9, Vladivostok UTC+10)
      let tzOffsetHours = Math.round(lonDeg / 15);
      if (lonDeg >= 19.5 && lonDeg < 27.0 && latDeg >= 53.0) tzOffsetHours = 2;
      else if (lonDeg >= 27.0 && lonDeg < 44.0) tzOffsetHours = 3;
      else if (lonDeg >= 44.0 && lonDeg < 52.0) tzOffsetHours = 4;
      else if (lonDeg >= 52.0 && lonDeg < 66.0) tzOffsetHours = 5;
      else if (lonDeg >= 66.0 && lonDeg < 80.0) tzOffsetHours = 6;
      else if (lonDeg >= 80.0 && lonDeg < 97.0) tzOffsetHours = 7;
      else if (lonDeg >= 97.0 && lonDeg < 114.0) tzOffsetHours = 8;
      else if (lonDeg >= 114.0 && lonDeg < 130.5) tzOffsetHours = 9;
      else if (lonDeg >= 130.5 && lonDeg < 146.0 && latDeg < 41.0) tzOffsetHours = 9;
      else if (lonDeg >= 130.5 && lonDeg < 142.0) tzOffsetHours = 10;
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

      const en = isEn();
      const months = en
        ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        : ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
      const dayLabel = sameDay
        ? (en ? "Today" : "Сегодня")
        : (isTomorrow ? (en ? "Tomorrow" : "Завтра") : `${localDate.getUTCDate()} ${months[localDate.getUTCMonth()]}`);
      const sign = tzOffsetHours >= 0 ? `+${tzOffsetHours}` : `${tzOffsetHours}`;
      return {
        dayLabel,
        hhmm: `${pad(localDate.getUTCHours())}:${pad(localDate.getUTCMinutes())}`,
        hhmmss: `${pad(localDate.getUTCHours())}:${pad(localDate.getUTCMinutes())}:${pad(localDate.getUTCSeconds())}`,
        tzBadge: `UTC${sign}`
      };
    }

    function updatePinHeaderUI() {
      const en = isEn();
      const hasPin = !!engine.userLocation;
      btnPinClear.style.display = hasPin ? "inline-flex" : "none";
      if (!hasPin) {
        pinPlaceTitle.textContent = en ? "No pin placed" : "Булавка не установлена";
        pinPlaceCoords.textContent = en
          ? "Choose a city, address, or click on the 3D globe"
          : "Выберите город, адрес или кликните на карту";
        pinPresetChips.querySelectorAll(".pin-preset-chip").forEach((c) => c.classList.remove("active"));
        return;
      }
      pinPlaceTitle.textContent = window.OrbitaI18n ? window.OrbitaI18n.cityLabel(pinState.title) : pinState.title;
      const ns = pinState.lat >= 0
        ? `${pinState.lat.toFixed(2)}° ${en ? "N" : "с.ш."}`
        : `${(-pinState.lat).toFixed(2)}° ${en ? "S" : "ю.ш."}`;
      const ew = pinState.lon >= 0
        ? `${pinState.lon.toFixed(2)}° ${en ? "E" : "в.д."}`
        : `${(-pinState.lon).toFixed(2)}° ${en ? "W" : "з.д."}`;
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
      showToast(isEn() ? "📍 Pin removed from 3D globe" : "📍 Булавка убрана с 3D-глобуса");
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
        showToast(isEn()
          ? "📌 Click anywhere on the 3D Earth to place your pin"
          : "📌 Кликните в любое место на 3D-Земле, чтобы поставить булавку");
      }
    });

    engine.onEarthPick = async (latDeg, lonDeg) => {
      engine.pinPickMode = false;
      btnPinPickGlobe.classList.remove("picking");
      if (isMoonBody()) {
        const en = isEn();
        const side = Math.abs(lonDeg) > 90 ? (en ? "Far Side" : "Обратная сторона") : (en ? "Near Side" : "Видимая сторона");
        const lbl = en ? `Moon (${side})` : `Луна (${side})`;
        setPinLocation(latDeg, lonDeg, lbl, false);
        showToast(en ? `🌙 Lunar pin placed: ${lbl}` : `🌙 Точка на Луне: ${lbl}`);
        return;
      }
      const prelim = window.ObserverSkyComm.nearestOfflinePlaceLabel(latDeg, lonDeg);
      setPinLocation(latDeg, lonDeg, prelim, false);
      showToast(isEn() ? `📍 Pin placed: ${prelim}` : `📍 Булавка установлена: ${prelim}`);
      const exactTitle = await window.ObserverSkyComm.reverseGeocodeLabel(latDeg, lonDeg);
      if (Math.hypot(pinState.lat - latDeg, pinState.lon - lonDeg) < 0.02) {
        pinState.title = exactTitle;
        updatePinHeaderUI();
      }
    };

    btnPinMyGps.addEventListener("click", () => btnMyLoc.click());

    // Address / City Search Input with Debounce + Stale-Response Guard
    let addrTimer = null;
    let addrReqId = 0;
    pinAddrInput.addEventListener("input", () => {
      const q = pinAddrInput.value.trim();
      if (addrTimer) clearTimeout(addrTimer);
      addrReqId++;
      if (q.length < 1) {
        pinAddrResults.classList.remove("open");
        return;
      }
      const reqToken = addrReqId;
      addrTimer = setTimeout(async () => {
        const hits = await window.ObserverSkyComm.searchPlaces(q);
        if (reqToken !== addrReqId || pinAddrInput.value.trim() !== q) return;
        if (!hits.length) {
          pinAddrResults.innerHTML = `<div class="search-item"><span class="search-meta">${isEn() ? "Location not found" : "Адрес не найден"}</span></div>`;
        } else {
          pinAddrResults.innerHTML = hits.map((h, i) => `
            <div class="search-item" data-hidx="${i}">
              <div class="search-item-left">
                <span>📍</span>
                <span class="search-name">${escapeHtml(h.name)}</span>
              </div>
              <span class="search-meta">${escapeHtml(h.sub || "")}</span>
            </div>
          `).join("");
          pinAddrResults.querySelectorAll(".search-item[data-hidx]").forEach((el) => {
            el.addEventListener("click", () => {
              const item = hits[parseInt(el.dataset.hidx, 10)];
              addrReqId++;
              pinAddrInput.value = "";
              pinAddrResults.classList.remove("open");
              setPinLocation(item.lat, item.lon, item.name, true);
              showToast(isEn() ? `📍 Location selected: ${item.name}` : `📍 Выбрана точка: ${item.name}`);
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
      btn.title = exp
        ? (isEn() ? "Collapse sky map" : "Свернуть карту неба")
        : (isEn() ? "Expand sky map" : "Увеличить карту неба");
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

      // On the Moon: no weather, no comm tab, no 7-day Earth cloud passes — purely "Overhead Now" + Lunar Sky Dome!
      if (isMoonBody()) return;

      // 1. Compute 24h Radio Coverage Timeline immediately
      pinState.timeline24h = window.ObserverSkyComm.computeComm24hTimeline(sys, pinState.lat, pinState.lon, Date.now());
      if (pinState.tab === "comm") {
        window.ObserverSkyComm.drawComm24hChart(document.getElementById("pin-comm-24h-canvas"), pinState.timeline24h);
      }

      // 2. Fetch 7-day 3-layer Cloud & Precipitation Forecast + Compute 7-day Visible Passes
      document.getElementById("pin-sky-status").textContent = isEn()
        ? "Updating cloud forecast & computing passes..."
        : "Обновление прогноза облачности и расчёт пролётов...";
      const latSnapshot = pinState.lat, lonSnapshot = pinState.lon;
      const weather = weatherService ? await weatherService.fetch7DayHourly(latSnapshot, lonSnapshot) : null;
      if (!engine.userLocation || Math.hypot(pinState.lat - latSnapshot, pinState.lon - lonSnapshot) > 0.05) return;

      pinState.weather = weather;
      pinState.passes7d = window.ObserverSkyComm.computeVisiblePasses7Days(
        sys, pinState.lat, pinState.lon, Date.now(), weather
      );

      renderWeatherCardUI();
      renderPasses7dList();
    }

    function renderWeatherCardUI() {
      const en = isEn();
      const statusEl = document.getElementById("pin-sky-status");
      const detailEl = document.getElementById("pin-cloud-detail");
      const winEl = document.getElementById("pin-clear-windows");
      const scan = pinState.lastScan;

      const isNight = scan ? scan.sunElDeg < -12 : false;
      const isTwilight = scan ? (scan.sunElDeg >= -12 && scan.sunElDeg < -4.5) : false;
      const isDay = scan ? scan.sunElDeg >= -4.5 : false;

      const timeOfDayTxt = !scan
        ? ""
        : (isNight
            ? (en ? "🌑 Night" : "🌑 Ночь")
            : isTwilight
              ? (en ? "🌆 Twilight" : "🌆 Сумерки")
              : (en ? "☀️ Daytime" : "☀️ Светлое время суток"));

      if (pinState.weather && pinState.weather.online) {
        const wNow = pinState.weather.getAtMs(simTimeMs) || pinState.weather.getAtMs(Date.now());
        if (wNow) {
          const skyIcon = wNow.eff <= 22
            ? (isDay ? (en ? "☀️ Clear" : "☀️ Ясно") : (en ? "🌟 Clear" : "🌟 Ясно"))
            : (wNow.eff <= 68
                ? (en ? "🌤 Partly cloudy" : "🌤 Переменная облачность")
                : (en ? "☁️ Overcast" : "☁️ Пасмурно"));

          statusEl.textContent = `${skyIcon} (${wNow.eff}%) · ${wNow.temp >= 0 ? "+" : ""}${wNow.temp}°C${timeOfDayTxt ? ` · ${timeOfDayTxt}` : ""}`;

          // Multi-source verification summary
          const srcs = Array.isArray(wNow.sources) ? wNow.sources : [];
          const srcList = srcs.map((s) => `${s.name} ${s.eff}%`).join(", ");
          const srcPrefix = srcs.length >= 2
            ? (en
                ? `Verified by ${srcs.length} models (${srcList})`
                : `Сверено по ${srcs.length} моделям (${srcList})`)
            : (srcs.length === 1
                ? (en ? `Source: ${srcList}` : `Источник: ${srcList}`)
                : (en ? "ECMWF / ICON / GFS" : "Модели ECMWF / ICON / GFS"));
          const divNote = wNow.divergent
            ? (en ? " · ⚠️ models diverge (conservative)" : " · ⚠️ модели расходятся (осторожный прогноз)")
            : "";
          detailEl.textContent = en
            ? `${srcPrefix} · Low clouds: ${wNow.low}% · Precip: ${wNow.precip}%${divNote}`
            : `${srcPrefix} · Нижний ярус: ${wNow.low}% · Осадки: ${wNow.precip}%${divNote}`;
        } else {
          statusEl.textContent = en
            ? `Weather loaded${timeOfDayTxt ? ` · ${timeOfDayTxt}` : ""}`
            : `Метеопрогноз загружен${timeOfDayTxt ? ` · ${timeOfDayTxt}` : ""}`;
        }

        const clearWins = window.ObserverSkyComm.findClearNightWindows(
          pinState.lat, pinState.lon, pinState.weather, Date.now()
        );
        if (clearWins.length > 0) {
          const items = clearWins.slice(0, 3).map((cw) => {
            const t0 = formatLocalTimeRu(cw.startMs, pinState.lon, pinState.lat);
            const t1 = formatLocalTimeRu(cw.endMs, pinState.lon, pinState.lat);
            return en
              ? `<strong>${t0.dayLabel} ${t0.hhmm}–${t1.hhmm}</strong> (clouds ~${cw.minCloud}%)`
              : `<strong>${t0.dayLabel} ${t0.hhmm}–${t1.hhmm}</strong> (облака ~${cw.minCloud}%)`;
          });
          winEl.innerHTML = en
            ? `✨ <strong>Upcoming clear night windows:</strong> ${items.join(" · ")}`
            : `✨ <strong>Ближайшие ночные прояснения:</strong> ${items.join(" · ")}`;
        } else {
          winEl.innerHTML = en
            ? `☁️ Dense cloud cover over the next few nights — watch for brief clearings on the live radar.`
            : `☁️ На ближайшие ночи плотная облачность — ловите редкие просветы по радару осадков.`;
        }
      } else {
        statusEl.textContent = timeOfDayTxt
          ? timeOfDayTxt
          : (en ? "Offline astronomical calculation" : "Автономный астрономический расчёт");
        detailEl.textContent = en
          ? "Offline mode: pass predictions computed without live multi-source cloud check"
          : "Оффлайн-режим: расчёт пролётов без онлайн-проверки облачности";
        winEl.innerHTML = "";
      }
    }

    function renderPasses7dList() {
      const en = isEn();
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
                ? (en
                    ? "No clear-sky night passes in the next 7 days — uncheck \"Clear skies only\" to view all passes."
                    : "В ближайшие 7 дней нет ночных пролётов с ясной погодой — снимите галочку «Только с прояснением», чтобы увидеть все пролёты.")
                : (en
                    ? "No illuminated night passes of bright satellites over this latitude in the next 7 days (e.g., polar day or polar night)."
                    : "В ближайшие 7 дней над этой широтой нет ночных освещённых пролётов ярких КА (например, идёт полярный день или полярная ночь).")}
            </div>
          </div>
        `;
        return;
      }

      listEl.innerHTML = passes.slice(0, 26).map((p, idx) => {
        const tRise = formatLocalTimeRu(p.riseMs, pinState.lon, pinState.lat);
        const tMax = formatLocalTimeRu(p.maxMs, pinState.lon, pinState.lat);
        const tSet = formatLocalTimeRu(p.setMs, pinState.lon, pinState.lat);
        const pName = dispSatName(p.name);
        const i18n = window.OrbitaI18n;
        const maxComp = i18n ? i18n.compass(p.maxCompass) : p.maxCompass;
        const riseComp = i18n ? i18n.compass(p.riseCompass) : p.riseCompass;
        const setComp = i18n ? i18n.compass(p.setCompass) : p.setCompass;
        let wBadge = `<span class="pin-row-badge ideal">${en ? "Bright pass" : "Яркий пролёт"}</span>`;
        if (p.weatherTier === "ideal") {
          wBadge = `<span class="pin-row-badge ideal">🌟 ${en ? "Clear" : "Ясно"} (${p.weather.eff}%)</span>`;
        } else if (p.weatherTier === "partly") {
          wBadge = `<span class="pin-row-badge partly">🌤 ${en ? "Clouds" : "Облака"} ${p.weather.eff}%</span>`;
        } else if (p.weatherTier === "cloudy") {
          wBadge = `<span class="pin-row-badge cloudy">☁️ ${en ? "Overcast" : "Пасмурно"} ${p.weather.eff}%</span>`;
        }
        const eclComp = p.eclipseEntryPt && i18n ? i18n.compass(p.eclipseEntryPt.compass) : (p.eclipseEntryPt?.compass || "");
        const eclTxt = p.eclipseEntryPt
          ? (en
              ? ` · 🌑 Enters shadow at ${Math.round(p.eclipseEntryPt.elDeg)}° (${eclComp})`
              : ` · 🌑 Уйдёт в тень на ${Math.round(p.eclipseEntryPt.elDeg)}° (${eclComp})`)
          : "";
        const isIss = p.norad === 25544;
        const liveApp = window.ObserverSkyComm && typeof window.ObserverSkyComm.describeVisualAppearance === "function"
          ? window.ObserverSkyComm.describeVisualAppearance(sys, p.satIdx, p.mag, true)
          : p.appearance;
        const appColor = liveApp?.colorHex || "#ffe680";
        const appHint = liveApp?.hint || "";
        return `
          <div class="pin-pass-card ${pinState.selectedPassIdx === idx ? "active" : ""}" data-pidx="${idx}">
            <div class="pin-row-top">
              <span class="pin-row-name">${isIss ? "⭐ " : ""}${tMax.dayLabel}, ${tMax.hhmm} — ${escapeHtml(pName)}</span>
              ${wBadge}
            </div>
            <div class="pin-row-meta">
              ${tRise.hhmm}–${tSet.hhmm} (${p.durationMin} ${en ? "min" : "мин"}) · ${en ? "Max el." : "Макс."} <strong>${p.maxEl}° (${maxComp})</strong> · ${riseComp} → ${setComp} · ${en ? "mag" : "блеск"} <strong>${p.mag.toFixed(1)}m</strong>${eclTxt}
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
          const chosenName = dispSatName(chosen.name);
          renderPasses7dList();

          // Show trajectory arc on Starry Sky Dome & offer 1-click time jump + live pass clock!
          if (skyDome) {
            skyDome.activePass = chosen;
            setPanelOpen(inspector, false, "block");
            setPanelOpen(skyDomeCard, true, "flex");
            const tRise = formatLocalTimeRu(chosen.riseMs, pinState.lon, pinState.lat);
            const tMax = formatLocalTimeRu(chosen.maxMs, pinState.lon, pinState.lat);
            const tSet = formatLocalTimeRu(chosen.setMs, pinState.lon, pinState.lat);
            const banner = document.getElementById("sky-dome-pass-banner");
            banner.style.display = "flex";
            banner.innerHTML = en
              ? `
                <div class="sky-dome-pass-top">
                  <span>Arc: <strong>${escapeHtml(chosenName)}</strong> (${tMax.dayLabel}, max ${chosen.maxEl}°)</span>
                  <button class="pin-mini-btn js-jump-pass-time">⏱ Watch pass</button>
                </div>
                <div class="sky-dome-pass-times">Rise ${tRise.hhmmss} → Peak ${tMax.hhmmss} → Set ${tSet.hhmmss} (${tMax.tzBadge})</div>
                <div class="sky-dome-pass-live">
                  <span id="sky-dome-pass-clock">🕒 —</span>
                  <span id="sky-dome-pass-pos">—</span>
                </div>
                <div class="sky-dome-pass-bar"><div id="sky-dome-pass-fill" class="sky-dome-pass-fill"></div></div>
              `
              : `
                <div class="sky-dome-pass-top">
                  <span>Дуга: <strong>${escapeHtml(chosenName)}</strong> (${tMax.dayLabel}, макс. ${chosen.maxEl}°)</span>
                  <button class="pin-mini-btn js-jump-pass-time">⏱ Смотреть пролёт</button>
                </div>
                <div class="sky-dome-pass-times">Восход ${tRise.hhmmss} → Пик ${tMax.hhmmss} → Заход ${tSet.hhmmss} (${tMax.tzBadge})</div>
                <div class="sky-dome-pass-live">
                  <span id="sky-dome-pass-clock">🕒 —</span>
                  <span id="sky-dome-pass-pos">—</span>
                </div>
                <div class="sky-dome-pass-bar"><div id="sky-dome-pass-fill" class="sky-dome-pass-fill"></div></div>
              `;
            updateActivePassClockUI(chosen, pinState.lastScan);
            if (!pinState.lastScan) {
              const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
              pinState.lastScan = window.ObserverSkyComm.scanOverheadNow(sys, pinState.lat, pinState.lon, jdNow, chosen.satIdx);
            }
            skyDome.render(pinState.lastScan, chosen.satIdx);
            banner.querySelector(".js-jump-pass-time").addEventListener("click", () => {
              simTimeMs = chosen.riseMs;
              speedMult = 20.0;
              isPaused = false;
              forcePropagateOnce = true;
              playBtn.textContent = "❚❚";
              document.querySelectorAll("[data-speed]").forEach((b) => b.classList.toggle("active", b.dataset.speed === "20"));
              const jdRise = window.OrbitalMath.msToJulianDate(simTimeMs);
              sys.propagateAll(jdRise);
              engine.positionsDirty = true;
              selectSatellite(chosen.satIdx, false, false);
              updateLivePinUI();
              showToast(isEn()
                ? `⏱ Jumped to ${chosenName} rise (20× speed)`
                : `⏱ Перенесено на восход ${chosenName} (скорость 20×)`);
            });
          }
        });
      });
    }

    function updateLivePinUI() {
      if (currentTopView !== "pin" || !engine.userLocation || !window.ObserverSkyComm) return;
      const en = isEn();
      const jd = window.OrbitalMath.msToJulianDate(simTimeMs);
      const trackedIdx = (skyDome && skyDome.activePass && skyDome.activePass.satIdx >= 0) ? skyDome.activePass.satIdx : engine.selectedIdx;
      const scan = window.ObserverSkyComm.scanOverheadNow(sys, pinState.lat, pinState.lon, jd, trackedIdx);
      pinState.lastScan = scan;

      applyFilters(true);

      if (pinState.tab === "sky") {
        if (!isMoonBody()) renderWeatherCardUI();
        const listToShow = (!isMoonBody() && pinState.scope === "visible")
          ? scan.above.filter((s) => s.norad === 25544 || (s.sunlit && s.mag <= 4.5))
          : scan.above;
        document.getElementById("pin-now-count").textContent = `${listToShow.length} ${en ? "sats" : "КА"}`;
        const wNow = (!isMoonBody() && pinState.weather && pinState.weather.online)
          ? (pinState.weather.getAtMs(simTimeMs) || pinState.weather.getAtMs(Date.now()))
          : null;
        const skyBlockedByClouds = !!(wNow && (wNow.eff >= 75 || wNow.precip >= 45));
        const isDaylight = scan.sunElDeg >= -4.5;
        const isTwilight = scan.sunElDeg >= -12 && scan.sunElDeg < -4.5;
        let scopeNoteHtml = "";
        if (!isMoonBody() && pinState.scope === "visible") {
          let bannerText = "";
          let bannerBorder = "rgba(150,190,235,0.32)";
          let bannerBg = "rgba(120,160,210,0.10)";
          let bannerCol = "#d6e6ff";

          if (isDaylight) {
            bannerBorder = "rgba(255,207,74,0.35)";
            bannerBg = "rgba(255,207,74,0.08)";
            bannerCol = "#ffe8a3";
            bannerText = en
              ? "☀️ Daytime sky — satellites are not visible to the naked eye right now (showing bright sunlit targets for reference)."
              : "☀️ Светлое время суток — днём спутники глазом не видны (показаны яркие КА для ориентира).";
          } else if (wNow && wNow.precip >= 45) {
            bannerText = en
              ? `🌧 Precipitation & dense clouds (${wNow.eff}%) — viewing blocked from ground; showing bright sunlit targets above.`
              : `🌧 Осадки и плотные облака (${wNow.eff}%) — наблюдение невозможно; показаны яркие КА над облаками.`;
          } else if (wNow && wNow.eff >= 75) {
            bannerText = en
              ? `⛔ Sky overcast (${wNow.eff}% clouds) — satellites obscured from ground; showing bright sunlit targets above.`
              : `⛔ Небо затянуто (${wNow.eff}%) — с земли спутники не видны; показаны яркие КА над облаками.`;
          } else if (wNow && wNow.eff >= 45) {
            bannerBorder = "rgba(255,207,74,0.35)";
            bannerBg = "rgba(255,207,74,0.08)";
            bannerCol = "#ffe8a3";
            bannerText = en
              ? `⚠️ Limited visibility (${wNow.eff}% clouds) — observable in cloud breaks only.`
              : `⚠️ Видимость ограниченная (${wNow.eff}%) — наблюдение возможно только в просветах.`;
          } else if (wNow && wNow.eff >= 22) {
            bannerBorder = "rgba(61,240,148,0.35)";
            bannerBg = "rgba(61,240,148,0.08)";
            bannerCol = "#c7ffe2";
            bannerText = isTwilight
              ? (en ? `👀 Twilight · light clouds (${wNow.eff}%) — bright satellites are visible.` : `👀 Сумерки · лёгкая облачность (${wNow.eff}%) — видны яркие КА.`)
              : (en ? `👀 Good viewing · light clouds (${wNow.eff}%).` : `👀 Лёгкая облачность (${wNow.eff}%) — хорошие условия для наблюдений.`);
          } else if (wNow) {
            bannerBorder = "rgba(61,240,148,0.42)";
            bannerBg = "rgba(61,240,148,0.10)";
            bannerCol = "#d4ffea";
            bannerText = isTwilight
              ? (en ? `✨ Twilight · clear sky (${wNow.eff}%) — bright satellites clearly visible.` : `✨ Сумерки · ясно (${wNow.eff}%) — отлично видны яркие КА.`)
              : (en ? `✨ Clear dark sky (${wNow.eff}%) — excellent viewing conditions.` : `✨ Ясное тёмное небо (${wNow.eff}%) — отличные условия для наблюдений.`);
          } else {
            bannerBorder = "rgba(0,229,255,0.32)";
            bannerBg = "rgba(0,229,255,0.08)";
            bannerCol = "#d4f6ff";
            bannerText = en
              ? "🌑 Dark sky — check local cloud cover (offline mode)."
              : "🌑 Тёмное небо — проверьте облачность на улице (оффлайн-режим).";
          }
          scopeNoteHtml = `<div class="pin-sat-row" style="cursor:default; border-color:${bannerBorder}; background:${bannerBg};"><div class="pin-row-meta" style="color:${bannerCol};">${bannerText}</div></div>`;
        }
        const overEl = document.getElementById("pin-overhead-list");
        if (listToShow.length === 0) {
          overEl.innerHTML = scopeNoteHtml + `<div class="pin-sat-row"><div class="pin-row-meta">${
            pinState.scope === "visible"
              ? (en
                  ? "No bright sunlit satellites overhead right now — switch to \"Overhead Now\" to see all active spacecraft."
                  : "Сейчас над точкой нет освещённых ярких спутников — переключитесь на «Сейчас над точкой», чтобы увидеть все пролетающие КА.")
              : (en
                  ? "No active satellites above 25° elevation right now."
                  : "Сейчас над точкой (>25°) нет активных КА")
          }</div></div>`;
        } else {
          overEl.innerHTML = scopeNoteHtml + listToShow.slice(0, 18).map((s) => {
            const flag = (COUNTRY_NAMES[s.country] || s.country).split(" ")[0];
            const visBadge = s.nakedEyeNow
              ? (skyBlockedByClouds
                  ? `<span class="pin-row-badge cloudy">☁️ ${en ? "Above clouds" : "За облаками"} (${s.mag.toFixed(1)}m)</span>`
                  : `<span class="pin-row-badge eye">👁 ${en ? "Naked eye" : "Виден глазом"} (${s.mag.toFixed(1)}m)</span>`)
              : (s.sunlit
                  ? `<span class="pin-row-badge partly">☀️ ${en ? "Sunlit · el." : "Освещён · выс."} ${Math.round(s.elDeg)}°</span>`
                  : `<span class="pin-row-badge cloudy">🌑 ${en ? "In shadow · el." : "В тени · выс."} ${Math.round(s.elDeg)}°</span>`);
            const appColor = s.appearance?.colorHex || "#d8e8ff";
            const appHint = s.appearance?.hint || "";
            return `
              <div class="pin-sat-row" data-sidx="${s.index}">
                <div class="pin-row-top">
                  <span class="pin-row-name">${flag} ${dispSatName(s.name)}</span>
                  ${visBadge}
                </div>
                <div class="pin-row-meta">
                  ${en ? "Compass" : "Компас"}: <strong>${s.compass} (${Math.round(s.azDeg)}°)</strong> · ${en ? "El." : "Высота"}: <strong>${Math.round(s.elDeg)}°</strong> · ${s.altKm.toLocaleString(nLoc())} ${en ? "km" : "км"} · ${s.role}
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
          const placeTitle = window.OrbitaI18n ? window.OrbitaI18n.cityLabel(pinState.title) : pinState.title;
          document.getElementById("sky-dome-subtitle").textContent = en
            ? `${placeTitle} · Visible on dome: ${shownCnt} sats (above 25°: ${scan.above.length})`
            : `${placeTitle} · Видимых на куполе: ${shownCnt} КА (выше 25°: ${scan.above.length})`;
        }
      } else {
        // Radio Telecom & GNSS Navigation Live Snapshot
        const comm = window.ObserverSkyComm.computeCommSnapshot(sys, pinState.lat, pinState.lon, jd);
        const bk = comm.buckets;
        const cards = [
          { key: "buro1440", title: en ? "⚡ Buro 1440 (Rassvet)" : "⚡ Бюро 1440 («Рассвет»)", b: bk.buro1440, mask: ">15°" },
          { key: "starlink", title: "🛰️ SpaceX Starlink",                                      b: bk.starlink, mask: ">20°" },
          { key: "oneweb",   title: "🌐 Eutelsat OneWeb",                                      b: bk.oneweb,   mask: ">15°" },
          { key: "geo",      title: en ? "📡 GEO (Express / Yamal)" : "📡 ГСО (Экспресс / Ямал)", b: bk.geo,    mask: ">8°" },
          { key: "heo_ru",   title: en ? "❄️ Arktika-M (Molniya)" : "❄️ Арктика-М (Молния)",     b: bk.heo_ru,   mask: ">15°" },
          { key: "glonass",  title: en ? "🧭 GLONASS (Russia)" : "🧭 ГЛОНАСС (РФ)",              b: bk.glonass,  mask: ">15°" }
        ];

        const activeBucket = bk[pinState.activeCommGroup] || bk.buro1440;
        engine.activeCommLinkIndices = activeBucket.indices || [];
        // Ensure all linked satellites (including GEO Express/Yamal at 8°–25° elevation!) are visible on the 3D globe!
        applyFilters(true);

        const cardsEl = document.getElementById("pin-comm-cards");
        cardsEl.innerHTML = cards.map((c) => {
          const cnt = c.b.count;
          const pingStr = c.b.pingMs !== null && c.b.pingMs !== undefined
            ? `~${c.b.pingMs} ${en ? "ms" : "мс"}`
            : (c.key === "glonass" && cnt > 0
                ? `${en ? "max" : "макс."} ${Math.round(c.b.maxEl)}°`
                : (en ? "no sats" : "нет КА"));
          const statusSub = cnt > 0
            ? (en
                ? `In view (${c.mask}): max ${Math.round(c.b.maxEl)}° · ${Math.round(c.b.minSlantKm).toLocaleString("en-US")} km`
                : `На связи (${c.mask}): макс. ${Math.round(c.b.maxEl)}° · ${Math.round(c.b.minSlantKm).toLocaleString("ru-RU")} км`)
            : (c.key === "geo" && Math.abs(pinState.lat) > 76
                ? (en ? "GEO belt below Earth's horizon!" : "ГСО скрыта за кривизной Земли!")
                : (en ? "Waiting for next satellite pass" : "Ожидание пролёта следующего КА"));
          return `
            <div class="pin-comm-card ${pinState.activeCommGroup === c.key ? "active" : ""}" data-ckey="${c.key}">
              <div class="pin-comm-title">
                <span>${c.title}</span>
              </div>
              <div class="pin-comm-val">${cnt} ${en ? "sats" : "КА"} · <span style="color:#7ef7b8; font-size:12.5px;">${pingStr}</span></div>
              <div class="pin-comm-sub">${statusSub}</div>
            </div>
          `;
        }).join("");

        cardsEl.querySelectorAll(".pin-comm-card").forEach((el) => {
          el.addEventListener("click", () => {
            pinState.activeCommGroup = el.dataset.ckey;
            updateLivePinUI();
            if (pinState.activeCommGroup === "geo" && engine.targetDist < 9.2) {
              engine.targetDist = 9.5;
            } else if (pinState.activeCommGroup === "heo_ru" && engine.targetDist < 7.8) {
              engine.targetDist = 8.2;
            }
          });
        });

        // GNSS Navigation Geometry (GLONASS + GPS/Galileo/BeiDou above 15° + exact GDOP/PDOP!)
        const gnssEl = document.getElementById("pin-gnss-box");
        const dop = comm.dop;
        const qual = !dop
          ? (en ? "Insufficient sats (<4)" : "Недостаточно КА (<4)")
          : (dop.pdop < 1.8
              ? (en ? "Ideal geometry (UAV / survey-grade)" : "Идеальная геометрия (БПЛА / геодезия)")
              : dop.pdop < 3.0
                ? (en ? "Good accuracy" : "Хорошая точность")
                : (en ? "Moderate accuracy" : "Умеренная точность"));
        gnssEl.innerHTML = en
          ? `
            <div style="color:#fff; font-weight:600; display:flex; justify-content:space-between;">
              <span>🧭 GNSS Navigation: GLONASS + GPS (>15°)</span>
              <span style="color:#3df094; font-family:var(--font-mono);">${bk.gnssAll.count} sats (GLONASS: ${bk.glonass.count})</span>
            </div>
            <div style="margin-top:3px;">
              Status: <strong style="color:#eafff4;">${qual}</strong>${comm.estPosAccuracyM ? ` · 2D RMS (L1/L5): <strong>~${comm.estPosAccuracyM} m</strong>` : ""}
            </div>
            ${dop ? `<div style="margin-top:2px; font-family:var(--font-mono); font-size:11px; color:#9ceeff;">GDOP ${dop.gdop.toFixed(2)} · PDOP ${dop.pdop.toFixed(2)} · HDOP ${dop.hdop.toFixed(2)}</div>` : ""}
          `
          : `
            <div style="color:#fff; font-weight:600; display:flex; justify-content:space-between;">
              <span>🧭 Навигация ГЛОНАСС + GPS (>15°)</span>
              <span style="color:#3df094; font-family:var(--font-mono);">${bk.gnssAll.count} КА (РФ: ${bk.glonass.count})</span>
            </div>
            <div style="margin-top:3px;">
              Статус: <strong style="color:#eafff4;">${qual}</strong>${comm.estPosAccuracyM ? ` · 2D СКО (L1/L5): <strong>~${comm.estPosAccuracyM} м</strong>` : ""}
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
      const projCount = typeof engine._scaleProjCount === "number" ? engine._scaleProjCount : projs.length;
      for (let i = 0; i < altTagPool.length; i++) {
        const el = altTagPool[i];
        if (i < projCount) {
          const p = projs[i];
          if (!el._vis) {
            el.style.display = "block";
            el._vis = true;
          }
          if (el._lx === undefined || Math.abs(el._lx - p.x) > 0.25 || Math.abs(el._ly - p.y) > 0.25) {
            el._lx = p.x;
            el._ly = p.y;
            el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(6px, -50%)`;
          }
          const lbl = window.OrbitaI18n ? window.OrbitaI18n.altRingLabel(p.label) : p.label;
          if (el.textContent !== lbl) el.textContent = lbl;
        } else if (el._vis !== false) {
          el.style.display = "none";
          el._vis = false;
        }
      }
    }

    // -------------------------------------------------------------------------
    // 12B. CLICKABLE 3D GROUND CONTROL CENTERS & ITU ORBIT REGULATOR
    // -------------------------------------------------------------------------
    const groundCentersList = Array.isArray(window.GROUND_CENTERS) ? window.GROUND_CENTERS : [];
    const gcCardEl = document.getElementById("center-info-card");
    const gcPhotoImg = document.getElementById("gc-photo-img");
    const gcPhotoTabs = document.getElementById("gc-photo-tabs");
    const gcBtnExt = document.getElementById("btn-gc-photo-ext");
    const gcBtnInt = document.getElementById("btn-gc-photo-int");
    const gcBtnFleet = document.getElementById("btn-gc-show-fleet");
    const gcWikiEl = document.getElementById("gc-card-wiki");
    const gcRegDetails = document.getElementById("gc-reg-details");
    const gcRegSummary = document.getElementById("gc-reg-summary");
    const gcRegBody = document.getElementById("gc-reg-body");

    engine.setGroundCenters(groundCentersList);

    function renderOrbitRegulationGuide() {
      const guideObj = window.ORBIT_REGULATION_GUIDE;
      if (!guideObj || !gcRegSummary || !gcRegBody) return;
      const g = isEn() ? guideObj.en : guideObj.ru;
      gcRegSummary.textContent = g.title;
      gcRegBody.innerHTML =
        `<div>${g.intro}</div>` +
        g.steps.map((s) => `<div class="gc-reg-step"><strong>${s.badge}</strong>${s.text}</div>`).join("");
    }

    function updateGcPhotoView(view) {
      if (!activeGroundCenter || !gcPhotoImg) return;
      const photos = activeGroundCenter.photos || {};
      const hasExt = !!photos.ext;
      const hasInt = !!photos.int;
      let chosen = view;
      if (chosen === "ext" && !hasExt) chosen = "int";
      if (chosen === "int" && !hasInt) chosen = "ext";
      activeGcPhotoView = chosen;
      const src = photos[chosen] || photos.ext || photos.int || "";
      if (src && gcPhotoImg.getAttribute("src") !== src) {
        gcPhotoImg.setAttribute("src", src);
      }
      if (gcPhotoTabs) {
        gcPhotoTabs.style.display = (hasExt && hasInt) ? "inline-flex" : "none";
      }
      if (gcBtnExt) gcBtnExt.classList.toggle("active", chosen === "ext");
      if (gcBtnInt) gcBtnInt.classList.toggle("active", chosen === "int");
    }

    function populateGroundCenterCard(center) {
      if (!center || !gcCardEl) return;
      const en = isEn();
      const loc = en ? center.en : center.ru;
      document.getElementById("gc-card-role").textContent = loc.role;
      document.getElementById("gc-card-title").textContent = `${center.icon} ${loc.name}`;
      document.getElementById("gc-card-city").textContent = loc.city;
      document.getElementById("gc-card-controls").textContent = loc.controls;
      document.getElementById("gc-card-summary").textContent = loc.summary;
      document.getElementById("gc-card-highlight").textContent = loc.highlight;
      if (gcPhotoImg) gcPhotoImg.alt = loc.name;
      if (gcWikiEl) {
        gcWikiEl.href = en ? (center.enWikiUrl || center.wikiUrl) : center.wikiUrl;
        gcWikiEl.textContent = en ? "📖 Wiki ↗" : "📖 Вики ↗";
      }
      if (gcBtnFleet) {
        if (center.filterKey) {
          gcBtnFleet.style.display = "";
          gcBtnFleet.textContent = en ? "🛰️ Show Fleet in Orbit" : "🛰️ Показать группировку на орбите";
        } else {
          gcBtnFleet.style.display = "none";
        }
      }
      renderOrbitRegulationGuide();
      updateGcPhotoView(activeGcPhotoView);
    }

    function openGroundCenterCard(center, focusCam = true) {
      if (!center || !gcCardEl) return;
      // Ensure the Ground Centers layer is visible when chosen from dropdown
      if (!engine.layers.groundCenters) {
        engine.setLayersConfig({ groundCenters: true });
        const chk = document.getElementById("lyr-ground-centers");
        if (chk) chk.checked = true;
      }
      activeGroundCenter = center;
      engine.selectedGroundCenterIdx = groundCentersList.indexOf(center);
      activeGcPhotoView = (center.photos && center.photos.ext) ? "ext" : "int";
      setPanelOpen(inspector, false, "block");
      setPanelOpen(filterInfoCard, false, "flex");
      if (skyDomeCard && skyDomeCard.classList.contains("open")) {
        setPanelOpen(skyDomeCard, false, "flex");
      }
      if (gcRegDetails) {
        gcRegDetails.open = center.kind === "regulator";
      }
      populateGroundCenterCard(center);
      setPanelOpen(gcCardEl, true, "flex");
      renderChips();
      if (focusCam) {
        const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
        // Zoom close enough (~1.85 R) so the blinking beacon morphs into the 3D miniature building!
        engine.focusOnGeoLocation(center.lat, center.lon, jdNow, 1.85);
      }
    }

    function closeGroundCenterCard() {
      const had = !!activeGroundCenter;
      activeGroundCenter = null;
      engine.selectedGroundCenterIdx = -1;
      if (gcCardEl) setPanelOpen(gcCardEl, false, "flex");
      if (had) renderChips();
    }

    function refreshGroundCentersLang() {
      if (activeGroundCenter && gcCardEl && gcCardEl.classList.contains("open")) {
        populateGroundCenterCard(activeGroundCenter);
      }
    }

    function openGroundCentersPopover(anchorBtn) {
      if (openFilterGroupId === "__centers" && filterGroupPopover.classList.contains("open")) {
        closeFilterGroupPopover();
        return;
      }
      setPanelOpen(morePopover, false, "flex");
      setPanelOpen(layersPopover, false, "flex");
      openFilterGroupId = "__centers";
      document.querySelectorAll(".chip.menu-open").forEach((b) => b.classList.remove("menu-open"));
      anchorBtn.classList.add("menu-open");

      const en = isEn();
      filterGroupPopover.innerHTML =
        `<div class="filter-pop-head">${en ? "🏛 Mission Control Centers & ITU" : "🏛 ЦУПы мира и регулятор орбит (МСЭ)"}</div>` +
        groundCentersList.map((c) => {
          const loc = en ? c.en : c.ru;
          const isSel = activeGroundCenter && activeGroundCenter.id === c.id;
          return `
            <button class="filter-pop-item ${isSel ? "active" : ""}" data-gc-id="${c.id}">
              <span class="filter-pop-left">
                <span class="chip-dot" style="background:${c.color}; box-shadow:0 0 6px ${c.color}"></span>
                <span>${c.icon} ${loc.shortLabel}</span>
              </span>
              <span class="filter-pop-cnt">${c.kind === "regulator" ? "UN" : "3D"}</span>
            </button>
          `;
        }).join("");

      filterGroupPopover.querySelectorAll(".filter-pop-item[data-gc-id]").forEach((el) => {
        el.addEventListener("click", () => {
          const c = groundCentersList.find((x) => x.id === el.dataset.gcId);
          closeFilterGroupPopover();
          if (c) openGroundCenterCard(c, true);
        });
      });

      if (typeof anchorBtn.getBoundingClientRect === "function") {
        const r = anchorBtn.getBoundingClientRect();
        const maxLeft = Math.max(16, (window.innerWidth || 1280) - 336);
        filterGroupPopover.style.left = `${Math.max(16, Math.min(maxLeft, r.left))}px`;
        filterGroupPopover.style.top = `${Math.max(64, r.bottom + 7)}px`;
      }
      setPanelOpen(filterGroupPopover, true, "flex");
    }

    // Hover & Click callbacks from WebGL2 blinking beacons / 3D miniature buildings
    engine.onGroundCenterHover = (gcIdx, clientX, clientY) => {
      if (gcIdx < 0 || gcIdx >= groundCentersList.length) {
        if (engine.hoveredIdx < 0 && !engine.hoveredCompanion) tooltip.style.display = "none";
        return;
      }
      const c = groundCentersList[gcIdx];
      const en = isEn();
      const loc = en ? c.en : c.ru;
      document.getElementById("tt-name").textContent = `${c.icon} ${loc.name}`;
      document.getElementById("tt-sub").textContent = `${loc.city} · ${en ? "Click for photos & fleet" : "Нажмите — фото и группировка"}`;
      tooltip.style.left = clientX + "px";
      tooltip.style.top = clientY + "px";
      tooltip.style.display = "block";
    };

    engine.onGroundCenterClick = (gcIdx) => {
      const c = groundCentersList[gcIdx];
      if (!c) return;
      if (activeGroundCenter && activeGroundCenter.id === c.id && gcCardEl.classList.contains("open")) {
        closeGroundCenterCard();
      } else {
        openGroundCenterCard(c, true);
      }
    };

    const btnGcClose = document.getElementById("btn-gc-close");
    if (btnGcClose) btnGcClose.addEventListener("click", closeGroundCenterCard);
    if (gcBtnExt) gcBtnExt.addEventListener("click", () => updateGcPhotoView("ext"));
    if (gcBtnInt) gcBtnInt.addEventListener("click", () => updateGcPhotoView("int"));
    if (gcBtnFleet) {
      gcBtnFleet.addEventListener("click", () => {
        if (!activeGroundCenter || !activeGroundCenter.filterKey) return;
        const fk = activeGroundCenter.filterKey;
        const title = isEn() ? activeGroundCenter.en.shortLabel : activeGroundCenter.ru.shortLabel;
        closeGroundCenterCard();
        selectFilterKey(fk);
        engine.targetDist = Math.max(engine.targetDist, 4.2);
        showToast(isEn() ? `🛰️ Fleet highlighted for ${title}` : `🛰️ Показана группировка: ${title}`);
      });
    }

    syncSettingsToEngineAndDOM(false);
    if (window.OrbitaI18n) syncLanguageUI();
    applyFilters();
    drawSparkline();
    window.addEventListener("resize", drawSparkline);

    // Hot-swap editable standalone .glb models from web/assets/models/ (or lazy offline_bundle.js)
    if (window.OrbitaGlbLoader && typeof window.OrbitaGlbLoader.loadAllGlbModelsIntoEngine === "function") {
      window.OrbitaGlbLoader.loadAllGlbModelsIntoEngine(engine, window.SpacecraftLibrary.MODEL_SPECS).then((loaded) => {
        if (loaded > 0 && currentTopView === "hangar") {
          renderHangarPanel(engine.hangarModelKey);
        }
      });
    }

    // Pause audio cleanly & prevent frame dt spikes when tab is hidden
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (window.SpaceAudio && musicUserEnabled) window.SpaceAudio.setEnabled(false);
      } else {
        lastFramePerf = performance.now();
        if (speedMult === 1.0 && !isPaused) {
          simTimeMs = Date.now();
          forcePropagateOnce = true;
        }
        if (window.SpaceAudio && musicUserEnabled) window.SpaceAudio.setEnabled(true);
      }
    });

    setTimeout(() => triggerTleSync(false), 450);

    function updateActivePassClockUI(passObj, scan) {
      if (!passObj) return;
      const clockEl = document.getElementById("sky-dome-pass-clock");
      const posEl = document.getElementById("sky-dome-pass-pos");
      const fillEl = document.getElementById("sky-dome-pass-fill");
      if (!clockEl || !posEl || !fillEl) return;

      const en = isEn();
      const tNow = formatLocalTimeRu(simTimeMs, pinState.lon, pinState.lat);
      const durMs = Math.max(1000, passObj.setMs - passObj.riseMs);
      const fmtDur = (ms) => {
        const s = Math.max(0, Math.round(ms / 1000));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
      };

      clockEl.textContent = `🕒 ${tNow.hhmmss}`;
      if (simTimeMs < passObj.riseMs) {
        fillEl.style.width = "0%";
        posEl.textContent = en ? `Starts in ${fmtDur(passObj.riseMs - simTimeMs)}` : `До восхода ${fmtDur(passObj.riseMs - simTimeMs)}`;
      } else if (simTimeMs <= passObj.setMs) {
        const pct = Math.min(100, Math.max(0, ((simTimeMs - passObj.riseMs) / durMs) * 100));
        fillEl.style.width = `${pct.toFixed(1)}%`;
        const hit = scan && scan.above ? scan.above.find((s) => s.index === passObj.satIdx) : null;
        if (hit) {
          posEl.textContent = en
            ? `El ${Math.round(hit.elDeg)}° · ${hit.compass} (${fmtDur(simTimeMs - passObj.riseMs)} / ${fmtDur(durMs)})`
            : `Выс. ${Math.round(hit.elDeg)}° · ${hit.compass} (${fmtDur(simTimeMs - passObj.riseMs)} / ${fmtDur(durMs)})`;
        } else {
          posEl.textContent = `${fmtDur(simTimeMs - passObj.riseMs)} / ${fmtDur(durMs)}`;
        }
      } else {
        fillEl.style.width = "100%";
        posEl.textContent = en ? "Pass ended" : "Пролёт завершён";
      }
    }

    const simClockEl = document.getElementById("sim-clock");
    const camAltPillEl = document.getElementById("cam-alt-pill");
    const camAltValEl = document.getElementById("cam-alt-val");
    let lastCamAltStr = "";
    let uiThrottle = 0;
    let pinThrottle = 0;
    function animate(nowPerf) {
      const rawDtSec = Math.max(0, (nowPerf - lastFramePerf) / 1000.0);
      const dtRealSec = Math.min(0.1, rawDtSec);
      lastFramePerf = nowPerf;
      const elapsedSec = (nowPerf - appStartPerf) / 1000.0;

      if (!isPaused) {
        // Keep 1× Real mode locked to true wall-clock elapsed time even across tab throttling
        simTimeMs += (speedMult === 1.0 ? rawDtSec : dtRealSec * speedMult) * 1000.0;
      }

      const jd = window.OrbitalMath.msToJulianDate(simTimeMs);
      const shouldPropagate = currentTopView !== "hangar" && (!isPaused || forcePropagateOnce);
      if (shouldPropagate) {
        sys.propagateAll(jd);
        engine.positionsDirty = true;
        forcePropagateOnce = false;
      }
      const selState = engine.render(jd, dtRealSec, elapsedSec);

      updateAltitudeScaleLabels();
      if (activeGroundCenter && (isMoonBody() || currentTopView === "hangar")) {
        closeGroundCenterCard();
      }

      uiThrottle += dtRealSec;
      if (uiThrottle > 0.065) {
        uiThrottle = 0;
        if (selState) updateInspectorLive(selState);
        if (currentTopView === "pin" && pinState.tab === "sky" && skyDome && skyDomeCard.classList.contains("open") && pinState.lastScan) {
          // Smooth 15 FPS updates on the Starry Sky Dome when time-warping!
          const trackedIdx = (skyDome.activePass && skyDome.activePass.satIdx >= 0) ? skyDome.activePass.satIdx : engine.selectedIdx;
          const liveScan = window.ObserverSkyComm.scanOverheadNow(sys, pinState.lat, pinState.lon, jd, trackedIdx);
          pinState.lastScan = liveScan;
          skyDome.render(liveScan, engine.selectedIdx);
          if (skyDome.activePass) updateActivePassClockUI(skyDome.activePass, liveScan);
        }
        const d = new Date(simTimeMs);
        const pad = (n) => String(n).padStart(2, "0");
        simClockEl.textContent =
          `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;

        if (camAltPillEl && camAltValEl) {
          const camAltKm = engine.getCameraAltitudeKm();
          if (camAltKm === null) {
            if (camAltPillEl.style.display !== "none") camAltPillEl.style.display = "none";
          } else {
            if (camAltPillEl.style.display === "none") camAltPillEl.style.display = "";
            const roundedKm = Math.round(camAltKm);
            const altStr = `${roundedKm.toLocaleString(isEn() ? "en-US" : "ru-RU")} ${isEn() ? "km" : "км"}`;
            if (altStr !== lastCamAltStr) {
              lastCamAltStr = altStr;
              camAltValEl.textContent = altStr;
            }
          }
        }
      }

      pinThrottle += dtRealSec;
      if (pinThrottle > 0.75) {
        pinThrottle = 0;
        if (currentTopView === "pin") {
          updateLivePinUI();
        }
      }

      requestAnimationFrame(animate);
    }

    if (window.OrbitaKnowledgeHub) {
      window.OrbitaKnowledgeHub.init((targetBody, targetFilter) => {
        if (targetBody === "moon" && !isMoonBody()) {
          switchBody("moon");
          switchTopView("globe");
          return;
        }
        if (targetBody === "earth" && isMoonBody()) {
          switchBody("earth");
        }
        activeFilter = targetFilter || "all";
        activeOrbit = -1;
        document.querySelectorAll("[data-orbit]").forEach((b) => b.classList.toggle("active", b.dataset.orbit === "-1"));
        applyFilters();
        switchTopView("globe");
      });
    }

    requestAnimationFrame(animate);
  });
})();
