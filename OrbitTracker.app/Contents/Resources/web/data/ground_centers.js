/* ============================================================================
 * ORBITA — World Orbit Regulator (ITU) & Iconic Mission Control Centers (MCCs)
 * Real landmark complexes & flight control halls clickable directly on 3D Earth.
 * Classic non-module script (100% file:// compatible).
 * ============================================================================ */

(function () {
  "use strict";

  const ORBIT_REGULATION_GUIDE = {
    ru: {
      title: "⚖️ Как распределяют орбиты и частоты в мире?",
      intro: "Единого «мирового ГАИ» в космосе нет — но запустить спутник просто так нельзя. Работает трёхуровневая система:",
      steps: [
        {
          badge: "1. МСЭ / ITU (ООН, Женева)",
          text: "Распределяет радиочастоты и орбитальные позиции на ГСО (35 786 км) по правилу «первый подал заявку — первый получил» (First-Come, First-Served) и принципу «используй или потеряешь»."
        },
        {
          badge: "2. Национальный регулятор",
          text: "Оператор подаёт заявку через свою страну: в США — FCC (связь/орбиты) и FAA (пуски), в России — ГКРЧ и Роскосмос, в Китае — MIIT и CNSA, в Европе — национальные ведомства + ESA."
        },
        {
          badge: "3. Контроль сближений (SSA)",
          text: "На низкой орбите (LEO) жёстких слотов нет — операторы (SpaceX, Бюро 1440 и др.) сами согласуют высоты и получают предупреждения об опасных сближениях от Space-Track (США) и АСПОС ОКП (Россия)."
        }
      ]
    },
    en: {
      title: "⚖️ How Are Orbits & Frequencies Allocated Globally?",
      intro: "There is no single 'space traffic police', yet no one can simply launch wherever they like. A 3-tier system governs orbital slots:",
      steps: [
        {
          badge: "1. ITU (United Nations, Geneva)",
          text: "Coordinates radio spectrum and geostationary (GEO, 35,786 km) orbital slots worldwide on a 'first-come, first-served' and 'use it or lose it' milestone basis."
        },
        {
          badge: "2. National Regulators",
          text: "Operators file through their home country: FCC (spectrum/orbits) & FAA (launches) in the US; SCRF & Roscosmos in Russia; MIIT & CNSA in China; national agencies & ESA in Europe."
        },
        {
          badge: "3. Conjunction & Debris Tracking",
          text: "Low Earth Orbit (LEO) has no fixed slots — operators (SpaceX, Buro 1440, OneWeb, etc.) coordinate altitudes and act on collision alerts from Space-Track (US) and ASPOS OKP (Russia)."
        }
      ]
    }
  };

  const GROUND_CENTERS = [
    {
      id: "itu",
      kind: "regulator",
      lat: 46.2216,
      lon: 6.1372,
      icon: "🏛",
      color: "#ffcf5c",
      filterKey: null,
      photos: {
        ext: "./assets/centers/itu_ext.jpg",
        int: "./assets/centers/itu_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%9C%D0%B5%D0%B6%D0%B4%D1%83%D0%BD%D0%B0%D1%80%D0%BE%D0%B4%D0%BD%D1%8B%D0%B9_%D1%81%D0%BE%D1%8E%D0%B7_%D1%8D%D0%BB%D0%B5%D0%BA%D1%82%D1%80%D0%BE%D1%81%D0%B2%D1%8F%D0%B7%D0%B8",
      enWikiUrl: "https://en.wikipedia.org/wiki/International_Telecommunication_Union",
      ru: {
        shortLabel: "МСЭ (ITU) · Женева",
        name: "Международный союз электросвязи (МСЭ / ITU)",
        city: "🇨🇭 Женева, Швейцария · башня Монбрийан",
        role: "Мировой координатор орбит и радиочастот (ООН)",
        controls: "ГСО-слоты (35 786 км), международный реестр частот всех спутниковых группировок мира (Starlink, Бюро 1440, OneWeb, ГЛОНАСС, GPS и др.)",
        summary: "Главный международный орган ООН, куда страны обязаны подавать заявки на радиочастоты и орбитальные параметры перед запуском любого спутника. Именно здесь согласовывают, чтобы аппараты разных стран не глушили друг друга помехами.",
        highlight: "Башня ITU в квартале международных организаций в Женеве — место проведения Всемирных конференций радиосвязи (WRC), где раз в 4 года обновляют Регламент радиосвязи."
      },
      en: {
        shortLabel: "ITU HQ · Geneva",
        name: "International Telecommunication Union (ITU)",
        city: "🇨🇭 Geneva, Switzerland · Montbrillant Tower",
        role: "UN Global Coordinator of Orbits & Radio Spectrum",
        controls: "GEO orbital slots (35,786 km) & Master International Frequency Register for all global constellations (Starlink, Buro 1440, OneWeb, GPS, GLONASS, etc.)",
        summary: "The UN specialized agency where every nation files orbital parameters and radio frequency allocations before launching satellites, ensuring spacecraft do not cause harmful radio interference.",
        highlight: "Home to the World Radiocommunication Conference (WRC), where global spectrum treaties are updated every 4 years."
      }
    },
    {
      id: "roscosmos",
      kind: "mcc",
      lat: 55.9154,
      lon: 37.8087,
      icon: "📡",
      color: "#ff6b63",
      filterKey: "russia_all",
      photos: {
        ext: "./assets/centers/roscosmos_ext.jpg",
        int: "./assets/centers/roscosmos_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%A6%D0%B5%D0%BD%D1%82%D1%80_%D1%83%D0%BF%D1%80%D0%B0%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F_%D0%BF%D0%BE%D0%BB%D1%91%D1%82%D0%B0%D0%BC%D0%B8",
      enWikiUrl: "https://en.wikipedia.org/wiki/RKA_Mission_Control_Center",
      ru: {
        shortLabel: "ЦУП · Королёв",
        name: "ЦУП Роскосмоса (ЦНИИмаш)",
        city: "🇷🇺 Королёв, Московская область",
        role: "Главный центр управления полётами России",
        controls: "Российский сегмент МКС, корабли «Союз» и «Прогресс», аппараты ДЗЗ и научные миссии; рядом действует ГИАЦ АСПОС ОКП (контроль сближений)",
        summary: "Легендарный ЦУП, открытый в 1960 году (корпус № 100 ЦНИИмаш). Отсюда управляли станциями «Салют», «Мир», «Бураном», а сегодня круглосуточно ведут российский сегмент МКС и пилотируемые корабли.",
        highlight: "Знаменитый Главный зал с огромной картой трассы полёта МКС на стене — один из самых узнаваемых залов управления в мире."
      },
      en: {
        shortLabel: "TsUP · Korolev",
        name: "Roscosmos Mission Control Center (TsUP)",
        city: "🇷🇺 Korolev, Moscow Region, Russia",
        role: "Russia's Primary Human Spaceflight Control Center",
        controls: "ISS Russian Orbital Segment, Soyuz & Progress spacecraft, Earth observation & science missions; hosts ASPOS OKP space debris monitoring",
        summary: "Established in 1960 at TsNIIMash Building 100. Directed Salyut, Mir, and Buran missions, and today operates Russia's ISS segment and crewed flights 24/7.",
        highlight: "Its iconic Main Control Hall features a wall-sized world map tracking the ISS ground track in real time."
      }
    },
    {
      id: "nasa_jsc",
      kind: "mcc",
      lat: 29.5586,
      lon: -95.0890,
      icon: "📡",
      color: "#74c2ff",
      filterKey: "stations",
      photos: {
        ext: "./assets/centers/nasa_ext.jpg",
        int: "./assets/centers/nasa_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%9A%D0%BE%D1%81%D0%BC%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9_%D1%86%D0%B5%D0%BD%D1%82%D1%80_%D0%B8%D0%BC%D0%B5%D0%BD%D0%B8_%D0%9B%D0%B8%D0%BD%D0%B4%D0%BE%D0%BD%D0%B0_%D0%94%D0%B6%D0%BE%D0%BD%D1%81%D0%BE%D0%BD%D0%B0",
      enWikiUrl: "https://en.wikipedia.org/wiki/Christopher_C._Kraft_Jr._Mission_Control_Center",
      ru: {
        shortLabel: "NASA MCC · Хьюстон",
        name: "ЦУП NASA им. Кристофера Крафта (JSC)",
        city: "🇺🇸 Хьюстон, Техас, США · Корпус 30",
        role: "Главный пилотируемый ЦУП NASA («Хьюстон»)",
        controls: "Американский сегмент МКС, миссии Artemis к Луне, исторические полёты «Аполлон» и «Спейс Шаттл»",
        summary: "Тот самый «Хьюстон» из истории космонавтики. Отсюда руководили высадкой на Луну «Аполлона-11», а сегодня в соседних залах Корпуса 30 круглосуточно управляют МКС и лунными кораблями Orion.",
        highlight: "Зал MOCR-2 («Аполлон») полностью отреставрирован как национальный памятник, а этажом выше работает современный зал МКС."
      },
      en: {
        shortLabel: "NASA MCC · Houston",
        name: "NASA Christopher Kraft Mission Control (JSC)",
        city: "🇺🇸 Houston, Texas, USA · Building 30",
        role: "NASA's Primary Human Spaceflight Control ('Houston')",
        controls: "ISS US Orbital Segment, Artemis lunar missions, and historically Apollo & Space Shuttle flights",
        summary: "The world-famous 'Houston' of spaceflight history. Building 30 guided Apollo 11 to the Moon and today operates the International Space Station and Artemis Orion spacecraft 24/7.",
        highlight: "Historic Apollo MOCR-2 is restored to its 1969 state inside the same complex as the active ISS Flight Control Room."
      }
    },
    {
      id: "spacex",
      kind: "mcc",
      lat: 33.9207,
      lon: -118.3278,
      icon: "🚀",
      color: "#5ee7ff",
      filterKey: "starlink",
      photos: {
        ext: "./assets/centers/spacex_ext.jpg",
        int: "./assets/centers/spacex_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/SpaceX",
      enWikiUrl: "https://en.wikipedia.org/wiki/SpaceX",
      ru: {
        shortLabel: "SpaceX · Хоторн",
        name: "Штаб-квартира и ЦУП SpaceX (Хоторн)",
        city: "🇺🇸 Хоторн, Калифорния · 1 Rocket Road",
        role: "Центр управления пусками Falcon, Dragon и группировкой Starlink",
        controls: "Тысячи спутников Starlink, пилотируемые корабли Crew Dragon, пуски и посадки ракет Falcon 9 / Falcon Heavy",
        summary: "Огромный производственный комплекс (бывший завод фюзеляжей Boeing 747), совмещающий сборочный цех ракет и стеклянный ЦУП. Снаружи у входа вертикально установлена первая в истории вернувшаяся ступень Falcon 9 (B1019).",
        highlight: "Зал управления SpaceX координирует автономное уклонение тысяч аппаратов Starlink — крупнейшей орбитальной группировки в истории."
      },
      en: {
        shortLabel: "SpaceX · Hawthorne",
        name: "SpaceX Headquarters & Mission Control",
        city: "🇺🇸 Hawthorne, California, USA · 1 Rocket Road",
        role: "Launch, Dragon & Starlink Fleet Control Center",
        controls: "Thousands of Starlink satellites, Crew/Cargo Dragon missions, Falcon 9 & Falcon Heavy launches and landings",
        summary: "A massive former Boeing 747 fuselage factory combining rocket manufacturing with a glass-walled Mission Control Room. Outside stands Falcon 9 booster B1019 — the first orbital booster ever landed.",
        highlight: "Oversees automated collision avoidance for the largest satellite constellation ever deployed."
      }
    },
    {
      id: "bacc",
      kind: "mcc",
      lat: 40.0725,
      lon: 116.2564,
      icon: "📡",
      color: "#ff8c69",
      filterKey: "country_CN",
      photos: {
        ext: "./assets/centers/bacc_ext.jpg",
        int: "./assets/centers/bacc_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%9A%D0%BE%D1%81%D0%BC%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F_%D0%BF%D1%80%D0%BE%D0%B3%D1%80%D0%B0%D0%BC%D0%BC%D0%B0_%D0%9A%D0%B8%D1%82%D0%B0%D1%8F",
      enWikiUrl: "https://en.wikipedia.org/wiki/Beijing_Aerospace_Flight_Control_Center",
      ru: {
        shortLabel: "BACC · Пекин",
        name: "Пекинский ЦУП (BACC · Аэрокосмический городок)",
        city: "🇨🇳 Пекин, район Хайдянь, Китай",
        role: "Главный центр управления пилотируемыми и лунными миссиями КНР",
        controls: "Орбитальная станция «Тяньгун», корабли «Шэньчжоу», лунные миссии «Чанъэ» и ретрансляторы «Цюэцяо-2», марсианские аппараты «Тяньвэнь»",
        summary: "Флагманский центр управления китайской космонавтики в закрытом комплексе «Аэрокосмический городок». Управляет как низкой орбитой Земли, так и дальним космосом, включая обратную сторону Луны.",
        highlight: "Огромный многоярусный зал BACC оснащён панорамной стеной экранов и способен одновременно вести несколько пилотируемых и межпланетных экспедиций."
      },
      en: {
        shortLabel: "BACC · Beijing",
        name: "Beijing Aerospace Flight Control Center (BACC)",
        city: "🇨🇳 Haidian District, Beijing, China",
        role: "China's Flagship Human & Deep-Space Control Center",
        controls: "Tiangong space station, Shenzhou crewed flights, Chang'e lunar missions, Queqiao-2 relay, and Tianwen Mars missions",
        summary: "Located in Beijing's Aerospace City, BACC directs China's crewed orbital station as well as landmark lunar far-side and Martian exploration missions.",
        highlight: "Its tiered command hall features a massive curved display wall handling Earth-orbit and deep-space operations simultaneously."
      }
    },
    {
      id: "esoc",
      kind: "mcc",
      lat: 49.8712,
      lon: 8.6226,
      icon: "📡",
      color: "#6eb6ff",
      filterKey: "country_EU",
      photos: {
        ext: "./assets/centers/esoc_ext.jpg",
        int: "./assets/centers/esoc_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%95%D0%B2%D1%80%D0%BE%D0%BF%D0%B5%D0%B9%D1%81%D0%BA%D0%B8%D0%B9_%D1%86%D0%B5%D0%BD%D1%82%D1%80_%D1%83%D0%BF%D1%80%D0%B0%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F_%D0%BA%D0%BE%D1%81%D0%BC%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%BC%D0%B8_%D0%BF%D0%BE%D0%BB%D1%91%D1%82%D0%B0%D0%BC%D0%B8",
      enWikiUrl: "https://en.wikipedia.org/wiki/European_Space_Operations_Centre",
      ru: {
        shortLabel: "ESOC (ESA) · Дармштадт",
        name: "Европейский ЦУП ЕКА (ESOC)",
        city: "🇩🇪 Дармштадт, Германия",
        role: "«Европейский Хьюстон» — главный ЦУП Европейского космического агентства",
        controls: "Спутники Sentinel (Copernicus), CryoSat, Swarm, миссии к Юпитеру (JUICE), Марсу (Mars Express) и служба космического мусора ESA",
        summary: "С 1967 года ESOC управляет более чем 80 европейскими миссиями. Здесь же расположен офис ESA Space Debris Office — один из главных мировых центров расчёта рисков столкновений на орбите.",
        highlight: "Главный зал управления ESOC (MCR) знаменит футуристичным «сотовым» потолком и управляет сетью гигантских антенн дальней связи ESTRACK по всей планете."
      },
      en: {
        shortLabel: "ESOC (ESA) · Darmstadt",
        name: "European Space Operations Centre (ESOC)",
        city: "🇩🇪 Darmstadt, Germany",
        role: "ESA's Main Mission Control Center ('Europe's Gateway to Space')",
        controls: "Copernicus Sentinel Earth fleet, CryoSat, Swarm, JUICE, Mars Express, and the ESA Space Debris Office",
        summary: "Operating since 1967, ESOC has flown over 80 European missions and hosts the renowned ESA Space Debris Office monitoring orbital conjunctions worldwide.",
        highlight: "Its iconic Main Control Room with a distinctive honeycomb ceiling links to the global ESTRACK deep-space antenna network."
      }
    },
    {
      id: "isro",
      kind: "mcc",
      lat: 13.0355,
      lon: 77.5125,
      icon: "📡",
      color: "#ffb36b",
      filterKey: "country_IN",
      photos: {
        int: "./assets/centers/isro_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%98%D0%BD%D0%B4%D0%B8%D0%B9%D1%81%D0%BA%D0%B0%D1%8F_%D0%BE%D1%80%D0%B3%D0%B0%D0%BD%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%8F_%D0%BA%D0%BE%D1%81%D0%BC%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D1%85_%D0%B8%D1%81%D1%81%D0%BB%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B9",
      enWikiUrl: "https://en.wikipedia.org/wiki/ISRO_Telemetry,_Tracking_and_Command_Network",
      ru: {
        shortLabel: "ISRO MOX · Бангалор",
        name: "ЦУП ISRO — комплекс MOX (ISTRAC)",
        city: "🇮🇳 Бангалор (Пинья), Индия",
        role: "Главный операционный центр космической программы Индии",
        controls: "Лунные орбитеры Chandrayaan-2/3, навигация NavIC, спутники ДЗЗ Cartosat/Resourcesat и солнечная обсерватория Aditya-L1",
        summary: "Комплекс управления полётами MOX-1 и MOX-2 в Бангалоре — мозговой центр сети ISTRAC. Именно из этого зала в 2023 году Индия совершила историческую посадку у Южного полюса Луны.",
        highlight: "Связанный с индийской сетью дальней космической связи IDSN (антенны 32 м), MOX управляет всей орбитальной и межпланетной флотилией ISRO."
      },
      en: {
        shortLabel: "ISRO MOX · Bengaluru",
        name: "ISRO Mission Operations Complex (ISTRAC MOX)",
        city: "🇮🇳 Peenya, Bengaluru, India",
        role: "India's Central Spacecraft & Lunar Operations Hub",
        controls: "Chandrayaan-2/3 lunar missions, NavIC navigation, Cartosat/Resourcesat EO satellites, and Aditya-L1 solar observatory",
        summary: "MOX-1 and MOX-2 in Bengaluru serve as the nerve center of ISRO's ISTRAC network — the very room from which India achieved the historic lunar south-pole landing.",
        highlight: "Linked to the Indian Deep Space Network (32 m dish), coordinating all Indian LEO, GEO, lunar, and interplanetary missions."
      }
    },
    {
      id: "jaxa",
      kind: "mcc",
      lat: 36.0659,
      lon: 140.1292,
      icon: "📡",
      color: "#ffb8d0",
      filterKey: "country_JP",
      photos: {
        ext: "./assets/centers/jaxa_ext.jpg",
        int: "./assets/centers/jaxa_int.jpg"
      },
      wikiUrl: "https://ru.wikipedia.org/wiki/%D0%AF%D0%BF%D0%BE%D0%BD%D1%81%D0%BA%D0%BE%D0%B5_%D0%B0%D0%B3%D0%B5%D0%BD%D1%82%D1%81%D1%82%D0%B2%D0%BE_%D0%B0%D1%8D%D1%80%D0%BE%D0%BA%D0%BE%D1%81%D0%BC%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D1%85_%D0%B8%D1%81%D1%81%D0%BB%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B9",
      enWikiUrl: "https://en.wikipedia.org/wiki/Tsukuba_Space_Center",
      ru: {
        shortLabel: "JAXA TKSC · Цукуба",
        name: "Космический центр Цукуба — JAXA (TKSC)",
        city: "🇯🇵 Цукуба, префектура Ибараки, Япония",
        role: "Главный центр управления полётами и испытаний JAXA",
        controls: "Японский модуль «Кибо» (JEM) на МКС, грузовики HTV-X, спутники ДЗЗ ALOS/Daichi, метеоспутники Himawari и навигация QZSS",
        summary: "Научно-техническое сердце японской космонавтики к северо-востоку от Токио. У входа гостей встречает настоящая 50-метровая ракета H-II, а внутри круглосуточно работает зал управления модулем «Кибо».",
        highlight: "ЦУП «Кибо» в Цукубе связан прямой линией с Хьюстоном и Королёвом как один из ключевых международных центров управления МКС."
      },
      en: {
        shortLabel: "JAXA TKSC · Tsukuba",
        name: "JAXA Tsukuba Space Center (TKSC)",
        city: "🇯🇵 Tsukuba, Ibaraki, Japan",
        role: "Japan's Primary Mission Operations & Testing Hub",
        controls: "ISS Kibo (JEM) laboratory module, HTV-X cargo craft, ALOS Earth observation, Himawari weather, and QZSS navigation satellites",
        summary: "Japan's premier space operations campus northeast of Tokyo, iconic for the full-scale 50-meter H-II rocket displayed outside its main headquarters.",
        highlight: "The Kibo Mission Control Room operates 24/7 in direct coordination with Houston and Korolev."
      }
    }
  ];

  window.GROUND_CENTERS = GROUND_CENTERS;
  window.ORBIT_REGULATION_GUIDE = ORBIT_REGULATION_GUIDE;
})();
