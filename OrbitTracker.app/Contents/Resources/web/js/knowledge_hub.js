/**
 * ORBITA — Unified Satellite Knowledge & Analytics Hub
 * Self-contained module powering the enhanced Analytics & Encyclopedia overlay:
 *   1. Interactive Growth Chart (1957–2026) with hover milestones + Country Donut + Orbit Regime Bars
 *   2. Past / Present / Future narrative timeline (scientifically & historically verified)
 *   3. Interactive Orbital Physics Lab (live Kepler/Newton calculator + animated 2D orbit & horizon canvas)
 *   4. Satellite Types & Missions Guide (with 1-click jump to 3D Globe filters)
 *   5. Space Myths & FAQ interactive accordion
 */
(function () {
  "use strict";

  const MU_EARTH = 398600.4418;  // km^3 / s^2 (WGS-84 GM)
  const R_EARTH  = 6378.137;     // km (WGS-84 equatorial radius)
  const C_LIGHT  = 299792.458;   // km / s

  const isEn = () => !!(window.OrbitaI18n && window.OrbitaI18n.isEn());
  const nLoc = () => (isEn() ? "en-US" : "ru-RU");

  // Verified historical milestones for interactive Growth Chart hover tooltips
  const ERA_MILESTONES = [
    { year: 1957, ru: "4 октября: Спутник-1 (СССР) — начало космической эры", en: "Oct 4: Sputnik-1 (USSR) opens the Space Age" },
    { year: 1962, ru: "Telstar-1: первый прямой телемост через Атлантику", en: "Telstar-1: first live transatlantic TV relay" },
    { year: 1964, ru: "Syncom-3: первый геостационарный спутник (Олимпиада в Токио)", en: "Syncom-3: first geostationary satellite (Tokyo Olympics)" },
    { year: 1965, ru: "«Молния-1»: первый советский спутник связи на высокой эллиптической орбите", en: "Molniya-1: first Soviet HEO communications satellite" },
    { year: 1972, ru: "Landsat-1: начало непрерывного спутникового мониторинга Земли", en: "Landsat-1: start of continuous Earth observation" },
    { year: 1978, ru: "Запуск первого спутника навигации GPS (Navstar-1)", en: "First GPS navigation satellite (Navstar-1) launched" },
    { year: 1982, ru: "Запуск первого спутника системы ГЛОНАСС («Космос-1413»)", en: "First GLONASS navigation satellite (Kosmos-1413)" },
    { year: 1990, ru: "Вывод космического телескопа «Хаббл» на орбиту", en: "Hubble Space Telescope deployed into orbit" },
    { year: 1998, ru: "Начало сборки МКС (модуль «Заря»); с 2000 г. — постоянный экипаж", en: "ISS assembly begins (Zarya); permanent crew since 2000" },
    { year: 2015, ru: "Декабрь: первая посадка ступени Falcon 9 — старт эры многоразовости", en: "Dec: first Falcon 9 booster landing — reusable rocket era" },
    { year: 2019, ru: "Первые массовые запуски Starlink и OneWeb — взрывной рост LEO", en: "First mass Starlink & OneWeb launches — LEO boom begins" },
    { year: 2024, ru: "Китайский ретранслятор «Цюэцяо-2» у Луны; «Рассвет-2» (Бюро 1440)", en: "China's Queqiao-2 lunar relay; Buro 1440 Rassvet-2 tests" },
    { year: 2026, ru: "Эпоха мегагруппировок ШПД (>14 000 активных КА на орбитах Земли)", en: "Broadband mega-constellation era (>14,000 active Earth satellites)" }
  ];

  // Narrative History & Future chapters (100% factual, lively, concise)
  const HISTORY_CHAPTERS = [
    {
      era: "past",
      year: "1957",
      tagRu: "Прошлое · Старт эры",
      tagEn: "Past · Dawn of Space",
      accent: "#ff8a4c",
      icon: "📡",
      titleRu: "Спутник-1: 83,6 кг, изменившие мир",
      titleEn: "Sputnik-1: 83.6 kg That Changed the World",
      bodyRu: "4 октября 1957 года СССР вывел на орбиту полированный алюминиевый шар диаметром 58 см с четырьмя антеннами. Его знаменитое «бип-бип» на частотах 20,005 и 40,002 МГц было не просто сигналом: по искажению радиоволн учёные впервые измерили плотность верхних слоёв атмосферы и ионосферы, а весь мир понял, что космос стал досягаем.",
      bodyEn: "On October 4, 1957, the USSR placed a 58 cm polished aluminum sphere with four antennas into orbit. Its famous 'beep-beep' on 20.005 and 40.002 MHz wasn't just symbolic: radio distortion let scientists measure upper-atmosphere and ionosphere density for the first time.",
      factRu: "Орбита: 215 × 939 км · 1 440 витков за 92 дня",
      factEn: "Orbit: 215 × 939 km · 1,440 orbits over 92 days"
    },
    {
      era: "past",
      year: "1962–1965",
      tagRu: "Прошлое · Связь",
      tagEn: "Past · Comms",
      accent: "#57a3ff",
      icon: "📺",
      titleRu: "Телемосты, «пояс Кларка» и орбита «Молния»",
      titleEn: "Live TV, Clarke Belt & the Molniya Orbit",
      bodyRu: "В 1962 году американский Telstar-1 провёл первый прямой телемост между США и Европой, но летал низко и давал лишь 20-минутные сеансы. Решение предложил ещё в 1945 г. Артур Кларк: в 1964-м Syncom-3 «завис» на геостационарной орбите (35 786 км) и передал Олимпиаду в Токио. А для северных широт, где экваториальный спутник виден низко у горизонта, в СССР в 1965 г. создали «Молнию-1» — вытянутую орбиту с апогеем ~40 000 км, где аппарат «зависает» над Арктикой на 8 часов.",
      bodyEn: "In 1962, Telstar-1 beamed the first live transatlantic TV broadcast, but only in 20-minute passes. In 1964, Syncom-3 proved Arthur C. Clarke's 1945 geostationary concept (35,786 km) by broadcasting the Tokyo Olympics. For northern latitudes where GEO sits low on the horizon, the USSR launched Molniya-1 in 1965 on a 12-hour elliptical orbit lingering ~8 hours over the Arctic.",
      factRu: "ГСО: 35 786 км (период 23 ч 56 м 4 с) · Молния: наклонение 63,4°",
      factEn: "GEO: 35,786 km (23h 56m 4s sidereal) · Molniya: 63.4° inclination"
    },
    {
      era: "past",
      year: "1972–1995",
      tagRu: "Прошлое · Глаза и компас",
      tagEn: "Past · Eyes & Compass",
      accent: "#3df094",
      icon: "🧭",
      titleRu: "Навигация, карты Земли и взгляд во Вселенную",
      titleEn: "Navigation, Earth Mapping & Deep Space Eyes",
      bodyRu: "Спутники перестали быть просто ретрансляторами. В 1972 г. Landsat-1 начал непрерывную фотолетопись лесов, океанов и ледников. В 1978 г. США запустили первый спутник GPS, а в 1982 г. СССР — первый аппарат ГЛОНАСС: атомные часы на высоте ~20 000 км (с обязательной поправкой теории относительности Эйнштейна — +38 мкс/сутки!) подарили миру навигацию с точностью до метров. В 1990 г. на орбиту вышел телескоп «Хаббл», избавившись от искажений земной атмосферы.",
      bodyEn: "Satellites evolved into civilization's eyes and compass. Landsat-1 (1972) began continuous planetary monitoring. GPS (1978) and GLONASS (1982) placed atomic clocks ~20,000 km up — requiring Einstein's relativistic +38 µs/day correction — to deliver meter-level positioning worldwide. In 1990, Hubble opened an unobstructed window on the universe.",
      factRu: "Без поправки ОТО/СТО навигация «уплывала» бы на ~11 км в сутки",
      factEn: "Without relativistic clock corrections, GPS would drift ~11 km/day"
    },
    {
      era: "past",
      year: "1998–2010",
      tagRu: "Прошлое · Дом на орбите",
      tagEn: "Past · Orbital Home",
      accent: "#ffdb3d",
      icon: "🛰️",
      titleRu: "МКС: постоянное присутствие человечества в космосе",
      titleEn: "ISS: Humanity's Permanent Outpost in Orbit",
      bodyRu: "В ноябре 1998 года с запуска российского модуля «Заря» началась сборка крупнейшего рукотворного объекта на орбите — Международной космической станции. Со 2 ноября 2000 года на борту МКС не было ни одного дня без людей. При длине 109 м и массе ~420 тонн станция совершает почти 16 витков вокруг Земли каждые сутки, встречая по 16 рассветов и закатов в день.",
      bodyEn: "Assembly of the International Space Station began in November 1998 with the Zarya module. Since November 2, 2000, humans have continuously lived in orbit. Spanning 109 m and ~420 tonnes, the ISS completes ~15.5 orbits every day, witnessing 16 sunrises and sunsets every 24 hours.",
      factRu: "Высота: ~420 км · Скорость: 7,66 км/с (27 600 км/ч)",
      factEn: "Altitude: ~420 km · Speed: 7.66 km/s (27,600 km/h)"
    },
    {
      era: "present",
      year: "2015–2026",
      tagRu: "Настоящее · Революция LEO",
      tagEn: "Present · LEO Revolution",
      accent: "#00e5ff",
      icon: "⚡",
      titleRu: "Многоразовые ракеты и эпоха мегагруппировок",
      titleEn: "Reusable Rockets & Broadband Mega-Constellations",
      bodyRu: "Декабрь 2015 года — первая успешная посадка первой ступени Falcon 9 — радикально снизил цену вывода 1 кг на орбиту. Спутники превратились из штучных «ювелирных изделий» в конвейерную электронику. Если в 2015 году вокруг Земли работало ~1 400 аппаратов, то к 2026-му — уже более 14 000: SpaceX Starlink, британско-европейский Eutelsat OneWeb, китайская Qianfan (G60), российская группировка «Рассвет» (Бюро 1440). Параллельно Китай построил станцию «Тяньгун» и вывел лунный ретранслятор «Цюэцяо-2».",
      bodyEn: "The first Falcon 9 booster landing in December 2015 slashed launch costs, turning satellites from bespoke machines into mass-produced fleets. Active Earth satellites surged from ~1,400 in 2015 to >14,000 by 2026: Starlink, Eutelsat OneWeb, China's Qianfan (G60), and Russia's Buro 1440 Rassvet. Meanwhile, China built Tiangong and deployed the Queqiao-2 lunar relay.",
      factRu: "Более 85% активных аппаратов сегодня летают на НОО (< 2 000 км)",
      factEn: "Over 85% of active spacecraft today operate in LEO (< 2,000 km)"
    },
    {
      era: "future",
      year: "2026–2035+",
      tagRu: "Будущее · Новые горизонты",
      tagEn: "Future · Next Decade",
      accent: "#c27aff",
      icon: "🚀",
      titleRu: "Direct-to-Cell, космические лазеры, Луна и чистота орбиты",
      titleEn: "Direct-to-Cell, Space Lasers, Lunar Internet & Debris Cleanup",
      bodyRu: "Ближайшие 10 лет определят четыре сдвига. Во-первых, Direct-to-Cell — обычные смартфоны ловят связь прямо со спутника без тарелок. Во-вторых, оптические лазерные каналы между спутниками: в вакууме свет идёт на ~47% быстрее, чем в стеклянном оптоволокне на Земле, что делает орбиту самой быстрой магистралью мира. В-третьих, окололунная инфраструктура — станция Lunar Gateway на орбите NRHO и навигация/связь для лунных баз. И главный вызов — борьба с космическим мусором (правило 5 лет на сведение с орбиты и аппараты-буксиры), чтобы не допустить «синдрома Кесслера».",
      bodyEn: "Four shifts define the next decade: Direct-to-Cell connectivity to unmodified smartphones; inter-satellite laser links (light travels ~47% faster in vacuum than in terrestrial fiber); cislunar infrastructure (Lunar Gateway in NRHO + lunar PNT/comms); and active orbital traffic & debris management (5-year deorbit rule, servicer tugs) to prevent Kessler Syndrome.",
      factRu: "Лазер в вакууме: ~300 000 км/с vs оптоволокно на Земле: ~204 000 км/с",
      factEn: "Vacuum laser: ~300,000 km/s vs terrestrial fiber: ~204,000 km/s"
    }
  ];

  // Satellite Missions Guide (links directly to 3D globe filters!)
  const MISSION_TYPES = [
    {
      icon: "📶",
      accent: "#00e5ff",
      filterKey: "starlink",
      body: "earth",
      titleRu: "Низкоорбитальный интернет (LEO ШПД)",
      titleEn: "LEO Broadband Internet",
      altRu: "340 – 1 200 км",
      altEn: "340 – 1,200 km",
      descRu: "Тысячи компактных спутников на малых высотах дают быстрый интернет с низкой задержкой (25–60 мс) в любой точке планеты — в океане, тайге и самолётах.",
      descEn: "Thousands of compact low-altitude satellites deliver fast, low-latency (25–60 ms) broadband across oceans, remote regions, and aircraft.",
      exRu: "Starlink · OneWeb · Qianfan G60 · Рассвет (Бюро 1440)",
      exEn: "Starlink · OneWeb · Qianfan G60 · Rassvet (Buro 1440)"
    },
    {
      icon: "🧭",
      accent: "#3df094",
      filterKey: "gnss",
      body: "earth",
      titleRu: "Глобальная навигация (ГНСС / MEO)",
      titleEn: "Global Navigation (GNSS / MEO)",
      altRu: "19 130 – 23 222 км",
      altEn: "19,130 – 23,222 km",
      descRu: "Среднеорбитальные спутники с атомными часами непрерывно передают точное время и свои координаты. Приёмник в телефоне ловит минимум 4 спутника и вычисляет вашу позицию с точностью до метров.",
      descEn: "Medium-orbit spacecraft with atomic clocks broadcast precise timestamps and ephemerides. Your phone locks onto 4+ satellites to triangulate position to within meters.",
      exRu: "ГЛОНАСС (РФ) · GPS (США) · Galileo (ЕС) · BeiDou (Китай)",
      exEn: "GLONASS (RU) · GPS (US) · Galileo (EU) · BeiDou (CN)"
    },
    {
      icon: "📡",
      accent: "#57a3ff",
      filterKey: "other_comms",
      body: "earth",
      titleRu: "Геостационарная связь и ТВ (GEO)",
      titleEn: "Geostationary Comms & TV (GEO)",
      altRu: "35 786 км",
      altEn: "35,786 km",
      descRu: "Вращаются синхронно с Землёй над экватором, поэтому «висят» в одной точке неба. Одного спутника хватает на треть планеты, а антенны-тарелки не нужно поворачивать.",
      descEn: "Orbit in sync with Earth's rotation above the equator, appearing fixed in the sky. One satellite covers a third of the planet with fixed ground dishes.",
      exRu: "Экспресс · Ямал · Intelsat · Eutelsat · SES",
      exEn: "Express · Yamal · Intelsat · Eutelsat · SES"
    },
    {
      icon: "🌦️",
      accent: "#c27aff",
      filterKey: "science",
      body: "earth",
      titleRu: "Наблюдение Земли, ДЗЗ и погода",
      titleEn: "Earth Observation, Weather & Science",
      altRu: "500–850 км (ССО) · 35 786 км · HEO",
      altEn: "500–850 km (SSO) · 35,786 km · HEO",
      descRu: "Снимают циклоны, пожары, таяние льдов, урожайность и рельеф. Полярные аппараты (ССО) пролетают над каждым городом в один и тот же солнечный час, а «Арктика-М» дежурит над Северным полюсом.",
      descEn: "Track storms, wildfires, ice melt, and agriculture. Sun-synchronous satellites cross every city at the same local solar time, while Arktika-M watches the Arctic.",
      exRu: "Метеор-М · Арктика-М · Sentinel · Landsat · GOES · Хаббл",
      exEn: "Meteor-M · Arktika-M · Sentinel · Landsat · GOES · Hubble"
    },
    {
      icon: "🧑‍🚀",
      accent: "#ffdb3d",
      filterKey: "stations",
      body: "earth",
      titleRu: "Орбитальные станции",
      titleEn: "Crewed Space Stations",
      altRu: "390 – 420 км",
      altEn: "390 – 420 km",
      descRu: "Многомодульные научные лаборатории с экипажами на борту. Здесь изучают влияние невесомости на организм, выращивают кристаллы и отрабатывают технологии для дальних экспедиций.",
      descEn: "Modular orbital laboratories hosting astronauts for microgravity biology, materials science, and deep-space technology testing.",
      exRu: "МКС (ISS) · Китайская станция «Тяньгун»",
      exEn: "International Space Station (ISS) · Tiangong"
    },
    {
      icon: "🌙",
      accent: "#d8b4fe",
      filterKey: "all",
      body: "moon",
      titleRu: "Лунная и цислунная орбита",
      titleEn: "Lunar & Cislunar Orbiters",
      altRu: "60 – 68 500 км над Луной",
      altEn: "60 – 68,500 km above Moon",
      descRu: "Из-за неоднородной гравитации Луны (масконов) здесь работает чуть больше десятка активных аппаратов: картографы полюсов, ретрансляторы для обратной стороны и первопроходцы орбиты NRHO.",
      descEn: "Due to the Moon's lumpy gravity (mascons), just over a dozen active spacecraft operate here: polar mappers, far-side relays, and NRHO pathfinders.",
      exRu: "LRO · Цюэцяо-2 · Чандраян-2 · Danuri · CAPSTONE · ARTEMIS",
      exEn: "LRO · Queqiao-2 · Chandrayaan-2 · Danuri · CAPSTONE · ARTEMIS"
    }
  ];

  // Scientifically rigorous Myths & FAQ accordion
  const FAQ_ITEMS = [
    {
      qRu: "Почему спутники не падают, если в космосе есть гравитация?",
      qEn: "Why don't satellites fall if gravity still exists in space?",
      aRu: "На высоте МКС (420 км) земное притяжение составляет целых <strong>88% от привычного нам на поверхности</strong> — невесомость там не из-за отсутствия гравитации! Секрет в огромной горизонтальной скорости (~7,66 км/с): спутник постоянно «падает» на Землю, но Земля под ним закругляется с точно такой же скоростью, поэтому он бесконечно промахивается мимо планеты. Это мысленный опыт «пушки Ньютона» (1687).",
      aEn: "At ISS altitude (420 km), Earth's gravity is still <strong>88% as strong as on the ground</strong>! Weightlessness is continuous free-fall: moving sideways at ~7.66 km/s, a satellite falls toward Earth at the exact rate Earth's surface curves away beneath it — Newton's famous cannonball thought experiment (1687)."
    },
    {
      qRu: "Почему на небе МКС или Starlink внезапно исчезают прямо посреди полёта?",
      qEn: "Why do the ISS or Starlink suddenly vanish mid-sky at night?",
      aRu: "Спутники не светятся сами — мы видим солнечный свет, отражённый от их солнечных панелей и корпуса. Когда аппарат влетает в <strong>конус тени Земли</strong>, Солнце для него мгновенно «заходит» за горизонт, и он гаснет в небе за пару секунд, хотя физически продолжает лететь дальше. Именно поэтому видимые пролёты бывают в первые часы после заката и перед рассветом.",
      aEn: "Satellites don't emit light — we see sunlight glinting off their solar arrays and hulls. When a spacecraft flies into <strong>Earth's shadow cone</strong>, the Sun sets behind Earth for it and it fades out in seconds while continuing its orbit."
    },
    {
      qRu: "На орбите больше 9 000 спутников — почему они не сталкиваются каждый день?",
      qEn: "With 9,000+ active satellites, why don't they collide every day?",
      aRu: "Космос колоссален: площадь сферы на высоте 550 км превышает 600 млн км² (больше поверхности всей Земли). Даже при 10 000 спутников на один аппарат в среднем приходится десятки тысяч квадратных километров пространства, плюс орбиты эшелонированы по высотам (540, 550, 560, 1 200 км). Однако на скоростях ~7,5 км/с опасные сближения всё же случаются — службы слежения (18 SDS, ЦНИИмаш) предупреждают операторов, и спутники выполняют автоматические манёвры уклонения.",
      aEn: "Space is vast: the spherical shell at 550 km covers >600 million km², and constellations are layered into distinct altitude shells. Still, at ~7.5 km/s relative speeds, conjunctions do happen — space surveillance networks warn operators so spacecraft can execute automated collision-avoidance maneuvers."
    },
    {
      qRu: "Что происходит со спутником, когда у него заканчивается топливо или срок службы?",
      qEn: "What happens to a satellite when it runs out of fuel?",
      aRu: "Зависит от высоты. Низкоорбитальные аппараты (LEO) специально тормозят двигателями (или они сами тормозятся об остатки верхней атмосферы), после чего полностью сгорают в плотных слоях атмосферы — по современным правилам это должно происходить не дольше чем за 5 лет после окончания миссии. А геостационарные спутники (35 786 км) спускать вниз слишком дорого по топливу, поэтому на остатках запаса их поднимают на <strong>орбиту захоронения</strong> (~300 км выше ГСО), освобождая ценную ячейку в поясе Кларка.",
      aEn: "LEO spacecraft deorbit and burn up completely in Earth's atmosphere (modern rules target within 5 years of end-of-mission). Geostationary satellites (35,786 km) require too much delta-v to deorbit, so they boost ~300 km higher into a <strong>graveyard orbit</strong> to free their valuable Clarke Belt slot."
    },
    {
      qRu: "Как аппараты на обратной стороне Луны передают данные на Землю?",
      qEn: "How do spacecraft on the Moon's far side talk to Earth?",
      aRu: "Луна всегда повёрнута к Земле одной стороной, поэтому с обратной стороны наша планета никогда не видна — прямая радиосвязь физически невозможна (3 474 км лунного камня полностью блокируют сигнал). Для связи используют спутники-ретрансляторы, которые одновременно «видят» и обратную сторону Луны, и Землю: китайские <strong>«Цюэцяо-1»</strong> (в точке Лагранжа L2) и <strong>«Цюэцяо-2»</strong> (на 24-часовой эллиптической орбите). Вы можете увидеть «Цюэцяо-2» прямо в лунном режиме ORBITA!",
      aEn: "The Moon is tidally locked, so 3,474 km of lunar rock blocks direct radio signals from the far side. Missions rely on relay satellites that see both Earth and the far side simultaneously — China's <strong>Queqiao-1</strong> (Earth-Moon L2) and <strong>Queqiao-2</strong> (24h frozen elliptical orbit), which you can inspect live in ORBITA's Moon mode!"
    },
    {
      qRu: "Зачем навигационным спутникам (GPS / ГЛОНАСС) теория относительности Эйнштейна?",
      qEn: "Why do GPS and GLONASS need Einstein's relativity?",
      aRu: "Специальная теория относительности замедляет часы на быстро летящем спутнике (~3,9 км/с) на ~7 микросекунд в сутки, а общая теория относительности ускоряет их из-за более слабой гравитации на высоте ~20 000 км на ~45 микросекунд в сутки. Итоговая разница — <strong>+38 микросекунд каждые сутки</strong>. Поскольку радиосигнал за 1 микросекунду проходит 300 метров, без релятивистской поправки навигатор ошибался бы на ~11 км уже через день!",
      aEn: "Special relativity slows satellite clocks (~3.9 km/s) by ~7 µs/day, while general relativity speeds them up in weaker gravity (~20,000 km) by ~45 µs/day — a net <strong>+38 µs/day</strong>. Since light travels 300 m per microsecond, ignoring relativity would add ~11 km of positioning error every single day."
    },
    {
      qRu: "Кто решает, на какой орбите и на какой частоте может летать спутник?",
      qEn: "Who decides which orbits and radio frequencies a satellite can use?",
      aRu: "Радиочастотный спектр и позиции на геостационарной орбите — ограниченный общемировой ресурс. Их распределяет специализированное учреждение ООН — <strong>Международный союз электросвязи (МСЭ / ITU)</strong> в Женеве, чтобы спутники разных стран не глушили друг друга. Вы можете найти штаб-квартиру МСЭ и 7 главных ЦУПов мира прямо на 3D-глобусе Земли в ORBITA!",
      aEn: "Radio spectrum and geostationary slots are finite global resources coordinated by the UN's <strong>International Telecommunication Union (ITU)</strong> in Geneva so satellites don't interfere with one another. You can click the ITU headquarters and 7 major Mission Control Centers right on ORBITA's 3D Earth!"
    }
  ];

  // State
  let activeSubTab = "overview";
  let activeEraFilter = "all";
  let currentSys = null;
  let onJumpFilterCb = null;
  let growthHoverIdx = -1;
  let physicsAltKm = 550;
  let physicsRaf = 0;
  let physicsPhase = 0;
  let physicsLastT = 0;
  let bound = false;

  function computeOrbitPhysics(altKm) {
    const r = R_EARTH + altKm;
    const vKmS = Math.sqrt(MU_EARTH / r);
    const periodSec = 2.0 * Math.PI * Math.sqrt((r * r * r) / MU_EARTH);
    const orbitsPerDay = 86400.0 / periodSec;
    const rttMs = (2.0 * altKm / C_LIGHT) * 1000.0;
    const cosTheta = Math.min(1.0, R_EARTH / r);
    const surfacePct = 0.5 * (1.0 - cosTheta) * 100.0;
    const gravityPct = (R_EARTH / r) * (R_EARTH / r) * 100.0;
    const horizonKm = Math.sqrt(Math.max(0, r * r - R_EARTH * R_EARTH));
    return { r, vKmS, periodSec, orbitsPerDay, rttMs, surfacePct, gravityPct, horizonKm };
  }

  function formatPeriod(sec, en) {
    if (sec < 7200) {
      return `${(sec / 60).toFixed(1)} ${en ? "min" : "мин"}`;
    }
    const hrs = Math.floor(sec / 3600);
    const mins = Math.round((sec % 3600) / 60);
    return en ? `${hrs}h ${mins}m` : `${hrs} ч ${mins} мин`;
  }

  function formatOrbitClass(altKm, en) {
    if (altKm < 2000) return en ? "LEO · Low Earth Orbit" : "НОО (LEO) · Низкая орбита";
    if (Math.abs(altKm - 35786) < 600) return en ? "GEO · Geostationary (Clarke Belt)" : "ГСО (GEO) · Геостационарная";
    return en ? "MEO · Medium Earth Orbit" : "СОО (MEO) · Средняя орбита";
  }

  function getNearestMilestone(year) {
    let best = ERA_MILESTONES[0];
    let bestDiff = Math.abs(year - best.year);
    for (const m of ERA_MILESTONES) {
      const d = Math.abs(year - m.year);
      if (d < bestDiff) { bestDiff = d; best = m; }
    }
    return best;
  }

  // Interactive Growth Chart (upgrades #history-chart-canvas with hover crosshair + milestone tooltip!)
  function drawInteractiveGrowthChart() {
    const hc = document.getElementById("history-chart-canvas");
    if (!hc || !currentSys || !currentSys.history) return;
    const en = isEn();
    const dpr = window.devicePixelRatio || 1;
    const w = hc.clientWidth || 480;
    const h = hc.clientHeight || 220;
    hc.width = w * dpr;
    hc.height = h * dpr;
    const ctx = hc.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const hist = currentSys.history;
    const maxV = Math.max(...hist.map((x) => x[1]));
    const padL = 46, padR = 16, padT = 18, padB = 28;
    const cw = w - padL - padR;
    const ch = h - padT - padB;

    ctx.strokeStyle = "rgba(255,255,255,0.09)";
    ctx.fillStyle = "#9ab0d0";
    ctx.font = "11px monospace";
    for (let g = 0; g <= 4; g++) {
      const y = padT + (g / 4) * ch;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      const val = Math.round(maxV * (1 - g / 4));
      ctx.fillText(val >= 1000 ? (val / 1000).toFixed(1) + "k" : String(val), 4, y + 4);
    }

    const pts = hist.map((pt, idx) => ({
      yr: pt[0],
      val: pt[1],
      x: padL + (idx / (hist.length - 1)) * cw,
      y: padT + ch - (pt[1] / maxV) * ch
    }));

    ctx.beginPath();
    pts.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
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

    // Subtle milestone dots on the curve
    for (const m of ERA_MILESTONES) {
      let nearest = pts[0];
      for (const p of pts) {
        if (Math.abs(p.yr - m.year) < Math.abs(nearest.yr - m.year)) nearest = p;
      }
      ctx.beginPath();
      ctx.arc(nearest.x, nearest.y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 224, 102, 0.72)";
      ctx.fill();
    }

    for (const yr of [1957, 1975, 1995, 2015, 2026]) {
      const x = padL + ((yr - 1957) / (2026 - 1957)) * cw;
      ctx.fillStyle = "#9ab0d0";
      ctx.fillText(String(yr), x - 14, h - 8);
    }

    // Active hover crosshair & callout
    const tipEl = document.getElementById("kh-growth-tip");
    if (growthHoverIdx >= 0 && growthHoverIdx < pts.length) {
      const hp = pts[growthHoverIdx];
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(255, 224, 102, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hp.x, padT);
      ctx.lineTo(hp.x, padT + ch);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffe066";
      ctx.fill();
      ctx.strokeStyle = "#081020";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (tipEl) {
        const ms = getNearestMilestone(hp.yr);
        const unit = en ? "active satellites" : "активных спутников";
        tipEl.innerHTML = `<strong>${hp.yr}</strong> · <span style="color:#00e5ff;font-family:var(--font-mono)">${hp.val.toLocaleString(nLoc())}</span> ${unit} <span class="kh-tip-sep">|</span> <span style="color:#ffe066">${en ? ms.en : ms.ru}</span>`;
      }
    } else if (tipEl) {
      tipEl.textContent = en
        ? "Hover or touch the chart to inspect any year from Sputnik-1 (1957) to 2026."
        : "Наведите курсор или проведите по графику, чтобы изучить любой год от Спутника-1 (1957) до 2026.";
    }
  }

  // Interactive Country Share Donut + Orbit Regime Breakdown
  function renderOverviewExtras() {
    if (!currentSys) return;
    const en = isEn();
    const N = currentSys.count;
    const isMoon = currentSys.bodyId === "moon";

    // 1. Live KPI Strip
    const kpiEl = document.getElementById("kh-kpi-strip");
    if (kpiEl) {
      let leoCnt = 0;
      for (let i = 0; i < N; i++) if (currentSys.orbitClass[i] === 0) leoCnt++;
      const leoPct = N > 0 ? Math.round((leoCnt / N) * 100) : 0;
      const cards = isMoon
        ? [
            { val: String(N), lbl: en ? "Active lunar spacecraft" : "Активных КА у Луны", sub: en ? "LRO, Queqiao-2, Danuri, CAPSTONE..." : "LRO, Цюэцяо-2, Danuri, CAPSTONE..." },
            { val: "1 737,4 км", lbl: en ? "Mean lunar radius" : "Средний радиус Луны", sub: en ? "3.67× smaller than Earth" : "в 3,67× меньше Земли" },
            { val: "1,68 км/с", lbl: en ? "1st cosmic velocity (LLO)" : "1-я космическая (НЛО)", sub: en ? "vs 7.66 km/s in Earth LEO" : "против 7,66 км/с на НОО Земли" },
            { val: "384 400 км", lbl: en ? "Mean Earth–Moon distance" : "Среднее расстояние до Земли", sub: en ? "Radio ping RTT ~2.56 sec" : "Задержка радиосигнала ~2,56 с" }
          ]
        : [
            { val: N.toLocaleString(nLoc()), lbl: en ? "Satellites in live 3D" : "Спутников в 3D-каталоге", sub: en ? "Real orbital regimes & TLE sync" : "Реальные орбиты и синхронизация TLE" },
            { val: `${leoPct}%`, lbl: en ? "Share in Low Earth Orbit" : "Доля на низкой орбите (LEO)", sub: en ? "< 2,000 km altitude" : "высота ниже 2 000 км" },
            { val: "7,61 км/с", lbl: en ? "Typical LEO speed" : "Типичная скорость на LEO", sub: en ? "~27,400 km/h · ~95 min/orbit" : "~27 400 км/ч · ~95 мин/виток" },
            { val: "69 лет", lbl: en ? "Age of the Space Era" : "Возраст космической эры", sub: en ? "Since Sputnik-1 (Oct 4, 1957)" : "со Спутника-1 (4 октября 1957)" }
          ];
      kpiEl.innerHTML = cards.map((c) => `
        <div class="kh-kpi-card">
          <div class="kh-kpi-val">${c.val}</div>
          <div class="kh-kpi-lbl">${c.lbl}</div>
          <div class="kh-kpi-sub">${c.sub}</div>
        </div>
      `).join("");
    }

    // 2. Orbit Regimes Live Breakdown
    const regEl = document.getElementById("kh-regime-bars");
    if (regEl) {
      const counts = [0, 0, 0, 0];
      for (let i = 0; i < N; i++) {
        const oc = currentSys.orbitClass[i];
        if (oc >= 0 && oc < 4) counts[oc]++;
      }
      const defs = isMoon
        ? [
            { idx: 0, name: en ? "LLO · Low Lunar (<500 km)" : "НЛО · Низкая лунная (<500 км)", color: "#59e0ff", info: en ? "LRO, Chandrayaan-2, Danuri · ~2h orbit" : "LRO, Чандраян-2, Danuri · виток ~2 ч" },
            { idx: 1, name: en ? "ELFO · Elliptical Relay" : "Эллиптическая ретрансляция", color: "#ffc747", info: en ? "Queqiao-2 (24h), Tiandu-1/2" : "Цюэцяо-2 (24 ч), Тяньду-1/2" },
            { idx: 2, name: en ? "NRHO / DRO · Cislunar" : "Гало NRHO и DRO", color: "#c285ff", info: en ? "CAPSTONE (~7d), ARTEMIS, DRO-A/B" : "CAPSTONE (~7 сут), ARTEMIS, DRO-A/B" }
          ]
        : [
            { idx: 0, name: en ? "LEO · Low Earth (160–2,000 km)" : "НОО (LEO) · 160–2 000 км", color: "#00e5ff", info: en ? "90–127 min · RTT 3–15 ms · ISS, Starlink, OneWeb" : "90–127 мин · пинг 3–15 мс · МКС, Starlink, OneWeb" },
            { idx: 1, name: en ? "MEO · Medium (2,000–35,786 km)" : "СОО (MEO) · 2 000–35 786 км", color: "#3df094", info: en ? "11–14 h · GLONASS, GPS, Galileo, BeiDou" : "11–14 ч · ГЛОНАСС, GPS, Galileo, BeiDou" },
            { idx: 2, name: en ? "GEO · Geostationary (35,786 km)" : "ГСО (GEO) · 35 786 км", color: "#57a3ff", info: en ? "23h 56m · RTT ~240 ms · Express, Yamal, GOES" : "23 ч 56 м · пинг ~240 мс · Экспресс, Ямал, GOES" },
            { idx: 3, name: en ? "HEO · Highly Elliptical (Molniya/Tundra)" : "ВЭО (HEO) · Молния / Арктика-М", color: "#ff8a4c", info: en ? "12–24 h · Arctic weather & polar comms" : "12–24 ч · Арктика-М, полярная связь и метео" }
          ];
      const satUnit = en ? "sats" : "КА";
      regEl.innerHTML = defs.map((d) => {
        const cnt = counts[d.idx] || 0;
        const pct = N > 0 ? (cnt / N) * 100 : 0;
        return `
          <div class="kh-reg-item">
            <div class="kh-reg-head">
              <span style="color:#fff;font-weight:500;">${d.name}</span>
              <span style="font-family:var(--font-mono);color:${d.color};">${cnt.toLocaleString(nLoc())} ${satUnit} (${pct.toFixed(1)}%)</span>
            </div>
            <div class="cbar-track"><div class="cbar-fill" style="width:${Math.max(1.5, pct)}%;background:${d.color};"></div></div>
            <div class="kh-reg-meta">${d.info}</div>
          </div>
        `;
      }).join("");
    }

    // 3. Country Share Donut Canvas
    const dc = document.getElementById("kh-country-donut");
    const dl = document.getElementById("kh-country-legend");
    if (dc && dl) {
      const cMap = new Map();
      for (let i = 0; i < N; i++) {
        const cc = currentSys.countries[i] || "OTHER";
        cMap.set(cc, (cMap.get(cc) || 0) + 1);
      }
      const sorted = Array.from(cMap.entries()).sort((a, b) => b[1] - a[1]);
      const top = sorted.slice(0, 5);
      const rest = sorted.slice(5).reduce((s, x) => s + x[1], 0);
      if (rest > 0) top.push(["OTHER", rest]);

      const LABELS = {
        US: en ? "🇺🇸 USA" : "🇺🇸 США",
        CN: en ? "🇨🇳 China" : "🇨🇳 Китай",
        UK: en ? "🇬🇧 United Kingdom" : "🇬🇧 Великобритания",
        RU: en ? "🇷🇺 Russia" : "🇷🇺 Россия",
        EU: en ? "🇪🇺 Europe (ESA/EU)" : "🇪🇺 Европа (ESA/ЕС)",
        IN: en ? "🇮🇳 India" : "🇮🇳 Индия",
        JP: en ? "🇯🇵 Japan" : "🇯🇵 Япония",
        KR: en ? "🇰🇷 South Korea" : "🇰🇷 Юж. Корея",
        OTHER: en ? "🌐 Other nations" : "🌐 Другие страны"
      };
      const COLORS = ["#57a3ff", "#ff6b6b", "#ff9e38", "#00e5ff", "#3df094", "#c27aff"];

      const dpr = window.devicePixelRatio || 1;
      const size = 148;
      dc.width = size * dpr;
      dc.height = size * dpr;
      const ctx = dc.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2, cy = size / 2, rOut = 62, rIn = 40;
      let startAng = -Math.PI / 2;
      top.forEach(([cc, cnt], idx) => {
        const sweep = (cnt / Math.max(1, N)) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rOut, startAng, startAng + sweep);
        ctx.arc(cx, cy, rIn, startAng + sweep, startAng, true);
        ctx.closePath();
        ctx.fillStyle = COLORS[idx % COLORS.length];
        ctx.fill();
        startAng += sweep;
      });

      ctx.fillStyle = "#ffffff";
      ctx.font = "600 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(N.toLocaleString(nLoc()), cx, cy + 2);
      ctx.fillStyle = "#9ab0d0";
      ctx.font = "10px sans-serif";
      ctx.fillText(en ? "ACTIVE" : "АКТИВНЫХ", cx, cy + 16);

      dl.innerHTML = top.map(([cc, cnt], idx) => {
        const pct = ((cnt / Math.max(1, N)) * 100).toFixed(1);
        const col = COLORS[idx % COLORS.length];
        return `
          <div class="kh-donut-row">
            <span class="kh-donut-dot" style="background:${col};"></span>
            <span class="kh-donut-name">${LABELS[cc] || cc}</span>
            <span class="kh-donut-val">${cnt.toLocaleString(nLoc())} (${pct}%)</span>
          </div>
        `;
      }).join("");
    }
  }

  // Render History & Future Pane
  function renderHistoryPane() {
    const grid = document.getElementById("kh-history-grid");
    if (!grid) return;
    const en = isEn();
    const list = activeEraFilter === "all"
      ? HISTORY_CHAPTERS
      : HISTORY_CHAPTERS.filter((c) => c.era === activeEraFilter);

    grid.innerHTML = list.map((ch) => `
      <article class="kh-story-card" style="--kh-accent:${ch.accent};">
        <div class="kh-story-top">
          <span class="kh-story-year">${ch.year}</span>
          <span class="kh-story-tag">${en ? ch.tagEn : ch.tagRu}</span>
        </div>
        <h4 class="kh-story-title">${ch.icon} ${en ? ch.titleEn : ch.titleRu}</h4>
        <p class="kh-story-body">${en ? ch.bodyEn : ch.bodyRu}</p>
        <div class="kh-story-fact">${en ? ch.factEn : ch.factRu}</div>
      </article>
    `).join("");
  }

  // Render Interactive Orbital Physics Lab
  function updatePhysicsReadout() {
    const en = isEn();
    const p = computeOrbitPhysics(physicsAltKm);
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    set("kh-phys-alt-val", `${Math.round(physicsAltKm).toLocaleString(nLoc())} ${en ? "km" : "км"}`);
    set("kh-phys-regime", formatOrbitClass(physicsAltKm, en));
    set("kh-phys-vel", `${p.vKmS.toFixed(2)} ${en ? "km/s" : "км/с"} (${Math.round(p.vKmS * 3600).toLocaleString(nLoc())} ${en ? "km/h" : "км/ч"})`);
    set("kh-phys-period", formatPeriod(p.periodSec, en));
    set("kh-phys-revs", `${p.orbitsPerDay.toFixed(2)} / ${en ? "day" : "сут"}`);
    set("kh-phys-rtt", `${p.rttMs.toFixed(1)} ${en ? "ms" : "мс"}`);
    set("kh-phys-vis", `${p.surfacePct.toFixed(1)}% ${en ? "of Earth" : "Земли"}`);
    set("kh-phys-grav", `${p.gravityPct.toFixed(1)}% g`);
  }

  function drawPhysicsCanvas(dtSec) {
    const c = document.getElementById("kh-phys-canvas");
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth || 380;
    const h = c.clientHeight || 260;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const p = computeOrbitPhysics(physicsAltKm);
    // Relative visual angular speed (faster in LEO, slower in GEO, realistic Kepler feel!)
    const angSpeed = (86400 / p.periodSec) * 0.14;
    physicsPhase = (physicsPhase + dtSec * angSpeed) % (Math.PI * 2);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.min(w, h) * 0.43;

    // Smooth scale so Earth is clearly visible at both 420 km and 35,786 km
    const ratio = p.r / R_EARTH; // 1.03 .. 6.61
    const earthPx = Math.max(18, Math.min(maxR * 0.72, maxR / Math.pow(ratio, 0.78)));
    const orbitPx = Math.min(maxR, earthPx * Math.pow(ratio, 0.78));

    // Subtle reference rings (LEO 550 & GEO 35,786)
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Active orbit ring glow
    ctx.beginPath();
    ctx.arc(cx, cy, orbitPx, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const sx = cx + Math.cos(physicsPhase) * orbitPx;
    const sy = cy + Math.sin(physicsPhase) * orbitPx;

    // Exact geometric radio visibility cone tangent to Earth sphere!
    const alpha = Math.asin(Math.min(0.995, earthPx / Math.max(earthPx + 0.5, orbitPx)));
    const angToEarth = Math.atan2(cy - sy, cx - sx);
    const tanLen = Math.sqrt(Math.max(0, orbitPx * orbitPx - earthPx * earthPx));
    const t1x = sx + Math.cos(angToEarth - alpha) * tanLen;
    const t1y = sy + Math.sin(angToEarth - alpha) * tanLen;
    const t2x = sx + Math.cos(angToEarth + alpha) * tanLen;
    const t2y = sy + Math.sin(angToEarth + alpha) * tanLen;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(t1x, t1y);
    ctx.lineTo(t2x, t2y);
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 229, 255, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.32)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Earth atmosphere halo
    const atmo = ctx.createRadialGradient(cx, cy, earthPx * 0.9, cx, cy, earthPx * 1.25);
    atmo.addColorStop(0, "rgba(64, 180, 255, 0.35)");
    atmo.addColorStop(1, "rgba(64, 180, 255, 0.0)");
    ctx.beginPath();
    ctx.arc(cx, cy, earthPx * 1.25, 0, Math.PI * 2);
    ctx.fillStyle = atmo;
    ctx.fill();

    // Earth body
    const eGrad = ctx.createRadialGradient(cx - earthPx * 0.3, cy - earthPx * 0.3, earthPx * 0.1, cx, cy, earthPx);
    eGrad.addColorStop(0, "#3ca4ff");
    eGrad.addColorStop(0.65, "#15498c");
    eGrad.addColorStop(1, "#071a38");
    ctx.beginPath();
    ctx.arc(cx, cy, earthPx, 0, Math.PI * 2);
    ctx.fillStyle = eGrad;
    ctx.fill();

    // Highlighted visible arc on Earth's surface
    const a1 = Math.atan2(t1y - cy, t1x - cx);
    const a2 = Math.atan2(t2y - cy, t2x - cx);
    ctx.beginPath();
    ctx.arc(cx, cy, earthPx + 1.5, a2, a1);
    ctx.strokeStyle = "#3df094";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Satellite glow + icon dot
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 224, 102, 0.28)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe066";
    ctx.fill();
  }

  function startPhysicsLoop() {
    if (physicsRaf) return;
    physicsLastT = performance.now();
    const step = (now) => {
      const overlay = document.getElementById("analytics-overlay");
      if (!overlay || !overlay.classList.contains("open") || activeSubTab !== "physics") {
        physicsRaf = 0;
        return;
      }
      const dt = Math.min(0.05, (now - physicsLastT) / 1000);
      physicsLastT = now;
      drawPhysicsCanvas(dt);
      physicsRaf = requestAnimationFrame(step);
    };
    physicsRaf = requestAnimationFrame(step);
  }

  // Render Missions Guide Pane
  function renderGuidePane() {
    const grid = document.getElementById("kh-guide-grid");
    if (!grid) return;
    const en = isEn();
    grid.innerHTML = MISSION_TYPES.map((m) => `
      <div class="kh-guide-card" style="--kh-accent:${m.accent};">
        <div class="kh-guide-head">
          <span class="kh-guide-icon">${m.icon}</span>
          <div>
            <div class="kh-guide-title">${en ? m.titleEn : m.titleRu}</div>
            <div class="kh-guide-alt">${en ? m.altEn : m.altRu}</div>
          </div>
        </div>
        <p class="kh-guide-desc">${en ? m.descEn : m.descRu}</p>
        <div class="kh-guide-ex">${en ? m.exEn : m.exRu}</div>
        <button class="btn-action kh-jump-btn" data-jump-body="${m.body}" data-jump-filter="${m.filterKey}">
          ${m.body === "moon"
            ? (en ? "🌙 Fly to 3D Moon →" : "🌙 Перелететь к 3D-Луне →")
            : (en ? "🌍 Show on 3D Globe →" : "🌍 Показать на 3D-глобусе →")}
        </button>
      </div>
    `).join("");

    grid.querySelectorAll(".kh-jump-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (onJumpFilterCb) {
          onJumpFilterCb(btn.dataset.jumpBody, btn.dataset.jumpFilter);
        }
      });
    });
  }

  // Render Myths & FAQ Pane
  function renderFaqPane() {
    const list = document.getElementById("kh-faq-list");
    if (!list) return;
    const en = isEn();
    list.innerHTML = FAQ_ITEMS.map((item, idx) => `
      <details class="kh-faq-item" ${idx === 0 ? "open" : ""}>
        <summary class="kh-faq-q">${en ? item.qEn : item.qRu}</summary>
        <div class="kh-faq-a">${en ? item.aEn : item.aRu}</div>
      </details>
    `).join("");
  }

  function switchSubTab(tab) {
    activeSubTab = tab;
    document.querySelectorAll("[data-kh-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.khTab === tab);
    });
    document.querySelectorAll(".kh-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `kh-pane-${tab}`);
    });
    if (tab === "overview") {
      drawInteractiveGrowthChart();
      renderOverviewExtras();
    } else if (tab === "history") {
      renderHistoryPane();
    } else if (tab === "physics") {
      updatePhysicsReadout();
      startPhysicsLoop();
    } else if (tab === "guide") {
      renderGuidePane();
    } else if (tab === "faq") {
      renderFaqPane();
    }
  }

  function bindEventsOnce() {
    if (bound) return;
    bound = true;

    // Sub-tabs
    document.querySelectorAll("[data-kh-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchSubTab(btn.dataset.khTab));
    });

    // Era filter buttons
    document.querySelectorAll("[data-kh-era]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeEraFilter = btn.dataset.khEra;
        document.querySelectorAll("[data-kh-era]").forEach((b) => b.classList.toggle("active", b === btn));
        renderHistoryPane();
      });
    });

    // Interactive hover on Growth Chart
    const hc = document.getElementById("history-chart-canvas");
    if (hc) {
      const handleMove = (clientX) => {
        if (!currentSys || !currentSys.history) return;
        const rect = hc.getBoundingClientRect();
        const padL = 46, padR = 16;
        const cw = Math.max(1, rect.width - padL - padR);
        const rel = Math.max(0, Math.min(1, (clientX - rect.left - padL) / cw));
        const idx = Math.round(rel * (currentSys.history.length - 1));
        if (idx !== growthHoverIdx) {
          growthHoverIdx = idx;
          drawInteractiveGrowthChart();
        }
      };
      hc.addEventListener("pointermove", (e) => handleMove(e.clientX));
      hc.addEventListener("pointerdown", (e) => handleMove(e.clientX));
      hc.addEventListener("pointerleave", () => {
        growthHoverIdx = -1;
        drawInteractiveGrowthChart();
      });
    }

    // Physics altitude slider (logarithmic mapping 0..1000 -> 200..36000 km for crisp LEO & GEO control!)
    const slider = document.getElementById("kh-phys-slider");
    const minLog = Math.log(200);
    const maxLog = Math.log(36000);
    const altToSlider = (km) => Math.round(((Math.log(Math.max(200, Math.min(36000, km))) - minLog) / (maxLog - minLog)) * 1000);
    const sliderToAlt = (val) => Math.exp(minLog + (val / 1000) * (maxLog - minLog));

    if (slider) {
      slider.value = String(altToSlider(physicsAltKm));
      slider.addEventListener("input", () => {
        physicsAltKm = sliderToAlt(parseFloat(slider.value));
        updatePhysicsReadout();
      });
    }
    document.querySelectorAll("[data-kh-alt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        physicsAltKm = parseFloat(btn.dataset.khAlt) || 550;
        if (slider) slider.value = String(altToSlider(physicsAltKm));
        updatePhysicsReadout();
      });
    });
  }

  window.OrbitaKnowledgeHub = {
    init(onJumpFilter) {
      onJumpFilterCb = onJumpFilter;
      bindEventsOnce();
    },
    refresh(sys) {
      currentSys = sys;
      bindEventsOnce();
      switchSubTab(activeSubTab);
    }
  };
})();
