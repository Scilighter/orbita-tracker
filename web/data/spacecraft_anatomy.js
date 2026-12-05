/**
 * ORBITA — Interactive 3D Hangar Anatomy Encyclopedia & Vector CAD Blueprint Generator
 * Museum-grade bilingual (RU / EN) technical dossiers for all 16 spacecraft platforms (135 components).
 * Every partId matches 1-to-1 with MeshBuilder.setPart(id) in web/js/spacecraft_models.js
 * and GLTF node extras.partId in web/assets/models/*.glb.
 * All external source URLs verified HTTP 200 OK.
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
    eva:       { ru: "Открытый космос",      en: "EVA & Spacesuit", color: "#38bdf8" }
  };

  /**
   * Generates a crisp, technically accurate CAD blueprint SVG for a subsystem family.
   * Explicit width/height attributes prevent flex-container collapse in Safari / macOS WKWebView.
   */
  function renderSchematicSVG(kind, lang = "ru") {
    const en = lang === "en";
    const t = (ruStr, enStr) => (en ? enStr : ruStr);
    const frameStart = `<svg class="anat-svg" width="340" height="176" viewBox="0 0 340 164" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Technical schematic">
      <defs>
        <pattern id="bpGrid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(56,189,248,0.11)" stroke-width="0.6"/>
        </pattern>
        <linearGradient id="cyanBeam" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.08"/>
        </linearGradient>
        <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.46"/>
          <stop offset="100%" stop-color="#b45309" stop-opacity="0.22"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="340" height="164" rx="10" fill="#07111e"/>
      <rect x="0" y="0" width="340" height="164" rx="10" fill="url(#bpGrid)"/>
      <rect x="4" y="4" width="332" height="156" rx="8" fill="none" stroke="rgba(56,189,248,0.26)" stroke-width="0.85" stroke-dasharray="4 3"/>
      <text x="12" y="15" fill="rgba(125,211,252,0.55)" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="7.2" letter-spacing="0.8">${t("СХЕМА УСТРОЙСТВА", "TECHNICAL SCHEMATIC")}</text>`;
    const frameEnd = `</svg>`;

    const txt = (x, y, s, anchor = "start", fill = "#bae6fd", size = 8.6) =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="${size}">${s}</text>`;

    let body = "";
    switch (kind) {
      case "solar_wing":
        body = `
          <rect x="26" y="46" width="154" height="13" rx="2" fill="rgba(56,189,248,0.20)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="26" y="62" width="154" height="14" rx="2" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="26" y="79" width="154" height="14" rx="2" fill="rgba(52,211,153,0.24)" stroke="#34d399" stroke-width="1"/>
          <rect x="26" y="96" width="154" height="17" rx="2" fill="rgba(148,163,184,0.18)" stroke="#94a3b8" stroke-width="1"/>
          <path d="M55 24 L68 41 M95 24 L108 41 M135 24 L148 41" stroke="#fde047" stroke-width="1.3" stroke-dasharray="3 2"/>
          <polygon points="68,43 64,36 71,38" fill="#fde047"/>
          <polygon points="108,43 104,36 111,38" fill="#fde047"/>
          <polygon points="148,43 144,36 151,38" fill="#fde047"/>
          <circle cx="24" cy="105" r="9" fill="#0c1d31" stroke="#38bdf8" stroke-width="1.2"/>
          <circle cx="24" cy="105" r="3" fill="#fbbf24"/>
          ${txt(190, 56, t("Кварцевое стекло (защита)", "Quartz coverglass (rad shield)"), "start", "#bae6fd", 8.2)}
          ${txt(190, 72, "InGaP / GaAs (1.9 / 1.4 eV)", "start", "#fde68a", 8.2)}
          ${txt(190, 89, t("Нижний слой Ge (0.67 eV)", "Bottom Ge layer (0.67 eV)"), "start", "#6ee7b7", 8.2)}
          ${txt(190, 108, t("Углепластик / Каптон", "CFRP honeycomb / Kapton"), "start", "#cbd5e1", 8.2)}
          ${txt(170, 146, t("Поток Солнца ~1361 Вт/м² · Поворотный привод слежения", "Solar flux ~1361 W/m² · Rotary Sun-tracking drive"), "middle", "#7dd3fc", 8.2)}
        `;
        break;
      case "hall_thruster":
        body = `
          <rect x="42" y="42" width="96" height="80" rx="4" fill="rgba(148,163,184,0.14)" stroke="#94a3b8" stroke-width="1.1"/>
          <rect x="64" y="54" width="74" height="14" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="64" y="96" width="74" height="14" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="64" y="72" width="56" height="20" rx="2" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1"/>
          <path d="M138 56 L305 34 L305 130 L138 108 Z" fill="url(#cyanBeam)"/>
          <path d="M126 32 L146 32 L152 46" fill="none" stroke="#f59e0b" stroke-width="1.6"/>
          <circle cx="152" cy="48" r="3" fill="#fde047"/>
          <line x1="20" y1="82" x2="62" y2="82" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2"/>
          ${txt(18, 74, "Xe / Ar / Kr", "start", "#7dd3fc", 8.2)}
          ${txt(156, 32, t("Катод-нейтрализатор (e⁻)", "Hollow cathode (e⁻)"), "start", "#fde68a", 8.2)}
          ${txt(94, 85, t("Анод + B", "Anode + B"), "middle", "#bae6fd", 8.2)}
          ${txt(222, 79, t("Плазменная струя", "Ion Exhaust Plume"), "middle", "#e0f2fe", 9.2)}
          ${txt(222, 93, t("v ≈ 15–25 км/с · Isp 1500–2500 с", "v ≈ 15–25 km/s · Isp 1500–2500 s"), "middle", "#7dd3fc", 7.8)}
          ${txt(170, 146, t("Керамический канал BN-SiO₂ + магнитное поле ускоряет ионы", "BN-SiO₂ ceramic channel + magnetic field accelerates ions"), "middle", "#cbd5e1", 8.2)}
        `;
        break;
      case "chemical_engine":
        body = `
          <rect x="26" y="42" width="46" height="28" rx="10" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.1"/>
          <rect x="26" y="92" width="46" height="28" rx="10" fill="rgba(251,146,60,0.22)" stroke="#fb923c" stroke-width="1.1"/>
          <path d="M72 56 L104 72 M72 106 L104 90" stroke="#cbd5e1" stroke-width="1.3"/>
          <path d="M104 62 Q132 58 148 72 L158 72 Q196 52 246 42 L246 122 Q196 112 158 92 L148 92 Q132 106 104 102 Z" fill="rgba(148,163,184,0.20)" stroke="#e2e8f0" stroke-width="1.2"/>
          <path d="M246 46 L316 32 L316 132 L246 118 Z" fill="url(#cyanBeam)" opacity="0.72"/>
          ${txt(49, 59, t("Топливо", "Fuel"), "middle", "#7dd3fc", 8)}
          ${txt(49, 109, t("Окисл.", "Oxid."), "middle", "#fdba74", 8)}
          ${txt(126, 46, t("Камера сгорания", "Combustion chamber"), "middle", "#fde68a", 8.2)}
          ${txt(214, 36, t("Сопло Лаваля", "Bell nozzle"), "middle", "#cbd5e1", 8.2)}
          ${txt(170, 146, t("Высокая тяга (10–420 Н) для быстрых орбитальных манёвров", "High thrust (10–420 N) for rapid orbital maneuvers"), "middle", "#94a3b8", 8.2)}
        `;
        break;
      case "phased_array":
        body = `
          <rect x="34" y="34" width="128" height="94" rx="4" fill="rgba(56,189,248,0.10)" stroke="#38bdf8" stroke-width="1.2"/>
          ${[0,1,2,3].map(r => [0,1,2,3,4].map(c =>
            `<rect x="${42+c*23}" y="${42+r*20.5}" width="17" height="14.5" rx="2" fill="rgba(34,211,238,0.24)" stroke="#22d3ee" stroke-width="0.8"/>`
          ).join("")).join("")}
          <path d="M166 82 L292 40 M166 82 L302 82 M166 82 L292 124" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 2"/>
          <path d="M218 56 A55 55 0 0 1 218 108" fill="none" stroke="#fbbf24" stroke-width="1.4"/>
          <path d="M256 44 A92 92 0 0 1 256 120" fill="none" stroke="#fbbf24" stroke-width="1" opacity="0.65"/>
          ${txt(98, 28, t("Матрица ячеек с фазовращателями", "Phased T/R cell matrix"), "middle", "#bae6fd", 8.1)}
          ${txt(250, 32, t("Электронный луч ±55°", "Electronic beam ±55°"), "middle", "#fde68a", 8.2)}
          ${txt(170, 148, t("Мгновенный поворот луча электроникой — без единого мотора", "Microsecond electronic beam steering with zero moving parts"), "middle", "#94a3b8", 8.2)}
        `;
        break;
      case "parabolic_dish":
        body = `
          <path d="M88 28 Q34 82 88 136" fill="none" stroke="#fbbf24" stroke-width="2.5"/>
          <path d="M88 28 Q42 82 88 136" fill="none" stroke="rgba(251,191,36,0.34)" stroke-width="1" stroke-dasharray="3 2"/>
          <line x1="78" y1="44" x2="156" y2="82" stroke="#94a3b8" stroke-width="1.2"/>
          <line x1="78" y1="120" x2="156" y2="82" stroke="#94a3b8" stroke-width="1.2"/>
          <rect x="150" y="75" width="16" height="14" rx="2" fill="rgba(251,146,60,0.38)" stroke="#fb923c" stroke-width="1.1"/>
          <path d="M296 48 L72 48 L150 80 M296 82 L61 82 M296 116 L72 116 L150 84" fill="none" stroke="#38bdf8" stroke-width="1.15" stroke-dasharray="4 2"/>
          ${txt(42, 26, t("Зеркало-параболоид", "Parabolic reflector"), "start", "#fde68a", 8.2)}
          ${txt(158, 66, t("Облучатель в фокусе", "Focal feed horn"), "start", "#fdba74", 8.2)}
          ${txt(242, 40, t("Плоская радиоволна", "Collimated RF wave"), "middle", "#7dd3fc", 8.2)}
          ${txt(170, 150, t("Собирает слабый радиосигнал в одну точку (усиление 35–48 дБи)", "Focuses weak deep-space radio waves to a single point (35–48 dBi)"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "laser_isl":
        body = `
          <rect x="26" y="56" width="52" height="52" rx="4" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.1"/>
          <line x1="78" y1="82" x2="128" y2="82" stroke="#34d399" stroke-width="2"/>
          <line x1="118" y1="68" x2="138" y2="96" stroke="#fbbf24" stroke-width="2.2"/>
          <ellipse cx="164" cy="82" rx="6" ry="24" fill="rgba(52,211,153,0.30)" stroke="#34d399" stroke-width="1.3"/>
          <path d="M170 68 L314 78 L314 86 L170 96 Z" fill="rgba(52,211,153,0.34)"/>
          <line x1="170" y1="82" x2="318" y2="82" stroke="#34d399" stroke-width="1.6"/>
          ${txt(52, 85, "1550 nm", "middle", "#bae6fd", 8.4)}
          ${txt(52, 46, t("ИК-лазер", "IR Laser"), "middle", "#bae6fd", 8.2)}
          ${txt(128, 46, t("Пьезозеркало", "Steering mirror"), "middle", "#fde68a", 8.2)}
          ${txt(245, 64, t("Узкий луч 10–100 Гбит/с", "Narrow 10–100 Gbps beam"), "middle", "#6ee7b7", 8.3)}
          ${txt(170, 146, t("В вакууме лазер идёт на 47% быстрее наземного оптоволокна", "In vacuum, laser light travels 47% faster than terrestrial fiber"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "optical_telescope":
        body = `
          <rect x="44" y="34" width="194" height="92" rx="3" fill="rgba(148,163,184,0.09)" stroke="#94a3b8" stroke-width="1.1"/>
          <path d="M62 42 Q76 80 62 118" fill="none" stroke="#38bdf8" stroke-width="3.2"/>
          <rect x="57" y="73" width="14" height="14" fill="#07111e"/>
          <path d="M196 65 Q188 80 196 95" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
          <line x1="204" y1="34" x2="196" y2="65" stroke="#64748b" stroke-width="1"/>
          <line x1="204" y1="126" x2="196" y2="95" stroke="#64748b" stroke-width="1"/>
          <path d="M310 52 L67 52 L191 73 L34 80 M310 108 L67 108 L191 87 L34 80" fill="none" stroke="#34d399" stroke-width="1.15" stroke-dasharray="4 2"/>
          <rect x="20" y="67" width="14" height="26" rx="2" fill="rgba(167,139,250,0.32)" stroke="#a78bfa" stroke-width="1.1"/>
          ${txt(27, 56, t("Сенсор", "Sensor"), "middle", "#c4b5fd", 7.8)}
          ${txt(78, 28, t("Главное зеркало", "Primary mirror"), "start", "#7dd3fc", 8.2)}
          ${txt(196, 28, t("Вторичное", "Secondary"), "middle", "#fde68a", 8.2)}
          ${txt(280, 44, t("Свет цели", "Target light"), "middle", "#6ee7b7", 8.2)}
          ${txt(170, 148, t("Двухзеркальная схема Ричи–Кретьена / Кассегрена", "Two-mirror Ritchey–Chrétien / Cassegrain optical path"), "middle", "#94a3b8", 8.2)}
        `;
        break;
      case "sar_radar":
        body = `
          <rect x="44" y="28" width="66" height="16" rx="2" transform="rotate(24 77 36)" fill="rgba(56,189,248,0.30)" stroke="#38bdf8" stroke-width="1.2"/>
          <path d="M88 46 L256 118 L174 128 L72 52 Z" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1" stroke-dasharray="4 2"/>
          <path d="M126 128 Q210 114 316 128" fill="none" stroke="#34d399" stroke-width="2"/>
          <path d="M150 100 Q176 92 198 100" fill="none" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="2 2"/>
          ${txt(126, 36, t("Антенна радара (боковой обзор ~35°)", "Side-looking radar (~35° off-nadir)"), "start", "#bae6fd", 8.2)}
          ${txt(242, 86, t("Видит сквозь тучи и ночь", "Sees through clouds & night"), "middle", "#fde68a", 8.2)}
          ${txt(215, 146, t("Активная радиолокация льда и рельефа", "Active microwave radar mapping of ice & terrain"), "middle", "#6ee7b7", 8.2)}
        `;
        break;
      case "radiometer_mw":
        body = `
          <rect x="132" y="24" width="46" height="24" rx="3" fill="rgba(148,163,184,0.22)" stroke="#cbd5e1" stroke-width="1.1"/>
          <path d="M108 58 Q144 48 164 80" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
          <ellipse cx="155" cy="118" rx="88" ry="18" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="4 2"/>
          <line x1="155" y1="48" x2="155" y2="118" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 3"/>
          <line x1="138" y1="68" x2="232" y2="112" stroke="#fbbf24" stroke-width="1.3"/>
          <line x1="138" y1="68" x2="78" y2="112" stroke="#fbbf24" stroke-width="1.3" opacity="0.5"/>
          ${txt(188, 38, t("Вращение 25 об/мин", "25 rpm conical scan"), "start", "#bae6fd", 8.2)}
          ${txt(196, 78, t("Угол 53° (конус)", "53° conical sweep"), "start", "#fde68a", 8.2)}
          ${txt(170, 150, t("Улавливает микроволны O₂ и H₂O сквозь облака (10–183 ГГц)", "Senses O₂ & H₂O microwaves through clouds (10–183 GHz)"), "middle", "#7dd3fc", 8.1)}
        `;
        break;
      case "radiator_thermal":
        body = `
          <rect x="30" y="42" width="76" height="76" rx="4" fill="url(#goldFoil)" stroke="#fbbf24" stroke-width="1.2"/>
          <path d="M106 56 L194 56 L194 104 L106 104" fill="none" stroke="#38bdf8" stroke-width="2"/>
          <rect x="148" y="34" width="66" height="90" rx="3" fill="rgba(186,230,253,0.15)" stroke="#bae6fd" stroke-width="1.2"/>
          ${[48,64,80,96,112].map(y => `<line x1="152" y1="${y}" x2="210" y2="${y}" stroke="#7dd3fc" stroke-width="1"/>`).join("")}
          ${[52,78,104].map(y => `<path d="M222 ${y} Q238 ${y-8} 254 ${y} T286 ${y}" fill="none" stroke="#f87171" stroke-width="1.35"/>`).join("")}
          ${txt(68, 78, t("Отсек", "Module"), "middle", "#fde68a", 8.2)}
          ${txt(68, 92, t("в ЭВТИ", "+ MLI foil"), "middle", "#fbbf24", 8)}
          ${txt(181, 28, t("Радиатор", "Radiator"), "middle", "#bae6fd", 8.2)}
          ${txt(266, 38, t("ИК-излучение в космос", "IR heat to 3 K space"), "middle", "#fca5a5", 8.2)}
          ${txt(170, 148, t("В вакууме нет воздуха — тепло уходит только излучением", "No air convection in space — heat escapes only as IR light"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "star_tracker":
        body = `
          <polygon points="104,48 164,34 164,116 104,102" fill="rgba(148,163,184,0.16)" stroke="#94a3b8" stroke-width="1.2"/>
          <rect x="52" y="54" width="52" height="42" rx="3" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.2"/>
          <ellipse cx="104" cy="75" rx="4" ry="18" fill="rgba(52,211,153,0.42)" stroke="#34d399" stroke-width="1.2"/>
          ${[[210,42],[246,62],[288,46],[232,96],[278,108],[308,78]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#fde047"/>`).join("")}
          <polygon points="210,42 246,62 232,96" fill="none" stroke="rgba(56,189,248,0.65)" stroke-width="1" stroke-dasharray="3 2"/>
          <line x1="164" y1="62" x2="210" y2="42" stroke="#38bdf8" stroke-width="0.9" opacity="0.6"/>
          <line x1="164" y1="88" x2="232" y2="96" stroke="#38bdf8" stroke-width="0.9" opacity="0.6"/>
          ${txt(78, 78, t("Камера", "CMOS"), "middle", "#bae6fd", 8.5)}
          ${txt(134, 28, t("Бленда от Солнца", "Sun-shade baffle"), "middle", "#cbd5e1", 8.2)}
          ${txt(260, 28, t("Карта созвездий", "Star catalog match"), "middle", "#fde047", 8.2)}
          ${txt(170, 146, t("Узнаёт рисунок звёзд → точность наведения до 1–5 угл. секунд", "Matches star triangles → 1–5 arcsecond 3-axis attitude lock"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "pressurized_module":
        body = `
          <rect x="46" y="34" width="210" height="88" rx="22" fill="rgba(148,163,184,0.12)" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 2"/>
          <rect x="58" y="46" width="186" height="64" rx="14" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.6"/>
          <rect x="80" y="54" width="42" height="48" rx="2" fill="rgba(251,191,36,0.20)" stroke="#fbbf24" stroke-width="0.9"/>
          <rect x="130" y="54" width="42" height="48" rx="2" fill="rgba(52,211,153,0.20)" stroke="#34d399" stroke-width="0.9"/>
          <rect x="180" y="54" width="42" height="48" rx="2" fill="rgba(167,139,250,0.20)" stroke="#a78bfa" stroke-width="0.9"/>
          <rect x="256" y="61" width="30" height="34" rx="3" fill="rgba(226,232,240,0.20)" stroke="#e2e8f0" stroke-width="1.2"/>
          ${txt(152, 27, t("Противометеоритный экран Уиппла", "Whipple micrometeoroid shield"), "middle", "#cbd5e1", 8.2)}
          ${txt(152, 81, t("Земное давление 1 атм (N₂+O₂)", "1 atm breathable air (N₂+O₂)"), "middle", "#e0f2fe", 8.4)}
          ${txt(272, 54, t("Стыковка", "Docking"), "middle", "#fde68a", 8)}
          ${txt(170, 148, t("Прочный герметичный корпус + научные и жилые стойки", "Pressurized aluminum hull + modular science & crew racks"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "robotic_arm":
        body = `
          <circle cx="52" cy="108" r="10" fill="#0c1d31" stroke="#fbbf24" stroke-width="1.6"/>
          <line x1="60" y1="102" x2="154" y2="48" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
          <circle cx="162" cy="44" r="11" fill="#0c1d31" stroke="#38bdf8" stroke-width="1.8"/>
          <line x1="171" y1="48" x2="266" y2="102" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
          <circle cx="274" cy="108" r="10" fill="#0c1d31" stroke="#fbbf24" stroke-width="1.6"/>
          ${txt(52, 131, t("Захват (конец А)", "Grapple end A"), "middle", "#fde68a", 8)}
          ${txt(162, 26, t("Моторизованный «локоть» (7 осей)", "7-axis motorized elbow joint"), "middle", "#7dd3fc", 8.2)}
          ${txt(274, 131, t("Захват (конец Б)", "Grapple end B"), "middle", "#fde68a", 8)}
          ${txt(170, 150, t("Углепластиковые стрелы «шагают» по разъёмам станции", "Carbon-fiber booms 'inchworm' end-over-end across fixtures"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "particle_physics":
        body = `
          <rect x="86" y="30" width="160" height="20" rx="2" fill="rgba(56,189,248,0.20)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="86" y="56" width="160" height="28" rx="2" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1"/>
          <rect x="86" y="90" width="160" height="24" rx="2" fill="rgba(167,139,250,0.24)" stroke="#a78bfa" stroke-width="1"/>
          <path d="M148 16 Q160 66 194 114" fill="none" stroke="#34d399" stroke-width="2"/>
          <path d="M186 16 Q176 66 140 114" fill="none" stroke="#f472b6" stroke-width="2" stroke-dasharray="4 2"/>
          ${txt(254, 43, t("Трекер / Коллим.", "Tracker / Collim."), "start", "#7dd3fc", 8)}
          ${txt(254, 73, t("Магнит / Датчик", "Magnet / Sensor"), "start", "#fde68a", 8)}
          ${txt(254, 105, t("Калориметр E", "Calorimeter E"), "start", "#c4b5fd", 8)}
          ${txt(170, 146, t("Измеряет заряд, траекторию и энергию космических частиц", "Measures charge, trajectory & energy of cosmic particles"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "eva_suit":
        body = `
          <rect x="78" y="34" width="56" height="68" rx="14" fill="rgba(226,232,240,0.18)" stroke="#e2e8f0" stroke-width="1.4"/>
          <rect x="134" y="38" width="42" height="64" rx="6" fill="rgba(56,189,248,0.20)" stroke="#38bdf8" stroke-width="1.2"/>
          <path d="M84 34 A22 22 0 0 1 128 34" fill="rgba(251,191,36,0.34)" stroke="#fbbf24" stroke-width="1.4"/>
          <line x1="134" y1="38" x2="134" y2="102" stroke="#34d399" stroke-width="2" stroke-dasharray="3 2"/>
          <rect x="64" y="54" width="14" height="24" rx="2" fill="rgba(34,211,238,0.32)" stroke="#22d3ee" stroke-width="1"/>
          ${txt(61, 48, t("Пульт OLED", "OLED panel"), "end", "#67e8f9", 8)}
          ${txt(106, 22, t("Золотой щиток", "24k Gold Visor"), "middle", "#fde68a", 8.2)}
          ${txt(186, 56, t("Задний люк-ранец СЖО", "Rear-entry PLSS door"), "start", "#7dd3fc", 8.2)}
          ${txt(186, 72, t("40 кПа O₂ · Вода · LiOH", "40 kPa O₂ · Water · LiOH"), "start", "#bae6fd", 8)}
          ${txt(186, 88, t("Алюминиевая кираса", "Aluminum hard torso"), "start", "#e2e8f0", 8.2)}
          ${txt(170, 146, t("Космонавт «входит» сзади за 3–5 мин · Автономность до 8 ч", "Self-donning rear hatch in 3–5 min · Up to 8 h autonomy"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "rf_navigation":
        body = `
          <path d="M62 82 Q76 48 90 82 T118 82 T146 82 T174 82" fill="none" stroke="#fbbf24" stroke-width="2.2"/>
          <rect x="34" y="52" width="28" height="60" rx="3" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.2"/>
          <path d="M188 54 A36 36 0 0 1 188 110 M208 42 A54 54 0 0 1 208 122 M228 30 A72 72 0 0 1 228 134" fill="none" stroke="#22d3ee" stroke-width="1.2" opacity="0.85"/>
          ${txt(48, 84, "RF", "middle", "#bae6fd", 9)}
          ${txt(118, 42, t("Спиральный / дипольный излучатель", "Helical / Dipole element"), "middle", "#fde68a", 8.2)}
          ${txt(268, 76, t("Круговая поляризация", "Circular polarization"), "middle", "#67e8f9", 8.2)}
          ${txt(268, 90, "L / VHF / 406 MHz", "middle", "#bae6fd", 8)}
          ${txt(170, 148, t("Устойчивый радиоприём при любом повороте антенны", "Orientation-independent radio reception across orbit"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "grapple_fixture":
        body = `
          <circle cx="122" cy="80" r="38" fill="rgba(148,163,184,0.16)" stroke="#cbd5e1" stroke-width="1.6"/>
          <circle cx="122" cy="80" r="22" fill="rgba(56,189,248,0.20)" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="4 2"/>
          <circle cx="122" cy="80" r="7" fill="#fbbf24"/>
          <path d="M174 80 L236 80" stroke="#34d399" stroke-width="1.8" stroke-dasharray="4 2"/>
          <rect x="236" y="60" width="44" height="40" rx="4" fill="rgba(52,211,153,0.20)" stroke="#34d399" stroke-width="1.2"/>
          ${txt(122, 30, t("Ферромагнитная пластина", "Ferromagnetic target plate"), "middle", "#bae6fd", 8.2)}
          ${txt(258, 83, t("Буксир", "Servicer"), "middle", "#6ee7b7", 8.2)}
          ${txt(170, 148, t("Магнитная стыковка буксира для безопасного сведения с орбиты", "Magnetic capture target for active end-of-life deorbiting"), "middle", "#94a3b8", 8.1)}
        `;
        break;
      case "iss_core_rus":
        body = `
          <rect x="26" y="54" width="96" height="48" rx="8" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="132" y="50" width="118" height="56" rx="10" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="1.4"/>
          <line x1="122" y1="78" x2="132" y2="78" stroke="#e2e8f0" stroke-width="4"/>
          <path d="M250 64 L274 56 L274 70 L250 68 Z M250 88 L274 86 L274 100 L250 92 Z" fill="rgba(251,146,60,0.34)" stroke="#fb923c" stroke-width="1.1"/>
          <path d="M274 58 L314 50 L314 74 L274 68 Z M274 88 L314 82 L314 106 L274 98 Z" fill="url(#cyanBeam)" opacity="0.65"/>
          <line x1="240" y1="50" x2="240" y2="34" stroke="#cbd5e1" stroke-width="1.2"/>
          <circle cx="240" cy="31" r="4" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.2"/>
          ${txt(74, 81, t("ФГБ «Заря»", "Zarya (Fuel)"), "middle", "#bae6fd", 8.2)}
          ${txt(191, 81, t("СМ «Звезда» (дом)", "Zvezda (Crew)"), "middle", "#fde68a", 8.2)}
          ${txt(240, 24, t("Кормовой огонь", "Aft strobe"), "middle", "#e0f2fe", 7.6)}
          ${txt(292, 120, t("2× С5.80", "Reboost"), "middle", "#fdba74", 7.8)}
          ${txt(170, 148, t("Топливный склад + жилой блок + двигатели коррекции орбиты", "Propellant storage + living quarters + orbit reboost engines"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "nauka_era":
        body = `
          <rect x="44" y="48" width="176" height="58" rx="12" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <circle cx="256" cy="77" r="24" fill="rgba(251,191,36,0.20)" stroke="#fbbf24" stroke-width="1.4"/>
          <line x1="220" y1="77" x2="232" y2="77" stroke="#e2e8f0" stroke-width="4"/>
          <circle cx="256" cy="53" r="4" fill="#fde68a"/>
          <circle cx="256" cy="101" r="4" fill="#fde68a"/>
          <circle cx="280" cy="77" r="4" fill="#fde68a"/>
          <path d="M84 48 L128 28 L174 48" fill="none" stroke="#34d399" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="128" cy="28" r="4.5" fill="#07111e" stroke="#34d399" stroke-width="1.5"/>
          <rect x="78" y="106" width="38" height="16" rx="3" fill="rgba(167,139,250,0.26)" stroke="#a78bfa" stroke-width="1"/>
          ${txt(132, 80, t("Лаборатория «Наука» (70 м³)", "Nauka Science Lab (70 m³)"), "middle", "#bae6fd", 8.2)}
          ${txt(128, 20, t("Робот ERA (11,3 м)", "ERA Arm (11.3 m)"), "middle", "#6ee7b7", 8)}
          ${txt(256, 40, t("Узел «Причал»", "Prichal Node"), "middle", "#fde68a", 8)}
          ${txt(126, 118, t("Научный шлюз", "Science airlock"), "start", "#c4b5fd", 7.8)}
          ${txt(170, 148, t("Научные стойки, шлюз, шагающий робот ERA и 6-портовый узел", "Science racks, airlock, walking ERA arm & 6-port docking sphere"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "soyuz_ship":
        body = `
          <circle cx="84" cy="78" r="24" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.4"/>
          <path d="M108 60 L152 54 L152 102 L108 96 Z" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1.4"/>
          <rect x="152" y="58" width="84" height="40" rx="4" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="1.4"/>
          <rect x="172" y="24" width="44" height="34" rx="2" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="172" y="98" width="44" height="34" rx="2" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1"/>
          <line x1="44" y1="78" x2="60" y2="78" stroke="#e2e8f0" stroke-width="2.4"/>
          ${txt(84, 81, t("БО", "Orb."), "middle", "#bae6fd", 8.2)}
          ${txt(130, 81, t("СА", "Desc."), "middle", "#fde68a", 8.2)}
          ${txt(194, 81, t("ПАО", "Prop."), "middle", "#6ee7b7", 8.2)}
          ${txt(84, 44, t("Бытовой", "Orbital"), "middle", "#7dd3fc", 7.8)}
          ${txt(130, 44, t("Капсула", "Capsule"), "middle", "#fde68a", 7.8)}
          ${txt(244, 72, t("Крылья СБ", "Solar wings"), "start", "#bae6fd", 7.8)}
          ${txt(244, 88, t("Двигатели", "Thrusters"), "start", "#6ee7b7", 7.8)}
          ${txt(170, 148, t("Трёхсекционный корабль: бытовой отсек, капсула возврата, ПАО", "3-module spacecraft: orbital bay, re-entry capsule & service module"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "airlock_node":
        body = `
          <rect x="116" y="60" width="96" height="44" rx="8" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.5"/>
          <rect x="44" y="66" width="62" height="32" rx="6" fill="rgba(251,191,36,0.20)" stroke="#fbbf24" stroke-width="1.3"/>
          <line x1="106" y1="82" x2="116" y2="82" stroke="#e2e8f0" stroke-width="3"/>
          <circle cx="62" cy="60" r="6" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1"/>
          <circle cx="78" cy="60" r="6" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1"/>
          <polygon points="146,24 182,24 190,60 138,60" fill="rgba(148,163,184,0.18)" stroke="#cbd5e1" stroke-width="1.2"/>
          <path d="M164 24 L164 14 M152 14 Q164 6 176 14" fill="none" stroke="#34d399" stroke-width="1.6"/>
          ${txt(164, 85, t("Узел Unity (6 люков)", "Unity Node (6 ports)"), "middle", "#bae6fd", 8.1)}
          ${txt(75, 85, t("Шлюз Quest", "Quest Lock"), "middle", "#fde68a", 8.0)}
          ${txt(200, 44, t("Ферма Z1 + 4 гиродина", "Z1 Truss + 4 CMGs"), "start", "#cbd5e1", 7.8)}
          ${txt(75, 114, t("Баллоны O₂/N₂", "O₂/N₂ tanks"), "middle", "#94a3b8", 7.6)}
          ${txt(170, 148, t("Перекрёсток сегментов, шлюз выхода в космос и маховики ориентации", "Segment hub, US spacewalk airlock & attitude gyroscopes"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "cupola_beam":
        body = `
          <rect x="86" y="34" width="166" height="44" rx="10" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <path d="M128 78 L142 108 L196 108 L210 78 Z" fill="rgba(34,211,238,0.28)" stroke="#67e8f9" stroke-width="1.8"/>
          <line x1="150" y1="78" x2="156" y2="108" stroke="#cbd5e1" stroke-width="1.2"/>
          <line x1="188" y1="78" x2="182" y2="108" stroke="#cbd5e1" stroke-width="1.2"/>
          <ellipse cx="48" cy="56" rx="24" ry="20" fill="rgba(251,191,36,0.20)" stroke="#fbbf24" stroke-width="1.4" stroke-dasharray="4 2"/>
          <line x1="72" y1="56" x2="86" y2="56" stroke="#e2e8f0" stroke-width="3"/>
          <path d="M148 112 L169 128 L190 112" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="3 2"/>
          ${txt(169, 59, t("Tranquility (очистка воздуха и воды)", "Tranquility (Life Support)"), "middle", "#bae6fd", 8.0)}
          ${txt(48, 90, t("BEAM (кевлар)", "BEAM (Kevlar)"), "middle", "#fde68a", 7.8)}
          ${txt(169, 97, t("Cupola (7 окон)", "Cupola (7 panes)"), "middle", "#e0f2fe", 7.8)}
          ${txt(258, 59, t("Шлюз Bishop", "Bishop lock"), "start", "#cbd5e1", 7.8)}
          ${txt(170, 148, t("Прозрачный 4-слойный кварцевый купол лицом к Земле + пульт робота", "4-pane fused-silica dome facing Earth + Canadarm2 control deck"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "intl_labs":
        body = `
          <rect x="26" y="54" width="94" height="44" rx="8" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.3"/>
          <rect x="128" y="56" width="60" height="40" rx="6" fill="rgba(148,163,184,0.18)" stroke="#cbd5e1" stroke-width="1.3"/>
          <rect x="196" y="54" width="88" height="44" rx="8" fill="rgba(167,139,250,0.18)" stroke="#a78bfa" stroke-width="1.3"/>
          <rect x="220" y="102" width="54" height="16" rx="2" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1.1"/>
          <line x1="252" y1="54" x2="252" y2="34" stroke="#cbd5e1" stroke-width="1.2"/>
          <circle cx="252" cy="31" r="4.5" fill="#22c55e" stroke="#86efac" stroke-width="1.2"/>
          ${txt(73, 79, t("Destiny (США)", "Destiny (US)"), "middle", "#bae6fd", 8.0)}
          ${txt(158, 79, "Harmony", "middle", "#e2e8f0", 8.0)}
          ${txt(240, 79, t("Columbus (ESA)", "Columbus (ESA)"), "middle", "#c4b5fd", 8.0)}
          ${txt(247, 130, t("Палуба Bartolomeo", "Bartolomeo porch"), "middle", "#fde68a", 7.8)}
          ${txt(252, 22, t("Зелёный огонь (право)", "Starboard green"), "middle", "#86efac", 7.6)}
          ${txt(170, 148, t("Главные научные стойки + европейская внешняя палуба приборов", "Main microgravity lab racks + external European payload deck"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "kibo_ef":
        body = `
          <rect x="108" y="54" width="128" height="52" rx="10" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="148" y="24" width="48" height="30" rx="5" fill="rgba(148,163,184,0.18)" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="34" y="64" width="74" height="34" rx="3" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="4 2"/>
          <line x1="216" y1="54" x2="216" y2="34" stroke="#cbd5e1" stroke-width="1.2"/>
          <circle cx="216" cy="31" r="4.5" fill="#ef4444" stroke="#fca5a5" stroke-width="1.2"/>
          ${txt(172, 83, t("Kibo (Япония, 11,2 м)", "Kibo (JAXA, 11.2 m)"), "middle", "#bae6fd", 8.1)}
          ${txt(172, 42, t("Склад", "Logistics"), "middle", "#e2e8f0", 7.8)}
          ${txt(71, 84, t("Палуба EF", "Exposed EF"), "middle", "#fde68a", 8.0)}
          ${txt(224, 29, t("Красный огонь (лево)", "Port red strobe"), "start", "#fca5a5", 7.6)}
          ${txt(170, 148, t("Крупнейший зал МКС + открытая «веранда» для вакуумных приборов", "Largest ISS room + open-vacuum porch for external payloads"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "crew_dragon":
        body = `
          <path d="M62 66 L142 46 L142 110 L62 90 Z" fill="rgba(226,232,240,0.20)" stroke="#e2e8f0" stroke-width="1.5"/>
          <rect x="142" y="46" width="112" height="64" rx="4" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="150" y="52" width="96" height="22" rx="2" fill="rgba(34,211,238,0.28)" stroke="#22d3ee" stroke-width="0.9"/>
          <line x1="48" y1="78" x2="62" y2="78" stroke="#fbbf24" stroke-width="4"/>
          <path d="M138 46 L138 110" stroke="#fb923c" stroke-width="2.4"/>
          ${txt(102, 81, t("Капсула (4 чел.)", "Capsule (4 crew)"), "middle", "#f8fafc", 7.9)}
          ${txt(198, 66, t("Солнечная обшивка", "Bonded solar skin"), "middle", "#67e8f9", 7.8)}
          ${txt(198, 96, t("Багажник (Trunk)", "Unpressurized trunk"), "middle", "#bae6fd", 8.0)}
          ${txt(50, 56, t("Стыковка", "Docking"), "middle", "#fde68a", 7.6)}
          ${txt(136, 126, t("Теплощит PICA-X", "PICA-X shield"), "middle", "#fdba74", 7.8)}
          ${txt(170, 148, t("Многоразовая капсула экипажа + негерметичный багажник с СБ", "Reusable crew capsule + solar-coated cargo trunk"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "irosa_rollout":
        body = `
          <rect x="36" y="44" width="248" height="72" rx="3" fill="rgba(251,191,36,0.12)" stroke="#fbbf24" stroke-width="1" stroke-dasharray="4 3"/>
          <polygon points="56,50 232,38 232,102 56,110" fill="rgba(56,189,248,0.26)" stroke="#38bdf8" stroke-width="1.6"/>
          <ellipse cx="234" cy="70" rx="10" ry="32" fill="rgba(34,211,238,0.34)" stroke="#67e8f9" stroke-width="1.4"/>
          <line x1="56" y1="54" x2="232" y2="42" stroke="#e2e8f0" stroke-width="1.5"/>
          <line x1="56" y1="106" x2="232" y2="98" stroke="#e2e8f0" stroke-width="1.5"/>
          ${txt(144, 76, t("Новое полотно GaAs (~30% КПД)", "New GaAs blanket (~30% eff.)"), "middle", "#e0f2fe", 8.2)}
          ${txt(254, 62, t("Рулон", "Coiled"), "start", "#67e8f9", 7.8)}
          ${txt(254, 75, t("iROSA", "rollout"), "start", "#67e8f9", 7.8)}
          ${txt(160, 128, t("Старое крыло SAW сзади", "Legacy SAW wing behind"), "middle", "#fde68a", 7.8)}
          ${txt(170, 148, t("Разворачивается упругими лентами без моторов (+30% мощности МКС)", "Unrolls via stored elastic boom energy with zero motors (+30% power)"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "cygnus_ultraflex":
        body = `
          <rect x="96" y="58" width="96" height="44" rx="8" fill="rgba(226,232,240,0.18)" stroke="#e2e8f0" stroke-width="1.4"/>
          <rect x="192" y="64" width="38" height="32" rx="4" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1.4"/>
          <line x1="211" y1="64" x2="211" y2="48" stroke="#cbd5e1" stroke-width="2.2"/>
          <line x1="211" y1="96" x2="211" y2="112" stroke="#cbd5e1" stroke-width="2.2"/>
          <circle cx="211" cy="34" r="18" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1.4"/>
          <circle cx="211" cy="126" r="18" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1.4"/>
          <path d="M62 80 L96 80" stroke="#34d399" stroke-width="2" stroke-dasharray="3 2"/>
          ${txt(144, 83, t("Грузовой отсек", "Pressurized cargo"), "middle", "#f8fafc", 8.0)}
          ${txt(240, 37, t("Круглые веера UltraFlex", "Circular UltraFlex fans"), "start", "#7dd3fc", 7.8)}
          ${txt(240, 82, t("Титановые штанги", "Titanium booms"), "start", "#fde68a", 7.8)}
          ${txt(56, 68, t("Захват", "Grappled by"), "middle", "#6ee7b7", 7.6)}
          ${txt(56, 98, "Canadarm2", "Canadarm2", "middle", "#6ee7b7", 7.6)}
          ${txt(170, 152, t("Ловится роборукой в полёте · Круглые батареи на титановых штангах", "Captured free-flying by Canadarm2 · Twin circular fan solar arrays"), "middle", "#94a3b8", 7.9)}
        `;
        break;
      case "progress_cargo":
        body = `
          <rect x="48" y="54" width="76" height="48" rx="10" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="124" y="56" width="54" height="44" rx="4" fill="rgba(251,146,60,0.22)" stroke="#fb923c" stroke-width="1.4"/>
          <rect x="178" y="58" width="68" height="40" rx="4" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="1.4"/>
          <rect x="194" y="26" width="36" height="32" rx="2" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="194" y="98" width="36" height="32" rx="2" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1"/>
          ${txt(86, 81, t("Сухие грузы", "Dry cargo"), "middle", "#bae6fd", 8.0)}
          ${txt(151, 81, t("Топливо", "Fuel"), "middle", "#fdba74", 8.0)}
          ${txt(212, 81, t("ПАО", "Prop."), "middle", "#6ee7b7", 8.0)}
          ${txt(254, 72, t("Дозаправка", "Refueling"), "start", "#fdba74", 7.8)}
          ${txt(254, 86, t("Подъём МКС", "ISS reboost"), "start", "#6ee7b7", 7.8)}
          ${txt(170, 148, t("Беспилотный грузовик: вода, воздух, топливо и коррекция орбиты", "Uncrewed freighter: water, air, propellant transfer & orbit boost"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "tiangong_core":
        body = `
          <circle cx="64" cy="78" r="22" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1.4"/>
          <rect x="86" y="54" width="166" height="48" rx="10" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.4"/>
          <path d="M252 62 L274 56 L274 70 L252 70 Z M252 86 L274 86 L274 100 L252 94 Z" fill="rgba(34,211,238,0.26)" stroke="#22d3ee" stroke-width="1.1"/>
          <circle cx="64" cy="56" r="4" fill="#fde68a"/>
          <circle cx="64" cy="100" r="4" fill="#fde68a"/>
          <circle cx="42" cy="78" r="4" fill="#fde68a"/>
          ${txt(64, 46, t("5-портовый узел", "5-port hub"), "middle", "#fde68a", 7.8)}
          ${txt(169, 81, t("Модуль «Тяньхэ» (дом экипажа)", "Tianhe Core (Crew Quarters)"), "middle", "#bae6fd", 8.1)}
          ${txt(278, 76, t("4× LHT-100", "4× LHT-100"), "start", "#67e8f9", 7.8)}
          ${txt(278, 90, t("ионные ЭРД", "ion drives"), "start", "#67e8f9", 7.8)}
          ${txt(170, 148, t("Центральный блок: 5 люков, каюты, СЖО и плазменные двигатели", "Core habitat: 5-port docking sphere, life support & ion thrusters"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "wentian_airlock":
        body = `
          <rect x="44" y="52" width="164" height="52" rx="10" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="208" y="60" width="66" height="36" rx="8" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="1.4"/>
          <path d="M274 78 L308 78" stroke="#34d399" stroke-width="1.8" stroke-dasharray="3 2"/>
          <polygon points="310,78 302,73 302,83" fill="#34d399"/>
          <rect x="74" y="62" width="44" height="32" rx="2" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="1"/>
          <rect x="130" y="62" width="48" height="32" rx="2" fill="rgba(167,139,250,0.18)" stroke="#a78bfa" stroke-width="1"/>
          ${txt(96, 81, t("Биология", "Biology"), "middle", "#6ee7b7", 7.8)}
          ${txt(154, 81, t("3 каюты", "3 cabins"), "middle", "#c4b5fd", 7.8)}
          ${txt(241, 81, t("Шлюз ВКД", "EVA Lock"), "middle", "#fde68a", 8.0)}
          ${txt(292, 66, t("Выход", "EVA"), "middle", "#6ee7b7", 7.8)}
          ${txt(170, 148, t("Лаборатория наук о жизни + основной шлюз выхода в космос", "Life-science lab + primary Chinese spacewalk airlock"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "mengtian_airlock":
        body = `
          <rect x="44" y="52" width="154" height="52" rx="10" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="198" y="58" width="64" height="40" rx="4" fill="rgba(167,139,250,0.22)" stroke="#a78bfa" stroke-width="1.4"/>
          <rect x="262" y="68" width="38" height="20" rx="2" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1.2"/>
          <path d="M240 44 L281 44 L281 66" fill="none" stroke="#34d399" stroke-width="1.6" stroke-dasharray="3 2"/>
          ${txt(121, 81, t("Физика и микрограв.", "Microgravity Physics"), "middle", "#bae6fd", 8.0)}
          ${txt(230, 81, t("Груз. шлюз", "Cargo Lock"), "middle", "#c4b5fd", 7.8)}
          ${txt(281, 36, t("Вывод в вакуум", "Payload deploy"), "middle", "#6ee7b7", 7.8)}
          ${txt(170, 148, t("Лаборатория физики + автоматический шлюз выброса приборов и кубсатов", "Physics lab + robotic payload airlock for vacuum deployment"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "shenzhou_ship":
        body = `
          <rect x="58" y="56" width="60" height="44" rx="12" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.4"/>
          <path d="M118 58 L160 54 L160 102 L118 98 Z" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1.4"/>
          <rect x="160" y="58" width="80" height="40" rx="4" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="1.4"/>
          <rect x="70" y="28" width="36" height="28" rx="2" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="70" y="100" width="36" height="28" rx="2" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="180" y="24" width="42" height="34" rx="2" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="180" y="98" width="42" height="34" rx="2" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1"/>
          ${txt(88, 81, t("БО", "Orb."), "middle", "#bae6fd", 8.0)}
          ${txt(139, 81, t("СА", "Desc."), "middle", "#fde68a", 8.0)}
          ${txt(200, 81, t("ПАО", "Prop."), "middle", "#6ee7b7", 8.0)}
          ${txt(250, 74, t("4 пары СБ", "2×2 solar wings"), "start", "#bae6fd", 7.8)}
          ${txt(250, 88, t("3 тайконавта", "3 taikonauts"), "start", "#fde68a", 7.8)}
          ${txt(170, 148, t("Китайский пилотируемый корабль: орбитальный отсек, капсула и ПАО", "Chinese crewed spacecraft: orbital module, capsule & service bay"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "tianzhou_cargo":
        body = `
          <rect x="52" y="50" width="136" height="56" rx="10" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="188" y="54" width="76" height="48" rx="4" fill="rgba(251,146,60,0.20)" stroke="#fb923c" stroke-width="1.4"/>
          <rect x="206" y="24" width="40" height="30" rx="2" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1"/>
          <rect x="206" y="102" width="40" height="30" rx="2" fill="rgba(56,189,248,0.24)" stroke="#38bdf8" stroke-width="1"/>
          ${txt(120, 81, t("Грузовой отсек (до 7,4 т)", "Pressurized Cargo (7.4 t)"), "middle", "#bae6fd", 8.0)}
          ${txt(226, 81, t("Топливо", "Prop."), "middle", "#fdba74", 8.0)}
          ${txt(170, 148, t("Крупный автоматический грузовик (13,5 т): припасы и дозаправка", "Heavy cargo freighter (13.5 t): dry supplies & propellant transfer"), "middle", "#94a3b8", 8.0)}
        `;
        break;
      case "eva_plss":
        body = `
          <rect x="74" y="34" width="112" height="90" rx="8" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <rect x="88" y="46" width="26" height="64" rx="8" fill="rgba(52,211,153,0.24)" stroke="#34d399" stroke-width="1.1"/>
          <rect x="122" y="46" width="50" height="28" rx="4" fill="rgba(251,191,36,0.24)" stroke="#fbbf24" stroke-width="1.1"/>
          <rect x="122" y="82" width="50" height="28" rx="4" fill="rgba(167,139,250,0.24)" stroke="#a78bfa" stroke-width="1.1"/>
          ${txt(101, 80, "O₂", "middle", "#6ee7b7", 8.4)}
          ${txt(200, 62, t("Поглотитель CO₂ (LiOH)", "CO₂ scrubber (LiOH)"), "start", "#fde68a", 8.0)}
          ${txt(200, 82, t("Водяной сублиматор", "Water sublimator"), "start", "#c4b5fd", 8.0)}
          ${txt(200, 102, t("Баллоны кислорода", "High-pressure O₂"), "start", "#6ee7b7", 8.0)}
          ${txt(170, 148, t("Ранец-дверь жизнеобеспечения: дыхание и климат-контроль до 8 ч", "Backpack life-support door: oxygen, CO₂ scrubbing & cooling up to 8 h"), "middle", "#94a3b8", 7.9)}
        `;
        break;
      case "eva_helmet":
        body = `
          <circle cx="118" cy="82" r="38" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.4"/>
          <path d="M90 54 A38 38 0 0 1 154 74" fill="rgba(251,191,36,0.36)" stroke="#fbbf24" stroke-width="2"/>
          <path d="M190 52 L144 64 M190 74 L148 76 M190 96 L144 88" stroke="#fde047" stroke-width="1.4" stroke-dasharray="3 2"/>
          ${txt(202, 56, t("24-каратное золото", "24k gold coating"), "start", "#fde68a", 8.1)}
          ${txt(202, 76, t("Отражает УФ и ИК", "Blocks UV & IR glare"), "start", "#bae6fd", 8.0)}
          ${txt(202, 96, t("Гермостекло", "Polycarbonate visor"), "start", "#cbd5e1", 8.0)}
          ${txt(170, 148, t("Многослойное стекло + откидной золотой щиток от слепящего Солнца", "Pressure visor + flip-down gold solar filter against harsh sunlight"), "middle", "#94a3b8", 7.9)}
        `;
        break;
      case "umbrella_dish":
        body = `
          <path d="M98 28 Q38 82 98 136" fill="none" stroke="#fbbf24" stroke-width="2.4"/>
          <line x1="98" y1="28" x2="68" y2="82" stroke="#fde68a" stroke-width="1"/>
          <line x1="98" y1="54" x2="68" y2="82" stroke="#fde68a" stroke-width="1"/>
          <line x1="98" y1="110" x2="68" y2="82" stroke="#fde68a" stroke-width="1"/>
          <line x1="98" y1="136" x2="68" y2="82" stroke="#fde68a" stroke-width="1"/>
          <line x1="92" y1="42" x2="162" y2="82" stroke="#94a3b8" stroke-width="1.2"/>
          <line x1="92" y1="122" x2="162" y2="82" stroke="#94a3b8" stroke-width="1.2"/>
          <rect x="156" y="75" width="16" height="14" rx="2" fill="rgba(56,189,248,0.34)" stroke="#38bdf8" stroke-width="1.1"/>
          ${txt(40, 26, t("Золочёная сетка Ø 4,2 м", "4.2 m Gold Mesh"), "start", "#fde68a", 8.1)}
          ${txt(178, 72, t("Облучатель X-band", "X-band feed"), "start", "#7dd3fc", 8.0)}
          ${txt(178, 90, t("24 спицы зонтика", "24 deployable ribs"), "start", "#cbd5e1", 8.0)}
          ${txt(170, 148, t("Раскладывается на орбите как зонтик для связи с обратной стороной Луны", "Unfurls like an umbrella in orbit to relay lunar far-side signals"), "middle", "#94a3b8", 7.9)}
        `;
        break;
      default:
        body = `
          <polygon points="82,42 186,42 204,64 204,108 186,124 82,124 64,108 64,64" fill="url(#goldFoil)" stroke="#fbbf24" stroke-width="1.4"/>
          <rect x="92" y="54" width="84" height="58" rx="3" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.1"/>
          <line x1="92" y1="83" x2="176" y2="83" stroke="rgba(56,189,248,0.45)" stroke-width="0.9"/>
          <line x1="134" y1="54" x2="134" y2="112" stroke="rgba(56,189,248,0.45)" stroke-width="0.9"/>
          ${txt(134, 72, t("Бортовой компьютер", "OBC & Avionics"), "middle", "#bae6fd", 7.8)}
          ${txt(134, 99, t("Батареи · Маховики", "Batteries · Wheels"), "middle", "#bae6fd", 7.8)}
          ${txt(218, 62, t("ЭВТИ (фольга-термос)", "Gold Kapton MLI"), "start", "#fde68a", 8.1)}
          ${txt(218, 82, t("Сотовый каркас", "Honeycomb frame"), "start", "#cbd5e1", 8.1)}
          ${txt(218, 102, t("Адаптер ракеты", "Launch adapter"), "start", "#94a3b8", 8.1)}
          ${txt(170, 148, t("Силовой корпус + защита электроники от перепадов ±130 °C", "Load-bearing bus + thermal shielding across ±130 °C swings"), "middle", "#94a3b8", 8.1)}
        `;
        break;
    }

    return frameStart + body + frameEnd;
  }

  const P = (id, cat, nameRu, nameEn, shortRu, shortEn, matRu, matEn, specsRu, specsEn, descRu, descEn, schematic, sourceLabel, sourceUrl, extra = null) =>
    Object.assign({ id, cat, nameRu, nameEn, shortRu, shortEn, matRu, matEn, specsRu, specsEn, descRu, descEn, schematic, sourceLabel, sourceUrl }, extra || {});

  // ===========================================================================
  // MUSEUM-GRADE ANATOMICAL DATABASE — ALL 16 PLATFORMS (135 COMPONENTS)
  // ===========================================================================
  const ANATOMY = {
    // -------------------------------------------------------------------------
    // 1. INTERNATIONAL SPACE STATION (МКС / ISS) — 17 PARTS (ALL SHIPS SEPARATE!)
    // -------------------------------------------------------------------------
    iss: [
      P(1, "structure",
        "Российские модули «Заря» и «Звезда»", "Russian Core Modules: Zarya & Zvezda",
        "Основа и дом экипажа", "Core & Living Quarters",
        "Свариваемый алюминиево-магниевый сплав АМг6 (держит земное давление воздуха внутри), противометеоритные экраны Уиппла (двойная броня, испаряющая микрометеороиды при ударе) и экранно-вакуумная теплоизоляция (ЭВТИ — многослойное «космическое одеяло» из стеклоткани и металлизированной плёнки).",
        "Weldable AMg6 aluminum-magnesium alloy (holds 1 atm cabin air), Whipple micrometeoroid shields (layered armor that vaporizes tiny impacts), and multi-layer insulation (MLI — space-grade thermal blankets).",
        [["Запуск", "1998 («Заря») · 2000 («Звезда»)"], ["Масса модулей", "20,2 т + 20,3 т"], ["Двигатели подъёма орбиты", "2 × С5.80 (тяга по 3 кН)"]],
        [["Launched", "1998 (Zarya) · 2000 (Zvezda)"], ["Module mass", "20.2 t + 20.3 t"], ["Orbit reboost engines", "2 × S5.80 (3 kN each)"]],
        "Это историческое и техническое сердце Международной космической станции (МКС). Функционально-грузовой блок «Заря» стал самым первым модулем станции в ноябре 1998 года — сегодня в нём хранятся запасы топлива и грузов. Соседний служебный модуль «Звезда» — настоящий жилой дом космонавтов: внутри находятся две спальные каюты, обеденный стол, система получения кислорода из воды «Электрон-ВМ» и главные двигатели, поднимающие орбиту всей 450-тонной станции. На самой корме «Звезды» на небольшой мачте светится белый проблесковый маячок — кормовой навигационный огонь, который помогает приближающимся кораблям точно определять положение станции в тени Земли.",
        "The historical and living core of the International Space Station. Zarya was the very first module launched in November 1998 and now stores propellant and supplies. Adjacent Zvezda serves as the Russian crew quarters with sleeping cabins, dining table, the Elektron-VM oxygen generator, and the main engines that boost the entire 450-ton station's orbit. On Zvezda's aft hull sits a white navigation strobe mounted on a short mast so approaching spacecraft can read the station's orientation in Earth's shadow.",
        "iss_core_rus", "NASA — International Space Station", "https://www.nasa.gov/international-space-station/"
      ),
      P(2, "science",
        "Лаборатория «Наука», узел «Причал» и робот ERA", "Nauka Lab, Prichal Node & ERA Robotic Arm",
        "Российская наука", "Russian Science Lab",
        "Герметичный корпус из алюминиевого сплава АМг6, титановые стыковочные кольца повышенной прочности и углепластиковые стрелы робота ERA (лёгкий композит из углеродного волокна, который почти не деформируется от жары и мороза).",
        "AMg6 aluminum pressure hull, high-strength titanium docking collars, and carbon-fiber reinforced polymer (CFRP) booms for the European Robotic Arm.",
        [["Прибытие на МКС", "июль и ноябрь 2021 года"], ["Внутренний объём «Науки»", "70 м³ (как 2-комнатная квартира)"], ["Длина робота ERA", "11,3 м (переносит до 8 тонн)"]],
        [["Arrived at ISS", "July & November 2021"], ["Nauka volume", "70 m³ (size of an apartment)"], ["ERA arm reach", "11.3 m (8-ton capacity)"]],
        "Многоцелевой лабораторный модуль (МЛМ) «Наука» — главная научная площадка Российского сегмента. Внутри расположены рабочие места для экспериментов по биологии, материаловедению и медицине, третья спальная каюта и собственная научная шлюзовая камера. Снаружи по корпусу «Науки» «перешагивает» 11-метровый европейский робот-манипулятор ERA: он переносит оборудование, освобождая космонавтов от части тяжёлой работы в открытом космосе. К нижнему торцу «Науки» пристыкован шарообразный 6-портовый узел «Причал», к которому могут одновременно швартоваться корабли «Союз» и «Прогресс».",
        "The Nauka Multipurpose Laboratory Module is the Russian Segment's flagship research facility, providing 70 m³ of workspace for biology and materials experiments, a crew cabin, and a dedicated science airlock. Mounted on its exterior is the 11.3-meter European Robotic Arm (ERA), which walks end-over-end to relocate payloads without requiring a spacewalk. At Nauka's bottom port sits the spherical 6-port Prichal docking node.",
        "nauka_era", "Wikipedia — European Robotic Arm", "https://en.wikipedia.org/wiki/European_Robotic_Arm"
      ),
      P(3, "vehicle",
        "Пилотируемые корабли «Союз МС» (2 шт.)", "Soyuz MS Crewed Spacecraft (2 Docked)",
        "Корабли экипажа", "Crew Transport",
        "Алюминиевый сплав АМг6, оливково-зелёная экранно-вакуумная теплоизоляция (ЭВТИ — многослойная термозащитная ткань) и жаропрочный абляционный щит на днище спускаемого аппарата, который постепенно выгорает при входе в атмосферу на 1 600 °C, унося жар от экипажа.",
        "AMg6 aluminum structure, olive-green thermal MLI blankets, and an ablative heat shield beneath the descent capsule that chars away at 1,600 °C during re-entry to protect the crew.",
        [["Экипаж одного корабля", "3 космонавта / астронавта"], ["Масса корабля", "~7,2 тонны"], ["Где пристыкованы", "Снизу у «Рассвета» и «Причала»"]],
        [["Crew capacity", "3 cosmonauts / astronauts"], ["Spacecraft mass", "~7.2 metric tons"], ["Docked ports", "Nadir of Rassvet & Prichal"]],
        "Самый надёжный пилотируемый корабль в истории мировой космонавтики, летающий в глубоко модернизированном виде (версия «МС» — «Модернизированные Системы») со времён Королёва. На модели видны два пристыкованных снизу «Союза МС» с характерным круглым бытовым отсеком, колоколообразной капсулой возврата и двумя узкими солнечными крыльями. Пока экипаж работает на МКС, «Союзы» круглосуточно дежурят в роли «спасательных шлюпок» — в случае аварии они способны вернуть космонавтов на Землю за три с половиной часа.",
        "One of the most reliable crewed vehicles in spaceflight history. Two Soyuz MS spacecraft are visible docked beneath the Russian Segment, each built from three distinct sections: a spherical orbital module, a bell-shaped re-entry capsule, and an instrument module with twin solar wings. While crews live aboard the ISS, docked Soyuz vehicles serve as 24/7 emergency lifeboats.",
        "soyuz_ship", "Wikipedia — Soyuz MS", "https://en.wikipedia.org/wiki/Soyuz_MS"
      ),
      P(4, "structure",
        "Соединительный узел Unity, шлюз Quest и ферма Z1", "Unity Node 1, Quest Airlock & Z1 Truss",
        "Перекрёсток и шлюз", "Hub & Spacewalk Lock",
        "Алюминиевый сплав 2219 (аэрокосмический стандарт NASA для герметичных отсеков), комбинированные противометеоритные маты из кевлара и керамической ткани Nextel, титановые стыковочные шпангоуты.",
        "2219 aerospace aluminum alloy, Kevlar and Nextel ceramic-fabric micrometeoroid blankets, and precision titanium berthing rings.",
        [["Стыковочные порты Unity", "6 широких люков (1,27 × 1,27 м)"], ["Назначение Quest", "Выходы в открытый космос (США)"], ["Ферма Z1 сверху", "4 гиродина + антенна Ku-связи"]],
        [["Unity ports", "6 wide Common Berthing ports"], ["Quest airlock", "USOS EVA spacewalk chamber"], ["Top Z1 truss", "4 gyroscopes + Ku-band dish"]],
        "Unity («Единство») — первый американский модуль станции, запущенный в декабре 1998 года. Он работает как главный коридор-перекрёсток, соединяющий Российский сегмент (через чёрный угловой переходник PMA-1) с американскими, европейскими и японскими лабораториями. Слева к нему пристыкован шлюзовой отсек Quest с круглыми баллонами кислорода и азота — именно из него астронавты выходят в открытый космос. Сверху возвышается решётчатая башня Z1 с тарелкой высокоскоростной связи и четырьмя массивными гиродинами — вращающимися маховиками, которые поворачивают всю МКС без единой капли ракетного топлива!",
        "Unity was the very first US-built ISS module, acting as the central hallway linking the Russian Segment to the US, European, and Japanese labs. Attached to its port side is the Quest airlock used for US spacewalks. Rising above Unity is the Z1 truss holding a high-speed Ku-band dish and four massive Control Moment Gyroscopes that steer the entire station using electricity instead of rocket fuel.",
        "airlock_node", "Wikipedia — Unity (ISS module)", "https://en.wikipedia.org/wiki/Unity_(ISS_module)"
      ),
      P(5, "structure",
        "Модуль Tranquility, стеклянный купол Cupola, BEAM и Bishop", "Tranquility, Glass Cupola, BEAM & Bishop",
        "Обзорный купол и СЖО", "Glass Cupola & Life Support",
        "Алюминиевый корпус 2219; в куполе Cupola — 7 четырёхслойных стёкол из сверхчистого плавленого кварца (выдерживают перепад температур и удары песчинок на скорости 10 км/с); в надувном модуле BEAM — многослойная прочнейшая ткань Vectran и кевлар.",
        "2219 aluminum hull; four-pane fused-silica glass windows in Cupola (engineered to survive 10 km/s micrometeoroid strikes); Vectran/Kevlar woven shell on the expandable BEAM module.",
        [["Стёкла купола Cupola", "7 окон (центральное Ø 80 см!)"], ["Надувной модуль BEAM", "Увеличился в 4,5 раза после надува"], ["Шлюз Bishop", "Коммерческий грузовой шлюз (2020)"]],
        [["Cupola windows", "7 panes (80 cm center dome!)"], ["BEAM module", "Expanded 4.5× after inflation"], ["Bishop airlock", "First commercial airlock (2020)"]],
        "В модуле Tranquility («Спокойствие») скрыты «лёгкие и почки» станции: установки очистки воздуха от углекислого газа, система переработки влаги в чистейшую питьевую воду и спортивные тренажёры экипажа. Снизу, лицом к Земле, пристроен знаменитый 7-оконный стеклянный купол Cupola — любимое место всех космонавтов и астронавтов. Сквозь его прозрачные кварцевые стёкла открывается панорама планеты и видна станция целиком: отсюда экипаж вручную управляет 17-метровым роботом-манипулятором Canadarm2 и делает легендарные снимки Земли. Рядом пристыкованы бежевый надувной модуль BEAM (проверка технологий для будущих лунных баз) и куполообразный коммерческий шлюз Bishop для вывода грузов в вакуум.",
        "Tranquility houses the station's environmental life-support racks — scrubbing CO₂, recycling water, and hosting crew exercise machines. Pointing straight down toward Earth is the iconic 7-window transparent glass Cupola: from inside this fused-silica dome, astronauts directly pilot the 17-meter Canadarm2 robotic arm and capture breathtaking views of Earth. Attached nearby are the tan expandable BEAM test habitat and the Bishop commercial payload airlock.",
        "cupola_beam", "ESA — Cupola Observation Module", "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/Cupola"
      ),
      P(6, "science",
        "Лаборатории Destiny, Harmony, Columbus и площадка Bartolomeo", "Destiny, Harmony, Columbus & Bartolomeo",
        "Главные лаборатории", "Core Science Labs",
        "Герметичные алюминиевые цилиндры (сплав 2219) с внешними противометеоритными панелями, золотистыми поручнями для рук космонавтов и алюминиевой открытой платформой Bartolomeo (Airbus).",
        "2219 aluminum pressure hulls with Whipple micrometeoroid cladding, gold anodized spacewalk handrails, and the aluminum Airbus Bartolomeo external payload deck.",
        [["Научные стойки", "24 в Destiny + 10 в Columbus"], ["Площадка Bartolomeo", "12 мест снаружи в вакууме (с 2020)"], ["Зелёный огонь справа", "Навигационный огонь правого борта"]],
        [["Science racks", "24 in Destiny + 10 in Columbus"], ["Bartolomeo porch", "12 external vacuum slots (2020)"], ["Green strobe light", "Starboard navigation beacon"]],
        "Научный «проспект» передней части МКС. Американская лаборатория Destiny («Судьба») — главный исследовательский зал США, где выращивают белковые кристаллы, изучают горение в невесомости и поведение клеток человека. Дальше идёт распределительный узел Harmony («Гармония»), подающий электричество, охлаждение и связь соседним модулям. Справа к нему пристыкована европейская лаборатория Columbus (Европейское космическое агентство, ESA) с внешней открытой платформой Bartolomeo для коммерческих приборов. На верхней стенке Columbus на тонкой титановой мачте мигает зелёный навигационный огонь — точно так же, как на правом крыле самолёта или правом борту корабля, чтобы в темноте было сразу понятно, где у станции правый борт.",
        "The primary scientific avenue of the forward ISS. NASA's Destiny lab hosts microgravity racks for medicine, combustion, and materials research; Harmony routes power and cooling to partner labs and docking ports; ESA's Columbus lab extends starboard with the external commercial Bartolomeo payload porch. Mounted on a short titanium mast atop Columbus is the station's green navigation strobe — following maritime and aviation convention so visiting ships immediately recognize the starboard side in darkness.",
        "intl_labs", "ESA — Columbus Laboratory", "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/Columbus_laboratory"
      ),
      P(7, "science",
        "Японская лаборатория Kibo и открытая палуба EF", "Japanese Kibo Lab & Exposed Facility",
        "Японская лаборатория", "Japanese Lab & Porch",
        "Герметичный алюминиевый цилиндр (сплав 2219), белая терморегулирующая эмаль, отражающая солнечный нагрев, и открытая титаново-алюминиевая ферма-терраса для приборов в открытом космосе.",
        "2219 aluminum pressure cylinder, solar-reflective white thermal paint, and an external titanium-aluminum payload porch exposed to space vacuum.",
        [["Длина Kibo", "11,2 м (крупнейший модуль МКС!)"], ["Открытая палуба EF", "10 мест для приборов в вакууме"], ["Красный огонь слева", "Навигационный огонь левого борта"]],
        [["Kibo length", "11.2 m (largest ISS module!)"], ["Exposed Facility", "10 vacuum experiment slots"], ["Red strobe light", "Port-side navigation beacon"]],
        "Kibo («Надежда») — вклад Японского агентства аэрокосмических исследований (JAXA) и самый просторный герметичный зал всей станции. Сверху к нему пристыкован складской цилиндр с припасами, а с левого торца выступает уникальная «космическая веранда» (Exposed Facility): через встроенный мини-шлюз и собственный робот-манипулятор астронавты выставляют научные приборы прямо в вакуум и запускают крошечные спутники-кубсаты, даже не надевая скафандры! На верхней мачте Kibo светится красный проблесковый маячок — бортовой навигационный огонь левого борта станции (в паре с зелёным огнём справа на Columbus).",
        "Built by Japan's space agency (JAXA), Kibo ('Hope') is the single largest pressurized room on the ISS. Topped by a vertical logistics bay, Kibo extends into an open-vacuum 'space porch' (Exposed Facility) served by its own airlock and robotic arm so experiments and CubeSats can be deployed without spacewalks. Atop Kibo's mast flashes the red port-side navigation strobe, pairing with Columbus's green starboard light.",
        "kibo_ef", "JAXA — Kibo Japanese Experiment Module", "https://humans-in-space.jaxa.jp/en/kibo/"
      ),
      P(8, "vehicle",
        "Пилотируемый корабль SpaceX Crew Dragon", "SpaceX Crew Dragon Crewed Spacecraft",
        "Пассажирский корабль США", "US Crew Spacecraft",
        "Углепластиковый и алюминиево-литиевый корпус капсулы, теплозащитный экран PICA-X (сверхлёгкий углеродный композит, выдерживающий жар возвращения в атмосферу) и негерметичный цилиндрический багажник с наклеенными с одной стороны солнечными элементами.",
        "CFRP and Al-Li capsule structure, PICA-X carbon-phenolic heat shield for atmospheric re-entry, and an unpressurized rear trunk coated on one half with solar cells.",
        [["Экипаж", "4 астронавта (до 7 в проекте)"], ["Точка стыковки", "Передний нос модуля Harmony"], ["Особенность", "Многоразовая капсула, автоматическая стыковка"]],
        [["Crew capacity", "4 astronauts (regular flights)"], ["Docking port", "Forward nose of Harmony"], ["Highlight", "Reusable capsule, fully autonomous docking"]],
        "Современный многоразовый пилотируемый корабль компании SpaceX, который с 2020 года доставляет международные экипажи на МКС с космодрома во Флориде. На модели он пристыкован прямо к переднему носовому адаптеру модуля Harmony. Белая конусная капсула вмещает четырёх астронавтов и управляется через сенсорные экраны, а за ней закреплён белый цилиндрический «багажник» — на половине его внешней стенки наклеены солнечные батареи (вместо хрупких раскладных крыльев), а внутри перевозятся крупные внешние приборы.",
        "SpaceX's reusable crew spacecraft carrying international astronauts to the ISS since 2020. Docked directly at Harmony's forward nose adapter, the white conical capsule seats four astronauts with touchscreen flight decks, backed by a cylindrical unpressurized trunk whose outer skin carries bonded solar cells instead of folding wings.",
        "crew_dragon", "Wikipedia — SpaceX Dragon 2", "https://en.wikipedia.org/wiki/Dragon_2"
      ),
      P(9, "structure",
        "109-метровая силовая ферма ITS и поворотные кольца SARJ", "109 m Integrated Truss (ITS) & SARJ Rotary Joints",
        "Силовой хребет МКС", "Station Backbone",
        "Открытая ажурная конструкция из высокопрочных авиационных алюминиевых сплавов 7075 и 2219; два 3,2-метровых поворотных кольца SARJ выполнены из закалённой нитрированной стали.",
        "Open-lattice 7075 & 2219 aerospace aluminum girder; twin 3.2-meter SARJ rotary bearing rings crafted from hardened nitrided steel.",
        [["Полная длина фермы", "108,5 метра (больше футбольного поля!)"], ["Диаметр колец SARJ", "3,2 метра (полный оборот 360°)"], ["Что на ней висит", "Батареи, радиаторы, приборы, рельсы"]],
        [["Total length", "108.5 meters (longer than a football field!)"], ["SARJ ring diameter", "3.2 meters (360° Sun tracking)"], ["Supports", "Solar wings, radiators, science & rail"]],
        "Главный «позвоночник» станции длиной 109 метров, тянущийся поперёк всех жилых модулей. На этой решётчатой балке проложены километры силовых кабелей и труб охлаждения, уложены рельсы для тележки робота Canadarm2 и закреплены все гигантские солнечные крылья и радиаторы. Два массивных кольца SARJ (Solar Alpha Rotary Joints) работают как гигантские подшипники — они плавно вращают оба внешних плеча фермы за Солнцем на каждом 92-минутном витке вокруг Земли.",
        "The 109-meter structural spine crossing perpendicular to the pressurized modules. This open-lattice girder carries kilometers of power cables, ammonia cooling pipes, the mobile rail for Canadarm2, and all main solar wings and radiators. Two giant 3.2-meter SARJ rotary bearing rings smoothly rotate the outer truss segments to follow the Sun on every 92-minute orbit.",
        "bus_structure", "Wikipedia — Integrated Truss Structure", "https://en.wikipedia.org/wiki/Integrated_Truss_Structure"
      ),
      P(10, "robotics",
        "Робот-манипулятор Canadarm2", "Canadarm2 Robotic Arm",
        "17-метровый робот-кран", "17 m Robotic Crane",
        "19-слойный углепластик (CFRP — сверхлёгкий и жёсткий композит из углеродных нитей), титановые шарниры с электромоторами и два симметричных захвата с петлями из стальных тросов.",
        "19-ply carbon-fiber composite booms, motorized titanium joints, and dual symmetric cable-snare Latching End Effectors.",
        [["Длина руки", "17,6 метра (7 подвижных суставов)"], ["Грузоподъёмность", "до 116 тонн в невесомости"], ["Создатель", "Канадское космическое агентство (CSA)"]],
        [["Arm length", "17.6 meters (7 motorized joints)"], ["Payload capacity", "up to 116 tons in zero-G"], ["Builder", "Canadian Space Agency / MDA"]],
        "Главный сборочный кран и «рабочие руки» МКС. У Canadarm2 нет жёстко прикрученного основания: на обоих концах стоят одинаковые умные захваты. Благодаря этому рука умеет «перешагивать» по станции, словно гигантская гусеница, цепляясь за специальные разъёмы питания на разных модулях, а также ездить на тележке по рельсам 109-метровой фермы. Астронавты управляют ею из стеклянного купола Cupola, чтобы ловить в свободном полёте грузовые корабли Cygnus и переносить космонавтов во время выходов в открытый космос (внекорабельной деятельности — ВКД).",
        "The ISS's flagship robotic crane. Equipped with identical motorized grapple hands at both ends, Canadarm2 walks end-over-end like a giant inchworm across power-data fixtures and rides rails along the 109-meter truss. Piloted from the glass Cupola, it catches free-flying Cygnus cargo ships in space and positions spacewalkers during extravehicular activity (EVA).",
        "robotic_arm", "CSA — Canadarm2 Official Guide", "https://www.asc-csa.gc.ca/eng/iss/canadarm2/"
      ),
      P(11, "power",
        "8 основных солнечных крыльев SAW", "8 Main Golden Solar Array Wings (SAW)",
        "Основные батареи МКС", "Main Solar Wings",
        "Монокристаллические кремниевые фотоэлементы (32 800 штук в каждом крыле), наклеенные на гибкую золотистую полиимидную плёнку каптон (выдерживает от −260 до +400 °C) с медными токопроводящими дорожками.",
        "Monocrystalline silicon cells (32,800 per wing) bonded onto flexible amber Kapton polyimide blankets (rated −260 °C to +400 °C) with copper electrical traces.",
        [["Размер 1 крыла", "35 × 11,6 метра (2 гибких полотна)"], ["Суммарная площадь", "~2 500 м² (почти полгектара!)"], ["Напряжение бортсети", "160 В постоянного тока"]],
        [["One wing size", "35 × 11.6 meters (twin blankets)"], ["Total area", "~2,500 m² (over half an acre!)"], ["Primary voltage", "160 V DC power bus"]],
        "Знаменитые золотисто-медные «крылья» МКС, которые делают станцию одним из самых ярких объектов на ночном небе Земли. Каждое крыло состоит из двух тончайших гибких полотен, натянутых вдоль центральной выдвижной мачты. Их характерный тёплый янтарный цвет — это не золото, а полиимидная плёнка каптон и медные печатные дорожки, соединяющие десятки тысяч кремниевых солнечных ячеек.",
        "The signature golden-amber wings that make the ISS one of the brightest objects crossing our night sky. Each wing stretches two flexible blankets along a central lattice mast. Their warm golden glow comes from Kapton polyimide film and copper interconnects linking tens of thousands of silicon solar cells.",
        "solar_wing", "NASA — International Space Station", "https://www.nasa.gov/international-space-station/"
      ),
      P(12, "power",
        "6 новых рулонных солнечных батарей iROSA", "6 Roll-Out Solar Arrays (iROSA)",
        "Новые рулонные СБ", "Roll-Out Solar",
        "Современные трёхкаскадные фотоэлементы на основе арсенида галлия (GaAs, КПД ~30% — вдвое выше старого кремния) и упругие углепластиковые пружинные направляющие.",
        "Modern triple-junction gallium arsenide (GaAs, ~30% efficiency) cells unrolled by elastic coiled carbon-fiber composite slit-tube booms.",
        [["Размер 1 крыла iROSA", "18,2 × 6 метров"], ["Мощность 1 крыла", "более 20 кВт"], ["Эффект модернизации", "+30% мощности (свыше 215 кВт)"]],
        [["One iROSA wing", "18.2 × 6 meters"], ["Power each", "over 20 kW"], ["Upgrade boost", "+30% station power (>215 kW)"]],
        "Тёмно-синие панели, установленные под углом прямо поверх старых золотистых крыльев в 2021–2023 годах. За 20 лет работы в космосе старые кремниевые батареи постепенно выгорели от радиации и микрометеороидов. Новые iROSA доставили свёрнутыми в компактные рулоны: в открытом космосе они сами развернулись, как рулетка, за счёт упругости углепластиковых лент — без тяжёлых моторов — и вернули станции запас энергии на годы вперёд.",
        "The deep-blue panels mounted at an angle in front of the aging golden wings during 2021–2023 spacewalks. Delivered tightly coiled like rugs, iROSA arrays unroll automatically using stored elastic spring energy in carbon-fiber booms — no heavy motors required — restoring and boosting ISS power by ~30%.",
        "irosa_rollout", "Wikipedia — ISS Roll-Out Solar Array", "https://en.wikipedia.org/wiki/ISS_Roll_Out_Solar_Array"
      ),
      P(13, "thermal",
        "Белые радиаторы терморегулирования HRS и PVR", "Thermal Control Radiators (HRS & PVR)",
        "Охлаждение станции", "Heat Rejection",
        "Тонкие сотовые алюминиевые панели с серебряно-тефлоновым отражающим покрытием; внутри циркулирует жидкий безводный аммиак (NH₃), который не замерзает даже при −70 °C.",
        "Thin aluminum honeycomb fins coated in reflective silver-Teflon film, plumbed with pumped liquid anhydrous ammonia (NH₃) that stays liquid below −70 °C.",
        [["Размах 1 блока HRS", "23 метра (8 секций-гармошек)"], ["Отводимая мощность", "до 70 кВт тепла"], ["Главная задача", "Не дать станции перегреться"]],
        [["One HRS wing", "23 meters (8 accordion panels)"], ["Heat rejected", "up to 70 kW thermal"], ["Role", "Prevents station overheating"]],
        "Белые ребристые «гармошки» вдоль фермы МКС, которые чаще всего путают с солнечными батареями. В космическом вакууме нет воздуха — нельзя открыть форточку или поставить вентилятор, чтобы остудить горячие компьютеры, аккумуляторы и тепло от дыхания экипажа. Жидкий аммиак собирает лишнее тепло со всей станции и прокачивает его через эти белые радиаторы, которые сбрасывают жар в ледяную пустоту космоса в виде невидимого инфракрасного излучения.",
        "White accordion fins often mistaken for solar arrays. Because vacuum has no air convection, you cannot cool computers or crew cabins with fans alone. Pumped liquid ammonia carries waste heat out into these white radiator panels, which radiate it away into 3 K deep space as infrared light.",
        "radiator_thermal", "NASA — ISS Active Thermal Control", "https://www.nasa.gov/wp-content/uploads/2021/02/473486main_iss_atcs_overview.pdf"
      ),
      P(14, "science",
        "Спектрометр AMS-02 (CERN) и рентгеновский телескоп NICER", "AMS-02 Particle Detector (CERN) & NICER X-Ray Telescope",
        "Астрофизика частиц", "Cosmic Rays & X-Rays",
        "В AMS-02 — 1,2-тонный постоянный неодимовый магнит (Nd-Fe-B) и сверхточные кремниевые детекторы следов частиц; в NICER — 56 позолоченных зеркал косого падения для фокусировки рентгеновских лучей.",
        "AMS-02 houses a 1.2-ton permanent neodymium magnet (Nd-Fe-B) and silicon particle trackers; NICER packs 56 gold-coated grazing-incidence X-ray concentrators.",
        [["Масса AMS-02", "8,5 тонны (стоимость $2 млрд)"], ["Поймано частиц", "более 240 миллиардов!"], ["Цели телескопа NICER", "Нейтронные звёзды и чёрные дыры"]],
        [["AMS-02 mass", "8.5 tons ($2 billion detector)"], ["Particles logged", "over 240 billion cosmic rays!"], ["NICER targets", "Neutron stars & black holes"]],
        "Две выдающиеся научные обсерватории, установленные снаружи на силовой ферме МКС. Огромный 8,5-тонный магнитный спектрометр AMS-02 (созданный международной коллаборацией при поддержке ЦЕРН) работает как «Большой адронный коллайдер в космосе»: его магнитное поле изгибает траектории пролетающих космических лучей, помогая учёным искать загадочную антиматерию и следы тёмной материи. Рядом стоит компактный рентгеновский телескоп NASA NICER — он с точностью до миллиардных долей секунды улавливает вспышки от сверхплотных нейтронных звёзд (пульсаров).",
        "Two flagship astrophysics observatories bolted directly to the ISS truss. The 8.5-ton Alpha Magnetic Spectrometer (AMS-02, built with CERN) bends cosmic rays inside a strong permanent magnet to search for antimatter and dark matter. Nearby, NASA's NICER X-ray telescope times flashes from ultra-dense neutron stars to nanosecond accuracy.",
        "particle_physics", "CERN — AMS-02 Experiment", "https://ams02.space/"
      ),
      P(15, "eva",
        "Космонавт в скафандре «Орлан-МКС» (выход в космос)", "Cosmonaut in Orlan-MKS Spacesuit (Spacewalk)",
        "Выход в космос", "Spacewalk EVA",
        "Жёсткий алюминиевый торс (кираса), долговечные полиуретановые гермооболочки рук и ног, шлем с напылением 24-каратного золота для защиты от ослепляющего Солнца и точный космический электрогайковёрт.",
        "Rigid aluminum upper torso, durable polyurethane pressure bladders, 24-karat gold solar-shield visor, and precision Pistol Grip torque driver.",
        [["Масса на Земле", "~110 кг (в невесомости невесом)"], ["Давление внутри", "40 кПа (чистый кислород)"], ["Длительность выхода", "до 7–8 часов автономно"]],
        [["Earth weight", "~110 kg (weightless in orbit)"], ["Suit pressure", "40 kPa (pure oxygen)"], ["EVA duration", "up to 7–8 hours autonomous"]],
        "Снаружи станции у силовой фермы S0 российский космонавт выполняет внекорабельную деятельность (ВКД — выход в открытый космос): он зафиксировал ботинки в специальном «якоре» и обслуживает внешний блок электроники с помощью электрогайковёрта. Скафандр «Орлан-МКС» (создан в подмосковном НПП «Звезда») — это буквально одноместный миниатюрный космический корабль со своей системой дыхания, радиосвязью и автоматическим климат-контролем. Нажмите кнопку выше, чтобы открыть скафандр в полный рост и изучить все 8 его узлов!",
        "Anchored outside the S0 truss, a Russian cosmonaut performs extravehicular activity (EVA — a spacewalk), servicing an external avionics box with a precision torque driver. Built by NPP Zvezda, the Orlan-MKS suit is a self-contained one-person spacecraft with its own oxygen, radio, and automated liquid cooling. Click the button above to inspect the full-scale spacesuit and all 8 of its subsystems!",
        "eva_suit", "Wikipedia — Orlan Space Suit", "https://en.wikipedia.org/wiki/Orlan_space_suit",
        { jumpModel: "orlan_mks" }
      ),
      P(16, "vehicle",
        "Грузовой корабль Northrop Grumman Cygnus", "Northrop Grumman Cygnus Cargo Spacecraft",
        "Грузовик США (Cygnus)", "US Cargo Ship",
        "Герметичный грузовой отсек из алюминиевых сплавов (построен в Италии компанией Thales Alenia Space), золотистый агрегатный отсек и две круглые веерные солнечные батареи UltraFlex на титановых штангах.",
        "Italian-built aluminum pressurized cargo module (Thales Alenia Space), gold-MLI service module, and twin circular UltraFlex fan solar arrays mounted on titanium booms.",
        [["Полезный груз", "до 3 750 кг еды и приборов"], ["Точка стыковки", "Снизу к модулю Harmony"], ["Как стыкуется", "Ловится роботом Canadarm2 в полёте!"]],
        [["Cargo capacity", "up to 3,750 kg of supplies"], ["Berthing port", "Nadir of Harmony / Unity"], ["Capture method", "Grappled free-flying by Canadarm2!"]],
        "Американский автоматический грузовой корабль «Лебедь» (Cygnus), легко узнаваемый по двум круглым солнечным батареям UltraFlex, раскрывающимся словно бумажные китайские веера на боковых титановых штангах. В отличие от Crew Dragon, Cygnus не стыкуется сам: он подлетает на 10 метров к станции и замирает в пустоте, пока астронавты не перехватят его 17-метровой рукой-манипулятором Canadarm2 и аккуратно не прикрутят к нижнему люку модуля Harmony. В конце миссии корабль загружают мусором, и он безвредно сгорает в атмосфере над Тихим океаном.",
        "Northrop Grumman's robotic cargo freighter, instantly recognizable by its twin circular UltraFlex solar arrays that unfurl like paper fans on titanium booms. Rather than docking autonomously, Cygnus hovers 10 meters away until astronauts inside Cupola reach out with Canadarm2 to grab it and bolt it onto a nadir port.",
        "cygnus_ultraflex", "Wikipedia — Cygnus Spacecraft", "https://en.wikipedia.org/wiki/Cygnus_(spacecraft)"
      ),
      P(17, "vehicle",
        "Грузовые корабли «Прогресс МС» и модули «Рассвет» / «Поиск»", "Progress MS Cargo Ships & Rassvet / Poisk Modules",
        "Грузовики и малые модули", "Cargo Ships & Airlock",
        "Алюминиевый сплав АМг6, оливково-кремовая экранно-вакуумная теплоизоляция (ЭВТИ), титановые стыковочные механизмы и складывающиеся солнечные крылья.",
        "AMg6 aluminum alloy hulls, olive and cream multi-layer thermal blankets (MLI), titanium docking mechanisms, and deployable solar wings.",
        [["Груз «Прогресса МС»", "до 2 500 кг (топливо, вода, воздух, еда)"], ["Где пристыкованы", "Сверху к «Поиску» и сзади к «Звезде»"], ["Особая роль «Поиска»", "Шлюз для выходов в «Орланах»"]],
        [["Progress MS payload", "up to 2,500 kg (fuel, water, air, food)"], ["Docked ports", "Zenith of Poisk & aft of Zvezda"], ["Poisk special role", "Russian EVA spacewalk airlock"]],
        "Незаметные труженики орбиты и малые исследовательские модули (МИМ) Российского сегмента. Беспилотные грузовые корабли «Прогресс МС» (созданы на базе «Союза», но без теплозащиты и кресел — на их месте топливные баки и стеллажи с провизией) доставляют воду, кислород, научное оборудование и регулярно включают свои двигатели, чтобы поднимать высоту орбиты всей МКС. Малый модуль «Рассвет» (снизу у «Зари») служит причалом для «Союзов», а верхний модуль «Поиск» (на «Звезде») — главный шлюз, через который российские космонавты выходят в открытый космос.",
        "The tireless supply freighters and mini-research docking modules of the Russian Segment. Uncrewed Progress MS ships deliver fuel, water, oxygen, food, and regularly fire their thrusters to boost the entire station's altitude. Below Zarya sits the Rassvet docking module, while Poisk above Zvezda doubles as the Russian spacewalk airlock.",
        "progress_cargo", "Wikipedia — Progress Spacecraft", "https://en.wikipedia.org/wiki/Progress_(spacecraft)"
      )
    ],

    // -------------------------------------------------------------------------
    // 2. ORLAN-MKS SPACESUIT (СКАФАНДР «ОРЛАН-МКС») — 8 PARTS
    // -------------------------------------------------------------------------
    orlan_mks: [
      P(1, "eva",
        "Жёсткая алюминиевая кираса (силовой торс)", "Rigid Aluminum Hard Upper Torso (Kirasa)",
        "Силовой панцирь", "Hard Torso",
        "Сварная герметичная оболочка из лёгкого алюминиевого сплава АМг6, покрытая снаружи многослойной термозащитной тканью «Ортон» — она бережёт космонавта от микрометеороидов и солнечного жара.",
        "Welded AMg6 aluminum alloy pressure torso wrapped externally in multi-layer thermal-micrometeoroid protective fabric.",
        [["Давление внутри", "40 кПа (0,4 атм чистого кислорода)"], ["Ресурс кирасы", "до 20 выходов в открытый космос"], ["Масса скафандра", "~110 кг на Земле"]],
        [["Internal pressure", "40 kPa (5.8 psi pure oxygen)"], ["Service life", "up to 20 spacewalks"], ["Total suit mass", "~110 kg on Earth"]],
        "Главная инженерная фишка российских скафандров «Орлан» (созданы в подмосковном НПП «Звезда»): грудная часть и шлем сделаны как единый жёсткий металлический панцирь — кираса. В отличие от американского скафандра, который нужно собирать из отдельных деталей с помощью напарника, в «Орлан» космонавт буквально «заходит» со спины, как в шкаф, и закрывает за собой люк за 3–5 минут без посторонней помощи. Один и тот же скафандр легко регулируется под рост от 165 до 190 см.",
        "The signature hallmark of NPP Zvezda's semi-rigid spacesuit architecture: torso and helmet form one solid aluminum shell. Rather than assembling pieces with a helper, a cosmonaut climbs into Orlan-MKS through a rear hatch in 3–5 minutes completely unassisted, and one suit adjusts to fit heights from 165 to 190 cm.",
        "eva_suit", "Wikipedia — Orlan Space Suit", "https://en.wikipedia.org/wiki/Orlan_space_suit"
      ),
      P(2, "thermal",
        "Задний люк-ранец системы жизнеобеспечения (СЖО)", "Rear-Entry Life Support Backpack (PLSS)",
        "Люк и ранец СЖО", "Life Support Door",
        "Алюминиевый корпус-дверца, два композитных баллона кислорода под давлением 420 атмосфер, химический патрон-поглотитель углекислого газа (гидроксид лития LiOH), водяной сублимационный охладитель и две гибкие радиоантенны сверху.",
        "Aluminum hatch housing, twin 420-bar composite O₂ bottles, lithium-hydroxide (LiOH) CO₂ scrubber cartridge, water-sublimator heat exchanger, and dual top telemetry antennas.",
        [["Автономная работа", "7–8 часов (+30 мин резерв)"], ["Климат-контроль", "Автоматический (впервые в мире!)"], ["Антенны сверху", "Голосовая радиосвязь и телеметрия"]],
        [["Autonomous runtime", "7–8 hours (+30 min backup)"], ["Climate control", "Fully automatic (world first!)"], ["Top whip antennas", "Voice radio & biomedical telemetry"]],
        "В откидной задней дверце-ранце спрятано всё, что поддерживает жизнь космонавта в безвоздушном пространстве: баллоны с кислородом, вентилятор, поглотитель выдыхаемого углекислого газа, радиостанция (её две тонкие антенны с красным маячком торчат сверху ранца) и система охлаждения. Главная инновация версии «МКС» — автоматический климат-контроль: компьютер по расходу кислорода сам «чувствует», тяжело ли работает космонавт, и меняет температуру воды в тонких трубочках его внутреннего костюма водяного охлаждения.",
        "The rear entry door doubles as an entire autonomous life-support backpack housing oxygen tanks, CO₂ scrubbers, cooling pumps, and the voice/telemetry radio (notice the twin whip antennas mounted on top). Orlan-MKS introduced automated thermal regulation: sensing exertion via oxygen consumption, it automatically adjusts water temperature inside the cosmonaut's cooling undergarment.",
        "eva_plss", "Wikipedia — Orlan Space Suit", "https://en.wikipedia.org/wiki/Orlan_space_suit"
      ),
      P(3, "optics",
        "Шлем и золотой солнцезащитный светофильтр", "Helmet & 24-Karat Gold Solar Visor",
        "Защита глаз от Солнца", "Gold Solar Visor",
        "Двухслойный ударопрочный поликарбонатный иллюминатор и внешний откидной щиток с тончайшим вакуумным напылением чистого 24-каратного золота (толщина слоя ~50 нанометров).",
        "Dual-pane impact-resistant polycarbonate pressure visor plus a hinged outer sun shield coated in ~50 nm of pure 24-karat gold.",
        [["Отражение тепла и УФ", "более 90% инфракрасного и УФ-света"], ["Толщина золота", "~50 нм (в 1000 раз тоньше волоса)"], ["Защита лица", "От микрометеороидов и ожогов"]],
        [["UV / IR reflection", "> 90% infrared & UV blocked"], ["Gold film thickness", "~50 nm (1,000× thinner than hair)"], ["Protection", "Micrometeoroid & solar-burn shield"]],
        "В космосе нет атмосферы и озонового слоя, поэтому прямой солнечный свет способен за секунды обжечь сетчатку и перегреть лицо. Золотое зеркальное забрало работает как идеальный оптический фильтр: микроскопический слой настоящего золота отражает опасное ультрафиолетовое и тепловое инфракрасное излучение, но мягко пропускает видимый свет, позволяя космонавту чётко различать цвета проводов и замков.",
        "Without Earth's atmosphere or ozone layer, raw sunlight in orbit would rapidly blind and scorch an astronaut's face. A razor-thin layer of pure 24-karat gold reflects >90% of harmful UV and infrared heat while letting clear visible light through for detailed work.",
        "eva_helmet", "Wikipedia — Orlan Space Suit", "https://en.wikipedia.org/wiki/Orlan_space_suit"
      ),
      P(4, "guidance",
        "Нагрудный пульт контроля и управления (БРТА)", "BRTA Chest Telemetry & Control Console",
        "Приборная панель", "Chest Display",
        "Корпус из анодированного алюминия, морозостойкий графический OLED-экран, крупные механические переключатели и краны подачи кислорода, удобные для работы в толстых перчатках.",
        "Anodized aluminum enclosure, cold-rated OLED screen, oversized toggle switches, and rotary oxygen valves built for pressurized gloves.",
        [["Экран", "Графический OLED (новинка «МКС»)"], ["Показывает", "Кислород, давление, CO₂, заряд"], ["Как читается", "Через зеркало на рукаве"]],
        [["Display", "Graphical OLED (MKS upgrade)"], ["Monitors", "O₂ reserve, pressure, CO₂, battery"], ["Readability", "Viewed via wrist mirror"]],
        "«Приборная панель автомобиля» прямо на груди космонавта. На ярком OLED-экране в реальном времени горят остаток кислорода, уровень углекислого газа, давление в скафандре и подсказки бортового компьютера при нештатной ситуации. Все тумблеры сделаны крупными, а кнопки разнесены так, чтобы их было легко нащупать и переключить даже в надутых жёстких перчатках.",
        "The cosmonaut's chest-mounted flight dashboard. Its cold-rated OLED display shows real-time oxygen reserve, suit pressure, CO₂ levels, and automated troubleshooting prompts, with oversized switches spaced for bulky pressurized gloves.",
        "bus_structure", "Wikipedia — Orlan Space Suit", "https://en.wikipedia.org/wiki/Orlan_space_suit"
      ),
      P(5, "optics",
        "Светодиодные фонари и нашлемная видеокамера", "Dual LED Headlamps & Helmet HD Camera",
        "Свет и прямой эфир", "Lights & Camera",
        "Ударопрочные титановые корпуса, радиационно-стойкие мощные белые светодиоды и компактная защищённая видеокамера с красным индикатором записи сверху шлема.",
        "Rugged titanium housings, radiation-tolerant high-CRI white LED headlamps, and a top-mounted EVA video camera with recording tally light.",
        [["Ночь на орбите", "35 минут каждые 92 минуты"], ["Видеопоток", "Прямая трансляция в ЦУП"], ["Питание", "От аккумулятора в ранце СЖО"]],
        [["Orbital night", "35 min every 92-min orbit"], ["Video stream", "Live downlink to Mission Control"], ["Power", "Internal PLSS backpack battery"]],
        "Каждые полтора часа МКС ныряет в полную тень Земли на 35 минут — там царит абсолютная чернота, где не видно даже собственных рук. Два ярких светодиодных фонаря по бокам шлема освещают рабочую зону, а миниатюрная камера на макушке передаёт картинку «от первого лица» прямо в Центр управления полётами (ЦУП), чтобы инженеры на Земле видели каждый закрученный болт.",
        "Every 92 minutes the ISS enters pitch-black Earth shadow for ~35 minutes. Dual helmet LED lamps illuminate the worksite while the top camera streams live first-person video to Mission Control so ground engineers can verify every step.",
        "optical_telescope", "NASA — International Space Station", "https://www.nasa.gov/international-space-station/"
      ),
      P(6, "eva",
        "Шарнирные гофры, подшипники, перчатки и ботинки", "Articulated Bellows, Bearings, Gloves & Boots",
        "Подвижность рук и ног", "Joints & Gloves",
        "Полиуретановые герметичные оболочки (заменили резину — служат вдвое дольше), силовая ткань из лавсана, металлические шарикоподшипники в плечах и запястьях, многослойные перчатки с силиконовыми накладками.",
        "Polyurethane pressure bladders (2× service life over rubber), Dacron restraint fabric, aluminum ball-bearing rings at shoulders and wrists, and thermal gloves with silicone grips.",
        [["Материал оболочек", "Синтетический полиуретан"], ["Термозащита рук", "От −120 до +120 °C при касании"], ["Фиксация ног", "Вставляются в «якорь» на станции"]],
        [["Bladder material", "Durable polyurethane"], ["Touch rating", "−120 °C to +120 °C surfaces"], ["Foot retention", "Locks into ISS foot restraints"]],
        "Если надуть обычный костюм в вакууме до 0,4 атмосферы, он раздуется как тугой резиновый мяч и не даст согнуть ни локоть, ни палец. Чтобы космонавт мог работать руками часами, в суставы встроены гофрированные «гармошки» постоянного объёма и подшипники вращения, а в «Орлан-МКС» прежние резиновые гермокамеры заменили на сверхпрочный полиуретан.",
        "Inflated to 40 kPa in vacuum, a simple suit would stiffen like a balloon. Constant-volume corrugated bellows and rotary bearing rings let cosmonauts bend elbows and wrists comfortably, while upgraded polyurethane bladders double the suit's service life.",
        "eva_suit", "Wikipedia — Orlan Space Suit", "https://en.wikipedia.org/wiki/Orlan_space_suit"
      ),
      P(7, "guidance",
        "Нарукавное зеркало и планшет-инструкция", "Wrist Inspection Mirror & EVA Cuff Checklist",
        "Зеркало и подсказки", "Wrist Mirror",
        "Полированная нержавеющая сталь (не разобьётся от случайного удара о поручень), огнестойкие карточки пошаговой инструкции и манжета из жаропрочной ткани Nomex.",
        "Shatterproof polished stainless-steel mirror, flame-resistant polymer checklist pages, and a Nomex cuff band.",
        [["Зачем зеркало?", "Видеть свой нагрудный пульт и спину"], ["Чек-лист", "Пошаговый план всего выхода"], ["Безопасность", "Металл вместо хрупкого стекла"]],
        [["Why a mirror?", "Read chest panel & blind spots"], ["Checklist", "Step-by-step EVA procedure guide"], ["Safety", "Shatterproof steel, never glass"]],
        "Из-за жёсткого кольца шлема космонавт не может опустить подбородок вниз, чтобы прочесть показания на собственном нагрудном пульте или заглянуть за кабельный разъём. Поэтому на левом рукаве всегда закреплены простое, но незаменимое стальное зеркало и перекидной блокнот-чек-лист с порядком всех операций.",
        "Because the rigid helmet collar prevents looking straight down at the chest console, cosmonauts wear a shatterproof polished-steel wrist mirror paired with a flip-page procedure checklist on the forearm cuff.",
        "bus_structure", "NASA — International Space Station", "https://www.nasa.gov/international-space-station/"
      ),
      P(8, "robotics",
        "Космический электрогайковёрт PGT", "Pistol Grip Tool (PGT) Precision Torque Driver",
        "Умный шуруповёрт", "Torque Driver",
        "Корпус из анодированного авиационного алюминия, встроенный микрокомпьютер контроля усилия, ЖК-экран и сменный аккумулятор в рукоятке.",
        "Anodized aerospace aluminum body, onboard torque-control microprocessor, LCD readout, and swappable battery grip.",
        [["Точность затяжки", "от 3 до 34 Н·м (погрешность ±5%)"], ["Память прибора", "Записывает число оборотов каждого болта"], ["Почему важен", "Нельзя сорвать резьбу на станции"]],
        [["Torque accuracy", "3 to 34 N·m (±5% precision)"], ["Data logging", "Records turns & torque per bolt"], ["Why critical", "Never strips a spacecraft fastener"]],
        "Самый знаменитый «шуруповёрт» в космонавтике. В открытом космосе сорвать резьбу или недотянуть болт на обшивке модуля смертельно опасно, поэтому электроника гайковёрта сама задаёт точный момент затяжки, ограничивает скорость вращения и отсчитывает обороты. Чтобы отдача инструмента не закрутила космонавта в невесомости, он предварительно фиксирует ботинки в станционном «якоре».",
        "Spaceflight's most iconic power tool. Because stripping a fastener on an orbiting module could be catastrophic, the PGT's microprocessor limits exact torque, speed, and turns while logging every bolt operation.",
        "robotic_arm", "NASA — International Space Station", "https://www.nasa.gov/international-space-station/"
      )
    ],

    // -------------------------------------------------------------------------
    // 3. TIANGONG SPACE STATION (CSS) — 9 PARTS
    // -------------------------------------------------------------------------
    tiangong: [
      P(1, "structure",
        "Базовый модуль «Тяньхэ» («Небесная гармония»)", "Tianhe Core Module",
        "Жилое ядро станции", "Station Core",
        "Алюминиево-литиевый сплав 2195 (легче и прочнее обычного алюминия), белая светоотражающая термоэмаль и золотистая многослойная термоизоляция (ЭВТИ) на кормовом агрегатном отсеке.",
        "2195 aluminum-lithium alloy (lighter and stronger than conventional aluminum), white thermal enamel, and gold multi-layer insulation (MLI) on the aft service section.",
        [["Запуск", "29 апреля 2021 (Чанчжэн-5B)"], ["Размеры / Масса", "16,6 × Ø 4,2 м · 22,6 тонны"], ["Внутри", "3 каюты, кухня, СЖО, 5-портовый узел"]],
        [["Launched", "April 29, 2021 (Long March 5B)"], ["Size / Mass", "16.6 × Ø 4.2 m · 22.6 tons"], ["Inside", "3 cabins, galley, life support, 5-port hub"]],
        "Командный центр и жилой дом китайской орбитальной станции «Тяньгун». Внутри расположены три отдельные спальные каюты для тайконавтов, мини-кухня с микроволновкой, тренажёры и замкнутая система регенерации воды и кислорода. Спереди модуль венчает шарообразный 5-портовый стыковочный узел, к которому пристыкованы две научные лаборатории и прибывающие корабли.",
        "The command center and living quarters of China's Tiangong Space Station, housing three private crew cabins, galley, exercise gear, closed-loop life support, and the forward 5-port spherical docking node linking both science labs and visiting ships.",
        "tiangong_core", "CMSA — Tiangong Space Station", "https://en.cmse.gov.cn/"
      ),
      P(2, "science",
        "Лаборатория «Вэньтянь» и шлюз выхода в космос", "Wentian Lab Module & Spacewalk Airlock",
        "Биология и шлюз ВКД", "Bio Lab & Airlock",
        "Герметичный алюминиевый корпус с противометеоритной защитой и титановый люк шлюза диаметром 1 метр; на торцевом узле крыла установлен зелёный навигационный огонь правого борта.",
        "Pressurized aluminum hull with micrometeoroid shields, 1-meter titanium EVA hatch, and a green starboard navigation strobe mounted on the outer solar-drive collar.",
        [["Запуск", "24 июля 2022 года"], ["Длина / Масса", "17,9 м · 23,2 тонны"], ["Профиль", "Биология, экология и главный шлюз ВКД"]],
        [["Launched", "July 24, 2022"], ["Length / Mass", "17.9 m · 23.2 tons"], ["Role", "Life sciences & primary EVA airlock"]],
        "Правое плечо T-образной станции «Тяньгун» («Вопросы к небу»). Внутри тайконавты выращивают космический рис и изучают аквариумных рыбок данио в замкнутой экосистеме. Кроме того, «Вэньтянь» полностью дублирует систему управления базового модуля «Тяньхэ» (на случай аварии) и служит главным просторным шлюзом для выходов в открытый космос (ВКД). На его дальнем торце мигает зелёный навигационный огонь правого борта.",
        "The starboard arm of Tiangong's T-shape ('Quest for the Heavens'). Focused on space biology and closed ecosystems, Wentian also serves as a full backup flight controller for Tianhe and provides the station's primary spacewalk airlock, marked by a green starboard strobe at its outer tip.",
        "wentian_airlock", "CMSA — Tiangong Space Station", "https://en.cmse.gov.cn/"
      ),
      P(3, "science",
        "Лаборатория «Мэнтянь» и автоматический грузовой шлюз", "Mengtian Lab Module & Automated Cargo Airlock",
        "Физика и грузовой шлюз", "Physics & Cargo Lock",
        "Алюминиево-литиевый герметичный корпус, внешние открытые платформы для вакуумных экспериментов и квадратный автоматический шлюз; на дальнем торце — красный навигационный огонь левого борта.",
        "Al-Li pressure hull, vacuum experiment mounting racks, automated square payload airlock, and a red port-side navigation strobe at the outer tip.",
        [["Запуск", "31 октября 2022 года"], ["Длина / Масса", "17,9 м · 23,3 тонны"], ["Профиль", "Холодные атомные часы и микрогравитация"]],
        [["Launched", "October 31, 2022"], ["Length / Mass", "17.9 m · 23.3 tons"], ["Role", "Cold atomic clocks & microgravity physics"]],
        "Левое плечо станции («Мечты о небесах»), посвящённое фундаментальной физике: здесь работают сверхточные холодные атомные часы, печи материаловедения и установки физики жидкостей. Вместо выхода людей в скафандрах «Мэнтянь» использует умный грузовой шлюз — аппаратуру закладывают внутрь, шлюз откачивает воздух, а внешний робот-манипулятор сам переносит приборы на открытую палубу. На конце модуля установлен красный огонь левого борта.",
        "The port arm ('Dreaming of the Heavens'), hosting cold-atom optical clocks, fluid physics, and materials furnaces. Its automated cargo airlock passes experiments directly into vacuum for robotic installation without requiring spacewalks, marked by a red port strobe at its tip.",
        "mengtian_airlock", "CMSA — Tiangong Space Station", "https://en.cmse.gov.cn/"
      ),
      P(4, "power",
        "4 гигантских гибких солнечных крыла (размах 55 м)", "4 Giant Flexible Lab Solar Wings (55 m Span)",
        "Гибкие крылья СБ", "Flexible Solar Wings",
        "Трёхкаскадные тонкоплёночные элементы из арсенида галлия (GaAs, КПД выше 30%) на сверхтонкой гибкой полиимидной плёнке (толщина полотна менее 0,7 мм) и двухосевые поворотные приводы слежения за Солнцем.",
        "Triple-junction flexible gallium arsenide cells (>30% efficiency) on ultra-thin <0.7 mm polyimide blankets driven by dual-axis solar gimbals.",
        [["Размах пары крыльев", "55 метров (площадь >110 м² на модуль)"], ["Пиковая мощность", "до 100 кВт на всю станцию"], ["Складывание", "Гармошкой в узкий пакет при запуске"]],
        [["Wingtip span", "55 meters (>110 m² per lab)"], ["Peak power", "up to 100 kW station-wide"], ["Stowage", "Folds accordion-flat for launch"]],
        "Главный визуальный символ станции «Тяньгун»: по два колоссальных гибких «паруса» на концах обеих лабораторий. В отличие от жёстких панелей прошлого века, эти крылья тоньше банковской карты и складываются гармошкой, а в космосе расправляются на 55 метров и непрерывно поворачиваются по двум осям прямо на Солнце.",
        "Tiangong's unmistakable hallmark: four giant paper-thin flexible solar wings spanning 55 meters across both laboratory tips, tracking the Sun continuously on dual-axis gimbals.",
        "solar_wing", "Wikipedia — Tiangong Space Station", "https://en.wikipedia.org/wiki/Tiangong_space_station"
      ),
      P(5, "thermal",
        "Солнечные крылья и радиаторы модуля «Тяньхэ»", "Tianhe Core Solar Wings & Thermal Radiators",
        "Питание и охлаждение", "Core Power & Thermal",
        "Гибкие трёхкаскадные панели GaAs и алюминиевые сотовые радиаторы терморегулирования с замкнутыми жидкостными контурами охлаждения.",
        "Flexible triple-junction GaAs arrays and aluminum honeycomb thermal radiators plumbed with external cooling loops.",
        [["Площадь СБ «Тяньхэ»", "~67 м² (2 крыла в корме)"], ["Роль", "Питание ядра и отвод лишнего тепла"]],
        [["Tianhe array area", "~67 m² (twin aft wings)"], ["Role", "Core power & waste-heat rejection"]],
        "Собственные солнечные батареи базового модуля обеспечивали «Тяньхэ» электричеством первые полтора года до прибытия лабораторий, а белые корпусные радиаторы сверху и снизу сбрасывают тепло от жилых отсеков и компьютеров в космический вакуум.",
        "Tianhe's own pair of aft solar wings powered the station during its first 15 months before the labs docked, while dorsal and ventral white radiators reject cabin and avionics heat into space.",
        "radiator_thermal", "CMSA — Tiangong Space Station", "https://en.cmse.gov.cn/"
      ),
      P(6, "robotics",
        "Сдвоенные роботы-манипуляторы (10 м + 5 м)", "Dual Robotic Arms (10 m Tianhe + 5 m Wentian)",
        "Сдвоенные роботы", "Dual Robotic Arms",
        "Лёгкие углепластиковые стрелы, 7-осевые волновые редукторы и симметричные захваты, позволяющие соединять обе руки в одну.",
        "Carbon-fiber composite booms, 7-DOF harmonic drives, and symmetric end effectors that can lock both arms end-to-end.",
        [["Большая рука («Тяньхэ»)", "10,2 м (переносит модули до 25 т!)"], ["Малая рука («Вэньтянь»)", "5 м (точность позиционирования < 1 мм)"], ["Секретная функция", "Стыкуются в единую 15-метровую стрелу!"]],
        [["Large arm (Tianhe)", "10.2 m (moves 25-ton modules!)"], ["Small arm (Wentian)", "5 m (sub-millimeter precision)"], ["Combined mode", "Links into a single 15 m crane!"]],
        "Уникальная двухроботная система: мощная 10-метровая рука на «Тяньхэ» способна переставлять целые 23-тонные модули станции, а аккуратная 5-метровая рука на «Вэньтяне» меняет хрупкие научные датчики с миллиметровой точностью. При необходимости большая рука хватает малую за кончик — и они превращаются в единый 15-метровый космический кран!",
        "An ingenious dual-arm setup: Tianhe's heavy 10.2 m arm relocates entire 23-ton modules, while Wentian's agile 5 m arm handles delicate sensors — and the two can lock together into a single 15-meter reach.",
        "robotic_arm", "Wikipedia — Tiangong Space Station", "https://en.wikipedia.org/wiki/Tiangong_space_station"
      ),
      P(7, "propulsion",
        "4 ионных плазменных двигателя LHT-100", "4× LHT-100 Hall-Effect Ion Thrusters",
        "Ионная коррекция орбиты", "Hall Ion Thrusters",
        "Термостойкий керамический разрядный канал (нитрид бора), магнитные катушки, полый катод и ксенон (инертный газ) в качестве рабочего тела.",
        "Boron-nitride ceramic discharge channel, magnetic circuit, hollow cathode, and inert xenon gas propellant.",
        [["Тяга", "4 × 80 мН (вместе 320 мН)"], ["Экономия топлива", "В 5 раз выше химических ракет!"], ["Мировой рекорд", "Впервые на пилотируемой станции"]],
        [["Thrust", "4 × 80 mN (320 mN total)"], ["Fuel efficiency", "5× higher than chemical rockets!"], ["World first", "First on a crewed space station"]],
        "Технологический прорыв: «Тяньгун» стала первой пилотируемой станцией в истории, которая борется с торможением о верхнюю атмосферу с помощью электрических плазменных двигателей Холла! Вместо сжигания тонн токсичного ракетного топлива они ионизируют инертный газ ксенон и разгоняют его магнитным полем, экономя в пять раз больше топлива и резко сокращая число топливных грузовиков.",
        "A world first in human spaceflight: Tiangong counters atmospheric drag with four electric Hall-effect plasma thrusters instead of burning tons of chemical propellant, cutting station-keeping fuel mass by ~5×.",
        "hall_thruster", "Wikipedia — Tiangong Space Station", "https://en.wikipedia.org/wiki/Tiangong_space_station"
      ),
      P(8, "vehicle",
        "Пилотируемый корабль «Шэньчжоу»", "Shenzhou Crewed Spacecraft",
        "Корабль тайконавтов", "Crew Spacecraft",
        "Трёхмодульный алюминиевый корпус (орбитальный отсек, спускаемая капсула с теплозащитой, агрегатный отсек) и два солнечных крыла.",
        "Three-module aluminum structure (orbital bay, heat-shielded re-entry capsule, service bay) with twin solar arrays.",
        [["Экипаж", "3 тайконавта (экспедиции по 6 мес)"], ["Масса", "~7,8 тонны"], ["Точка стыковки", "Нижний порт узла «Тяньхэ»"]],
        [["Crew", "3 taikonauts (6-month shifts)"], ["Mass", "~7.8 metric tons"], ["Docking port", "Nadir port of Tianhe hub"]],
        "Китайский пилотируемый корабль («Священная ладья»), вдохновлённый надёжной трёхмодульной компоновкой «Союза», но более крупный и просторный. Пристыкованный снизу к шаровому узлу «Тяньхэ», он доставляет сменные экипажи и круглосуточно дежурит на случай экстренного возвращения на Землю.",
        "China's three-module crewed spacecraft ('Divine Vessel'). Berthed at Tianhe's nadir port, it rotates three-person crews every six months and stands ready as a 24/7 emergency return capsule.",
        "shenzhou_ship", "CMSA — Tiangong Space Station", "https://en.cmse.gov.cn/"
      ),
      P(9, "vehicle",
        "Грузовой корабль «Тяньчжоу»", "Tianzhou Cargo Resupply Spacecraft",
        "Тяжёлый грузовик КНР", "Heavy Cargo Ship",
        "Алюминиевый герметичный грузовой отсек и негерметичный кормовой модуль с баками автоматической дозаправки топливом.",
        "Pressurized aluminum cargo cylinder plus an unpressurized aft propulsion and automated refueling bay.",
        [["Грузоподъёмность", "до 7,4 тонны (один из лидеров мира!)"], ["Дозаправка", "Автоматическая перекачка в станцию"], ["Точка стыковки", "Кормовой порт «Тяньхэ»"]],
        [["Cargo capacity", "up to 7.4 tons (class-leading!)"], ["Refueling", "Automated propellant transfer"], ["Docking port", "Aft port of Tianhe"]],
        "Один из самых вместительных космических грузовиков в мире («Небесный корабль»). Привозит сразу до 7,4 тонны еды, воды, скафандров и научных приборов, умеет автоматически дозаправлять станцию, а перед затоплением в океане забирает отходы экипажа.",
        "One of the highest-capacity robotic freighters flying today, hauling up to 7.4 tons of food, water, propellant, and research racks to Tianhe's aft port.",
        "tianzhou_cargo", "CMSA — Tiangong Space Station", "https://en.cmse.gov.cn/"
      )
    ],

    // -------------------------------------------------------------------------
    // 4. SPACEX STARLINK v2 MINI (DIRECT-TO-CELL) — 8 PARTS
    // -------------------------------------------------------------------------
    starlink: [
      P(1, "structure",
        "Плоское шасси 4,1×2,7 м и антибликовые зеркала", "Flat 4.1×2.7 m Chassis & Anti-Glint Mirrors",
        "Плоский корпус", "Flat-Pack Chassis",
        "Фрезерованный алюминиево-углепластиковый корпус, специальная чёрная краска пониженного отражения и наклеенная диэлектрическая зеркальная плёнка (отводит солнечные блики мимо наземных телескопов).",
        "Machined aluminum-CFRP flat body, low-reflectivity dark paint, and specular dielectric mirror film that redirects sunlight away from ground telescopes.",
        [["Размеры корпуса", "4,1 × 2,7 м (высота в стопке ~20 см)"], ["Масса спутника", "~730–800 кг"], ["Зачем зеркала?", "Снижают блеск на небе в ~10 раз!"]],
        [["Chassis footprint", "4.1 × 2.7 m (~20 cm stowed height)"], ["Satellite mass", "~730–800 kg"], ["Why mirrors?", "Cuts optical brightness by ~10×!"]],
        "Инженерная революция SpaceX: вместо привычного «шкафа» спутник сделали плоским, как гигантский стол, чтобы укладывать по 20–24 аппарата стопкой под обтекателем ракеты Falcon 9 без тяжёлой башни-держателя. Чтобы яркие спутники не мешали астрономам снимать звёздное небо, корпус покрыт диэлектрическими зеркалами — они отражают солнечный свет в сторону пустого космоса, а не вниз к Земле. На передних углах корпуса стоят два навигационных огня (белый и красный).",
        "SpaceX replaced bulky box satellites with a table-flat chassis so 20–24 spacecraft stack tightly inside a Falcon 9 fairing with zero dispenser tower. To protect astronomy, dielectric mirror film reflects sunlight away from Earth instead of scattering it down, cutting visible brightness by ~10×.",
        "bus_structure", "SpaceX — Brightness Mitigation Whitepaper", "https://api.starlink.com/public-files/BrightnessMitigationBestPracticesSatelliteOperators.pdf"
      ),
      P(2, "power",
        "Два 6-секционных солнечных крыла (~30 м)", "Twin 6-Panel Solar Wings (~30 m Span)",
        "Двойные крылья СБ", "Twin Solar Wings",
        "Высокоэффективные кремниевые фотоэлементы на углепластиковой подложке со светлым термоотражающим тыльным слоем и поворотными приводами слежения за Солнцем (SADA).",
        "High-efficiency silicon cells on CFRP panels with a bright thermal backing and motorized rotary Sun-tracking drives (SADA).",
        [["Размах в космосе", "~30 метров (площадь ~105 м²)"], ["Конструкция v2 Mini", "2 симметричных крыла по 6 секций"], ["Отличие от v1.5", "У первого поколения было 1 крыло-«плавник»"]],
        [["Deployed span", "~30 meters (~105 m² area)"], ["v2 Mini layout", "2 symmetric 6-panel wings"], ["vs. gen-1 v1.5", "Gen-1 had a single vertical shark-fin"]],
        "Главное внешнее отличие второго поколения Starlink v2 Mini от старых аппаратов v1.5. Мощность радиопередатчиков выросла в 4 раза, а новый аргоновый двигатель потребляет свыше 4 кВт — одного «плавника» уже не хватало. Поэтому в космосе спутник распахивает два длинных 6-секционных крыла общим размахом с крылья пассажирского самолёта Boeing 737!",
        "The unmistakable visual change from first-generation Starlink v1.5. Because v2 Mini carries 4× the radio capacity and a 4.2 kW argon thruster, it unfolds twin 6-panel solar wings spanning ~30 meters — nearly the wingspan of a Boeing 737.",
        "solar_wing", "SpaceX — Starlink Technology", "https://www.starlink.com/technology"
      ),
      P(3, "comms",
        "4 плоские интернет-антенны (АФАР Ku/Ka)", "4× Nadir Ku/Ka-Band Active Phased Arrays",
        "Интернет-антенны", "User Phased Arrays",
        "Многослойные высокочастотные печатные платы с тысячами крошечных кремний-германиевых (SiGe) микросхем-фазовращателей, встроенных прямо в нижнюю панель корпуса.",
        "Multi-layer RF circuit boards integrating thousands of silicon-germanium (SiGe) phase-shifter microchips flush across the nadir underside.",
        [["Частоты", "Ku-диапазон (10,7–14,5 ГГц)"], ["Ёмкость спутника", "~80–96 Гбит/с (в 4× выше v1.5)"], ["Наведение лучей", "Мгновенно электроникой (без моторов)"]],
        [["User spectrum", "Ku-band (10.7–14.5 GHz)"], ["Total throughput", "~80–96 Gbps (4× gen-1)"], ["Beam control", "Pure microsecond electronic steering"]],
        "Четыре плоские активные фазированные антенные решётки (АФАР) на «животе» спутника. Внутри каждой плитки — тысячи мини-передатчиков, меняющих фазу радиоволны за миллионные доли секунды. Без единой движущейся детали они рисуют на Земле десятки узких лучей и «удерживают» их точно на абонентских тарелках, пока сам спутник проносится мимо на скорости 27 500 км/ч.",
        "Four flush-mounted active phased-array tiles across the spacecraft's underside. Thousands of microscopic phase shifters steer dozens of narrow broadband beams electronically in microseconds, holding steady coverage cells while the satellite races overhead at 27,500 km/h.",
        "phased_array", "SpaceX — Starlink Technology", "https://www.starlink.com/technology"
      ),
      P(4, "comms",
        "Выносная сотовая антенна Direct-to-Cell (25 м²)", "Deployable Direct-to-Cell Cellular Array (25 m²)",
        "Сотовая вышка 4G", "Cellular Array",
        "Сверхлёгкая раскладная фазированная решётка сотового диапазона (1,9–2,0 ГГц) на титановых кронштейнах со сверхчувствительными усилителями слабых сигналов.",
        "Ultra-lightweight hinged cellular phased array (1.9–2.0 GHz LTE/PCS) on titanium arms packed with ultra-low-noise receivers.",
        [["Площадь полотна", "~25 м² (5 × 5 м на сотовой версии)"], ["Стандарт", "Обычный 4G LTE без смены телефона!"], ["Роль", "Космическая базовая станция (eNodeB)"]],
        [["Array area", "~25 m² (DTC variant)"], ["Standard", "Standard 4G LTE to any smartphone!"], ["Role", "Orbital eNodeB cell tower"]],
        "Буквально «вышка сотовой связи в космосе». Обычный смартфон в кармане имеет крошечную антенну и слабый передатчик, рассчитанный на пару километров до ближайшего столба. Чтобы «услышать» его с высоты 350–500 км, на носу спутника v2 Mini раскрывается огромная чувствительная сотовая решётка, а бортовой модем в реальном времени компенсирует эффект Доплера от огромной орбитальной скорости.",
        "Literally a cell tower in orbit. Because everyday smartphones have tiny antennas built for a few kilometers of range, Direct-to-Cell Starlink satellites unfold this massive 25 m² cellular phased array and run an onboard eNodeB modem that cancels orbital Doppler shift.",
        "phased_array", "SpaceX — Direct to Cell", "https://www.starlink.com/business/direct-to-cell"
      ),
      P(5, "comms",
        "2 поворотные шлюзовые антенны (E- и Ka-диапазон)", "Dual Gimbaled E/Ka-Band Gateway Dishes",
        "Канал к шлюзам", "Gateway Backhaul",
        "Композитные параболические зеркала на двухосевых кардановых подвесах с высокочастотными волноводами Ka (28 ГГц) и нового E-диапазона (71–86 ГГц).",
        "Composite parabolic dishes on 2-axis motorized gimbals equipped with Ka-band (28 GHz) and wide E-band (71–86 GHz) waveguides.",
        [["Частоты шлюза", "Ka (28 ГГц) + E-band (71–86 ГГц)"], ["Зачем 2 тарелки?", "Мгновенная передача без обрыва связи"], ["Выигрыш E-band", "Полоса в 4 раза шире Ka-диапазона"]],
        [["Gateway bands", "Ka (28 GHz) + E-band (71–86 GHz)"], ["Why 2 dishes?", "Seamless make-before-break handover"], ["E-band edge", "4× wider spectrum than Ka-band"]],
        "Пара поворотных белых тарелок снизу в корме — это «оптоволоконный кабель» спутника к наземным станциям сопряжения (шлюзам), подключённым к глобальному интернету. Переход поколения v2 Mini на сверхвысокие частоты E-диапазона позволил прокачивать вчетверо больше трафика.",
        "Twin steerable white dishes beneath the aft deck backhaul aggregated user data down to terrestrial Gateway stations wired into the internet backbone. Adding E-band spectrum on v2 Mini quadrupled trunk capacity.",
        "parabolic_dish", "SpaceX — Starlink Technology", "https://www.starlink.com/technology"
      ),
      P(6, "comms",
        "3 оптических лазерных терминала (Space Lasers)", "3× Optical Space-Laser Crosslinks",
        "Лазерная магистраль", "Space Lasers",
        "Компактные кардановые головки из титана и анодированного алюминия, быстрые пьезозеркала наведения и инфракрасные лазеры (длина волны 1550 нм).",
        "Compact titanium/aluminum gimbaled heads, fast-steering piezo mirrors, and 1550 nm infrared laser transceivers.",
        [["Скорость 1 луча", "до 100 Гбит/с"], ["Дальность в вакууме", "до 5 400 км между спутниками"], ["Суточный трафик", "более 42 петабайт в день"]],
        [["Link rate", "up to 100 Gbps per laser"], ["Vacuum range", "up to 5,400 km sat-to-sat"], ["Daily traffic", "> 42 petabytes/day across mesh"]],
        "Три «глазка» с бирюзовыми линзами по краям корпуса превращают тысячи одиночных спутников в единую глобальную сеть. Свет в вакууме летит на ~47% быстрее, чем внутри стеклянного подводного кабеля, поэтому лазерные лучи связывают Антарктиду, самолёты над океаном и далёкие континенты с минимальной задержкой.",
        "Three optical turrets along the chassis rim weave thousands of satellites into a space-based mesh internet. Because light travels ~47% faster in vacuum than in undersea glass fiber, space lasers deliver low-latency connectivity over oceans and both poles.",
        "laser_isl", "SpaceX — Starlink Technology", "https://www.starlink.com/technology"
      ),
      P(7, "propulsion",
        "Аргоновый плазменный двигатель Холла (170 мН)", "SpaceX Argon Hall-Effect Thruster (170 mN)",
        "Аргоновый двигатель", "Argon Thruster",
        "Керамический канал из нитрида бора, электромагнитные катушки, полый катод-нейтрализатор и бак сжатого аргона (обычный газ из воздуха!).",
        "Boron-nitride ceramic discharge channel, magnetic coils, custom argon hollow cathode, and high-pressure argon tank.",
        [["Рабочее тело", "Аргон (впервые в космонавтике!)"], ["Тяга / Мощность", "170 мН / 4,2 кВт (в 2,4× мощнее v1.5)"], ["Экономика", "В ~100 раз дешевле редкого ксенона"]],
        [["Propellant", "Argon (world first in orbit!)"], ["Thrust / Power", "170 mN / 4.2 kW (2.4× gen-1)"], ["Cost advantage", "~100× cheaper than scarce xenon"]],
        "Первый в истории космонавтики серийный плазменный двигатель на аргоне. Раньше все спутники летали на сверхдорогом ксеноне или криптоне, но аргон составляет почти 1% земного воздуха и стоит копейки. Двигатель ионизирует газ и выбрасывает светящуюся струю плазмы со скоростью десятки километров в секунду — этого хватает для подъёма орбиты, автоматического уклонения от космического мусора и полного сгорания в атмосфере в конце службы.",
        "The first flight-proven argon Hall thruster in history. Replacing scarce xenon and krypton with abundant argon — ~1% of Earth's air — slashes propellant cost while delivering 2.4× the thrust of gen-1 thrusters for orbit raising, automated debris avoidance, and clean end-of-life deorbiting.",
        "hall_thruster", "SpaceX — Starlink Technology", "https://www.starlink.com/technology"
      ),
      P(8, "guidance",
        "Звёздные датчики и блок ориентации", "Star Trackers & Attitude Control Suite",
        "Ориентация по звёздам", "Star Trackers",
        "Две миниатюрные оптические камеры с чёрными блендами от Солнца, три электрических маховика (вращают спутник без топлива) и приёмник GPS.",
        "Dual baffled star-tracker cameras, three electric reaction wheels (propellantless slewing), and a spaceborne GPS receiver.",
        [["Точность", "Единицы угловых секунд"], ["Автопилот", "Сам уклоняется от обломков мусора"]],
        [["Accuracy", "Arcsecond-level 3-axis lock"], ["Autonomy", "Automated collision avoidance"]],
        "«Глаза и вестибулярный аппарат» спутника на верхней грани корпуса. Камеры постоянно фотографируют звёздное небо и сверяют созвездия с бортовым каталогом, удерживая аппарат строго ровно — иначе узкий лазерный луч промахнулся бы мимо соседнего спутника на десятки километров.",
        "The spacecraft's eyes and inner ear on the zenith deck. Matching star patterns against an onboard catalog, these cameras maintain arcsecond attitude precision essential for holding narrow laser crosslinks and executing autonomous collision avoidance.",
        "star_tracker", "SpaceX — Starlink Technology", "https://www.starlink.com/technology"
      )
    ],

    // -------------------------------------------------------------------------
    // 5. BURO 1440 RASSVET («РАССВЕТ», БЮРО 1440) — 7 PARTS
    // -------------------------------------------------------------------------
    buro1440: [
      P(1, "comms",
        "6 плоских абонентских антенн 5G NTN (АФАР)", "6× Nadir 5G NTN Active Phased Arrays",
        "Связь 5G NTN", "5G NTN Arrays",
        "Многослойные высокочастотные платы (Ku/Ka-диапазон) с российскими и заказными приёмо-передающими модулями в анодированных теплоотводящих рамках.",
        "Multi-layer Ku/Ka-band RF boards housing active beamforming T/R modules inside anodized thermal frames.",
        [["Стандарт связи", "3GPP 5G NTN (единый сотовый стандарт)"], ["Тест «Рассвет-2» (2024)", "Скорость 48 Мбит/с · пинг 42 мс"], ["Назначение", "Интернет в самолётах, поездах и регионах"]],
        [["Protocol", "Native 3GPP 5G NTN"], ["Rassvet-2 flight test", "48 Mbps · 42 ms RTT ping"], ["Use cases", "Aviation, rail, maritime & remote regions"]],
        "Шесть плоских активных фазированных антенных решёток (АФАР) на нижней стороне спутника, направленной к Земле. Они работают по современному международному стандарту 5G NTN (Non-Terrestrial Networks — «неземные сотовые сети»), формируя узкие электронные лучи для скоростного интернета на борту самолётов, поездов дальнего следования и в отдалённых посёлках без оптоволокна.",
        "Six nadir active phased-array tiles delivering native 3GPP 5G Non-Terrestrial Network (NTN) broadband — electronically steering high-speed beams down to aircraft, trains, ships, and remote towns beyond terrestrial fiber.",
        "phased_array", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      ),
      P(2, "comms",
        "4 лазерных терминала межспутниковой связи (10 Гбит/с)", "4× Optical Inter-Satellite Laser Terminals (10 Gbps)",
        "Лазерная связь 10 Гбит/с", "10 Gbps Laser ISL",
        "Двухосевые поворотные турели из титана и углепластика, просветлённая оптика с золотым антибликовым кольцом бленды и инфракрасный лазер.",
        "2-axis titanium/CFRP gimbaled turrets, coated optical apertures with gold baffle collars, and infrared laser transceivers.",
        [["Подтверждено на орбите", "10 Гбит/с (миссия «Рассвет-2», 2024)"], ["Передано в тесте", "свыше 1,5 терабайта без потерь"], ["Расположение", "4 угла палубы (вперёд, назад и вбок)"]],
        [["Flight-proven rate", "10 Gbps (Rassvet-2, 2024)"], ["Verified transfer", "> 1.5 terabytes error-free"], ["Geometry", "4 corner turrets (in-plane & cross-plane)"]],
        "Четыре оптические «пушки» с бирюзовыми линзами по углам верхней палубы — полностью российская разработка БЮРО 1440. В 2024 году они успешно прошли космические испытания, передав более полутора терабайт данных со скоростью 10 Гбит/с. В серийной группировке эти лазеры свяжут соседние спутники в единую космическую магистраль, работающую даже там, где внизу нет ни одной наземной станции.",
        "Four corner optical turrets developed in-house by Buro 1440 and flight-verified in 2024 at 10 Gbps (>1.5 TB error-free). Linking neighbors ahead, behind, and across orbital planes, they route traffic over oceans and the Arctic without ground relays.",
        "laser_isl", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      ),
      P(3, "propulsion",
        "Российский плазменный двигатель (ЭРД) и кормовой отсек", "Domestic Hall-Effect Plasma Thruster & Aft Bay",
        "Плазменный двигатель", "Hall Thruster",
        "Керамический разрядный канал, титановый магнитопровод, внешний катод-нейтрализатор и бронированный кормовой отсек, надёжно укрывающий топливные баки внутри корпуса.",
        "Ceramic discharge ring, titanium magnetic circuit, external hollow cathode, and an armored aft bulkhead shielding internal propellant tanks.",
        [["Тип двигателя", "Электроракетный плазменный (Холла)"], ["Компоновка баков", "Скрыты под защитной обшивкой"], ["Задача", "Подъём на 800 км и безопасное сведение"]],
        [["Thruster type", "Hall-effect electric propulsion"], ["Propellant tanks", "Shielded internally inside aft bay"], ["Role", "Orbit raising to 800 km & deorbiting"]],
        "Собственный электроракетный двигатель (ЭРД) разработки БЮРО 1440, уже подтверждённый лётными испытаниями на «Рассвете-2». Газ внутри двигателя превращается в плазму и ускоряется магнитным полем, создавая мягкую, но невероятно экономичную тягу. Топливные баки полностью укрыты под силовой обшивкой кормы для защиты от микрометеороидов.",
        "Buro 1440's in-house Hall-effect electric thruster, flight-tested aboard Rassvet-2. Accelerating ionized gas with magnetic fields for ultra-high efficiency, it lifts the spacecraft to 800 km while keeping propellant tanks safely enclosed inside the aft bulkhead.",
        "hall_thruster", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      ),
      P(4, "power",
        "2 солнечных крыла (производство Москва) и приводы SADA", "Twin 3-Panel Solar Wings (Moscow Plant) + SADA",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы на основе арсенида галлия (GaAs), лёгкие углепластиковые рамы и поворотные электроприводы слежения за Солнцем (SADA).",
        "Triple-junction GaAs solar cells, lightweight CFRP panel frames, and motorized Solar Array Drive Assemblies (SADA).",
        [["Конструкция", "2 крыла × 3 жёсткие секции"], ["Производство", "Серийная конвейерная линия в Москве"], ["Слежение", "Непрерывный поворот перпендикулярно Солнцу"]],
        [["Configuration", "2 wings × 3 rigid panels"], ["Production", "High-rate Moscow manufacturing line"], ["Tracking", "Continuous SADA solar tracking"]],
        "Два симметричных трёхсекционных крыла, выпускаемых серийно на собственном производстве в Москве. Поворотные приводы SADA (Solar Array Drive Assembly) плавно разворачивают панели прямо на Солнце на каждом витке, заряжая литий-ионные аккумуляторы для работы на ночной стороне Земли.",
        "Twin 3-panel GaAs wings built on Buro 1440's high-rate Moscow production line. Motorized SADA shafts continuously rotate the arrays face-on to the Sun, charging onboard Li-Ion batteries for orbital eclipses.",
        "solar_wing", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      ),
      P(5, "structure",
        "Плоский кассетный корпус, радиаторы и золотая ЭВТИ", "Flat Dispenser-Stacked Bus, Radiators & Gold MLI",
        "Корпус и термозащита", "Flat Bus & Thermal",
        "Алюминиевые сотовые панели (лёгкие, как картон, но жёсткие, как сталь), золотистая экранно-вакуумная теплоизоляция (ЭВТИ — многослойная каптоновая фольга-термос) и белые боковые радиаторы сброса тепла.",
        "Aluminum honeycomb structural panels, crinkled gold Kapton multi-layer insulation (MLI), and flush white side thermal radiators.",
        [["Укладка в ракете", "Плоской стопкой под обтекателем «Союз-2»"], ["Класс массы", "~300–450 кг (серийное поколение)"], ["Огни на углах", "Зелёный и красный бортовые маячки"]],
        [["Launch stacking", "Flat-packed inside Soyuz-2 fairings"], ["Class mass", "~300–450 kg (production series)"], ["Corner beacons", "Green & red orientation strobes"]],
        "Низкий плоский корпус спроектирован специально для пакетных запусков: по 15–16 аппаратов укладываются друг на друга в обтекателе ракеты «Союз-2» и фиксируются титановыми угловыми замками. Золотистая мятая фольга сверху (ЭВТИ) работает как термос против перепадов температур ±130 °C, боковые белые пластины-радиаторы отводят тепло от мощных 5G-передатчиков, а на передних углах корпуса видны зелёный и красный навигационные маячки.",
        "A low-profile flat chassis built for dense multi-satellite Soyuz-2 launches using corner hold-down lugs. Gold Kapton MLI insulates avionics across ±130 °C orbital swings, white side radiators dump 5G transmitter heat, and corner green/red beacons mark spacecraft orientation.",
        "bus_structure", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      ),
      P(6, "comms",
        "Шлюзовая тарелка Ka-диапазона и командная спираль", "Gimbaled Ka-Band Gateway Dish & S-Band Helix",
        "Шлюз и управление", "Gateway & TT&C",
        "Белое композитное параболическое зеркало на поворотном подвесе (снизу) и медная спиральная антенна S-диапазона на титановом фланце (сверху).",
        "White composite gimbaled Ka-band parabolic dish (nadir) and a copper S-band helical command antenna (zenith).",
        [["Шлюзовой канал", "Ka-диапазон (выход в наземный интернет)"], ["Командный канал", "S-диапазон (команды ЦУП и телеметрия)"]],
        [["Gateway trunk", "Ka-band to terrestrial internet hubs"], ["Command link", "S-band TT&C health & commands"]],
        "Поворотная белая тарелка под кормой сбрасывает весь интернет-трафик пользователей на наземные станции сопряжения. А компактная медная пружинка-спираль сверху — всенаправленная антенна управления: через неё Центр управления полётами проверяет здоровье спутника и посылает команды даже при нештатном вращении.",
        "The gimbaled white dish beneath the aft deck connects the spacecraft to ground internet gateways, while the top copper helical coil maintains omnidirectional S-band command and health telemetry links with Mission Control.",
        "parabolic_dish", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      ),
      P(7, "guidance",
        "Пара оптических звёздных датчиков", "Dual Optical Star Trackers",
        "Наведение по звёздам", "Star Trackers",
        "Две чёрные светозащитные бленды (защищают объектив от бокового света Солнца), кварцевые линзы и радиационно-стойкие цифровые сенсоры на титановой оптической плите.",
        "Twin matte-black sun-shade baffles, coated quartz optics, and radiation-hardened CMOS imagers mounted on a titanium optical bench.",
        [["Почему их два?", "Если один ослепит Солнце — работает второй"], ["Точность", "Единицы угловых секунд"]],
        [["Why two units?", "Uninterrupted lock if one faces the Sun"], ["Accuracy", "Few arcseconds 3-axis"]],
        "Две разведённые в разные стороны камеры-звёздочёты. Они узнают созвездия и вычисляют точный наклон спутника в пространстве — без такой точности невозможно удержать тонкий 10-гигабитный лазерный луч на соседнем аппарате за сотни километров.",
        "Two outward-canted star-tracker cameras recognize constellations to compute 3-axis spacecraft attitude to a few arcseconds — essential for keeping 10 Gbps laser links locked across hundreds of kilometers.",
        "star_tracker", "Wikipedia — Bureau 1440", "https://en.wikipedia.org/wiki/Bureau_1440"
      )
    ],

    // -------------------------------------------------------------------------
    // 6. LEO FLAT-PANEL COMMS (AMAZON LEO / KUIPER / QIANFAN G60) — 7 PARTS
    // -------------------------------------------------------------------------
    leo_flat_comms: [
      P(1, "comms",
        "Надирная фазированная антенна Ka-диапазона (АФАР)", "Nadir Ka-Band Active Phased Array",
        "Интернет-антенна", "Ka Phased Array",
        "Плоская многослойная СВЧ-плата Ka-диапазона с интегрированными микросхемами цифрового формирования лучей.",
        "Flush multi-layer Ka-band RF array integrating monolithic microwave beamforming microchips.",
        [["Частоты", "Ka-диапазон (17,7–30 ГГц)"], ["Скорости абонентов", "от 100 Мбит/с до 1 Гбит/с"]],
        [["Spectrum", "Ka-band (17.7–30 GHz)"], ["User speeds", "100 Mbps to 1 Gbps terminals"]],
        "Большая плоская активная фазированная антенная решётка (АФАР) на нижней стороне спутника. Цифровой процессор гибко распределяет мощность и пропускную способность между лучами, отдавая больше интернета густонаселённым городам или загруженным авиатрассам.",
        "A wide flush Ka-band active phased array across the nadir deck. Digital beamforming dynamically shifts capacity and beam power toward high-demand regions and flight corridors below.",
        "phased_array", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(2, "comms",
        "2 оптических лазерных терминала (100 Гбит/с)", "Dual 100 Gbps Optical Laser Turrets (OISL)",
        "Лазеры 100 Гбит/с", "100 Gbps OISL",
        "Титановые кардановые башенки, прецизионная оптика с просветлением под инфракрасный лазер 1550 нм и быстрые зеркала автоподстройки.",
        "Titanium gimbaled turrets, 1550 nm AR-coated optical apertures, and fast-steering tracking mirrors.",
        [["Испытанная скорость", "100 Гбит/с на дистанции 1 000 км"], ["Проверено в космосе", "Прототипы KuiperSat-1 и 2 (2023)"]],
        [["Flight-proven rate", "100 Gbps across 1,000 km"], ["Verified in orbit", "KuiperSat-1 & 2 (Nov 2023)"]],
        "Пара поворотных лазерных терминалов на верхней палубе. В ноябре 2023 года Amazon продемонстрировала устойчивую оптическую связь 100 Гбит/с между двумя аппаратами на расстоянии ~1 000 км — этого достаточно, чтобы мгновенно передавать тысячи видеопотоков 4K через космический вакуум.",
        "Twin gimbaled optical crosslink turrets flight-proven in late 2023 at a sustained 100 Gbps over ~1,000 km, forming a high-speed optical mesh network above the clouds.",
        "laser_isl", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(3, "thermal",
        "Верхняя плита-радиатор и процессор Prometheus (1 Тбит/с)", "Top Thermal Radiator & Prometheus ASIC (1 Tbps)",
        "Процессор и кулер", "ASIC & Radiator",
        "Алюминиевая плита с встроенными тепловыми трубами и светоотражающим покрытием, отводящая тепло напрямую от заказного 1-терабитного чипа маршрутизации.",
        "Heat-pipe embedded aluminum radiator deck directly bonded above the custom 1 Tbps regenerative baseband microchip.",
        [["Мощность чипа", "до 1 Тбит/с цифровой обработки"], ["Конструкция", "Вся верхняя крышка работает как кулер"]],
        [["Chip capacity", "up to 1 Tbps digital routing"], ["Thermal design", "Full top deck acts as heatsink"]],
        "«Цифровой мозг» современного интернет-спутника: специализированный процессор (ASIC — микросхема, созданная строго под одну задачу) маршрутизирует до терабита трафика в секунду прямо в космосе. Такой чип сильно греется, поэтому вся белая верхняя палуба служит плоским космическим радиатором, излучающим его тепло в открытый космос.",
        "The spacecraft's digital brain: a custom Application-Specific Integrated Circuit (ASIC) routes up to 1 Tbps directly in orbit, thermally bonded to the white top radiator deck that radiates hundreds of watts of heat into deep space.",
        "radiator_thermal", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(4, "comms",
        "2 поворотные шлюзовые Ka-тарелки", "Twin Gimbaled Ka-Band Gateway Dishes",
        "Связь со шлюзами", "Gateway Dishes",
        "Лёгкие композитные параболические рефлекторы на двухосевых кардановых подвесах.",
        "Lightweight composite parabolic dishes on 2-axis motorized gimbals.",
        [["Функция", "Непрерывная связь с наземными шлюзами"], ["Почему две?", "Переключение между станциями без пауз"]],
        [["Role", "High-capacity link to ground gateways"], ["Why twin dishes?", "Zero-drop handover between stations"]],
        "Две подвижные параболические антенны по краям нижней палубы: пока одна удерживает связь с уходящей за горизонт наземной станцией, вторая заранее наводится на следующую — пользователь даже не замечает момента переключения.",
        "Two steerable dishes enable seamless make-before-break handovers: while one tracks a setting ground gateway, the second locks onto the next gateway rising over the horizon.",
        "parabolic_dish", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(5, "propulsion",
        "Криптоновый плазменный двигатель Холла", "Krypton Hall-Effect Plasma Thruster",
        "Криптоновый ЭРД", "Krypton Thruster",
        "Керамический канал из нитрида бора, магнитные катушки, полый катод и композитный бак сжатого инертного газа криптона.",
        "Boron-nitride ceramic channel, magnetic coils, hollow cathode, and a composite krypton propellant tank.",
        [["Топливо", "Инертный газ криптон (Kr)"], ["Высота орбит", "590–630 км (Leo) / 1 070 км (Qianfan)"], ["Утилизация", "Полное сведение в атмосферу < 1 года"]],
        [["Propellant", "Inert krypton gas (Kr)"], ["Target orbits", "590–630 km / 1,070 km"], ["Disposal", "Active deorbit in < 1 year"]],
        "Компактный электроракетный двигатель Холла, ускоряющий ионы криптона магнитным полем. Он экономичнее ксенона по цене, плавно поднимает спутник на рабочую орбиту и гарантированно уводит его в атмосферу по завершении срока службы, чтобы не копить космический мусор.",
        "A compact krypton Hall-effect thruster balancing cost and efficiency for orbit raising, constellation phasing, collision avoidance, and guaranteed post-mission atmospheric burn-up.",
        "hall_thruster", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(6, "power",
        "2 симметричных крыла солнечных батарей", "Twin Symmetric Articulated Solar Wings",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs) на жёстких углепластиковых сотовых створках с поворотными приводами слежения за Солнцем (SADA).",
        "Triple-junction GaAs cells on rigid CFRP honeycomb panels driven by SADA solar-tracking shafts.",
        [["Раскладка", "2 симметричных крыла по бокам"], ["Плюс симметрии", "Не закручивает спутник в верхнем воздухе"]],
        [["Layout", "Twin symmetric side wings"], ["Advantage", "Balances upper-air drag torque"]],
        "Два симметричных крыла складываются плотно к корпусу для пакетного запуска на ракетах Vulcan, Ariane 6, Falcon 9 или Long March 6A, а на орбите раскрываются в обе стороны, уравновешивая слабое сопротивление разреженной атмосферы.",
        "Twin symmetric wings fold flat for multi-satellite dispenser launches and deploy evenly to both sides, balancing residual upper-atmosphere aerodynamic drag.",
        "solar_wing", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      ),
      P(7, "structure",
        "Углепластиковый каркас, ЭВТИ и звёздные датчики", "CFRP Flat Chassis, Gold MLI & Star Trackers",
        "Каркас и датчики", "CFRP Bus & GNC",
        "Углепластиковая (CFRP) силовая рама, титановые стыковочные шины, золотистые термоюбки экранно-вакуумной изоляции (ЭВТИ), два звёздных датчика, угловые микродвигатели ориентации и навигационные огни.",
        "Carbon-fiber composite chassis, titanium rails, gold Kapton MLI skirts, dual baffled star trackers, corner attitude thrusters, and green/red beacons.",
        [["Масса класса", "~300–600 кг"], ["Плотность запуска", "от 18 до 61 спутника за 1 старт"]],
        [["Mass class", "~300–600 kg"], ["Launch density", "18–61 satellites per rocket"]],
        "Сверхлёгкий, но предельно жёсткий углепластиковый корпус, выдерживающий многотонные перегрузки пакетного старта. Сверху установлены две камеры-звёздных датчика для точной ориентации лазерных лучей, по углам — зелёный и красный маячки ориентации.",
        "High-stiffness carbon-fiber structure engineered to withstand multi-ton flat-pack launch loads, equipped with dual star trackers for arcsecond laser pointing and corner orientation beacons.",
        "bus_structure", "Amazon — Project Kuiper / Leo", "https://www.aboutamazon.com/what-we-do/devices-services/project-kuiper"
      )
    ],

    // -------------------------------------------------------------------------
    // 7. ONEWEB (AIRBUS ARROW-150) — 8 PARTS
    // -------------------------------------------------------------------------
    oneweb: [
      P(1, "structure",
        "Трапециевидный конвейерный корпус Arrow-150", "Trapezoidal Airbus Arrow-150 Bus",
        "Конвейерный корпус", "Arrow-150 Bus",
        "Алюминиевые сотовые панели, завёрнутые в золотистую многослойную каптоновую теплоизоляцию (ЭВТИ), и стандартные угловые замки для крепления на ракетном диспенсере.",
        "Aluminum honeycomb panels wrapped in gold Kapton multi-layer insulation (MLI) with standardized dispenser corner latches.",
        [["Масса спутника", "147,5 кг (выпущено >630 штук)"], ["Темп конвейера", "до 2 спутников в день (завод Airbus)"], ["Орбита", "1 200 км (12 полярных плоскостей)"]],
        [["Satellite mass", "147.5 kg (>630 built)"], ["Factory rate", "up to 2 satellites/day (Airbus)"], ["Orbit", "1,200 km (12 polar planes)"]],
        "Один из первых по-настоящему серийных конвейерных спутников связи, собиравшийся на заводе Airbus во Флориде со скоростью до двух штук в день. Его необычная трапециевидная форма выбрана ради плотной упаковки: 34–40 аппаратов пристёгиваются вкруговую к центральному цилиндру ракеты, словно лепестки цветка.",
        "One of the first true assembly-line satellites, built by Airbus at up to two per day. Its signature trapezoidal shape lets 34–40 spacecraft wrap tightly around a cylindrical rocket dispenser like flower petals.",
        "bus_structure", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      ),
      P(2, "comms",
        "2 абонентские Ku-антенны (16 вытянутых лучей)", "2× User Ku-Band Antennas (16 Elongated Beams)",
        "Интернет Ku (16 лучей)", "16-Beam Ku Arrays",
        "Прецизионные волноводно-рупорные решётки с позолоченными отражающими фланцами и титановыми ободками.",
        "Precision-formed Ku-band waveguide arrays with gold-plated aperture baffles and titanium rims.",
        [["Частоты", "Ku-диапазон (10,7–14,5 ГГц)"], ["Геометрия", "16 узких полос-лучей на спутник"], ["Охват", "100% Земли включая Арктику и полюса"]],
        [["Spectrum", "Ku-band (10.7–14.5 GHz)"], ["Beam pattern", "16 elongated beams per satellite"], ["Coverage", "100% of Earth including both poles"]],
        "Чтобы удержать массу спутника в скромных 147 кг и не ставить тяжёлую АФАР, инженеры OneWeb применили остроумное решение: две формованные антенны снизу проецируют 16 фиксированных «лент-лучей», которые, как грабли, равномерно прочёсывают всю планету с 12 полярных орбит.",
        "To stay under 150 kg without heavy phased arrays, OneWeb uses two shaped Ku-band user antennas casting 16 fixed elongated beam strips that continuously sweep across the entire globe from 12 polar planes.",
        "phased_array", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      ),
      P(3, "comms",
        "2 поворотные шлюзовые Ka-тарелки (MDA / Airbus)", "2× Gimbaled Ka-Band Gateway Dishes (MDA/Airbus)",
        "Шлюзовые антенны", "Ka Gateway Dishes",
        "Лёгкие композитные параболические отражатели на двухосевых кардановых подвесах по бокам нижней палубы.",
        "Lightweight composite parabolic dishes mounted on 2-axis motorized gimbals flanking the nadir deck.",
        [["Частоты", "Ka-диапазон (17,8–30 ГГц)"], ["Задача", "Бесшовный канал с наземными порталами"]],
        [["Spectrum", "Ka-band (17.8–30 GHz)"], ["Role", "Seamless gateway (SNP) handover"]],
        "Две белые поворотные тарелки связывают спутник с наземными порталами сети (SNP). Пара позволяет переключаться с одной наземной станции на следующую за миллисекунды — без единого разрыва звонка или видеопотока.",
        "Twin gimbaled white dishes link the spacecraft to terrestrial Satellite Network Portals (SNPs), handing off traffic cleanly from horizon to horizon without dropping packets.",
        "parabolic_dish", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      ),
      P(4, "structure",
        "Магнитный захват Altius DogTag™ (уборка орбиты)", "Altius DogTag™ Magnetic Grapple Plate",
        "Захват для уборки", "Deorbit Grapple",
        "Ферромагнитная стальная пластина с оптическими метками наведения и титановым центрирующим кольцом на верхней грани.",
        "Ferromagnetic steel capture target with optical alignment markings and titanium centering ring on the zenith deck.",
        [["Назначение", "Захват сломавшегося спутника буксиром"], ["Почему на 1200 км?", "Сам он падал бы сотни лет!"], ["Совместимость", "Буксиры-уборщики Astroscale ELSA-M"]],
        [["Purpose", "Active end-of-life debris capture"], ["Why at 1,200 km?", "Natural decay would take centuries!"], ["Compatible", "Astroscale ELSA-M servicer"]],
        "Пример ответственной космической инженерии! На высоте 1 200 км воздух почти отсутствует — если спутник выйдет из строя, он будет кружить там веками, превращаясь в опасный мусор. Поэтому КАЖДЫЙ серийный OneWeb оснащён сверху магнитной пластиной DogTag™: специальный космический буксир сможет аккуратно примагнититься к ней и свести аппарат в атмосферу.",
        "Responsible space sustainability built into every satellite. At 1,200 km altitude, a dead satellite would stay in orbit for centuries. Every OneWeb spacecraft therefore carries a zenith magnetic capture plate so a servicer tug like Astroscale ELSA-M can dock and safely deorbit it.",
        "grapple_fixture", "OneWeb — Responsible Space", "https://oneweb.net/about-us/responsible-space"
      ),
      P(5, "propulsion",
        "Ксеноновый плазменный двигатель Холла (SPT-50 / BHT-350)", "Xenon Hall-Effect Thruster (SPT-50 / BHT-350)",
        "Ксеноновый ЭРД", "Xenon Thruster",
        "Керамический канал из нитрида бора, бак инертного газа ксенона и внешний полый катод.",
        "Boron-nitride ceramic discharge ring, xenon propellant tank, and external hollow cathode.",
        [["Мощность", "~350 Вт (экономичный малый класс)"], ["Подъём орбиты", "С 450 км до рабочих 1 200 км"], ["Утилизация", "Сведение с 1 200 км за < 5 лет"]],
        [["Power class", "~350 W low-power Hall"], ["Orbit raising", "450 km drop-off → 1,200 km shell"], ["Disposal", "Deorbit in under 5 years"]],
        "Миниатюрный ксеноновый плазменный двигатель (российский СПД-50 калининградского ОКБ «Факел» на ранних партиях и американский BHT-350 на последующих). После отделения от ракеты на 450 км он за несколько месяцев плавно поднимает аппарат на высоту 1 200 км, тратя всего несколько килограммов газа.",
        "A compact ~350 W xenon Hall thruster (OKB Fakel SPT-50 on early builds; Busek BHT-350 on later ones) that spirals each spacecraft from 450 km injection up to its 1,200 km polar orbit using just a few kilograms of xenon.",
        "hall_thruster", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      ),
      P(6, "power",
        "2 двухсекционных крыла солнечных батарей", "Twin 2-Panel GaAs Solar Wings",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs) на углепластиковых сотовых панелях с пружинными петлями и приводами слежения за Солнцем (SADA).",
        "Triple-junction GaAs solar cells on CFRP honeycomb panels with spring deployment hinges and SADA drives.",
        [["Конфигурация", "2 крыла × 2 секции"], ["Мощность", "~500–600 Вт"]],
        [["Layout", "2 wings × 2 rigid panels"], ["Power output", "~500–600 W"]],
        "Компактные, простые в массовой сборке двухсекционные крылья. Выдают около полукиловатта энергии — достаточно для одновременного питания всех 16 интернет-лучей и плазменного двигателя.",
        "Compact, assembly-line-friendly 2-panel wings delivering ~500–600 W to sustain both the 16-beam Ku-band repeater and continuous xenon propulsion.",
        "solar_wing", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      ),
      P(7, "comms",
        "Служебные антенны управления (TT&C) и маячок", "S-Band TT&C Command Antennas & Beacon",
        "Команды и телеметрия", "Telemetry & GPS",
        "Медные печатные патч-антенны S-диапазона, всенаправленный штырь сверху и белый навигационный маячок ориентации.",
        "Copper S-band microstrip patch antenna, omnidirectional zenith stub, and white orientation beacon.",
        [["Назначение", "Приём команд ЦУП и передача здоровья"], ["Аварийный режим", "Ловит сигнал при любом вращении"]],
        [["Function", "Health telemetry & commanding"], ["Safe mode", "Omnidirectional recovery link"]],
        "Независимый служебный радиоканал. Даже если основная аппаратура связи отключится и аппарат перейдёт в безопасный режим, всенаправленные антенны позволят инженерам восстановить управление с Земли.",
        "Independent command and telemetry links ensuring ground controllers can always recover and command the spacecraft, even during safe-mode tumbles.",
        "rf_navigation", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      ),
      P(8, "guidance",
        "Звёздные датчики и боковые радиаторы", "Dual Star Trackers & Side Radiators",
        "Наведение и охлаждение", "Trackers & Cooling",
        "Две оптические камеры-звёздных датчика (Sodern Hydra) и боковые белые алюминиевые панели-радиаторы, излучающие лишнее тепло электроники.",
        "Twin optical star trackers (Sodern Hydra) and flush white side thermal radiator panels.",
        [["Хитрый манёвр", "Наклон корпуса (pitch-over) у экватора!"], ["Зачем?", "Не мешать геостационарным спутникам"]],
        [["Clever maneuver", "Progressive pitch-over at the equator!"], ["Why?", "Avoids Ku-band interference with GEO"]],
        "Звёздные датчики и внутренние маховики выполняют важный манёвр: пролетая над экватором, каждый спутник OneWeb плавно наклоняет корпус в сторону, чтобы его радиолучи не засвечивали геостационарные спутники связи на высоте 35 786 км.",
        "Star trackers and reaction wheels execute OneWeb's 'progressive pitch' maneuver: crossing the equator, the spacecraft gently tilts away from the geostationary belt so its Ku-band beams never interfere with GEO telecom satellites.",
        "star_tracker", "Wikipedia — OneWeb", "https://en.wikipedia.org/wiki/OneWeb"
      )
    ],

    // -------------------------------------------------------------------------
    // 8. GLONASS-K / GLONASS-K2 («ГЛОНАСС-К / К2») — 7 PARTS
    // -------------------------------------------------------------------------
    glonass: [
      P(1, "comms",
        "12-спиральная навигационная антенна L-диапазона", "12-Element (4+8) L-Band Helical Navigation Array",
        "Навигация ГЛОНАСС", "L-Band Nav Array",
        "12 медных спиральных излучателей (4 в центре + 8 по внешнему кольцу) внутри позолоченных чаш-рефлекторов на титановой плите.",
        "12 copper helical elements (4 inner + 8 outer) seated inside gold-plated cavity cups on a precision titanium plate.",
        [["Сигналы", "Классические FDMA + новые кодовые CDMA"], ["Охват", "Весь видимый диск Земли с 19 100 км"], ["Хитрость формы", "Усиливает сигнал к краям горизонта"]],
        [["Signals", "Legacy FDMA + modern CDMA (L1/L2/L3)"], ["Coverage", "Entire Earth disk from 19,100 km"], ["Beam shaping", "Boosts power toward Earth's horizon"]],
        "Узнаваемая «корона» из двенадцати медных пружинок на нижней грани каждого спутника ГЛОНАСС. Двойное кольцо (4 внутри и 8 снаружи) формирует особую «седловидную» диаграмму излучения: к краям Земли, куда радиоволне лететь дальше, сигнал посылается мощнее, чем строго вниз. Благодаря этому ваш смартфон одинаково уверенно ловит спутник и в зените, и низко над горизонтом.",
        "The signature 4+8 helical crown on every GLONASS satellite. The dual ring synthesizes an iso-flux beam that pushes extra power toward Earth's horizon where slant range is longest, giving phones and aircraft even signal strength across the entire sky.",
        "rf_navigation", "ИАЦ КВНО ГЛОНАСС", "https://glonass-iac.ru/"
      ),
      P(2, "optics",
        "Панель кварцевых лазерных отражателей (SLR)", "Uncoated Fused-Quartz Laser Retroreflectors (SLR)",
        "Лазерная калибровка", "Laser Calibration",
        "Массив стеклянных уголковых призм из сверхчистого плавленого кварца без металлического напыления в титановой оправе.",
        "Array of radiation-hardened uncoated fused-quartz corner-cube prisms inside a titanium bezel.",
        [["Точность измерения", "До нескольких миллиметров с 19 100 км!"], ["Как работает", "Отражает луч лазера строго назад"]],
        [["Ranging accuracy", "Millimeter-level from 19,100 km!"], ["Optics", "Reflects ground laser pulses straight back"]],
        "Космический «катафот», работающий по тому же принципу, что и светоотражатель на велосипеде, только с ювелирной точностью. Наземные станции светят в спутник импульсным лазером и измеряют время возврата луча, определяя положение ГЛОНАСС на высоте 19 100 км с точностью до миллиметров — это позволяет идеально выверять навигационные расчёты.",
        "An orbital cat's-eye reflector returning ground-station laser pulses straight back to the transmitter regardless of angle. Using uncoated quartz prevents thermal warping, letting laser ranging stations pinpoint the orbit to millimeter precision from 19,100 km away.",
        "optical_telescope", "Wikipedia — GLONASS-K", "https://en.wikipedia.org/wiki/GLONASS-K"
      ),
      P(3, "comms",
        "Спиральная антенна спасения КОСПАС-САРСАТ (406 МГц)", "COSPAS-SARSAT 406 MHz Search-and-Rescue Helix",
        "Поиск и спасение SOS", "Search & Rescue",
        "Крупный медный спиральный излучатель в позолоченном стакане на краю нижней плиты + служебный рупор телеметрии напротив.",
        "Dedicated large copper helical antenna in a gold-plated ground cup plus an opposite S-band telemetry horn.",
        [["Частота бедствия", "406 МГц (аварийные радиомаяки)"], ["Скорость поиска", "Мгновенная триангуляция координат SOS"]],
        [["Distress frequency", "406 MHz emergency beacons"], ["Alert speed", "Near-instant global SOS triangulation"]],
        "Антенна, спасающая человеческие жизни. Когда тонущее судно, потерпевший аварию самолёт или заблудившийся в тайге турист включает аварийный радиобуй на 406 МГц, спутники «ГЛОНАСС-К» мгновенно перехватывают этот сигнал и передают точные координаты спасателям по всей планете.",
        "A dedicated life-saving payload introduced on GLONASS-K. Whenever a ship, aircraft, or hiker activates a 406 MHz distress beacon anywhere on Earth, this helix relays the SOS alert to rescue centers within seconds.",
        "rf_navigation", "COSPAS-SARSAT International System", "https://www.cospas-sarsat.int/"
      ),
      P(4, "structure",
        "Негерметичная платформа «Экспресс-1000К» и атомные часы", "Express-1000K Bus & Atomic Clock Vault (±0.1 °C)",
        "Корпус и атомные часы", "Bus & Atomic Clocks",
        "Восьмигранный негерметичный сотовый каркас из алюминия и углепластика с титановыми рёбрами жёсткости; внутри — термостатированный отсек рубидиевых и цезиевых атомных часов.",
        "Unpressurized octagonal Al/CFRP honeycomb frame with titanium longerons housing a ±0.1 °C thermostatted rubidium/cesium atomic clock vault.",
        [["Срок службы", "10 лет (против 7 у прежних ГЛОНАСС-М)"], ["Точность часов", "Погрешность ~1 наносекунда в сутки!"], ["Термостат часов", "Стабильность температуры ±0,1 °C"]],
        [["Design life", "10 years (vs 7 on GLONASS-M)"], ["Clock accuracy", "~1 nanosecond drift per day!"], ["Clock thermostat", "±0.1 °C temperature stability"]],
        "Переход инженеров АО «РЕШЕТНЁВ» (Железногорск) от тяжёлых герметичных бочек к лёгкой негерметичной платформе «Экспресс-1000К» снизил массу аппарата почти вдвое и продлил срок работы до 10 лет. В самом центре скрыты атомные часы в термостате точностью ±0,1 °C: в спутниковой навигации время буквально равно расстоянию — ошибка всего в 10 миллиардных долей секунды дала бы промах в 3 метра на карте!",
        "ISS Reshetnev's transition from heavy pressurized cylinders to the lightweight unpressurized Express-1000K platform. At its core sit rubidium and cesium atomic clocks stabilized to ±0.1 °C — because in satellite navigation, a mere 10-nanosecond timing error translates into a 3-meter position error on Earth.",
        "bus_structure", "Wikipedia — GLONASS-K", "https://en.wikipedia.org/wiki/GLONASS-K"
      ),
      P(5, "thermal",
        "Сотовые радиаторы охлаждения и золотая ЭВТИ", "Honeycomb Radiators & Gold Kapton MLI",
        "Термоконтроль", "Thermal Control",
        "Алюминиевые сотовые радиаторы со встроенными тепловыми трубами и 20-слойная металлизированная каптоновая фольга — экранно-вакуумная теплоизоляция (ЭВТИ).",
        "Aluminum honeycomb radiators with embedded heat pipes and 20-layer crinkled gold Kapton multi-layer insulation (MLI).",
        [["Перепад снаружи", "от −150 до +130 °C"], ["Роль", "Стабильный климат для часов и передатчиков"]],
        [["External swing", "−150 °C to +130 °C"], ["Role", "Thermal stability for clocks & transmitters"]],
        "На высоте 19 100 км спутник почти круглый год жарится под прямыми лучами Солнца, а в сезоны затмений резко стынет в тени Земли. Золотистое «одеяло» ЭВТИ бережёт корпус как термос, а белые ребристые радиаторы выводят лишнее тепло от навигационных передатчиков.",
        "At 19,100 km altitude, intense sunlight alternates with deep seasonal eclipses. Gold Kapton MLI insulates the bus like a vacuum thermos while honeycomb heat-pipe radiators reject waste heat from high-power L-band transmitters.",
        "radiator_thermal", "ИАЦ КВНО ГЛОНАСС", "https://glonass-iac.ru/"
      ),
      P(6, "power",
        "2 трёхсекционных крыла солнечных батарей (GaAs)", "Twin 3-Panel GaAs Solar Wings",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs), прикрытые утолщённым радиационно-стойким кварцевым стеклом с добавкой церия (защита от пояса Ван Аллена).",
        "Triple-junction GaAs solar cells shielded by thickened cerium-doped coverglass against Van Allen belt radiation.",
        [["Мощность", "1,6 кВт («К») / до 4,3 кВт («К2»)"], ["Среда полёта", "Внешний радиационный пояс Земли"]],
        [["Power output", "1.6 kW (K) / up to 4.3 kW (K2)"], ["Environment", "Outer Van Allen electron belt"]],
        "Навигационные спутники летают прямо сквозь жёсткий внешний радиационный пояс Земли, полный быстрых электронов. Обычные батареи быстро выгорели бы, поэтому ячейки ГЛОНАСС защищены специальным цериевым стеклом, позволяющим им питать станцию свыше 10 лет.",
        "MEO navigation orbits cut straight through Earth's harsh outer Van Allen radiation belt. Thickened cerium-doped quartz coverglass protects these GaAs cells so they deliver reliable power for over a decade.",
        "solar_wing", "Wikipedia — GLONASS-K", "https://en.wikipedia.org/wiki/GLONASS-K"
      ),
      P(7, "propulsion",
        "Двигатели коррекции орбиты, ориентации и датчики", "Orbit-Trim Thrusters, RCS & Optical Sensors",
        "Коррекция и датчики", "Propulsion & Sensors",
        "Гидразиновые двигатели коррекции и микродвигатели ориентации (RCS), пара оптических звёздных/солнечных датчиков сверху и зелёный бортовой маячок на титановой мачте.",
        "Monopropellant hydrazine orbit-trim and attitude (RCS) thrusters, zenith optical star/Sun sensors, and a green orientation beacon on a stub mast.",
        [["Орбита ГЛОНАСС", "19 100 км · 3 плоскости · наклон 64,8°"], ["Плюс наклона 64,8°", "Отличная точность в Арктике и Сибири"]],
        [["GLONASS orbit", "19,100 km · 3 planes · 64.8° inc."], ["64.8° benefit", "Superior accuracy in Arctic latitudes"]],
        "Двигатели коррекции удерживают спутник точно в расчётной точке его орбитальной плоскости, компенсируя притяжение Луны и Солнца. Верхние оптические датчики и угловые микродвигатели следят, чтобы 12-спиральная антенна всегда смотрела строго в центр Земли.",
        "Hydrazine trim thrusters keep the satellite locked inside its precise orbital slot against lunar and solar gravity drift, while zenith optical sensors and RCS pods keep the L-band antenna aimed straight at Earth's center.",
        "chemical_engine", "ИАЦ КВНО ГЛОНАСС", "https://glonass-iac.ru/"
      )
    ],

    // -------------------------------------------------------------------------
    // 9. ARKTIKA-M («АРКТИКА-М», НПО им. Лавочкина) — 8 PARTS
    // -------------------------------------------------------------------------
    russian_eo: [
      P(1, "optics",
        "Многозональный метеосканер МСУ-ГС/А (10 каналов)", "MSU-GS/A 10-Channel Optical & IR Imager",
        "Метеосканер Арктики", "Arctic Weather Imager",
        "Двухзеркальный оптический телескоп с качающимся сканирующим зеркалом (разработка РКС), 3 видимых + 7 инфракрасных каналов съёмки (от 0,5 до 12,5 мкм).",
        "Two-mirror scanning telescope (Russian Space Systems) capturing 3 visible + 7 thermal-infrared bands (0.5–12.5 µm).",
        [["Чёткость снимка", "1 км (видимый) / 4 км (ИК-тепловизор)"], ["Ритм работы", "Полный снимок Арктики каждые 15 минут!"], ["Зачем ИК-каналы?", "Видят облака и лёд полярной ночью"]],
        [["Resolution", "1 km (visible) / 4 km (thermal IR)"], ["Cadence", "Full Arctic cap every 15 minutes!"], ["Why IR bands?", "Tracks clouds & sea ice in polar night"]],
        "Главный «глаз» российской арктической метеорологии. Обычные геостационарные метеоспутники висят над экватором и видят северный полюс лишь «сбоку», в сильных искажениях. «Арктика-М» зависает на высоте почти 40 000 км прямо над Русским Севером и каждые 15 минут передаёт живую «киноленту» движения циклонов, ледовых полей Севморпути и лесных пожаров в 10 спектральных диапазонах.",
        "The primary eye of Russian Arctic weather forecasting. Geostationary weather satellites over the equator see the poles only at severe grazing angles. Hovering ~40,000 km directly over the Arctic, MSU-GS/A captures crisp 10-band imagery of cyclones, wildfires, and Northern Sea Route ice every 15 minutes.",
        "optical_telescope", "WMO OSCAR — MSU-GS Instrument", "https://space.oscar.wmo.int/instruments/view/msu_gs"
      ),
      P(2, "science",
        "Комплекс космической погоды ГГАК-ВЭ", "GGAK-VE Space-Weather Sensor Suite",
        "Космическая погода", "Space Weather",
        "Спектрометры заряженных частиц (солнечные протоны и электроны), рентгеновский и ультрафиолетовый мониторы Солнца, компактный датчик магнитного поля.",
        "Charged-particle spectrometers, solar X-ray/EUV monitors, and a compact fluxgate magnetic field sensor.",
        [["Маршрут измерений", "Пронзает радиац. пояса 1 050 – 39 800 км"], ["Польза", "Прогноз магнитных бурь и полярных сбоев связи"], ["Создатели", "ИПГ им. Фёдорова и НИИЯФ МГУ"]],
        [["Sampling range", "Slices radiation belts 1,050–39,800 km"], ["Benefit", "Geomagnetic storm & radio-blackout alerts"], ["Developers", "IPG & SINP MSU"]],
        "Бортовая обсерватория космической погоды. Дважды в сутки орбита «Молния» проносит спутник от низкой высоты 1 050 км прямо сквозь радиационные пояса Земли до 40 000 км — датчики ГГАК-ВЭ вживую фиксируют вспышки на Солнце и потоки заряженных частиц, заранее предупреждая авиацию и энергетиков о магнитных бурях.",
        "An onboard heliogeophysics suite. Sweeping twice daily from 1,050 km right through Earth's radiation belts to ~40,000 km, GGAK-VE measures solar X-rays and energetic particles to warn polar aviation and power grids of geomagnetic storms.",
        "particle_physics", "Wikipedia — Arktika-M", "https://en.wikipedia.org/wiki/Arktika-M"
      ),
      P(3, "structure",
        "Восьмигранная платформа «Навигатор» (НПО им. Лавочкина)", "Octagonal 'Navigator' Bus (NPO Lavochkin)",
        "Корпус «Навигатор»", "Navigator Bus",
        "Восьмигранная силовая ферма из алюминиевых сотовых панелей с титановыми рёбрами, золотистая многослойная термоизоляция (ЭВТИ) и бортовые навигационные огни (зелёный и красный) на переднем кольце.",
        "Octagonal aluminum honeycomb primary frame with titanium corner longerons, crinkled gold Kapton MLI, and green/red orientation beacons.",
        [["Общее семейство", "«Арктика-М», «Электро-Л», «Спектр-РГ»"], ["Стартовая масса", "~2,1 тонны"], ["Срок службы", "7 лет на орбите «Молния»"]],
        [["Sibling missions", "Arktika-M, Elektro-L, Spektr-RG"], ["Launch mass", "~2.1 metric tons"], ["Design life", "7 years in Molniya orbit"]],
        "Универсальная российская космическая платформа, созданная в легендарном НПО им. Лавочкина (Химки). На точно таком же восьмигранном «Навигаторе» летают геостационарные метеоспутники «Электро-Л» и знаменитая рентгеновская обсерватория «Спектр-РГ» в полутора миллионах километров от Земли!",
        "NPO Lavochkin's versatile Russian modular bus. The exact same octagonal Navigator core powers Russia's Elektro-L geostationary weather satellites and the Spektr-RG X-ray space observatory 1.5 million km from Earth.",
        "bus_structure", "Wikipedia — Arktika-M", "https://en.wikipedia.org/wiki/Arktika-M"
      ),
      P(4, "comms",
        "Тарелка X-диапазона и антенна спасения КОСПАС-САРСАТ", "X-Band Downlink Dish & COSPAS-SARSAT Helix",
        "Сброс снимков и SOS", "X-Band & SAR",
        "Белый композитный параболический рефлектор X-диапазона (7,5–8,2 ГГц) и медная спираль приёма аварийных сигналов 406 МГц.",
        "White composite X-band parabolic dish (7.5–8.2 GHz) paired with a copper 406 MHz emergency distress helix.",
        [["Передача снимков", "до 15,36 Мбит/с в центры Росгидромета"], ["Спасение в Арктике", "Круглосуточный приём буёв SOS 406 МГц"]],
        [["Image downlink", "up to 15.36 Mbps to Roshydromet"], ["Arctic rescue", "24/7 406 MHz distress beacon watch"]],
        "Белая параболическая антенна в реальном времени передаёт свежие арктические снимки синоптикам НИЦ «Планета», а медная спираль КОСПАС-САРСАТ непрерывно «слушает» весь Северный морской путь, мгновенно принимая сигналы бедствия с судов, ледоколов и полярных экспедиций.",
        "The white parabolic dish streams fresh weather imagery to ground forecasting centers while the 406 MHz COSPAS-SARSAT helix maintains continuous distress-beacon watch over the entire Northern Sea Route.",
        "parabolic_dish", "COSPAS-SARSAT International System", "https://www.cospas-sarsat.int/"
      ),
      P(5, "power",
        "2 солнечных крыла (~20 м²)", "Twin 3-Panel GaAs Solar Wings (~20 m²)",
        "Солнечные крылья", "Solar Wings",
        "Радиационно-стойкие трёхкаскадные фотоэлементы арсенида галлия (GaAs) на алюминиево-углепластиковых панелях с приводами слежения за Солнцем (SADA).",
        "Radiation-hardened triple-junction GaAs cells on Al-CFRP panels with motorized SADA solar drives.",
        [["Площадь", "~20 м²"], ["Мощность", "до 2 000 Вт"]],
        [["Array area", "~20 m²"], ["Power output", "up to 2,000 W"]],
        "Два симметричных трёхсекционных крыла вырабатывают до 2 кВт электричества и усилены защитным цериевым стеклом, чтобы выдерживать два ежедневных пролёта сквозь радиационные пояса Земли.",
        "Twin 3-panel GaAs wings generate up to 2 kW and use thickened radiation-tolerant coverglass to survive twice-daily crossings through Earth's Van Allen belts.",
        "solar_wing", "Wikipedia — Arktika-M", "https://en.wikipedia.org/wiki/Arktika-M"
      ),
      P(6, "thermal",
        "Пассивный криорадиатор (−193 °C) и радиаторы корпуса", "80 K Passive Cryo-Radiator Cone & Bus Radiators",
        "Криоохлаждение −193 °C", "80 K Cryocooler",
        "Белый раструб-воронка с зеркально-полированным алюминием внутри и серебряно-тефлоновым покрытием + плоские белые радиаторы терморегулирования на корпусе.",
        "Flared conical sun-shield with mirror-polished aluminum interior & silver-Teflon coating plus flat bus thermal radiators.",
        [["Температура матриц", "~80 Кельвин (−193 °C!)"], ["Секрет надёжности", "Ноль движущихся частей — охлаждает сам космос!"]],
        [["Detector temp.", "~80 Kelvin (−193 °C!)"], ["Reliability", "Zero moving parts — cooled purely by 3 K space!"]],
        "Самая необычная деталь «Арктики-М» — белый раструб-конус рядом с главным сканером. Чтобы инфракрасные тепловизоры чётко видели слабый тепловой фон ночных арктических облаков и не «слепли» от собственного тепла спутника, их нужно заморозить до −193 °C! Этот конус полностью закрывает датчики от Солнца и Земли, позволяя им пассивно отдавать тепло прямо в ледяной глубокий космос (−270 °C).",
        "Arktika-M's signature flared white cone beside the optical scanner. To keep thermal-IR detectors from being blinded by the satellite's own warmth, they must sit at −193 °C (80 K). This passive sun-shield blocks Sun and Earth glare while radiating heat directly into −270 °C deep space.",
        "radiator_thermal", "WMO OSCAR — MSU-GS Instrument", "https://space.oscar.wmo.int/instruments/view/msu_gs"
      ),
      P(7, "guidance",
        "Звёздные датчики БОКЗ-М (ИКИ РАН)", "BOKZ-M Star Trackers (IKI RAS)",
        "Звёздные датчики", "Star Trackers",
        "Две оптические камеры с глубокими чёрными блендами на термостабильном кронштейне из титана (разработка Института космических исследований РАН).",
        "Twin deep-baffled star-tracker cameras on a low-expansion titanium bench developed by Russia's Space Research Institute (IKI RAS).",
        [["Точность наведения", "1–3 угловые секунды"], ["Зачем такая точность?", "Ошибка в 1′ сдвинет снимок на 12 км!"]],
        [["Pointing accuracy", "1–3 arcseconds"], ["Why so precise?", "A 1′ error shifts pixels by 12 km!"]],
        "С высоты 40 000 км малейшее дрожание спутника смазало бы всю карту погоды. Звёздные датчики БОКЗ-М (Блок определения координат звёзд) непрерывно сверяют рисунок неба со звёздным каталогом, удерживая «Арктику-М» с ювелирной точностью до нескольких угловых секунд.",
        "From 40,000 km apogee, even 1 arcminute of pointing jitter blurs ground imagery by 12 km. IKI RAS's BOKZ-M star trackers lock onto constellations to hold Arktika-M steady within a few arcseconds.",
        "star_tracker", "ИКИ РАН — Космическое приборостроение", "https://iki.cosmos.ru/"
      ),
      P(8, "propulsion",
        "Двигатель поддержания орбиты «Молния» и блоки RCS", "Molniya Orbit-Maintenance Engine & RCS Pods",
        "Двигатели коррекции", "Molniya Propulsion",
        "Жидкостный маршевый двигатель коррекции с титановым соплом и 4 угловых блока микродвигателей ориентации (RCS).",
        "Liquid-propellant orbit-correction engine with titanium bell plus 4 corner attitude thruster quads (RCS).",
        [["Орбита «Молния»", "1 050 × 39 800 км · наклон 63,4°"], ["Период витка", "Ровно 12 часов (2 витка в сутки)"]],
        [["Molniya orbit", "1,050 × 39,800 km · 63.4° inc."], ["Orbital period", "12 hours (2 orbits per day)"]],
        "Наклонение 63,4° называют «критическим» — физика сжатия Земли не даёт верхней точке орбиты (апогею) сползать от Арктики. Кормовой двигатель периодически корректирует орбиту от возмущений Луны и Солнца, чтобы два спутника «Арктика-М» идеально сменяли друг друга на вахте над Северным полюсом.",
        "The 63.4° 'critical inclination' stops Earth's oblateness from pulling apogee away from the Arctic. Periodic burns from this aft engine counter lunar/solar perturbations so two Arktika-M satellites alternate seamlessly over the pole.",
        "chemical_engine", "Wikipedia — Arktika-M", "https://en.wikipedia.org/wiki/Arktika-M"
      )
    ],

    // -------------------------------------------------------------------------
    // 10. METEOR-M No.2 («МЕТЕОР-М №2», ВНИИЭМ) — 8 PARTS
    // -------------------------------------------------------------------------
    meteor_m: [
      P(1, "optics",
        "Вращающийся микроволновый радиометр МТВЗА-ГЯ (Ø 65 см)", "MTVZA-GYa 65 cm Conical Microwave Radiometer",
        "СВЧ-радиометр 65 см", "Microwave Imager",
        "Офсетная параболическая тарелка диаметром 65 см из углепластика, электропривод вращения (25 об/мин) и блок гофрированных медных приёмных рупоров на 29 частот.",
        "65 cm offset carbon-fiber reflector, 25 rpm rotary scan drive, and a multi-frequency cluster of corrugated copper microwave feed horns.",
        [["Число каналов", "29 частот (от 10,6 до 183,3 ГГц)"], ["Полоса сканирования", "1 500 км (конусом под углом 53°)"], ["Суперсила", "Измеряет температуру и ветер сквозь тучи"]],
        [["Frequency channels", "29 bands (10.6–183.3 GHz)"], ["Swath width", "1,500 km (53° conical scan)"], ["Superpower", "Profiles atmosphere straight through clouds"]],
        "Самая приметная деталь «Метеора-М» — белая 65-сантиметровая тарелка под носом, которая в полёте непрерывно вращается 25 раз в минуту! Она не излучает, а «слушает» естественное микроволновое свечение молекул кислорода и водяного пара. Благодаря этому синоптики видят влажность, скорость ветра над океаном и границы морского льда даже под сплошным слоем грозовых туч.",
        "Meteor-M's most recognizable instrument: a 65 cm offset reflector spinning continuously at 25 rpm. Passively sensing natural microwave emissions from oxygen and water vapor across 29 bands, it maps ocean winds, humidity, and sea ice straight through solid cloud cover.",
        "radiometer_mw", "WMO OSCAR — MTVZA-GYa", "https://space.oscar.wmo.int/instruments/view/mtvza_gy"
      ),
      P(2, "optics",
        "Широкозахватный оптический сканер МСУ-МР (6 каналов)", "MSU-MR 6-Channel Optical Scanner (2,800 km)",
        "Сканер облачности", "Wide-Swath Imager",
        "Качающееся оптическое зеркало, просветлённые линзы и датчики 3 видимых + 3 тепловых инфракрасных каналов.",
        "Cross-track scan mirror, coated optics, and 3 visible + 3 thermal-IR detector channels.",
        [["Полоса захвата", "2 800 км (вся Земля за сутки!)"], ["Чёткость", "1 км/пиксель под спутником"]],
        [["Swath width", "2,800 km (daily global map!)"], ["Resolution", "1 km/px at nadir"]],
        "Главная фотокамера прогноза погоды: за один пролёт сканер захватывает полосу шириной почти от Москвы до Урала (2 800 км), полностью снимая облачный покров всей планеты за 24 часа. Именно его цветные снимки радиолюбители и школьники всего мира принимают напрямую со спутника на простую антенну!",
        "The workhorse global weather camera: its 2,800 km swath photographs Earth's entire cloud cover every 24 hours, and its live pictures are famously captured directly by students and radio amateurs worldwide.",
        "optical_telescope", "WMO OSCAR — MSU-MR", "https://space.oscar.wmo.int/instruments/view/msu_mr"
      ),
      P(3, "science",
        "Инфракрасный фурье-спектрометр ИКФС-2", "IKFS-2 Infrared Fourier Spectrometer",
        "Термометр атмосферы", "IR Sounder",
        "Высокоточный оптический интерферометр (Центр Келдыша) с германиевым светоделителем и боковой пассивной пластиной охлаждения ИК-детектора.",
        "High-precision Michelson interferometer (Keldysh Center) with germanium beamsplitter and passive side IR cooler plate.",
        [["Число каналов", "более 2 000 узких ИК-линий (5–15 мкм)"], ["Точность", "Измеряет температуру слоёв до < 1 °C"], ["Бонус", "Карты озона, метана и CO₂"]],
        [["Spectral channels", "> 2,000 narrow IR lines (5–15 µm)"], ["Accuracy", "Vertical temperature to < 1 °C"], ["Bonus data", "Global ozone, methane & CO₂ maps"]],
        "Космический «термометр и газоанализатор». Разлагая тепловое излучение Земли на две тысячи тончайших оттенков инфракрасного спектра, ИКФС-2 выстраивает вертикальный срез температуры атмосферы от поверхности до стратосферы — это главные входные данные для суперкомпьютеров прогноза погоды.",
        "An orbital thermometer and gas analyzer. Splitting Earth's thermal glow into >2,000 razor-thin infrared channels, IKFS-2 profiles vertical temperature (<1 K accuracy) alongside ozone, methane, and CO₂ for numerical weather supercomputers.",
        "optical_telescope", "WMO OSCAR — IKFS-2", "https://space.oscar.wmo.int/instruments/view/ikfs_2"
      ),
      P(4, "optics",
        "Боковой ледовый радиолокатор «Северянин-М» (X-диапазон)", "Severyanin-M Side-Looking X-Band Radar",
        "Ледовый радар SAR", "Ice-Mapping Radar",
        "Длинная плоская щелевая волноводная антенна X-диапазона (9,6 ГГц), закреплённая на титановых кронштейнах вдоль правого борта под углом ~35° к вертикали.",
        "Elongated X-band (9.6 GHz) slotted-waveguide SAR antenna plank bolted at ~35° off-nadir along the starboard flank.",
        [["Частота радара", "9,6 ГГц (X-диапазон)"], ["Полоса обзора", "450–600 км"], ["Для кого", "Атомные ледоколы Севморпути!"]],
        [["Radar frequency", "9.6 GHz (X-band)"], ["Swath width", "450–600 km"], ["Key users", "Arctic icebreakers on Northern Sea Route"]],
        "Длинная плоская «лыжа», наклонённая вдоль правого борта — активный радиолокатор бокового обзора. Полярной зимой над Арктикой месяцами стоит кромешная ночь и плотные тучи, но «Северянин-М» сам подсвечивает океан радиоволнами, показывая капитанам атомных ледоколов трещины, торосы и чистую воду.",
        "The tilted plank along Meteor-M's flank is an active side-looking X-band radar. During months-long Arctic polar night and thick clouds, it actively illuminates the frozen sea so icebreakers can chart safe passages through pack ice.",
        "sar_radar", "WMO OSCAR — Meteor-M N2-4", "https://space.oscar.wmo.int/satellites/view/meteor_m_n2_4"
      ),
      P(5, "structure",
        "Платформа «Ресурс-УКП» (ВНИИЭМ), ЭВТИ и радиаторы", "Resurs-UKP Bus (VNIIEM), Gold MLI & Radiators",
        "Корпус и охлаждение", "Resurs-UKP Bus",
        "Прямоугольный модульный корпус из алюминиевых сплавов с титановыми рёбрами, золотистая экранно-вакуумная теплоизоляция (ЭВТИ), белые радиаторы сброса тепла и кормовое стыковочное кольцо ракеты.",
        "Prismatic aluminum modular bus with titanium longerons, crinkled gold Kapton MLI, white thermal radiators, and aft launch adapter ring.",
        [["Создатель", "Корпорация «ВНИИЭМ» (Москва)"], ["Масса спутника", "~2,75 тонны"], ["Орбита", "Солнечно-синхронная ~830 км (наклон 98,8°)"]],
        [["Builder", "VNIIEM Corporation (Moscow)"], ["Spacecraft mass", "~2.75 metric tons"], ["Orbit", "Sun-synchronous ~830 km (98.8° inc.)"]],
        "Проверенная российская платформа для тяжёлых полярных метео- и природоресурсных спутников. Особая солнечно-синхронная орбита (ССО) устроена так, что спутник пролетает над каждым городом планеты в одно и то же местное солнечное время — тени облаков всегда одинаковы, что делает ежедневные прогнозы максимально точными.",
        "VNIIEM's modular polar spacecraft bus. Its ~830 km sun-synchronous orbit (98.8° inclination) passes over every region at the same local solar time each day so shadows and lighting stay consistent for accurate weather trends.",
        "bus_structure", "Wikipedia — Meteor-M No.2", "https://en.wikipedia.org/wiki/Meteor-M_No.2"
      ),
      P(6, "power",
        "2 трёхсекционных крыла солнечных батарей (~2 000 Вт)", "Twin 3-Panel GaAs Solar Wings (~2,000 W)",
        "Солнечные крылья", "Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs) на жёстких углепластиковых рамах с поворотными приводами слежения за Солнцем (SADA).",
        "Triple-junction GaAs solar cells on rigid CFRP frames driven by rotary solar-tracking shafts.",
        [["Мощность", "~2 000 Вт"], ["Аккумулятор", "Литий-ионная батарея на теневую часть"]],
        [["Power output", "~2,000 W"], ["Storage", "Li-Ion battery for orbital night"]],
        "Два крупных трёхсекционных крыла питают сразу весь «оркестр» энергоёмких приборов «Метеора-М»: активный ледовый радар, вращающийся СВЧ-радиометр и круглосуточные передатчики погодных снимков.",
        "Twin 3-panel GaAs wings deliver ~2 kW to power Meteor-M's active radar, spinning microwave radiometer, and continuous weather broadcast transmitters simultaneously.",
        "solar_wing", "Wikipedia — Meteor-M No.2", "https://en.wikipedia.org/wiki/Meteor-M_No.2"
      ),
      P(7, "comms",
        "Радиокомплекс LRPT/HRPT/X-band и КОСПАС-САРСАТ", "LRPT/HRPT/X-Band Radio & COSPAS-SARSAT",
        "Эфир снимков и SOS", "Weather Broadcast",
        "Медная спираль открытого вещания LRPT (137 МГц), рупор скоростной передачи X/HRPT (1,7 / 8,2 ГГц) и золотистая спираль приёма буёв спасения 406 МГц.",
        "137 MHz open-broadcast LRPT copper helix, 1.7/8.2 GHz HRPT/X-band cone, and 406 MHz COSPAS-SARSAT distress helix.",
        [["Открытый эфир LRPT", "137,9 МГц (ловит любой радиолюбитель!)"], ["Сброс в Росгидромет", "до 15,36 Мбит/с (X-диапазон)"], ["Поиск и спасение", "Приём аварийных маяков 406 МГц"]],
        [["Open LRPT link", "137.9 MHz (open digital QPSK!)"], ["High-rate X-band", "up to 15.36 Mbps to ground centers"], ["Search & rescue", "406 MHz emergency beacon relay"]],
        "«Метеор-М №2-3/2-4» обожают школьники и радиолюбители всего мира: его открытый цифровой передатчик LRPT на частоте 137,9 МГц непрерывно шлёт вниз цветные снимки Земли — принять их вживую можно даже с балкона на самодельную V-антенну и копеечный USB-приёмник!",
        "Beloved by students and radio amateurs worldwide: Meteor-M's open digital 137.9 MHz LRPT signal broadcasts live weather pictures anyone can capture from a balcony with a simple V-dipole and an inexpensive USB SDR receiver!",
        "rf_navigation", "WMO OSCAR — Meteor-M N2-4", "https://space.oscar.wmo.int/satellites/view/meteor_m_n2_4"
      ),
      P(8, "science",
        "Блок космической погоды ГГАК-М, датчики и маячки", "GGAK-M Space Weather, Star Trackers & Beacons",
        "Радиация и датчики", "Space Weather & GNC",
        "Датчики авроральных электронов и протонов в золотистом корпусе, пара звёздных датчиков на титановой плите, микродвигатели ориентации и два бортовых маячка (зелёный и красный).",
        "Auroral electron/proton detectors in gold MLI, twin star trackers on a titanium bench, corner attitude pods, and green/red orientation beacons.",
        [["Что измеряет", "Высыпания частиц полярных сияний"], ["Ориентация", "Трёхосная по звёздам"]],
        [["Measures", "Auroral particle precipitation"], ["Attitude", "3-axis star-tracker stabilization"]],
        "Пролетая над обоими магнитными полюсами каждые 101 минуту, приборы ГГАК-М измеряют потоки частиц, зажигающих полярные сияния, а пара оптических звёздных датчиков удерживает все сканеры строго на Землю. На носовых углах установлены зелёный и красный навигационные огни.",
        "Crossing both magnetic poles every 101 minutes, GGAK-M samples auroral radiation storms while twin star trackers keep every weather sensor locked onto Earth.",
        "particle_physics", "WMO OSCAR — Meteor-M N2-4", "https://space.oscar.wmo.int/satellites/view/meteor_m_n2_4"
      )
    ],

    // -------------------------------------------------------------------------
    // 11. HEAVY GEO TELECOM («ЭКСПРЕСС-АМУ» / «ЯМАЛ-601») — 8 PARTS
    // -------------------------------------------------------------------------
    geo_comms: [
      P(1, "comms",
        "2 боковых контурных зеркала C- и Ku-диапазона", "Twin Side Contoured C/Ku-Band Reflectors",
        "Контурные зеркала", "Contoured Dishes",
        "Сверхлёгкие углепластиковые (CFRP) параболические зеркала диаметром до 3 м с прецизионным радиоотражающим слоем на решётчатых выдвижных штангах.",
        "Ultra-lightweight 3 m carbon-fiber reflectors with metallic RF skins deployed on open-lattice CFRP booms.",
        [["Диаметр зеркал", "2,0 – 3,2 метра (раскрываются в космосе)"], ["Секрет рельефа", "Поверхность «выгнута» под границы стран!"]],
        [["Dish diameter", "2.0 – 3.2 meters (deployable)"], ["Shaped profile", "Sculpted to hug continental borders!"]],
        "Эти огромные боковые «уши» — не простые ровные параболы! Инженеры на высокоточных станках специально придают их поверхности микроскопический рельеф, чтобы с высоты 35 786 км радиолуч точно повторял географические контуры России или Европы и не тратил впустую энергию на пустые океаны.",
        "These huge side dishes aren't plain parabolas: their surfaces are sculpted to sub-millimeter precision so that from 35,786 km, the broadcast beam hugs real national borders instead of wasting power over empty ocean.",
        "parabolic_dish", "Wikipedia — Yamal-601", "https://en.wikipedia.org/wiki/Yamal-601"
      ),
      P(2, "comms",
        "Надирная башня облучателей и 32-лучевой Ka-блок", "Nadir Feed-Horn Tower & 32-Beam Ka Payload",
        "Облучатели и Ka-блок", "Feed Tower & Ka",
        "Токарные гофрированные рупоры из посеребрённой меди и алюминия, волноводные фильтры и отдельная белая параболическая антенна скоростного Ka-диапазона.",
        "Machined silver-plated copper corrugated feed horns, waveguide multiplexers, and a dedicated white Ka-band spot-beam dish.",
        [["Число узких лучей Ka", "32 луча («Ямал-601»: до 30 Гбит/с)"], ["Диапазоны", "C (4/6 ГГц), Ku (11/14), Ka (20/30)"]],
        [["Ka spot beams", "32 beams (Yamal-601: 30 Gbps)"], ["Frequency bands", "C, Ku & high-throughput Ka-band"]],
        "Радиочастотное сердце геостационарного гиганта на нижней грани, смотрящей на Землю. Медные рупоры-облучатели «подсвечивают» огромные боковые зеркала, а отдельная Ka-антенна направляет десятки узких лучей спутникового интернета в отдалённые регионы, где нет сотовых вышек.",
        "The RF heart of a heavy GEO satellite: corrugated copper feed horns illuminate the contoured side reflectors while the dedicated Ka-band dish beams high-speed broadband into dozens of regional spot cells.",
        "parabolic_dish", "Wikipedia — Yamal-601", "https://en.wikipedia.org/wiki/Yamal-601"
      ),
      P(3, "power",
        "2 четырёхсекционных солнечных крыла (8–15 кВт)", "Twin 4-Panel High-Power Solar Wings (8–15 kW)",
        "Сверхмощные СБ", "15 kW Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs, КПД ~30%) на углепластиковых сотовых панелях с сильноточными поворотными токосъёмниками (SADA).",
        "High-efficiency triple-junction GaAs cells (~30%) on CFRP honeycomb frames with high-current SADA slip rings.",
        [["Размах крыльев", "30 – 45 метров!"], ["Мощность", "8 – 15 кВт (хватит на 5 квартир сразу)"], ["Вращение", "Ровно 1 оборот в сутки за Солнцем"]],
        [["Total wing span", "30 – 45 meters!"], ["Power output", "8 – 15 kW even after 15 years"], ["Rotation", "Exactly 1 revolution per day"]],
        "Гигантские 4-секционные крылья размахом с авиалайнер. Чтобы телесигнал с огромной дистанции 36 000 км уверенно ловился на обычную 60-сантиметровую домашнюю тарелку, на борту работают десятки мощных усилителей, потребляющих до 15 киловатт — крылья плавно поворачиваются вслед за Солнцем ровно на один оборот в сутки.",
        "Airliner-sized 4-panel wings rotating once per day to track the Sun. Delivering 8–15 kW into dozens of high-power amplifiers, they ensure TV and internet broadcasts from 36,000 km reach 60 cm home dishes cleanly.",
        "solar_wing", "Wikipedia — Yamal-601", "https://en.wikipedia.org/wiki/Yamal-601"
      ),
      P(4, "propulsion",
        "Плазменные двигатели СПД-100 (ОКБ «Факел»)", "SPT-100 Stationary Plasma Thrusters (OKB Fakel)",
        "Плазменные СПД-100", "SPT-100 Thrusters",
        "Керамический канал из нитрида бора, магнитная система и ксеноновый катод — легендарная разработка калининградского ОКБ «Факел».",
        "Boron-nitride ceramic discharge channel, magnetic circuit, and xenon hollow cathode built by OKB Fakel (Kaliningrad).",
        [["Тяга / Ресурс", "83 мН · ресурс > 9 000 часов!"], ["Экономия топлива", "До 1 тонны за 15 лет работы"], ["Мировое признание", "Стоят на сотнях спутников по всему миру"]],
        [["Thrust / Life", "83 mN · > 9,000 h endurance!"], ["Fuel saved", "Up to 1 full ton over 15 years"], ["Heritage", "Flown on hundreds of global GEO sats"]],
        "Мировая гордость российской космонавтики! Стационарные плазменные двигатели СПД-100 (с их голубыми ионными струями по бокам корпуса) удерживают тяжёлый спутник строго в его точке стояния ±0,05° все 15 лет службы. Экономия массы топлива настолько огромна (до тонны!), что их покупали даже ведущие европейские и американские производители спутников.",
        "One of Russia's most celebrated space technologies: SPT-100 stationary xenon plasma thrusters hold a GEO satellite inside its ±0.05° orbital box for 15 years, saving up to a full metric ton of propellant compared to chemical engines.",
        "hall_thruster", "Wikipedia — SPT-100", "https://en.wikipedia.org/wiki/SPT-100"
      ),
      P(5, "propulsion",
        "Химический апогейный двигатель S400 (420 Н)", "S400 Chemical Bi-Propellant Apogee Engine (420 N)",
        "Апогейный двигатель", "Apogee Kick Engine",
        "Жаропрочная камера сгорания из платино-иридиевого сплава (выдерживает 1 600 °C) и сопло Лаваля; работает на самовоспламеняющейся паре топлив.",
        "Platinum-iridium combustion chamber (1,600 °C rated) and bell nozzle burning hypergolic bi-propellants.",
        [["Тяга", "400 – 425 Ньютонов"], ["Когда работает", "В первые дни после старта ракеты"]],
        [["Thrust", "400 – 425 Newtons"], ["When fired", "First days after launch (GTO → GEO)"]],
        "Мощный ракетный двигатель на верхней грани. Ракета-носитель обычно «не довозит» 5-тонный спутник до круговой геостационарной орбиты, оставляя его на вытянутом эллипсе. Этот двигатель включается 3–5 раз в верхней точке (апогее) и «округляет» орбиту ровно на высоте 35 786 км над экватором.",
        "A high-thrust liquid rocket engine fired 3–5 times right after launch to lift the satellite from an elliptical transfer orbit into its circular 35,786 km geostationary slot over the equator.",
        "chemical_engine", "ArianeGroup — Propulsion", "https://www.ariane.group/"
      ),
      P(6, "thermal",
        "Зеркальные радиаторы OSR (Северная и Южная стены)", "Optical Solar Reflector (OSR) Mirror Radiators",
        "Зеркальные радиаторы", "OSR Radiators",
        "Тысячи миниатюрных кварцевых зеркальных плиток с тыльным серебрением (OSR — Optical Solar Reflectors) поверх алюминиевых сотовых стен со встроенными тепловыми трубами.",
        "Thousands of second-surface silvered quartz mirror tiles (OSR) bonded over heat-pipe aluminum honeycomb walls.",
        [["Отражают Солнце", "92% солнечного света отскакивает!"], ["Сбрасывают тепло", "Излучают до 10 кВт ИК-тепла наружу"]],
        [["Solar reflection", "Reflects 92% of sunlight!"], ["Heat rejection", "Radiates up to 10 kW of IR heat"]],
        "Северная и южная стенки геостационарного спутника почти никогда не ловят прямые лучи Солнца. Их полностью облицовывают сотнями кварцевых зеркал OSR: они работают как «тепловой клапан» — солнечный свет внутрь не пускают, а жар от мощных телепередатчиков свободно выпускают наружу в виде инфракрасного излучения.",
        "Tiled across the North and South walls (which receive only grazing sunlight year-round), thousands of silvered quartz OSR mirrors bounce 92% of sunlight away while radiating up to 10 kW of amplifier waste heat into space.",
        "radiator_thermal", "ESA — Space Engineering", "https://www.esa.int/"
      ),
      P(7, "structure",
        "Несущий корпус (Spacebus / Экспресс-1000Н) в ЭВТИ", "GEO Bus Core (Spacebus / Express-1000N) in MLI",
        "Силовой корпус ГСО", "GEO Bus Core",
        "Центральная силовая углепластиковая труба диаметром 1,2 м, алюминиевые сотовые переборки, 25-слойная золотая каптоновая термоизоляция (ЭВТИ) и верхний переходник ракеты.",
        "Central 1.2 m CFRP thrust cylinder, aluminum honeycomb shear panels, 25-layer crinkled gold Kapton MLI, and launch adapter ring.",
        [["Стартовая масса", "3,4 – 5,9 тонны (половина — топливо!)"], ["Срок работы", "15+ лет (потом уход на орбиту захоронения)"]],
        [["Launch mass", "3.4 – 5.9 tons (~50% propellant!)"], ["Service life", "15+ years, then +300 km graveyard orbit"]],
        "Монументальный кубический корпус размером с микроавтобус. Внутри центральной углепластиковой трубы спрятаны титановые топливные баки, а снаружи всё укутано в 25 слоёв золотистой каптоновой фольги-термоса (ЭВТИ). В конце 15-летней службы спутник поднимается на 300 км выше на «орбиту захоронения», освобождая ценную точку на экваторе.",
        "A minibus-sized cubic chassis built around a central carbon-fiber thrust cylinder holding titanium fuel tanks, wrapped in 25 layers of crinkled gold Kapton MLI. At end of life it climbs +300 km to a graveyard orbit.",
        "bus_structure", "Wikipedia — Yamal-601", "https://en.wikipedia.org/wiki/Yamal-601"
      ),
      P(8, "guidance",
        "Датчики горизонта Земли, микродвигатели RCS и маячки", "Earth Horizon Sensors, RCS Pods & Beacons",
        "Наведение на ГСО", "Horizon & RCS",
        "Инфракрасные датчики края атмосферы Земли (видят полосу свечения CO₂ на 15 мкм), 4 угловых блока микродвигателей ориентации (RCS) и зелёный/красный навигационные огни сверху.",
        "15 µm CO₂ infrared Earth-horizon sensors, 4 corner 10 N attitude thruster quads (RCS), and zenith green/red orientation beacons.",
        [["Точность луча", "Лучше 0,05° с дистанции 36 000 км"], ["ИК-горизонт", "Работает днём, ночью и в затмениях"]],
        [["Pointing lock", "< 0.05° from 36,000 km"], ["IR horizon", "Works day, night & during eclipses"]],
        "Чтобы с высоты 36 000 км телелуч не ушёл на сотни километров в сторону, инфракрасные датчики горизонта следят за ровным свечением углекислого газа в верхней атмосфере Земли (оно одинаково яркое и днём, и ночью), а угловые микродвигатели и маховики мягко подруливают корпус.",
        "Infrared Earth sensors track the uniform 15 µm glow of atmospheric CO₂ day and night, working with reaction wheels and corner RCS thrusters so broadcast beams stay locked within 0.05°.",
        "star_tracker", "ESA — Space Engineering", "https://www.esa.int/"
      )
    ],

    // -------------------------------------------------------------------------
    // 12. PLANET SUPERDOVE 3U CUBESAT (FLOCK) — 7 PARTS
    // -------------------------------------------------------------------------
    cubesat: [
      P(1, "optics",
        "Телескоп PSBlue (47 мегапикселей, 8 каналов)", "PSBlue 8-Band 47 MP Earth Telescope",
        "Телескоп 8 каналов", "8-Band Telescope",
        "Зеркально-линзовый телескоп Максутова–Кассегрена (диаметр ~9 см) в углепластиковом тубусе (не расширяется от нагрева) с 47-мегапиксельной матрицей и 8-полосным фильтром.",
        "~9 cm Maksutov-Cassegrain telescope inside a zero-expansion CFRP barrel with a 47 MP CMOS sensor and 8-band spectral filter.",
        [["Чёткость снимка", "~3 метра/пиксель с высоты 500 км"], ["8 каналов цвета", "От голубого прибрежного до ближнего ИК"], ["Масштаб работы", "Вся суша Земли снимается КАЖДЫЙ день!"]],
        [["Ground resolution", "~3 m/px from 500 km altitude"], ["8 spectral bands", "Coastal Blue through Near-Infrared"], ["Global cadence", "Earth's entire landmass EVERY day!"]],
        "Чудо миниатюризации: две трети спутника размером с буханку хлеба занимает точный телескоп! Свыше 200 таких крошечных аппаратов Planet Labs выстроены в орбитальный «сканер», который каждый день фотографирует всю сушу нашей планеты — фермеры отслеживают созревание урожая, экологи — незаконные вырубки леса, а спасатели — границы паводков.",
        "A marvel of optical miniaturization: two-thirds of this loaf-of-bread spacecraft is a precision 47-megapixel telescope. Working together as a 200-satellite 'line scanner', SuperDoves photograph Earth's entire landmass every single day at ~3 m resolution.",
        "optical_telescope", "Planet Labs — PlanetScope Docs", "https://docs.planet.com/data/imagery/planetscope/"
      ),
      P(2, "structure",
        "Рельсовый каркас стандарта 3U CubeSat (10×10×30 см)", "3U CubeSat P-POD Rail Frame (10×10×30 cm)",
        "Стандарт 3U CubeSat", "3U Rail Frame",
        "Твёрдо-анодированный авиационный алюминий 7075-T6 с четырьмя гладкими угловыми рельсами стандарта CubeSat (P-POD), золотистой каптоновой плёнкой и углепластиковыми панелями.",
        "Hard-anodized 7075-T6 aluminum frame with 4 precision P-POD launch rails, gold Kapton foil, and CFRP side plates.",
        [["Точные габариты", "10 × 10 × 30 см (три кубика по 10 см)"], ["Масса спутника", "Всего ~5,8 кг!"], ["Способ запуска", "Выталкивается пружиной из контейнера"]],
        [["Exact size", "10 × 10 × 30 cm (three 10 cm cubes)"], ["Total mass", "Just ~5.8 kg!"], ["Deployment", "Spring-ejected from P-POD canister"]],
        "Открытый университетский стандарт CubeSat (1U = кубик 10×10×10 см) совершил революцию в космонавтике. Четыре гладких рельса по углам позволяют вставлять спутник в универсальный пружинный ящик-контейнер (P-POD) и отправлять в космос попутным грузом на любой ракете мира в десятки раз дешевле классических аппаратов.",
        "The open CubeSat standard (1U = 10×10×10 cm cube) revolutionized space access. Four precision corner rails slide out of universal spring-loaded launch canisters (P-PODs) as affordable rideshare payloads on virtually any rocket.",
        "bus_structure", "CubeSat Official Standard", "https://www.cubesat.org/"
      ),
      P(3, "power",
        "Раскладные солнечные крылья «Голубь» (Dove)", "Planet Dove Deployable GaAs Solar Wings",
        "Крылья «Голубь»", "Dove Solar Wings",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs) на тонких створках с пружинными петлями, соединёнными золотистыми шарнирами.",
        "Triple-junction GaAs solar cells on thin panels with spring-loaded gold hinge knuckles.",
        [["Мощность", "~25–35 Вт (как 3 светодиодные лампы)"], ["Раскрытие", "Пружинами после пережигания нити"]],
        [["Power output", "~25–35 W (like 3 LED bulbs)"], ["Deployment", "Spring-loaded after burn-wire release"]],
        "В пусковом контейнере крылья плотно прижаты к корпусу. Через пару минут после вылета из ракеты бортовой компьютер разогревает тонкую нихромовую нить — защёлка открывается, и пружины распахивают солнечные лепестки, превращая кирпичик в крылатого «Голубя» (Dove).",
        "Folded flush during launch, burn-wire latches release moments after ejection so spring hinges snap open the signature wing petals — giving the 'Dove' fleet its name.",
        "solar_wing", "Planet Labs — PlanetScope Docs", "https://docs.planet.com/data/imagery/planetscope/"
      ),
      P(4, "comms",
        "Откидная X-диапазонная антенна сброса (>1 Гбит/с)", "Deployable High-Speed X-Band Patch Flap (>1 Gbps)",
        "Сброс X-band >1 Гбит/с", "1 Gbps X-Band Flap",
        "Плоская печатная микрополосковая антенна X-диапазона (8,0–8,4 ГГц) с медными излучателями на титановом откидном шарнире.",
        "Hinged deployable X-band (8.0–8.4 GHz) copper microstrip patch array flap on a titanium knuckle.",
        [["Скорость сброса", "до 1,6 Гбит/с (быстрее домашнего Wi-Fi!)"], ["Зачем откидная?", "Нет места для тяжёлой тарелки в 3U"]],
        [["Downlink rate", "up to 1.6 Gbps (DVB-S2 standard!)"], ["Why a hinged flap?", "No room for a heavy dish in 3U"]],
        "Удивительная плоская «заслонка» на нижней грани SuperDove! Чтобы 6-килограммовый малыш успевал за 8 минут пролёта над приёмной станцией сбросить гигабайты 47-мегапиксельных фотографий, инженеры встроили в откидную медную пластину передатчик со скоростью более 1 гигабита в секунду.",
        "SuperDove's signature hinged nadir flap! Packing a >1 Gbps DVB-S2 transmitter into a flat copper microstrip plate lets a 5.8 kg CubeSat dump gigabytes of 47 MP imagery during a brief 8-minute ground pass.",
        "phased_array", "Planet Labs — PlanetScope Docs", "https://docs.planet.com/data/imagery/planetscope/"
      ),
      P(5, "guidance",
        "Звёздный датчик и безтопливная ориентация (ADCS)", "Star Tracker & Propellantless ADCS",
        "Наведение телескопа", "Star Tracker & ADCS",
        "Крошечная камера-звёздный датчик на боковой грани, три микромаховика и медные электромагнитные катушки-магниторкеры в стенках.",
        "Miniaturized baffled star tracker, three micro-reaction wheels, and embedded copper magnetorquer coils.",
        [["Топлива НЕТ!", "Управляется маховиками и крыльями"], ["Трюк расстановки", "Тормозит крыльями о верхний воздух!"]],
        [["Zero fuel!", "Steered by wheels & wing drag"], ["Phasing trick", "Uses wings as tiny atmospheric sails!"]],
        "На SuperDove вообще нет ракетного двигателя и топлива! Маховики и звёздный датчик наводят телескоп на Землю, а чтобы ровно распределить 200 спутников по всей орбите, они поворачивают крылья «поперёк» или «вдоль» разреженного верхнего воздуха, используя его как невидимый парус-тормоз.",
        "SuperDove carries ZERO propellant! Reaction wheels and a star tracker aim the telescope, while the fleet spaces itself evenly around Earth purely by turning its solar wings into or out of tenuous upper-air drag.",
        "star_tracker", "Wikipedia — Planet Labs", "https://en.wikipedia.org/wiki/Planet_Labs"
      ),
      P(6, "guidance",
        "Керамическая GPS-антенна привязки снимков", "Zenith Ceramic GPS Patch Antenna",
        "GPS-координаты", "GPS Patch",
        "Плоская керамическая патч-антенна L-диапазона в титановой рамке на верхней (смотрящей в космос) грани.",
        "High-dielectric ceramic L1/L2 patch antenna inside a titanium bezel on the zenith face.",
        [["Точность орбиты", "Лучше 2 метров в реальном времени"], ["Зачем смотрит вверх?", "Спутники GPS летают выше — на 20 200 км!"]],
        [["Orbit accuracy", "< 2 meters real-time"], ["Why pointing up?", "GPS satellites orbit far higher at 20,200 km!"]],
        "Небольшой белый квадратик сверху принимает сигналы спутников GPS, летящих на 20 000 км выше. Это позволяет автоматически проставить точные географические координаты и время с точностью до миллисекунды на каждой фотографии.",
        "Looking upward toward MEO GPS satellites 20,000 km higher, this ceramic patch locks exact geographic coordinates and millisecond timestamps onto every photograph.",
        "rf_navigation", "Planet Labs — PlanetScope Docs", "https://docs.planet.com/data/imagery/planetscope/"
      ),
      P(7, "comms",
        "Командная антенна S/UHF и маячок", "S-Band / UHF Command Antenna & Beacon",
        "Команды управления", "TT&C Radio",
        "Медная печатная антенна S-диапазона снизу, тонкий пружинный штырь UHF сзади и белый светодиод-индикатор на корпусе.",
        "Copper S-band microstrip patch, spring-steel UHF telemetry whip, and status beacon.",
        [["Назначение", "Загрузка плана съёмки и обновлений Linux"]],
        [["Role", "Tasking schedules & Linux OTA updates"]],
        "Служебная радиолиния, через которую операторы загружают список городов и полей для фотосъёмки и обновляют бортовой Linux прямо на орбите.",
        "Two-way command radio used to uplink daily imaging targets and push over-the-air Linux updates to the orbiting spacecraft.",
        "rf_navigation", "Wikipedia — Planet Labs", "https://en.wikipedia.org/wiki/Planet_Labs"
      )
    ],

    // -------------------------------------------------------------------------
    // 13. 3U/6U CUBESAT AIS / WEATHER (SPIRE LEMUR / СИТРО-АИС) — 6 PARTS
    // -------------------------------------------------------------------------
    cubesat_ais: [
      P(1, "science",
        "Антенна метеозондирования GNSS-RO (STRATOS)", "GNSS-RO Weather Occultation Antenna (STRATOS)",
        "Метеорадиозондирование", "Weather GNSS-RO",
        "Направленная патч-решётка спереди и медная спиральная антенна L-диапазона сзади, настроенные на приём сигналов GPS, ГЛОНАСС, Galileo и BeiDou у самого горизонта Земли.",
        "Directional limb-viewing L-band patch array (front) and copper helical receiver (aft) tracking GPS, GLONASS, Galileo & BeiDou at Earth's horizon.",
        [["Как измеряет погоду?", "По преломлению радиоволн в атмосфере!"], ["Результат", "Температура, давление и влажность 0–60 км"], ["Масштаб Spire", "> 20 000 профилей атмосферы в сутки"]],
        [["How it works", "Measures radio refraction through Earth's limb!"], ["Output", "Temp., pressure & humidity 0–60 km"], ["Spire fleet", "> 20,000 atmospheric profiles/day"]],
        "Остроумный способ предсказывать погоду вообще без камер! Антенна смотрит на край Земли и ловит сигналы спутников GPS и ГЛОНАСС в момент их «заката». Проходя сквозь атмосферу, радиоволна слегка искривляется и запаздывает — по этим микроскопическим сдвигам физики точно вычисляют температуру и влажность на всех высотах даже над пустыми океанами, где не запускают метеозонды.",
        "Ingenious camera-free weather sensing! Aimed at Earth's horizon, this antenna tracks GPS and GLONASS signals setting through the atmosphere. Tiny radio refraction delays reveal vertical temperature, pressure, and humidity profiles across oceans where weather balloons cannot fly.",
        "rf_navigation", "WMO OSCAR — STRATOS GNSS-RO", "https://space.oscar.wmo.int/instruments/view/stratos"
      ),
      P(2, "comms",
        "Раскладные «усы» АИС (162 МГц) и авиа-антенна ADS-B", "Deployable AIS Dipole Whips (162 MHz) & ADS-B Patch",
        "Суда и самолёты", "Ships & Aircraft",
        "Четыре тонкие антенны-диполи из пружинной стали (как лента рулетки) на 162 МГц и медная нижняя патч-антенна на 1090 МГц для приёма авиационных транспондеров.",
        "Four spring-steel tape-measure dipole whips (162 MHz maritime AIS) plus a nadir 1090 MHz copper ADS-B aviation patch.",
        [["Морской АИС", "162 МГц — видит все суда в океане"], ["Авиация ADS-B", "1090 МГц — отслеживает самолёты"], ["Радиус обзора", "Круг > 2 000 км с высоты 550 км"]],
        [["Maritime AIS", "162 MHz global ship tracking"], ["Aviation ADS-B", "1090 MHz oceanic flight tracking"], ["Instant horizon", "> 2,000 km footprint radius"]],
        "Вот зачем у спутников Spire Lemur и российской группировки «СИТРО-АИС» торчат длинные тонкие металлические «усы»! Береговые радиостанции видят корабли (система АИС) лишь на 40–50 км из-за кривизны Земли. А крошечный кубсат на высоте 550 км со своими метровыми УКВ-диполями одновременно «слышит» тысячи танкеров, контейнеровозов и самолётов посреди океана.",
        "This explains the long metallic 'whiskers' on Spire Lemur and Russian SITRO-AIS CubeSats! Coastal receivers lose ships beyond ~50 km due to Earth's curvature, whereas 162 MHz dipole whips at 550 km hear thousands of ships and 1090 MHz aircraft simultaneously across open oceans.",
        "rf_navigation", "Wikipedia — Spire Global", "https://en.wikipedia.org/wiki/Spire_Global"
      ),
      P(3, "structure",
        "Каркас 3U CubeSat («ОрбиКрафт-Про» / Spire Lemur)", "3U CubeSat Bus (OrbiCraft-Pro / Spire Lemur)",
        "Корпус 3U CubeSat", "3U Nanosat Bus",
        "Твёрдо-анодированный алюминиевый каркас 7075 с четырьмя пусковыми рельсами P-POD и золотистой каптоновой термоплёнкой (ЭВТИ).",
        "Hard-anodized 7075 aluminum 3U P-POD launch-rail frame with gold Kapton thermal foil.",
        [["Формат / Масса", "3U (10 × 10 × 34 см) · ~4,5–6 кг"], ["Представители", "Spire Lemur-2 · «СИТРО-АИС» (СПУТНИКС)"]],
        [["Format / Mass", "3U (10 × 10 × 34 cm) · ~4.5–6 kg"], ["Examples", "Spire Lemur-2 · SITRO-AIS (Sputnix)"]],
        "Надёжный модульный корпус размером с обувную коробку, на базе которого летают крупнейшие в мире флоты мониторинга морского трафика и погоды — свыше сотни аппаратов Spire Lemur и российская частная группировка «СИТРО-АИС» (разработка сколковской компании «СПУТНИКС»).",
        "A shoebox-sized modular 3U frame powering the world's largest maritime, aviation, and weather nanosatellite fleets — including Spire's Lemur-2 and Russia's SITRO-AIS built by Sputnix.",
        "bus_structure", "СПУТНИКС — Платформа ОрбиКрафт-Про", "https://sputnix.ru/"
      ),
      P(4, "power",
        "Корпусные и откидные солнечные панели (GaAs)", "Body-Mounted & Fold-Out GaAs Solar Panels",
        "Солнечные панели", "Solar Panels",
        "Трёхкаскадные фотоэлементы арсенида галлия (GaAs, КПД ~29%), наклеенные прямо на 3 стенки корпуса и две откидные боковые створки.",
        "Triple-junction GaAs solar cells (~29% eff.) mounted on three chassis faces plus twin fold-out side panels.",
        [["Мощность", "~15–28 Вт"], ["Зачем на корпусе?", "Питают спутник ещё до раскрытия крыльев"]],
        [["Power output", "~15–28 W"], ["Why body cells?", "Power spacecraft before wing deploy"]],
        "Сочетание корпусных и раскладных солнечных батарей гарантирует бесперебойную работу радиоприёмников АИС, ADS-B и метеодатчиков при любом угле освещения Солнцем.",
        "Combining body-mounted and hinged wings ensures continuous power for simultaneous maritime, aviation, and weather receivers across all Sun angles.",
        "solar_wing", "Wikipedia — Spire Global", "https://en.wikipedia.org/wiki/Spire_Global"
      ),
      P(5, "guidance",
        "Миниатюрный звёздный датчик и ориентация", "Mini Star Tracker & ADCS Attitude Control",
        "Ориентация", "Attitude Control",
        "Компактная оптическая камера звёздного датчика сверху, солнечные фотодиоды, микромаховики и магнитные катушки-магниторкеры.",
        "Miniature top-mounted star tracker, Sun photodiodes, micro-reaction wheels, and magnetorquer coils.",
        [["Точность", "Лучше 1° по всем трём осям"], ["Задача", "Держать метеоантенну строго на горизонт"]],
        [["Accuracy", "< 1° across all 3 axes"], ["Role", "Lock GNSS-RO onto Earth's limb"]],
        "Удерживает метеоантенну GNSS-RO строго вдоль направления полёта к краю атмосферы Земли, а приёмники судов и самолётов — направленными на океаны.",
        "Keeps the limb-sounding GNSS-RO receiver pointed straight at Earth's atmospheric horizon while aiming AIS and ADS-B antennas down at ocean corridors.",
        "star_tracker", "Wikipedia — Spire Global", "https://en.wikipedia.org/wiki/Spire_Global"
      ),
      P(6, "comms",
        "Антенна сброса данных (S-диапазон) и маячок", "S-Band Data Downlink Patch & Beacon",
        "Сброс данных", "Data Downlink",
        "Медная печатная патч-антенна S-диапазона (2,2 ГГц) снизу и зелёный индикаторный маячок на переднем углу корпуса.",
        "Copper 2.2 GHz S-band microstrip patch on the nadir face and a green orientation beacon.",
        [["Скорость сброса", "2–10 Мбит/с"], ["Задержка данных", "Координаты судов на карте за 10–15 мин"]],
        [["Downlink rate", "2–10 Mbps"], ["Latency", "Ship positions updated every ~15 min"]],
        "При пролёте над автоматическими приёмными станциями на Земле сбрасывает накопленные координаты судов, трассы самолётов и замеры атмосферы для логистов и метеослужб.",
        "Rapidly dumps stored ship positions, aircraft tracks, and atmospheric refraction profiles whenever passing over ground stations.",
        "rf_navigation", "СПУТНИКС — СИТРО-АИС", "https://sputnix.ru/"
      )
    ],

    // -------------------------------------------------------------------------
    // 14. HUBBLE SPACE TELESCOPE (NASA / ESA HST) — 9 PARTS
    // -------------------------------------------------------------------------
    telescope: [
      P(1, "optics",
        "Скошенный светозащитный тубус и плоская крышка апертуры", "Slanted Light-Shield Tube & Flat Aperture Door",
        "Бленда и крышка", "Light Shield & Door",
        "Алюминиевый тубус с серебристой многослойной термозащитой, внутренняя чёрная светопоглощающая «гребёнка» и плоский алюминиевый диск крышки с золотистой внутренней теплоизоляцией на титановых петлях.",
        "Aluminum baffle barrel in silver MLI, matte-black internal light baffles, and a flat hinged aluminum door with a gold inner liner on titanium hinge arms.",
        [["Зачем скошен нос?", "Козырёк от боковых лучей Солнца и Земли"], ["Умная крышка", "Сама захлопнется при опасном повороте"], ["Запретная зона", "Не ближе 50° к Солнцу"]],
        [["Why slanted?", "Sun-visor blocks off-axis solar glare"], ["Smart door", "Auto-closes if pointing nears Sun"], ["Keep-out zone", "Never aims within 50° of Sun"]],
        "Передняя труба «Хаббла» — это гигантская светозащитная бленда, как на объективе фотоаппарата, только длиной с автобус. Скошенный козырёк и матово-чёрные рёбра внутри гасят рассеянный свет Солнца, Луны и яркой Земли. Плоская откидная крышка на петле сверху прикрывает зеркала при запуске и мгновенно захлопнется по команде автоматики, если телескоп случайно повернётся в опасную сторону Солнца.",
        "Hubble's forward barrel is a bus-sized lens hood lined with matte-black baffles to suppress stray Earth and sunlight. Its flat hinged aperture door seals the optics if onboard safing ever detects a risk of pointing too close to the Sun.",
        "optical_telescope", "NASA — Hubble Observatory Design", "https://science.nasa.gov/mission/hubble/observatory/design/"
      ),
      P(2, "optics",
        "Оптика Ричи–Кретьена: зеркала Ø 2,4 м и Ø 0,3 м", "Ritchey–Chrétien Optics (Ø 2.4 m & Ø 0.3 m Mirrors)",
        "Главное зеркало 2,4 м", "2.4 m Main Mirror",
        "Сверхнизкорасширяющееся титаносиликатное стекло Corning ULE с сотовым облегчением внутри, покрытое слоем алюминия (75 нм) и защитным слоем фторида магния MgF₂ (25 нм) для отражения ультрафиолета.",
        "Corning ULE honeycomb ultra-low-expansion glass coated with 75 nm aluminum + 25 nm magnesium fluoride (MgF₂) for ultraviolet reflectivity.",
        [["Главное зеркало", "Ø 2,4 м · масса 828 кг · отверстие 0,6 м"], ["Вторичное зеркало", "Ø 30,5 см на 4-лучевой крестовине"], ["Гладкость полировки", "~10 нанометров (идеальнее не бывает!)"]],
        [["Primary mirror", "2.4 m dia., 828 kg, 0.6 m center hole"], ["Secondary mirror", "30.5 cm dia. on 4-vane spider"], ["Surface finish", "~10 nm smoothness!"]],
        "Сердце легендарной обсерватории, заглянувшее в глубь Вселенной на 13,4 миллиарда лет. Свет далёких галактик падает на вогнутое 2,4-метровое главное зеркало, отражается вперёд на малое 30-сантиметровое зеркало (подвешенное на 4 тонких спицах) и возвращается назад сквозь круглое центральное отверстие прямо на научные камеры. Если увеличить зеркало «Хаббла» до размеров Земли, самая высокая «гора» на его поверхности не превысила бы 15 сантиметров!",
        "The optical heart that looked 13.4 billion years back in cosmic time. Starlight bounces off the 2.4 m primary mirror up to the 30.5 cm secondary (held by 4 spider vanes) and straight back through the central hole to the science instruments. Scaled up to Earth's diameter, its largest surface bump would be under 15 cm tall!",
        "optical_telescope", "NASA — Hubble Optics", "https://science.nasa.gov/mission/hubble/observatory/design/optics/"
      ),
      P(3, "science",
        "Широкоугольная камера WFC3 (установлена в 2009 г.)", "Wide Field Camera 3 (WFC3, 2009)",
        "Главная камера WFC3", "Main Camera WFC3",
        "Модульный отсек размером с пианино, содержащий два независимых канала: ПЗС-матрицу (ультрафиолет + видимый свет) и инфракрасную матрицу из теллурида кадмия-ртути (HgCdTe).",
        "Piano-sized radial instrument bay packing dual channels: UV-Visible CCD and HgCdTe near-infrared detector.",
        [["Установлена", "Экипажем шаттла Atlantis в мае 2009 г."], ["Чёткость", "Различит монету на расстоянии 20 км!"], ["Диапазон", "От ближнего УФ до ближнего ИК"]],
        [["Installed", "Space Shuttle Atlantis (SM4, May 2009)"], ["Sharpness", "Resolves a coin from 20 km away!"], ["Range", "Near-UV through Near-Infrared"]],
        "Главная «фотокамера» современного «Хаббла», которую астронавты вручную вставили в этот боковой отсек во время финального ремонта телескопа в 2009 году. Именно WFC3 сняла культовые «Столпы Творения» в инфракрасном свете, увидела шлейфы водяных гейзеров на спутнике Юпитера Европе и нашла одни из самых древних галактик Вселенной.",
        "Hubble's premier modern camera, swapped into this radial bay by astronauts during the final Shuttle servicing mission in 2009. WFC3 captured iconic infrared views of the Pillars of Creation, plumes on Europa, and infant galaxies from the dawn of time.",
        "optical_telescope", "STScI — WFC3 Official Guide", "https://www.stsci.edu/hst/instrumentation/wfc3"
      ),
      P(4, "science",
        "Усовершенствованная обзорная камера ACS", "Advanced Camera for Surveys (ACS)",
        "Обзорная камера ACS", "Survey Camera ACS",
        "Осевой модульный отсек с внешним белым радиатором охлаждения и двумя высокочувствительными 4K-матрицами с минимальными потерями света (всего 3 отражения).",
        "Axial modular bay with external radiator and twin high-sensitivity 4096×2048 CCDs using a minimal 3-bounce optical path.",
        [["Установлена", "Шаттлом Columbia в марте 2002 г."], ["Знаменитый снимок", "«Сверхглубокое поле Хаббла» (10 000 галактик!)"]],
        [["Installed", "Shuttle Columbia (SM3B, March 2002)"], ["Iconic image", "Hubble Ultra Deep Field (10,000 galaxies!)"]],
        "Рекордсмен по охвату неба и чувствительности в видимом свете. Именно камера ACS подарила человечеству знаменитый снимок Hubble Ultra Deep Field: на крошечном чёрном участке неба размером с песчинку на вытянутой руке она разглядела почти 10 000 целых галактик!",
        "Hubble's wide-field optical workhorse, famous for the Hubble Ultra Deep Field — revealing nearly 10,000 galaxies inside a patch of sky the size of a grain of sand held at arm's length.",
        "optical_telescope", "Wikipedia — Advanced Camera for Surveys", "https://en.wikipedia.org/wiki/Advanced_Camera_for_Surveys"
      ),
      P(5, "science",
        "Ультрафиолетовые спектрографы COS и STIS", "UV Spectrographs COS & STIS",
        "УФ-спектрографы", "UV Spectrographs",
        "Два осевых научных отсека с голографическими дифракционными решётками и детекторами дальнего ультрафиолета (90–320 нм), недоступного земным телескопам.",
        "Twin axial science bays housing holographic diffraction gratings and far-ultraviolet detectors (90–320 nm).",
        [["COS (2009)", "Самый чувствительный УФ-спектрограф в истории"], ["Почему незаменимы?", "Новый «Джеймс Уэбб» видит ИК, а УФ — только «Хаббл»!"]],
        [["COS (2009)", "Most sensitive far-UV spectrograph ever flown"], ["Why irreplaceable?", "JWST sees infrared — only Hubble sees UV!"]],
        "Главное «секретное оружие», из-за которого «Хаббл» остаётся незаменимым даже рядом с новейшим телескопом «Джеймс Уэбб». Атмосфера Земли полностью блокирует ультрафиолет, а «Уэбб» настроен только на инфракрасный свет. COS и STIS раскладывают УФ-излучение в радугу-спектр, определяя химический состав атмосфер экзопланет и полярных сияний на Юпитере.",
        "The instruments that keep Hubble irreplaceable alongside JWST. Earth's ozone blocks UV and JWST observes in infrared, leaving COS and STIS as humanity's sole high-resolution eyes into the ultraviolet cosmos — decoding exoplanet atmospheres and alien auroras.",
        "particle_physics", "STScI — COS Official Guide", "https://www.stsci.edu/hst/instrumentation/cos"
      ),
      P(6, "guidance",
        "3 датчика точного гидирования FGS (0,007″!)", "3× Fine Guidance Sensors (FGS — 0.007″ Lock!)",
        "Сверхточное гидирование", "Fine Guidance",
        "Три радиальных оптических интерферометра Костерса в золотистых кожухах, расположенных вокруг переходного кольца телескопа.",
        "Three radial Koesters-prism optical interferometers housed in gold-MLI bays around the transition ring.",
        [["Точность удержания", "0,007 угловой секунды!"], ["Наглядный пример", "Удержать лазер на монете за 320 км!"]],
        [["Locking stability", "0.007 arcseconds!"], ["Real-world scale", "Holding a laser on a dime 320 km away!"]],
        "Секрет того, почему снимки «Хаббла» с многочасовой выдержкой никогда не смазываются. Два из трёх приборов FGS намертво «хватают» опорные звёзды на краю поля зрения главного зеркала и удерживают 11-тонный телескоп неподвижным с точностью 0,007 угловой секунды — это как держать луч лазерной указки строго на десятирублёвой монете в другом городе за 320 километров!",
        "The secret behind razor-sharp multi-hour exposures: two FGS interferometers lock onto guide stars at the edge of the main mirror's field, holding the 11-ton telescope steady to 0.007 arcseconds — like pinning a laser pointer onto a dime 320 km away!",
        "star_tracker", "STScI — Fine Guidance Sensors", "https://www.stsci.edu/hst/instrumentation/fgs"
      ),
      P(7, "power",
        "2 жёстких солнечных крыла SA3 (замена 2002 г.)", "2× Rigid SA3 GaAs Solar Wings (2002 Upgrade)",
        "Жёсткие крылья SA3", "Rigid SA3 Wings",
        "Жёсткие алюминиево-углепластиковые панели с трёхкаскадными ячейками арсенида галлия (GaAs), заменившие прежние гибкие рулонные батареи.",
        "Rigid Al-CFRP frames with triple-junction GaAs cells installed in 2002 to replace older flexible roll-out arrays.",
        [["Мощность", "~5 700 Вт (+27% при площади на треть меньше!)"], ["Что исправили?", "Устранили тепловое дрожание на границе тени"]],
        [["Power output", "~5,700 W (+27% power, −33% drag!)"], ["Key upgrade", "Eliminated thermal-snap jitter at day/night"]],
        "Первые гибкие крылья «Хаббла» при каждом вылете из тени Земли щёлкали от резкого перепада температур и слегка трясли телескоп. В 2002 году астронавты шаттла заменили их на прочные жёсткие крылья SA3: они на треть меньше тормозятся воздухом, не дрожат и дают на 27% больше энергии.",
        "Hubble's original flexible roll-out wings used to flex and jitter whenever crossing Earth's shadow boundary. Swapping them for rigid GaAs SA3 arrays in 2002 cut drag by a third while boosting power by 27%.",
        "solar_wing", "NASA — Hubble Observatory Design", "https://science.nasa.gov/mission/hubble/observatory/design/"
      ),
      P(8, "comms",
        "2 тарелки связи HGA (ретрансляция через TDRSS)", "2× High-Gain Antennas (TDRSS Relay Dishes)",
        "Связь через спутники", "TDRSS Dishes",
        "Две титановые мачты сверху и снизу с поворотными белыми параболическими антеннами S-диапазона.",
        "Dorsal and ventral titanium masts carrying steerable white S-band parabolic relay dishes.",
        [["Куда шлют фото?", "Вверх, на геостационарные ретрансляторы TDRSS!"], ["Объём", "~18 гигабайт научных снимков в неделю"]],
        [["Relay path", "Beams UP to GEO TDRSS satellites!"], ["Weekly volume", "~18 GB of science data per week"]],
        "«Хаббл» передаёт свои кадры не вниз, а «наверх» — на высокие геостационарные спутники-ретрансляторы NASA (TDRSS на 35 786 км), откуда данные мгновенно летят в научный институт в Балтиморе. Две антенны с противоположных сторон гарантируют связь при любом наклоне телескопа.",
        "Rather than waiting for ground antennas below, Hubble beams its imagery upward to NASA's geostationary TDRSS relay satellites at 35,786 km, ensuring continuous contact regardless of where the telescope points.",
        "parabolic_dish", "NASA — Hubble Observatory Design", "https://science.nasa.gov/mission/hubble/observatory/design/"
      ),
      P(9, "structure",
        "Корпус SSM, стальная изоляция NOBL, поручни и магниторкеры", "SSM Bus, Steel NOBL Foil, Handrails & Torquers",
        "Безтопливное наведение", "SSM Bus & Torquers",
        "Алюминиевый корпус, обёрнутый блестящей фольгой NOBL (тончайшая нержавеющая сталь и тефлон), 4 длинных медных электромагнитных стержня (магниторкеры), золотистые поручни для астронавтов и кормовое кольцо захвата.",
        "Aluminum Support Systems Module wrapped in stainless-steel/Teflon NOBL blankets, 4 copper magnetic torquer bars, gold EVA handrails, and aft soft-capture ring.",
        [["Двигателей НЕТ!", "Поворот только маховиками (без выхлопа!)"], ["Медные стержни", "Отталкиваются от магнитного поля Земли"], ["5 ремонтов в космосе", "С 1993 по 2009 год экипажами шаттлов"]],
        [["Zero thrusters!", "Slews purely via electric reaction wheels"], ["Copper bars", "Push against Earth's magnetic field"], ["Servicing", "5 Shuttle EVA upgrades (1993–2009)"]],
        "У «Хаббла» вообще нет ракетных двигателей — малейший выхлоп газа мгновенно загрязнил бы идеальные зеркала! Он наводится на галактики за счёт 4 вращающихся электрических маховиков (по третьему закону Ньютона: маховик крутится вправо — телескоп поворачивается влево), а накопленное вращение сбрасывают 4 длинных медных электромагнита (магниторкера), мягко отталкиваясь от магнитного поля Земли. Вдоль всего корпуса тянутся золотистые поручни, за которые держались астронавты во время пяти исторических ремонтов в космосе.",
        "Hubble has ZERO rocket thrusters — exhaust plumes would coat its pristine mirrors! Four electric reaction wheels slew the 11-ton observatory via Newton's Third Law, while four long copper magnetic torquer bars gently push against Earth's magnetic field to dump accumulated spin.",
        "bus_structure", "NASA — Hubble Pointing Control", "https://science.nasa.gov/mission/hubble/observatory/design/pointing-control/"
      )
    ],

    // -------------------------------------------------------------------------
    // 15. NASA LUNAR RECONNAISSANCE ORBITER (LRO) — 10 PARTS (ALL 7 INSTRUMENTS!)
    // -------------------------------------------------------------------------
    lunar_orbiter: [
      P(1, "optics",
        "Фотокамеры LROC (2 телескопа NAC + обзорная WAC)", "LROC Cameras (2× Narrow-Angle NAC + Wide WAC)",
        "Фото Луны 50 см", "50 cm Lunar Cameras",
        "Два длинных узкоугольных телескопа Ричи–Кретьена в чёрных углепластиковых тубусах (диаметр 19,5 см) и компактная 7-цветная широкоугольная камера между ними.",
        "Twin narrow-angle 19.5 cm Ritchey–Chrétien telescopes in black CFRP tubes plus a compact 7-band wide-angle camera between them.",
        [["Чёткость снимков", "до 50 см/пиксель с высоты 50 км!"], ["Что удалось снять", "Посадочные ступени «Аполлонов» и «Луноходы»!"]],
        [["Sharpness", "0.5 m/px from 50 km altitude!"], ["Famous captures", "Apollo landers, rovers & boot tracks!"]],
        "Самые зоркие «глаза» на лунной орбите! Два длинных чёрных телескопа NAC снимают Луну с разрешением полметра на пиксель — на их фотографиях отчётливо видны советские «Луноходы», посадочные ступени всех шести «Аполлонов», брошенные лунные роверы и даже цепочки следов астронавтов в лунной пыли!",
        "Humanity's sharpest eyes at the Moon. From 50 km altitude, LROC's twin narrow-angle telescopes resolve 50 cm details — clearly photographing the Soviet Lunokhods, every Apollo lander, lunar rovers, and individual astronaut footprints!",
        "optical_telescope", "ASU — LROC Official Portal", "https://www.lroc.asu.edu/about"
      ),
      P(2, "optics",
        "Лазерный 3D-высотомер LOLA (5 лучей)", "LOLA 5-Beam Laser Altimeter",
        "Лазерная 3D-карта", "5-Beam Laser Lidar",
        "Импульсный инфракрасный лазер (1064 нм, 28 выстрелов/с), расщепляемый на 5 тонких лучей, и оптический телескоп-приёмник с бирюзовой линзой.",
        "28 Hz 1064 nm Nd:YAG laser split into 5 beams paired with a 5-fiber optical receiver telescope.",
        [["Точность высоты", "10 сантиметров по вертикали!"], ["Собрано точек", "более 7 миллиардов лазерных замеров"]],
        [["Height accuracy", "10 centimeters vertically!"], ["Data collected", "> 7 billion laser elevation points"]],
        "Лазерный 3D-сканер рельефа Луны. Посылая вниз 28 пучков по 5 лучей каждую секунду и замеряя время возврата отражённого света, LOLA построила самую точную карту высот другого небесного тела в истории — именно её используют инженеры для выбора ровных посадочных площадок у Южного полюса.",
        "A 3D laser topographic scanner firing 28 five-beam pulses every second. Timing each return to 10 cm vertical accuracy, LOLA mapped over 7 billion lunar points to pinpoint safe landing zones near the South Pole.",
        "laser_isl", "NASA — LOLA Laser Altimeter", "https://lunar.gsfc.nasa.gov/lola.html"
      ),
      P(3, "optics",
        "Боковой радар поиска льда Mini-RF (SAR)", "Mini-RF Synthetic Aperture Radar (S/X-Band)",
        "Радар тёмных кратеров", "Polar Ice Radar",
        "Плоская прямоугольная волноводная антенна радара двойного диапазона (S и X), закреплённая на титановых кронштейнах на теневом борту спутника.",
        "Flush rectangular dual-band (S & X) SAR radar antenna panel bolted via titanium brackets on the anti-Sun flank.",
        [["Чёткость радара", "до 15 метров в полной темноте!"], ["Зачем нужен", "Заглядывает на дно кратеров вечной тени"]],
        [["Radar sharpness", "up to 15 m inside dark craters!"], ["Role", "Probes permanently shadowed craters for ice"]],
        "На дно глубоких полярных кратеров Луны лучи Солнца не заглядывали миллиарды лет — обычные фотокамеры видят там лишь чёрное пятно. Плоский боковой радар Mini-RF подсвечивает эти бездны радиоволнами: водяной лёд отражает поляризованный радиосигнал иначе, чем сухие камни, выдавая скрытые залежи воды.",
        "Sunlight hasn't touched deep lunar polar crater floors for billions of years. Mini-RF illuminates them with S- and X-band radar, analyzing circular polarization echoes to distinguish buried water ice from dry rock.",
        "sar_radar", "NASA — Mini-RF Radar", "https://lunar.gsfc.nasa.gov/minirf.html"
      ),
      P(4, "science",
        "Инфракрасный тепловизор Луны Diviner (9 каналов)", "Diviner 9-Channel Thermal Radiometer",
        "Тепловизор Луны", "Thermal Radiometer",
        "Сдвоенный поворотный инфракрасный телескоп в золотистой фольге (9 каналов от 0,3 до 400 мкм).",
        "Twin-barrel gimbaled infrared telescope wrapped in gold MLI spanning 9 bands (0.3–400 µm).",
        [["Рекорд холода", "−247 °C в полярном кратере (холоднее Плутона!)"], ["Дневная жара", "+120 °C на лунном экваторе"]],
        [["Coldest record", "−247 °C in polar craters (colder than Pluto!)"], ["Daytime peak", "+120 °C at the lunar equator"]],
        "Главный термометр Луны. Именно Diviner обнаружил на дне лунных полярных кратеров самые холодные измеренные точки во всей Солнечной системе (−247 °C — холоднее поверхности далёкого Плутона!), доказав, что водяной лёд может сохраняться там в «вечной морозилке» миллиарды лет.",
        "The Moon's thermal cartographer. Diviner recorded the coldest temperatures ever measured in the Solar System (−247 °C — colder than Pluto!) inside shadowed polar craters, proving water ice stays frozen there for billions of years.",
        "optical_telescope", "UCLA — Diviner Radiometer", "https://www.diviner.ucla.edu/"
      ),
      P(5, "science",
        "Российский нейтронный детектор LEND (ИКИ РАН)", "LEND Neutron Detector (IKI RAS, Russia)",
        "Поиск воды (ИКИ РАН)", "Water-Ice Detector",
        "Цилиндрический детектор нейтронов с гелиевыми счётчиками ³He внутри защитного коллиматора из полиэтилена и изотопа бора-10.",
        "Collimated epithermal neutron spectrometer using ³He counters inside a borated-polyethylene collimator.",
        [["Создатель", "Институт космических исследований РАН (Москва)"], ["Глубина «взгляда»", "Видит скрытую воду на глубине до 1 метра!"]],
        [["Developer", "IKI RAS (Moscow, PI Igor Mitrofanov)"], ["Depth reach", "Detects subsurface ice down to 1 m depth!"]],
        "Гордость российской космической науки на борту главного лунного зонда NASA! Космические лучи выбивают из лунного грунта нейтроны, но атомы водорода (главный признак воды H₂O!) резко их поглощают. Уникальный российский коллиматор сузил поле зрения прибора, позволив точно составить карту подземных запасов льда для будущих лунных баз.",
        "A landmark Russian scientific instrument flying aboard NASA's flagship lunar orbiter. Cosmic rays knock neutrons out of lunar soil while hydrogen atoms (water ice!) absorb them. IKI RAS's unique collimator narrowed the view to map buried water down to 1 meter deep.",
        "particle_physics", "NASA — LEND (IKI RAS)", "https://lunar.gsfc.nasa.gov/lend.html"
      ),
      P(6, "science",
        "Ультрафиолетовый спектрограф LAMP", "LAMP Far-UV Spectrograph",
        "УФ-поиск инея", "Far-UV Frost Mapper",
        "Компактный телескоп дальнего ультрафиолета (57–196 нм) в алюминиевом корпусе на нижней приборной палубе.",
        "Compact far-UV spectrograph (57–196 nm) imaging frost illuminated purely by ambient starlight.",
        [["Источник «подсветки»", "Свет далёких звёзд и космического водорода!"], ["Задача", "Находит тончайшую корку инея в темноте"]],
        [["Light source", "Faint starlight & interplanetary UV glow!"], ["Goal", "Spots thin surface water frost in shadow"]],
        "Удивительно изящный прибор: даже внутри абсолютно тёмных кратеров Луны есть слабейшее ультрафиолетовое свечение далёких звёзд. Водяной иней отражает этот ультрафиолет иначе, чем сухая лунная пыль, позволяя LAMP разглядеть иней буквально «при свете звёзд».",
        "An ingenious technique: even pitch-black polar craters catch faint far-UV starlight. Because water frost reflects UV differently from dry dust, LAMP detects surface frost literally by starlight alone.",
        "optical_telescope", "NASA — LAMP Spectrograph", "https://lunar.gsfc.nasa.gov/lamp.html"
      ),
      P(7, "science",
        "Телескоп космической радиации CRaTER", "CRaTER Cosmic Ray Radiation Telescope",
        "Радиация для людей", "Crew Radiation",
        "Кремниевые детекторы, переслоенные дисками из тканеэквивалентного пластика (TEP) — материала, имитирующего ткани человеческого тела!",
        "Silicon radiation detectors interleaved with Tissue-Equivalent Plastic (TEP) mimicking human muscle!",
        [["Имитация тела", "Пластик TEP (аналог мышц человека)"], ["Для кого", "Безопасность будущих лунных экипажей"]],
        [["Tissue proxy", "TEP plastic simulating human flesh"], ["Purpose", "Radiation safety for lunar astronauts"]],
        "Прибор на верхней палубе, который буквально «подставляет» вместо человека искусственную ткань. Между кремниевыми счётчиками вставлены диски пластика, по химическому составу повторяющего человеческие мышцы — так медики точно измеряют опасность космической радиации на орбите Луны.",
        "Literally measures what human tissue endures at the Moon: slabs of Tissue-Equivalent Plastic mimicking human flesh sit between silicon counters, quantifying cosmic-ray radiation doses for future lunar crews.",
        "particle_physics", "NASA — CRaTER Instrument", "https://lunar.gsfc.nasa.gov/crater.html"
      ),
      P(8, "comms",
        "Параболическая антенна HGA на подвижной штанге", "High-Gain Parabolic Dish (HGA) on 2-Axis Boom",
        "Связь с Землёй", "Earth Comms Dish",
        "Белый композитный параболический рефлектор диаметром 76 см на двухосевой титановой штанге (Ka и S диапазоны).",
        "76 cm white composite parabolic dish on an articulated 2-axis titanium boom (Ka & S bands).",
        [["Скорость с Луны", "до 100 Мбит/с с дистанции 384 400 км!"], ["Передано данных", "более 1,5 петабайта (мировой рекорд!)"]],
        [["Lunar downlink", "up to 100 Mbps across 384,400 km!"], ["Total archive", "> 1.5 petabytes (planetary record!)"]],
        "Рекордсмен связи дальнего космоса. Пока сам LRO жёстко смотрит вниз на лунные кратеры, эта белая тарелка на поворотной штанге непрерывно следит за Землёй — она передала уже больше полутора петабайт данных (больше, чем все остальные межпланетные миссии вместе взятые!).",
        "A deep-space broadband champion: tracking Earth on its 2-axis boom while LRO stares down at the Moon, this 100 Mbps Ka-band dish has returned over 1.5 petabytes — more than every other planetary mission combined!",
        "parabolic_dish", "NASA — LRO Mission Home", "https://lunar.gsfc.nasa.gov/"
      ),
      P(9, "power",
        "Одностороннее 3-секционное солнечное крыло (GaAs)", "Asymmetric Single 3-Panel GaAs Solar Wing",
        "Одностороннее крыло СБ", "Single Solar Wing",
        "Три жёсткие углепластиковые панели с трёхкаскадными фотоэлементами арсенида галлия (GaAs), соединённые золотистыми шарнирами на двухосевом приводе.",
        "Three rigid CFRP panels with triple-junction GaAs cells joined by gold hinge knuckles on a 2-axis solar drive.",
        [["Площадь / Мощность", "10,7 м² · 1 850 Вт"], ["Почему крыло одно?", "Второй борт освобождён для радара Mini-RF!"]],
        [["Area / Power", "10.7 m² · 1,850 W"], ["Why only one wing?", "Keeps opposite side clear for Mini-RF radar!"]],
        "Характерная «однорукая» внешность зонда LRO! Инженеры специально перенесли все солнечные панели на один борт, чтобы противоположный теневой борт всегда смотрел в холодный космос — там свободно разместились радар Mini-RF и радиаторы охлаждения.",
        "LRO's unmistakable asymmetric layout: putting all 10.7 m² of solar cells on one side keeps the opposite anti-Sun flank wide open for the Mini-RF radar panel and deep-space coolers.",
        "solar_wing", "NASA — LRO Spacecraft", "https://lunar.gsfc.nasa.gov/spacecraft.html"
      ),
      P(10, "structure",
        "Корпус в золотой ЭВТИ, радиатор и двигатель торможения", "Gold-MLI Bus, Radiator & Orbit-Insertion Engine",
        "Корпус и двигатель", "Lunar Bus & Engine",
        "Восьмигранный алюминиевый сотовый корпус в золотистой каптоновой термоизоляции (ЭВТИ), верхний белый радиатор, кормовой гидразиновый двигатель торможения, 4 блока микродвигателей (RCS) и белый маячок на мачте.",
        "Octagonal aluminum honeycomb bus in gold Kapton MLI, top radiator deck, aft hydrazine brake engine, 4 corner RCS pods, and zenith beacon.",
        [["Стартовая масса", "1 916 кг (почти половина — топливо!)"], ["Рекорд долголетия", "Запущен на 1 год — работает уже >17 лет!"]],
        [["Launch mass", "1,916 kg (nearly half was fuel!)"], ["Longevity", "Built for 1 year — still active 17+ years later!"]],
        "Удивительно живучий корпус, собранный в Центре NASA Годдарда на один год основной работы, но безупречно исследующий Луну уже более 17 лет! Почти тонну его стартовой массы заняло топливо для торможения у Луны и перехода на сверхнизкую 50-километровую картографическую орбиту.",
        "Built by NASA Goddard for a 1-year primary mission yet still mapping the Moon 17+ years later! Nearly half its launch mass was hydrazine needed to brake into a tight 50 km polar mapping orbit.",
        "chemical_engine", "NASA — LRO Spacecraft", "https://lunar.gsfc.nasa.gov/spacecraft.html"
      )
    ],

    // -------------------------------------------------------------------------
    // 16. QUEQIAO-2 («ЦЮЭЦЯО-2», CNSA) — 8 PARTS
    // -------------------------------------------------------------------------
    queqiao_relay: [
      P(1, "comms",
        "4,2-метровая золотая зонтичная антенна (X-band + VLBI)", "4.2 m Golden Molybdenum-Mesh Umbrella Dish",
        "4,2-м золотой зонтик", "4.2 m Mesh Dish",
        "Невесомая сетка из позолоченной молибденовой проволоки тоньше человеческого волоса, натянутая на 12 раскладных углепластиковых спиц, и медный облучатель на треноге.",
        "Gold-plated molybdenum wire mesh finer than human hair stretched across 12 deployable CFRP umbrella ribs with a central tripod copper feed.",
        [["Диаметр в космосе", "4,2 метра (рекорд дальнего космоса!)"], ["Как складывается?", "Как обычный зонтик под обтекателем"], ["Для кого", "«Чанъэ-4», «Чанъэ-6» и будущие базы"]],
        [["Deployed width", "4.2 meters (deep-space record!)"], ["Stowage", "Furls like an umbrella inside fairing"], ["Serves", "Chang'e-4, Chang'e-6 & South Pole missions"]],
        "Культовый «золотой зонтик» лунной программы Китая («Сорочий мост — 2»). Луна всегда повёрнута к Земле одной стороной, поэтому луноходы на её обратной стороне полностью отрезаны от прямой радиосвязи. Эта гигантская 4,2-метровая сетчатая тарелка (самая крупная за всю историю полётов к другим мирам!) ловит слабые сигналы с обратной стороны Луны и Южного полюса.",
        "The iconic golden umbrella of China's lunar program ('Magpie Bridge 2'). Because the Moon's Far Side never faces Earth, landers like Chang'e-6 rely on this ultra-lightweight 4.2-meter gold-molybdenum mesh reflector — the largest ever deployed in deep space — for every command and video stream.",
        "umbrella_dish", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(2, "comms",
        "Поворотная 0,6-метровая тарелка Ka-связи с Землёй", "0.6 m Gimbaled Ka-Band Earth Dish (100 Mbps)",
        "Канал на Землю", "Earth Ka Downlink",
        "Белое композитное параболическое зеркало диаметром 60 см на боковом двухосевом поворотном подвесе.",
        "60 cm white composite parabolic reflector mounted on a 2-axis side gimbal.",
        [["Скорость на Землю", "до 100 Мбит/с с дистанции 400 000 км"], ["Историческая роль", "Трансляция забора грунта «Чанъэ-6» (2024)"]],
        [["Earth downlink", "up to 100 Mbps across 400,000 km"], ["Milestone", "Relayed Chang'e-6 Far Side sample return"]],
        "Пока большой золотой зонтик сверху смотрит на обратную сторону Луны, эта компактная белая тарелка сбоку непрерывно следит за Землёй — именно через неё в июне 2024 года на Землю передавались видео и команды первой в истории миссии по доставке грунта с обратной стороны Луны («Чанъэ-6»).",
        "While the huge golden umbrella stares down at the lunar Far Side, this nimble 60 cm side dish tracks Earth at up to 100 Mbps — relaying live data from Chang'e-6's historic Far Side sample collection in June 2024.",
        "parabolic_dish", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(3, "science",
        "Экстремальная УФ-камера плазмосферы Земли (EUC)", "Extreme Ultraviolet Camera (EUC)",
        "УФ-камера Земли", "Plasmasphere UV Cam",
        "Оптическая камера с многослойными зеркалами, настроенными на линию свечения ионизированного гелия (30,4 нм) и чёрной блендой.",
        "Multilayer-mirror camera tuned to ionized helium (30.4 nm EUV) with a stray-light baffle.",
        [["Объект съёмки", "Магнитный «пузырь» вокруг всей Земли!"], ["Точка обзора", "С лунной орбиты Земля видна целиком"]],
        [["Target", "Earth's entire glowing plasmasphere!"], ["Vantage point", "Full panoramic Earth view from the Moon"]],
        "«Цюэцяо-2» — не только ретранслятор, но и научная обсерватория! С расстояния 384 000 км эта ультрафиолетовая камера фотографирует гигантское невидимое облако ионизированного гелия вокруг Земли (плазмосферу) целиком в одном кадре, наблюдая, как солнечные бури сжимают магнитный щит нашей планеты.",
        "More than a relay, Queqiao-2 is a heliophysics observatory: from 384,000 km away, EUC photographs Earth's glowing ionized-helium plasmasphere in a single panoramic frame during solar storms.",
        "optical_telescope", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(4, "science",
        "Анализатор нейтральных атомов ANAI", "Array Neutral Atom Imager (ANAI)",
        "Магнитохвост Земли", "Neutral Atom Imager",
        "Коллимированный детектор быстрых нейтральных атомов (4–200 кэВ) в титановом корпусе на боковой стенке.",
        "Collimated Energetic Neutral Atom (4–200 keV) detector housed in titanium on the side deck.",
        [["Что ловит?", "Быстрые атомы, вылетающие из магнитных бурь"], ["Зачем у Луны?", "Свободный обзор снаружи магнитосферы Земли"]],
        [["Detects", "Fast neutral atoms from geomagnetic storms"], ["Why at Moon?", "Clear vantage outside Earth's magnetosphere"]],
        "Регистрирует быстрые электрически нейтральные атомы, вылетающие по прямой из зоны кольцевых токов Земли во время мощных магнитных бурь — на них не действует магнитное поле, поэтому они приносят к Луне чёткую «рентгеновскую» картину бури.",
        "Detects energetic neutral atoms escaping Earth's ring current during solar storms — unaffected by magnetic fields, they carry crisp distant images of invisible space-weather storms straight to lunar orbit.",
        "particle_physics", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(5, "science",
        "Космический радиотелескоп LOVEX / VLBI", "LOVEX Space-VLBI Receiver & Hydrogen Maser",
        "Радиотелескоп 400 тыс. км", "Space VLBI Radio",
        "Криогенный сверхчувствительный радиоприёмник с белым радиатором и сверхточный атомный стандарт частоты, подключённый к 4,2-метровому зонтику!",
        "Cryogenic low-noise RF receiver with white radiator and atomic frequency reference coupled to the 4.2 m dish!",
        [["Виртуальная тарелка", "Диаметром ~400 000 км (Земля + Луна!)"], ["Научная цель", "Изучение далёких квазаров и лунная навигация"]],
        [["Virtual dish size", "~400,000 km baseline (Earth + Moon!)"], ["Science goal", "Imaging distant quasars & deep-space nav"]],
        "Фантастический научный бонус! В свободные часы между сеансами связи с луноходами 4,2-метровая тарелка «Цюэцяо-2» объединяется с радиотелескопами на Земле в единый гигантский интерферометр (РСДБ / VLBI) размером 400 000 километров — в 30 раз больше диаметра нашей планеты!",
        "An extraordinary science bonus: between lunar relay passes, this cryogenic receiver links Queqiao-2's 4.2 m dish with Earth radio telescopes to form a ~400,000 km virtual radio telescope — 30× wider than Earth!",
        "particle_physics", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(6, "comms",
        "Антенны служебного управления (S-диапазон)", "S-Band TT&C Command & Telemetry Antennas",
        "Команды управления", "S-Band TT&C",
        "Медная спиральная и всенаправленные антенны S-диапазона (2,0 / 2,2 ГГц) под корпусом.",
        "Copper helical and omnidirectional S-band (2.0/2.2 GHz) command and ranging antennas.",
        [["Роль", "Команды из Пекина и точный замер орбиты"]],
        [["Role", "Commanding & Doppler orbit tracking"]],
        "Надёжная командно-измерительная линия, связывающая аппарат с китайской сетью дальней космической связи (CDSN) для передачи манёвров и телеметрии состояния бортовых систем.",
        "Dedicated command-and-ranging link connecting Queqiao-2 to China's Deep Space Network for maneuver uplinks and health monitoring.",
        "rf_navigation", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(7, "power",
        "Корпус CAST2000 и 2 трёхсекционных крыла СБ", "CAST2000 Gold-MLI Bus & Twin 3-Panel Solar Wings",
        "Корпус и батареи", "CAST2000 & Solar",
        "Кубический корпус платформы CAST2000 в золотистой каптоновой термоизоляции (ЭВТИ), белые боковые радиаторы, два 3-секционных крыла на элементах GaAs с золотыми шарнирами и белый маячок.",
        "Cubic CAST2000 bus in gold Kapton MLI, white side radiators, twin 3-panel GaAs solar wings with gold inter-panel hinges, and orientation beacon.",
        [["Стартовая масса", "~1 200 кг (запуск 20 марта 2024)"], ["Срок работы", "Не менее 8 лет у Луны"]],
        [["Launch mass", "~1,200 kg (launched March 20, 2024)"], ["Design life", "8+ years in lunar orbit"]],
        "Проверенный кубический корпус Китайской академии космических технологий с двумя симметричными крыльями солнечных батарей, питающий мощные ретрансляторы и криоприёмник даже во время длительных лунных затмений.",
        "Proven CAST spacecraft bus wrapped in gold Kapton MLI with twin symmetrical 3-panel GaAs wings powering relay transponders and science instruments across lunar eclipses.",
        "solar_wing", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
      ),
      P(8, "propulsion",
        "Двигатель коррекции 24-часовой «замороженной» орбиты", "Frozen 24-Hour Lunar Orbit Propulsion Unit",
        "Двигатель орбиты", "Lunar Orbit Engine",
        "Жидкостный маршевый двигатель с титановым колоколообразным соплом снизу и 4 угловых блока микродвигателей ориентации (RCS).",
        "Bi-propellant main engine with titanium bell nozzle plus 4 corner attitude thruster quads (RCS).",
        [["Орбита", "300 × 16 940 км (период ровно 24 часа!)"], ["Связь с Южным полюсом", "Свыше 16 часов из каждых 24 часов!"], ["Уникальность", "«Замороженная» орбита почти не тратит топливо"]],
        [["Orbit", "300 × 16,940 km (24-hour period!)"], ["South Pole link", "> 16 hours out of every 24 hours!"], ["Ballistics", "'Frozen' orbit needs minimal station-keeping"]],
        "Гравитация Луны очень «бугристая» из-за плотных масконов под корой — обычные лунные орбиты быстро деформируются и падают. Этот двигатель вывел «Цюэцяо-2» на хитро рассчитанную «замороженную» 24-часовую эллиптическую орбиту: почти не расходуя топливо, спутник по 16 часов в сутки медленно «висит» высоко над Южным полюсом и обратной стороной Луны!",
        "Because lunar gravity is lumpy (mascons), ordinary orbits destabilize quickly. This engine placed Queqiao-2 into a cleverly tilted 24-hour 'frozen' elliptical orbit that lets it loiter over the South Pole and Far Side for >16 hours daily with minimal fuel.",
        "chemical_engine", "Wikipedia — Queqiao-2", "https://en.wikipedia.org/wiki/Queqiao-2"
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
