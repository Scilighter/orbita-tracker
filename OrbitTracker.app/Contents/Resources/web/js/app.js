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
    let visibleIndices = [];
    let deferredInstallPrompt = null;
    let toastTimer = null;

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

    function toggleZenMode() {
      const isZen = document.body.classList.toggle("zen-mode");
      zenBtn.textContent = isZen ? "👁" : "⛶";
      zenBtn.title = isZen
        ? "Вернуть интерфейс (клавиша H или Esc)"
        : "Чистый экран — скрыть интерфейс (клавиша H)";
      if (isZen) {
        setPanelOpen(morePopover, false, "flex");
        setPanelOpen(layersPopover, false, "flex");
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
        } else {
          setPanelOpen(morePopover, false, "flex");
          setPanelOpen(layersPopover, false, "flex");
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
      setPanelOpen(morePopover, !morePopover.classList.contains("open"), "flex");
    });

    btnLayers.addEventListener("click", (e) => {
      e.stopPropagation();
      setPanelOpen(morePopover, false, "flex");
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
      if (!e.target.closest(".search-wrap")) {
        setPanelOpen(document.getElementById("search-results"), false, "block");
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
      const jdNow = window.OrbitalMath.msToJulianDate(simTimeMs);
      const applyCoords = (lat, lon, label) => {
        if (document.getElementById("analytics-overlay").classList.contains("open") ||
            document.getElementById("hangar-panel").classList.contains("open")) {
          switchTopView("globe");
        }
        engine.flyToGeoLocation(lat, lon, jdNow);
        btnMyLoc.classList.add("loc-active");
        updateFollowButtonUI();
        showToast(`📍 Наведено: ${label} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`);
      };

      if ("geolocation" in navigator && location.protocol !== "file:") {
        navigator.geolocation.getCurrentPosition(
          (pos) => applyCoords(pos.coords.latitude, pos.coords.longitude, "Ваша геопозиция"),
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
    // 4. CONSTELLATION CHIPS & FILTERING
    // -------------------------------------------------------------------------
    const chipsContainer = document.getElementById("constellation-chips");

    function matchesGroupFilter(i, filterKey) {
      if (filterKey === "all") return true;
      if (filterKey === "russia_all") return sys.countries[i] === "RU";
      return sys.groupKeys[i] === filterKey;
    }

    function countMatching(filterKey, orbitClass = -1) {
      let c = 0;
      for (let i = 0; i < sys.count; i++) {
        if (orbitClass >= 0 && sys.orbitClass[i] !== orbitClass) continue;
        if (matchesGroupFilter(i, filterKey)) c++;
      }
      return c;
    }

    function renderChips() {
      const chipDefs = [
        { key: "all",        label: "Все спутники",       color: "#ffffff", cls: "" },
        { key: "buro1440",   label: "Бюро 1440 · Рассвет", color: "#00e5ff", cls: "featured-buro" },
        { key: "russia_all", label: "🇷🇺 Вся Россия / СССР", color: "#ff5c57", cls: "" },
        { key: "stations",   label: "МКС и станции",      color: "#ffdb3d", cls: "" },
        { key: "starlink",   label: "Starlink",           color: "#d6e6ff", cls: "" },
        { key: "oneweb",     label: "OneWeb",             color: "#ff9e38", cls: "" },
        { key: "gnss",       label: "Навигация (ГЛОНАСС / GPS)", color: "#3df094", cls: "" },
        { key: "science",    label: "Наука и ДЗЗ",        color: "#c27aff", cls: "" },
        { key: "other_comms",label: "Связь (GEO / Kuiper / G60)", color: "#57a3ff", cls: "" }
      ];

      chipsContainer.innerHTML = "";
      for (const d of chipDefs) {
        const cnt = countMatching(d.key, activeOrbit);
        const btn = document.createElement("button");
        btn.className = `chip glass-pill ${d.cls} ${activeFilter === d.key ? "active" : ""}`;
        btn.innerHTML = `
          <span class="chip-dot" style="background:${d.color}; box-shadow: 0 0 8px ${d.color}"></span>
          <span>${d.label}</span>
          <span class="chip-count">${cnt.toLocaleString("ru-RU")}</span>
        `;
        btn.addEventListener("click", () => {
          activeFilter = d.key;
          applyFilters();
          if (d.key === "stations") {
            const issIdx = sys.noradToIndex.get(25544);
            if (issIdx !== undefined) selectSatellite(issIdx, false);
          } else if (d.key === "buro1440" && visibleIndices.length > 0) {
            selectSatellite(visibleIndices[0], false);
          }
        });
        chipsContainer.appendChild(btn);
      }
    }

    function applyFilters() {
      visibleIndices = [];
      for (let i = 0; i < sys.count; i++) {
        const okGroup = matchesGroupFilter(i, activeFilter);
        const okOrbit = activeOrbit < 0 || sys.orbitClass[i] === activeOrbit;
        const vis = okGroup && okOrbit ? 1.0 : 0.0;
        sys.visibleMask[i] = vis;
        if (vis > 0.5) visibleIndices.push(i);
      }
      engine.updateVisibilityBuffer();
      renderChips();
      updateBottomCounter();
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
    // 5. VIEW MODES: GLOBE | 3D HANGAR | ANALYTICS
    // -------------------------------------------------------------------------
    const hangarPanel = document.getElementById("hangar-panel");
    const analyticsOverlay = document.getElementById("analytics-overlay");

    function switchTopView(mode) {
      document.querySelectorAll("[data-view]").forEach((b) => {
        b.classList.toggle("active", b.dataset.view === mode);
      });
      setPanelOpen(hangarPanel, mode === "hangar", "flex");
      const analyticsDisp = (window.innerWidth || 1280) <= 960 ? "grid" : "grid";
      setPanelOpen(analyticsOverlay, mode === "analytics", analyticsDisp);

      if (mode === "hangar") {
        engine.setMode("hangar");
        renderHangarPanel(engine.hangarModelKey);
      } else if (mode === "analytics") {
        if (engine.viewMode === "hangar") engine.setMode("globe");
        renderAnalyticsCharts();
      } else {
        engine.setMode("globe");
      }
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

    function selectSatellite(idx, enterFollow = false) {
      if (idx < 0 || idx >= sys.count) return;
      if (analyticsOverlay.classList.contains("open") || hangarPanel.classList.contains("open")) {
        switchTopView("globe");
      }
      engine.focusOnSatellite(idx, enterFollow);
      setPanelOpen(inspector, true, "block");
      populateInspectorStatic(idx);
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
        starlink: "аппаратов SpaceX Starlink",
        oneweb: "аппаратов OneWeb",
        gnss: "навигационных спутников",
        stations: "орбитальных станций",
        science: "научных и метеоспутников",
        other_comms: "спутников связи"
      };
      document.getElementById("active-label").textContent = labelMap[activeFilter] || "объектов на орбите";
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
          if (el.textContent !== p.label) el.textContent = p.label;
        } else {
          el.style.display = "none";
        }
      }
    }

    syncSettingsToEngineAndDOM();
    applyFilters();
    drawSparkline();
    window.addEventListener("resize", drawSparkline);

    setTimeout(() => triggerTleSync(false), 450);

    let uiThrottle = 0;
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
        const d = new Date(simTimeMs);
        const pad = (n) => String(n).padStart(2, "0");
        document.getElementById("sim-clock").textContent =
          `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;
      }

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  });
})();
