/**
 * ORBITA — Interactive 3D Hangar Anatomy Encyclopedia & Vector CAD Blueprint Generator
 * Scientifically verified bilingual (RU / EN) technical dossiers for all 16 spacecraft platforms (131 components).
 * Every partId matches 1-to-1 with MeshBuilder.setPart(id) in web/js/spacecraft_models.js
 * and GLTF node extras.partId in web/assets/models/*.glb.
 */
(function () {
  "use strict";

  const CAT_LABELS = {
    structure: { ru: "Корпус и конструкция", en: "Structure & Bus", color: "#94a3b8" },
    power:     { ru: "Энергоснабжение",      en: "Power & Solar",   color: "#f59e0b" },
    propulsion:{ ru: "Двигательная установка",en: "Propulsion",     color: "#38bdf8" },
    comms:     { ru: "Радио- и лазерная связь",en: "Comms & Links", color: "#22d3ee" },
    optics:    { ru: "Оптика и ДЗЗ",         en: "Optics & EO",     color: "#34d399" },
    science:   { ru: "Научная аппаратура",   en: "Science Payload", color: "#a78bfa" },
    guidance:  { ru: "Ориентация и навигация",en: "GNC & Guidance", color: "#fbbf24" },
    thermal:   { ru: "Терморегулирование",   en: "Thermal Control", color: "#60a5fa" },
    robotics:  { ru: "Робототехника",        en: "Robotics",        color: "#f472b6" },
    vehicle:   { ru: "Корабль / Модуль",     en: "Visiting Vehicle",color: "#fb923c" },
    eva:       { ru: "ВКД и скафандр",       en: "EVA & Spacesuit", color: "#38bdf8" }
  };

  /**
   * Generates a crisp, stylized, technically accurate CAD blueprint SVG for a subsystem family.
   * Uses clean engineering callouts in the active UI language (ru/en).
   */
  function renderSchematicSVG(kind, lang = "ru") {
    const en = lang === "en";
    const t = (ruStr, enStr) => (en ? enStr : ruStr);
    const frameStart = `<svg class="anat-svg" viewBox="0 0 340 164" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Technical schematic">
      <defs>
        <pattern id="bpGrid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(56,189,248,0.09)" stroke-width="0.6"/>
        </pattern>
        <linearGradient id="cyanBeam" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.06"/>
        </linearGradient>
        <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#b45309" stop-opacity="0.22"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="340" height="164" rx="10" fill="#07111e"/>
      <rect x="0" y="0" width="340" height="164" rx="10" fill="url(#bpGrid)"/>
      <rect x="4" y="4" width="332" height="156" rx="8" fill="none" stroke="rgba(56,189,248,0.22)" stroke-width="0.8" stroke-dasharray="4 3"/>`;
    const frameEnd = `</svg>`;

    const txt = (x, y, s, anchor = "start", fill = "#bae6fd", size = 9) =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="${size}">${s}</text>`;

    let body = "";
    switch (kind) {
      case "solar_wing":
        body = `
          <rect x="26" y="44" width="164" height="14" rx="2" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="26" y="61" width="164" height="15" rx="2" fill="rgba(251,191,36,0.26)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="26" y="79" width="164" height="15" rx="2" fill="rgba(52,211,153,0.22)" stroke="#34d399" stroke-width="1"/>
          <rect x="26" y="97" width="164" height="18" rx="2" fill="rgba(148,163,184,0.16)" stroke="#94a3b8" stroke-width="1"/>
          <path d="M55 16 L68 38 M95 16 L108 38 M135 16 L148 38" stroke="#fde047" stroke-width="1.3" stroke-dasharray="3 2"/>
          <polygon points="68,40 64,33 71,35" fill="#fde047"/>
          <polygon points="108,40 104,33 111,35" fill="#fde047"/>
          <polygon points="148,40 144,33 151,35" fill="#fde047"/>
          <circle cx="24" cy="106" r="9" fill="#0c1d31" stroke="#38bdf8" stroke-width="1.2"/>
          <circle cx="24" cy="106" r="3" fill="#fbbf24"/>
          ${txt(105, 22, t("Солнечный поток ~1361 Вт/м²", "Solar Flux ~1361 W/m²"), "middle", "#fde047", 8.5)}
          ${txt(200, 54, t("Кварцевое стекло (радиац. защита)", "CMG Coverglass (rad shield)"), "start", "#bae6fd", 8.5)}
          ${txt(200, 71, "InGaP / GaAs (1.9 / 1.4 eV)", "start", "#fde68a", 8.5)}
          ${txt(200, 89, t("Нижний каскад Ge (0.67 eV)", "Bottom Ge junction (0.67 eV)"), "start", "#6ee7b7", 8.5)}
          ${txt(200, 108, t("Сотовая подложка CFRP / Каптон", "CFRP honeycomb / Kapton"), "start", "#cbd5e1", 8.5)}
          ${txt(24, 134, t("Привод SADA (слежение за Солнцем)", "SADA rotary Sun-tracking drive"), "start", "#7dd3fc", 8.5)}
        `;
        break;
      case "hall_thruster":
        body = `
          <rect x="42" y="42" width="96" height="80" rx="4" fill="rgba(148,163,184,0.12)" stroke="#94a3b8" stroke-width="1.1"/>
          <rect x="64" y="54" width="74" height="14" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="64" y="96" width="74" height="14" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="64" y="72" width="56" height="20" rx="2" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1"/>
          <path d="M138 56 L305 34 L305 130 L138 108 Z" fill="url(#cyanBeam)"/>
          <path d="M126 30 L146 30 L152 46" fill="none" stroke="#f59e0b" stroke-width="1.6"/>
          <circle cx="152" cy="48" r="3" fill="#fde047"/>
          <line x1="20" y1="82" x2="62" y2="82" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2"/>
          ${txt(20, 74, "Xe / Ar / Kr", "start", "#7dd3fc", 8.5)}
          ${txt(156, 30, t("Катод-компенсатор (e⁻)", "Hollow cathode (e⁻)"), "start", "#fde68a", 8.5)}
          ${txt(94, 85, t("Анод + B", "Anode + B"), "middle", "#bae6fd", 8.5)}
          ${txt(222, 79, t("Плазменная струя", "Ion Exhaust Plume"), "middle", "#e0f2fe", 9.5)}
          ${txt(222, 93, "v ≈ 15–25 км/с · Isp 1500–2500 с", "middle", "#7dd3fc", 8)}
          ${txt(42, 140, t("Керамический канал BN-SiO₂ + магнитные катушки", "BN-SiO₂ ceramic channel + magnetic coils"), "start", "#cbd5e1", 8.5)}
        `;
        break;
      case "chemical_engine":
        body = `
          <rect x="26" y="42" width="44" height="28" rx="10" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.1"/>
          <rect x="26" y="92" width="44" height="28" rx="10" fill="rgba(251,146,60,0.20)" stroke="#fb923c" stroke-width="1.1"/>
          <path d="M70 56 L104 72 M70 106 L104 90" stroke="#cbd5e1" stroke-width="1.3"/>
          <path d="M104 62 Q132 58 148 72 L158 72 Q196 52 246 42 L246 122 Q196 112 158 92 L148 92 Q132 106 104 102 Z" fill="rgba(148,163,184,0.18)" stroke="#e2e8f0" stroke-width="1.2"/>
          <path d="M246 46 L316 32 L316 132 L246 118 Z" fill="url(#cyanBeam)" opacity="0.7"/>
          ${txt(48, 59, t("Топливо", "Fuel"), "middle", "#7dd3fc", 8)}
          ${txt(48, 109, t("Окисл.", "Oxid."), "middle", "#fdba74", 8)}
          ${txt(126, 46, t("Камера сгорания", "Combustion chamber"), "middle", "#fde68a", 8.5)}
          ${txt(206, 36, t("Сопло Лаваля (Pt-Ir / C-SiC)", "Bell nozzle (Pt-Ir / C-SiC)"), "middle", "#cbd5e1", 8.5)}
          ${txt(170, 144, t("Высокая тяга (10–420 Н) для коррекции орбиты", "High thrust (10–420 N) for orbital burns"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "phased_array":
        body = `
          <rect x="36" y="34" width="128" height="96" rx="4" fill="rgba(56,189,248,0.09)" stroke="#38bdf8" stroke-width="1.2"/>
          ${[0,1,2,3].map(r => [0,1,2,3,4].map(c =>
            `<rect x="${44+c*23}" y="${42+r*21}" width="17" height="15" rx="2" fill="rgba(34,211,238,0.22)" stroke="#22d3ee" stroke-width="0.8"/>`
          ).join("")).join("")}
          <path d="M168 82 L292 40 M168 82 L302 82 M168 82 L292 124" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 2"/>
          <path d="M220 56 A55 55 0 0 1 220 108" fill="none" stroke="#fbbf24" stroke-width="1.4"/>
          <path d="M258 44 A92 92 0 0 1 258 120" fill="none" stroke="#fbbf24" stroke-width="1" opacity="0.65"/>
          ${txt(100, 24, t("Матрица ППМ (фазовращатели)", "T/R Phased Subarray Grid"), "middle", "#bae6fd", 8.5)}
          ${txt(252, 28, t("Электронное сканирование лучей ±55°", "Electronic beam steering ±55°"), "middle", "#fde68a", 8.5)}
          ${txt(170, 148, t("Переключение луча за микросекунды без механики", "Microsecond beam switching with zero moving parts"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "parabolic_dish":
        body = `
          <path d="M88 26 Q34 82 88 138" fill="none" stroke="#fbbf24" stroke-width="2.4"/>
          <path d="M88 26 Q42 82 88 138" fill="none" stroke="rgba(251,191,36,0.3)" stroke-width="1" stroke-dasharray="3 2"/>
          <line x1="78" y1="42" x2="156" y2="82" stroke="#94a3b8" stroke-width="1.2"/>
          <line x1="78" y1="122" x2="156" y2="82" stroke="#94a3b8" stroke-width="1.2"/>
          <rect x="150" y="75" width="16" height="14" rx="2" fill="rgba(251,146,60,0.35)" stroke="#fb923c" stroke-width="1.1"/>
          <path d="M296 46 L72 46 L150 80 M296 82 L61 82 M296 118 L72 118 L150 84" fill="none" stroke="#38bdf8" stroke-width="1.1" stroke-dasharray="4 2"/>
          ${txt(42, 22, t("Параболическое зеркало", "Parabolic reflector"), "start", "#fde68a", 8.5)}
          ${txt(158, 66, t("Облучатель (фокус)", "Feed horn (focus)"), "start", "#fdba74", 8.5)}
          ${txt(242, 38, t("Плоский фронт волны", "Plane RF wavefront"), "middle", "#7dd3fc", 8.5)}
          ${txt(170, 150, t("Усиление 35–48 дБи · Узкий направленный луч", "35–48 dBi high gain · Narrow directional beam"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "laser_isl":
        body = `
          <rect x="26" y="56" width="52" height="52" rx="4" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.1"/>
          <line x1="78" y1="82" x2="128" y2="82" stroke="#34d399" stroke-width="2"/>
          <line x1="118" y1="68" x2="138" y2="96" stroke="#fbbf24" stroke-width="2.2"/>
          <ellipse cx="164" cy="82" rx="6" ry="24" fill="rgba(52,211,153,0.28)" stroke="#34d399" stroke-width="1.3"/>
          <path d="M170 68 L314 78 L314 86 L170 96 Z" fill="rgba(52,211,153,0.32)"/>
          <line x1="170" y1="82" x2="318" y2="82" stroke="#34d399" stroke-width="1.6"/>
          ${txt(52, 85, "1550 nm", "middle", "#bae6fd", 8.5)}
          ${txt(52, 46, t("Лазерный диод", "IR Laser diode"), "middle", "#bae6fd", 8.5)}
          ${txt(128, 46, t("Быстрое зеркало", "FSM mirror"), "middle", "#fde68a", 8.5)}
          ${txt(245, 64, t("Коллимированный луч (10–100 Гбит/с)", "Collimated beam (10–100 Gbps)"), "middle", "#6ee7b7", 8.5)}
          ${txt(170, 144, t("Точность наведения < 10 мкрад · Дальность до 5000 км", "Pointing accuracy < 10 µrad · Range up to 5,000 km"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "optical_telescope":
        body = `
          <rect x="44" y="34" width="194" height="94" rx="3" fill="rgba(148,163,184,0.08)" stroke="#94a3b8" stroke-width="1.1"/>
          <path d="M62 42 Q76 81 62 120" fill="none" stroke="#38bdf8" stroke-width="3.2"/>
          <rect x="57" y="74" width="14" height="14" fill="#07111e"/>
          <path d="M196 66 Q188 81 196 96" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
          <line x1="204" y1="34" x2="196" y2="66" stroke="#64748b" stroke-width="1"/>
          <line x1="204" y1="128" x2="196" y2="96" stroke="#64748b" stroke-width="1"/>
          <path d="M310 52 L67 52 L191 74 L34 81 M310 110 L67 110 L191 88 L34 81" fill="none" stroke="#34d399" stroke-width="1.1" stroke-dasharray="4 2"/>
          <rect x="20" y="68" width="14" height="26" rx="2" fill="rgba(167,139,250,0.3)" stroke="#a78bfa" stroke-width="1.1"/>
          ${txt(27, 56, "CCD/UV", "middle", "#c4b5fd", 8)}
          ${txt(78, 25, t("Главное зеркало (гипербола)", "Primary hyperbolic mirror"), "start", "#7dd3fc", 8.5)}
          ${txt(196, 25, t("Вторичное", "Secondary"), "middle", "#fde68a", 8.5)}
          ${txt(280, 44, t("Свет цели", "Incoming light"), "middle", "#6ee7b7", 8.5)}
          ${txt(170, 148, t("Оптическая схема Ричи–Кретьена / Кассегрена", "Ritchey–Chrétien / Cassegrain optical path"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "sar_radar":
        body = `
          <rect x="44" y="28" width="66" height="16" rx="2" transform="rotate(24 77 36)" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="1.2"/>
          <path d="M88 46 L256 118 L174 128 L72 52 Z" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1" stroke-dasharray="4 2"/>
          <path d="M126 128 Q210 114 316 128" fill="none" stroke="#34d399" stroke-width="2"/>
          <path d="M150 100 Q176 92 198 100" fill="none" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="2 2"/>
          ${txt(126, 36, t("Волноводная антенна SAR (боковой обзор ~35°)", "Side-looking SAR waveguide (~35° off-nadir)"), "start", "#bae6fd", 8.5)}
          ${txt(242, 86, t("Проходит сквозь облака и ночь", "Penetrates clouds & polar night"), "middle", "#fde68a", 8.5)}
          ${txt(220, 144, t("Полоса радиолокационной съёмки льда / суши", "All-weather sea-ice & terrain SAR swath"), "middle", "#6ee7b7", 8.5)}
        `;
        break;
      case "radiometer_mw":
        body = `
          <rect x="132" y="22" width="46" height="26" rx="3" fill="rgba(148,163,184,0.2)" stroke="#cbd5e1" stroke-width="1.1"/>
          <path d="M108 58 Q144 48 164 80" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
          <ellipse cx="155" cy="118" rx="88" ry="18" fill="rgba(56,189,248,0.10)" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 2"/>
          <line x1="155" y1="48" x2="155" y2="118" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 3"/>
          <line x1="138" y1="68" x2="232" y2="112" stroke="#fbbf24" stroke-width="1.3"/>
          <line x1="138" y1="68" x2="78" y2="112" stroke="#fbbf24" stroke-width="1.3" opacity="0.5"/>
          ${txt(188, 36, t("Вращение 25 об/мин", "25 rpm conical scan"), "start", "#bae6fd", 8.5)}
          ${txt(196, 78, t("Угол визирования 53°", "53° constant incidence"), "start", "#fde68a", 8.5)}
          ${txt(170, 150, t("Микроволновое зондирование O₂ / H₂O (10–183 ГГц)", "Microwave O₂ / H₂O sounding (10–183 GHz)"), "middle", "#7dd3fc", 8.5)}
        `;
        break;
      case "radiator_thermal":
        body = `
          <rect x="32" y="42" width="74" height="76" rx="4" fill="url(#goldFoil)" stroke="#fbbf24" stroke-width="1.2"/>
          <path d="M106 56 L194 56 L194 104 L106 104" fill="none" stroke="#38bdf8" stroke-width="2"/>
          <rect x="148" y="34" width="66" height="92" rx="3" fill="rgba(186,230,253,0.14)" stroke="#bae6fd" stroke-width="1.2"/>
          ${[48,64,80,96,112].map(y => `<line x1="152" y1="${y}" x2="210" y2="${y}" stroke="#7dd3fc" stroke-width="1"/>`).join("")}
          ${[52,78,104].map(y => `<path d="M222 ${y} Q238 ${y-8} 254 ${y} T286 ${y}" fill="none" stroke="#f87171" stroke-width="1.3"/>`).join("")}
          ${txt(69, 80, t("Авионика", "Avionics"), "middle", "#fde68a", 8.5)}
          ${txt(69, 93, t("+ ЭВТИ MLI", "+ Kapton MLI"), "middle", "#fbbf24", 8)}
          ${txt(181, 26, t("Радиатор СТР / OSR", "Radiator / OSR"), "middle", "#bae6fd", 8.5)}
          ${txt(264, 38, t("ИК-сброс в космос (3 К)", "IR rejection to 3 K space"), "middle", "#fca5a5", 8.5)}
          ${txt(170, 148, t("В вакууме нет конвекции — тепло отводится только излучением", "No convection in vacuum — heat leaves strictly via IR radiation"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "star_tracker":
        body = `
          <polygon points="104,48 164,34 164,116 104,102" fill="rgba(148,163,184,0.15)" stroke="#94a3b8" stroke-width="1.2"/>
          <rect x="52" y="54" width="52" height="42" rx="3" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.2"/>
          <ellipse cx="104" cy="75" rx="4" ry="18" fill="rgba(52,211,153,0.4)" stroke="#34d399" stroke-width="1.2"/>
          ${[[210,42],[246,62],[288,46],[232,96],[278,108],[308,78]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fde047"/>`).join("")}
          <polygon points="210,42 246,62 232,96" fill="none" stroke="rgba(56,189,248,0.6)" stroke-width="1" stroke-dasharray="3 2"/>
          <line x1="164" y1="62" x2="210" y2="42" stroke="#38bdf8" stroke-width="0.9" opacity="0.6"/>
          <line x1="164" y1="88" x2="232" y2="96" stroke="#38bdf8" stroke-width="0.9" opacity="0.6"/>
          ${txt(78, 78, "CMOS", "middle", "#bae6fd", 9)}
          ${txt(134, 26, t("Бленда от Солнца", "Sun-shade baffle"), "middle", "#cbd5e1", 8.5)}
          ${txt(260, 26, t("Звёздный каталог", "Star catalog match"), "middle", "#fde047", 8.5)}
          ${txt(170, 144, t("Распознаёт созвездия → точность ориентации 1–5 угл. сек", "Matches star triangles → 1–5 arcsec 3-axis attitude"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "pressurized_module":
        body = `
          <rect x="48" y="34" width="212" height="90" rx="22" fill="rgba(148,163,184,0.10)" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 2"/>
          <rect x="60" y="46" width="188" height="66" rx="14" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.6"/>
          <rect x="82" y="54" width="42" height="50" rx="2" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="0.9"/>
          <rect x="132" y="54" width="42" height="50" rx="2" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="0.9"/>
          <rect x="182" y="54" width="42" height="50" rx="2" fill="rgba(167,139,250,0.18)" stroke="#a78bfa" stroke-width="0.9"/>
          <rect x="260" y="62" width="28" height="34" rx="3" fill="rgba(226,232,240,0.18)" stroke="#e2e8f0" stroke-width="1.2"/>
          ${txt(154, 24, t("Экран Уиппла (защита от микрометеороидов)", "Whipple micrometeoroid shield"), "middle", "#cbd5e1", 8.5)}
          ${txt(154, 82, "101.3 кПа (N₂ / O₂)", "middle", "#e0f2fe", 9)}
          ${txt(274, 54, t("Стыковка", "Docking"), "middle", "#fde68a", 8)}
          ${txt(170, 148, t("Гермокорпус Al-Li / АМг6 + научные стойки ISPR", "Al-Li / AMg6 pressure hull + modular science racks"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "robotic_arm":
        body = `
          <circle cx="52" cy="110" r="10" fill="#0c1d31" stroke="#fbbf24" stroke-width="1.6"/>
          <line x1="60" y1="104" x2="154" y2="48" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
          <circle cx="162" cy="44" r="11" fill="#0c1d31" stroke="#38bdf8" stroke-width="1.8"/>
          <line x1="171" y1="48" x2="266" y2="104" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
          <circle cx="274" cy="110" r="10" fill="#0c1d31" stroke="#fbbf24" stroke-width="1.6"/>
          ${txt(52, 134, t("Захват LEE / PDGF", "LEE grapple"), "middle", "#fde68a", 8)}
          ${txt(162, 24, t("Локтевой сустав (7 степ. свободы)", "7-DOF elbow pitch joint"), "middle", "#7dd3fc", 8.5)}
          ${txt(274, 134, t("Захват LEE", "LEE grapple"), "middle", "#fde68a", 8)}
          ${txt(170, 150, t("Углепластиковые стрелы CFRP + видеокамеры наведения", "CFRP booms + harmonic-drive joints + vision cameras"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "particle_physics":
        body = `
          <rect x="88" y="30" width="164" height="20" rx="2" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="88" y="56" width="164" height="28" rx="2" fill="rgba(251,191,36,0.20)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="88" y="90" width="164" height="24" rx="2" fill="rgba(167,139,250,0.22)" stroke="#a78bfa" stroke-width="1"/>
          <path d="M150 12 Q162 66 196 116" fill="none" stroke="#34d399" stroke-width="2"/>
          <path d="M188 12 Q178 66 142 116" fill="none" stroke="#f472b6" stroke-width="2" stroke-dasharray="4 2"/>
          ${txt(260, 43, t("Трекер / Коллиматор", "Tracker / Collimator"), "start", "#7dd3fc", 8)}
          ${txt(260, 73, t("Магнит / Детектор", "Magnet / Sensor"), "start", "#fde68a", 8)}
          ${txt(260, 105, t("Калориметр E", "Calorimeter E"), "start", "#c4b5fd", 8)}
          ${txt(170, 146, t("Регистрация заряда, импульса и энергии частиц в космосе", "Measures charge, momentum & energy of cosmic particles"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "eva_suit":
        body = `
          <rect x="78" y="34" width="56" height="68" rx="14" fill="rgba(226,232,240,0.16)" stroke="#e2e8f0" stroke-width="1.4"/>
          <rect x="134" y="38" width="42" height="64" rx="6" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.2"/>
          <path d="M84 34 A22 22 0 0 1 128 34" fill="rgba(251,191,36,0.32)" stroke="#fbbf24" stroke-width="1.4"/>
          <line x1="134" y1="38" x2="134" y2="102" stroke="#34d399" stroke-width="2" stroke-dasharray="3 2"/>
          <rect x="64" y="54" width="14" height="24" rx="2" fill="rgba(34,211,238,0.3)" stroke="#22d3ee" stroke-width="1"/>
          ${txt(62, 48, t("БРТА OLED", "BRTA OLED"), "end", "#67e8f9", 8)}
          ${txt(106, 20, t("Золотой фильтр 24K", "24k Gold Visor"), "middle", "#fde68a", 8.5)}
          ${txt(186, 56, t("Задний люк-ранец СЖО", "Rear-entry PLSS door"), "start", "#7dd3fc", 8.5)}
          ${txt(186, 72, t("40 кПа O₂ · LiOH · H₂O", "40 kPa O₂ · LiOH · H₂O"), "start", "#bae6fd", 8)}
          ${txt(186, 88, t("Кираса из Al-сплава", "Aluminum hard torso"), "start", "#e2e8f0", 8)}
          ${txt(170, 146, t("Вход за 3–5 мин без посторонней помощи · Автономность до 8 ч", "Self-donning rear hatch in 3–5 min · Up to 8 h autonomy"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "rf_navigation":
        body = `
          <path d="M62 82 Q76 48 90 82 T118 82 T146 82 T174 82" fill="none" stroke="#fbbf24" stroke-width="2.2"/>
          <rect x="34" y="52" width="28" height="60" rx="3" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.2"/>
          <path d="M188 54 A36 36 0 0 1 188 110 M208 42 A54 54 0 0 1 208 122 M228 30 A72 72 0 0 1 228 134" fill="none" stroke="#22d3ee" stroke-width="1.2" opacity="0.8"/>
          ${txt(48, 84, "RF", "middle", "#bae6fd", 9)}
          ${txt(118, 42, t("Спиральный / дипольный излучатель", "Helical / Dipole element"), "middle", "#fde68a", 8.5)}
          ${txt(268, 76, t("Круговая поляризация", "Circular polarization"), "middle", "#67e8f9", 8.5)}
          ${txt(268, 90, "L / VHF / 406 MHz", "middle", "#bae6fd", 8)}
          ${txt(170, 148, t("Устойчивый приём без зависимости от вращения спутника", "Polarization-stable reception across orbital attitude"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      case "grapple_fixture":
        body = `
          <circle cx="122" cy="80" r="38" fill="rgba(148,163,184,0.15)" stroke="#cbd5e1" stroke-width="1.6"/>
          <circle cx="122" cy="80" r="22" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="4 2"/>
          <circle cx="122" cy="80" r="7" fill="#fbbf24"/>
          <path d="M174 80 L236 80" stroke="#34d399" stroke-width="1.8" stroke-dasharray="4 2"/>
          <rect x="236" y="60" width="44" height="40" rx="4" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="1.2"/>
          ${txt(122, 28, t("Ферромагнитная пластина", "Ferromagnetic target plate"), "middle", "#bae6fd", 8.5)}
          ${txt(258, 83, t("Буксир", "Servicer"), "middle", "#6ee7b7", 8.5)}
          ${txt(170, 146, t("Магнитный захват для безопасного сведения с орбиты", "Magnetic capture interface for end-of-life deorbiting"), "middle", "#94a3b8", 8.5)}
        `;
        break;
      default: // bus_structure
        body = `
          <polygon points="82,42 186,42 204,64 204,108 186,124 82,124 64,108 64,64" fill="url(#goldFoil)" stroke="#fbbf24" stroke-width="1.4"/>
          <rect x="92" y="54" width="84" height="58" rx="3" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.1"/>
          <line x1="92" y1="83" x2="176" y2="83" stroke="rgba(56,189,248,0.45)" stroke-width="0.9"/>
          <line x1="134" y1="54" x2="134" y2="112" stroke="rgba(56,189,248,0.45)" stroke-width="0.9"/>
          ${txt(134, 72, t("Бортовой компьютер", "OBC & Avionics"), "middle", "#bae6fd", 8)}
          ${txt(134, 99, t("АКБ · Маховики", "Batteries · RWA"), "middle", "#bae6fd", 8)}
          ${txt(222, 62, t("ЭВТИ (Каптон + Al)", "Gold Kapton MLI"), "start", "#fde68a", 8.5)}
          ${txt(222, 82, t("Сотовый каркас", "Honeycomb frame"), "start", "#cbd5e1", 8.5)}
          ${txt(222, 102, t("Стыковочный шпангоут", "Launch adapter ring"), "start", "#94a3b8", 8.5)}
          ${txt(170, 148, t("Силовая несущая платформа + защита от термоударов ±130 °C", "Primary load-bearing bus + thermal protection across ±130 °C"), "middle", "#94a3b8", 8.5)}
        `;
        break;
    }

    return frameStart + body + frameEnd;
  }

  // ===========================================================================
  // COMPLETE ANATOMICAL DATABASE FOR ALL 16 SPACECRAFT PLATFORMS (131 PARTS!)
  // ===========================================================================
  const P = (id, cat, nameRu, nameEn, shortRu, shortEn, matRu, matEn, specsRu, specsEn, descRu, descEn, schematic, sourceLabel, sourceUrl, extra = null) =>
    Object.assign({ id, cat, nameRu, nameEn, shortRu, shortEn, matRu, matEn, specsRu, specsEn, descRu, descEn, schematic, sourceLabel, sourceUrl }, extra || {});

  const ANATOMY = {
    // -------------------------------------------------------------------------
    // 1. INTERNATIONAL SPACE STATION (МКС / ISS) — 15 PARTS
    // -------------------------------------------------------------------------
    iss: [
      P(1, "structure",
        "ФГБ «Заря» и служебный модуль «Звезда»", "Zarya FGB & Zvezda Service Module",
        "Основа РС МКС", "ROS Core",
        "Алюминиево-магниевый сплав АМг6, противометеоритные экраны Уиппла, стеклотканевая ЭВТИ",
        "AMg6 Al-Mg alloy pressure hull, Whipple micrometeoroid shields, fiberglass MLI",
        [["Запуск", "1998 («Заря») / 2000 («Звезда»)"], ["Масса", "20.2 т + 20.3 т"], ["Двигатели коррекции", "2 × С5.80 (3 кН) на «Звезде»"]],
        [["Launched", "1998 (Zarya) / 2000 (Zvezda)"], ["Mass", "20.2 t + 20.3 t"], ["Reboost engines", "2 × S5.80 (3 kN) on Zvezda"]],
        "Историческое и динамическое сердце МКС. «Заря» стала первым модулем станции в ноябре 1998 года и служит топливным и грузовым складом. «Звезда» обеспечивает жилые каюты экипажа, систему жизнеобеспечения «Электрон-ВМ» и главные двигатели коррекции высоты орбиты всей станции.",
        "The historical and propulsive backbone of the ISS. Zarya was the very first module launched in November 1998 and provides propellant storage. Zvezda houses crew quarters, the Elektron-VM oxygen generator, and the main reboost engines for orbit maintenance.",
        "pressurized_module", "NASA ISS Reference Guide", "https://www.nasa.gov/international-space-station/"
      ),
      P(2, "science",
        "МЛМ «Наука», УМ «Причал» и манипулятор ERA", "Nauka MLM, Prichal Node & ERA Arm",
        "Лаборатория РС", "ROS Science Lab",
        "Алюминиевый сплав АМг6, углепластиковые стрелы ERA (CFRP), титановые стыковочные шпангоуты",
        "AMg6 aluminum hull, CFRP ERA manipulator booms, titanium docking collars",
        [["Запуск", "июль / ноябрь 2021"], ["Гермообъём «Науки»", "70 м³"], ["Размах ERA", "11.3 м (нагрузка до 8 т)"]],
        [["Launched", "July / Nov 2021"], ["Nauka volume", "70 m³"], ["ERA reach", "11.3 m (8 t payload)"]],
        "Крупнейший научный модуль Российского сегмента с научной шлюзовой камерой и 11.3-метровым европейским «шагающим» роботом ERA, способным перехватывать грузы по внешней поверхности РС. Снизу пристыкован сферический 6-портовый узловой модуль «Причал».",
        "The Russian Segment's flagship laboratory equipped with a science airlock and ESA's 11.3 m 'inchworm' European Robotic Arm (ERA) for external payload transfers. Below Nauka sits the 6-port spherical Prichal docking node.",
        "pressurized_module", "ESA ERA & Roscosmos", "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/European_Robotic_Arm"
      ),
      P(3, "vehicle",
        "Корабли «Союз МС», «Прогресс МС», МИМ «Рассвет» и «Поиск»", "Soyuz MS, Progress MS, Rassvet & Poisk",
        "Флот доставки", "Crew & Cargo Fleet",
        "Алюминиевый сплав АМг6, зелёно-оливковая ЭВТИ, абляционный теплозащитный щит (фенолформальдегидный композит)",
        "AMg6 aluminum alloy, olive-green MLI blankets, phenolic ablative heat shield",
        [["Экипаж «Союз МС»", "3 космонавта"], ["Груз «Прогресс МС»", "до 2 500 кг"], ["Шлюз ВКД", "МИМ-2 «Поиск»"]],
        [["Soyuz MS crew", "3 cosmonauts"], ["Progress MS cargo", "up to 2,500 kg"], ["EVA airlock", "Poisk (MRM-2)"]],
        "Российские транспортные корабли и стыковочные модули. «Союз МС» работает как спасательная шлюпка экипажа с 1967 года (в модернизированной версии МС), а грузовики «Прогресс МС» привозят топливо, воду, кислород и выполняют подъёмы орбиты станции. Из «Поиска» космонавты выходят в открытый космос в «Орланах».",
        "Russian visiting fleet and mini-research docking modules. Soyuz MS serves as crew transport and lifeboat, while Progress MS delivers propellant, water, oxygen and performs orbital reboosts. Cosmonauts conduct Russian spacewalks out of the Poisk airlock.",
        "pressurized_module", "Roscosmos / NASA", "https://www.nasa.gov/mission/station/structure-elements/"
      ),
      P(4, "structure",
        "Узел Unity (Node 1), шлюз Quest и ферма Z1", "Unity Node 1, Quest Airlock & Z1 Truss",
        "Соединительный узел", "Connecting Node",
        "Алюминиевый сплав 2219-T851, кевларово-некстеловые слои противометеоритной защиты",
        "2219-T851 aluminum alloy hull, Kevlar/Nextel stuffed Whipple shielding",
        [["Порты стыковки", "6 × CBM (Unity)"], ["Шлюз Quest", "Выход в скафандрах EMU"], ["Запуск Unity", "декабрь 1998"]],
        [["Berthing ports", "6 × CBM (Unity)"], ["Quest airlock", "USOS EMU spacewalks"], ["Unity launch", "Dec 1998"]],
        "Первый американский модуль станции, соединяющий Российский и Американский сегменты через переходник PMA-1. Сбоку к нему пристыкован главный шлюзовой модуль Quest с баллонами высокого давления O₂/N₂, а сверху — решётчатая ферма Z1 с 4 силовыми гиродинами (CMG) безтопливной ориентации.",
        "The first US-built ISS module, joining the Russian and US segments via PMA-1. Quest is the primary USOS spacewalk airlock flanked by high-pressure O₂/N₂ tanks, while the Z1 truss above houses four Control Moment Gyroscopes (CMGs) for propellantless attitude control.",
        "pressurized_module", "NASA ISS Elements", "https://www.nasa.gov/mission/station/structure-elements/"
      ),
      P(5, "structure",
        "Модуль Tranquility, обзорный купол Cupola, BEAM и Bishop", "Tranquility, Cupola, BEAM & Bishop",
        "Обзор и СЖО", "Cupola & Life Support",
        "Алюминиевый сплав 2219, 4-слойный плавленый кварц иллюминаторов Cupola, слои Vectran/Kevlar в надувном BEAM",
        "2219 aluminum, 4-pane fused silica Cupola windows, Vectran/Kevlar inflatable BEAM shell",
        [["Окна Cupola", "7 (центральное Ø 80 см)"], ["BEAM", "Надувной модуль Bigelow (16 м³)"], ["Bishop", "Первый коммерческий шлюз"]],
        [["Cupola windows", "7 (80 cm zenith pane)"], ["BEAM", "Expandable module (16 m³)"], ["Bishop", "First commercial airlock"]],
        "Модуль жизнеобеспечения с системой регенерации воды и кислорода. На его надирной грани установлен легендарный 7-оконный купол Cupola, откуда астронавты управляют рукой Canadarm2 и фотографируют Землю. На корме закреплён экспериментальный надувной модуль BEAM и коммерческий шлюз Bishop.",
        "Houses environmental control and water-recovery racks. Mounted nadir is the iconic 7-window Cupola observatory for Canadarm2 robotics and Earth photography, joined by the expandable Vectran BEAM module and Nanoracks Bishop commercial airlock.",
        "pressurized_module", "ESA Cupola / NASA", "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/Cupola"
      ),
      P(6, "science",
        "Лаборатории Destiny, Harmony, Columbus и площадка Bartolomeo", "Destiny, Harmony, Columbus & Bartolomeo",
        "Главные лаборатории", "Core Science Labs",
        "Алюминиевый сплав Al-2219, многослойные экраны Уиппла, внешняя алюминиевая ферма Bartolomeo (Airbus)",
        "Al-2219 pressure hulls, multi-wall Whipple shields, Airbus Bartolomeo external aluminum deck",
        [["Стойки ISPR", "24 (Destiny) + 10 (Columbus)"], ["Bartolomeo", "12 внешних слотов (с 2020)"], ["Оператор Columbus", "Европейское КА (ESA)"]],
        [["ISPR racks", "24 (Destiny) + 10 (Columbus)"], ["Bartolomeo", "12 external slots (2020)"], ["Columbus operator", "European Space Agency"]],
        "Научное ядро американского и европейского сегментов. Destiny — главная лаборатория США (биотехнологии, горение, материалы). Harmony распределяет энергию и данные к лабораториям и стыковочным адаптерам IDA. На передней стенке европейского модуля Columbus закреплена коммерческая открытая платформа Bartolomeo.",
        "Core US and European research hub. Destiny hosts microgravity physics and biotechnology racks; Harmony routes power/data to partner labs and IDA crew ports; ESA's Columbus laboratory carries the external commercial Bartolomeo payload porch on its forward face.",
        "pressurized_module", "ESA Columbus & Bartolomeo", "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/Columbus_laboratory"
      ),
      P(7, "science",
        "Японский модуль Kibo (JEM) и внешняя палуба EF", "Japanese Kibo Module (JEM) & Exposed Facility",
        "Японская лаборатория", "JAXA Lab & Porch",
        "Алюминиевый сплав 2219, белая терморегулирующая эмаль, вакуумный научный шлюз и манипулятор JEMRMS",
        "2219 aluminum hull, thermal white coating, scientific airlock & JEMRMS robotic arm",
        [["Длина Kibo", "11.2 м (крупнейший модуль)"], ["Палуба EF", "10 открытых экспериментальных мест"], ["Оператор", "JAXA (Япония)"]],
        [["Kibo length", "11.2 m (largest ISS module)"], ["Exposed Facility", "10 vacuum payload slots"], ["Operator", "JAXA (Japan)"]],
        "Самый просторный герметичный модуль МКС. Уникальная особенность Kibo — собственный научный шлюз, собственный 10-метровый робот-манипулятор и открытая «веранда» Exposed Facility, позволяющая выставлять приборы прямо в космический вакуум и запускать кубсаты без выхода астронавтов в скафандрах.",
        "The largest pressurized module on the ISS. Kibo features its own scientific airlock, dedicated 10 m robotic arm, and the open-vacuum Exposed Facility ('space porch') for external instruments and CubeSat deployment without requiring a spacewalk.",
        "pressurized_module", "JAXA Kibo Handbook", "https://humans-in-space.jaxa.jp/en/kibo/"
      ),
      P(8, "vehicle",
        "Корабли SpaceX Crew Dragon и Northrop Cygnus", "SpaceX Crew Dragon & Northrop Cygnus",
        "Корабли США", "US Visiting Fleet",
        "Композитный корпус с теплозащитой PICA-X (Dragon), алюминиевый гермомодуль Thales Alenia Space (Cygnus)",
        "Composite hull with PICA-X heat shield (Dragon); Thales Alenia aluminum cargo hull (Cygnus)",
        [["Экипаж Dragon", "4 астронавта (стыковка IDA)"], ["Груз Cygnus", "до 3 750 кг (захват Canadarm2)"], ["Солн. батареи Cygnus", "2 круглых крыла UltraFlex"]],
        [["Dragon crew", "4 astronauts (IDA docking)"], ["Cygnus cargo", "up to 3,750 kg (Canadarm2 berth)"], ["Cygnus arrays", "2 circular UltraFlex fans"]],
        "Американские коммерческие корабли снабжения и ротации экипажей. Crew Dragon автономно стыкуется к адаптеру IDA-2 на модуле Harmony, а грузовой Cygnus с характерными веерными солнечными батареями UltraFlex перехватывается в полёте рукой Canadarm2 и пристыковывается к модулю Unity.",
        "US commercial crew and cargo fleet. Crew Dragon autonomously docks to Harmony's IDA-2 port, while Northrop Grumman's Cygnus — recognizable by its circular UltraFlex solar fans — is grappled in free flight by Canadarm2 and berthed to Unity.",
        "pressurized_module", "NASA Commercial Crew & CRS", "https://www.nasa.gov/humans-in-space/commercial-space/commercial-crew-program/"
      ),
      P(9, "structure",
        "109-метровая ферма ITS и поворотные шарниры SARJ", "109 m Integrated Truss (ITS) & SARJ",
        "Силовой хребет", "Structural Backbone",
        "Высокопрочные алюминиевые сплавы 7075-T73 и 2219, подшипники из нитрированной стали (SARJ Ø 3.2 м)",
        "7075-T73 & 2219 aluminum lattice truss, nitrided steel SARJ 3.2 m rotary bearing rings",
        [["Длина фермы", "108.5 м (S6–S0–P6)"], ["Диаметр SARJ", "3.2 м (вращение 360°)"], ["Функция", "Питание, охлаждение, рельсы"]],
        [["Truss span", "108.5 m (S6–S0–P6)"], ["SARJ diameter", "3.2 m (360° alpha tracking)"], ["Role", "Power, thermal & mobile rail"]],
        "Открытая решётчатая балка длиной больше футбольного поля — главный силовой скелет МКС. На ней закреплены солнечные крылья, радиаторы, научные приборы и рельсы мобильной тележки Canadarm2. Два 3-метровых кольца SARJ непрерывно поворачивают внешние фермы за Солнцем на каждом витке.",
        "An open-lattice girder longer than a football field forming the ISS structural spine. It mounts all solar wings, thermal radiators, external science platforms, and the Mobile Transporter rail. Two 3.2 m SARJ rotary joints continuously track the Sun every orbit.",
        "bus_structure", "NASA ITS Truss Overview", "https://www.nasa.gov/mission/station/structure-elements/"
      ),
      P(10, "robotics",
        "Робот-манипулятор Canadarm2 (SSRMS)", "Canadarm2 Robotic Arm (SSRMS)",
        "Робот-манипулятор", "Robotic Arm",
        "19-слойный углепластик (CFRP), титановые шарниры, симметричные захваты LEE с тросовой петлёй",
        "19-ply carbon-fiber composite booms, titanium joints, symmetric snare-cable LEE end effectors",
        [["Длина", "17.6 м (7 степеней свободы)"], ["Грузоподъёмность", "до 116 000 кг"], ["Производитель", "MDA / Канадское КА (CSA)"]],
        [["Length", "17.6 m (7 degrees of freedom)"], ["Max payload", "116,000 kg (orbiting mass)"], ["Builder", "MDA / Canadian Space Agency"]],
        "Главный сборочный кран станции. Благодаря симметричным захватам LEE на обоих концах Canadarm2 умеет «перешагивать» по разъёмам PDGF по всей станции и перемещаться по рельсам вдоль 109-метровой фермы, перехватывая грузовые корабли и перемещая астронавтов во время ВКД.",
        "The station's primary robotic crane. Symmetric Latching End Effectors (LEE) at both ends allow Canadarm2 to 'inchworm' across station grapple fixtures and ride the Mobile Transporter along the truss to capture visiting spacecraft and move spacewalkers.",
        "robotic_arm", "CSA Canadarm2 Specs", "https://www.asc-csa.gc.ca/eng/iss/canadarm2/"
      ),
      P(11, "power",
        "8 основных солнечных крыльев SAW (золотистый каптон)", "8 Main Solar Array Wings (SAW)",
        "Солнечные крылья", "Main Solar Wings",
        "Монокристаллический кремний (32 800 ячеек на крыло), гибкая полиимидная подложка Kapton, медные шины",
        "Monocrystalline silicon (32,800 cells/wing), flexible gold Kapton polyimide blanket, copper busbars",
        [["Размер 1 крыла", "35 × 11.6 м (2 полотна)"], ["Общая площадь", "~2 500 м²"], ["Выходное напряжение", "160 В постоянного тока"]],
        [["Single wing size", "35 × 11.6 m (twin blankets)"], ["Total area", "~2,500 m²"], ["Bus voltage", "160 V DC primary bus"]],
        "Характерные золотисто-янтарные «паруса» МКС. Каждое из 8 крыльев состоит из двух гибких полотен, натянутых с помощью центральной выдвижной мачты. Золотистый оттенок придают полиимидная плёнка каптон и медные межсоединения, отражающие солнечный свет.",
        "The iconic golden-amber wings of the ISS. Each of the 8 wings deploys two flexible blankets tensioned by a central lattice mast. Their warm golden color comes from Kapton polyimide backing and exposed copper interconnects.",
        "solar_wing", "NASA ISS Solar Arrays", "https://www.nasa.gov/mission_pages/station/structure/elements/solar_arrays-about.html"
      ),
      P(12, "power",
        "6 рулонных солнечных батарей iROSA (модернизация 2021–2023)", "6 Roll-Out Solar Arrays (iROSA)",
        "Новые батареи iROSA", "Roll-Out Solar",
        "Трёхкаскадные ячейки GaAs (КПД ~30%), гибкие углепластиковые пружинные направляющие (Redwire / Boeing)",
        "Triple-junction GaAs cells (~30% eff.), coiled CFRP slit-tube deployment booms (Redwire / Boeing)",
        [["Размер 1 iROSA", "18.2 × 6 м"], ["Мощность 1 крыла", "> 20 кВт"], ["Прирост энергии МКС", "+30% (свыше 215 кВт)"]],
        [["Single iROSA size", "18.2 × 6 m"], ["Power per wing", "> 20 kW"], ["ISS power boost", "+30% (> 215 kW total)"]],
        "Современные рулонные солнечные батареи, установленные поверх старых деградировавших крыльев SAW во время выходов в открытый космос. iROSA разворачиваются как рулонный коврик за счёт упругой энергии углепластиковых штанг без тяжёлых электромоторов, компенсируя 20-летний износ старых панелей.",
        "Modern roll-out solar arrays bolted at an angle in front of aging SAW wings during spacewalks. Using stored elastic energy in slit-tube CFRP booms instead of heavy motors, iROSA's high-efficiency triple-junction cells restore and boost station power by ~30%.",
        "solar_wing", "NASA iROSA Upgrade", "https://www.nasa.gov/image-article/new-solar-arrays-to-power-nasas-international-space-station-research/"
      ),
      P(13, "thermal",
        "Радиаторы терморегулирования HRS (6 шт.) и PVR (8 шт.)", "Thermal Control Radiators (HRS & PVR)",
        "Сброс тепла", "Heat Rejection",
        "Алюминиевые сотовые панели с серебряно-тефлоновым отражающим покрытием, замкнутые контуры жидкого аммиака NH₃",
        "Aluminum honeycomb panels with silver-Teflon coating, pumped liquid ammonia (NH₃) coolant loops",
        [["Размах 1 блока HRS", "23 м (8 гармошечных панелей)"], ["Мощность сброса", "до 70 кВт тепла"], ["Хладагент", "Безводный аммиак (NH₃)"]],
        [["HRS panel span", "23 m (8 accordion panels)"], ["Heat rejection", "up to 70 kW thermal"], ["Coolant", "Anhydrous ammonia (NH₃)"]],
        "Белые «гармошки» вдоль фермы МКС, которые часто путают с солнечными батареями. В космосе нет воздуха, поэтому всё тепло от людей, компьютеров и аккумуляторов собирается водяными и аммиачными контурами и сбрасывается этими радиаторами в виде инфракрасного излучения.",
        "White accordion panels often mistaken for solar arrays. Because space is a vacuum with no air convection, waste heat from crew, computers, and batteries is pumped via liquid ammonia loops into these radiators and emitted into deep space as infrared radiation.",
        "radiator_thermal", "NASA Active Thermal Control", "https://www.nasa.gov/wp-content/uploads/2021/02/473486main_iss_atcs_overview.pdf"
      ),
      P(14, "science",
        "Магнитный спектрометр AMS-02 (CERN) и рентгеновский телескоп NICER", "AMS-02 Spectrometer (CERN) & NICER X-Ray Telescope",
        "Астрофизика частиц", "Particle & X-Ray Lab",
        "Постоянный магнит Nd-Fe-B (1.2 т), кремниевый трекер, 56 позолоченных рентгеновских концентраторов NICER",
        "Nd-Fe-B permanent magnet (1.2 t), silicon tracker, 56 gold-coated grazing-incidence X-ray concentrators",
        [["Масса AMS-02", "8 500 кг (ферма S3)"], ["Частицы AMS-02", "> 240 млрд космических лучей"], ["NICER (ELC-2)", "Нейтронные звёзды (0.2–12 кэВ)"]],
        [["AMS-02 mass", "8,500 kg (S3 truss)"], ["AMS-02 events", "> 240 billion cosmic rays"], ["NICER (ELC-2)", "Neutron stars (0.2–12 keV)"]],
        "Две крупнейшие фундаментальные обсерватории на ферме МКС. 8.5-тонный AMS-02 ищет следы антиматерии и тёмной материи, изгибая траектории космических лучей в мощном магнитном поле. Рядом на платформе ELC-2 телескоп NICER с точностью до наносекунд измеряет рентгеновские пульсации нейтронных звёзд и чёрных дыр.",
        "Two flagship astrophysics observatories mounted on the ISS truss. The 8.5-ton AMS-02 bends cosmic rays through a permanent magnet to search for antimatter and dark matter. Nearby on ELC-2, NICER measures X-rays from neutron stars and black holes with nanosecond timing.",
        "particle_physics", "CERN AMS-02 & NASA NICER", "https://ams02.space/"
      ),
      P(15, "eva",
        "Космонавт в скафандре «Орлан-МКС» (ВКД на РС МКС)", "Cosmonaut in Orlan-MKS Spacesuit (EVA)",
        "Выход в космос", "Spacewalk EVA",
        "Алюминиевая кираса, полиуретановые гермооболочки, светофильтр с 24-каратным золотом, электрогайковёрт PGT",
        "Aluminum hard torso, polyurethane pressure bladders, 24k gold visor, Pistol Grip Tool",
        [["Масса скафандра", "~110 кг"], ["Рабочее давление", "40 кПа (чистый O₂)"], ["Автономность ВКД", "до 7–8 часов"]],
        [["Suit mass", "~110 kg"], ["Operating pressure", "40 kPa (pure O₂)"], ["EVA autonomy", "up to 7–8 hours"]],
        "Российский космонавт выполняет плановую внекорабельную деятельность (ВКД) на внешней поверхности Российского сегмента МКС, закреплённый страховочными фалами у поручней. Вы можете перейти в полноразмерный 3D-просмотр скафандра «Орлан-МКС» и изучить все его 8 узлов отдельно!",
        "A Russian cosmonaut performing extravehicular activity (EVA) outside the ISS Russian Segment, tethered to handrails. You can switch to the full-scale standalone Orlan-MKS Hangar model to inspect all 8 suit subsystems up close!",
        "eva_suit", "НПП «Звезда» — Орлан-МКС", "https://www.zvezda-npp.ru/",
        { jumpModel: "orlan_mks" }
      )
    ],

    // -------------------------------------------------------------------------
    // 2. ORLAN-MKS SPACESUIT (СКАФАНДР «ОРЛАН-МКС») — 8 PARTS
    // -------------------------------------------------------------------------
    orlan_mks: [
      P(1, "eva",
        "Жёсткая алюминиевая кираса корпуса", "Rigid Aluminum Hard Upper Torso (Kirasa)",
        "Силовой панцирь", "Hard Torso",
        "Сварная оболочка из алюминиевого сплава АМг6, внешняя экранно-вакуумная термозащита (ЭВТИ) с тканью «Ортон»",
        "Welded AMg6 aluminum alloy pressure shell with external multi-layer thermal-micrometeoroid garment",
        [["Давление внутри", "40 кПа (0.4 атм) чистый O₂"], ["Ресурс кирасы", "до 20 выходов в космос"], ["Масса скафандра", "~110 кг"]],
        [["Internal pressure", "40 kPa (5.8 psi) pure O₂"], ["Service life", "up to 20 EVAs"], ["Total suit mass", "~110 kg"]],
        "Главная особенность полужёсткой конструкции НПП «Звезда»: торс и шлем объединены в единую жёсткую металлическую кирасу. Благодаря этому космонавт «входит» в скафандр сзади как в шкаф за 3–5 минут без помощи товарищей, а единый размер подгоняется под рост 165–190 см.",
        "Signature hallmark of NPP Zvezda's semi-rigid architecture: torso and helmet form a single rigid aluminum shell. This lets a cosmonaut climb in through the back in 3–5 minutes unassisted, with one suit adjustable for heights 165–190 cm.",
        "eva_suit", "НПП «Звезда» — Орлан-МКС", "https://www.zvezda-npp.ru/"
      ),
      P(2, "thermal",
        "Задний люк-ранец автономной системы жизнеобеспечения (СЖО)", "Rear-Entry Life Support Backpack (PLSS)",
        "Ранец СЖО и люк", "Life Support Door",
        "Корпус из алюминиевого сплава, композитные баллоны O₂ (420 атм), патрон поглощения CO₂ (LiOH), сублимационный теплообменник",
        "Aluminum housing, 420-bar composite O₂ bottles, LiOH CO₂ scrubber cartridge, water-sublimator heat exchanger",
        [["Автономность", "7–8 часов (резерв +30 мин)"], ["Охлаждение", "Автоматическое (костюм КВО)"], ["Запас кислорода", "2 × 1 л (420 атм)"]],
        [["Autonomy", "7–8 hours (+30 min backup)"], ["Thermal control", "Automated liquid-cooling garment"], ["Oxygen supply", "2 × 1 L @ 420 bar"]],
        "Дверца входа в скафандр одновременно вмещает всю систему жизнеобеспечения. В модификации «Орлан-МКС» впервые появилась автоматическая климат-система: датчики по расходу кислорода определяют физическую нагрузку космонавта и сами регулируют температуру воды в костюме водяного охлаждения.",
        "The rear entry hatch houses the entire autonomous life-support backpack. Orlan-MKS introduced automated thermal control: monitoring oxygen consumption to estimate workload, it automatically regulates water temperature in the liquid-cooling undergarment.",
        "eva_suit", "НПП «Звезда» / Роскосмос", "https://www.zvezda-npp.ru/"
      ),
      P(3, "optics",
        "Шлем и откидной светофильтр с 24-каратным золотом", "Helmet & 24-Karat Gold Solar Visor",
        "Защита зрения", "Gold Solar Visor",
        "Двухслойный поликарбонатный иллюминатор, вакуумное напыление чистого золота 24K (~50 нм) на внешнем щитке",
        "Dual-pane polycarbonate pressure visor + ~50 nm vacuum-deposited 24-karat pure gold outer sun shield",
        [["Ослабление света", "отражает >90% ИК и УФ"], ["Защита", "Удар микрометеороидов"], ["Свободный обзор", "сферический купол"]],
        [["Solar attenuation", "reflects >90% IR & UV"], ["Impact guard", "Micrometeoroid shield"], ["Field of view", "Wide hemispherical dome"]],
        "На орбите без атмосферы солнечный свет обжигает сетчатку и перегревает лицо. Тончайший слой чистого золота на откидном светофильтре работает как идеальное инфракрасное и ультрафиолетовое зеркало, пропуская при этом мягкий видимый свет для точной работы с инструментами.",
        "In unfiltered orbital sunlight, solar UV and infrared would quickly blind and overheat an astronaut. A razor-thin layer of pure 24-karat gold on the hinged outer visor reflects >90% of IR and UV radiation while transmitting comfortable visible light.",
        "eva_suit", "NASA / NPP Zvezda EVA Guide", "https://www.zvezda-npp.ru/"
      ),
      P(4, "guidance",
        "Нагрудный пульт контроля и управления БРТА (OLED)", "BRTA Chest Telemetry & Control Console",
        "Пульт БРТА", "Chest Display",
        "Анодированный алюминиевый корпус, морозостойкий OLED-дисплей, крупные механические тумблеры под перчатки",
        "Anodized aluminum enclosure, low-temp OLED display, large glove-friendly mechanical levers",
        [["Дисплей", "Графический OLED (с МКС)"], ["Телеметрия", "O₂, CO₂, давление, батарея"], ["Аварийная связь", "Голосовые подсказки + УКВ"]],
        [["Display", "Graphical OLED (MKS upgrade)"], ["Telemetry", "O₂, CO₂, pressure, battery"], ["Alerts", "Voice warnings + VHF radio"]],
        "«Приборная панель» на груди космонавта. Показывает в реальном времени запас кислорода, давление в гермооболочке, заряд батареи, концентрацию CO₂ и температуру. Все надписи и экран ориентированы так, чтобы космонавт мог читать их через нарукавное зеркало.",
        "The cosmonaut's chest-mounted instrument dashboard displaying real-time oxygen reserve, suit pressure, CO₂ level, thermal mode, and battery charge. Controls are oversized for pressurized gloves and readable via the wrist mirror.",
        "bus_structure", "НПП «Звезда» — Орлан-МКС", "https://www.zvezda-npp.ru/"
      ),
      P(5, "optics",
        "Светодиодные фонари освещения и телекамера ВКД", "Dual LED Work Lights & EVA HD Camera",
        "Свет и видео ВКД", "Lights & Camera",
        "Ударопрочный титаново-алюминиевый кожух, радиационно-стойкие белые светодиоды, защитная оптика камеры",
        "Ruggedized Al-Ti housing, radiation-tolerant high-CRI white LEDs, optical glass camera lens",
        [["Ночная фаза орбиты", "~35 мин каждые 90 мин"], ["Видеопоток", "Прямой эфир в ЦУП"], ["Питание", "От бортсети ранца СЖО"]],
        [["Orbital night", "~35 min every 90 min"], ["Video feed", "Live stream to MCC"], ["Power", "PLSS internal battery"]],
        "МКС уходит в полную тень Земли каждые 90 минут на полчаса, где темнота абсолютна. Два мощных светодиодных фонаря по бокам шлема освещают рабочую зону, а нашлемная камера передаёт картинку «от первого лица» в ЦУП Королёва и Хьюстона для контроля каждой операции.",
        "The ISS plunges into pitch-black Earth shadow for ~35 minutes every 90-minute orbit. Dual helmet-mounted LED floodlights illuminate the worksite while the EVA camera streams first-person video live to Mission Control.",
        "optical_telescope", "Роскосмос ВКД", "https://www.zvezda-npp.ru/"
      ),
      P(6, "eva",
        "Шарнирные гофры, подшипники, перчатки и ботинки", "Articulated Limb Bellows, Bearings, Gloves & Boots",
        "Подвижность рук/ног", "Joints & Gloves",
        "Полиуретановые гермооболочки (вместо резины), силовая оболочка из лавсана, шарикоподшипники плеч/запястий, силиконовые накладки пальцев",
        "Polyurethane pressure bladders (upgraded from rubber), Dacron restraint layer, shoulder/wrist ball bearings, silicone fingertip grips",
        [["Материал оболочки", "Полиуретан (ресурс ×2)"], ["Суставы", "Тросовые шарниры + подшипники"], ["Температура контакта", "от −120 до +120 °C"]],
        [["Bladder material", "Polyurethane (2× life)"], ["Joints", "Cable-restrained bellows + bearings"], ["Thermal touch", "−120 °C to +120 °C"]],
        "Надутый до 0.4 атмосферы в вакууме скафандр стремится превратиться в жёсткий воздушный шар. Чтобы космонавт мог сгибать руки, закручивать болты и держаться за поручни, в суставах применены гофры постоянного объёма, подшипники вращения и тончайшие многослойные перчатки. В «Орлан-МКС» резину заменили на долговечный полиуретан.",
        "Inflated to 40 kPa in vacuum, a suit wants to stiffen like a balloon. Constant-volume convoluted bellows, rotary shoulder/wrist bearings, and multi-layer thermal gloves preserve dexterity. Orlan-MKS replaced rubber bladders with tougher polyurethane.",
        "eva_suit", "НПП «Звезда»", "https://www.zvezda-npp.ru/"
      ),
      P(7, "guidance",
        "Нарукавное зеркало и чек-лист (планшет ВКД)", "Wrist Inspection Mirror & EVA Cuff Checklist",
        "Зеркало и планшет", "Wrist Mirror",
        "Полированная нержавеющая сталь (небьющееся зеркало), огнестойкая полимерная бумага чек-листа, текстильная манжета Nomex",
        "Polished stainless-steel shatterproof mirror, flame-resistant polymer checklist pages, Nomex cuff strap",
        [["Назначение зеркала", "Чтение пульта БРТА + осмотр"], ["Чек-лист", "Пошаговая циклограмма ВКД"], ["Безопасность", "Не бьётся (металл)"]],
        [["Mirror role", "Read chest BRTA + blind spots"], ["Checklist", "Step-by-step EVA timeline"], ["Safety", "Shatterproof steel"]],
        "Из-за жёсткого воротника шлема космонавт не может наклонить голову вниз, чтобы увидеть свой нагрудный пульт БРТА или заглянуть за разъём кабеля. Небьющееся стальное зеркало на рукаве и перекидной чек-лист с последовательностью шагов — незаменимые «аналоговые» приборы каждого выхода.",
        "Because the rigid helmet ring restricts downward head tilt, cosmonauts use a shatterproof polished-steel wrist mirror to inspect chest BRTA switches and hidden connectors, paired with a flip-page checklist of every EVA procedure.",
        "bus_structure", "NASA / Roscosmos EVA Tools", "https://www.nasa.gov/mission/station/research-explorer/"
      ),
      P(8, "robotics",
        "Прецизионный электрогайковёрт PGT (Pistol Grip Tool)", "Precision Pistol Grip Tool (PGT)",
        "Космический шуруповёрт", "Torque Driver",
        "Корпус из анодированного алюминия, микропроцессорный контроллер крутящего момента, Ni-Cd/Li-Ion рукоять",
        "Anodized aluminum housing, microprocessor torque/turns controller, removable battery handle",
        [["Точность момента", "от 3 до 34 Н·м (±5%)"], ["Реверс и счётчик", "ЖК-экран числа оборотов"], ["Реакция в невесомости", "Фиксация ног в ЯФ"]],
        [["Torque range", "3 to 34 N·m (±5% precision)"], ["Telemetry", "LCD turn & torque readout"], ["Zero-G reaction", "Used with foot restraints"]],
        "Самый знаменитый ручной электроинструмент орбиты. В космосе нельзя «перетянуть» или сорвать резьбу болта на модуле станции — электроника PGT точно ограничивает крутящий момент, скорость вращения и считает обороты с записью в бортовую память.",
        "Spaceflight's most iconic power tool. Because stripping a bolt in vacuum can jeopardize an entire module, the PGT's onboard microprocessor precisely programs torque limits, RPM, and turn counts while logging every fastener operation.",
        "robotic_arm", "NASA EVA Tool Catalog", "https://www.nasa.gov/image-article/pistol-grip-tool/"
      )
    ],

    // -------------------------------------------------------------------------
    // 3. TIANGONG SPACE STATION (CSS) — 9 PARTS
    // -------------------------------------------------------------------------
    tiangong: [
      P(1, "structure",
        "Базовый модуль «Тяньхэ» (Небесная гармония)", "Tianhe Core Module",
        "Ядро станции", "Core Module",
        "Алюминиево-литиевый сплав 2195, белая терморегулирующая эмаль, золотистая ЭВТИ в приборно-агрегатном отсеке",
        "2195 Al-Li pressure hull, white thermal-control enamel, gold Kapton MLI on aft resource section",
        [["Запуск", "29 апреля 2021 (Чанчжэн-5B)"], ["Длина / Диаметр", "16.6 м / Ø 4.2 м"], ["Масса / Объём", "22.6 т / 50 м³"]],
        [["Launched", "April 29, 2021 (Long March 5B)"], ["Length / Dia.", "16.6 m / Ø 4.2 m"], ["Mass / Volume", "22.6 t / 50 m³"]],
        "Жилое и командное сердце китайской орбитальной станции. Включает 3 отдельных спальных каюты, кухню, систему регенерации воды/кислорода, передний сферический 5-портовый стыковочный узел и кормовой агрегатный отсек.",
        "The habitation and command heart of the Chinese Space Station, housing three private crew cabins, galley, closed-loop life support, a forward 5-port spherical docking node, and the aft propulsion/resource module.",
        "pressurized_module", "CMSA Tiangong Overview", "https://en.cmse.gov.cn/"
      ),
      P(2, "science",
        "Лабораторный модуль «Вэньтянь» + шлюз ВКД", "Wentian Lab Module & EVA Airlock",
        "Лаборатория и шлюз", "Lab & EVA Airlock",
        "Алюминиевый гермокорпус с экранами Уиппла, титановый люк шлюза ВКД диаметром 1 м",
        "Aluminum pressure hull with Whipple shielding, 1 m titanium EVA airlock hatch",
        [["Запуск", "24 июля 2022"], ["Длина / Масса", "17.9 м / ~23.2 т"], ["Профиль", "Биология + главный шлюз ВКД"]],
        [["Launched", "July 24, 2022"], ["Length / Mass", "17.9 m / ~23.2 t"], ["Focus", "Life sciences + primary EVA airlock"]],
        "Правая ветвь T-образной конфигурации «Тяньгун». Специализируется на космической биологии и экологии (выращивание риса, рыбки данио), дублирует системы управления базового модуля «Тяньхэ» и служит главным просторным шлюзом для выходов тайконавтов в открытый космос.",
        "Starboard branch of Tiangong's T-layout. Focused on life sciences and ecology, Wentian also provides full backup station guidance/control for Tianhe and serves as the station's spacious primary spacewalk airlock.",
        "pressurized_module", "CMSA Wentian", "https://en.cmse.gov.cn/"
      ),
      P(3, "science",
        "Лабораторный модуль «Мэнтянь» + грузовой шлюз", "Mengtian Lab Module & Cargo Airlock",
        "Физика и груз. шлюз", "Physics & Cargo Lock",
        "Алюминиево-литиевый гермокорпус, внешние адаптеры открытого космоса, квадратный грузовой шлюз",
        "Al-Li pressure cylinder, vacuum payload adapter racks, square cargo transfer airlock",
        [["Запуск", "31 октября 2022"], ["Длина / Масса", "17.9 м / ~23.3 т"], ["Профиль", "Атомные часы, микрогравитация"]],
        [["Launched", "October 31, 2022"], ["Length / Mass", "17.9 m / ~23.3 t"], ["Focus", "Cold atomic clocks, fluid physics"]],
        "Левая ветвь станции, посвящённая фундаментальной физике: здесь работают сверхточные холодные атомные часы, печи материаловедения и установки физики жидкости. Уникальный грузовой шлюз позволяет автоматически выводить эксперименты наружу без выхода людей в вакуум.",
        "Port branch dedicated to fundamental physics — including cold-atom optical clocks, combustion, and materials furnaces. Its automated cargo airlock transfers experiments into vacuum with the robotic arm without requiring a spacewalk.",
        "pressurized_module", "CMSA Mengtian", "https://en.cmse.gov.cn/"
      ),
      P(4, "power",
        "4 гигантских гибких солнечных крыла лабораторий (55 м)", "4 Giant Flexible Lab Solar Wings (55 m span)",
        "Гибкие крылья СБ", "Flexible Solar Wings",
        "Трёхкаскадные тонкоплёночные элементы GaAs (КПД >30%) на сверхтонкой гибкой полиимидной подложке, двухосевые приводы SADA",
        "Triple-junction flexible GaAs cells (>30% eff.) on ultra-thin polyimide substrate, dual-axis SADA gimbals",
        [["Размах пары крыльев", "55 м (площадь >110 м²/модуль)"], ["Мощность станции", "до 100 кВт (пик)"], ["Толщина полотна", "< 0.7 мм"]],
        [["Wingtip-to-tip span", "55 m (>110 m² per lab)"], ["Station power", "up to 100 kW peak"], ["Blanket thickness", "< 0.7 mm"]],
        "Визитная карточка «Тяньгун»: по два колоссальных гибких крыла на торцах «Вэньтяня» и «Мэнтяня». Они складываются «гармошкой» в компактный пакет при запуске и разворачиваются на орбите с двухосевым слежением за Солнцем, обеспечивая станции рекордную энергоплотность.",
        "Tiangong's unmistakable signature: twin giant flexible triple-junction wings mounted on dual-axis rotary gimbals at each lab's tip. Folded like an accordion for launch, they deliver high power density across the entire station.",
        "solar_wing", "CAST / CMSA Power System", "https://en.cmse.gov.cn/"
      ),
      P(5, "thermal",
        "Солнечные крылья и радиаторы модуля «Тяньхэ»", "Tianhe Auxiliary Solar Wings & Radiators",
        "Питание и охлаждение", "Core Power & Thermal",
        "Гибкие трёхкаскадные элементы GaAs, алюминиевые тепловые трубы и двухконтурные радиаторы терморегулирования",
        "Flexible GaAs solar blankets, aluminum heat-pipe radiators, dual-loop active thermal control",
        [["Площадь СБ «Тяньхэ»", "~67 м² (2 крыла)"], ["Режим работы", "Питание до стыковки лаб."], ["Контур охлаждения", "Фторированный хладагент"]],
        [["Tianhe array area", "~67 m² (2 wings)"], ["Role", "Core power & thermal rejection"], ["External coolant", "Fluorinated thermal fluid"]],
        "Собственные солнечные крылья и корпусные радиаторы базового модуля обеспечивали «Тяньхэ» энергией в первые 15 месяцев автономного полёта до прибытия лабораторий, а радиаторы непрерывно отводят избыточное тепло жилого отсека и авионики.",
        "Tianhe's own pair of solar wings powered the core module during its first 15 months before the labs arrived, while body-mounted thermal radiator loops continuously reject waste heat from crew quarters and avionics.",
        "radiator_thermal", "CMSA Tianhe Specs", "https://en.cmse.gov.cn/"
      ),
      P(6, "robotics",
        "Два манипулятора: 10-м «Тяньхэ» + 5-м «Вэньтянь»", "Dual Robotic Arms: 10 m Tianhe + 5 m Wentian",
        "Сдвоенные роботы", "Dual Robotic Arms",
        "Углепластиковые стрелы CFRP, 7-осевые волновые редукторы, симметричные захваты, стыковка в 15-м руку",
        "CFRP composite booms, 7-DOF harmonic drives, symmetric end effectors, combinable into 15 m reach",
        [["Большая рука", "10.2 м (груз до 25 т)"], ["Малая рука", "5 м (точность < 1 мм)"], ["Совместный режим", "Сцепка в единую 15-м стрелу!"]],
        [["Large arm", "10.2 m (25 t capacity)"], ["Small arm", "5 m (sub-mm precision)"], ["Combined mode", "Links into single 15 m arm!"]],
        "Уникальная двухроботная архитектура CSS. Мощная 10-метровая рука перестыковывает целые 23-тонные модули, а прецизионная 5-метровая рука на «Вэньтяне» обслуживает тонкие научные приборы. При необходимости они стыкуются концами в единый 15-метровый манипулятор!",
        "CSS's unique dual-arm architecture. The heavy 10.2 m arm relocates entire 23-ton modules, while Wentian's agile 5 m arm handles delicate external instruments — and the two can lock end-to-end into a single 15 m manipulator.",
        "robotic_arm", "CAST / CMSA Robotics", "https://en.cmse.gov.cn/"
      ),
      P(7, "propulsion",
        "4 ионных двигателя Холла LHT-100", "4× LHT-100 Hall-Effect Ion Thrusters",
        "Ионная коррекция", "Hall Ion Thrusters",
        "Керамический разрядный канал (нитрид бора), магнитная система, рабочее тело — ксенон (Xe), полый катод",
        "Boron-nitride ceramic discharge channel, magnetic circuit, xenon propellant, hollow cathode",
        [["Тяга 1 двигателя", "80 мН (4 × 80 = 320 мН)"], ["Удельный импульс", "> 1 600 с (экономия ×5)"], ["Уникальность", "Впервые на пилотируемой ОС!"]],
        [["Thrust each", "80 mN (320 mN total)"], ["Specific impulse", "> 1,600 s (5× fuel savings)"], ["Milestone", "First on a crewed station!"]],
        "Мировая технологическая премьера: «Тяньгун» — первая пилотируемая космическая станция, поддерживающая свою орбиту с помощью электрических плазменных двигателей Холла! Они расходуют в 5 раз меньше топлива, чем химические двигатели, резко снижая потребность в топливных грузовиках.",
        "A world first in human spaceflight: Tiangong is the first crewed space station to counter atmospheric drag using Hall-effect electric plasma thrusters, cutting station-keeping propellant mass by ~5× compared to chemical rockets.",
        "hall_thruster", "Lanzhou Institute of Physics / CMSA", "https://en.cmse.gov.cn/"
      ),
      P(8, "vehicle",
        "Пилотируемый корабль «Шэньчжоу»", "Shenzhou Crewed Spacecraft",
        "Доставка экипажа", "Crew Spacecraft",
        "Алюминиевый корпус, 3 отсека (орбитальный, спускаемый аппарат, приборно-агрегатный), абляционная теплозащита",
        "Aluminum 3-module structure (orbital, re-entry capsule, service module), ablative heat shield",
        [["Экипаж", "3 тайконавта (вахты 6 мес)"], ["Масса", "~7 840 кг"], ["Стыковка", "Надирный / передний порт"]],
        [["Crew capacity", "3 taikonauts (6-mo shifts)"], ["Mass", "~7,840 kg"], ["Docking", "Nadir / forward node port"]],
        "Трёхмодульный пилотируемый корабль КНР, выполняющий доставку и возвращение экипажей с 2003 года. Пристыкованный к надирному порту узла «Тяньхэ», он в любой момент готов к экстренному спуску экипажа на Землю.",
        "China's three-module crew spacecraft operating since 2003. Berthed at Tianhe's nadir docking port, it provides routine 6-month crew rotations and serves as an always-ready emergency lifeboat.",
        "pressurized_module", "CMSA Shenzhou", "https://en.cmse.gov.cn/"
      ),
      P(9, "vehicle",
        "Грузовой корабль «Тяньчжоу»", "Tianzhou Cargo Resupply Spacecraft",
        "Снабжение станции", "Cargo Spacecraft",
        "Алюминиевый гермоотсек + негерметичный агрегатный отсек с топливными баками дозаправки",
        "Aluminum pressurized cargo bay + unpressurized propulsion & refueling service module",
        [["Полезная нагрузка", "до 7 400 кг (рекорд класса!)"], ["Дозаправка", "Автоматическая перекачка"], ["Стыковка", "Кормовой порт «Тяньхэ»"]],
        [["Cargo capacity", "up to 7,400 kg (class-leading)"], ["Refueling", "Automated propellant transfer"], ["Docking", "Tianhe aft port"]],
        "Один из самых грузоподъёмных автоматических космических грузовиков в мире. Доставляет провизию, воду, скафандры «Фэйтянь», научные приборы и топливо, а в конце миссии забирает отходы и сгорает в плотных слоях атмосферы.",
        "One of the highest-capacity robotic cargo freighters in orbit, delivering up to 7.4 tons of food, water, propellant, and scientific hardware to Tianhe's aft port before burning up with station trash on destructive re-entry.",
        "pressurized_module", "CMSA Tianzhou", "https://en.cmse.gov.cn/"
      )
    ],

    // -------------------------------------------------------------------------
    // 4. SPACEX STARLINK v2 MINI (DIRECT-TO-CELL) — 8 PARTS
    // -------------------------------------------------------------------------
    starlink: [
      P(1, "structure",
        "Плоское шасси 4.1×2.7 м и диэлектрические зеркала", "Flat 4.1×2.7 m Chassis & Dielectric Mirrors",
        "Плоский корпус", "Flat-Pack Chassis",
        "Фрезерованный алюминиево-углепластиковый корпус, антибликовая диэлектрическая зеркальная плёнка + чёрная краска пониженного альбедо",
        "Machined aluminum-CFRP flat chassis, anti-glint dielectric mirror film & low-reflectivity dark paint",
        [["Габариты корпуса", "4.1 × 2.7 м (слож. высота ~0.2 м)"], ["Масса v2 Mini", "~730–800 кг"], ["Защита астрономии", "Зеркальное отражение в космос"]],
        [["Chassis size", "4.1 × 2.7 m (stowed ~0.2 m)"], ["v2 Mini mass", "~730–800 kg"], ["Dark-sky mitigation", "Specular sky-directed mirror"]],
        "Революционная «плоская» компоновка позволяет укладывать по 20–24 спутника стопкой под обтекателем Falcon 9 без тяжёлого адаптера. На надирную поверхность наклеена диэлектрическая зеркальная плёнка: она отражает солнечный свет не к наземным телескопам, а в сторону от Земли, снижая видимый блеск в ~10 раз.",
        "Ultra-flat architecture allowing ~20–24 satellites to stack tightly inside a Falcon 9 fairing with zero dispenser tower. Dielectric mirror film reflects sunlight away from Earth rather than scattering it down, reducing optical brightness for astronomers by ~10×.",
        "bus_structure", "SpaceX Brightness Mitigation Whitepaper", "https://api.starlink.com/public-files/BrightnessMitigationBestPracticesSatelliteOperators.pdf"
      ),
      P(2, "power",
        "Два 6-секционных крыла СБ (размах ~30 м)", "Twin 6-Panel Solar Wings (~30 m Span)",
        "Двойные крылья СБ", "Twin Solar Wings",
        "Кремниевые фотоэлементы повышенной эффективности, углепластиковая подложка с тыльным термоотражающим слоем, приводы SADA",
        "High-efficiency silicon solar cells, CFRP substrate with bright thermal backing, SADA rotary shafts",
        [["Конфигурация v2 Mini", "2 симметричных крыла (по 6 секц.)"], ["Размах крыльев", "~30 м (площадь ~105 м²)"], ["Отличие от v1.5", "У v1.5 было 1 крыло-«плавник»"]],
        [["v2 Mini layout", "2 symmetric wings (6 panels ea.)"], ["Total wing span", "~30 m (~105 m² area)"], ["vs. old v1.5", "v1.5 had a single shark-fin wing"]],
        "Главное визуальное отличие Starlink v2 Mini от ранней версии v1.5! Из-за четырёхкратного роста пропускной способности и мощного аргонового двигателя Холла энергетика выросла кратно — вместо одного «плавника» спутник раскрывает два огромных 6-секционных крыла размахом около 30 метров.",
        "The defining silhouette change from gen-1 Starlink v1.5. To power 4× higher radio throughput and a 4.2 kW argon thruster, v2 Mini replaces the old single shark-fin array with twin symmetric 6-panel wings spanning ~30 meters.",
        "solar_wing", "SpaceX FCC Filings / v2 Mini Spec", "https://www.starlink.com/technology"
      ),
      P(3, "comms",
        "4 надирные АФАР Ku/Ka-диапазона", "4× Nadir Ku/Ka-Band Active Phased Arrays",
        "Интернет-АФАР", "User Phased Arrays",
        "Многослойные СВЧ-платы (PCB) с тысячами кремний-германиевых (SiGe) фазовращателей и патч-излучателей",
        "Multi-layer RF PCBs integrating thousands of SiGe beamforming IC phase shifters & patch radiators",
        [["Частоты абонентов", "Ku-диапазон (10.7–14.5 ГГц)"], ["Пропускная способность", "~80–96 Гбит/с на спутник (×4 к v1.5)"], ["Тип наведения", "Электронное сканирование лучей"]],
        [["User spectrum", "Ku-band (10.7–14.5 GHz)"], ["Satellite throughput", "~80–96 Gbps (4× v1.5)"], ["Beam control", "Pure electronic beamforming"]],
        "Четыре плоские активные фазированные решётки (АФАР) на «брюхе» спутника формируют десятки независимых узких радиолучей на Землю. Без единой подвижной детали они электронно «ведут» соты абонентов по мере пролёта спутника со скоростью 7.6 км/с.",
        "Four flush-mounted active phased-array tiles on the nadir underside project dozens of independent spot beams down to user terminals, electronically steering each cell in microseconds as the satellite streaks past at 7.6 km/s.",
        "phased_array", "SpaceX FCC Gen2 Filing", "https://www.starlink.com/technology"
      ),
      P(4, "comms",
        "Выносная сотовая решётка Direct-to-Cell (25 м²)", "Deployable Direct-to-Cell Cellular Array (25 m²)",
        "Сотовая антенна LTE", "Cellular Array",
        "Сверхлёгкая раскладная фазированная решётка сотового диапазона (1.9–2.0 ГГц PCS/LTE) с малошумящими усилителями (LNA)",
        "Ultra-lightweight hinged cellular phased array (1.9–2.0 GHz PCS/LTE) with ultra-sensitive front-end LNAs",
        [["Площадь решётки", "~25 м² (5 × 5 м на DTC-версии)"], ["Стандарт", "4G LTE прямо на обычный смартфон"], ["Функция", "Космическая базовая станция eNodeB"]],
        [["Array area", "~25 m² (DTC variant)"], ["Standard", "4G LTE to unmodified smartphones"], ["Function", "Orbital eNodeB cell tower"]],
        "«Сотовая вышка в космосе». Обычный смартфон обладает крошечной антенной и слабым передатчиком, поэтому для приёма его сигнала с высоты ~350–500 км спутнику v2 Mini DTC требуется огромная раскладная фазированная решётка и встроенный модем eNodeB с компенсацией доплеровского сдвига.",
        "A cell tower in orbit. Because standard smartphones transmit weak omnidirectional signals, DTC-equipped Starlink v2 Mini satellites unfold a huge sensitive cellular phased array and onboard eNodeB modem that compensates for orbital Doppler shift.",
        "phased_array", "SpaceX Direct to Cell", "https://www.starlink.com/business/direct-to-cell"
      ),
      P(5, "comms",
        "Шлюзовые антенны E- и Ka-диапазона", "Dual Articulated E/Ka-Band Gateway Dishes",
        "Связь со шлюзом", "Gateway Backhaul",
        "Композитные параболические отражатели на двухосевых кардановых подвесах, волноводы E-диапазона (71–86 ГГц)",
        "Composite parabolic reflectors on 2-axis gimbals, E-band (71–86 GHz) & Ka-band feed waveguides",
        [["Диапазоны", "Ka (28 ГГц) + E-band (71–86 ГГц)"], ["Назначение", "Канал «спутник ↔ наземный шлюз»"], ["Преимущество E-band", "Полоса в 4× шире Ka-диапазона"]],
        [["Frequency bands", "Ka (28 GHz) + E-band (71–86 GHz)"], ["Role", "Satellite ↔ ground gateway trunk"], ["E-band benefit", "4× wider spectrum than Ka"]],
        "Две поворотные параболические антенны сбрасывают суммарный интернет-трафик сотен пользователей на наземные станции сопряжения (Gateways). Переход v2 Mini на высокочастотный E-диапазон позволил резко нарастить ёмкость магистрального канала.",
        "Two gimbaled parabolic dishes backhaul aggregated user traffic to ground Gateway stations. Adding high-frequency E-band (71–86 GHz) on v2 Mini quadrupled available gateway spectrum.",
        "parabolic_dish", "SpaceX FCC Gen2 Technical Annex", "https://www.starlink.com/technology"
      ),
      P(6, "comms",
        "3 оптических лазерных терминала (Space Lasers)", "3× Optical Inter-Satellite Laser Links (Space Lasers)",
        "Лазерная сеть", "Space Lasers",
        "Прецизионные кардановые головки, быстрые пьезозеркала (FSM), ИК-лазеры 1550 нм, светосильная оптика",
        "Precision gimbaled optical heads, fast-steering mirrors (FSM), 1550 nm IR lasers, baffled optics",
        [["Скорость канала", "до 100 Гбит/с на луч"], ["Дальность в вакууме", "до 5 400 км"], ["Трафик сети", "> 42 ПБ данных в сутки"]],
        [["Link rate", "up to 100 Gbps per laser"], ["Vacuum range", "up to 5,400 km"], ["Network traffic", "> 42 PB/day across mesh"]],
        "Оптическая магистраль, превращающая рой Starlink в глобальную космическую mesh-сеть. В вакууме свет распространяется на ~47% быстрее, чем в наземном оптоволокне, обеспечивая связь над океанами, полюсами и трансконтинентальные маршруты с минимальной задержкой.",
        "Optical mesh links turning Starlink into a space-based internet backbone. Because light travels ~47% faster in vacuum than in glass fiber, space lasers bridge oceans and polar regions with ultra-low latency.",
        "laser_isl", "SpaceX Space Lasers Update", "https://www.starlink.com/technology"
      ),
      P(7, "propulsion",
        "Аргоновый двигатель Холла SpaceX (170 мН)", "SpaceX Argon Hall-Effect Thruster (170 mN)",
        "Аргоновый ЭРД", "Argon Thruster",
        "Керамический канал из нитрида бора, магнитная система, собственный аргоновый полый катод, бак аргона высокого давления",
        "Boron-nitride discharge channel, magnetic coils, custom argon hollow cathode, high-pressure Ar tank",
        [["Рабочее тело", "Аргон (впервые в истории!)"], ["Тяга / Мощность", "170 мН / 4.2 кВт (×2.4 к v1.5)"], ["Удельный импульс", "~2 500 с"]],
        [["Propellant", "Argon (first in spaceflight!)"], ["Thrust / Power", "170 mN / 4.2 kW (2.4× v1.5)"], ["Specific impulse", "~2,500 s"]],
        "Первый в истории космонавтики серийный двигатель Холла на аргоне (ранее использовали редкий ксенон или криптон). Аргон в ~100 раз дешевле криптона и составляет почти 1% атмосферы Земли, при этом двигатель выдаёт в 2.4 раза большую тягу для быстрого подъёма орбиты и гарантированного сведения с орбиты.",
        "The first flight-proven argon Hall thruster in history. Replacing scarce xenon and krypton with abundant argon cuts propellant cost dramatically while delivering 2.4× the thrust of gen-1 thrusters for orbit raising, collision avoidance, and end-of-life deorbiting.",
        "hall_thruster", "SpaceX Argon Hall Thruster Release", "https://www.starlink.com/technology"
      ),
      P(8, "guidance",
        "Звёздные датчики и блок ориентации (ADCS)", "Star Trackers & Attitude Control Suite",
        "Ориентация и ИИ", "Star Trackers",
        "Две оптические бленды с КМОП-матрицами, 3 маховика (Reaction Wheels), магниторкеры, приёмник GPS",
        "Dual baffled CMOS star-tracker cameras, 3 reaction wheels, magnetorquers, spaceborne GPS receiver",
        [["Наведение", "Автономное уклонение от мусора"], ["Датчики", "Собственной разработки SpaceX"], ["Точность", "Угловые секунды (для лазеров)"]],
        [["Autonomy", "Automated collision avoidance"], ["Hardware", "In-house SpaceX star trackers"], ["Precision", "Arcsecond lock for ISL lasers"]],
        "«Глаза и вестибулярный аппарат» спутника. Звёздные датчики непрерывно фотографируют звёздное небо и сверяют его с каталогом, определяя пространственную ориентацию с точностью до угловых секунд — это критично для удержания узкого лазерного луча на соседних аппаратах.",
        "The spacecraft's eyes and inner ear. Dual star trackers continuously match star patterns to maintain arcsecond attitude precision — essential for holding narrow laser crosslinks and executing autonomous debris-avoidance maneuvers.",
        "star_tracker", "SpaceX Autonomy & Safety", "https://www.starlink.com/technology"
      )
    ],

    // -------------------------------------------------------------------------
    // 5. BURO 1440 RASSVET («РАССВЕТ», БЮРО 1440) — 7 PARTS
    // -------------------------------------------------------------------------
    buro1440: [
      P(1, "comms",
        "6 надирных АФАР стандарта 5G NTN", "6× Nadir 5G NTN Active Phased Arrays",
        "Абонентские АФАР", "5G NTN Arrays",
        "Многослойные СВЧ-платы с российскими/заказными приёмо-передающими модулями Ku/Ka-диапазона, терморассеивающая рама",
        "Multi-layer RF PCBs with Ku/Ka-band T/R modules, anodized thermal-dissipation mounting frames",
        [["Стандарт связи", "3GPP 5G NTN (прямая интеграция)"], ["Проверена скорость", "до 48 Мбит/с (демо «Рассвет-2»)"], ["Задержка (RTT)", "42 мс (испытания 2024)"]],
        [["Protocol", "3GPP 5G NTN native"], ["Demo throughput", "48 Mbps (Rassvet-2 test)"], ["Measured RTT", "42 ms (2024 flight test)"]],
        "Ключевая полезная нагрузка платформы «Рассвет». Шесть плоских фазированных решёток формируют на Земле многолучевую сотовую зону покрытия по стандарту 5G NTN, позволяя передавать высокоскоростной интернет на самолёты, поезда, суда и удалённые посёлки России.",
        "Core broadband payload of the Rassvet platform. Six flush nadir phased-array tiles project multi-beam 5G NTN cells across Russia and global routes for aviation, maritime, rail, and remote broadband connectivity.",
        "phased_array", "БЮРО 1440 — Миссия «Рассвет-2»", "https://1440.space/"
      ),
      P(2, "comms",
        "4 оптических терминала МСЛС (10 Гбит/с)", "4× Optical Inter-Satellite Laser Links (10 Gbps)",
        "Лазерная связь", "10 Gbps Laser ISL",
        "Двухосевые кардановые турели из титана и углепластика, прецизионная оптика с золотым покрытием бленд, ИК-лазер",
        "2-axis Ti/CFRP gimbaled optical turrets, gold-baffled precision lenses, IR laser transceivers",
        [["Скорость канала", "10 Гбит/с (испытано в 2024)"], ["Дальность теста", "> 30 км в космосе (цель >1000 км)"], ["Объём теста", "> 1.5 ТБ без потерь"]],
        [["Verified speed", "10 Gbps (2024 in-orbit test)"], ["Test volume", "> 1.5 TB error-free"], ["Architecture", "4 terminals (in-plane & cross-plane)"]],
        "Межспутниковая лазерная связь собственной разработки БЮРО 1440. Четыре терминала на углах палубы связывают спутник с соседями спереди, сзади и на соседних орбитальных плоскостях, передавая трафик без промежуточных наземных станций над Арктикой и океанами.",
        "In-house optical laser terminals developed by Buro 1440 and flight-proven in 2024 at 10 Gbps. Four corner turrets link forward, aft, and cross-plane neighbors to route data seamlessly across oceans and the Arctic.",
        "laser_isl", "БЮРО 1440 — Тесты МСЛС", "https://1440.space/"
      ),
      P(3, "propulsion",
        "Собственный электроракетный двигатель (ЭРД) и кормовой узел", "Domestic Hall-Effect Thruster & Aft Bay",
        "Плазменный ЭРД", "Hall Thruster",
        "Керамический разрядный канал, титановый магнитопровод, защищённый бронированный кормовой отсек баков рабочего тела",
        "Ceramic discharge channel, titanium magnetic housing, armored aft propellant tank enclosure",
        [["Тип двигателя", "Стационарный плазменный (Холла)"], ["Компоновка баков", "Укрыты под обшивкой корпуса"], ["Задача", "Подъём орбиты и сведение"]],
        [["Thruster class", "Hall-effect electric propulsion"], ["Tank mounting", "Internally shielded aft bay"], ["Role", "Orbit raising, phasing & deorbit"]],
        "Собственный электрореактивный двигатель БЮРО 1440, успешно прошедший лётные испытания на миссии «Рассвет-2». Топливные баки высокого давления безопасно укрыты внутри силового кормового отсека (без открытых уязвимых сфер), а плазменная струя мягко выводит аппарат на рабочую высоту 800 км.",
        "Buro 1440's in-house Hall-effect electric thruster, flight-verified on Rassvet-2. High-pressure propellant tanks sit safely inside the shielded aft bulkhead while the ionized exhaust raises the spacecraft to its 800 km operational shell.",
        "hall_thruster", "БЮРО 1440", "https://1440.space/"
      ),
      P(4, "power",
        "2 крыла СБ (производство Москва) + приводы SADA", "Twin 3-Panel Solar Wings (Moscow Plant) + SADA",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлектрические преобразователи GaAs, углепластиковая рама, поворотные приводы SADA",
        "Triple-junction GaAs solar cells, CFRP frame panels, motorized SADA rotary drives",
        [["Конструкция", "2 крыла × 3 жёсткие секции"], ["Производство", "Серийная линия в Москве"], ["Слежение", "Поворот за Солнцем (SADA)"]],
        [["Configuration", "2 wings × 3 rigid panels"], ["Manufacturing", "High-rate Moscow facility"], ["Tracking", "Motorized SADA Sun-tracking"]],
        "Серийные солнечные батареи с высокой удельной мощностью, выпускаемые на собственной конвейерной линии в Москве. Приводы SADA непрерывно разворачивают панели перпендикулярно Солнцу, заряжая литий-ионные аккумуляторы на освещённой стороне витка.",
        "High-rate production triple-junction GaAs solar wings built on Buro 1440's Moscow assembly line. Rotary SADA shafts continuously orient the wings toward the Sun to power the high-throughput RF and laser payloads.",
        "solar_wing", "БЮРО 1440 — Производство", "https://1440.space/"
      ),
      P(5, "structure",
        "Плоский кассетный корпус, радиаторы и ЭВТИ", "Flat Dispenser-Stacked Bus, Radiators & MLI",
        "Корпус и ЭВТИ", "Flat Bus & Thermal",
        "Алюминиевые сотовые панели, многослойная золотая каптоновая ЭВТИ, боковые жалюзийные радиаторы СТР",
        "Aluminum honeycomb panels, multi-layer gold Kapton MLI, side louvered thermal radiators",
        [["Групповой запуск", "Пакетная укладка на «Союз-2»"], ["Класс массы", "~300–450 кг (серийный)"], ["Рабочая орбита", "500–800 км (накл. 82.3° / 97.5°)"]],
        [["Batch launch", "Flat-pack stacking on Soyuz-2"], ["Class mass", "~300–450 kg (production)"], ["Target orbit", "500–800 km (82.3° / 97.5°)"]],
        "Оптимизированный под массовый групповой запуск плоский корпус с угловыми замками фиксации в пакете. Золотистая ЭВТИ защищает электронику от перегрева на Солнце и замерзания в тени Земли, а боковые радиаторы отводят тепло мощных передатчиков 5G.",
        "Flat-pack structural chassis engineered for dense multi-satellite Soyuz-2 dispenser launches. Gold Kapton MLI insulates avionics across orbital eclipses while flush side radiators reject waste heat from the 5G payload.",
        "bus_structure", "БЮРО 1440", "https://1440.space/"
      ),
      P(6, "comms",
        "Шлюзовая Ka-антенна и спиральная антенна S-диапазона", "Gimbaled Ka-Band Gateway Dish & S-Band TT&C",
        "Шлюз и телеметрия", "Gateway & TT&C",
        "Композитное зеркало с белым радиопрозрачным покрытием, медная спираль S-диапазона для команд и телеметрии",
        "Composite parabolic reflector with white thermal paint, copper S-band helical TT&C antenna",
        [["Фидерный канал", "Ka-диапазон (к наземным шлюзам)"], ["Командный канал", "S-диапазон (TT&C)"], ["Наведение", "Двухосевой кардановый привод"]],
        [["Feeder link", "Ka-band to ground gateways"], ["Command link", "S-band TT&C"], ["Pointing", "2-axis gimbaled dish"]],
        "Поворотная параболическая антенна на нижней палубе связывает спутник с наземными станциями сопряжения (выход в магистральный интернет), а всенаправленная медная спираль сверху принимает команды ЦУП и передаёт телеметрию состояния систем.",
        "The nadir-aft gimbaled Ka-band dish links the spacecraft to terrestrial internet gateways, while the zenith copper helix maintains reliable omnidirectional S-band command and telemetry links with Mission Control.",
        "parabolic_dish", "БЮРО 1440", "https://1440.space/"
      ),
      P(7, "guidance",
        "Пара оптических звёздных датчиков", "Dual Optical Star Trackers",
        "Ориентация по звёздам", "Star Trackers",
        "Чёрные анодированные антибликовые бленды, просветлённая кварцевая оптика, радиационно-стойкий КМОП-сенсор",
        "Black-anodized stray-light baffles, coated quartz optics, radiation-hardened CMOS imagers",
        [["Резервирование", "2 разнесённые оси (против засветки)"], ["Точность", "Единицы угловых секунд"], ["Собственная разработка", "Российская авионика"]],
        [["Redundancy", "Dual canted axes (Sun avoidance)"], ["Accuracy", "Few arcseconds 3-axis"], ["Origin", "Domestic Russian avionics"]],
        "Две разведённые под углом оптические камеры гарантируют, что даже если в один датчик попадёт Солнце или яркий край Земли, второй продолжит точно определять положение спутника по звёздам — необходимое условие для точной работы 10-гигабитных лазеров.",
        "Two canted optical star trackers ensure that even when Sun or Earth-limb glare blinds one unit, the second keeps continuous arcsecond attitude lock required for 10 Gbps optical crosslinks.",
        "star_tracker", "БЮРО 1440", "https://1440.space/"
      )
    ],

    // -------------------------------------------------------------------------
    // 6. LEO FLAT-PANEL COMMS (AMAZON LEO / KUIPER / QIANFAN G60) — 7 PARTS
    // -------------------------------------------------------------------------
    leo_flat_comms: [
      P(1, "comms",
        "Надирная Ka-диапазонная АФАР", "Nadir Ka-Band Active Phased Array",
        "Канал абонентов", "Ka Phased Array",
        "Многослойная высокочастотная плата с массивом монолитных интегральных схем (MMIC) Ka-диапазона",
        "High-frequency RF PCB integrating Ka-band monolithic microwave IC (MMIC) beamforming tiles",
        [["Диапазон", "Ka (17.7–30 ГГц)"], ["Услуга", "ШПД 100 Мбит/с — 1 Гбит/с"], ["Охват", "Динамические узкие лучи"]],
        [["Spectrum", "Ka-band (17.7–30 GHz)"], ["Service tiers", "100 Mbps – 1 Gbps terminals"], ["Coverage", "Dynamic multi-beam cells"]],
        "Широкополосная активная фазированная антенная решётка, занимающая почти всю нижнюю палубу аппарата. Цифровое формирование диаграммы направленности (DBF) гибко перераспределяет пропускную способность туда, где в данный момент больше всего пользователей.",
        "Wideband Ka-band active phased array spanning the nadir deck. Digital beamforming dynamically allocates bandwidth and beam power to high-demand regions along the satellite's ground track.",
        "phased_array", "Amazon Leo (Project Kuiper) FCC", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(2, "comms",
        "2 ИК-лазерных терминала OISL (100 Гбит/с)", "Dual 100 Gbps Optical ISL Turrets (OISL)",
        "Лазеры 100 Гбит/с", "100 Gbps OISL",
        "Титан-алюминиевые кардановые турели, оптическая апертура с просветлением 1550 нм, быстрые зеркала наведения",
        "Ti-Al gimbaled turrets, 1550 nm AR-coated optical apertures, fast-steering fine-tracking mirrors",
        [["Скорость (испытана)", "100 Гбит/с на дистанции 1 000 км"], ["Проверено на", "KuiperSat-1 & KuiperSat-2 (2023)"], ["Назначение", "Оптическая ячеистая сеть"]],
        [["Flight-proven rate", "100 Gbps across 1,000 km"], ["Verified on", "KuiperSat-1 & 2 (Nov 2023)"], ["Purpose", "Global optical mesh routing"]],
        "Сверхскоростные оптические терминалы межспутниковой связи, испытанные Amazon в ноябре 2023 года на стабильной скорости 100 Гбит/с между двумя аппаратами на расстоянии ~1000 км — основа бесшовной орбитальной сети.",
        "Ultra-high-speed optical crosslinks flight-proven by Amazon in November 2023 at a sustained 100 Gbps over ~1,000 km between prototype satellites, forming a seamless orbital fiber-in-space network.",
        "laser_isl", "Amazon Kuiper OISL Report", "https://www.aboutamazon.com/news/innovation-at-amazon/amazon-project-kuiper-oisl-space-laser-december-2023"
      ),
      P(3, "thermal",
        "Тепловая плита и процессор Prometheus ASIC (1 Тбит/с)", "Top Thermal Radiator & Prometheus ASIC (1 Tbps)",
        "Процессор и отвод тепла", "ASIC & Radiator",
        "Алюминиевая плита с встроенными тепловыми трубами и оптическим термопокрытием над заказным 1-терабитным процессором",
        "Heat-pipe embedded aluminum radiator deck directly cooling the custom regenerative baseband ASIC",
        [["Пропускная способность", "до 1 Тбит/с (класс Prometheus)"], ["Технология", "Цифровая обработка на борту (DBF)"], ["Охлаждение", "Прямой контакт с зенитным радиатором"]],
        [["Processing capacity", "up to 1 Tbps class (Prometheus)"], ["Architecture", "Onboard regenerative DBF"], ["Cooling", "Direct heat-pipe zenith radiator"]],
        "«Мозг» современного плоского интернет-спутника: специализированная микросхема (ASIC) обрабатывает и маршрутизирует до терабита трафика в секунду прямо в космосе. Вся верхняя белая плита-радиатор работает как гигантский кулер, сбрасывающий сотни ватт тепла процессора в открытый космос.",
        "The digital brain of modern flat-pack broadband spacecraft: a custom regenerative ASIC routes up to 1 Tbps directly in orbit, bonded directly beneath the white zenith radiator deck that dumps hundreds of watts of heat into space.",
        "radiator_thermal", "Amazon Kuiper Architecture", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(4, "comms",
        "2 поворотные шлюзовые Ka-тарелки", "Twin Gimbaled Ka-Band Gateway Dishes",
        "Шлюзовые антенны", "Gateway Dishes",
        "Лёгкие композитные параболические отражатели на двухосевых электроприводах, облучатели Ka-диапазона",
        "Lightweight composite parabolic dishes on 2-axis motorized gimbals, Ka-band feeds",
        [["Назначение", "Связь с наземными узлами AWS/шлюзами"], ["Резервирование", "Бесшовная передача (handover)"], ["Диапазон", "Ka (19/28 ГГц)"]],
        [["Role", "High-capacity link to ground gateways"], ["Redundancy", "Make-before-break handover"], ["Spectrum", "Ka-band (19/28 GHz)"]],
        "Пара поворотных тарелок обеспечивает «бесшовное переключение» (make-before-break): пока одна антенна держит связь с уходящей за горизонт наземной станцией, вторая уже наводится на следующую станцию по курсу полёта.",
        "Dual gimbaled dishes enable seamless make-before-break handovers: while one dish tracks a receding ground gateway, the second locks onto the next gateway coming over the horizon.",
        "parabolic_dish", "FCC Kuiper / Qianfan Filings", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(5, "propulsion",
        "Криптоновый двигатель Холла", "Krypton Hall-Effect Plasma Thruster",
        "Криптоновый ЭРД", "Krypton Thruster",
        "Керамический канал BN, магнитные катушки, полый катод-нейтрализатор, композитный бак криптона",
        "Boron-nitride channel, magnetic circuit, hollow cathode neutralizer, composite krypton tank",
        [["Рабочее тело", "Криптон (Kr)"], ["Высоты орбит", "590–630 км (Kuiper) / 1070 км (G60)"], ["Безопасность", "Активное сведение за < 1 год"]],
        [["Propellant", "Krypton (Kr)"], ["Operational shells", "590–630 km / 1,070 km"], ["Disposal", "Active deorbit < 1 year"]],
        "Компактный плазменный двигатель на криптоне — дешевле ксенона при высокой эффективности ионизации. Обеспечивает подъём с орбиты выведения, точное фазирование в эшелоне и гарантированное сведение в атмосферу в конце 7-летнего срока службы.",
        "Compact krypton Hall-effect thruster balancing lower propellant cost with high ionization efficiency for orbit raising, constellation phasing, collision avoidance, and guaranteed post-mission deorbiting.",
        "hall_thruster", "Amazon Kuiper Propulsion", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(6, "power",
        "2 симметричных крыла солнечных батарей", "Twin Symmetric Articulated Solar Wings",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы GaAs, жёсткие углепластиковые панели с алюминиевыми сотами, приводы SADA",
        "Triple-junction GaAs cells, CFRP-faced aluminum honeycomb panels, SADA rotary shafts",
        [["Конфигурация", "2 симметричных крыла по ±Z"], ["Преимущество", "Сбалансированный момент сопротивления"], ["Отличие от Starlink v1.5", "Симметричная раскладка"]],
        [["Layout", "Twin symmetric wings along ±Z"], ["Benefit", "Balanced aerodynamic drag torque"], ["Tracking", "Continuous solar tracking"]],
        "Два симметричных многосекционных крыла складываются поверх плоского корпуса для плотной пакетной укладки под обтекателем ракеты (Atlas V, Vulcan, Ariane 6, Long March 6A) и равномерно балансируют аэродинамическое сопротивление в верхних слоях атмосферы.",
        "Twin symmetric wings fold flat against the chassis for dense dispenser packing inside Vulcan, Ariane 6, Falcon 9, or Long March fairings, balancing residual upper-atmosphere drag torques in flight.",
        "solar_wing", "Amazon Leo / Spacesail", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(7, "structure",
        "Углепластиковый каркас и звёздные датчики", "CFRP Flat Chassis & Dual Star Trackers",
        "Каркас и датчики", "CFRP Bus & GNC",
        "Углепластиковые (CFRP) силовые панели, титановые стыковочные шины, золотистые термоюбки ЭВТИ, звёздные датчики",
        "CFRP structural deck, titanium dispenser rails, gold Kapton MLI skirts, dual baffled star trackers",
        [["Укладка", "До 18–61 спутника за запуск"], ["Ориентация", "Звёздные датчики + маховики"], ["Масса", "~300–600 кг"]],
        [["Launch density", "18–61 sats per launch"], ["Attitude", "Star trackers + reaction wheels"], ["Mass class", "~300–600 kg"]],
        "Ультралёгкая и жёсткая углепластиковая рама, выдерживающая многотонные перегрузки пакетного запуска. Пара звёздных датчиков на верхней кромке обеспечивает субсекундную точность ориентации для лазерной сети и радиолучей.",
        "High-stiffness CFRP primary chassis built to survive multi-ton flat-pack launch loads, paired with dual baffled star trackers providing arcsecond pointing for optical links and spot beams.",
        "bus_structure", "Amazon Kuiper / Qianfan G60", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      )
    ],

    // -------------------------------------------------------------------------
    // 7. ONEWEB (AIRBUS ARROW-150) — 8 PARTS
    // -------------------------------------------------------------------------
    oneweb: [
      P(1, "structure",
        "Трапециевидный корпус Airbus Arrow-150", "Trapezoidal Airbus Arrow-150 Bus",
        "Конвейерный корпус", "Arrow-150 Bus",
        "Алюминиевые сотовые панели трапециевидного профиля, золотистая каптоновая ЭВТИ, универсальный интерфейс адаптера",
        "Trapezoidal aluminum honeycomb panels, gold Kapton MLI blankets, standardized dispenser mounts",
        [["Масса спутника", "147.5 кг (серия 600+ шт.)"], ["Темп выпуска", "до 2 спутников в день (Флорида)"], ["Разработчик", "Airbus OneWeb Satellites"]],
        [["Satellite mass", "147.5 kg (600+ built)"], ["Production rate", "up to 2 sats/day (Florida)"], ["Manufacturer", "Airbus OneWeb Satellites"]],
        "Первый в истории по-настоящему конвейерный спутник связи. Трапециевидная форма корпуса выбрана не случайно: она позволяет плотно разместить по 34–40 аппаратов вкруговую на центральном диспенсере ракеты, словно лепестки цветка.",
        "One of the first assembly-line spacecraft buses in history. Its distinctive trapezoidal cross-section allows 34–40 satellites to wrap tightly around a cylindrical rocket dispenser like petals on a stem.",
        "bus_structure", "Airbus Arrow Platform", "https://www.airbus.com/en/products-services/space/telecommunications/arrow-platform"
      ),
      P(2, "comms",
        "2 абонентские Ku-антенны (16 эллиптических лучей)", "2× User Ku-Band Antennas (16 Elliptical Beams)",
        "Связь Ku (16 лучей)", "16-Beam Ku Arrays",
        "Высокоточные формованные волноводно-рупорные решётки с позолоченными отражающими фланцами",
        "Precision-formed Ku-band waveguide/horn arrays with gold-plated aperture baffles",
        [["Диапазон", "Ku (10.7–14.5 ГГц)"], ["Архитектура", "16 узких полос-лучей на спутник"], ["Охват", "100% Земли включая полюса"]],
        [["Frequency", "Ku-band (10.7–14.5 GHz)"], ["Beam layout", "16 elongated beams per satellite"], ["Coverage", "100% Earth incl. both poles"]],
        "Вместо сложной дорогой АФАР инженеры OneWeb применили изящное решение: две специализированные Ku-антенны на «брюхе» проецируют на Землю 16 фиксированных вытянутых полос-лучей, которые «прочёсывают» всю планету по мере движения по 12 полярным орбитам.",
        "To keep mass under 150 kg, OneWeb uses two shaped Ku-band user antennas projecting 16 fixed elongated beams that sweep continuously across the globe from 12 polar planes — enabling progressive pitch-over interference avoidance near the equator.",
        "phased_array", "ESA eoPortal OneWeb", "https://www.eoportal.org/satellite-missions/oneweb"
      ),
      P(3, "comms",
        "2 поворотные шлюзовые Ka-тарелки (MDA / Airbus)", "2× Gimbaled Ka-Band Gateway Dishes (MDA/Airbus)",
        "Шлюзы Ka-диапазона", "Ka Gateway Dishes",
        "Лёгкие композитные параболические рефлекторы с белым термопокрытием на двухосевых кардановых подвесах",
        "Lightweight composite parabolic dishes with white thermal paint on 2-axis gimbals",
        [["Диапазон", "Ka (17.8–30 ГГц)"], ["Назначение", "Непрерывная передача между SNP"], ["Поставщик", "MDA / Airbus"]],
        [["Spectrum", "Ka-band (17.8–30 GHz)"], ["Role", "Seamless gateway (SNP) handover"], ["Supplier", "MDA / Airbus"]],
        "Две поворотные параболические тарелки по бокам нижней палубы поддерживают постоянный магистральный канал с наземными порталами сети (SNP). Пара позволяет переключаться с одной наземной станции на следующую без миллисекунды обрыва связи.",
        "Twin steerable Ka-band parabolic dishes flanking the nadir deck connect to OneWeb's terrestrial Satellite Network Portals (SNPs), handing off links smoothly from horizon to horizon without dropping packets.",
        "parabolic_dish", "ESA eoPortal OneWeb", "https://www.eoportal.org/satellite-missions/oneweb"
      ),
      P(4, "structure",
        "Магнитный захват Altius DogTag™ (сведение с орбиты)", "Altius DogTag™ Magnetic Grapple Fixture",
        "Магнитный захват", "Deorbit Grapple",
        "Ферромагнитная стальная пластина с оптическими метками наведения, титановое центрирующее кольцо",
        "Ferromagnetic steel capture plate with optical alignment fiducials, titanium centering ring",
        [["Назначение", "Уборка неработающих спутников"], ["Технология", "Магнитный захват без вращения"], ["Совместимость", "Буксиры Astroscale ELSA-M"]],
        [["Purpose", "Active orbital debris removal"], ["Method", "Magnetic docking capture"], ["Compatible with", "Astroscale ELSA-M servicer"]],
        "Ответственный космический дизайн! На высоте 1200 км сломавшийся спутник сам сходил бы с орбиты столетиями. Поэтому КАЖДЫЙ серийный спутник OneWeb оснащён на верхней грани магнитной «ответной пластиной» DogTag™, за которую специальный космический буксир сможет зацепить аппарат и увести в атмосферу.",
        "Responsible space sustainability built into every satellite. Because a dead satellite at 1,200 km would linger for centuries, every OneWeb spacecraft carries an Altius DogTag™ magnetic capture plate on its zenith face so a servicer like Astroscale ELSA-M can dock and deorbit it.",
        "grapple_fixture", "OneWeb Responsible Space / Altius", "https://oneweb.net/about-us/responsible-space"
      ),
      P(5, "propulsion",
        "Ксеноновый двигатель Холла (SPT-50 / BHT-350)", "Xenon Hall-Effect Thruster (SPT-50 / BHT-350)",
        "Ксеноновый ЭРД", "Xenon Thruster",
        "Керамический канал из нитрида бора, ксеноновый бак высокого давления, внешний полый катод",
        "Boron-nitride ceramic discharge ring, high-pressure xenon tank, external hollow cathode",
        [["Мощность", "~350 Вт (экономичный класс)"], ["Подъём орбиты", "с 450 км до рабочей 1 200 км"], ["Ресурс", "Сведение с 1200 км за < 5 лет"]],
        [["Power class", "~350 W low-power Hall"], ["Orbit raising", "450 km injection → 1,200 km"], ["Disposal", "Deorbit from 1,200 km < 5 yrs"]],
        "Миниатюрный ксеноновый плазменный двигатель (ОКБ «Факел» СПД-50 на ранних партиях и Busek BHT-350 на последующих). После отделения от ракеты на ~450 км он за несколько месяцев плавно поднимает спутник на рабочую высоту 1200 км, расходуя лишь несколько килограммов ксенона.",
        "A compact ~350 W xenon Hall thruster (OKB Fakel SPT-50 on early batches; Busek BHT-350 on later builds) that spirals each spacecraft smoothly from ~450 km injection up to its 1,200 km polar shell using just a few kilograms of xenon.",
        "hall_thruster", "ESA eoPortal OneWeb", "https://www.eoportal.org/satellite-missions/oneweb"
      ),
      P(6, "power",
        "2 двухсекционных крыла солнечных батарей", "Twin 2-Panel GaAs Solar Wings",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные элементы GaAs на лёгких углепластиковых сотовых створках, пружинные шарниры раскрытия и SADA",
        "Triple-junction GaAs cells on lightweight CFRP honeycomb substrates, spring hinges & SADA drives",
        [["Конфигурация", "2 крыла × 2 секции"], ["Мощность", "~500–600 Вт"], ["Режим", "Постоянное слежение за Солнцем"]],
        [["Layout", "2 wings × 2 rigid panels"], ["Power output", "~500–600 W"], ["Tracking", "Continuous SADA Sun tracking"]],
        "Компактные, надёжные и технологичные в сборке двухсекционные солнечные крылья. Они обеспечивают достаточную мощность как для 16-лучевого ретранслятора Ku-диапазона, так и для непрерывного питания ксенонового двигателя при подъёме орбиты.",
        "Compact, mass-producible 2-panel wings generating ~500–600 W to sustain both the 16-beam Ku-band repeater and continuous xenon propulsion during orbit-raising.",
        "solar_wing", "Airbus OneWeb Satellites", "https://www.eoportal.org/satellite-missions/oneweb"
      ),
      P(7, "comms",
        "Антенны телеметрии TT&C и приёмник GPS", "S-Band TT&C Antennas & GPS Receiver",
        "Телеметрия TT&C", "Telemetry & GPS",
        "Медные микрополосковые патч-антенны и всенаправленный штырь S-диапазона",
        "Copper microstrip patch radiators and omnidirectional S-band stub antenna",
        [["Функция", "Команды управления и телеметрия"], ["Навигация", "Точная орбита по GPS"], ["Работа в аварии", "Всенаправленный приём (Safe Mode)"]],
        [["Function", "Health telemetry & commanding"], ["Navigation", "Onboard GPS orbit determination"], ["Safe mode", "Omnidirectional recovery link"]],
        "Служебный радиоканал управления, работающий независимо от основной полезной нагрузки. Даже если спутник перейдёт в безопасный режим и начнёт кувыркаться, всенаправленные антенны TT&C позволят операторам восстановить связь.",
        "Independent command and telemetry links operating separately from the broadband payload. Even in an emergency tumble, omnidirectional TT&C antennas let controllers command the spacecraft back to safe attitude.",
        "rf_navigation", "ESA eoPortal OneWeb", "https://www.eoportal.org/satellite-missions/oneweb"
      ),
      P(8, "guidance",
        "Звёздные датчики и боковые радиаторы", "Dual Star Trackers & Side Radiators",
        "Датчики и охлаждение", "Trackers & Cooling",
        "Оптические звёздные камеры (Sodern Hydra), боковые алюминиевые радиаторные панели с термоотражающим покрытием",
        "Optical star trackers (Sodern Hydra), side aluminum thermal radiator panels with optical coatings",
        [["Наведение", "Точный разворот (pitch-over) у экватора"], ["Маховики", "3-осевая стабилизация"], ["Теплоотвод", "Двусторонние панели СТР"]],
        [["Pointing", "Equatorial pitch-over avoidance"], ["Actuators", "3-axis reaction wheels"], ["Thermal", "Dual-side passive radiators"]],
        "Звёздные датчики и маховики обеспечивают манёвр «progressive pitch»: пересекая экватор, спутник OneWeb плавно наклоняется и отключает часть лучей, чтобы не создавать радиопомех геостационарным спутникам на 35 786 км!",
        "Star trackers and reaction wheels enable OneWeb's 'progressive pitch' maneuver: as each satellite crosses the equator, it smoothly tilts away from the geostationary arc to prevent Ku-band interference with GEO satellites.",
        "star_tracker", "ESA eoPortal OneWeb", "https://www.eoportal.org/satellite-missions/oneweb"
      )
    ],

    // -------------------------------------------------------------------------
    // 8. GLONASS-K / GLONASS-K2 («ГЛОНАСС-К / К2») — 7 PARTS
    // -------------------------------------------------------------------------
    glonass: [
      P(1, "comms",
        "12-элементная (4+8) спиральная ФАР L-диапазона", "12-Element (4+8) L-Band Helical Navigation Array",
        "Навигация L1/L2/L3", "L-Band Nav Array",
        "12 медных спиральных излучателей в позолоченных резонаторных стаканах на прецизионной титановой плите",
        "12 copper helical elements inside gold-plated cavity cups on a precision titanium ground plane",
        [["Конфигурация", "4 внутренних + 8 внешних спиралей"], ["Сигналы", "FDMA + новые кодовые CDMA (L1/L2/L3)"], ["Покрытие", "Весь видимый диск Земли с 19 100 км"]],
        [["Geometry", "4 inner + 8 outer helical elements"], ["Signals", "Legacy FDMA + modern CDMA (L1/L2/L3)"], ["Footprint", "Full Earth disk from 19,100 km"]],
        "Узнаваемая «корона» на надирной грани каждого спутника ГЛОНАСС. Комбинация из 4 центральных и 8 периферийных спиралей формирует особую «седловидную» диаграмму направленности: сигнал к краям Земли излучается мощнее, чем строго вниз, выравнивая его уровень для навигаторов на любой широте.",
        "The signature 4+8 helical crown on every GLONASS satellite. The inner and outer rings synthesize a shaped iso-flux beam that puts extra power toward Earth's limb, equalizing navigation signal strength for receivers near the horizon.",
        "rf_navigation", "АО «РЕШЕТНЁВ» / ИАЦ КВНО", "https://glonass-iac.ru/"
      ),
      P(2, "optics",
        "Панель беспокрытийных кварцевых ретрорефлекторов (SLR)", "Uncoated Fused-Quartz Laser Retroreflectors (SLR)",
        "Лазерная дальнометрия", "Laser Calibration",
        "Массив прецизионных стеклянных уголковых призм из радиационно-стойкого плавленого кварца без металлического напыления",
        "Array of radiation-hardened uncoated fused-quartz corner-cube prisms in a titanium bezel",
        [["Точность измерения", "До нескольких миллиметров с 19 100 км!"], ["Принцип", "Полное внутреннее отражение"], ["Назначение", "Калибровка эфемерид орбиты"]],
        [["Ranging accuracy", "Millimeter precision from 19,100 km!"], ["Optics", "Total internal reflection"], ["Role", "Independent orbit calibration"]],
        "Пассивное оптическое зеркало, отражающее лазерный импульс наземных станций строго обратно к источнику — под любым углом падения. На «ГЛОНАСС-К» призмы сделаны из чистого кварца без алюминиевого напыления, что исключает термоискажения и позволяет измерять орбиту с миллиметровой точностью.",
        "Passive corner-cube optics returning ground-station laser pulses directly back to the transmitter regardless of angle. Using uncoated fused quartz prevents thermal distortion, enabling millimeter-accurate independent orbit calibration.",
        "optical_telescope", "ILRS GLONASS Retroreflector Specs", "https://ilrs.gsfc.nasa.gov/missions/satellite_missions/current_missions/glk1_general.html"
      ),
      P(3, "comms",
        "Спиральная антенна КОСПАС-САРСАТ (406 МГц MEOSAR)", "COSPAS-SARSAT 406 MHz MEOSAR Helical Antenna",
        "Поиск и спасение", "Search & Rescue",
        "Медный спиральный излучатель с золочёным рефлекторным основанием и широкополосным ретранслятором 406 МГц",
        "Copper helical element with gold-plated ground cup & 406 MHz distress repeater",
        [["Частота бедствия", "406.0–406.1 МГц (аварийные буи)"], ["Скорость локации", "Мгновенная триангуляция MEOSAR"], ["Функция", "Спасение судов, авиации и туристов"]],
        [["Distress band", "406.0–406.1 MHz emergency beacons"], ["Location speed", "Near-instant MEOSAR triangulation"], ["Role", "Global aviation, maritime & personal SAR"]],
        "Специальная аппаратура спасения жизней, впервые появившаяся на поколении «ГЛОНАСС-К». При срабатывании аварийного радиомаяка тонущего судна, упавшего самолёта или заблудившегося альпиниста спиральная антенна мгновенно ретранслирует сигнал SOS на станции спасения по всему миру.",
        "A life-saving payload introduced on GLONASS-K. Whenever a ship, aircraft, or hiker triggers a 406 MHz emergency beacon anywhere on Earth, this dedicated helical antenna relays the distress alert to rescue centers within seconds.",
        "rf_navigation", "COSPAS-SARSAT MEOSAR", "https://www.cospas-sarsat.int/"
      ),
      P(4, "structure",
        "Негерметичная платформа «Экспресс-1000К» и отсек атомных часов", "Express-1000K Bus & Atomic Clock Bay (±0.1 °C)",
        "Платформа и часы", "Bus & Atomic Clocks",
        "Негерметичный восьмигранный каркас из алюминиево-углепластиковых сотовых панелей, термостатированный отсек цезиевых/рубидиевых часов",
        "Unpressurized octagonal Al/CFRP honeycomb frame, ±0.1 °C thermostatted cesium/rubidium clock enclosure",
        [["Срок службы", "10 лет (против 7 у ГЛОНАСС-М)"], ["Стабильность часов", "~10⁻¹⁴ (погрешность ~1 нс/сутки)"], ["Термостабильность", "±0.1 °C в отсеке стандарта частоты"]],
        [["Design life", "10 years (vs 7 on GLONASS-M)"], ["Clock stability", "~10⁻¹⁴ (~1 ns/day drift)"], ["Thermal control", "±0.1 °C inside clock vault"]],
        "Революционный переход АО «РЕШЕТНЁВ» от тяжёлых герметичных цилиндров к лёгкой негерметичной платформе «Экспресс-1000К». Внутри скрыто сердце навигации — квантовые цезиевые и рубидиевые стандарты частоты в термостате точностью ±0.1 °C: ошибка часов всего в 10 наносекунд дала бы промах в 3 метра на Земле!",
        "ISS Reshetnev's leap from heavy pressurized cylinders to the lightweight unpressurized Express-1000K bus. Inside sits the heart of GNSS: rubidium and cesium atomic clocks stabilized to ±0.1 °C — because a mere 10-nanosecond timing drift causes a 3-meter position error on Earth.",
        "bus_structure", "АО «РЕШЕТНЁВ» — ГЛОНАСС-К", "https://www.iss-reshetnev.ru/"
      ),
      P(5, "thermal",
        "Сотовые радиаторы СТР и золотистая ЭВТИ", "Honeycomb Thermal Radiators & Gold MLI",
        "Термоконтроль", "Thermal Control",
        "Алюминиевые сотовые панели со встроенными аммиачными тепловыми трубами, 20-слойная металлизированная каптоновая ЭВТИ",
        "Aluminum honeycomb panels with embedded ammonia heat pipes, 20-layer aluminized Kapton MLI",
        [["Диапазон снаружи", "от −150 до +130 °C"], ["Точность СТР", "Охлаждение передатчиков и часов"], ["Конструкция", "Пассивные тепловые трубы"]],
        [["External swing", "−150 °C to +130 °C"], ["Role", "Cooling L-band transmitters & clocks"], ["Technology", "Embedded axial heat pipes"]],
        "На высоте 19 100 км спутник проводит большую часть года на ярком Солнце, но в сезоны затмений уходит в холодную тень Земли. Золотистая ЭВТИ работает как многослойный космический термос, а белые сотовые радиаторы выводят тепло мощных навигационных передатчиков.",
        "At 19,100 km altitude, the spacecraft endures intense continuous solar heating alternating with deep seasonal eclipses. Crinkled gold MLI acts as a vacuum thermos while honeycomb heat-pipe radiators reject transmitter waste heat.",
        "radiator_thermal", "АО «РЕШЕТНЁВ»", "https://www.iss-reshetnev.ru/"
      ),
      P(6, "power",
        "2 трёхсекционных крыла СБ на GaAs", "Twin 3-Panel GaAs Solar Wings",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs) с радиационно-стойким защитным стеклом (пояс Ван Аллена!)",
        "Radiation-hardened triple-junction GaAs cells with thick cerium-doped coverglass (Van Allen belt!)",
        [["Мощность", "1.6 кВт (К) / до 4.3 кВт (К2)"], ["Радиац. среда", "Внешний радиационный пояс Земли"], ["Ориентация", "Одноосевые приводы + разворот корпуса"]],
        [["Power output", "1.6 kW (K) / up to 4.3 kW (K2)"], ["Radiation zone", "Outer Van Allen electron belt"], ["Tracking", "Solar drive + yaw-steering"]],
        "Навигационные орбиты MEO (19 100 км) проходят прямо через жёсткий внешний радиационный пояс Земли. Поэтому фотоэлементы ГЛОНАСС-К/К2 оснащены утолщённым защитным кварцевым стеклом с добавкой церия, позволяющим батареям стабильно работать более 10 лет.",
        "MEO navigation orbits (19,100 km) slice directly through Earth's harsh outer Van Allen radiation belt. GLONASS-K/K2 solar cells use thickened cerium-doped coverglass to maintain high power output for over a decade.",
        "solar_wing", "АО «РЕШЕТНЁВ» — ГЛОНАСС-К2", "https://www.iss-reshetnev.ru/"
      ),
      P(7, "propulsion",
        "ДУ коррекции орбиты, RCS и оптические датчики", "Orbit-Trim Propulsion, RCS & Attitude Sensors",
        "Коррекция и датчики", "Propulsion & Sensors",
        "Гидразиновые микродвигатели коррекции и разгрузки маховиков, оптические звёздные и солнечные датчики на зенитной грани",
        "Monopropellant hydrazine trim & RCS thrusters, optical star trackers and Sun sensors on zenith deck",
        [["Орбита", "19 100 км · 3 плоскости · накл. 64.8°"], ["Задача ДУ", "Удержание фазы в плоскости"], ["Магнитометра нет!", "Только реальная навигац. начинка"]],
        [["Orbit", "19,100 km · 3 planes · 64.8° inc."], ["Propulsion role", "In-plane phase station-keeping"], ["Hardware", "Pure GNSS suite (no mag boom)"]],
        "Двигательная установка коррекции удерживает спутник строго в его расчётном слоте орбитальной плоскости, компенсируя гравитационные возмущения от Луны и Солнца, а оптические датчики и двигатели ориентации (RCS) гарантируют, что антенная решётка всегда смотрит точно в центр Земли.",
        "Hydrazine trim thrusters keep the satellite locked inside its precise orbital slot against lunar and solar gravity perturbations, while optical attitude sensors and RCS pods keep the L-band crown aimed strictly at Earth's center.",
        "chemical_engine", "ИАЦ КВНО ГЛОНАСС", "https://glonass-iac.ru/"
      )
    ],

    // -------------------------------------------------------------------------
    // 9. ARKTIKA-M («АРКТИКА-М», НПО им. Лавочкина) — 8 PARTS
    // -------------------------------------------------------------------------
    russian_eo: [
      P(1, "optics",
        "Многозональный сканер МСУ-ГС/А (10 каналов)", "MSU-GS/A 10-Channel Optical & IR Imager",
        "Метеосканер 10 кан.", "10-Ch Weather Imager",
        "Двухзеркальный оптический телескоп с двухосевым сканирующим зеркалом (РКС), 3 видимых + 7 ИК-каналов (0.5–12.5 мкм)",
        "Two-mirror scanning telescope (Russian Space Systems), 3 visible + 7 thermal-IR channels (0.5–12.5 µm)",
        [["Разрешение", "1 км (видимый) / 4 км (ИК)"], ["Периодичность", "Полный снимок Арктики каждые 15 мин"], ["Охват", "Вся северная полярная шапка"]],
        [["Resolution", "1 km (VIS) / 4 km (IR)"], ["Cadence", "Full Arctic disk every 15 min"], ["Coverage", "Entire northern polar cap"]],
        "Главный «глаз» российской арктической метеорологии. С апогея орбиты «Молния» (~39 800 км) сканер МСУ-ГС/А каждые 15 минут строит детальные многоспектральные карты облачности, циклонов, ледовых полей Севморпути и лесных пожаров в 10 спектральных диапазонах.",
        "The primary eye of Russian Arctic meteorology. From near 39,800 km Molniya apogee, MSU-GS/A scans the entire northern polar cap every 15 minutes across 10 visible and thermal-infrared bands to track cyclones, wildfires, and Northern Sea Route sea ice.",
        "optical_telescope", "WMO OSCAR — Arktika-M / MSU-GS/A", "https://space.oscar.wmo.int/instruments/view/msu_gs"
      ),
      P(2, "science",
        "Гелиогеофизический комплекс ГГАК-ВЭ", "GGAK-VE Space-Weather Sensor Suite",
        "Космическая погода", "Space Weather",
        "Спектрометры заряженных частиц (СКЛ), солнечный рентгеновский и УФ-монитор, компактный феррозондовый датчик поля",
        "Charged-particle spectrometers, solar X-ray/EUV monitors, compact fluxgate magnetic sensor",
        [["Назначение", "Прогноз магнитных бурь и радиации"], ["Высота измерений", "1 050 – 39 800 км (через пояса!)"], ["Разработчик", "ИПГ им. Фёдорова / НИИЯФ МГУ"]],
        [["Mission", "Geomagnetic storm & radiation forecast"], ["Profile", "Slices 1,050–39,800 km belts"], ["Developers", "IPG / SINP MSU"]],
        "Уникальная научная лаборатория космической погоды на борту «Арктики-М». Пролетая дважды в сутки от низкой околоземной высоты через радиационные пояса до 40 000 км, приборы ГГАК-ВЭ фиксируют потоки солнечных протонов, электронов и рентгеновские вспышки, предупреждая о геомагнитных бурях.",
        "An onboard heliogeophysical laboratory. Sweeping twice daily from 1,050 km right through Earth's radiation belts up to 39,800 km, GGAK-VE measures solar X-rays, energetic protons, and electrons to forecast polar radio blackouts and geomagnetic storms.",
        "particle_physics", "WMO OSCAR — GGAK-VE", "https://space.oscar.wmo.int/satellites/view/arktika_m_1"
      ),
      P(3, "structure",
        "Базовый 8-гранный модуль «Навигатор» (НПО им. Лавочкина)", "Octagonal 'Navigator' Base Bus (NPO Lavochkin)",
        "Платформа «Навигатор»", "Navigator Bus",
        "Восьмигранная силовая ферма из алюминиевых сотовых панелей с титановыми стрингерами, золотистая каптоновая ЭВТИ",
        "Octagonal aluminum honeycomb structural frame with titanium corner longerons, crinkled gold Kapton MLI",
        [["Унификация", "«Арктика-М», «Электро-Л», «Спектр-РГ»"], ["Стартовая масса", "~2 100 кг"], ["Срок службы", "7 лет на орбите «Молния»"]],
        [["Flight heritage", "Arktika-M, Elektro-L, Spektr-RG"], ["Launch mass", "~2,100 kg"], ["Design life", "7 years in Molniya orbit"]],
        "Универсальная российская космическая платформа нового поколения от НПО им. Лавочкина. На точно таком же восьмигранном «Навигаторе» успешно работают геостационарные метеоспутники «Электро-Л» и знаменитая рентгеновская обсерватория «Спектр-РГ» в точке Лагранжа L2!",
        "NPO Lavochkin's versatile Russian modular bus. The exact same octagonal Navigator core flies on the Elektro-L geostationary weather satellites and the famed Spektr-RG X-ray space observatory at Sun-Earth L2.",
        "bus_structure", "НПО им. С.А. Лавочкина", "https://www.laspace.ru/"
      ),
      P(4, "comms",
        "X-диапазонная парабола + антенна КОСПАС-САРСАТ", "X-Band Downlink Dish & COSPAS-SARSAT Helix",
        "Сброс данных и SOS", "X-Band & SAR",
        "Белый композитный параболический рефлектор X-диапазона (7.5–8.2 ГГц) + медная спираль ретрансляции SOS 406 МГц",
        "White composite X-band parabolic dish (7.5–8.2 GHz) + copper 406 MHz COSPAS-SARSAT distress helix",
        [["Сброс снимков", "до 15.36 Мбит/с (X-диапазон)"], ["Поиск и спасение", "Покрытие всей Арктики (406 МГц)"], ["Приём буёв", "Сбор данных с арктич. метеостанций"]],
        [["Image downlink", "up to 15.36 Mbps (X-band)"], ["Search & rescue", "Continuous Arctic 406 MHz"], ["Data collection", "Remote Arctic weather buoys"]],
        "Параболическая тарелка непрерывно передаёт свежие снимки облачности и льда в центры Росгидромета (НИЦ «Планета»), а спиральная антенна КОСПАС-САРСАТ дежурит над всем Северным морским путём, мгновенно принимая сигналы бедствия с судов и полярной авиации.",
        "The X-band dish downlinks live Arctic weather imagery to Roshydromet centers, while the 406 MHz COSPAS-SARSAT helix maintains continuous distress-beacon watch across the entire Northern Sea Route.",
        "parabolic_dish", "WMO OSCAR — Arktika-M", "https://space.oscar.wmo.int/satellites/view/arktika_m_1"
      ),
      P(5, "power",
        "2 крыла солнечных батарей (~20 м²)", "Twin 3-Panel GaAs Solar Wings (~20 m²)",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные радиационно-стойкие элементы GaAs на алюминиево-углепластиковых сотовых панелях, приводы SADA",
        "Radiation-hardened triple-junction GaAs cells on Al-CFRP honeycomb frames, SADA drives",
        [["Площадь СБ", "~20 м²"], ["Мощность", "до 2 000 Вт"], ["Ресурс", "Стойкость к проходам поясов Ван Аллена"]],
        [["Array area", "~20 m²"], ["Power output", "up to 2,000 W"], ["Endurance", "Hardened for Van Allen crossings"]],
        "Два симметричных трёхсекционных крыла вырабатывают до 2 кВт энергии. Поскольку орбита «Молния» дважды в сутки пронзает интенсивные радиационные пояса Земли, ячейки GaAs защищены специальным цериевым стеклом от радиационной деградации.",
        "Twin 3-panel GaAs wings deliver ~2 kW. Because the 12-hour Molniya orbit pierces Earth's Van Allen radiation belts twice daily, the cells are shielded with radiation-tolerant coverglass.",
        "solar_wing", "НПО им. Лавочкина — Арктика-М", "https://www.laspace.ru/"
      ),
      P(6, "thermal",
        "Пассивный криорадиатор ~80 К и радиаторы СТР", "80 K Passive Cryo-Radiator Cone & Bus Radiators",
        "Криоохлаждение 80 К", "80 K Cryocooler",
        "Конический раструб с зеркально-полированным алюминием и серебряно-тефлоновым покрытием (радиатор холодного космоса)",
        "Flared conical sun-shield with specular polished aluminum interior & silver-Teflon thermal radiator",
        [["Температура ИК-матриц", "~78–82 К (−193 °C!)"], ["Принцип", "100% пассивное излучение в космос"], ["Ресурс", "Нет движущихся частей"]],
        [["IR detector temp.", "~78–82 K (−193 °C!)"], ["Principle", "100% passive radiation to 3 K space"], ["Reliability", "Zero moving compressor parts"]],
        "Фирменная внешняя деталь «Арктики-М» и «Электро-Л» — раструб-воронка рядом со сканером МСУ-ГС/А. Чтобы тепловые ИК-датчики (до 12.5 мкм) не «слепли» от собственного тепла спутника, их нужно охладить до −193 °C. Конус экранирует их от Солнца и Земли, отдавая тепло прямо в ледяную пустоту космоса (3 К)!",
        "The unmistakable flared white cone beside the MSU-GS/A scanner. To detect faint thermal infrared radiation (up to 12.5 µm) without drowning in self-heat, detectors must stay at ~80 K (−193 °C). This passive cone blocks Sun/Earth glare while radiating heat directly into 3 K deep space.",
        "radiator_thermal", "WMO OSCAR / РКС МСУ-ГС", "https://space.oscar.wmo.int/instruments/view/msu_gs"
      ),
      P(7, "guidance",
        "Звёздные датчики БОКЗ-М (ИКИ РАН)", "BOKZ-M Star Trackers (IKI RAS)",
        "Звёздные датчики", "Star Trackers",
        "Термостабильный оптический кронштейн из титана/инвара, глубокие антибликовые бленды, ПЗС/КМОП-сенсоры ИКИ РАН",
        "Low-CTE titanium/Invar optical bench, deep stray-light baffles, IKI RAS optical star sensors",
        [["Разработчик", "ИКИ РАН (Москва)"], ["Точность", "1–3 угловые секунды"], ["Задача", "Чёткая привязка пикселей с 40 000 км"]],
        [["Developer", "IKI RAS (Moscow)"], ["Accuracy", "1–3 arcseconds"], ["Role", "Crisp pixel geo-registration from 40,000 km"]],
        "С высоты апогея 40 000 км отклонение оси спутника всего на 1 угловую минуту сдвигает снимок на Земле на 12 километров! Звёздные датчики БОКЗ-М от Института космических исследований РАН удерживают «Арктику-М» с точностью до единиц угловых секунд.",
        "From 40,000 km apogee, a mere 1-arcminute pointing jitter shifts ground pixels by 12 km. IKI RAS's BOKZ-M star trackers keep Arktika-M locked to within a few arcseconds for razor-sharp weather animations.",
        "star_tracker", "ИКИ РАН — Приборы БОКЗ", "https://iki.cosmos.ru/"
      ),
      P(8, "propulsion",
        "ДУ поддержания орбиты «Молния» и блоки RCS", "Molniya Orbit-Maintenance Propulsion & RCS",
        "Двигатели коррекции", "Molniya Propulsion",
        "Жидкостная двигательная установка на гидразине/АТ+НДМГ, титановое сопло, 4 блока микродвигателей ориентации RCS",
        "Liquid-propellant correction engine with titanium nozzle + 4 corner RCS attitude thruster quads",
        [["Орбита «Молния»", "1 050 × 39 800 км · накл. 63.4°"], ["Период", "12 часов (2 витка в сутки)"], ["Особенность 63.4°", "Апогей не дрейфует от Арктики"]],
        [["Molniya orbit", "1,050 × 39,800 km · 63.4° inc."], ["Period", "12 hours (2 orbits/day)"], ["63.4° magic angle", "Zero apogee latitude drift"]],
        "«Магическое» наклонение 63.4° обнуляет вековой уход апогея из-за сжатия Земли, однако гравитация Луны и Солнца постепенно меняет высоту перигея. Кормовая ДУ периодически корректирует орбиту, удерживая оба аппарата «Арктика-М» в идеальном противофазном дежурстве над Северным полюсом.",
        "The 'critical inclination' of 63.4° freezes the apogee over the Arctic against Earth's oblateness, while periodic burns from this aft propulsion unit counter lunar/solar perturbations so two Arktika-M satellites alternate seamlessly over the pole.",
        "chemical_engine", "НПО им. Лавочкина", "https://www.laspace.ru/"
      )
    ],

    // -------------------------------------------------------------------------
    // 10. METEOR-M No.2 («МЕТЕОР-М №2», ВНИИЭМ) — 8 PARTS
    // -------------------------------------------------------------------------
    meteor_m: [
      P(1, "optics",
        "Вращающийся конический радиометр МТВЗА-ГЯ (Ø 65 см)", "MTVZA-GYa 65 cm Conical Microwave Radiometer",
        "СВЧ-радиометр 65 см", "Microwave Imager",
        "Офсетный параболический рефлектор Ø 65 см из углепластика, прецизионный узел вращения (25 об/мин), 29 СВЧ-каналов",
        "65 cm offset CFRP parabolic reflector, 25 rpm rotary scan drum, multi-band corrugated microwave horns",
        [["Каналы", "29 (10.6 – 183.3 ГГц)"], ["Угол сканирования", "Конический 53.3° · полоса 1 500 км"], ["Измеряет", "Влажность, ветер океана, лёд сквозь тучи"]],
        [["Channels", "29 frequencies (10.6–183.3 GHz)"], ["Scan geometry", "53.3° conical · 1,500 km swath"], ["Measures", "Humidity, ocean winds, ice thru clouds"]],
        "Самый заметный прибор «Метеора-М №2» — вращающаяся 65-сантиметровая «тарелка» на носу! Она улавливает естественное тепловое микроволновое излучение молекул кислорода и водяного пара, позволяя метеорологам восстанавливать 3D-профиль температуры и влажности атмосферы даже под сплошной облачностью.",
        "Meteor-M's most recognizable instrument: a continuously rotating 65 cm offset microwave reflector. Sensing natural O₂ and H₂O thermal microwave emissions across 29 channels, it measures atmospheric temperature/humidity profiles, sea-surface winds, and Arctic ice straight through clouds.",
        "radiometer_mw", "WMO OSCAR — MTVZA-GYa", "https://space.oscar.wmo.int/instruments/view/mtvza_gy"
      ),
      P(2, "optics",
        "Оптический сканер МСУ-МР (6 каналов, полоса 2 800 км)", "MSU-MR 6-Channel Optical Scanner (2,800 km Swath)",
        "Сканер облачности", "Wide-Swath Imager",
        "Качающееся оптическое зеркало, просветлённая кварцевая оптика, 3 видимых + 3 инфракрасных канала (0.5–12.5 мкм)",
        "Cross-track scan mirror, coated optics, 3 visible + 3 thermal-IR detectors (0.5–12.5 µm)",
        [["Полоса захвата", "2 800 км (глобальный обзор/сутки)"], ["Разрешение", "1 км в надире"], ["Применение", "Карты облаков, снега, пожаров"]],
        [["Swath width", "2,800 km (daily global cover)"], ["Resolution", "1 km at nadir"], ["Uses", "Cloud, snow, wildfire & SST maps"]],
        "Рабочая лошадка спутниковой метеорологии (российский аналог американского AVHRR/VIIRS). Сверхширокая полоса обзора 2 800 км позволяет одному «Метеору-М» полностью отснять всю поверхность Земли за сутки; именно его снимки в прямом эфире принимают радиолюбители по всему миру на 137 МГц!",
        "The workhorse global imager of Russian weather forecasting (comparable to AVHRR). Its 2,800 km swath maps the entire globe daily, and its live imagery is famously received directly by amateur stations worldwide on 137 MHz LRPT!",
        "optical_telescope", "WMO OSCAR — MSU-MR", "https://space.oscar.wmo.int/instruments/view/msu_mr"
      ),
      P(3, "science",
        "Инфракрасный фурье-спектрометр ИКФС-2", "IKFS-2 Infrared Fourier Spectrometer",
        "ИК-зондировщик", "IR Sounder",
        "Интерферометр Майкельсона с германиевым светоделителем, пассивный радиатор охлаждения ИК-детектора",
        "Michelson interferometer with germanium beamsplitter, passive space-facing IR cooler plate",
        [["Спектр", "5–15 мкм (> 2 000 каналов!)"], ["Спектр. разрешение", "0.5 см⁻¹"], ["Задача", "Парниковые газы (CO₂, CH₄, O₃) и T(h)"]],
        [["Spectrum", "5–15 µm (> 2,000 channels!)"], ["Spectral res.", "0.5 cm⁻¹"], ["Measures", "Temp. profiles, CO₂, CH₄ & ozone"]],
        "Сверхточный инфракрасный «термометр и газоанализатор» атмосферы, созданный в Центре Келдыша. Разлагая тепловое излучение Земли более чем на 2 000 тончайших спектральных линий, ИКФС-2 с точностью лучше 1 °C измеряет вертикальные слои температуры, озон и парниковые газы для численных прогнозов погоды.",
        "A high-precision Michelson Fourier spectrometer built by Keldysh Research Center. Splitting Earth's thermal spectrum into >2,000 narrow channels, IKFS-2 profiles vertical temperature (<1 K accuracy), ozone, methane, and CO₂ for numerical weather models.",
        "optical_telescope", "WMO OSCAR — IKFS-2", "https://space.oscar.wmo.int/instruments/view/ikfs_2"
      ),
      P(4, "optics",
        "Боковой радиолокатор «Северянин-М» (X-диапазон)", "Severyanin-M Side-Looking X-Band Radar (BRLK)",
        "Ледовый радар SAR", "Ice-Mapping Radar",
        "Удлинённая щелевая волноводная фазированная антенна X-диапазона (9.6 ГГц), закреплённая под углом ~35° к надиру",
        "Elongated X-band (9.6 GHz) slotted-waveguide SAR antenna plank tilted ~35° off-nadir",
        [["Частота", "9.6 ГГц (X-диапазон)"], ["Полоса обзора", "450–600 км (разр. 500–1000 м)"], ["Суперсила", "Видит ледовую обстановку полярной ночью!"]],
        [["Frequency", "9.6 GHz (X-band)"], ["Swath width", "450–600 km (500–1000 m res.)"], ["Superpower", "Maps Arctic sea ice in polar night!"]],
        "Длинная плоская «лыжа» вдоль борта «Метеора-М» — бортовой радиолокатор бокового обзора. Полярной зимой над Арктикой месяцами царит полная темнота и плотная облачность, но радар «Северянин-М» сам подсвечивает океан радиоволнами, позволяя ледоколам прокладывать безопасные маршруты во льдах.",
        "The elongated plank along Meteor-M's flank is an active side-looking X-band radar. During months-long Arctic polar night and thick cloud decks, Severyanin-M actively illuminates the ocean so nuclear icebreakers can chart safe paths through pack ice.",
        "sar_radar", "WMO OSCAR — Severyanin-M", "https://space.oscar.wmo.int/instruments/view/severyanin_m"
      ),
      P(5, "structure",
        "Корпус «Ресурс-УКП» (ВНИИЭМ) + ЭВТИ и радиаторы", "Resurs-UKP Modular Bus (VNIIEM) + MLI & Radiators",
        "Корпус «Ресурс-УКП»", "Resurs-UKP Bus",
        "Призматический силовой корпус из алюминиевых сплавов с титановыми рёбрами, золотистая ЭВТИ, жалюзийные радиаторы",
        "Prismatic aluminum modular bus with titanium longerons, gold Kapton MLI & white louver radiators",
        [["Производитель", "Корпорация «ВНИИЭМ» (Москва)"], ["Масса аппарата", "~2 750 кг"], ["Орбита", "ССО 820–832 км · накл. 98.8°"]],
        [["Manufacturer", "VNIIEM Corporation (Moscow)"], ["Spacecraft mass", "~2,750 kg"], ["Orbit", "SSO 820–832 km · 98.8° inc."]],
        "Проверенная модульная платформа ВНИИЭМ для тяжёлых полярных спутников. Солнечно-синхронная орбита (~830 км, наклонение 98.8°) гарантирует, что спутник пролетает над каждым районом планеты в одно и то же местное солнечное время для корректного сравнения суточных прогнозов.",
        "VNIIEM's proven modular polar spacecraft bus. Its 830 km sun-synchronous orbit (98.8° inclination) ensures consistent local solar lighting on every pass for reliable day-to-day meteorological trend analysis.",
        "bus_structure", "WMO OSCAR — Meteor-M N2-3 / N2-4", "https://space.oscar.wmo.int/satellites/view/meteor_m_n2_4"
      ),
      P(6, "power",
        "2 трёхсекционных крыла СБ (~2 000 Вт)", "Twin 3-Panel GaAs Solar Wings (~2,000 W)",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлектрические панели GaAs на жёсткой углепластиковой раме, приводы слежения за Солнцем",
        "Triple-junction GaAs solar cells on rigid CFRP frames with motorized solar-tracking drives",
        [["Мощность", "~2 000 Вт (среднесуточная)"], ["АКБ", "Литий-ионная батарея на тень"], ["Освещённость ССО", "Утренне-вечерняя орбита"]],
        [["Power output", "~2,000 W average"], ["Storage", "Li-Ion battery for eclipse"], ["SSO lighting", "Consistent sun-angle orbit"]],
        "Два крупных крыла солнечных батарей питают сразу все энергоёмкие приборы «Метеора-М»: активный радиолокатор «Северянин-М», привод вращения МТВЗА-ГЯ и высокоскоростные передатчики сброса данных.",
        "Twin 3-panel GaAs wings deliver ~2 kW to run Meteor-M's power-hungry active radar, rotating microwave radiometer drive, and continuous multi-band data transmitters simultaneously.",
        "solar_wing", "ВНИИЭМ — Метеор-М №2", "https://www.vniiem.ru/"
      ),
      P(7, "comms",
        "Радиокомплекс LRPT/HRPT/X-band + КОСПАС-САРСАТ", "LRPT/HRPT/X-Band Radio & COSPAS-SARSAT",
        "Передача снимков", "Weather Broadcast",
        "Четырёхзаходная спираль LRPT (137 МГц), формованный рупор HRPT (1.7 ГГц) / X-band (8.2 ГГц), спираль 406 МГц",
        "137 MHz LRPT quadrifilar helix, 1.7 GHz HRPT / 8.2 GHz X-band antennas & 406 MHz SAR helix",
        [["Открытый эфир LRPT", "137.1 / 137.9 МГц (цифровой QPSK)"], ["Поток HRPT / X", "0.665 / 15.36 Мбит/с"], ["Ретрансляция SOS", "Аппаратура РК-СМ-МКА 406 МГц"]],
        [["Open LRPT broadcast", "137.1 / 137.9 MHz (digital QPSK)"], ["HRPT / X-band", "0.665 / 15.36 Mbps"], ["Distress relay", "406 MHz COSPAS-SARSAT"]],
        "«Метеор-М №2-3/2-4» любимы радиолюбителями и школьными кружками по всей планете: его открытый цифровой передатчик LRPT на 137 МГц позволяет принимать цветные снимки погоды в реальном времени даже на простую V-образную антенну и дешёвый USB-приёмник SDR!",
        "Beloved by students and radio amateurs worldwide: Meteor-M's open digital 137 MHz LRPT broadcast lets anyone capture live crisp weather imagery directly from space using a simple dipole antenna and a $30 SDR dongle!",
        "rf_navigation", "WMO OSCAR — Meteor-M N2-4", "https://space.oscar.wmo.int/satellites/view/meteor_m_n2_4"
      ),
      P(8, "science",
        "Гелиогеофизический блок ГГАК-М и датчики ориентации", "GGAK-M Space-Weather Suite & Attitude Sensors",
        "Радиация и датчики", "Space Weather & GNC",
        "Детекторы электронов и протонов авроральных зон (МСГИ-МКА, СКЛ-М), звёздные датчики, блоки RCS",
        "Auroral electron/proton spectrometers (MSGI-MKA, SKL-M), star trackers & RCS pods",
        [["Зона измерений", "Полярные шапки и авроральные овалы"], ["Ориентация", "Трёхосная по звёздам (точн. < 5')"], ["АИС", "Доп. приёмник судов на 2-3/2-4"]],
        [["Target zone", "Polar caps & auroral ovals"], ["Attitude", "3-axis star-tracker stabilization"], ["Bonus payload", "Maritime AIS receiver on 2-3/2-4"]],
        "Пролетая над обоими магнитными полюсами каждые 101 минуту, датчики ГГАК-М измеряют высыпания заряженных частиц, вызывающих полярные сияния и сбои КВ-радиосвязи, а звёздные датчики обеспечивают сверхточную геопривязку метеокарт.",
        "Crossing both magnetic poles every 101 minutes, GGAK-M samples auroral particle precipitation driving geomagnetic storms and HF radio blackouts, while star trackers ensure exact pixel geolocation.",
        "particle_physics", "WMO OSCAR — GGAK-M", "https://space.oscar.wmo.int/satellites/view/meteor_m_n2_4"
      )
    ],

    // -------------------------------------------------------------------------
    // 11. HEAVY GEO TELECOM («ЭКСПРЕСС-АМУ» / «ЯМАЛ-601») — 8 PARTS
    // -------------------------------------------------------------------------
    geo_comms: [
      P(1, "comms",
        "2 боковых контурных рефлектора C- и Ku-диапазона", "Twin Side Contoured C/Ku-Band Reflectors",
        "Контурные зеркала", "Contoured Dishes",
        "Углепластиковые (CFRP) рефлекторы со сложным рельефом поверхности и золочёным сетчатым/радиоотражающим слоем",
        "Shaped-surface CFRP composite reflectors with gold mesh / vapor-deposited reflective RF skin",
        [["Диаметр зеркал", "2.0 – 3.2 м (раскладные)"], ["Рельеф зеркала", "Точность < 0.2 мм (повторяет карту!)"], ["Усиление", "До 42 дБи на зону вещания"]],
        [["Dish diameter", "2.0 – 3.2 m (deployable)"], ["Surface profile", "Shaped to match country borders!"], ["Gain", "Up to 42 dBi over target region"]],
        "Эти огромные боковые тарелки — не идеальные параболоиды! Инженеры специально «мнут» их поверхность на доли миллиметра на станках с ЧПУ, чтобы с высоты 35 786 км радиолуч точно повторял географические контуры России или Европы, не тратя энергию на пустые океаны.",
        "These huge side reflectors are NOT simple parabolas: their surfaces are sculpted with sub-millimeter undulations so that from 35,786 km, the radio footprint hugs actual continental borders instead of wasting power over empty ocean.",
        "parabolic_dish", "Thales Alenia Space / АО «РЕШЕТНЁВ»", "https://www.iss-reshetnev.ru/"
      ),
      P(2, "comms",
        "Надирная башня облучателей и 32-лучевой Ka-блок", "Nadir Feed-Horn Tower & 32-Beam Ka Payload",
        "Облучатели и Ka-блок", "Feed Tower & Ka",
        "Прецизионные токарные рупоры из меди и алюминия с серебрением, волноводные мультиплексоры, спотовая Ka-тарелка",
        "CNC-machined silver-plated copper/aluminum corrugated feed horns, waveguide multiplexers, Ka spot dish",
        [["Число лучей Ka", "32 узких луча (Ямал-601: 30 Гбит/с)"], ["Диапазоны", "C (4/6 ГГц), Ku (11/14), Ka (20/30)"], ["Число транспондеров", "до 50–70 эквивалентных"]],
        [["Ka spot beams", "32 beams (Yamal-601: 30 Gbps)"], ["Bands", "C (4/6), Ku (11/14), Ka (20/30 GHz)"], ["Transponders", "up to 50–70 equivalent"]],
        "«Сердце радиочастотной начинки» геостационарного гиганта. Кластеры гофрированных рупорных облучателей подсвечивают боковые рефлекторы, а отдельная высокоточная Ka-антенна формирует десятки узких высокоскоростных лучей для спутникового интернета в отдалённых регионах.",
        "The RF distribution core of a heavy GEO satellite. Clustered corrugated feed horns illuminate the contoured side dishes while a dedicated Ka-band sub-system projects dozens of narrow high-throughput broadband spot beams.",
        "parabolic_dish", "Газпром космические системы — Ямал-601", "https://www.gascom.ru/"
      ),
      P(3, "power",
        "2 четырёхсекционных крыла СБ (8–15 кВт)", "Twin 4-Panel High-Power Solar Wings (8–15 kW)",
        "Сверхмощные СБ", "15 kW Solar Wings",
        "Трёхкаскадные ячейки GaAs высокого КПД (~30%), углепластиковые сотовые панели с алюминиевым заполнителем, SADA",
        "High-efficiency triple-junction GaAs cells (~30%), CFRP/Al honeycomb panels, high-current SADA slip rings",
        [["Размах крыльев", "30 – 45 м"], ["Выходная мощность", "8 – 15 кВт (на конец 15-лет. срока!)"], ["Шина питания", "100 В постоянного тока"]],
        [["Total wing span", "30 – 45 m"], ["Power output", "8 – 15 kW (end-of-life @ 15 yrs!)"], ["Power bus", "100 V regulated DC"]],
        "Массивные 4-секционные крылья по оси Север–Юг вращаются ровно на один оборот в сутки, непрерывно отслеживая Солнце. Они питают десятки мощных ламп бегущей волны (ЛБВ), чтобы телесигнал с дистанции 36 000 км уверенно принимался на бытовую 60-см тарелку на балконе.",
        "Massive 4-panel North–South solar wings rotate once per day to track the Sun, feeding 8–15 kW into dozens of traveling-wave tube amplifiers (TWTAs) so broadcasts from 36,000 km reach 60 cm home satellite dishes.",
        "solar_wing", "АО «РЕШЕТНЁВ» — Экспресс-АМУ", "https://www.iss-reshetnev.ru/"
      ),
      P(4, "propulsion",
        "Стационарные плазменные двигатели СПД-100 (ОКБ «Факел»)", "SPT-100 Stationary Plasma Thrusters (OKB Fakel)",
        "Плазменные СПД-100", "SPT-100 Thrusters",
        "Керамический канал BN-SiO₂, магнитная система, ксеноновый катод-нейтрализатор (калининградское ОКБ «Факел»)",
        "BN-SiO₂ ceramic discharge channel, magnetic circuit, xenon hollow cathode (OKB Fakel, Kaliningrad)",
        [["Тяга / Мощность", "83 мН / 1 350 Вт"], ["Удельный импульс", "1 600 с (ресурс > 9 000 ч!)"], ["Задача", "Удержание точки стояния 15 лет"]],
        [["Thrust / Power", "83 mN / 1,350 W"], ["Specific impulse", "1,600 s (> 9,000 h lifetime!)"], ["Role", "15-year N–S station-keeping"]],
        "Легендарные российские плазменные двигатели СПД-100, ставшие мировым стандартом для геостационарных спутников связи (включая европейские Spacebus и американские Maxar). За 15 лет удержания спутника в окне ±0.05° они экономят до 1 тонны топлива по сравнению с химическими двигателями!",
        "World-famous Russian stationary plasma thrusters flown on hundreds of Russian, European, and US GEO telecom satellites. Keeping the satellite inside its ±0.05° orbital box for 15 years, SPT-100 thrusters save up to a full metric ton of propellant.",
        "hall_thruster", "ОКБ «Факел» — СПД-100В", "https://fakel-russia.com/"
      ),
      P(5, "propulsion",
        "Химический апогейный двигатель S400 (420 Н)", "S400 Chemical Bi-Propellant Apogee Engine (420 N)",
        "Апогейный двигатель", "Apogee Kick Engine",
        "Камера сгорания из платино-иридиевого сплава (Pt-Ir) или карбида кремния, топливо — монометилгидразин (ММГ) + тетраоксид азота (АТ)",
        "Platinum-iridium (Pt-Ir) or C-SiC combustion chamber, MMH + N₂O₄ hypergolic bi-propellants",
        [["Тяга", "400 – 425 Н"], ["Удельный импульс", "321 с"], ["Задача", "Довыведение с ГПО на круговую ГСО"]],
        [["Thrust", "400 – 425 N"], ["Specific impulse", "321 s"], ["Role", "GTO → circular GEO insertion"]],
        "Мощный жидкостный ракетный двигатель на верхней грани. Ракета-носитель обычно выводит тяжёлый спутник на вытянутую геопереходную орбиту (ГПО), после чего апогейный двигатель за 3–5 длительных включений «округляет» орбиту на высоте 35 786 км и убирает наклонение к экватору.",
        "A high-thrust liquid rocket engine used right after launch: after the rocket drops the satellite in an elliptical Geostationary Transfer Orbit (GTO), 3–5 long burns circularize the orbit at 35,786 km and zero out its inclination.",
        "chemical_engine", "ArianeGroup S400 Datasheet", "https://www.ariane.group/"
      ),
      P(6, "thermal",
        "Зеркальные радиаторы OSR (Северная и Южная стены)", "Optical Solar Reflector (OSR) Radiators (N/S)",
        "Зеркальные радиаторы", "OSR Radiators",
        "Тысячи кварцевых зеркальных плиток с тыльным серебрением (OSR) поверх сотовых панелей с замкнутыми тепловыми трубами",
        "Thousands of second-surface silvered quartz mirror tiles (OSR) bonded over heat-pipe honeycomb walls",
        [["Поглощение Солнца", "α < 0.08 (отражают 92% света!)"], ["Излучение ИК", "ε > 0.80 (сброс тепла)"], ["Размещение", "На теневых стенах Север / Юг"]],
        [["Solar absorptance", "α < 0.08 (reflects 92% sunlight!)"], ["IR emissivity", "ε > 0.80 (efficient cooling)"], ["Placement", "North & South anti-Sun walls"]],
        "Северная и южная стенки геостационарного спутника почти никогда не получают прямых перпендикулярных лучей Солнца. Их облицовывают сотнями кварцевых зеркал OSR: они отражают видимый солнечный свет, но свободно излучают наружу до 10 кВт инфракрасного тепла от усилителей связи.",
        "A GEO satellite's North and South walls receive only grazing sunlight year-round. Tiled with second-surface silvered quartz mirrors (OSR), they reflect 92% of sunlight while freely radiating up to 10 kW of transponder waste heat as infrared.",
        "radiator_thermal", "ESA Thermal Control Handbook", "https://www.esa.int/"
      ),
      P(7, "structure",
        "Корпус Spacebus 4000C4 / Экспресс-1000Н в ЭВТИ", "Spacebus 4000C4 / Express-1000N Bus in MLI",
        "Несущий корпус ГСО", "GEO Bus Core",
        "Центральная силовая углепластиковая труба (Ø 1.2 м), сотовые алюминиевые переборки, 25-слойная золотая каптоновая ЭВТИ",
        "Central 1.2 m CFRP thrust cylinder, aluminum honeycomb shear decks, 25-layer crinkled gold Kapton MLI",
        [["Стартовая масса", "3 400 – 5 900 кг (до половины — топливо)"], ["Ресурс орбиты", "15+ лет непрерывной работы"], ["Утилизация", "Увод на орбиту захоронения (+300 км)"]],
        [["Launch mass", "3,400–5,900 kg (~50% propellant)"], ["Service life", "15+ years continuous"], ["End of life", "Boosted +300 km to graveyard orbit"]],
        "Монументальный кубический корпус размером с микроавтобус. Внутри центральной углепластиковой силовой трубы скрыты титановые баки топлива, а по периметру смонтированы десятки СВЧ-усилителей, укрытых золотистой каптоновой термоизоляцией.",
        "A bus-sized cubic chassis built around a central carbon-fiber thrust tube holding titanium propellant tanks, surrounded by dozens of high-power RF amplifiers wrapped in multi-layer gold Kapton blankets.",
        "bus_structure", "Thales Alenia / АО «РЕШЕТНЁВ»", "https://www.iss-reshetnev.ru/"
      ),
      P(8, "guidance",
        "Датчики горизонта Земли, звёздные датчики и RCS", "Earth Horizon Sensors, Star Trackers & RCS",
        "Ориентация на ГСО", "Horizon & RCS",
        "Инфракрасные датчики края атмосферы Земли (14–16 мкм CO₂), оптические звёздные датчики, 4 блока 10-Н двигателей RCS",
        "14–16 µm CO₂ infrared Earth-horizon sensors, star trackers & 4 corner 10 N RCS thruster quads",
        [["Точность наведения", "< 0.05° (30 км пятно с 36 000 км)"], ["ИК-горизонт", "Работает днём, ночью и в затмениях"], ["Стабилизация", "Маховики + импульсы RCS"]],
        [["Pointing accuracy", "< 0.05° from 36,000 km"], ["IR horizon lock", "Works day, night & eclipse"], ["Control", "Reaction wheels + 10 N RCS"]],
        "Инфракрасные датчики горизонта видят равномерно светящуюся полосу углекислого газа земной атмосферы (15 мкм) одинаково чётко днём и ночью, гарантируя, что лучи телевещания десятилетиями не сместятся ни на долю градуса.",
        "Infrared Earth sensors track the uniform 15 µm glow of Earth's atmospheric CO₂ layer day and night, working with star trackers and reaction wheels so TV and internet beams never drift by even 0.05°.",
        "star_tracker", "ESA GNC Reference", "https://www.esa.int/"
      )
    ],

    // -------------------------------------------------------------------------
    // 12. PLANET SUPERDOVE 3U CUBESAT (FLOCK) — 7 PARTS
    // -------------------------------------------------------------------------
    cubesat: [
      P(1, "optics",
        "Телескоп PSBlue (47 Мп, 8 спектральных каналов)", "PSBlue 8-Band 47 MP Telescope",
        "Телескоп 8 каналов", "8-Band Telescope",
        "Компактный телескоп Максутова–Кассегрена (Ø ~90 мм), углепластиковый тубус нулевого теплового расширения, 47 Мп КМОП с 8-полосным фильтром",
        "~90 mm Maksutov-Cassegrain optics, zero-CTE CFRP tube, 47 MP CMOS sensor with 8-band stripe filter",
        [["Разрешение", "~3.0 – 3.7 м/пиксель с 500 км"], ["Спектр (8 каналов)", "Coastal Blue → Red Edge → NIR"], ["Объём съёмки", "Вся суша Земли КАЖДЫЙ день!"]],
        [["Ground resolution", "~3.0–3.7 m/px from 500 km"], ["8 spectral bands", "Coastal Blue → Red Edge → NIR"], ["Daily scan", "Earth's entire landmass DAILY!"]],
        "Инженерное чудо миниатюризации: 2/3 объёма спутника размером с буханку хлеба занимает точный зеркально-линзовый телескоп. Восемь спектральных полос (включая «красный край» хлорофилла Red Edge) совместимы с европейским гигантом Sentinel-2 и позволяют ежедневно отслеживать урожаи, вырубки лесов и паводки.",
        "A triumph of optical miniaturization: two-thirds of this loaf-of-bread spacecraft is a precision Maksutov-Cassegrain telescope. Its 8 spectral bands (intercalibrated with ESA's Sentinel-2) monitor global crops, deforestation, and disasters every single day.",
        "optical_telescope", "Planet Labs SuperDove Spec", "https://docs.planet.com/data/imagery/planetscope/"
      ),
      P(2, "structure",
        "Рельсовый каркас 3U CubeSat (10×10×30 см, P-POD)", "3U CubeSat P-POD Rail Chassis (10×10×30 cm)",
        "Стандарт 3U CubeSat", "3U Rail Frame",
        "Твёрдо-анодированный алюминиевый сплав 7075-T6, 4 прецизионных рельса скольжения стандарта Cal Poly CubeSat / P-POD",
        "Hard-anodized 7075-T6 aluminum frame with 4 precision Cal Poly CubeSat P-POD launch rails",
        [["Габариты (слож.)", "10 × 10 × 30 см (ровно 3U)"], ["Масса SuperDove", "~5.8 кг"], ["Запуск", "Пружинный контейнер-пусковая"]],
        [["Stowed size", "10 × 10 × 30 cm (exact 3U)"], ["SuperDove mass", "~5.8 kg"], ["Deployment", "Spring-loaded P-POD canister"]],
        "Открытый университетский стандарт 1999 года (1U = куб 10×10×10 см), удешевивший космос в сотни раз. Четыре идеально гладких угловых рельса позволяют выталкивать спутник из универсального пружинного контейнера на любой ракете мира — как попутный груз.",
        "The open 1999 CubeSat standard (1U = 10×10×10 cm) that democratized space. Four precision corner rails slide smoothly out of standardized spring-loaded launch canisters as low-cost rideshare payloads on virtually any rocket.",
        "bus_structure", "Cal Poly CubeSat Spec / Planet", "https://www.cubesat.org/"
      ),
      P(3, "power",
        "Раскладные крылья GaAs «Голубь» (Dove Wings)", "Planet Dove Deployable GaAs Solar Wings",
        "Крылья «Голубь»", "Dove Solar Wings",
        "Трёхкаскадные фотоэлементы GaAs на тонких печатных платах/углепластике, пружинные петли с пережиганием нихромовой нити",
        "Triple-junction GaAs solar cells on thin PCB/CFRP wings, spring hinges released by burn-wire latches",
        [["Конфигурация", "Раскладка «веером» после отделения"], ["Мощность", "~25 – 35 Вт"], ["Фишка дизайна", "Узнаваемый силуэт стаи Flock"]],
        [["Deployment", "Spring-loaded fan/butterfly spread"], ["Power output", "~25–35 W"], ["Identity", "Signature Planet Flock silhouette"]],
        "В контейнере крылья плотно прижаты к бокам корпуса 10×10 см. Через несколько минут после отделения от ракеты бортовой компьютер пережигает тонкую нейлоновую нить, и пружины распахивают солнечные крылья, придавая крошечному спутнику облик летящего голубя (Dove).",
        "Folded flush against the 10×10 cm body during launch, burn-wire latches melt moments after ejection so spring hinges snap open the iconic multi-petal wings — giving the 'Dove' fleet its name and signature silhouette.",
        "solar_wing", "ESA eoPortal PlanetScope", "https://www.eoportal.org/satellite-missions/planetscope"
      ),
      P(4, "comms",
        "Откидная X-диапазонная патч-антенна (>1 Гбит/с, DVB-S2)", "Deployable High-Speed X-Band Patch Flap (>1 Gbps)",
        "Сброс X-band >1 Гбит/с", "1 Gbps X-Band Flap",
        "Плоская фазированная микрополосковая антенна X-диапазона (8.0–8.4 ГГц) на откидном шарнире с медными печатными излучателями",
        "Hinged deployable X-band (8.0–8.4 GHz) copper microstrip patch array flap",
        [["Скорость сброса", "до 1.6 Гбит/с (протокол DVB-S2)"], ["Объём", "Сотни ТБ снимков с флота/неделю"], ["Конструкция", "Откидная пластина (без тяжёлой тарелки)"]],
        [["Downlink rate", "up to 1.6 Gbps (DVB-S2)"], ["Fleet volume", "Hundreds of TB/week"], ["Design", "Flat hinged patch (zero bulky dish)"]],
        "Уникальная откидная «заслонка» на нижней грани SuperDove! Чтобы 6-килограммовый спутник успевал за 8 минут пролёта над наземной станцией сбросить гигабайты 47-мегапиксельных фотографий, Planet разработала плоский X-диапазонный передатчик со скоростью свыше 1 Гбит/с — быстрее большинства домашних кабелей.",
        "SuperDove's signature hinged nadir flap! To dump gigabytes of 47-MP imagery during an 8-minute ground pass, Planet engineered a flat X-band microstrip transmitter hitting >1 Gbps (DVB-S2) from a 5.8 kg nanosatellite.",
        "phased_array", "Planet Labs X-Band Radio", "https://www.eoportal.org/satellite-missions/planetscope"
      ),
      P(5, "guidance",
        "Звёздный датчик и блок ADCS (микромаховики и магниторкеры)", "Star Tracker & Miniature ADCS (RWA + Magnetorquers)",
        "Наведение телескопа", "Star Tracker & ADCS",
        "Миниатюрная оптическая камера звёздного датчика, 3 микромаховика, встроенные в стенки медные катушки-магниторкеры",
        "Miniaturized baffled star tracker, 3 micro-reaction wheels, PCB-embedded copper magnetorquer coils",
        [["Точность стабилизации", "Доли градуса без расхода топлива"], ["Сведение в строй", "Дифференциальное торможение крыльями!"], ["Масса ADCS", "< 0.6 кг"]],
        [["Pointing stability", "Sub-degree without propellant"], ["Phasing trick", "Differential atmospheric drag!"], ["ADCS mass", "< 0.6 kg"]],
        "У SuperDove вообще нет двигателей и топлива! Маховики и звёздный датчик точно наводят телескоп на Землю, а чтобы равномерно распределить ~200 спутников по всей орбите «цепочкой», они поворачивают солнечные крылья «поперёк» или «вдоль» остаточной атмосферы, используя её как невидимый парус-тормоз.",
        "SuperDove carries ZERO rocket fuel! Star trackers and micro-reaction wheels aim the telescope, while the fleet spaces itself evenly around Earth purely by rotating its solar wings into or out of tenuous upper-air drag like orbital sails.",
        "star_tracker", "Planet Differential Drag", "https://www.eoportal.org/satellite-missions/planetscope"
      ),
      P(6, "guidance",
        "Керамическая GPS-антенна орбитальной привязки", "Zenith Ceramic GPS Patch Antenna",
        "GPS-привязка", "GPS Patch",
        "Диэлектрическая керамическая патч-антенна L1/L2 в титановом фланце на зенитной грани (+Y)",
        "High-dielectric ceramic L1/L2 patch antenna in a titanium bezel on zenith face (+Y)",
        [["Функция", "Координаты и точное время снимка"], ["Точность орбиты", "< 2 м (в реальном времени)"], ["Ориентация", "Смотрит вверх, к спутникам GPS"]],
        [["Function", "Precision orbit & timestamping"], ["Position accuracy", "< 2 m real-time"], ["Orientation", "Zenith-facing toward MEO GNSS"]],
        "Смотрящая в открытый космос компактная керамическая антенна принимает сигналы высокоорбитальных спутников GPS (20 200 км), позволяя точно привязать каждый кадр телескопа PSBlue к географическим координатам и времени с точностью до миллисекунды.",
        "Pointing upward toward MEO GPS satellites at 20,200 km, this compact ceramic patch locks the CubeSat's exact position and millisecond timestamp onto every captured image frame.",
        "rf_navigation", "ESA eoPortal PlanetScope", "https://www.eoportal.org/satellite-missions/planetscope"
      ),
      P(7, "comms",
        "Служебная антенна S/UHF TT&C", "S-Band / UHF TT&C Telemetry Antenna",
        "Команды TT&C", "TT&C Radio",
        "Медная микрополосковая патч-антенна S-диапазона и тонкая пружинная штыревая антенна UHF",
        "Copper S-band microstrip patch and low-profile spring-steel UHF telemetry stub",
        [["Назначение", "Загрузка расписания съёмки и телеметрия"], ["Полоса", "UHF (400 МГц) / S-band (2.2 ГГц)"], ["Запас надёжности", "Связь сразу после выброса из P-POD"]],
        [["Role", "Imaging tasking & health telemetry"], ["Bands", "UHF (~400 MHz) / S-band (2.2 GHz)"], ["Reliability", "Immediate beacon after ejection"]],
        "Двухсторонняя командная радиолиния, через которую операторы загружают на спутник список координат для фотосъёмки и обновляют бортовую прошивку Linux прямо в космосе.",
        "Command and telemetry radio used to uplink daily imaging targets, monitor battery health, and push over-the-air Linux software updates to the orbiting spacecraft.",
        "rf_navigation", "Planet Labs Operations", "https://www.eoportal.org/satellite-missions/planetscope"
      )
    ],

    // -------------------------------------------------------------------------
    // 13. 3U/6U CUBESAT AIS / WEATHER (SPIRE LEMUR / СИТРО-АИС) — 6 PARTS
    // -------------------------------------------------------------------------
    cubesat_ais: [
      P(1, "science",
        "Антенна радиозатменного зондирования GNSS-RO (STRATOS)", "GNSS-RO Limb-Sounding Antenna (STRATOS)",
        "Метеозондирование", "Weather GNSS-RO",
        "Высоконаправленная спирально-патчевая решётка L-диапазона (GPS/ГЛОНАСС/Galileo/BeiDou) с малошумящим усилителем",
        "High-gain dual-polarization L-band helical & patch array tuned to GPS/GLONASS/Galileo/BeiDou",
        [["Принцип", "Преломление радиосигнала в атмосфере"], ["Данные", "Температура, давление, влажность 0–60 км"], ["Профилей/сутки", "> 20 000 профилей с флота Spire!"]],
        [["Principle", "Radio refraction through Earth's limb"], ["Data", "Temp., pressure & humidity 0–60 km"], ["Fleet yield", "> 20,000 profiles/day (Spire)!"]],
        "Гениальный безкамерный способ прогноза погоды! Антенна смотрит на горизонт Земли и ловит сигналы спутников GPS и ГЛОНАСС в момент их «заката». Измеряя на миллиметры задержку и искривление радиоволны в слоях атмосферы, спутник вычисляет вертикальный профиль температуры и влажности точнее метеозондов!",
        "Ingenious camera-free weather sensing! Aimed at Earth's horizon, this antenna tracks GPS/GLONASS signals as they set behind the atmosphere. Tiny radio-wave bending delays reveal vertical temperature, pressure, and humidity profiles across oceans where weather balloons cannot launch.",
        "rf_navigation", "WMO OSCAR — Spire STRATOS GNSS-RO", "https://space.oscar.wmo.int/instruments/view/stratos"
      ),
      P(2, "comms",
        "Раскладные УКВ-диполи АИС (162 МГц) и патч ADS-B (1090 МГц)", "Deployable VHF/AIS Dipoles (162 MHz) & ADS-B (1090 MHz)",
        "Суда АИС и самолёты", "Ships AIS & Planes",
        "4 тонкие ленточные антенны из пружинной стали-рулетки (диполи 162 МГц) + медная надирная патч-антенна 1090 МГц",
        "4 deployable spring-steel tape dipole whips (162 MHz) + nadir 1090 MHz copper ADS-B patch",
        [["Морской АИС", "161.975 / 162.025 МГц (суда мира)"], ["Авиация ADS-B", "1090 МГц (самолёты над океанами)"], ["Охват 1 спутника", "Круг радиусом > 2 000 км"]],
        [["Maritime AIS", "161.975 / 162.025 MHz (global ships)"], ["Aviation ADS-B", "1090 MHz (oceanic aircraft)"], ["Instant horizon", "> 2,000 km footprint radius"]],
        "Главная причина длинных «усов» на спутниках Spire Lemur и российских «СИТРО-АИС» (Спутникс). Наземные береговые станции видят транспондеры кораблей (АИС) лишь на 40–60 км из-за кривизны Земли, а кубсат на 550 км со своими метровыми УКВ-диполями «слышит» одновременно тысячи судов и самолётов посреди океана.",
        "Why Spire Lemur and Russian SITRO-AIS CubeSats sprout long metallic 'whiskers'! Coastal AIS stations only see ships ~50 km away due to Earth's curvature, whereas 162 MHz dipole whips at 550 km altitude hear thousands of ships and 1090 MHz aircraft simultaneously across open oceans.",
        "rf_navigation", "ESA eoPortal Spire / СПТУНИКС СИТРО-АИС", "https://www.eoportal.org/satellite-missions/spire-lemur"
      ),
      P(3, "structure",
        "Каркас 3U CubeSat («ОрбиКрафт-Про» / Spire Lemur)", "3U CubeSat Frame (OrbiCraft-Pro / Spire Lemur)",
        "Платформа 3U", "3U Nanosat Bus",
        "Твёрдо-анодированный алюминиевый каркас 7075 с рельсами P-POD, 3 отсека электроники (PC/104), каптоновая ЭВТИ",
        "Hard-anodized 7075 aluminum 3U P-POD rail chassis, stacked avionics bays, gold Kapton thermal foil",
        [["Форм-фактор", "3U (10 × 10 × 34 см)"], ["Масса", "~4.5 – 6.0 кг"], ["Представители", "Spire Lemur-2 · СИТРО-АИС (СПУТНИКС)"]],
        [["Form factor", "3U (10 × 10 × 34 cm)"], ["Mass", "~4.5–6.0 kg"], ["Examples", "Spire Lemur-2 · SITRO-AIS (Sputnix)"]],
        "Модульный 3-юнитовый корпус, на базе которого в мире построены крупнейшие флоты мониторинга транспорта и погоды — включая более 100 аппаратов Spire Lemur и крупнейшую российскую частную группировку «СИТРО-АИС» (Sitronics / СПУТНИКС).",
        "Modular 3U CubeSat chassis underpinning the world's largest maritime, aviation, and weather nanosatellite fleets — including Spire's Lemur-2 constellation and Russia's SITRO-AIS fleet built on Sputnix's OrbiCraft-Pro bus.",
        "bus_structure", "СПУТНИКС — ОрбиКрафт-Про / Spire", "https://sputnix.ru/"
      ),
      P(4, "power",
        "Корпусные и откидные панели СБ GaAs", "Body-Mounted & Hinged GaAs Solar Panels",
        "Солнечные панели", "Solar Panels",
        "Трёхкаскадные фотоэлементы GaAs (КПД ~29%), закреплённые на 3 гранях корпуса и двух откидных створках",
        "Triple-junction GaAs solar cells (~29% eff.) mounted on 3 body faces plus twin fold-out side wings",
        [["Мощность", "~15 – 28 Вт"], ["Надёжность", "Корпусные СБ работают до раскрытия"], ["Аккумулятор", "Литий-ионная сборка ~40 Вт·ч"]],
        [["Power output", "~15–28 W"], ["Resilience", "Body cells power boot before deploy"], ["Storage", "~40 Wh Li-Ion battery pack"]],
        "Комбинация корпусных и откидных панелей обеспечивает бесперебойное питание радиоприёмников АИС, ADS-B и GNSS-RO на каждом витке и позволяет спутнику стабильно заряжаться при любом угле освещения Солнцем.",
        "Combining body-mounted and deployable panels ensures continuous power for simultaneous AIS, ADS-B, and GNSS-RO receivers across all solar beta angles, even immediately after canister ejection.",
        "solar_wing", "ESA eoPortal Spire Lemur", "https://www.eoportal.org/satellite-missions/spire-lemur"
      ),
      P(5, "guidance",
        "Звёздный датчик и система ориентации ADCS", "Mini Star Tracker & ADCS Attitude Control",
        "Ориентация", "Attitude Control",
        "Миниатюрный оптический звёздный датчик, солнечные фотодиоды, 3-осевые магниторкеры и микромаховики",
        "Miniaturized optical star tracker, sun photodiodes, 3-axis magnetorquers & reaction wheels",
        [["Задача", "Удержание GNSS-RO строго на горизонт"], ["Точность", "< 1° по всем трём осям"], ["Магниторкеры", "Разгрузка от магнитного поля Земли"]],
        [["Role", "Aim GNSS-RO antenna at Earth's limb"], ["Accuracy", "< 1° 3-axis pointing"], ["Magnetorquers", "Momentum dump via Earth's B-field"]],
        "Система ориентации удерживает антенну радиозатменного зондирования строго вдоль вектора полёта и на лимб Земли, а диполи АИС и патч ADS-B — направленными на океаны и воздушные трассы.",
        "Keeps the limb-sounding GNSS-RO antenna pointed strictly along the velocity/anti-velocity horizon while orienting the AIS whips and ADS-B patch toward Earth's shipping and flight corridors.",
        "star_tracker", "ESA eoPortal Spire Lemur", "https://www.eoportal.org/satellite-missions/spire-lemur"
      ),
      P(6, "comms",
        "S/UHF-антенна сброса данных", "S-Band / UHF Telemetry Downlink Patch",
        "Сброс данных", "Data Downlink",
        "Медная микрополосковая патч-антенна S-диапазона (2.2 ГГц) и приёмопередатчик UHF",
        "Copper 2.2 GHz S-band microstrip patch antenna & UHF command transceiver",
        [["Поток данных", "2 – 10 Мбит/с (S-диапазон)"], ["Сеть приёма", "Глобальные наземные станции"], ["Задержка", "Координаты судов за 10–15 мин"]],
        [["Downlink rate", "2–10 Mbps (S-band)"], ["Ground network", "Global automated stations"], ["Latency", "Ship positions delivered in ~15 min"]],
        "При пролёте над сетью приёмных станций S-антенна быстро сбрасывает накопленные пакеты координат судов, самолётов и сырые фазовые измерения атмосферы на Землю для передачи метеослужбам и логистическим центрам.",
        "Rapidly dumps stored maritime AIS messages, aircraft ADS-B tracks, and raw atmospheric occultation profiles during ground-station passes for near-real-time global weather and shipping feeds.",
        "rf_navigation", "Spire Global / СПУТНИКС", "https://www.eoportal.org/satellite-missions/spire-lemur"
      )
    ],

    // -------------------------------------------------------------------------
    // 14. HUBBLE SPACE TELESCOPE (NASA / ESA HST) — 9 PARTS
    // -------------------------------------------------------------------------
    telescope: [
      P(1, "optics",
        "Скошенный светозащитный тубус и плоская откидная крышка апертуры", "Slanted Light-Shield Tube & Flat Aperture Door",
        "Бленда и крышка", "Light Shield & Door",
        "Алюминиевый тубус с многослойной теплоизоляцией, внутренняя чёрная светопоглощающая гребёнка, плоская алюминиевая крышка с золотой внутренней стороной",
        "Aluminum baffle tube with thermal insulation, matte-black internal light baffles, flat hinged door with gold inner liner",
        [["Скос кромки", "Защита от боковой засветки Солнца"], ["Крышка апертуры", "Плоский диск (закрывается при угрозе)"], ["Угол от Солнца", "Не ближе 50° к Солнцу"]],
        [["Slanted rim", "Blocks off-axis solar glare"], ["Aperture door", "Flat hinged disc (closes in safe mode)"], ["Solar keep-out", "Never points within 50° of Sun"]],
        "Передняя часть «Хаббла» — это гигантская светозащитная бленда со скошенным козырьком, отсекающим рассеянный свет Солнца, Луны и яркой Земли. Плоская откидная крышка защищает зеркала от пыли и мгновенно захлопнется по команде автоматики, если телескоп случайно начнёт поворачиваться к Солнцу.",
        "Hubble's forward barrel is a giant beveled sun-shade lined with matte-black baffles to block Earth and solar glare. Its flat hinged aperture door seals the optics if onboard safing detects any risk of pointing toward the Sun.",
        "optical_telescope", "NASA Hubble Technical Reference", "https://science.nasa.gov/mission/hubble/observatory/design/"
      ),
      P(2, "optics",
        "Оптика Ричи–Кретьена: Ø 2.4 м главное + Ø 0.3 м вторичное зеркало", "Ritchey–Chrétien Optics (Ø 2.4 m Primary + Ø 0.3 m Secondary)",
        "Зеркало Ø 2.4 м", "2.4 m Main Mirror",
        "Сверхнизкорасширяющееся титаносиликатное стекло Corning ULE (сотовое облегчение), алюминиевое покрытие 75 нм + защитный слой MgF₂ (25 нм) для УФ!",
        "Corning ULE ultra-low-expansion honeycomb glass, 75 nm vapor-deposited aluminum + 25 nm MgF₂ UV overcoat",
        [["Диаметр главного", "2.4 м (масса 828 кг, центр. отверстие 0.6 м)"], ["Вторичное зеркало", "Ø 0.305 м на 4-лучевой крестовине"], ["Гладкость полировки", "~10 нм (1/6000 толщины волоса!)"]],
        [["Primary mirror", "2.4 m dia., 828 kg, 0.6 m center hole"], ["Secondary mirror", "0.305 m dia. on 4-vane spider"], ["Surface finish", "~10 nm smoothness!"]],
        "Сердце легендарной обсерватории. Если бы главное зеркало «Хаббла» увеличили до размеров Земли, самая высокая неровность на нём не превышала бы 15 сантиметров! Тончайший слой фторида магния (MgF₂) поверх алюминия позволяет телескопу видеть далёкий ультрафиолет, недоступный с поверхности Земли.",
        "The optical masterpiece at Hubble's heart. If the 2.4-meter mirror were scaled up to the diameter of Earth, its largest bump would be under 15 cm tall! Its MgF₂ overcoat preserves extreme ultraviolet reflectivity impossible from ground observatories.",
        "optical_telescope", "NASA / STScI Optical Telescope Assembly", "https://science.nasa.gov/mission/hubble/observatory/design/optics/"
      ),
      P(3, "science",
        "Широкоугольная камера WFC3 (установлена в 2009 г.)", "Wide Field Camera 3 (WFC3, Installed 2009)",
        "Главная камера WFC3", "Main Camera WFC3",
        "Радиальный приборный модуль размером с пианино, два независимых канала: ПЗС UVIS (200–1000 нм) и HgCdTe ИК-матрица (800–1700 нм)",
        "Piano-sized radial instrument bay with dual channels: UVIS CCD (200–1000 nm) & HgCdTe NIR array (800–1700 nm)",
        [["Установка", "Миссия STS-125 (май 2009)"], ["Разрешение", "0.04″/пикс (видит 10-коп. монету с 20 км)"], ["Диапазон", "От ближнего УФ до ближнего ИК"]],
        [["Installed", "STS-125 Servicing Mission 4 (2009)"], ["Resolution", "0.04″/px across UV-Visible"], ["Coverage", "Near-UV through Near-Infrared"]],
        "Главная фотокамера современного «Хаббла», установленная астронавтами во время финальной миссии шаттла в 2009 году. Именно WFC3 сделала культовые снимки «Столпов Творения» в ИК-свете, заглянула в галактики спустя 400 млн лет после Большого взрыва и регулярно снимает штормы на Юпитере и Сатурне.",
        "Hubble's premier modern camera, installed by astronauts during the final Space Shuttle servicing mission (SM4) in 2009. Spanning UV to near-IR, WFC3 captured iconic images of the Pillars of Creation, extreme deep-field galaxies, and outer-planet storms.",
        "optical_telescope", "STScI WFC3 Handbook", "https://www.stsci.edu/hst/instrumentation/wfc3"
      ),
      P(4, "science",
        "Усовершенствованная обзорная камера ACS", "Advanced Camera for Surveys (ACS)",
        "Обзорная камера ACS", "Survey Camera ACS",
        "Осевой модульный отсек с внешним радиатором, две 4096×2048 ПЗС-матрицы с минимальным количеством отражений (3 зеркала)",
        "Axial modular bay with external radiator, twin 4096×2048 CCDs using a minimal 3-bounce optical train",
        [["Установка", "Миссия STS-109 (март 2002)"], ["Поле зрения", "202″ × 202″ (в 2× шире WFC3)"], ["Знаменитый кадр", "Hubble Ultra Deep Field (HUDF)"]],
        [["Installed", "STS-109 Servicing Mission 3B (2002)"], ["Field of view", "202″ × 202″ wide field"], ["Famous image", "Hubble Ultra Deep Field (HUDF)"]],
        "Рекордсмен по чувствительности в видимом свете и скорости обзора неба. С помощью ACS были получены знаменитый «Сверхглубокий космос Хаббла» (10 000 галактик на участке неба размером с песчинку на вытянутой руке) и первые прямые карты тёмной материи через гравитационное линзирование.",
        "Hubble's wide-field optical powerhouse, responsible for the iconic Hubble Ultra Deep Field (~10,000 galaxies in a grain-of-sand patch of sky) and precision weak-lensing maps of dark matter across galaxy clusters.",
        "optical_telescope", "STScI ACS Handbook", "https://www.stsci.edu/hst/instrumentation/acs"
      ),
      P(5, "science",
        "Ультрафиолетовые спектрографы COS и STIS", "UV Spectrographs COS & STIS",
        "УФ-спектрографы", "UV Spectrographs",
        "Осевые научные отсеки с дифракционными решётками и микроканальными детекторами дальнего УФ (90–320 нм)",
        "Axial science bays housing holographic diffraction gratings & microchannel-plate far-UV detectors (90–320 nm)",
        [["COS (2009)", "Сверхчувствительный дальний УФ (90–320 нм)"], ["STIS (1997 / ремонт 2009)", "Спектры + коронограф экзопланет"], ["Уникальность", "JWST не видит УФ — только «Хаббл»!"]],
        [["COS (2009)", "Ultra-sensitive far-UV (90–320 nm)"], ["STIS (1997/2009)", "2D spectra + exoplanet coronagraph"], ["Unique edge", "JWST sees IR — only HST sees UV!"]],
        "Два прибора, делающих «Хаббл» абсолютно незаменимым даже после запуска телескопа «Джеймс Уэбб» (который работает в ИК). COS и STIS раскладывают ультрафиолетовый свет в спектры, определяя химический состав атмосфер экзопланет, полярных сияний на Европе и Ганимеде и космической паутины межгалактического газа.",
        "The two instruments that make Hubble irreplaceable even alongside JWST (which observes in infrared). COS and STIS dissect ultraviolet starlight to decode exoplanet atmospheres, Europa's auroras, and the intergalactic cosmic web.",
        "particle_physics", "STScI COS & STIS", "https://www.stsci.edu/hst/instrumentation/cos"
      ),
      P(6, "guidance",
        "3 датчика точного гидирования FGS (0.007 угл. сек!)", "3× Fine Guidance Sensors (FGS — 0.007″ Lock!)",
        "Гидирование 0.007″", "Fine Guidance",
        "Интерферометры Костерса на прецизионных призмах, установленные по окружности в фокальной плоскости главного зеркала",
        "Koesters-prism optical interferometers spaced around the primary telescope's outer focal plane",
        [["Точность удержания", "0.007 угловой секунды!"], ["Аналогия", "Удержать лазер на монете за 320 км"], ["Бонус", "Третий FGS служит астрометром"]],
        [["Pointing lock", "0.007 arcseconds!"], ["Analogy", "Holding a laser on a coin 320 km away"], ["Bonus science", "3rd FGS measures stellar parallax"]],
        "Секрет кристально чётких снимков с многочасовой выдержкой. Два из трёх интерферометров FGS «хватают» опорные звёзды на краю поля зрения главного зеркала и удерживают 11-тонный телескоп неподвижным с точностью 0.007 угловой секунды — это как целиться лазерной указкой в десятирублёвую монету в 320 километрах!",
        "The secret behind razor-sharp multi-hour exposures. Two FGS interferometers lock onto guide stars at the edge of the primary mirror's field, holding the 11-ton observatory steady to 0.007 arcseconds — like aiming a laser at a dime 320 km away!",
        "star_tracker", "STScI Fine Guidance Sensors", "https://www.stsci.edu/hst/instrumentation/fgs"
      ),
      P(7, "power",
        "2 жёстких солнечных крыла SA3 (GaAs, замена 2002 г.)", "2× Rigid SA3 GaAs Solar Wings (SM3B 2002)",
        "Жёсткие крылья SA3", "Rigid SA3 Wings",
        "Жёсткие алюминиево-углепластиковые панели с трёхкаскадными ячейками GaAs (модификация от крыльев Iridium, замена рулонных SA1/SA2)",
        "Rigid Al-CFRP frames with triple-junction GaAs cells (derived from Iridium arrays, replacing flexible SA1/SA2)",
        [["Установка", "STS-109 (март 2002)"], ["Мощность", "~5 700 Вт (на 27% выше SA2 при −33% площади!)"], ["Главный плюс", "Исчезло тепловое дрожание крыльев!"]],
        [["Installed", "STS-109 (March 2002)"], ["Power output", "~5,700 W (+27% power, −33% drag!)"], ["Key fix", "Eliminated thermal-snap jitter!"]],
        "Ранние гибкие рулонные крылья «Хаббла» при выходе из тени Земли «щёлкали» от резкого нагрева и трясли телескоп! В 2002 году астронавты заменили их на компактные жёсткие крылья SA3 на элементах GaAs: они меньше тормозятся атмосферой, не вибрируют и выдают на 27% больше мощности.",
        "Hubble's original flexible roll-out arrays used to jitter every time the telescope crossed Earth's day/night terminator. In 2002 astronauts swapped them for rigid GaAs SA3 wings — cutting atmospheric drag by a third while boosting power by 27%.",
        "solar_wing", "NASA Hubble Solar Arrays", "https://science.nasa.gov/mission/hubble/observatory/design/power/"
      ),
      P(8, "comms",
        "2 остронаправленные антенны HGA (связь через TDRSS)", "2× High-Gain Antennas (TDRSS Relay Dishes)",
        "Антенны HGA", "TDRSS Dishes",
        "Складные мачты с белыми параболическими рефлекторами S-диапазона на двухосевых электроприводах",
        "Deployable booms with white S-band parabolic dishes on 2-axis motorized gimbals",
        [["Ретрансляция", "Спутники TDRSS на ГСО (35 786 км)"], ["Скорость сброса", "до 1 Мбит/с (18 ГБ данных/неделю)"], ["Размещение", "На +Y и −Y (обзор на 360°)"]],
        [["Relay network", "GEO TDRSS satellites (35,786 km)"], ["Downlink rate", "up to 1 Mbps (~18 GB/week)"], ["Placement", "Dorsal +Y & Ventral −Y masts"]],
        "«Хаббл» передаёт свои снимки не напрямую на Землю, а «вверх» — на геостационарные спутники-ретрансляторы NASA TDRSS, которые мгновенно сбрасывают данные в центр Уайт-Сэндс, а оттуда — в Институт космического телескопа в Балтиморе.",
        "Rather than waiting for ground stations below, Hubble beams its science data upward to NASA's geostationary TDRSS relay satellites, which immediately forward images to White Sands and on to STScI in Baltimore.",
        "parabolic_dish", "NASA Hubble Comms", "https://science.nasa.gov/mission/hubble/observatory/design/communications/"
      ),
      P(9, "structure",
        "Корпус SSM, ЭВТИ NOBL, поручни ВКД и магниторкеры", "SSM Housing, NOBL Foil, EVA Handrails & Torquers",
        "Корпус и безтопливное наведение", "SSM Bus & Torquers",
        "Алюминиевый корпус с термозащитой из тонкой нержавеющей стали/тефлона (NOBL), 4 медных электромагнитных стержня (магниторкеры), 4 маховика",
        "Aluminum SSM hull wrapped in stainless-steel/Teflon NOBL blankets, 4 copper magnetic torquer bars, 4 reaction wheels",
        [["Двигателей НЕТ!", "Поворот только маховиками (закон сохр. импульса)"], ["Разгрузка", "4 магниторкера о магнитное поле Земли"], ["Обслуживание", "5 миссий шаттлов (1993–2009)"]],
        [["Zero thrusters!", "Slews purely via reaction wheels"], ["Desaturation", "4 torquer bars vs Earth's B-field"], ["Servicing", "5 Shuttle EVA missions (1993–2009)"]],
        "У «Хаббла» вообще нет ракетных двигателей — выхлоп загрязнил бы идеальные зеркала! Он поворачивается к галактикам исключительно за счёт 4 вращающихся маховиков (по третьему закону Ньютона), а накопленный момент сбрасывает с помощью 4 длинных электромагнитов, отталкиваясь от магнитного поля Земли.",
        "Hubble has ZERO rocket thrusters — exhaust plumes would ruin its mirrors! Instead, four spinning reaction wheels slew the 11-ton observatory via Newton's Third Law, while four magnetic torquer bars push against Earth's magnetic field to dump excess momentum.",
        "bus_structure", "NASA Hubble Pointing Control", "https://science.nasa.gov/mission/hubble/observatory/design/pointing-control/"
      )
    ],

    // -------------------------------------------------------------------------
    // 15. NASA LUNAR RECONNAISSANCE ORBITER (LRO) — 10 PARTS (ALL 7 REAL INSTRUMENTS!)
    // -------------------------------------------------------------------------
    lunar_orbiter: [
      P(1, "optics",
        "Камеры LROC (2 телескопа NAC + широкоугольная WAC)", "LROC Cameras (2× Narrow-Angle NAC + Wide WAC)",
        "Фотокамеры 50 см", "50 cm Lunar Cameras",
        "Два узкоугольных телескопа Ричи–Кретьена NAC (Ø 19.5 см, фокус 700 мм) в углепластиковых тубусах + 7-цветная камера WAC",
        "Twin 19.5 cm Ritchey–Chrétien NAC telescopes (700 mm focal length) in CFRP barrels + 7-band WAC",
        [["Разрешение NAC", "до 0.5 м/пикс с высоты 50 км!"], ["Знаменитые кадры", "Посадочные ступени и следы «Аполлонов»!"], ["Покрытие WAC", "99% Луны (100 м/пикс, 7 полос)"]],
        [["NAC resolution", "0.5 m/px from 50 km altitude!"], ["Famous shots", "Apollo landers, rovers & boot tracks!"], ["WAC coverage", "99% of Moon (100 m/px, 7 bands)"]],
        "Самые чёткие глаза человечества на орбите Луны. Пара длинных чёрных телескопов NAC с высоты 50 км снимает лунную поверхность с разрешением 50 сантиметров — достаточно, чтобы отчётливо видеть посадочные ступени «Аполлонов», луноходы, «Луноход-1/2» и даже следы астронавтов!",
        "Humanity's sharpest eyes at the Moon. From 50 km altitude, LROC's twin narrow-angle telescopes resolve 50 cm details — sharp enough to image every Apollo lander, Soviet Lunokhod rovers, and individual astronaut boot tracks!",
        "optical_telescope", "ASU LROC Official Specs", "https://www.lroc.asu.edu/about"
      ),
      P(2, "optics",
        "Лазерный альтиметр LOLA (5 лучей)", "LOLA 5-Beam Laser Altimeter",
        "Лазерный 3D-высотомер", "5-Beam Laser Lidar",
        "Твердотельный Nd:YAG лазер (1064 нм, 28 Гц) с дифракционным делителем на 5 лучей и 5-канальным оптическим телескопом",
        "28 Hz 1064 nm Nd:YAG laser split into 5 beams + 14 cm receiver telescope with 5 fiber detectors",
        [["Точность высоты", "10 см по вертикали!"], ["Измерений", "> 7 миллиардов лазерных точек"], ["Результат", "Точнейшая 3D-карта Луны в истории"]],
        [["Vertical accuracy", "10 cm elevation precision!"], ["Measurements", "> 7 billion laser altimetry points"], ["Result", "Highest-accuracy 3D Moon map ever"]],
        "Лазерный 3D-сканер Луны. Посылая 28 импульсов в секунду, каждый из которых расщепляется на 5 лучей, LOLA измеряет время возвращения света с пикосекундной точностью, построив 3D-топографию Луны детальнее многих районов Земли и выявив кратеры вечной тени на Южном полюсе.",
        "A 3D laser topographic scanner of the Moon. Firing 28 five-beam pulses per second, LOLA times each light return to 10 cm vertical accuracy, creating a global lunar elevation model and mapping permanently shadowed South Pole craters.",
        "laser_isl", "NASA GSFC LOLA", "https://lola.gsfc.nasa.gov/"
      ),
      P(3, "optics",
        "Радар синтезированной апертуры Mini-RF (SAR S/X)", "Mini-RF Synthetic Aperture Radar (S/X-Band)",
        "Ледовый радар SAR", "Polar Ice Radar",
        "Плоская прямоугольная волноводная антенная решётка двойного диапазона (S 2.38 ГГц и X 7.14 ГГц) на боковой грани",
        "Flush side-mounted dual-band (S 2.38 GHz & X 7.14 GHz) rectangular SAR antenna panel",
        [["Разрешение SAR", "до 15 м (в тёмных кратерах!)"], ["Метод поиска льда", "Коэффициент круговой поляризации (CPR)"], ["Бистатический режим", "Совместно с радиотелескопом Arecibo/Goldstone"]],
        [["SAR resolution", "up to 15 m inside shadowed craters"], ["Ice signature", "Circular Polarization Ratio (CPR)"], ["Bistatic mode", "Paired with Goldstone Earth radar"]],
        "В полярных кратерах Луны Солнце не заглядывало миллиарды лет, поэтому оптические камеры видят там лишь чёрную пустоту. Радар Mini-RF подсвечивает дно этих кратеров радиоволнами и анализирует их поляризацию, выявляя скрытые залежи водяного льда и структуру грунта.",
        "Sunless lunar polar craters are invisible to regular cameras. Mini-RF illuminates their pitch-black floors with S- and X-band radar, analyzing circular polarization reflections to hunt for buried water-ice deposits and map crater-floor roughness.",
        "sar_radar", "JHUAPL / NASA Mini-RF", "https://lunar.gsfc.nasa.gov/minirf.html"
      ),
      P(4, "science",
        "Инфракрасный радиометр Diviner (9 каналов)", "Diviner Lunar Radiometer (9 Channels)",
        "Тепловизор Луны", "Thermal Radiometer",
        "Сдвоенный поворотный ИК-телескоп в золотой термообшивке с 9 спектральными каналами (0.3 – 400 мкм)",
        "Twin-barrel gimbaled IR telescope in gold MLI spanning 9 channels (0.3 to 400 µm)",
        [["Рекорд холода", "26 К (−247 °C) в кратере Эрмит!"], ["Дневной пик", "до +120 °C на лунном экваторе"], ["Функция", "Карта температур, камней и минералов"]],
        [["Coldest record", "26 K (−247 °C) in Hermite crater!"], ["Daytime peak", "up to +120 °C at lunar equator"], ["Maps", "Temperature, rockiness & silicates"]],
        "Главный термометр Луны. Именно Diviner обнаружил на дне полярных кратеров Луны самые холодные места во всей Солнечной системе (−247 °C — холоднее поверхности Плутона!), где водяной лёд может сохраняться миллиарды лет, а также составил карту каменистости для безопасной посадки будущих миссий.",
        "The Moon's thermal cartographer. Diviner discovered the coldest measured temperatures anywhere in the Solar System inside permanently shadowed lunar craters (−247 °C — colder than Pluto!), showing where water ice stays stable for billions of years.",
        "optical_telescope", "UCLA / NASA Diviner", "https://www.diviner.ucla.edu/"
      ),
      P(5, "science",
        "Российский нейтронный детектор LEND (ИКИ РАН)", "LEND Neutron Detector (IKI RAS, Russia)",
        "Поиск воды (ИКИ РАН)", "Water-Ice Detector",
        "Коллимированный детектор эпитепловых нейтронов с гелиевыми счётчиками ³He и защитным коллиматором из полиэтилена и бора-10",
        "Collimated epithermal neutron spectrometer using ³He proportional counters inside a borated-polyethylene collimator",
        [["Разработчик", "ИКИ РАН (Москва, рук. И. Митрофанов)"], ["Пространств. разр.", "~10 км (благодаря коллиматору!)"], ["Открытие", "Водород/лёд в кратерах Кабеус и др."]],
        [["Developer", "IKI RAS (Moscow, PI I. Mitrofanov)"], ["Spatial res.", "~10 km (narrow collimator!)"], ["Discovery", "Subsurface hydrogen/ice at Cabeus"]],
        "Гордость российской космической науки на борту флагманского зонда NASA! Космические лучи выбивают из лунного грунта нейтроны, но атомы водорода (вода H₂O!) резко замедляют их. Уникальный коллиматор ИКИ РАН сузил поле зрения прибора, позволив точно нанести на карту подземные залежи водорода на глубине до 1 метра.",
        "A landmark Russian scientific instrument flying aboard NASA's flagship lunar orbiter. Cosmic rays knock neutrons out of lunar regolith, while hydrogen atoms (water ice!) strongly absorb them. IKI RAS's unique collimator narrowed the field of view to pinpoint subsurface water down to 1 m depth.",
        "particle_physics", "ИКИ РАН / NASA LEND", "https://lunar.gsfc.nasa.gov/lend.html"
      ),
      P(6, "science",
        "Ультрафиолетовый спектрограф LAMP", "LAMP Far-UV Spectrograph",
        "УФ-поиск инея", "Far-UV Frost Mapper",
        "Компактный телескоп дальнего ультрафиолета (57–196 нм) с защитной дверцей и детектором линии Лайман-альфа (121.6 нм)",
        "Compact far-UV spectrograph (57–196 nm) imaging surface frost illuminated purely by starlight & Lyman-alpha glow",
        [["Источник света", "Свет звёзд и межпланетного водорода!"], ["Задача", "Поиск поверхностного водяного инея"], ["Диапазон", "57 – 196 нм (дальний УФ)"]],
        [["Light source", "Ambient starlight & interplanetary UV!"], ["Goal", "Surface water-frost detection"], ["Band", "57–196 nm (Far-UV)"]],
        "Гениальная идея: даже в вечно тёмных полярных кратерах Луны есть слабейшее свечение — ультрафиолетовый свет далёких звёзд и линии водорода Лайман-альфа. Водяной иней отражает этот УФ иначе, чем сухая лунная пыль, позволяя LAMP «видеть» тончайшую корку льда в полной темноте.",
        "An ingenious trick: even pitch-black polar craters receive faint far-UV starlight and interplanetary hydrogen Lyman-alpha glow. Because water frost reflects UV differently from dry regolith, LAMP spots thin ice films in permanent shadow.",
        "optical_telescope", "SwRI / NASA LAMP", "https://lunar.gsfc.nasa.gov/lamp.html"
      ),
      P(7, "science",
        "Телескоп космических лучей CRaTER", "CRaTER Cosmic Ray Radiation Telescope",
        "Радиация для людей", "Crew Radiation",
        "Три пары кремниевых детекторов, переслоенные дисками из тканеэквивалентного пластика (TEP — имитация тела человека!)",
        "Three pairs of silicon detectors interleaved with Tissue-Equivalent Plastic (TEP) simulating human muscle!",
        [["Имитация ткани", "Пластик TEP (аналог плоти человека)"], ["Задача", "Оценка дозы радиации для экипажей Artemis"], ["Двусторонний", "Сверху космос, снизу — альбедо Луны"]],
        [["Tissue proxy", "TEP plastic simulating human flesh"], ["Mission", "Crew radiation safety for Artemis"], ["Dual view", "Deep-space rays + lunar albedo"]],
        "Прибор, буквально измеряющий, что почувствуют клетки человеческого тела на Луне. Внутри цилиндра между кремниевыми счётчиками вставлены диски из пластика TEP, по химическому составу имитирующего ткани человека: так NASA измеряет опасность галактических космических лучей и солнечных вспышек.",
        "Literally measures what human tissue experiences at the Moon. Between silicon radiation detectors sit slabs of Tissue-Equivalent Plastic matching human muscle chemistry, quantifying cosmic-ray and solar-storm hazards for Artemis astronauts.",
        "particle_physics", "UNH / NASA CRaTER", "https://crater.sr.unh.edu/"
      ),
      P(8, "comms",
        "Параболическая антенна HGA на двухосевой штанге", "High-Gain Parabolic Dish (HGA) on 2-Axis Boom",
        "Связь с Землёй", "Earth Comms Dish",
        "Белый композитный параболический рефлектор Ø 0.76 м на титановой выдвижной штанге с двухосевым приводом, Ka + S диапазон",
        "0.76 m white composite parabolic dish on articulated 2-axis titanium boom, Ka-band + S-band feed",
        [["Скорость сброса", "до 100 Мбит/с (Ka-диапазон 25.6 ГГц)"], ["Дальность", "384 400 км до станций Земли"], ["Объём архива", "> 1.5 петабайта данных с Луны!"]],
        [["Downlink speed", "up to 100 Mbps (25.6 GHz Ka-band)"], ["Distance", "384,400 km to Earth antennas"], ["Total archive", "> 1.5 petabytes from the Moon!"]],
        "Рекордная магистраль дальнего космоса: высокоскоростная Ka-тарелка на подвижной штанге непрерывно отслеживает Землю (пока корпус LRO жёстко смотрит вниз на Луну), передав на Землю уже более полутора петабайтов данных — больше, чем все остальные межпланетные миссии вместе взятые!",
        "A deep-space broadband champion: tracking Earth on its 2-axis boom while LRO stays locked nadir onto the Moon, this 100 Mbps Ka-band dish has returned over 1.5 petabytes of lunar data — more than all other planetary missions combined!",
        "parabolic_dish", "NASA GSFC LRO Comms", "https://lunar.gsfc.nasa.gov/"
      ),
      P(9, "power",
        "Одностороннее 3-секционное крыло СБ (GaAs)", "Asymmetric Single 3-Panel GaAs Solar Wing",
        "Асимметричное крыло", "Single Solar Wing",
        "Три жёсткие углепластиковые панели с трёхкаскадными ячейками GaAs на двухосевом приводе слежения за Солнцем",
        "Three rigid CFRP panels with triple-junction GaAs cells on a 2-axis solar-tracking gimbal",
        [["Площадь крыла", "10.7 м² (мощность 1 850 Вт)"], ["Почему одно крыло?", "Вторая сторона освобождена для Mini-RF и холодных радиаторов!"], ["Накопитель", "Li-Ion батарея 80 А·ч"]],
        [["Wing area", "10.7 m² (1,850 W output)"], ["Why one wing?", "Leaves anti-Sun flank free for Mini-RF & cryo radiators!"], ["Battery", "80 Ah Li-Ion pack"]],
        "Характерная «однорукая» компоновка LRO! Инженеры NASA намеренно перенесли всю солнечную генерацию на одну сторону (+Z), чтобы противоположный теневой борт всегда смотрел в холодный космос — там разместились радар Mini-RF и пассивные радиаторы ИК-приборов.",
        "LRO's unmistakable asymmetric silhouette! Consolidating all 10.7 m² of solar cells onto one wing keeps the opposite anti-Sun flank permanently unobstructed for the Mini-RF radar panel and deep-space thermal radiators.",
        "solar_wing", "NASA LRO Spacecraft Spec", "https://lunar.gsfc.nasa.gov/spacecraft.html"
      ),
      P(10, "structure",
        "Призматический корпус в ЭВТИ, радиатор и ДУ коррекции", "Prismatic MLI Bus, Radiator & Orbit-Insertion Engine",
        "Корпус и ДУ Луны", "Lunar Bus & Engine",
        "Алюминиевый сотовый корпус в золотой каптоновой ЭВТИ, верхний жалюзийный радиатор, гидразиновая ДУ (4 × 89 Н + 8 × 22 Н)",
        "Aluminum honeycomb bus in gold Kapton MLI, zenith thermal radiator, monopropellant hydrazine propulsion (4 × 89 N + 8 × 22 N)",
        [["Стартовая масса", "1 916 кг (898 кг топлива на торможение!)"], ["Запуск", "18 июня 2009 (работает > 17 лет!)"], ["Орбита", "Эллиптическая полярная ~50 × 150 км"]],
        [["Launch mass", "1,916 kg (898 kg propellant!)"], ["Launched", "June 18, 2009 (17+ years active!)"], ["Orbit", "Elliptical polar ~50 × 150 km"]],
        "Прочный модульный корпус, спроектированный NASA Goddard на 1 год работы, но безупречно исследующий Луну уже более 17 лет! Почти половину его стартовой массы заняло топливо для торможения у Луны и перехода на сверхнизкую 50-километровую картографическую орбиту.",
        "Built in-house by NASA Goddard for a 1-year primary mission yet still exploring the Moon 17+ years later! Nearly half its launch mass was hydrazine propellant needed to brake into a tight 50 km mapping orbit.",
        "chemical_engine", "NASA LRO Overview", "https://lunar.gsfc.nasa.gov/spacecraft.html"
      )
    ],

    // -------------------------------------------------------------------------
    // 16. QUEQIAO-2 («ЦЮЭЦЯО-2», CNSA) — 8 PARTS
    // -------------------------------------------------------------------------
    queqiao_relay: [
      P(1, "comms",
        "4.2-м золотая зонтичная сетчатая парабола (X-band + VLBI)", "4.2 m Golden Molybdenum-Mesh Umbrella Dish",
        "4.2-м зонтик-антенна", "4.2 m Mesh Dish",
        "Золочёная молибденовая микросетка (толщина нити тоньше волоса!), 12 раскладных углепластиковых спиц, трёхопорный облучатель X/S",
        "Gold-plated molybdenum wire mesh (finer than human hair!), 12 deployable CFRP umbrella ribs, tripod X/S feed",
        [["Диаметр в космосе", "4.2 м (слож. как зонтик при запуске!)"], ["Частоты", "X-диапазон (к Луне) + S-band + VLBI"], ["Миссии", "«Чанъэ-4», «Чанъэ-6», «Чанъэ-7/8»"]],
        [["Deployed diameter", "4.2 m (furls like an umbrella!)"], ["Frequencies", "X-band lunar relay + S-band + VLBI"], ["Missions served", "Chang'e-4, 6, 7 & 8"]],
        "Культовый «золотой зонтик» лунной программы Китая. Луна всегда повёрнута к Земле одной стороной, поэтому аппараты на обратной стороне полностью отрезаны от прямой связи. Этот невесомый 4.2-метровый сетчатый рефлектор (самый крупный в истории глубокого космоса!) принимает слабые сигналы с обратной стороны Луны и Южного полюса.",
        "The iconic golden umbrella of China's lunar program. Because the Moon's Far Side never faces Earth, landers like Chang'e-6 rely on this ultra-lightweight 4.2-meter gold-molybdenum mesh reflector — the largest ever deployed in deep space — to relay every command and video frame.",
        "parabolic_dish", "CNSA / CAST Queqiao-2", "https://www.cnsa.gov.cn/"
      ),
      P(2, "comms",
        "0.6-м парабола Ka-диапазона (100 Мбит/с на Землю)", "0.6 m Articulated Ka-Band Earth Dish (100 Mbps)",
        "Канал на Землю", "Earth Ka Downlink",
        "Композитный параболический отражатель Ø 0.6 м на двухосевом кардановом приводе, тракт Ka/S-диапазона",
        "0.6 m composite parabolic dish on 2-axis motorized gimbal, Ka/S-band transceivers",
        [["Скорость к Земле", "до 100 Мбит/с (Ka-диапазон)"], ["Дальность", "до 400 000 км до антенн КНР"], ["Обеспечила", "Забор грунта «Чанъэ-6» (июнь 2024)"]],
        [["Earth downlink", "up to 100 Mbps (Ka-band)"], ["Distance", "up to 400,000 km to Earth"], ["Supported", "Chang'e-6 Far Side sample return"]],
        "Пока 4.2-метровый зонтик направлен вниз на обратную сторону Луны, эта компактная поворотная Ka-тарелка на боковой грани непрерывно смотрит на Землю, обеспечивая скоростной канал до 100 Мбит/с для прямой трансляции бурения и взлёта «Чанъэ-6».",
        "While the 4.2 m golden umbrella stares down at the lunar Far Side, this 0.6 m gimbaled Ka-band dish tracks Earth continuously at up to 100 Mbps — streaming live telemetry from Chang'e-6's historic Far Side sample collection.",
        "parabolic_dish", "CNSA Queqiao-2 Technical Report", "https://www.cnsa.gov.cn/"
      ),
      P(3, "science",
        "Экстремальная УФ-камера плазмосферы EUC", "Extreme Ultraviolet Camera (EUC)",
        "УФ-камера Земли", "Plasmasphere UV Cam",
        "Оптическая система с многослойными зеркалами для линии ионизированного гелия He⁺ (30.4 нм), антибликовая бленда",
        "Multilayer mirror optical system tuned to ionized helium He⁺ (30.4 nm) with stray-light baffle",
        [["Длина волны", "30.4 нм (экстремальный УФ)"], ["Объект съёмки", "Плазмосфера Земли со стороны Луны!"], ["Научная цель", "Динамика магнитных бурь в глобальном масштабе"]],
        [["Wavelength", "30.4 nm (Extreme UV)"], ["Target", "Earth's entire plasmasphere from Moon!"], ["Science goal", "Global geomagnetic storm dynamics"]],
        "«Цюэцяо-2» — не только ретранслятор, но и научная обсерватория. С расстояния 384 000 км камера EUC снимает гигантский светящийся пузырь ионизированного гелия вокруг Земли (плазмосферу) целиком в одном кадре, отслеживая, как солнечный ветер сжимает магнитное поле нашей планеты.",
        "More than a relay, Queqiao-2 is also a heliophysics observatory. From 384,000 km away, EUC photographs Earth's glowing ionized-helium plasmasphere in a single panoramic frame, watching solar storms sculpt our planet's magnetic shield.",
        "optical_telescope", "NAOC / CNSA Queqiao-2 Payloads", "https://www.cnsa.gov.cn/"
      ),
      P(4, "science",
        "Анализатор нейтральных атомов ANAI", "Array Neutral Atom Imager (ANAI)",
        "Магнитохвост Земли", "Neutral Atom Imager",
        "Коллимированный детектор энергетических нейтральных атомов (ENA, 4–200 кэВ) с электростатическим отсекателем ионов",
        "Collimated Energetic Neutral Atom (ENA, 4–200 keV) imager with electrostatic charged-particle deflector",
        [["Энергии частиц", "4 – 200 кэВ"], ["Объект", "Кольцевой ток и хвост магнитосферы Земли"], ["Почему Луна?", "Идеальная точка обзора снаружи магнитосферы"]],
        [["Energy range", "4 – 200 keV neutral atoms"], ["Target", "Earth's ring current & magnetotail"], ["Vantage point", "Clear view from outside Earth's field"]],
        "Регистрирует быстрые нейтральные атомы, вылетающие по прямой из зоны кольцевых токов и магнитного хвоста Земли во время геомагнитных бурь (на нейтральные атомы магнитное поле не действует, поэтому они долетают до орбиты Луны, сохраняя точную картину шторма).",
        "Detects energetic neutral atoms escaping Earth's ring current and magnetotail during geomagnetic storms — because neutral atoms travel unaffected by magnetic fields, they form crisp distant images of invisible plasma storms.",
        "particle_physics", "CNSA / CSSAR ANAI", "https://www.cnsa.gov.cn/"
      ),
      P(5, "science",
        "Комплекс LOVEX / VLBI (водородный мазер и криоприёмник)", "LOVEX Space-VLBI Receiver & Hydrogen Maser",
        "Космический радиотелескоп", "Space VLBI Radio",
        "Криогенный малошумящий приёмник и сверхстабильный бортовой стандарт частоты, подключённый к 4.2-м параболе!",
        "Cryogenic low-noise RF receiver & ultra-stable atomic frequency reference coupled to the 4.2 m dish!",
        [["База интерферометра", "~384 000 км (Земля ↔ Луна!)"], ["Назначение", "Сверхвысокое угловое разрешение (РСДБ)"], ["Технология", "Отработка навигации в дальнем космосе"]],
        [["Baseline length", "~384,000 km (Earth ↔ Moon!)"], ["Science", "Ultra-sharp VLBI radio interferometry"], ["Navigation", "Deep-space precision tracking tests"]],
        "Потрясающий научный эксперимент! В паузах между сеансами связи с луноходами 4.2-метровая тарелка «Цюэцяо-2» объединяется с наземными радиотелескопами Земли в единый виртуальный радиотелескоп диаметром ~400 000 км (РСДБ / Space-VLBI) для изучения ядер далёких галактик и сверхточной лунной навигации!",
        "An extraordinary science bonus: between lunar relay passes, Queqiao-2 links its 4.2 m dish with Earth radio telescopes via this VLBI receiver to form a ~400,000 km virtual radio telescope probing distant active galactic nuclei and testing deep-space astrometry!",
        "particle_physics", "Shanghai Astronomical Observatory / CNSA", "https://www.cnsa.gov.cn/"
      ),
      P(6, "comms",
        "Антенны командного радиоканала S-band TT&C", "S-Band TT&C Command & Telemetry Antennas",
        "Телеметрия S-band", "S-Band TT&C",
        "Спиральная и всенаправленные антенны S-диапазона (2.0 / 2.2 ГГц) для гарантированной связи с ЦУП Пекина",
        "Helical and omnidirectional S-band (2.0 / 2.2 GHz) command, ranging, and health telemetry antennas",
        [["Функция", "Управление аппаратом и доплер-траектория"], ["Надёжность", "Работает при любом положении корпуса"], ["Диапазон", "S-band (глубокий космос)"]],
        [["Function", "Commanding & Doppler orbit ranging"], ["Resilience", "Wide-beam safe-mode coverage"], ["Spectrum", "Deep-space S-band"]],
        "Служебный командно-измерительный канал, принимающий команды коррекции орбиты от китайской сети дальней космической связи (CDSN) и передающий телеметрию здоровья всех систем аппарата.",
        "Dedicated command-and-ranging link connecting Queqiao-2 with China's Deep Space Network (CDSN) for orbit maneuvers, health telemetry, and safe-mode recovery.",
        "rf_navigation", "CNSA Queqiao-2", "https://www.cnsa.gov.cn/"
      ),
      P(7, "power",
        "2 трёхсекционных крыла СБ и платформа CAST2000", "Twin 3-Panel Solar Wings & CAST2000 Bus",
        "Корпус и батареи", "CAST2000 & Solar",
        "Кубический корпус CAST2000 в золотистой каптоновой ЭВТИ с белыми радиаторами + 2 трёхсекционных крыла GaAs",
        "CAST2000 cubic gold-MLI bus with white side radiators + twin 3-panel GaAs articulated solar wings",
        [["Стартовая масса", "~1 200 кг"], ["Запуск", "20 марта 2024 (Чанчжэн-8)"], ["Срок работы", "Не менее 8 лет на орбите Луны"]],
        [["Launch mass", "~1,200 kg"], ["Launched", "March 20, 2024 (Long March 8)"], ["Design life", "8+ years at the Moon"]],
        "Компактная, высоконадёжная платформа Китайской академии космических технологий (CAST) с двумя симметричными крыльями СБ, обеспечивающая питание ретрансляторов и криоприёмников даже во время длительных затмений Луной.",
        "High-reliability CAST spacecraft bus wrapped in gold Kapton MLI with twin symmetrical 3-panel GaAs wings keeping relay transponders and scientific payloads powered across lunar eclipses.",
        "solar_wing", "CAST / CNSA", "https://www.cnsa.gov.cn/"
      ),
      P(8, "propulsion",
        "ДУ коррекции 24-часовой «замороженной» лунной орбиты", "Frozen Lunar Orbit Propulsion & RCS Unit",
        "Двигатель коррекции", "Lunar Orbit Engine",
        "Жидкостный маршевый двигатель торможения/коррекции с титановым соплом + 4 блока микродвигателей ориентации RCS",
        "Bi-propellant lunar orbit-insertion & maintenance thruster with titanium bell + 4 corner RCS quads",
        [["Орбита", "300 × 16 940 км (период 24 часа!)"], ["Особенность", "«Замороженная» орбита (почти не требует топлива!)"], ["Связь с Южным полюсом", "> 16 часов из каждых 24 ч"]],
        [["Orbit", "300 × 16,940 km (24-hour period!)"], ["Physics", "'Frozen' elliptical orbit (minimal fuel!)"], ["South Pole link", "> 16 hours out of every 24 h"]],
        "Умнейшее баллистическое решение: гравитационное поле Луны крайне неоднородно (масконы), из-за чего обычные орбиты быстро разрушаются. Этот двигатель вывел «Цюэцяо-2» на специальную наклонную «замороженную» 24-часовую орбиту с апоселением над Южным полюсом — спутник «висит» над обратной стороной Луны почти без затрат топлива!",
        "Clever orbital mechanics: lunar gravity is lumpy (mascons) and quickly destabilizes naive orbits. This engine inserted Queqiao-2 into a tilted 24-hour 'frozen' elliptical orbit with apolune over the South Pole — loitering over the Far Side for >16 hours daily with almost zero fuel.",
        "chemical_engine", "CNSA Lunar Relay Mission", "https://www.cnsa.gov.cn/"
      )
    ]
  };

  function getParts(modelKey) {
    return ANATOMY[modelKey] || [];
  }

  function getPart(modelKey, partId) {
    const list = ANATOMY[modelKey];
    if (!list) return null;
    const pid = Math.round(partId);
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === pid) return list[i];
    }
    return null;
  }

  function getCategoryInfo(cat, lang = "ru") {
    const c = CAT_LABELS[cat] || CAT_LABELS.structure;
    return { label: lang === "en" ? c.en : c.ru, color: c.color };
  }

  window.SpacecraftAnatomy = {
    ANATOMY,
    CAT_LABELS,
    getParts,
    getPart,
    getCategoryInfo,
    renderSchematicSVG
  };
})();
