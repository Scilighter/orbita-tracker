/**
 * ORBITA — Pin Location, Night-Sky Dome, 7-Day Visible Pass Predictor (3-Factor: Brightness + Night + Cloud Cover)
 *          & Telecom / GNSS Coverage & Latency Analyzer (Buro 1440, Starlink, GLONASS, Arktika-M, GDOP)
 */
(function () {
  "use strict";

  const DEG2RAD = Math.PI / 180.0;
  const RAD2DEG = 180.0 / Math.PI;
  const SPEED_OF_LIGHT_KM_MS = 299.792458; // km per millisecond

  // ===========================================================================
  // 1. BUILT-IN GAZETTEER (Offline Instant Search + Presets incl. Saint Petersburg & Arctic!)
  // ===========================================================================
  const PRESET_PLACES = [
    { name: "Санкт-Петербург", sub: "Россия · СЗФО", lat: 59.9386, lon: 30.3141, featured: true },
    { name: "Москва", sub: "Россия · ЦФО", lat: 55.7558, lon: 37.6173, featured: true },
    { name: "Симферополь", sub: "Крым · 44.9° с.ш.", lat: 44.9521, lon: 34.1024, featured: true },
    { name: "Мурманск", sub: "Заполярье · 68.9° с.ш.", lat: 68.9585, lon: 33.0827, featured: true },
    { name: "Владивосток", sub: "Дальний Восток · 43.1° с.ш.", lat: 43.1155, lon: 131.8855, featured: true },
    { name: "Тикси (Арктика)", sub: "Севморпуть · 71.6° с.ш.", lat: 71.6366, lon: 128.8685, featured: false },
    { name: "Сочи (Красная Поляна)", sub: "Юг России · 43.6° с.ш.", lat: 43.5855, lon: 39.7231, featured: false },
    { name: "Иркутск · Байкал", sub: "Восточная Сибирь", lat: 52.2870, lon: 104.3050, featured: false },
    { name: "Казань", sub: "Поволжье", lat: 55.7961, lon: 49.1064, featured: false },
    { name: "Екатеринбург", sub: "Урал", lat: 56.8389, lon: 60.6057, featured: false },
    { name: "Новосибирск", sub: "Академгородок", lat: 55.0084, lon: 82.9357, featured: false },
    { name: "Нижний Новгород", sub: "Поволжье", lat: 56.3269, lon: 44.0059, featured: false },
    { name: "Самара", sub: "Поволжье", lat: 53.1959, lon: 50.1002, featured: false },
    { name: "Ростов-на-Дону", sub: "ЮФО", lat: 47.2357, lon: 39.7015, featured: false },
    { name: "Краснодар", sub: "ЮФО", lat: 45.0355, lon: 38.9753, featured: false },
    { name: "Воронеж", sub: "ЦФО", lat: 51.6608, lon: 39.2003, featured: false },
    { name: "Пермь", sub: "Урал", lat: 58.0105, lon: 56.2502, featured: false },
    { name: "Челябинск", sub: "Урал", lat: 55.1644, lon: 61.4368, featured: false },
    { name: "Уфа", sub: "Башкортостан", lat: 54.7388, lon: 55.9721, featured: false },
    { name: "Красноярск", sub: "Сибирь", lat: 56.0153, lon: 92.8932, featured: false },
    { name: "Омск", sub: "Сибирь", lat: 54.9885, lon: 73.3242, featured: false },
    { name: "Томск", sub: "Сибирь", lat: 56.4846, lon: 84.9476, featured: false },
    { name: "Хабаровск", sub: "Дальний Восток", lat: 48.4827, lon: 135.0840, featured: false },
    { name: "Петропавловск-Камчатский", sub: "Камчатка", lat: 53.0452, lon: 158.6512, featured: false },
    { name: "Якутск", sub: "Саха (Якутия)", lat: 62.0355, lon: 129.6755, featured: false },
    { name: "Калининград", sub: "Балтика", lat: 54.7104, lon: 20.4522, featured: false },
    { name: "Архангельск", sub: "Русский Север", lat: 64.5399, lon: 40.5152, featured: false },
    { name: "Архыз · САО РАН", sub: "Крупнейший телескоп РФ (БТА)", lat: 43.6468, lon: 41.4407, featured: false },
    { name: "Космодром Байконур", sub: "Площадка Гагарина", lat: 45.9646, lon: 63.3052, featured: false },
    { name: "Космодром Восточный", sub: "Амурская область", lat: 51.8844, lon: 128.3340, featured: false },
    { name: "Земля Франца-Иосифа", sub: "Высокая Арктика · 80.6° с.ш.", lat: 80.6200, lon: 58.0500, featured: false },
    { name: "Минск", sub: "Беларусь", lat: 53.9006, lon: 27.5590, featured: false },
    { name: "Алматы", sub: "Казахстан · Тянь-Шань", lat: 43.2389, lon: 76.8897, featured: false },
    { name: "Ташкент", sub: "Узбекистан", lat: 41.2995, lon: 69.2401, featured: false },
    { name: "Ереван", sub: "Армения · Бюракан", lat: 40.1792, lon: 44.4991, featured: false },
    { name: "Тбилиси", sub: "Грузия", lat: 41.7151, lon: 44.8271, featured: false },
    { name: "Дубай", sub: "ОАЭ", lat: 25.2048, lon: 55.2708, featured: false },
    { name: "Токио", sub: "Япония", lat: 35.6762, lon: 139.6503, featured: false },
    { name: "Париж", sub: "Франция", lat: 48.8566, lon: 2.3522, featured: false },
    { name: "Нью-Йорк", sub: "США", lat: 40.7128, lon: -74.0060, featured: false }
  ];

  // ===========================================================================
  // 2. BRIGHT NAVIGATION STARS & CONSTELLATION LINES (J2000 RA hours, Dec deg, Vmag)
  //    Used to orient yourself in the real night sky ("найди Большую Медведицу / Полярную / Орион")!
  // ===========================================================================
  const BRIGHT_STARS = [
    // 0: Polaris (Полярная звезда) + Ursa Minor
    { id: "polaris", name: "Полярная", ra: 2.530, dec: 89.264, mag: 1.98, color: "#fff6d8", label: true },
    { id: "kochab",  name: "Кохаб",    ra: 14.845, dec: 74.155, mag: 2.08, color: "#ffd8a8", label: false },
    { id: "pherkad", name: "Феркад",   ra: 15.345, dec: 71.834, mag: 3.05, color: "#eef4ff", label: false },

    // Ursa Major — Большая Медведица (Ковш из 7 звёзд!)
    { id: "dubhe",   name: "Дубхе (Ковш)", ra: 11.062, dec: 61.751, mag: 1.79, color: "#ffe2b8", label: true },
    { id: "merak",   name: "Мерак",    ra: 11.031, dec: 56.382, mag: 2.37, color: "#eef5ff", label: false },
    { id: "phecda",  name: "Фекда",    ra: 11.897, dec: 53.695, mag: 2.44, color: "#eef5ff", label: false },
    { id: "megrez",  name: "Мегрез",   ra: 12.257, dec: 57.033, mag: 3.31, color: "#eef5ff", label: false },
    { id: "alioth",  name: "Алиот",    ra: 12.900, dec: 55.960, mag: 1.77, color: "#f4f8ff", label: false },
    { id: "mizar",   name: "Мицар",    ra: 13.399, dec: 54.925, mag: 2.23, color: "#f4f8ff", label: false },
    { id: "alkaid",  name: "Алькаид",  ra: 13.792, dec: 49.313, mag: 1.86, color: "#d6ebff", label: false },

    // Cassiopeia — Кассиопея («W»)
    { id: "caph",    name: "Каф",      ra: 0.153, dec: 59.150, mag: 2.27, color: "#fff8ea", label: false },
    { id: "schedar", name: "Шедар (Кассиопея)", ra: 0.675, dec: 56.537, mag: 2.23, color: "#ffd4a2", label: true },
    { id: "navi",    name: "Нави",     ra: 0.945, dec: 60.717, mag: 2.47, color: "#cfe8ff", label: false },
    { id: "ruchbah", name: "Рукбах",   ra: 1.430, dec: 60.235, mag: 2.68, color: "#eef5ff", label: false },
    { id: "segin",   name: "Сегин",    ra: 1.907, dec: 63.670, mag: 3.37, color: "#d6ebff", label: false },

    // Summer Triangle — Вега, Денеб, Альтаир + Лебедь
    { id: "vega",    name: "Вега",     ra: 18.616, dec: 38.784, mag: 0.03, color: "#d8ecff", label: true },
    { id: "deneb",   name: "Денеб",    ra: 20.690, dec: 45.280, mag: 1.25, color: "#e8f2ff", label: true },
    { id: "sadr",    name: "Садр",     ra: 20.370, dec: 40.257, mag: 2.20, color: "#fff4d8", label: false },
    { id: "albireo", name: "Альбирео", ra: 19.512, dec: 27.960, mag: 3.08, color: "#ffe0b2", label: false },
    { id: "altair",  name: "Альтаир",  ra: 19.846, dec: 8.868,  mag: 0.77, color: "#f4f8ff", label: true },

    // Orion — Орион
    { id: "betelgeuse", name: "Бетельгейзе", ra: 5.919, dec: 7.407,  mag: 0.50, color: "#ffb884", label: true },
    { id: "rigel",   name: "Ригель",   ra: 5.242, dec: -8.202, mag: 0.13, color: "#cfe8ff", label: true },
    { id: "bellatrix", name: "Беллатрикс", ra: 5.419, dec: 6.350, mag: 1.64, color: "#d4ebff", label: false },
    { id: "alnitak", name: "Альнитак", ra: 5.679, dec: -1.943, mag: 1.77, color: "#d0e8ff", label: false },
    { id: "alnilam", name: "Пояс Ориона", ra: 5.603, dec: -1.202, mag: 1.69, color: "#d0e8ff", label: false },
    { id: "mintaka", name: "Минтака",  ra: 5.533, dec: -0.299, mag: 2.23, color: "#d0e8ff", label: false },
    { id: "saiph",   name: "Саиф",     ra: 5.796, dec: -9.670, mag: 2.06, color: "#d4ebff", label: false },

    // Major First-Magnitude Beacons
    { id: "sirius",  name: "Сириус",   ra: 6.752,  dec: -16.716, mag: -1.46, color: "#d8eeff", label: true },
    { id: "capella", name: "Капелла",  ra: 5.278,  dec: 45.998,  mag: 0.08,  color: "#fff0be", label: true },
    { id: "arcturus",name: "Арктур",   ra: 14.261, dec: 19.182,  mag: -0.05, color: "#ffd09a", label: true },
    { id: "aldebaran",name:"Альдебаран",ra: 4.599, dec: 16.509,  mag: 0.85,  color: "#ffc28e", label: true },
    { id: "procyon", name: "Процион",  ra: 7.655,  dec: 5.225,   mag: 0.34,  color: "#fff8e6", label: true },
    { id: "pollux",  name: "Поллукс",  ra: 7.755,  dec: 28.026,  mag: 1.14,  color: "#ffdba8", label: true },
    { id: "castor",  name: "Кастор",   ra: 7.577,  dec: 31.888,  mag: 1.58,  color: "#eef6ff", label: false },
    { id: "regulus", name: "Регул",    ra: 10.140, dec: 11.967,  mag: 1.35,  color: "#dceeff", label: true },
    { id: "spica",   name: "Спика",    ra: 13.420, dec: -11.161, mag: 0.97,  color: "#d0e8ff", label: true },
    { id: "antares", name: "Антарес",  ra: 16.490, dec: -26.432, mag: 1.06,  color: "#ffb080", label: true },
    { id: "mirfak",  name: "Мирфак",   ra: 3.405,  dec: 49.861,  mag: 1.79,  color: "#fff4d4", label: false }
  ];

  // Precompute ECI unit vectors for all stars once
  const STAR_MAP = {};
  for (const s of BRIGHT_STARS) {
    const raRad = s.ra * 15.0 * DEG2RAD;
    const decRad = s.dec * DEG2RAD;
    s.vec = [
      Math.cos(decRad) * Math.cos(raRad),
      Math.sin(decRad),
      -Math.cos(decRad) * Math.sin(raRad)
    ];
    STAR_MAP[s.id] = s;
  }

  const CONSTELLATION_LINES = [
    // Большая Медведица (Ковш)
    ["dubhe", "merak"], ["merak", "phecda"], ["phecda", "megrez"], ["megrez", "dubhe"],
    ["megrez", "alioth"], ["alioth", "mizar"], ["mizar", "alkaid"],
    // Малая Медведица
    ["polaris", "kochab"], ["kochab", "pherkad"],
    // Кассиопея (W)
    ["caph", "schedar"], ["schedar", "navi"], ["navi", "ruchbah"], ["ruchbah", "segin"],
    // Летний треугольник и крест Лебедя
    ["vega", "deneb"], ["deneb", "altair"], ["altair", "vega"],
    ["deneb", "sadr"], ["sadr", "albireo"],
    // Орион
    ["betelgeuse", "bellatrix"], ["bellatrix", "mintaka"], ["mintaka", "alnilam"],
    ["alnilam", "alnitak"], ["alnitak", "betelgeuse"],
    ["mintaka", "rigel"], ["alnitak", "saiph"], ["rigel", "saiph"],
    // Близнецы
    ["castor", "pollux"]
  ];

  const CONSTELLATION_LABELS = [
    { name: "БОЛЬШАЯ МЕДВЕДИЦА", stars: ["dubhe", "merak", "phecda", "megrez", "alioth", "mizar"] },
    { name: "МАЛАЯ МЕДВЕДИЦА",   stars: ["polaris", "kochab", "pherkad"] },
    { name: "КАССИОПЕЯ",         stars: ["caph", "schedar", "navi", "ruchbah", "segin"] },
    { name: "ЛЕБЕДЬ",            stars: ["deneb", "sadr", "albireo"] },
    { name: "ОРИОН",             stars: ["betelgeuse", "bellatrix", "alnilam", "rigel", "saiph"] },
    { name: "БЛИЗНЕЦЫ",          stars: ["castor", "pollux"] }
  ];

  // ===========================================================================
  // 3. TOPOCENTRIC HORIZON FRAME & COMPASS HELPERS
  // ===========================================================================
  function buildObserverFrame(latDeg, lonDeg, jd, spinRadOverride = null) {
    const spin = spinRadOverride !== null ? spinRadOverride : window.OrbitalMath.gmstFromJd(jd);
    const lat = latDeg * DEG2RAD;
    const lonEci = lonDeg * DEG2RAD + spin;
    const clat = Math.cos(lat), slat = Math.sin(lat);
    const clon = Math.cos(lonEci), slon = Math.sin(lonEci);

    return {
      latDeg,
      lonDeg,
      up:    [clat * clon, slat, -clat * slon],
      east:  [-slon, 0.0, -clon],
      north: [-slat * clon, clat, slat * slon]
    };
  }

  function satToAzEl(frame, sx, sy, sz, bodyRadiusKm = null) {
    const dx = sx - frame.up[0];
    const dy = sy - frame.up[1];
    const dz = sz - frame.up[2];
    const distUnits = Math.hypot(dx, dy, dz) || 1e-6;
    const inv = 1.0 / distUnits;
    const ux = dx * inv, uy = dy * inv, uz = dz * inv;

    const uE = ux * frame.east[0]  + uy * frame.east[1]  + uz * frame.east[2];
    const uN = ux * frame.north[0] + uy * frame.north[1] + uz * frame.north[2];
    const uZ = ux * frame.up[0]    + uy * frame.up[1]    + uz * frame.up[2];

    const elDeg = Math.asin(Math.max(-1.0, Math.min(1.0, uZ))) * RAD2DEG;
    const azDeg = ((Math.atan2(uE, uN) * RAD2DEG) % 360.0 + 360.0) % 360.0;
    const slantKm = distUnits * (bodyRadiusKm || window.OrbitalMath.R_EARTH_KM);
    return { azDeg, elDeg, slantKm, distUnits };
  }

  function unitVecToAzEl(frame, vx, vy, vz) {
    const uE = vx * frame.east[0]  + vy * frame.east[1]  + vz * frame.east[2];
    const uN = vx * frame.north[0] + vy * frame.north[1] + vz * frame.north[2];
    const uZ = vx * frame.up[0]    + vy * frame.up[1]    + vz * frame.up[2];
    const elDeg = Math.asin(Math.max(-1.0, Math.min(1.0, uZ))) * RAD2DEG;
    const azDeg = ((Math.atan2(uE, uN) * RAD2DEG) % 360.0 + 360.0) % 360.0;
    return { azDeg, elDeg };
  }

  /** Conical umbra shadow test (accounts for finite 0.2666° solar angular radius + 18 km Earth atmospheric absorption) */
  const TAN_SUN_ANGULAR_RADIUS = 695700.0 / 149597870.7; // 0.00465047 rad

  function isSatSunlit(sx, sy, sz, sunDir, isAirlessBody = false) {
    const proj = sx * sunDir[0] + sy * sunDir[1] + sz * sunDir[2];
    if (proj >= 0.0) return true;
    const rx = sx - sunDir[0] * proj;
    const ry = sy - sunDir[1] * proj;
    const rz = sz - sunDir[2] * proj;
    const depthBehind = -proj; // in body radii
    const limbR = isAirlessBody ? 1.0 : (1.0 + 18.0 / 6378.137);
    const umbraR = Math.max(0.0, limbR - depthBehind * TAN_SUN_ANGULAR_RADIUS);
    return (rx * rx + ry * ry + rz * rz) > umbraR * umbraR;
  }

  /** Compute solar phase angle phi (rad, 0 = full illumination, pi = backlit) between Sat->Sun and Sat->Observer */
  function computeSolarPhaseRad(frameUp, sx, sy, sz, sunDir) {
    const ox = frameUp[0] - sx, oy = frameUp[1] - sy, oz = frameUp[2] - sz;
    const oLen = Math.hypot(ox, oy, oz) || 1.0;
    const cosPhi = (ox * sunDir[0] + oy * sunDir[1] + oz * sunDir[2]) / oLen;
    return Math.acos(Math.max(-1.0, Math.min(1.0, cosPhi)));
  }

  function azimuthToCompassRu(azDeg) {
    const isEn = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const dirs = isEn
      ? ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
      : ["С", "ССВ", "СВ", "ВСВ", "В", "ВЮВ", "ЮВ", "ЮЮВ", "Ю", "ЮЮЗ", "ЮЗ", "ЗЮЗ", "З", "ЗСЗ", "СЗ", "ССЗ"];
    return dirs[Math.round(((azDeg % 360) + 360) % 360 / 22.5) % 16];
  }

  function roleHumanLabel(sys, i) {
    const isEn = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const g = sys.groupKeys[i];
    const m = sys.modelKeys[i];
    if (isEn) {
      if (sys.norad[i] === 25544) return "Crewed Orbital Space Station (~420–450 t)";
      if (g === "stations") return "Orbital Space Station";
      if (g === "buro1440") return "LEO Broadband 5G NTN · Buro 1440";
      if (g === "starlink") return "LEO Broadband · SpaceX Starlink";
      if (g === "oneweb") return "Polar Broadband · Eutelsat OneWeb";
      if (g === "gnss") return sys.countries[i] === "RU" ? "GLONASS Navigation" : "GNSS Navigation Satellite";
      if (m === "telescope") return "Space Telescope / Optical EO";
      if (g === "russia_gov") return sys.orbitClass[i] === 3 ? "Highly Elliptical Weather (Arktika-M / HEO)" : "Russian EO / Comms / Weather";
      if (sys.orbitClass[i] === 2) return "Geostationary Comms Satellite (35,786 km)";
      return "Communications / Earth Observation Satellite";
    }
    if (sys.norad[i] === 25544) return "Пилотируемая орбитальная станция (~420–450 т)";
    if (g === "stations") return "Орбитальная станция";
    if (g === "buro1440") return "Низкоорбитальный ШПД 5G NTN · Бюро 1440";
    if (g === "starlink") return "Низкоорбитальный интернет Starlink";
    if (g === "oneweb") return "Полярная связь Eutelsat OneWeb";
    if (g === "gnss") return sys.countries[i] === "RU" ? "Навигация ГЛОНАСС" : "Навигационный спутник GNSS";
    if (m === "telescope") return "Космический телескоп / оптика ДЗЗ";
    if (g === "russia_gov") return sys.orbitClass[i] === 3 ? "Высокоэллиптический КА («Арктика-М» / ВЭО)" : "Российский КА ДЗЗ / связи / метео";
    if (sys.orbitClass[i] === 2) return "Геостационарный спутник связи (35 786 км)";
    return "Космический аппарат связи / ДЗЗ";
  }

  /** Estimate apparent visual magnitude using Lambertian diffuse-sphere phase function (Heavens-Above / Molczan)
   *  and Kasten & Young (1989) atmospheric airmass extinction.
   *  stdMag1000 is calibrated at 1,000 km range & 90° quadrature phase angle (phi = pi/2).
   */
  function estimateVisualMag(sys, idx, slantKm, elDeg, phaseRad = Math.PI * 0.5) {
    const nid = sys.norad[idx];
    const mdl = sys.modelKeys[idx];
    const grp = sys.groupKeys[idx];
    let stdMag1000 = 5.0;
    let physSizeM = 4.5;
    if (nid === 25544) { stdMag1000 = -1.3; physSizeM = 109.0; }
    else if (grp === "stations") { stdMag1000 = -0.2; physSizeM = 55.0; }
    else if (nid === 20580 || mdl === "telescope") { stdMag1000 = 2.0; physSizeM = 13.2; }
    else if (grp === "russia_gov") { stdMag1000 = 2.8; physSizeM = 10.5; }
    else if (grp === "buro1440") { stdMag1000 = 3.5; physSizeM = 7.5; }
    else if (grp === "starlink") { stdMag1000 = 4.5; physSizeM = 8.0; }
    else if (grp === "oneweb") { stdMag1000 = 5.2; physSizeM = 5.2; }
    else if (sys.orbitClass[idx] >= 1) { stdMag1000 = 7.5; physSizeM = 18.0; }

    // 1. Inverse-square distance modulus relative to 1,000 km
    const distTerm = 5.0 * Math.log10(Math.max(180.0, slantKm) / 1000.0);

    // 2. Lambertian diffuse sphere phase function normalized to quadrature (phi = 90 deg -> 0.0 mag)
    const phi = Math.max(0.0, Math.min(Math.PI, phaseRad));
    const lambertPiPhi = Math.sin(phi) + (Math.PI - phi) * Math.cos(phi); // = 1.0 at phi = pi/2, = pi at phi = 0
    const phaseTerm = -2.5 * Math.log10(Math.max(0.015, lambertPiPhi));

    // 3. Kasten & Young (1989) atmospheric airmass extinction (k_V = 0.18 mag/airmass; 0 on airless Moon)
    let ext = 0.0;
    if (sys.bodyId !== "moon") {
      const h = Math.max(0.5, elDeg);
      const airmass = 1.0 / (Math.sin(h * DEG2RAD) + 0.50572 * Math.pow(h + 6.07995, -1.6364));
      ext = 0.18 * Math.max(0.0, airmass - 1.0);
    }

    const mag = stdMag1000 + distTerm + phaseTerm + ext;
    const angArcSec = (physSizeM / (Math.max(180.0, slantKm) * 1000.0)) * 206265.0;
    return { mag, angArcSec, physSizeM };
  }

  /** Human-friendly description of how the satellite actually looks in the night sky (color & steady vs blinking!) */
  function describeVisualAppearance(sys, idx, mag, sunlit) {
    const isEn = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const nid = sys.norad[idx];
    const grp = sys.groupKeys[idx];
    const mdl = sys.modelKeys[idx];

    let colorHex = "#d8e8ff";
    let shortLabel = isEn ? "Cool-white, faint" : "Холодно-белый, слабый блеск";
    let hint = isEn
      ? "Cool-white dot; tumbling bodies may pulse gently"
      : "Холодно-белая точка; при вращении корпуса возможно ритмичное подмигивание";

    if (nid === 25544) {
      colorHex = "#ffe680";
      shortLabel = isEn ? "Bright warm-gold, steady (non-blinking)" : "Яркий тёпло-золотистый, ровный (не мигает)";
      hint = isEn
        ? "Very bright warm-golden 'star', glides steadily without blinking"
        : "Очень яркая тёпло-золотистая «звезда», летит ровно и НЕ мигает";
    } else if (grp === "stations") {
      colorHex = "#fff2c2";
      shortLabel = isEn ? "Bright creamy-white, steady" : "Яркий кремово-белый, ровный";
      hint = isEn
        ? "Bright creamy-white dot moving smoothly without blinking"
        : "Яркая кремово-белая точка, движется плавно без мигания";
    } else if (grp === "buro1440") {
      colorHex = "#9eeeff";
      shortLabel = isEn ? "White-cyan, occasional golden glints" : "Бело-голубой, возможны золотистые блики";
      hint = isEn
        ? "Steady white-cyan light with occasional brief golden MLI glints"
        : "Ровный бело-голубой огонёк, возможны короткие золотистые блики от обшивки";
    } else if (nid === 20580 || mdl === "telescope") {
      colorHex = "#e6f2ff";
      shortLabel = isEn ? "Silvery-white, slow flares" : "Серебристо-белый, плавные вспышки";
      hint = isEn
        ? "Silvery-white star with occasional slow solar-panel flares"
        : "Серебристо-белая звезда, возможны плавные вспышки от солнечных панелей";
    } else if (grp === "russia_gov") {
      colorHex = "#ffd8a8";
      shortLabel = isEn ? "Warm white-yellow, smooth" : "Тёплый бело-жёлтый, плавный свет";
      hint = isEn
        ? "Warm white-yellow glow; larger EO spacecraft show slow brightness swells"
        : "Тёплый бело-жёлтый свет, у крупных КА ДЗЗ бывают плавные переливы яркости";
    } else if (grp === "starlink") {
      colorHex = "#cfe4ff";
      shortLabel = isEn ? "Dim cool-white, steady" : "Неяркий холодно-белый, ровный";
      hint = isEn
        ? "Faint cool-white dot moving smoothly without blinking"
        : "Неяркая холодно-белая точка, летит ровно без мигания";
    } else if (mag <= 2.5) {
      colorHex = "#fff4d2";
      shortLabel = isEn ? "Bright white-gold, steady" : "Яркий бело-золотистый, ровный";
      hint = isEn
        ? "Bright white-gold point, visible even from cities"
        : "Яркая бело-золотистая точка, заметна даже в городе";
    }

    if (!sunlit) {
      hint += isEn ? " (currently in Earth's shadow)" : " (сейчас в тени Земли — не светится)";
    }
    return { colorHex, shortLabel, hint };
  }

  // ===========================================================================
  // 4. ADDRESS / CITY GEOCODER (Instant Offline + OpenStreetMap Nominatim Online)
  // ===========================================================================
  async function searchPlaces(query) {
    const isEn = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const i18n = window.OrbitaI18n;
    const fmtPlace = (p) => ({
      ...p,
      name: isEn && i18n ? i18n.cityLabel(p.name) : p.name,
      sub: isEn && i18n ? i18n.citySub(p.sub) : p.sub
    });
    const q = (query || "").trim();
    if (!q) return PRESET_PLACES.slice(0, 8).map(fmtPlace);

    // Check raw coordinates like "59.93, 30.31"
    const coordMatch = q.match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/);
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1].replace(",", "."));
      const lon = parseFloat(coordMatch[2].replace(",", "."));
      if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        return [{
          name: isEn ? `Coordinates ${lat.toFixed(3)}°, ${lon.toFixed(3)}°` : `Координаты ${lat.toFixed(3)}°, ${lon.toFixed(3)}°`,
          sub: isEn ? "Exact coordinates" : "Точная геопозиция",
          lat,
          lon
        }];
      }
    }

    const qLow = q.toLowerCase();
    const localHits = PRESET_PLACES.filter((p) => {
      const enName = i18n ? i18n.cityLabel(p.name).toLowerCase() : "";
      const enSub = i18n ? i18n.citySub(p.sub).toLowerCase() : "";
      return p.name.toLowerCase().includes(qLow) || p.sub.toLowerCase().includes(qLow) || enName.includes(qLow) || enSub.includes(qLow);
    }).slice(0, 6).map(fmtPlace);

    // Try OpenStreetMap Nominatim for arbitrary street addresses / towns when online
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3800);
      const langParam = isEn ? "en" : "ru";
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=${langParam}&q=${encodeURIComponent(q)}`;
      const resp = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (resp.ok) {
        const arr = await resp.json();
        for (const item of arr) {
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          const parts = (item.display_name || "").split(",").map((s) => s.trim());
          const title = parts.slice(0, 2).join(", ") || q;
          const sub = parts.slice(2, 5).join(", ") || "OpenStreetMap";
          if (!localHits.some((h) => Math.hypot(h.lat - lat, h.lon - lon) < 0.08)) {
            localHits.push({ name: title, sub, lat, lon });
          }
        }
      }
    } catch (_) {
      // Offline fallback works seamlessly using localHits
    }
    return localHits.slice(0, 8);
  }

  function nearestOfflinePlaceLabel(lat, lon) {
    const isEn = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const i18n = window.OrbitaI18n;
    let best = null;
    let bestKm = 1e9;
    for (const p of PRESET_PLACES) {
      const dLat = (p.lat - lat) * 111.0;
      const dLon = (p.lon - lon) * 111.0 * Math.cos(lat * DEG2RAD);
      const km = Math.hypot(dLat, dLon);
      if (km < bestKm) {
        bestKm = km;
        best = p;
      }
    }
    if (best && bestKm < 45) return isEn && i18n ? i18n.cityLabel(best.name) : best.name;
    if (best && bestKm < 260) {
      const bName = isEn && i18n ? i18n.cityLabel(best.name) : best.name;
      return isEn ? `near ${bName} (~${Math.round(bestKm)} km)` : `близ г. ${bName} (~${Math.round(bestKm)} км)`;
    }
    if (isEn) {
      const ns = lat >= 0 ? `${lat.toFixed(2)}° N` : `${(-lat).toFixed(2)}° S`;
      const ew = lon >= 0 ? `${lon.toFixed(2)}° E` : `${(-lon).toFixed(2)}° W`;
      return `Point ${ns}, ${ew}`;
    }
    const ns = lat >= 0 ? `${lat.toFixed(2)}° с.ш.` : `${(-lat).toFixed(2)}° ю.ш.`;
    const ew = lon >= 0 ? `${lon.toFixed(2)}° в.д.` : `${(-lon).toFixed(2)}° з.д.`;
    return `Точка ${ns}, ${ew}`;
  }

  async function reverseGeocodeLabel(lat, lon) {
    const isEn = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const fallback = nearestOfflinePlaceLabel(lat, lon);
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2800);
      const langParam = isEn ? "en" : "ru";
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=${langParam}&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
      const resp = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (resp.ok) {
        const data = await resp.json();
        const a = data.address || {};
        const city = a.city || a.town || a.village || a.municipality || a.state || data.name;
        const country = a.country || "";
        if (city) return country ? `${city}, ${country}` : city;
      }
    } catch (_) {}
    return fallback;
  }

  // ===========================================================================
  // 5. MULTI-SOURCE VERIFIED ASTRONOMICAL CLOUD & PRECIPITATION SERVICE (7-Day Hourly!)
  //    Cross-checks 4 independent meteorological models/sources in parallel:
  //      1) ECMWF IFS (European Centre for Medium-Range Weather Forecasts)
  //      2) DWD ICON (German Weather Service)
  //      3) NOAA GFS (US National Weather Service)
  //      4) MET Norway / Yr.no (Norwegian Meteorological Institute)
  //    Computes a conservative multi-source consensus so overcast skies are never misreported as clear!
  // ===========================================================================
  class WeatherCloudService {
    constructor() {
      this.cache = new Map();
    }

    getYandexRadarUrl(lat, lon) {
      return `https://yandex.ru/pogoda/maps/nowcast?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&via=mmapwb`;
    }

    _calcAstroBlock(cAll, cLow, cMid, cHi, pr) {
      const a = Number.isFinite(cAll) ? cAll : 50;
      const l = Number.isFinite(cLow) ? cLow : a;
      const m = Number.isFinite(cMid) ? cMid : a;
      const h = Number.isFinite(cHi)  ? cHi  : 0;
      const p = Number.isFinite(pr)   ? pr   : 0;
      return Math.min(100, Math.max(l * 1.0, m * 0.85, a * 0.80, h * 0.30) + p * 0.30);
    }

    async _fetchJson(url, timeoutMs = 6000) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const resp = await fetch(url, { signal: ctrl.signal });
        clearTimeout(timer);
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return await resp.json();
      } catch (err) {
        clearTimeout(timer);
        throw err;
      }
    }

    async fetch7DayHourly(lat, lon) {
      const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
      const cached = this.cache.get(key);
      if (cached && Date.now() - cached.fetchedAt < 20 * 60 * 1000) {
        return cached;
      }

      const latStr = lat.toFixed(4);
      const lonStr = lon.toFixed(4);
      const ensembleUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${latStr}&longitude=${lonStr}` +
        `&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability,precipitation,temperature_2m` +
        `&models=ecmwf_ifs025,icon_seamless,gfs_seamless` +
        `&forecast_days=7&timezone=UTC`;
      const metNoUrl =
        `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latStr}&lon=${lonStr}`;

      const [omRes, metRes] = await Promise.allSettled([
        this._fetchJson(ensembleUrl, 6500),
        this._fetchJson(metNoUrl, 5500)
      ]);

      let omJson = omRes.status === "fulfilled" ? omRes.value : null;
      // Fallback to single best_match Open-Meteo if multi-model failed
      if (!omJson || !omJson.hourly || !omJson.hourly.time || !omJson.hourly.time.length) {
        try {
          const fallbackUrl =
            `https://api.open-meteo.com/v1/forecast?latitude=${latStr}&longitude=${lonStr}` +
            `&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability,precipitation,temperature_2m` +
            `&forecast_days=7&timezone=UTC`;
          omJson = await this._fetchJson(fallbackUrl, 5500);
        } catch (_) {
          omJson = null;
        }
      }

      const metJson = metRes.status === "fulfilled" ? metRes.value : null;

      // Build MET Norway lookup map by UTC hour timestamp
      const metMap = new Map();
      if (metJson && metJson.properties && Array.isArray(metJson.properties.timeseries)) {
        for (const entry of metJson.properties.timeseries) {
          const ts = Date.parse(entry.time);
          if (!Number.isFinite(ts)) continue;
          const hourKey = Math.round(ts / 3600000);
          const inst = entry.data?.instant?.details || {};
          const next1 = entry.data?.next_1_hours?.details || entry.data?.next_6_hours?.details || {};
          const cAll = inst.cloud_area_fraction;
          const precipMm = next1.precipitation_amount ?? 0;
          const prPct = precipMm > 0.4 ? 75 : (precipMm > 0.05 ? 40 : 0);
          if (Number.isFinite(cAll)) {
            metMap.set(hourKey, {
              eff: this._calcAstroBlock(cAll, inst.cloud_area_fraction_low, inst.cloud_area_fraction_medium, inst.cloud_area_fraction_high, prPct),
              raw: cAll,
              low: Number.isFinite(inst.cloud_area_fraction_low) ? inst.cloud_area_fraction_low : cAll,
              precip: prPct,
              temp: Number.isFinite(inst.air_temperature) ? inst.air_temperature : null
            });
          }
        }
      }

      // If Open-Meteo is unavailable, try building record solely from MET Norway
      const h = omJson && omJson.hourly ? omJson.hourly : null;
      if ((!h || !h.time || !h.time.length) && metMap.size === 0) {
        return {
          online: false,
          fetchedAt: Date.now(),
          getAtMs() { return null; }
        };
      }

      const startMs = (h && h.time && h.time.length)
        ? Date.parse(h.time[0] + "Z")
        : Math.min(...metMap.keys()) * 3600000;
      const count = (h && h.time && h.time.length) ? h.time.length : 168;

      const effCloud = new Float32Array(count);
      const rawCloud = new Float32Array(count);
      const lowCloud = new Float32Array(count);
      const precipProb = new Float32Array(count);
      const tempC = new Float32Array(count);
      const spreadArr = new Float32Array(count);
      const sourceBreakdown = new Array(count);

      const omModels = [
        { key: "ecmwf_ifs025",  label: "ECMWF" },
        { key: "icon_seamless", label: "ICON" },
        { key: "gfs_seamless",  label: "GFS" }
      ];

      for (let i = 0; i < count; i++) {
        const hourSamples = [];
        const rawSamples = [];
        const lowSamples = [];
        const prSamples = [];
        const tempSamples = [];

        if (h) {
          let foundMulti = false;
          for (const m of omModels) {
            const cAllArr = h[`cloud_cover_${m.key}`];
            if (!cAllArr) continue;
            foundMulti = true;
            const cAll = cAllArr[i];
            if (cAll === null || cAll === undefined || !Number.isFinite(cAll)) continue;
            const cLow = h[`cloud_cover_low_${m.key}`]?.[i];
            const cMid = h[`cloud_cover_mid_${m.key}`]?.[i];
            const cHi  = h[`cloud_cover_high_${m.key}`]?.[i];
            const prP  = h[`precipitation_probability_${m.key}`]?.[i];
            const prMm = h[`precipitation_${m.key}`]?.[i];
            const pr   = Number.isFinite(prP) ? prP : (Number.isFinite(prMm) && prMm > 0.1 ? 65 : 0);
            const tVal = h[`temperature_2m_${m.key}`]?.[i];
            const effM = this._calcAstroBlock(cAll, cLow, cMid, cHi, pr);
            hourSamples.push({ name: m.label, eff: Math.round(effM) });
            rawSamples.push(cAll);
            lowSamples.push(Number.isFinite(cLow) ? cLow : cAll);
            prSamples.push(pr);
            if (Number.isFinite(tVal)) tempSamples.push(tVal);
          }

          if (!foundMulti && h.cloud_cover) {
            const cAll = h.cloud_cover[i];
            if (Number.isFinite(cAll)) {
              const cLow = h.cloud_cover_low?.[i];
              const cMid = h.cloud_cover_mid?.[i];
              const cHi  = h.cloud_cover_high?.[i];
              const pr   = h.precipitation_probability?.[i] ?? 0;
              const tVal = h.temperature_2m?.[i];
              const effM = this._calcAstroBlock(cAll, cLow, cMid, cHi, pr);
              hourSamples.push({ name: "Open-Meteo", eff: Math.round(effM) });
              rawSamples.push(cAll);
              lowSamples.push(Number.isFinite(cLow) ? cLow : cAll);
              prSamples.push(pr);
              if (Number.isFinite(tVal)) tempSamples.push(tVal);
            }
          }
        }

        const hourKey = Math.round((startMs + i * 3600000) / 3600000);
        const met = metMap.get(hourKey);
        if (met) {
          hourSamples.push({ name: "MET.no", eff: Math.round(met.eff) });
          rawSamples.push(met.raw);
          lowSamples.push(met.low);
          prSamples.push(met.precip);
          if (met.temp !== null) tempSamples.push(met.temp);
        }

        if (hourSamples.length === 0) {
          effCloud[i] = 50;
          rawCloud[i] = 50;
          lowCloud[i] = 50;
          precipProb[i] = 0;
          tempC[i] = 0;
          spreadArr[i] = 0;
          sourceBreakdown[i] = [];
          continue;
        }

        // Conservative multi-source consensus (median + upper-quartile blend so real overcast is never missed)
        const effSorted = hourSamples.map((s) => s.eff).sort((a, b) => a - b);
        const n = effSorted.length;
        const minV = effSorted[0];
        const maxV = effSorted[n - 1];
        const spread = maxV - minV;
        const med = n % 2 === 1
          ? effSorted[(n - 1) >> 1]
          : 0.5 * (effSorted[(n >> 1) - 1] + effSorted[n >> 1]);
        const p75 = effSorted[Math.min(n - 1, Math.ceil(n * 0.75) - 1)];
        const consensusEff = spread > 28
          ? (0.40 * med + 0.60 * p75)
          : (0.60 * med + 0.40 * p75);

        const avg = (arr) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
        effCloud[i] = Math.min(100, Math.max(0, consensusEff));
        rawCloud[i] = avg(rawSamples);
        lowCloud[i] = Math.max(avg(lowSamples), lowSamples.sort((a, b) => a - b)[Math.min(lowSamples.length - 1, Math.ceil(lowSamples.length * 0.75) - 1)]);
        precipProb[i] = Math.max(...prSamples);
        tempC[i] = tempSamples.length ? avg(tempSamples) : 0;
        spreadArr[i] = spread;
        sourceBreakdown[i] = hourSamples;
      }

      const record = {
        online: true,
        fetchedAt: Date.now(),
        startMs,
        count,
        effCloud,
        rawCloud,
        lowCloud,
        precipProb,
        tempC,
        getAtMs(ms) {
          const idx = Math.round((ms - startMs) / 3600000);
          if (idx < 0 || idx >= count) return null;
          const srcs = sourceBreakdown[idx] || [];
          const spr = Math.round(spreadArr[idx]);
          return {
            eff: Math.round(effCloud[idx]),
            raw: Math.round(rawCloud[idx]),
            low: Math.round(lowCloud[idx]),
            precip: Math.round(precipProb[idx]),
            temp: Math.round(tempC[idx]),
            spread: spr,
            divergent: srcs.length >= 2 && spr > 28,
            sources: srcs
          };
        }
      };
      this.cache.set(key, record);
      return record;
    }
  }

  /** Find upcoming dark-sky clear-weather windows over 7 days (lifesaver for Saint Petersburg grey skies!) */
  function findClearNightWindows(latDeg, lonDeg, weather, nowMs) {
    if (!weather || !weather.online) return [];
    const windows = [];
    let curWin = null;

    for (let h = 0; h < weather.count; h++) {
      const ms = weather.startMs + h * 3600000;
      if (ms < nowMs - 1800000) continue;
      const jd = window.OrbitalMath.msToJulianDate(ms);
      const frame = buildObserverFrame(latDeg, lonDeg, jd);
      const sunDir = window.OrbitalMath.sunDirectionFromJd(jd);
      const sunEl = unitVecToAzEl(frame, sunDir[0], sunDir[1], sunDir[2]).elDeg;
      const w = weather.getAtMs(ms);
      const isDark = sunEl < -9.0;
      const isClearish = w && w.eff <= 42 && w.precip <= 25;

      if (isDark && isClearish) {
        if (!curWin) {
          curWin = { startMs: ms, endMs: ms + 3600000, minCloud: w.eff };
        } else {
          curWin.endMs = ms + 3600000;
          curWin.minCloud = Math.min(curWin.minCloud, w.eff);
        }
      } else if (curWin) {
        windows.push(curWin);
        curWin = null;
      }
    }
    if (curWin) windows.push(curWin);
    return windows.slice(0, 5);
  }

  // ===========================================================================
  // 6. ORBITAL PASSABILITY FILTER ("рисуются только пролетающие там когда-либо спутники")
  // ===========================================================================
  function canSatelliteEverPassOver(sys, i, latDeg, lonDeg, minElDeg = 8.0) {
    const absLat = Math.abs(latDeg);
    if (sys.orbitClass[i] === 2) {
      // Geostationary satellite hovers at fixed longitude — check actual elevation from pin!
      const px = sys.positions[i * 3], py = sys.positions[i * 3 + 1], pz = sys.positions[i * 3 + 2];
      if (px === 0 && py === 0 && pz === 0) return absLat < 76.0;
      const jdNow = window.OrbitalMath.msToJulianDate(Date.now());
      const frame = buildObserverFrame(latDeg, lonDeg, jdNow);
      return satToAzEl(frame, px, py, pz).elDeg >= minElDeg;
    }

    // Max ground-track latitude = min(incDeg, 180 - incDeg)
    const incDeg = sys.inc[i] * RAD2DEG;
    const maxTrackLat = incDeg <= 90.0 ? incDeg : (180.0 - incDeg);
    const rApogeeUnits = 1.0 + Math.max(200.0, sys.apogeeKm[i]) / window.OrbitalMath.R_EARTH_KM;
    const elRad = minElDeg * DEG2RAD;
    // Exact central Earth angle of visibility cone above minElDeg
    const ratio = Math.min(1.0, Math.cos(elRad) / rApogeeUnits);
    const centralAngleDeg = Math.max(0.0, (Math.acos(ratio) - elRad) * RAD2DEG);
    return absLat <= maxTrackLat + centralAngleDeg * 0.85;
  }

  // ===========================================================================
  // 7. LIVE OVERHEAD SCANNER ("Что прямо сейчас летит высоко надо мной?")
  //    Cuts off the low urban horizon band (<25°) blocked by buildings, trees & light pollution!
  // ===========================================================================
  function scanOverheadNow(sys, latDeg, lonDeg, jd, trackedSatIdx = -1) {
    const isMoon = sys.bodyId === "moon";
    const bodyR = sys.bodyRadiusKm || window.OrbitalMath.R_EARTH_KM;
    const spinRad = sys.getBodyRotationRad ? sys.getBodyRotationRad(jd) : window.OrbitalMath.gmstFromJd(jd);
    const frame = buildObserverFrame(latDeg, lonDeg, jd, spinRad);
    const sunDir = window.OrbitalMath.sunDirectionFromJd(jd);
    const sunAzEl = unitVecToAzEl(frame, sunDir[0], sunDir[1], sunDir[2]);
    // On the airless Moon, the sky is always pitch-black with stars visible even in lunar daylight!
    const isObserverDark = isMoon ? true : (sunAzEl.elDeg < -8.0);

    const pos = sys.positions;
    const above = [];
    let trackedSat = null;

    for (let i = 0; i < sys.count; i++) {
      const p3 = i * 3;
      const sx = pos[p3], sy = pos[p3 + 1], sz = pos[p3 + 2];
      if (sx * frame.up[0] + sy * frame.up[1] + sz * frame.up[2] <= 1.001) continue;

      const ae = satToAzEl(frame, sx, sy, sz, bodyR);
      const isTracked = i === trackedSatIdx;
      const minPracticalEl = isMoon ? 5.0 : (sys.norad[i] === 25544 ? 15.0 : 25.0);
      if (ae.elDeg < minPracticalEl && !(isTracked && ae.elDeg > 0.0)) continue;

      const sunlit = isSatSunlit(sx, sy, sz, sunDir, isMoon);
      const phaseRad = computeSolarPhaseRad(frame.up, sx, sy, sz, sunDir);
      const visInfo = estimateVisualMag(sys, i, ae.slantKm, ae.elDeg, phaseRad);
      const nakedEyeNow = isObserverDark && sunlit && (isMoon ? true : visInfo.mag <= 4.5);
      const altKm = Math.round((Math.hypot(sx, sy, sz) - 1.0) * bodyR);
      const appearance = describeVisualAppearance(sys, i, visInfo.mag, sunlit);

      const rec = {
        index: i,
        norad: sys.norad[i],
        name: window.OrbitaI18n ? window.OrbitaI18n.satName(sys.names[i]) : sys.names[i],
        country: sys.countries[i],
        group: sys.groupKeys[i],
        orbitClass: sys.orbitClass[i],
        role: roleHumanLabel(sys, i),
        azDeg: ae.azDeg,
        compass: azimuthToCompassRu(ae.azDeg),
        elDeg: ae.elDeg,
        slantKm: ae.slantKm,
        altKm,
        sunlit,
        nakedEyeNow,
        mag: visInfo.mag,
        angArcSec: visInfo.angArcSec,
        appearance
      };
      if (isTracked) trackedSat = rec;
      if (ae.elDeg >= minPracticalEl) above.push(rec);
    }

    // Sort: ISS first, then naked-eye visible & brightest, then highest elevation!
    above.sort((a, b) => {
      if (a.norad === 25544) return -1;
      if (b.norad === 25544) return 1;
      if (a.nakedEyeNow !== b.nakedEyeNow) return a.nakedEyeNow ? -1 : 1;
      if (a.nakedEyeNow && b.nakedEyeNow) return a.mag - b.mag;
      return b.elDeg - a.elDeg;
    });

    return {
      frame,
      sunDir,
      sunElDeg: sunAzEl.elDeg,
      sunAzDeg: sunAzEl.azDeg,
      isObserverDark,
      above,
      trackedSat
    };
  }

  // ===========================================================================
  // 8. 7-DAY VISIBLE PASS PREDICTOR (3 FACTORS: BRIGHT/LARGE + NIGHT/TWILIGHT + CLOUD COVER!)
  // ===========================================================================
  function propagateSinglePosInto(sys, i, jd, out) {
    const SEC_PER_DAY = 86400.0;
    const TWO_PI = Math.PI * 2.0;
    const dt = (jd - sys.epochJd[i]) * SEC_PER_DAY;
    const e = sys.ecc[i];
    let M = (sys.meanAnom0[i] + sys.meanMotion[i] * dt) % TWO_PI;
    if (M < 0.0) M += TWO_PI;
    let E = M + e * Math.sin(M) * (1.0 + e * Math.cos(M));
    if (e >= 0.025) {
      for (let it = 0; it < 4; it++) E -= (E - e * Math.sin(E) - M) / (1.0 - e * Math.cos(E));
    }
    const xOrb = sys.semiMajorUnits[i] * (Math.cos(E) - e);
    const yOrb = sys.semiMinorUnits[i] * Math.sin(E);
    const raan = sys.raan0[i] + sys.raanDot[i] * dt;
    const argPe = sys.argPe0[i] + sys.argPeDot[i] * dt;
    const cO = Math.cos(raan), sO = Math.sin(raan);
    const cw = Math.cos(argPe), sw = Math.sin(argPe);
    const ci = sys.cosInc[i], si = sys.sinInc[i];

    const Px = cO * cw - sO * sw * ci;
    const Py = sO * cw + cO * sw * ci;
    const Pz = sw * si;
    const Qx = -cO * sw - sO * cw * ci;
    const Qy = -sO * sw + cO * cw * ci;
    const Qz = cw * si;

    out[0] = Px * xOrb + Qx * yOrb;
    out[1] = Pz * xOrb + Qz * yOrb;
    out[2] = -(Py * xOrb + Qy * yOrb);
  }

  function computeVisiblePasses7Days(sys, latDeg, lonDeg, startMs, weather) {
    // Select curated bright/large targets that humans can actually see well with naked eye!
    const candidates = [];
    let ruCnt = 0, buroCnt = 0, slCnt = 0;
    for (let i = 0; i < sys.count; i++) {
      if (sys.orbitClass[i] !== 0) continue; // LEO passes across the sky
      if (!canSatelliteEverPassOver(sys, i, latDeg, lonDeg, 15.0)) continue;
      const nid = sys.norad[i];
      const grp = sys.groupKeys[i];
      const mdl = sys.modelKeys[i];
      if (nid === 25544 || grp === "stations" || nid === 20580) {
        candidates.push(i);
      } else if (i < 260 && mdl === "telescope" && ruCnt < 6) {
        candidates.push(i); ruCnt++;
      } else if (grp === "russia_gov" && sys.perigeeKm[i] < 850 && ruCnt < 12) {
        candidates.push(i); ruCnt++;
      } else if (grp === "buro1440" && buroCnt < 6) {
        candidates.push(i); buroCnt++;
      } else if (grp === "starlink" && slCnt < 4) {
        candidates.push(i); slCnt++;
      }
    }

    const STEP_MS = 60000; // 60-sec coarse scan over 7 days (10,080 steps -> <35 ms total!)
    const END_MS = startMs + 7 * 86400000;
    const tmp = [0, 0, 0];
    const passes = [];

    // Precompute observer frame + sun altitude at every coarse step once!
    const numSteps = Math.floor((END_MS - startMs) / STEP_MS);
    const darkStepMask = new Uint8Array(numSteps);
    const stepUpX = new Float32Array(numSteps);
    const stepUpY = new Float32Array(numSteps);
    const stepUpZ = new Float32Array(numSteps);
    const stepSunX = new Float32Array(numSteps);
    const stepSunY = new Float32Array(numSteps);
    const stepSunZ = new Float32Array(numSteps);

    for (let s = 0; s < numSteps; s++) {
      const ms = startMs + s * STEP_MS;
      const jd = window.OrbitalMath.msToJulianDate(ms);
      const fr = buildObserverFrame(latDeg, lonDeg, jd);
      const sd = window.OrbitalMath.sunDirectionFromJd(jd);
      stepUpX[s] = fr.up[0]; stepUpY[s] = fr.up[1]; stepUpZ[s] = fr.up[2];
      stepSunX[s] = sd[0];   stepSunY[s] = sd[1];   stepSunZ[s] = sd[2];
      const sunSinEl = sd[0] * fr.up[0] + sd[1] * fr.up[1] + sd[2] * fr.up[2];
      // Strictly DARK sky: Sun at least 9° below horizon (deep nautical twilight / night — ZERO daytime passes!)
      darkStepMask[s] = sunSinEl < -0.1564 ? 1 : 0;
    }

    for (const satIdx of candidates) {
      let inPass = false;
      let passStartStep = 0;
      let bestStep = 0;
      let bestDot = -1;
      let anySunlit = false;

      for (let s = 0; s < numSteps; s++) {
        if (darkStepMask[s] === 0) {
          if (inPass && anySunlit) {
            _finalizePass(sys, satIdx, passStartStep, s - 1, bestStep, startMs, STEP_MS, latDeg, lonDeg, weather, passes);
          }
          inPass = false;
          anySunlit = false;
          bestDot = -1;
          continue;
        }

        const jd = window.OrbitalMath.msToJulianDate(startMs + s * STEP_MS);
        propagateSinglePosInto(sys, satIdx, jd, tmp);
        const ux = stepUpX[s], uy = stepUpY[s], uz = stepUpZ[s];
        const dx = tmp[0] - ux, dy = tmp[1] - uy, dz = tmp[2] - uz;
        const distU = Math.hypot(dx, dy, dz) || 1;
        const sinEl = (dx * ux + dy * uy + dz * uz) / distU;

        if (sinEl > 0.3420) { // el > 20° (above trees & urban buildings)
          if (!inPass) {
            inPass = true;
            passStartStep = s;
            bestStep = s;
            bestDot = sinEl;
            anySunlit = false;
          } else if (sinEl > bestDot) {
            bestDot = sinEl;
            bestStep = s;
          }
          if (!anySunlit) {
            if (isSatSunlit(tmp[0], tmp[1], tmp[2], [stepSunX[s], stepSunY[s], stepSunZ[s]])) {
              anySunlit = true;
            }
          }
        } else if (inPass) {
          if (anySunlit && bestDot > 0.4226) { // max elevation >= 25°
            _finalizePass(sys, satIdx, passStartStep, s, bestStep, startMs, STEP_MS, latDeg, lonDeg, weather, passes);
          }
          inPass = false;
          anySunlit = false;
          bestDot = -1;
        }
      }
    }

    // Score & rank passes by the 3-Factor Observatory Quality Score (Brightness + Max Elevation + Clear Sky!)
    passes.sort((a, b) => a.maxMs - b.maxMs);
    return passes;
  }

  function _finalizePass(sys, satIdx, s0, s1, sBest, baseMs, stepMs, latDeg, lonDeg, weather, outPasses) {
    // Refine pass arc at 8-second resolution from (s0 - 1) to (s1 + 1)
    const tStartSearch = baseMs + Math.max(0, s0 - 1) * stepMs;
    const tEndSearch = baseMs + (s1 + 1) * stepMs;
    const tmp = [0, 0, 0];
    const arc = [];

    let riseMs = null, setMs = null, maxMs = baseMs + sBest * stepMs;
    let maxEl = -90, maxAz = 0, riseAz = 0, setAz = 0, maxSlantKm = 1000;
    let maxPhaseRad = Math.PI * 0.5;
    let maxSunEl = 90;
    let eclipseEntryPt = null;
    let prevSunlit = null;
    let sunlitSamples = 0;

    for (let ms = tStartSearch; ms <= tEndSearch; ms += 8000) {
      const jd = window.OrbitalMath.msToJulianDate(ms);
      const fr = buildObserverFrame(latDeg, lonDeg, jd);
      const sd = window.OrbitalMath.sunDirectionFromJd(jd);
      const sunEl = unitVecToAzEl(fr, sd[0], sd[1], sd[2]).elDeg;
      if (sunEl > -9.0) continue; // Strictly dark night / deep nautical twilight!

      propagateSinglePosInto(sys, satIdx, jd, tmp);
      const ae = satToAzEl(fr, tmp[0], tmp[1], tmp[2]);
      if (ae.elDeg < 15.0) continue;

      const sunlit = isSatSunlit(tmp[0], tmp[1], tmp[2], sd, false);
      if (riseMs === null) { riseMs = ms; riseAz = ae.azDeg; }
      setMs = ms; setAz = ae.azDeg;

      if (sunlit) {
        sunlitSamples++;
        if (ae.elDeg > maxEl) {
          maxEl = ae.elDeg;
          maxAz = ae.azDeg;
          maxMs = ms;
          maxSlantKm = ae.slantKm;
          maxPhaseRad = computeSolarPhaseRad(fr.up, tmp[0], tmp[1], tmp[2], sd);
          maxSunEl = sunEl;
        }
      }
      if (prevSunlit === true && !sunlit && !eclipseEntryPt) {
        eclipseEntryPt = { ms, azDeg: ae.azDeg, elDeg: ae.elDeg, compass: azimuthToCompassRu(ae.azDeg) };
      }
      prevSunlit = sunlit;
      arc.push({ ms, azDeg: ae.azDeg, elDeg: ae.elDeg, sunlit });
    }

    if (sunlitSamples < 3 || maxEl < 25.0 || maxSunEl > -9.0 || !riseMs || !setMs) return;
    const vis = estimateVisualMag(sys, satIdx, maxSlantKm, maxEl, maxPhaseRad);
    if (vis.mag > 4.2) return; // Keep genuinely naked-eye visible passes!
    const appearance = describeVisualAppearance(sys, satIdx, vis.mag, true);

    const w = weather ? weather.getAtMs(maxMs) : null;
    const cloudPct = w ? w.eff : null;
    // 3-Factor Verdict: 1) Bright/Large, 2) Night + Sunlit, 3) Cloud Cover!
    let weatherTier = "unknown"; // "ideal" | "partly" | "cloudy" | "unknown"
    if (cloudPct !== null) {
      if (cloudPct <= 35 && (w.precip || 0) <= 20) weatherTier = "ideal";
      else if (cloudPct <= 68) weatherTier = "partly";
      else weatherTier = "cloudy";
    }

    const score =
      (4.5 - vis.mag) * 22.0 +
      maxEl * 0.65 +
      (weatherTier === "ideal" ? 45.0 : weatherTier === "partly" ? 12.0 : weatherTier === "cloudy" ? -40.0 : 15.0);

    outPasses.push({
      satIdx,
      norad: sys.norad[satIdx],
      name: window.OrbitaI18n ? window.OrbitaI18n.satName(sys.names[satIdx]) : sys.names[satIdx],
      role: roleHumanLabel(sys, satIdx),
      riseMs,
      maxMs,
      setMs,
      durationMin: Math.max(1, Math.round((setMs - riseMs) / 60000)),
      riseAz,
      riseCompass: azimuthToCompassRu(riseAz),
      maxEl: Math.round(maxEl),
      maxAz,
      maxCompass: azimuthToCompassRu(maxAz),
      setAz,
      setCompass: azimuthToCompassRu(setAz),
      mag: vis.mag,
      angArcSec: vis.angArcSec,
      sunElDeg: maxSunEl,
      appearance,
      eclipseEntryPt,
      weather: w,
      weatherTier,
      score,
      arc
    });
  }

  // ===========================================================================
  // 9. RADIO TELECOM COVERAGE, RTT PING & GNSS GDOP/PDOP + 24H TIMELINE
  // ===========================================================================
  function invertSymmetric4x4Trace(G) {
    // Compute trace((G^T G)^-1) for N>=4 unit line-of-sight vectors [e, n, u, 1] -> exact GDOP & PDOP!
    const A = [
      [0,0,0,0],
      [0,0,0,0],
      [0,0,0,0],
      [0,0,0,0]
    ];
    for (const v of G) {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) A[r][c] += v[r] * v[c];
      }
    }
    // Gauss-Jordan 4x4 with partial pivoting
    const M = A.map((row, r) => [row[0], row[1], row[2], row[3], r===0?1:0, r===1?1:0, r===2?1:0, r===3?1:0]);
    for (let col = 0; col < 4; col++) {
      let piv = col;
      for (let r = col + 1; r < 4; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      }
      if (Math.abs(M[piv][col]) < 1e-8) return null;
      const tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
      const div = M[col][col];
      for (let j = 0; j < 8; j++) M[col][j] /= div;
      for (let r = 0; r < 4; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let j = 0; j < 8; j++) M[r][j] -= f * M[col][j];
      }
    }
    const qxx = M[0][4], qyy = M[1][5], qzz = M[2][6], qtt = M[3][7];
    if (qxx <= 0 || qyy <= 0 || qzz <= 0 || qtt <= 0) return null;
    return {
      pdop: Math.sqrt(qxx + qyy + qzz),
      gdop: Math.sqrt(qxx + qyy + qzz + qtt),
      hdop: Math.sqrt(qxx + qyy)
    };
  }

  function computeCommSnapshot(sys, latDeg, lonDeg, jd) {
    const frame = buildObserverFrame(latDeg, lonDeg, jd);
    const pos = sys.positions;

    const buckets = {
      buro1440: { count: 0, minSlantKm: Infinity, maxEl: 0, indices: [], procDelayMs: 14 },
      starlink: { count: 0, minSlantKm: Infinity, maxEl: 0, indices: [], procDelayMs: 18 },
      oneweb:   { count: 0, minSlantKm: Infinity, maxEl: 0, indices: [], procDelayMs: 32 },
      geo:      { count: 0, minSlantKm: Infinity, maxEl: 0, indices: [], procDelayMs: 45 },
      heo_ru:   { count: 0, minSlantKm: Infinity, maxEl: 0, indices: [], procDelayMs: 38 },
      glonass:  { count: 0, minSlantKm: Infinity, maxEl: 0, indices: [] },
      gnssAll:  { count: 0, vectors: [], indices: [] }
    };

    for (let i = 0; i < sys.count; i++) {
      const p3 = i * 3;
      const sx = pos[p3], sy = pos[p3 + 1], sz = pos[p3 + 2];
      if (sx * frame.up[0] + sy * frame.up[1] + sz * frame.up[2] <= 1.001) continue;
      const ae = satToAzEl(frame, sx, sy, sz);
      if (ae.elDeg < 8.0) continue; // Minimum practical RF elevation mask (matches GEO 8° mask in 24h timeline!)

      const grp = sys.groupKeys[i];
      const oCls = sys.orbitClass[i];
      const addB = (bk, minMask) => {
        if (ae.elDeg < minMask) return;
        bk.count++;
        if (ae.slantKm < bk.minSlantKm) bk.minSlantKm = ae.slantKm;
        if (ae.elDeg > bk.maxEl) bk.maxEl = ae.elDeg;
        if (bk.indices.length < 18) bk.indices.push(i);
      };

      if (grp === "buro1440") addB(buckets.buro1440, 15.0);
      else if (grp === "starlink") addB(buckets.starlink, 20.0);
      else if (grp === "oneweb") addB(buckets.oneweb, 15.0);
      if (oCls === 2) addB(buckets.geo, 8.0);
      if (oCls === 3 && sys.countries[i] === "RU") addB(buckets.heo_ru, 15.0);

      if (grp === "gnss" && ae.elDeg >= 15.0) {
        if (sys.countries[i] === "RU") addB(buckets.glonass, 15.0);
        buckets.gnssAll.count++;
        buckets.gnssAll.indices.push(i);
        const azR = ae.azDeg * DEG2RAD, elR = ae.elDeg * DEG2RAD;
        buckets.gnssAll.vectors.push([
          Math.cos(elR) * Math.sin(azR),
          Math.cos(elR) * Math.cos(azR),
          Math.sin(elR),
          1.0
        ]);
      }
    }

    // Physical Round-Trip Ping = User->Sat->Gateway->Sat->User (4 * slantKm / c) + switching/ISL delay
    const calcPing = (bk) =>
      bk.count > 0 ? Math.round((4.0 * bk.minSlantKm) / SPEED_OF_LIGHT_KM_MS + bk.procDelayMs) : null;

    buckets.buro1440.pingMs = calcPing(buckets.buro1440);
    buckets.starlink.pingMs = calcPing(buckets.starlink);
    buckets.oneweb.pingMs   = calcPing(buckets.oneweb);
    buckets.geo.pingMs      = calcPing(buckets.geo);
    buckets.heo_ru.pingMs   = calcPing(buckets.heo_ru);

    const dop = buckets.gnssAll.vectors.length >= 4
      ? invertSymmetric4x4Trace(buckets.gnssAll.vectors)
      : null;

    // 2D horizontal 1-sigma RMS = HDOP * UERE (dual-frequency L1/L5 multi-GNSS UERE ~1.5 m; <6 sats ~2.5 m)
    const uereM = buckets.gnssAll.vectors.length >= 6 ? 1.5 : 2.5;
    return {
      frame,
      buckets,
      dop,
      estPosAccuracyM: dop ? +(dop.hdop * uereM).toFixed(1) : null
    };
  }

  /** Compute 24-hour coverage availability series (every 15 min = 96 steps) for key constellations at pin */
  function computeComm24hTimeline(sys, latDeg, lonDeg, startMs) {
    const STEPS = 96;
    const STEP_MS = (24 * 3600000) / STEPS; // 15 minutes
    const tmp = [0, 0, 0];

    // Collect relevant subset indices for fast <8ms 24h sweep
    const buroIdx = [], glonassIdx = [], heoIdx = [], starlinkSub = [];
    let geoVisibleCount = 0;

    const jd0 = window.OrbitalMath.msToJulianDate(startMs);
    const fr0 = buildObserverFrame(latDeg, lonDeg, jd0);

    for (let i = 0; i < sys.count; i++) {
      const grp = sys.groupKeys[i];
      if (grp === "buro1440") buroIdx.push(i);
      else if (grp === "gnss" && sys.countries[i] === "RU") glonassIdx.push(i);
      else if (sys.orbitClass[i] === 3 && sys.countries[i] === "RU") heoIdx.push(i);
      else if (grp === "starlink" && i % 6 === 0) starlinkSub.push(i);
      else if (sys.orbitClass[i] === 2) {
        // Propagate GEO position at jd0 (startMs) so timeline stays accurate even during time-warp!
        propagateSinglePosInto(sys, i, jd0, tmp);
        const ae = satToAzEl(fr0, tmp[0], tmp[1], tmp[2]);
        if (ae.elDeg >= 8.0) geoVisibleCount++;
      }
    }

    const series = {
      buro1440: new Uint16Array(STEPS),
      starlink: new Uint16Array(STEPS),
      glonass:  new Uint16Array(STEPS),
      heo_ru:   new Uint16Array(STEPS),
      geoCount: geoVisibleCount
    };

    for (let s = 0; s < STEPS; s++) {
      const jd = window.OrbitalMath.msToJulianDate(startMs + s * STEP_MS);
      const fr = buildObserverFrame(latDeg, lonDeg, jd);
      const checkGroup = (arr, minSinEl) => {
        let cnt = 0;
        for (let k = 0; k < arr.length; k++) {
          propagateSinglePosInto(sys, arr[k], jd, tmp);
          const dx = tmp[0] - fr.up[0], dy = tmp[1] - fr.up[1], dz = tmp[2] - fr.up[2];
          const d = Math.hypot(dx, dy, dz) || 1;
          if ((dx * fr.up[0] + dy * fr.up[1] + dz * fr.up[2]) / d >= minSinEl) cnt++;
        }
        return cnt;
      };
      series.buro1440[s] = checkGroup(buroIdx, 0.2588);   // >15°
      series.starlink[s] = checkGroup(starlinkSub, 0.342) * 6; // >20°
      series.glonass[s]  = checkGroup(glonassIdx, 0.2588); // >15°
      series.heo_ru[s]   = checkGroup(heoIdx, 0.2588);     // >15°
    }

    const pctTime = (arr) => {
      let ok = 0;
      for (let i = 0; i < arr.length; i++) if (arr[i] > 0) ok++;
      return Math.round((ok / arr.length) * 100);
    };

    return {
      steps: STEPS,
      startMs,
      stepMs: STEP_MS,
      series,
      uptimePct: {
        buro1440: pctTime(series.buro1440),
        starlink: pctTime(series.starlink),
        glonass:  pctTime(series.glonass),
        heo_ru:   pctTime(series.heo_ru),
        geo:      geoVisibleCount > 0 ? 100 : 0
      }
    };
  }

  // ===========================================================================
  // 10. INTERACTIVE NIGHT-SKY DOME RENDERER ("🌌 Купол неба со звёздами и созвездиями")
  // ===========================================================================
  class SkyDomeRenderer {
    constructor(canvas, onPickSatellite) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.onPickSatellite = onPickSatellite;
      this.activePass = null;
      this.showDimShadowed = false;
      this.screenDots = [];
      this.hoveredDot = null;
      this._cachedRect = null;

      const invalidateRect = () => { this._cachedRect = null; };
      if (typeof window !== "undefined") window.addEventListener("resize", invalidateRect);
      canvas.addEventListener("pointerenter", invalidateRect);

      canvas.addEventListener("pointermove", (e) => {
        if (!this._cachedRect) this._cachedRect = canvas.getBoundingClientRect();
        const r = this._cachedRect;
        const mx = e.clientX - r.left, my = e.clientY - r.top;
        let best = null, bestD2 = 14 * 14;
        for (const d of this.screenDots) {
          const d2 = (d.x - mx) * (d.x - mx) + (d.y - my) * (d.y - my);
          if (d2 < bestD2) { bestD2 = d2; best = d; }
        }
        this.hoveredDot = best;
        canvas.style.cursor = best ? "pointer" : "default";
      });

      canvas.addEventListener("click", () => {
        if (this.hoveredDot && this.onPickSatellite) {
          this.onPickSatellite(this.hoveredDot.index);
        }
      });
    }

    /** Standard astronomical sky-chart projection (looking UP from Earth at the real sky):
     *  North (0°) = Top, East (90°) = LEFT, South (180°) = Bottom, West (270°) = RIGHT.
     *  Constellations (Big Dipper, Cassiopeia, Orion) and satellite pass arcs match what you see with your own eyes!
     */
    _projectAzEl(azDeg, elDeg, cx, cy, R) {
      const rFrac = Math.max(0.0, (90.0 - elDeg) / 90.0);
      const rad = rFrac * R;
      const azRad = azDeg * DEG2RAD;
      return {
        x: cx - rad * Math.sin(azRad),
        y: cy - rad * Math.cos(azRad)
      };
    }

    render(scanData, selectedIdx) {
      const c = this.canvas;
      if (!c || !c.clientWidth) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = c.clientWidth, h = c.clientHeight;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5, cy = h * 0.5;
      const R = Math.min(w, h) * 0.435;
      const isLarge = R > 220;

      // 1. Deep night / twilight sky dome gradient
      const sunEl = scanData.sunElDeg;
      const dayBlend = Math.max(0, Math.min(1, (sunEl + 12) / 18));
      const domeGrad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R);
      if (dayBlend > 0.55) {
        domeGrad.addColorStop(0, "rgba(15, 42, 92, 0.94)");
        domeGrad.addColorStop(1, "rgba(32, 78, 142, 0.94)");
      } else {
        domeGrad.addColorStop(0, "rgba(3, 8, 22, 0.98)");
        domeGrad.addColorStop(0.70, "rgba(7, 17, 40, 0.97)");
        domeGrad.addColorStop(1, "rgba(15, 32, 66, 0.96)");
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = domeGrad;
      ctx.fill();

      // Subtle darker annulus for the blocked urban horizon (0°..25°: trees, buildings, glare)
      const r25 = ((90 - 25) / 90) * R;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.arc(cx, cy, r25, 0, Math.PI * 2, true);
      ctx.fillStyle = "rgba(2, 6, 16, 0.34)";
      ctx.fill();
      ctx.restore();

      // Twilight glow on horizon toward Sun azimuth when near sunset/sunrise
      if (sunEl > -16 && sunEl < 8) {
        const sp = this._projectAzEl(scanData.sunAzDeg, 0, cx, cy, R);
        const twGrad = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, R * 0.65);
        twGrad.addColorStop(0, "rgba(255, 138, 56, 0.34)");
        twGrad.addColorStop(1, "rgba(255, 138, 56, 0.0)");
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = twGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 2. Altitude circles (60°, 25° Urban Horizon dashed, 0°) & Azimuth crosshairs
      ctx.strokeStyle = "rgba(150, 215, 255, 0.16)";
      ctx.lineWidth = 0.85;
      for (const elRing of [0, 60]) {
        const rr = ((90 - elRing) / 90) * R;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Dashed 25° practical city horizon ring
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(120, 225, 255, 0.34)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, cy, r25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let az = 0; az < 180; az += 45) {
        const p1 = this._projectAzEl(az, 0, cx, cy, R);
        const p2 = this._projectAzEl(az + 180, 0, cx, cy, R);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      // Zenith '+' & elevation markers
      const isEnSky = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
      ctx.fillStyle = "rgba(175, 230, 255, 0.56)";
      ctx.font = isLarge ? "11.5px Rubik, sans-serif" : "9.5px Rubik, sans-serif";
      ctx.fillText(isEnSky ? "Zenith 90°" : "Зенит 90°", cx + 6, cy - 5);
      ctx.fillText("60°", cx + 5, cy - (30 / 90) * R + 12);
      ctx.fillStyle = "rgba(130, 232, 255, 0.72)";
      ctx.fillText(isEnSky ? "25° (clear sky)" : "25° (чистое небо)", cx + 6, cy - r25 + 13);

      // 3. Clip inside horizon circle for stars, constellations & satellites
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // Project bright stars for current LST & Latitude
      const starProj = {};
      for (const s of BRIGHT_STARS) {
        const ae = unitVecToAzEl(scanData.frame, s.vec[0], s.vec[1], s.vec[2]);
        if (ae.elDeg > -2.0) {
          const pt = this._projectAzEl(ae.azDeg, Math.max(0, ae.elDeg), cx, cy, R);
          starProj[s.id] = { ...pt, elDeg: ae.elDeg, star: s };
        }
      }

      // Draw Stellarium-clarity Constellation stick figures (bold, unmistakable!)
      ctx.strokeStyle = dayBlend > 0.6 ? "rgba(200, 235, 255, 0.40)" : "rgba(110, 215, 255, 0.56)";
      ctx.lineWidth = isLarge ? 2.1 : 1.55;
      for (const [idA, idB] of CONSTELLATION_LINES) {
        const a = starProj[idA], b = starProj[idB];
        if (!a || !b || (a.elDeg <= 0 && b.elDeg <= 0)) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Draw Russian Constellation Group Labels (БОЛЬШАЯ МЕДВЕДИЦА, КАССИОПЕЯ, ОРИОН, etc.)
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = isLarge ? "600 12px Rubik, sans-serif" : "600 9.5px Rubik, sans-serif";
      ctx.fillStyle = dayBlend > 0.6 ? "rgba(205, 235, 255, 0.62)" : "rgba(130, 218, 255, 0.68)";
      const EN_CONSTELL = {
        "БОЛЬШАЯ МЕДВЕДИЦА": "URSA MAJOR",
        "МАЛАЯ МЕДВЕДИЦА": "URSA MINOR",
        "КАССИОПЕЯ": "CASSIOPEIA",
        "ЛЕБЕДЬ": "CYGNUS",
        "ОРИОН": "ORION",
        "БЛИЗНЕЦЫ": "GEMINI"
      };
      for (const cg of CONSTELLATION_LABELS) {
        let sx = 0, sy = 0, cnt = 0;
        for (const sid of cg.stars) {
          const sp = starProj[sid];
          if (sp && sp.elDeg > 5) { sx += sp.x; sy += sp.y; cnt++; }
        }
        if (cnt >= 2) {
          const cname = isEnSky && EN_CONSTELL[cg.name] ? EN_CONSTELL[cg.name] : cg.name;
          ctx.fillText(cname, sx / cnt, sy / cnt - (isLarge ? 16 : 11));
        }
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";

      // Draw Bright Navigation Stars with soft radial halos & crisp labels
      for (const id of Object.keys(starProj)) {
        const sp = starProj[id];
        if (sp.elDeg < 0) continue;
        const st = sp.star;
        const baseRad = Math.max(1.8, (isLarge ? 5.2 : 4.2) - st.mag * 0.72);

        // Soft astronomical glow halo for bright stars
        if (st.mag < 2.4) {
          const haloR = baseRad * (st.mag < 1.0 ? 3.2 : 2.3);
          const g = ctx.createRadialGradient(sp.x, sp.y, 0.5, sp.x, sp.y, haloR);
          g.addColorStop(0, "rgba(255, 252, 240, 0.62)");
          g.addColorStop(0.45, "rgba(170, 220, 255, 0.20)");
          g.addColorStop(1, "rgba(170, 220, 255, 0.0)");
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, haloR, 0, Math.PI * 2);
          ctx.fillStyle = g;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(sp.x, sp.y, baseRad, 0, Math.PI * 2);
        ctx.fillStyle = st.color;
        ctx.fill();

        if (st.label && sp.elDeg > 5) {
          ctx.fillStyle = dayBlend > 0.6 ? "rgba(245, 250, 255, 0.88)" : "rgba(225, 240, 255, 0.92)";
          ctx.font = isLarge ? "500 12.5px Rubik, sans-serif" : "500 10.5px Rubik, sans-serif";
          const stLbl = window.OrbitaI18n ? window.OrbitaI18n.starName(st.name) : st.name;
          ctx.fillText(stLbl, sp.x + baseRad + 4, sp.y + 3.5);
        }
      }

      // 4. Draw Active Predicted Pass Trajectory Arc (if user clicked a scheduled pass!)
      if (this.activePass && this.activePass.arc && this.activePass.arc.length > 1) {
        const arc = this.activePass.arc;
        for (let i = 0; i < arc.length - 1; i++) {
          const p0 = this._projectAzEl(arc[i].azDeg, arc[i].elDeg, cx, cy, R);
          const p1 = this._projectAzEl(arc[i + 1].azDeg, arc[i + 1].elDeg, cx, cy, R);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          if (arc[i].sunlit) {
            ctx.setLineDash([]);
            ctx.strokeStyle = "#ffdf5d";
            ctx.lineWidth = isLarge ? 3.0 : 2.3;
          } else {
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = "rgba(160, 185, 220, 0.55)";
            ctx.lineWidth = 1.5;
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);

        const first = arc[0];
        const pRise = this._projectAzEl(first.azDeg, first.elDeg, cx, cy, R);
        ctx.fillStyle = "#7ef7b8";
        ctx.beginPath(); ctx.arc(pRise.x, pRise.y, isLarge ? 5.2 : 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.font = isLarge ? "bold 12px Rubik, sans-serif" : "bold 10.5px Rubik, sans-serif";
        ctx.fillText(isEnSky ? "Rise" : "Восход", pRise.x + 7, pRise.y - 5);

        const last = arc[arc.length - 1];
        const pSet = this._projectAzEl(last.azDeg, last.elDeg, cx, cy, R);
        ctx.fillStyle = "#9ab8e0";
        ctx.beginPath(); ctx.arc(pSet.x, pSet.y, isLarge ? 4.8 : 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(isEnSky ? "Set" : "Заход", pSet.x + 7, pSet.y - 4);

        const pMax = this._projectAzEl(this.activePass.maxAz, this.activePass.maxEl, cx, cy, R);
        ctx.fillStyle = "#ffdf5d";
        ctx.beginPath(); ctx.arc(pMax.x, pMax.y, isLarge ? 6.2 : 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(isEnSky ? `Max ${this.activePass.maxEl}°` : `Макс ${this.activePass.maxEl}°`, pMax.x + 8, pMax.y + 4);

        if (this.activePass.eclipseEntryPt) {
          const ep = this.activePass.eclipseEntryPt;
          const pEc = this._projectAzEl(ep.azDeg, ep.elDeg, cx, cy, R);
          ctx.fillStyle = "#ff8269";
          ctx.beginPath(); ctx.arc(pEc.x, pEc.y, isLarge ? 5.2 : 4.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(isEnSky ? "Earth shadow 🌑" : "В тень Земли 🌑", pEc.x + 7, pEc.y + 12);
        }
      }

      // 5. Draw ONLY Genuinely Visible Overhead Satellites (unless showDimShadowed is toggled on!)
      this.screenDots = [];
      const list = scanData.above.slice();
      if (scanData.trackedSat && !list.some((s) => s.index === scanData.trackedSat.index)) {
        list.push(scanData.trackedSat);
      }
      let shownOnDome = 0;
      const passSatIdx = this.activePass ? this.activePass.satIdx : -1;
      for (let i = list.length - 1; i >= 0; i--) {
        const sat = list[i];
        const isIss = sat.norad === 25544;
        const isPassSat = passSatIdx >= 0 && sat.index === passSatIdx;
        const isSel = sat.index === selectedIdx;
        const isBrightSunlit = sat.sunlit && sat.mag <= 4.5 && sat.elDeg >= 22.0;

        if (!this.showDimShadowed && !isIss && !isPassSat && !isSel && !isBrightSunlit) {
          continue;
        }
        shownOnDome++;

        const pt = this._projectAzEl(sat.azDeg, sat.elDeg, cx, cy, R);
        let col = sat.sunlit ? (sat.appearance?.colorHex || "#7ceeff") : "rgba(145, 168, 205, 0.52)";
        let rad = isBrightSunlit ? (isLarge ? 4.4 : 3.6) : (isLarge ? 2.8 : 2.2);
        if (sat.group === "buro1440") { col = "#00f0ff"; rad = isLarge ? 4.8 : 4.0; }
        if (isIss || isPassSat) { col = "#ffe159"; rad = isLarge ? 6.8 : 5.8; }
        if (isSel) { rad = Math.max(rad, isLarge ? 6.4 : 5.4); }

        if (isIss || isPassSat || isSel || isBrightSunlit) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad + (isLarge ? 5.5 : 4.2), 0, Math.PI * 2);
          ctx.fillStyle = (isIss || isPassSat) ? "rgba(255, 220, 72, 0.34)" : "rgba(0, 229, 255, 0.22)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();

        if (isSel || isPassSat) {
          ctx.strokeStyle = isPassSat ? "#ffdf5d" : "#ffffff";
          ctx.lineWidth = isPassSat ? 2.0 : 1.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad + 3.8, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (isIss || isPassSat || isSel || (isBrightSunlit && sat.mag < 3.4)) {
          ctx.fillStyle = isPassSat ? "#ffeb85" : "#ffffff";
          ctx.font = isLarge ? "600 12.5px Rubik, sans-serif" : "600 10.5px Rubik, sans-serif";
          ctx.fillText(isIss ? (isEnSky ? "ISS" : "МКС") : sat.name.slice(0, 16), pt.x + rad + 5, pt.y - 2);
        }

        this.screenDots.push({ x: pt.x, y: pt.y, index: sat.index, sat });
      }
      this.lastRenderedCount = shownOnDome;

      ctx.restore(); // end horizon clip

      // Outer specular rim & Compass Labels (С, СВ, В, ЮВ, Ю, ЮЗ, З, СЗ)
      ctx.strokeStyle = "rgba(130, 225, 255, 0.48)";
      ctx.lineWidth = isLarge ? 1.6 : 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      const compassMarks = isEnSky
        ? [
            { az: 0,   txt: "N (North)", major: true },
            { az: 45,  txt: "NE", major: false },
            { az: 90,  txt: "E",  major: true },
            { az: 135, txt: "SE", major: false },
            { az: 180, txt: "S (South)", major: true },
            { az: 225, txt: "SW", major: false },
            { az: 270, txt: "W",  major: true },
            { az: 315, txt: "NW", major: false }
          ]
        : [
            { az: 0,   txt: "С (Север)", major: true },
            { az: 45,  txt: "СВ", major: false },
            { az: 90,  txt: "В",  major: true },
            { az: 135, txt: "ЮВ", major: false },
            { az: 180, txt: "Ю (Юг)", major: true },
            { az: 225, txt: "ЮЗ", major: false },
            { az: 270, txt: "З",  major: true },
            { az: 315, txt: "СЗ", major: false }
          ];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const m of compassMarks) {
        const p = this._projectAzEl(m.az, -8.5, cx, cy, R);
        ctx.font = m.major
          ? (isLarge ? "700 13.5px Rubik, sans-serif" : "700 11.5px Rubik, sans-serif")
          : (isLarge ? "500 12px Rubik, sans-serif" : "500 10px Rubik, sans-serif");
        ctx.fillStyle = m.az === 0 ? "#ff857a" : (m.major ? "#eef6ff" : "rgba(180, 205, 238, 0.78)");
        ctx.fillText(m.txt, p.x, p.y);
      }

      if (this.hoveredDot) {
        const hd = this.hoveredDot.sat;
        ctx.fillStyle = "rgba(6, 14, 30, 0.92)";
        ctx.fillRect(8, h - 30, w - 16, 24);
        ctx.fillStyle = "#9ceeff";
        ctx.textAlign = "left";
        ctx.font = isLarge ? "12.5px Rubik, sans-serif" : "11px Rubik, sans-serif";
        const appTxt = hd.appearance ? ` · ${hd.appearance.shortLabel}` : "";
        ctx.fillText(
          isEnSky
            ? `${hd.name} · el ${Math.round(hd.elDeg)}° (${hd.compass})${appTxt}`
            : `${hd.name} · выс. ${Math.round(hd.elDeg)}° (${hd.compass})${appTxt}`,
          14, h - 17
        );
      }

      ctx.restore();
    }
  }

  // ===========================================================================
  // 11. 24-HOUR TELECOM COVERAGE TIMELINE CHART RENDERER
  // ===========================================================================
  function drawComm24hChart(canvas, timeline) {
    if (!canvas || !timeline) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 330;
    const h = canvas.clientHeight || 132;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const isEnChart = !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
    const rows = [
      { label: isEnChart ? "Buro 1440" : "Бюро 1440", data: timeline.series.buro1440, color: "#00e5ff", pct: timeline.uptimePct.buro1440 },
      { label: "Starlink",  data: timeline.series.starlink, color: "#bcd8ff", pct: timeline.uptimePct.starlink },
      { label: isEnChart ? "GLONASS" : "ГЛОНАСС",   data: timeline.series.glonass,  color: "#3df094", pct: timeline.uptimePct.glonass },
      { label: isEnChart ? "Arktika-M" : "Арктика-М", data: timeline.series.heo_ru,   color: "#ff9e38", pct: timeline.uptimePct.heo_ru }
    ];

    const padL = 74, padR = 38, padT = 8, padB = 20;
    const barAreaW = w - padL - padR;
    const rowH = (h - padT - padB) / rows.length;

    ctx.font = "11px Rubik, sans-serif";
    rows.forEach((row, rIdx) => {
      const y = padT + rIdx * rowH;
      ctx.fillStyle = "#dce8fa";
      ctx.textAlign = "left";
      ctx.fillText(row.label, 2, y + rowH * 0.65);

      // Draw availability heatblocks across 96 x 15-min slots (gaps show clearly in dark red-slate!)
      const n = row.data.length;
      const cellW = barAreaW / n;
      for (let i = 0; i < n; i++) {
        const cnt = row.data[i];
        if (cnt > 0) {
          const alpha = Math.min(0.95, 0.38 + cnt * 0.14);
          ctx.fillStyle = row.color;
          ctx.globalAlpha = alpha;
          ctx.fillRect(padL + i * cellW, y + 3, Math.max(1, cellW - 0.5), rowH - 7);
          ctx.globalAlpha = 1.0;
        } else {
          ctx.fillStyle = "rgba(255, 92, 87, 0.16)";
          ctx.fillRect(padL + i * cellW, y + 5, Math.max(1, cellW - 0.5), rowH - 11);
        }
      }

      ctx.fillStyle = row.pct >= 95 ? "#3df094" : (row.pct >= 40 ? "#ffcf4a" : "#ff8a7a");
      ctx.textAlign = "right";
      ctx.font = "600 10.5px monospace";
      ctx.fillText(`${row.pct}%`, w - 2, y + rowH * 0.65);
      ctx.font = "11px Rubik, sans-serif";
    });

    // Time axis labels (+0ч, +6ч, +12ч, +18ч, +24ч)
    ctx.fillStyle = "rgba(165, 192, 225, 0.78)";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    for (const hr of [0, 6, 12, 18, 24]) {
      const x = padL + (hr / 24) * barAreaW;
      ctx.fillText(hr === 0 ? (isEnChart ? "Now" : "Сейчас") : (isEnChart ? `+${hr}h` : `+${hr}ч`), x, h - 4);
    }
  }

  window.ObserverSkyComm = {
    PRESET_PLACES,
    BRIGHT_STARS,
    buildObserverFrame,
    satToAzEl,
    isSatSunlit,
    computeSolarPhaseRad,
    estimateVisualMag,
    invertSymmetric4x4Trace,
    azimuthToCompassRu,
    canSatelliteEverPassOver,
    scanOverheadNow,
    computeVisiblePasses7Days,
    computeCommSnapshot,
    computeComm24hTimeline,
    searchPlaces,
    nearestOfflinePlaceLabel,
    reverseGeocodeLabel,
    findClearNightWindows,
    describeVisualAppearance,
    WeatherCloudService,
    SkyDomeRenderer,
    drawComm24hChart
  };
})();
