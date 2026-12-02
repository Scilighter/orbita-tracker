/**
 * ORBITA — Real Active Lunar Satellite Catalog (Selenocentric Ephemeris, 2025–2026)
 * Body: Moon (R = 1737.4 km, mu = 4902.800066 km^3/s^2, J2 = 2.027e-4, sidereal period = 27.321661 days)
 * Orbit classes: 0 = LLO (<500 km polar/mapping), 1 = ELFO / Relay (Queqiao-2, Tiandu), 2 = HEO / NRHO / DRO (CAPSTONE, ARTEMIS, DRO)
 */
(function () {
  "use strict";

  const R_MOON = 1737.4;
  const MU_MOON = 4902.800066;

  function calcLunarMeanMotion(periKm, apoKm) {
    const a = R_MOON + 0.5 * (periKm + apoKm);
    const periodSec = 2.0 * Math.PI * Math.sqrt((a * a * a) / MU_MOON);
    return 86400.0 / periodSec;
  }

  function calcEcc(periKm, apoKm) {
    const rp = R_MOON + periKm;
    const ra = R_MOON + apoKm;
    return (ra - rp) / (ra + rp);
  }

  const EPOCH_JD = 2461041.5; // 2026-01-01 00:00 UTC

  // Tuple format matches Earth catalog: [norad, name, groupKey, country, modelKey, launchYear, incDeg, raanDeg, ecc, argPeDeg, meanAnomDeg, meanMotionRevDay]
  const rawSats = [
    // 1. NASA Lunar Reconnaissance Orbiter (LRO) — Flagship lunar mapper since 2009!
    [90001, "LRO (LUNAR RECONNAISSANCE ORBITER)", "moon_science", "US", "lunar_orbiter", 2009, 89.8, 35.0, calcEcc(52, 165), 270.0, 42.0, calcLunarMeanMotion(52, 165)],
    // 2. ISRO Chandrayaan-2 Orbiter — High-resolution polar lunar mapper (100×100 km)
    [90002, "CHANDRAYAAN-2 ORBITER", "moon_science", "IN", "lunar_orbiter", 2019, 89.9, 148.0, calcEcc(98, 104), 90.0, 195.0, calcLunarMeanMotion(98, 104)],
    // 3. KARI Danuri (KPLO) — South Korea's lunar orbiter with NASA ShadowCam (100×100 km)
    [90003, "DANURI (KPLO)", "moon_science", "KR", "lunar_orbiter", 2022, 90.0, 262.0, calcEcc(96, 106), 180.0, 310.0, calcLunarMeanMotion(96, 106)],
    // 4. CNSA Queqiao-2 (Цюэцяо-2) — Heavy 4.2m umbrella relay over Lunar South Pole (exact 24h frozen elliptical orbit: a = 9750.7 km)
    [90004, "QUEQIAO-2 (ЦЮЭЦЯО-2)", "moon_relay", "CN", "queqiao_relay", 2024, 54.8, 18.0, calcEcc(254, 15772), 90.0, 128.0, calcLunarMeanMotion(254, 15772)],
    // 5. CNSA Tiandu-1 — Lunar comms & navigation pathfinder (elliptical frozen orbit)
    [90005, "TIANDU-1 (ТЯНЬДУ-1)", "moon_relay", "CN", "queqiao_relay", 2024, 55.2, 22.0, calcEcc(220, 8600), 88.0, 74.0, calcLunarMeanMotion(220, 8600)],
    // 6. CNSA Tiandu-2 — Formation-flying lunar navigation CubeSat companion
    [90006, "TIANDU-2 (ТЯНЬДУ-2)", "moon_relay", "CN", "cubesat", 2024, 55.2, 22.4, calcEcc(225, 8580), 88.0, 79.0, calcLunarMeanMotion(225, 8580)],
    // 7. NASA CAPSTONE — 12U CubeSat pioneering Lunar Gateway 9:2 Southern L2 NRHO (~7 days)
    [90007, "CAPSTONE (NRHO PATHFINDER)", "moon_cislunar", "US", "cubesat", 2022, 87.5, 112.0, calcEcc(1650, 68500), 90.0, 215.0, calcLunarMeanMotion(1650, 68500)],
    // 8. NASA ARTEMIS P1 (THEMIS-B) — Equatorial solar-wind & lunar plasma magnetosphere probe
    [90008, "ARTEMIS P1 (THEMIS-B)", "moon_science", "US", "lunar_orbiter", 2007, 16.5, 45.0, calcEcc(1450, 18800), 140.0, 65.0, calcLunarMeanMotion(1450, 18800)],
    // 9. NASA ARTEMIS P2 (THEMIS-C) — Retrograde twin companion studying lunar wake & crustal magnetism
    [90009, "ARTEMIS P2 (THEMIS-C)", "moon_science", "US", "lunar_orbiter", 2007, 164.0, 225.0, calcEcc(1600, 18200), 320.0, 250.0, calcLunarMeanMotion(1600, 18200)],
    // 10. CAS DRO-A — China's Distant Retrograde Orbit cislunar autonomous navigation node
    [90010, "DRO-A (ДАЛЬНЯЯ РЕТРОГРАДНАЯ)", "moon_cislunar", "CN", "lunar_orbiter", 2024, 174.0, 82.0, calcEcc(31000, 41500), 40.0, 155.0, calcLunarMeanMotion(31000, 41500)],
    // 11. CAS DRO-B — Cislunar 3:2 resonant / DRO mobility navigation spacecraft
    [90011, "DRO-B (ЦИСЛУННАЯ НАВИГАЦИЯ)", "moon_cislunar", "CN", "lunar_orbiter", 2024, 171.5, 210.0, calcEcc(27500, 46000), 215.0, 330.0, calcLunarMeanMotion(27500, 46000)]
  ];

  const featuredMeta = {
    90001: {
      operator: "NASA (GSFC, США)",
      date: "18 июня 2009",
      site: "Мыс Канаверал (Atlas V)",
      role: "Флагманская орбитальная разведка Луны: создал самую точную 8K-карту (LROC) и лазерную карту высот (LOLA), которые используются прямо здесь в ORBITA!",
      wikiUrl: "https://ru.wikipedia.org/wiki/Lunar_Reconnaissance_Orbiter",
      en: {
        operator: "NASA (GSFC, USA)",
        date: "June 18, 2009",
        site: "Cape Canaveral (Atlas V)",
        role: "Flagship lunar reconnaissance mapper: captured the high-resolution LROC imagery and LOLA laser topography powering ORBITA's 8K Moon!"
      }
    },
    90002: {
      operator: "ISRO (Индия)",
      date: "22 июля 2019",
      site: "Шрихарикота (LVM3)",
      role: "Полярный лунный орбитер с 8 научными приборами: камера OHRC (0.25 м/пиксель), поиск водяного льда и рентгеновский спектрометр состава реголита.",
      wikiUrl: "https://ru.wikipedia.org/wiki/Чандраян-2",
      en: {
        operator: "ISRO (India)",
        date: "July 22, 2019",
        site: "Sriharikota (LVM3)",
        role: "Polar lunar orbiter carrying 8 payloads including the 0.25m OHRC camera, water-ice radar, and X-ray regolith spectrometers."
      }
    },
    90003: {
      operator: "KARI (Южная Корея) + NASA",
      date: "4 августа 2022",
      site: "Мыс Канаверал (Falcon 9)",
      role: "Первый лунный орбитер Южной Кореи: камера NASA ShadowCam снимает дно вечно затенённых кратеров Южного полюса, плюс тест межпланетного интернета DTN.",
      wikiUrl: "https://ru.wikipedia.org/wiki/Danuri",
      en: {
        operator: "KARI (South Korea) + NASA",
        date: "August 4, 2022",
        site: "Cape Canaveral (Falcon 9)",
        role: "South Korea's first lunar orbiter carrying NASA's ultra-sensitive ShadowCam to peer inside permanently shadowed polar craters, plus DTN space internet."
      }
    },
    90004: {
      operator: "CNSA (Китай)",
      date: "20 марта 2024",
      site: "Вэньчан (Чанчжэн-8)",
      role: "Главный лунный ретранслятор с 4.2-метровой золотистой зонтичной антенной: обеспечивает >20 часов связи в сутки для обратной стороны и Южного полюса Луны (миссии «Чанъэ-6/7/8»).",
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%A7%D0%B0%D0%BD%D1%8A%D1%8D-6",
      enWikiUrl: "https://en.wikipedia.org/wiki/Queqiao-2",
      en: {
        operator: "CNSA (China)",
        date: "March 20, 2024",
        site: "Wenchang (Long March 8)",
        role: "Heavy lunar relay with a 4.2m golden mesh dish providing >20 h/day comms between Earth, the lunar Far Side (Chang'e-6), and future South Pole missions."
      }
    },
    90005: {
      operator: "CNSA / DSEL (Китай)",
      date: "20 марта 2024",
      site: "Вэньчан (Чанчжэн-8)",
      role: "Экспериментальный аппарат будущей лунной навигационно-связной группировки «Цюэцяо»: отрабатывает лазерную дальнометрию и высокоточную навигацию в окрестности Луны.",
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%A7%D0%B0%D0%BD%D1%8A%D1%8D-6",
      enWikiUrl: "https://en.wikipedia.org/wiki/Queqiao-2",
      en: {
        operator: "CNSA / DSEL (China)",
        date: "March 20, 2024",
        site: "Wenchang (Long March 8)",
        role: "Pathfinder for China's planned lunar navigation and communications constellation, testing inter-satellite Ka-band links and laser ranging."
      }
    },
    90006: {
      operator: "CNSA / DSEL (Китай)",
      date: "20 марта 2024",
      site: "Вэньчан (Чанчжэн-8)",
      role: "Миниатюрный спутник-компаньон в паре с «Тяньду-1»: тестирует автономное измерение дистанции и синхронизацию времени между лунными аппаратами.",
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%A7%D0%B0%D0%BD%D1%8A%D1%8D-6",
      enWikiUrl: "https://en.wikipedia.org/wiki/Queqiao-2",
      en: {
        operator: "CNSA / DSEL (China)",
        date: "March 20, 2024",
        site: "Wenchang (Long March 8)",
        role: "Companion microsatellite flying in formation with Tiandu-1 to validate autonomous lunar timing, ranging, and relay protocols."
      }
    },
    90007: {
      operator: "NASA / Advanced Space (США)",
      date: "28 июня 2022",
      site: "Махия, Новая Зеландия (Electron)",
      role: "12U-кубсат-первопроходец: первый в истории аппарат на почти прямолинейной гало-орбите (NRHO 9:2), где будет построена международная окололунная станция Lunar Gateway.",
      wikiUrl: "https://ru.wikipedia.org/wiki/CAPSTONE",
      en: {
        operator: "NASA / Advanced Space (USA)",
        date: "June 28, 2022",
        site: "Mahia, New Zealand (Electron)",
        role: "12U CubeSat pathfinder — the first spacecraft ever to fly the 9:2 Near Rectilinear Halo Orbit (NRHO) chosen for NASA's Lunar Gateway station."
      }
    },
    90008: {
      operator: "NASA / UC Berkeley (США)",
      date: "17 февраля 2007 (у Луны с 2011)",
      site: "Мыс Канаверал (Delta II)",
      role: "Перенаправленный к Луне аппарат миссии THEMIS-B: изучает взаимодействие солнечного ветра с лунной поверхностью, плазменный след и магнитные аномалии коры.",
      wikiUrl: "https://en.wikipedia.org/wiki/THEMIS",
      en: {
        operator: "NASA / UC Berkeley (USA)",
        date: "Feb 17, 2007 (Lunar orbit 2011)",
        site: "Cape Canaveral (Delta II)",
        role: "Repurposed THEMIS-B probe studying solar wind interaction with the Moon, lunar plasma wake, and localized crustal magnetic anomalies."
      }
    },
    90009: {
      operator: "NASA / UC Berkeley (США)",
      date: "17 февраля 2007 (у Луны с 2011)",
      site: "Мыс Канаверал (Delta II)",
      role: "Второй аппарат пары ARTEMIS на ретроградной экваториальной орбите: вместе с P1 выполняет синхронные двухточечные измерения космической погоды у Луны.",
      wikiUrl: "https://en.wikipedia.org/wiki/THEMIS",
      en: {
        operator: "NASA / UC Berkeley (USA)",
        date: "Feb 17, 2007 (Lunar orbit 2011)",
        site: "Cape Canaveral (Delta II)",
        role: "Retrograde twin companion to ARTEMIS P1, performing simultaneous two-point measurements of solar wind and space weather around the Moon."
      }
    },
    90010: {
      operator: "Китайская академия наук (CAS)",
      date: "13 марта 2024",
      site: "Сичан (Чанчжэн-2C)",
      role: "Первый в мире аппарат на устойчивой дальней ретроградной орбите (DRO) вокруг Луны: формирует автономный цислунный навигационный контур с DRO-B и околоземным DRO-L.",
      wikiUrl: "https://en.wikipedia.org/wiki/Distant_retrograde_orbit",
      en: {
        operator: "Chinese Academy of Sciences (CAS)",
        date: "March 13, 2024",
        site: "Xichang (Long March 2C)",
        role: "World's first spacecraft operating in a stable lunar Distant Retrograde Orbit (DRO), forming an autonomous cislunar navigation network with DRO-B and DRO-L."
      }
    },
    90011: {
      operator: "Китайская академия наук (CAS)",
      date: "13 марта 2024",
      site: "Сичан (Чанчжэн-2C)",
      role: "Второй аппарат цислунной группировки CAS: после выхода на DRO отрабатывает перелёты в резонансные орбиты 3:2 и межспутниковые измерения на дистанциях >1 млн км.",
      wikiUrl: "https://en.wikipedia.org/wiki/Distant_retrograde_orbit",
      en: {
        operator: "Chinese Academy of Sciences (CAS)",
        date: "March 13, 2024",
        site: "Xichang (Long March 2C)",
        role: "Companion cislunar spacecraft testing resonant 3:2 transfers and high-precision inter-satellite microwave & optical ranging across Earth-Moon space."
      }
    }
  };

  window.MOON_CATALOG = {
    body: {
      id: "moon",
      radiusKm: R_MOON,
      muKm3s2: MU_MOON,
      j2: 0.0002027,
      siderealRotDays: 27.321661
    },
    epochJd: EPOCH_JD,
    groups: {
      moon_science:  { label: "Наука и разведка Луны",      color: [0.35, 0.88, 1.0],  hex: "#59e0ff", desc: "Полярные и экваториальные научные орбитеры картографирования Луны (LRO, Чандраян-2, Danuri, ARTEMIS)" },
      moon_relay:    { label: "Лунная связь (Цюэцяо-2)",     color: [1.0, 0.78, 0.28],  hex: "#ffc747", desc: "Ретрансляторы связи и навигации для обратной стороны и Южного полюса Луны (Цюэцяо-2, Тяньду-1/2)" },
      moon_cislunar: { label: "Гало NRHO и DRO",             color: [0.76, 0.52, 1.0],  hex: "#c285ff", desc: "Спутники на уникальных цислунных орбитах (гало NRHO для Gateway и дальние ретроградные DRO)" }
    },
    sats: rawSats,
    featuredMeta,
    // Iconic Lunar Landmarks for "📍 Точка на Луне" surface observer & relay coverage check!
    landmarks: [
      { name: "Южный полюс (Шеклтон)", enName: "South Pole (Shackleton)", lat: -89.5, lon: 0.0,    featured: true, farSide: false },
      { name: "Море Спокойствия (Аполлон-11)", enName: "Mare Tranquillitatis (Apollo 11)", lat: 0.67, lon: 23.47, featured: true, farSide: false },
      { name: "Кратер Фон Карман (обр. ст.)", enName: "Von Kármán Crater (Far Side)", lat: -45.45, lon: 177.59, featured: true, farSide: true },
      { name: "Кратер Тихо", enName: "Tycho Crater", lat: -43.31, lon: -11.36, featured: true, farSide: false },
      { name: "Кратер Коперник", enName: "Copernicus Crater", lat: 9.62, lon: -20.08, featured: true, farSide: false },
      { name: "Бассейн Аполлон (Чанъэ-6)", enName: "Apollo Basin (Chang'e-6)", lat: -41.64, lon: -153.99, featured: true, farSide: true }
    ]
  };
})();
