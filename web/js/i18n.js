/**
 * ORBITA — Complete Russian / English (RU / EN) Internationalization Engine
 * Instant live switching with localStorage persistence across all static UI, dynamic panels,
 * 33 filter dossiers (with EN Wikipedia links), 3D Hangar specs, Sky Dome & Pin Observer!
 */
(function () {
  "use strict";

  let currentLang = "ru";
  try {
    const saved = localStorage.getItem("orbita_lang");
    if (saved === "en" || saved === "ru") currentLang = saved;
  } catch (_) {}

  const EN_STRINGS = {
    // Top bar & modes
    brand_sub: "Real-Time Earth Satellites",
    search_ph: "Search ISS, Rassvet (Buro 1440), GLONASS, Starlink, Hubble or NORAD ID...",
    scale_caption_html: "True-to-scale Earth &amp; orbits<br />Rotate — mouse/trackpad · Zoom — wheel/pinch",
    view_globe: "🌍 3D Globe",
    view_pin: "📍 My Point · Sky & Comm",
    view_hangar: "🛰️ 3D Hangar",
    view_analytics: "📊 Analytics",
    btn_layers: "🗂 Layers",
    orbit_all: "All Orbits",
    orbit_heo: "HEO · Molniya",
    btn_quick_follow: "🎯 Follow Satellite",
    btn_stop_follow: "✕ Exit Follow Mode",

    // Layers popover
    lyr_heading: "Visual Orbit & Earth Layers",
    lyr_scale_t: "Orbital Altitude Scale Diagram",
    lyr_scale_d: "Subtle concentric rings & distances: 420 km (ISS) → 35,786 km (GEO)",
    lyr_models_t: "3D Spacecraft Models on Zoom",
    lyr_models_d: "Smoothly morph into detailed 3D spacecraft across LEO, MEO, GEO & HEO",
    lyr_clouds_t: "Volumetric 3D Cloud Cover",
    lyr_clouds_d: "Elevated drifting satellite cloud shell with shadows on Earth",
    lyr_night_t: "Nighttime City Lights",
    lyr_night_d: "ISS-grade pinpoint urban networks & garlands on the night side",
    lyr_term_t: "Solar Terminator Ring",
    lyr_term_d: "Boundary of day, twilight and Earth's shadow cone",
    lyr_grat_t: "Earth Lat/Lon Graticule",
    lyr_grat_d: "Meridians, parallels and equatorial line",

    // Settings popover
    set_preset: "Graphics Preset",
    preset_max: "Maximum",
    preset_std: "Standard",
    preset_custom: "Custom",
    set_sat_detail: "3D Satellite Detail",
    opt_high: "High",
    opt_low: "Low",
    set_hangar_note: "Models in 3D Hangar always render at maximum detail",
    set_dist: "3D Model Appearance Distance",
    opt_far: "Far",
    opt_med: "Medium",
    opt_near: "Near",
    set_earth: "Earth & Night Lights Detail",
    opt_earth_ultra: "8K Satellite (New)",
    opt_earth_std: "2K Classic",
    set_earth_note: "8K NASA Blue/Black Marble, 3D clouds & ISS-grade pinpoint city lights",
    set_fx: "Solar Corona & Mie Scattering",
    opt_on: "On",
    opt_off: "Off",
    set_ui: "Interface Style",
    opt_ui_classic: "Classic",
    set_lang: "🌐 Language / Язык",
    set_music: "🎵 Background Music (Space Ambient)",
    opt_quiet: "Quiet",
    opt_loud: "Louder",
    set_music_note: "Calm Space Ambient synthesizer & starry celesta overtones",
    btn_sync_tle: "Sync Live Orbits (CelesTrak)",
    btn_open_install: "📲 Install on PC / Share with Friend",

    // Inspector
    btn_insp_follow: "🎥 Follow Alongside (3D)",
    btn_insp_hangar: "🛰️ Open in 3D Hangar",
    btn_step_prev: "◀ Prev Sat",
    btn_step_next: "Next Sat ▶",
    tele_alt: "Orbit Altitude",
    tele_vel: "Orbital Velocity",
    tele_period: "Orbital Period",
    tele_inc: "Inclination",
    tele_apsides: "Perigee / Apogee",
    tele_coords: "Sub-Satellite Point",
    chk_orbit: "Show 3D orbital trajectory",
    chk_footprint: "Radio visibility footprint on Earth",

    // Pin Observer Panel
    pin_title: "OBSERVER PIN",
    pin_hint: "Click anywhere on the 3D Earth or type an address to see what flies overhead, when the sky clears for ISS, and local satellite connectivity.",
    btn_pin_pick: "📌 On Map",
    btn_pin_clear: "✕ Clear",
    pin_addr_ph: "Enter city, street or coordinates (e.g. London, Moscow, 59.9, 30.3)...",
    pin_tab_sky: "🔭 Sky & Passes (7d)",
    pin_tab_comm: "📡 Comm & GNSS",
    pin_radar: "🌧 Cloud Radar ↗",
    pin_scope_now: "Overhead Now",
    pin_scope_vis: "Naked-Eye Visible",
    btn_skydome: "🌌 Starry Sky Dome (Compass & Stars)",
    pin_passes_h: "Bright Night Passes (7 days)",
    pin_clear_only: "Clear sky only",
    pin_passes_sub: "Strictly dark night sky (Sun below −9°) and >25° above trees & buildings. Click a pass to view its arc across the stars!",
    pin_comm_sub: "Real-time RF line-of-sight geometry at your pin: satellites above elevation mask, round-trip latency (RTT Ping) and GNSS positioning accuracy.",
    pin_24h_h: "24-Hour Connectivity Timeline",
    pin_24h_step: "15-min step",
    pin_24h_sub_html: "Colored blocks show continuous link; dark-red gaps show waiting windows. Try <strong>Murmansk</strong> or <strong>Tiksi</strong> to see Arctic Molniya coverage!",

    // Sky Dome
    skydome_title: "STARRY SKY DOME",
    skydome_leg_iss: "ISS / Pass Arc",
    skydome_leg_sun: "Sunlit (visible)",
    skydome_show_all: "Show dim / shadowed",
    skydome_hint_html: "Orient yourself using the compass & constellations (<strong>Ursa Major</strong>, <strong>Polaris</strong>, <strong>Cassiopeia</strong>, <strong>Orion</strong>) — click any satellite dot for details.",

    // Filter Info Card & Hangar & Analytics
    btn_wiki: "📖 Read more on Wikipedia ↗",
    hangar_title: "3D SPACECRAFT HANGAR",
    hangar_sub: "Maximum PBR detail with brushed metallic cladding — drag to rotate & zoom",
    an_growth_h: "GROWTH OF EARTH'S SATELLITE FLEET (1957 — 2026)",
    an_growth_p: "From Sputnik-1 (October 4, 1957) to the era of low-Earth broadband mega-constellations.",
    an_ru_note_html:
      "<strong style=\"color:#fff;\">Russian Fleet &amp; Buro 1440 Overview:</strong><br />" +
      "The catalog includes <strong>Rassvet-1</strong> (2023), <strong>Rassvet-2</strong> (2024) and production <strong>Rassvet-3</strong> (2026) clusters, " +
      "a 1:1 <strong>ISS</strong> model (Zvezda, Zarya, Nauka, Prichal), <strong>GLONASS</strong> navigation, highly-elliptical <strong>Arktika-M</strong> and EO/comms spacecraft.",
    an_ops_h: "OPERATORS & CONSTELLATIONS",

    // Bottom bar & Install modal
    spd_1: "1× Real",
    btn_now: "↺ Now",
    inst_title: "INSTALL & SHARE ORBITA",
    inst_sub: "Works natively on macOS, Windows, Linux, iOS & Android — even completely offline.",
    btn_pwa_direct: "⚡ Install as App (PWA)",
    btn_close_inst: "Got it"
  };

  const EN_FILTER_GROUPS = {
    countries: "🌍 Countries",
    companies: "🏢 Companies & Comms",
    navigation: "🧭 Navigation",
    science: "🔭 Science & EO"
  };

  const EN_FILTER_LABELS = {
    all: "All Satellites",
    buro1440: "Buro 1440 · Rassvet",
    stations: "ISS & Stations",
    country_US: "🇺🇸 United States",
    country_GB: "🇬🇧 United Kingdom",
    country_CN: "🇨🇳 China",
    russia_all: "🇷🇺 Russia / USSR",
    country_EU: "🇪🇺 Europe / ESA",
    country_JP: "🇯🇵 Japan",
    country_IN: "🇮🇳 India",
    country_BR: "🇧🇷 Brazil",
    country_TR: "🇹🇷 Turkey",
    country_SA: "🇸🇦 Saudi Arabia",
    starlink: "🛰️ SpaceX Starlink",
    oneweb: "🌐 Eutelsat OneWeb",
    op_qianfan: "🇨🇳 Qianfan / G60 (Spacesail)",
    op_kuiper: "📦 Amazon Kuiper",
    op_iridium: "📡 Iridium NEXT",
    op_globalstar: "📞 Globalstar",
    op_orbcomm: "📻 Orbcomm (IoT)",
    op_geo_intl: "🌍 GEO Operators (Intelsat / SES / Eutelsat / Inmarsat)",
    op_ru_comms: "🇷🇺 Russian Comms (Express / Yamal / Gonets)",
    other_comms: "📶 All Commercial Comms",
    gnss: "🧭 All GNSS Navigation",
    nav_glonass: "🇷🇺 GLONASS (Russia)",
    nav_gps: "🇺🇸 GPS (NAVSTAR)",
    nav_galileo: "🇪🇺 Galileo (Europe)",
    nav_beidou: "🇨🇳 BeiDou (China)",
    science: "🔭 All Science, Weather & EO",
    sci_planet: "🌎 Planet Labs (Flock / Dove)",
    sci_spire: "🌦 Spire Global (Lemur)",
    sci_ru_eo: "🇷🇺 Russian EO & Weather (Meteor / Kanopus / Arktika-M)",
    sci_cosmos: "🛰️ Kosmos Series (Russia)",
    sci_telescopes: "🌌 Telescopes & Climate (Hubble, Sentinel, Landsat, NOAA)"
  };

  const EN_COUNTER_LABELS = {
    all: "active satellites in orbit",
    buro1440: "Buro 1440 (Rassvet) satellites",
    russia_all: "Russian spacecraft in orbit",
    country_US: "US satellites in orbit",
    country_GB: "UK satellites in orbit",
    country_CN: "Chinese satellites in orbit",
    country_EU: "European / ESA satellites",
    country_JP: "Japanese satellites",
    country_IN: "Indian satellites",
    country_BR: "Brazilian satellites",
    country_TR: "Turkish satellites",
    country_SA: "Saudi Arabian satellites",
    starlink: "SpaceX Starlink spacecraft",
    oneweb: "Eutelsat OneWeb spacecraft",
    op_qianfan: "Qianfan / G60 spacecraft",
    op_kuiper: "Amazon Kuiper spacecraft",
    op_iridium: "Iridium NEXT spacecraft",
    op_globalstar: "Globalstar spacecraft",
    op_orbcomm: "Orbcomm IoT spacecraft",
    op_geo_intl: "GEO comms satellites",
    op_ru_comms: "Russian comms satellites",
    gnss: "GNSS navigation satellites",
    nav_glonass: "GLONASS navigation satellites",
    nav_gps: "GPS navigation satellites",
    nav_galileo: "Galileo navigation satellites",
    nav_beidou: "BeiDou navigation satellites",
    stations: "orbital space stations",
    science: "science & Earth observation satellites",
    sci_planet: "Planet Labs Flock / Dove satellites",
    sci_spire: "Spire Global Lemur satellites",
    sci_ru_eo: "Russian EO & weather satellites",
    sci_cosmos: "Kosmos-series satellites",
    sci_telescopes: "telescopes & climate satellites",
    other_comms: "commercial comms satellites"
  };

  const EN_DOSSIERS = {
    stations: {
      title: "Orbital Space Stations (ISS & Tiangong)",
      meta: "International / China · since 1998 · ~400 km (LEO)",
      summary: "Humanity's permanently crewed orbital laboratories. The ISS (445 t, since 1998) unites 15 partner nations; China's Tiangong (since 2021) is a modern modular orbital station.",
      diff: "Thanks to their low orbit and massive solar arrays, stations are the brightest artificial objects in the night sky — brighter than Venus.",
      wikiUrl: "https://en.wikipedia.org/wiki/International_Space_Station"
    },
    country_US: {
      title: "🇺🇸 United States Orbital Fleet",
      meta: "USA · since 1958 · LEO / MEO / GEO",
      summary: "The world's largest fleet (>75% of all active satellites), led by SpaceX Starlink and Amazon Kuiper mega-constellations, GPS navigation, Planet Labs / Spire EO and NASA science missions.",
      diff: "Reusable Falcon 9 rockets enabled deploying dozens of satellites per launch at unprecedented cadence.",
      wikiUrl: "https://en.wikipedia.org/wiki/Space_program_of_the_United_States"
    },
    country_GB: {
      title: "🇬🇧 United Kingdom Fleet",
      meta: "UK · since 1962 · mostly 1,200 km (LEO)",
      summary: "Second-largest fleet globally, driven by London-headquartered OneWeb polar broadband satellites alongside Inmarsat maritime/aviation comms and Surrey smallsats.",
      diff: "High concentration in 1,200 km polar orbits provides full Arctic and Antarctic broadband coverage.",
      wikiUrl: "https://en.wikipedia.org/wiki/OneWeb"
    },
    country_CN: {
      title: "🇨🇳 China Orbital Fleet",
      meta: "China · since 1970 · LEO / MEO / GEO",
      summary: "Fastest-growing national fleet: Tiangong space station, global BeiDou-3 navigation, Qianfan (G60) & Guowang broadband mega-constellations, and hundreds of Yaogan/Gaofen EO satellites.",
      diff: "The only country operating a completely independent full stack: crewed station, global GNSS and LEO broadband.",
      wikiUrl: "https://en.wikipedia.org/wiki/Chinese_space_program"
    },
    russia_all: {
      title: "🇷🇺 Russian Fleet (Russia / USSR)",
      meta: "Russia · since 1957 · LEO / MEO / GEO / HEO",
      summary: "Includes global GLONASS navigation, unique Arktika-M high-elliptical weather satellites, new Buro 1440 Rassvet LEO broadband, Express/Yamal/Gonets comms, and Meteor/Kanopus/Resurs EO.",
      diff: "Excels in high-latitude & Molniya orbits delivering continuous Arctic coverage unreachable from equatorial GEO.",
      wikiUrl: "https://en.wikipedia.org/wiki/Roscosmos"
    },
    country_EU: {
      title: "🇪🇺 Europe / ESA Fleet",
      meta: "Europe · since 1965 · LEO / MEO / GEO",
      summary: "Unites civilian Galileo navigation, the Copernicus Sentinel Earth-observation fleet, Meteosat weather satellites, and major GEO operators SES and Eutelsat.",
      diff: "Galileo is the world's only purely civilian GNSS, and Copernicus Sentinel imagery is free and open globally.",
      wikiUrl: "https://en.wikipedia.org/wiki/European_Space_Agency"
    },
    country_JP: {
      title: "🇯🇵 Japan (JAXA) Fleet",
      meta: "Japan · since 1970 · LEO / IGSO / GEO",
      summary: "Specializes in QZSS (Michibiki) high-precision positioning, Himawari weather monitoring, ALOS radar Earth observation, and SKY Perfect JSAT telecoms.",
      diff: "QZSS satellites trace a figure-8 directly over Japan, delivering centimeter-grade navigation even in urban canyons.",
      wikiUrl: "https://en.wikipedia.org/wiki/JAXA"
    },
    country_IN: {
      title: "🇮🇳 India (ISRO) Fleet",
      meta: "India · since 1975 · LEO / GEO / IGSO",
      summary: "Features NavIC regional navigation, extensive Cartosat/Resourcesat remote sensing for agriculture & mapping, and GSAT/INSAT telecom satellites.",
      diff: "Renowned for cost-effective launches and high-impact societal Earth-observation applications.",
      wikiUrl: "https://en.wikipedia.org/wiki/ISRO"
    },
    country_BR: {
      title: "🇧🇷 Brazil Fleet",
      meta: "Brazil · since 1985 · LEO / GEO",
      summary: "Combines Amazon rainforest monitoring satellites (Amazônia-1 & joint CBERS) with national Star One / SGDC geostationary communications.",
      diff: "Focused on daily deforestation monitoring across the Amazon basin and remote broadband connectivity.",
      wikiUrl: "https://en.wikipedia.org/wiki/Brazilian_Space_Agency"
    },
    country_TR: {
      title: "🇹🇷 Turkey Fleet",
      meta: "Turkey · since 1994 · GEO / LEO",
      summary: "National Türksat telecom fleet (including domestically built Türksat 6A) covering Europe, MENA & Asia, plus sub-meter Göktürk and İMECE EO satellites.",
      diff: "Rapidly expanding indigenous satellite manufacturing from optical EO to heavy GEO platforms.",
      wikiUrl: "https://en.wikipedia.org/wiki/T%C3%BCrksat"
    },
    country_SA: {
      title: "🇸🇦 Saudi Arabia Fleet",
      meta: "Saudi Arabia · since 1985 · GEO / LEO",
      summary: "Home to the regional Arabsat / Badr broadcast network alongside national SaudiSat Earth-observation spacecraft.",
      diff: "Arabsat is the primary satellite TV and telecom backbone across the Middle East and North Africa.",
      wikiUrl: "https://en.wikipedia.org/wiki/Arabsat"
    },
    buro1440: {
      title: "⚡ Buro 1440 (Rassvet)",
      meta: "Russia · since 2023 · ~500–800 km (LEO)",
      summary: "Russian low-Earth-orbit low-latency broadband constellation (Russia's counterpart to Starlink). Following Rassvet-1 (2023) and Rassvet-2 (2024), production Rassvet-3 clusters are deploying.",
      diff: "First Russian constellation to demonstrate >10 Gbps optical laser inter-satellite links and direct 5G NTN connectivity.",
      wikiUrl: "https://en.wikipedia.org/wiki/Bureau_1440"
    },
    starlink: {
      title: "🛰️ SpaceX Starlink",
      meta: "USA (SpaceX) · since 2019 · ~530–570 km (LEO)",
      summary: "The largest satellite constellation in history — thousands of LEO satellites delivering 100–300 Mbps broadband (~25–40 ms ping) worldwide, including ships and airliners.",
      diff: "Uses optical laser crosslinks and flat-pack launches of 20–60 sats per Falcon 9; newer units support Direct-to-Cell to standard smartphones.",
      wikiUrl: "https://en.wikipedia.org/wiki/Starlink"
    },
    oneweb: {
      title: "🌐 Eutelsat OneWeb",
      meta: "UK / France · since 2019 · 1,200 km (LEO)",
      summary: "Global 630+ satellite broadband network focused on enterprise, cellular backhaul, aviation, maritime and Arctic connectivity.",
      diff: "Orbits twice as high as Starlink (1,200 km polar planes), achieving full global coverage with 10× fewer satellites.",
      wikiUrl: "https://en.wikipedia.org/wiki/OneWeb"
    },
    op_qianfan: {
      title: "🇨🇳 Qianfan / G60 (Spacesail)",
      meta: "China · since 2024 · ~800–1,000 km (LEO)",
      summary: "Shanghai's 'Thousand Sails' (Qianfan / G60) broadband mega-constellation, planned to scale up to 14,000 satellites as a global competitor to Starlink.",
      diff: "Launched in batches of 18 on Long March 6A rockets for global broadband and direct-to-device services.",
      wikiUrl: "https://en.wikipedia.org/wiki/Qianfan"
    },
    op_kuiper: {
      title: "📦 Amazon Kuiper",
      meta: "USA (Amazon) · since 2023 · ~590–630 km (LEO)",
      summary: "Amazon's planned 3,236-satellite LEO broadband network designed for affordable global internet and seamless AWS cloud integration.",
      diff: "Features 100 Gbps optical inter-satellite links and compact phased-array consumer terminals.",
      wikiUrl: "https://en.wikipedia.org/wiki/Kuiper_Systems"
    },
    op_iridium: {
      title: "📡 Iridium NEXT",
      meta: "USA (Iridium) · since 1997 (NEXT 2017) · 780 km",
      summary: "Iconic global voice, SOS tracker (Garmin inReach), aviation and maritime safety network covering 100% of Earth including both poles.",
      diff: "Full L-band inter-satellite mesh routing allows calls and SOS beacons from mid-ocean or the poles with zero nearby ground stations.",
      wikiUrl: "https://en.wikipedia.org/wiki/Iridium_satellite_constellation"
    },
    op_globalstar: {
      title: "📞 Globalstar",
      meta: "USA · since 1998 · 1,414 km (LEO)",
      summary: "LEO voice, IoT tracking and emergency messaging network — powers Apple's 'Emergency SOS via satellite' on modern iPhones.",
      diff: "Uses bent-pipe repeaters relaying directly to regional gateways, keeping satellites simple and lightweight.",
      wikiUrl: "https://en.wikipedia.org/wiki/Globalstar"
    },
    op_orbcomm: {
      title: "📻 Orbcomm (IoT / M2M)",
      meta: "USA · since 1995 · ~710 km (LEO)",
      summary: "Dedicated Machine-to-Machine (IoT) network for shipping containers, refrigerated cargo, heavy equipment telemetry and maritime AIS vessel tracking.",
      diff: "Operates in VHF spectrum, letting tiny low-power trackers run for years on a single battery worldwide.",
      wikiUrl: "https://en.wikipedia.org/wiki/Orbcomm"
    },
    op_geo_intl: {
      title: "🌍 GEO Operators (Intelsat / SES / Eutelsat / Inmarsat)",
      meta: "International · since 1965 · 35,786 km (GEO)",
      summary: "Classic geostationary backbone hovering motionless over the equator for satellite TV, inflight Wi-Fi, maritime and broadcast feeds.",
      diff: "A single GEO satellite covers ~1/3 of Earth, though 35,786 km altitude adds ~550–650 ms round-trip latency.",
      wikiUrl: "https://en.wikipedia.org/wiki/Geostationary_orbit"
    },
    op_ru_comms: {
      title: "🇷🇺 Russian Comms (Express / Yamal / Gonets)",
      meta: "Russia (RSCC / Gazprom / Gonets) · GEO & LEO",
      summary: "Backbone of Russian satellite telecom: Express & Yamal GEO platforms for TV and trunk internet, plus Gonets-M LEO personal comms & IoT at 1,500 km.",
      diff: "Spans all 11 time zones from Kaliningrad to Kamchatka, with Gonets extending into the high Arctic.",
      wikiUrl: "https://en.wikipedia.org/wiki/Express_(satellite)"
    },
    other_comms: {
      title: "📶 Commercial Satellite Comms",
      meta: "Global · LEO / MEO / GEO",
      summary: "Combines commercial telecom fleets beyond Starlink, OneWeb & Buro 1440: Kuiper, Qianfan, Iridium, Globalstar, Orbcomm and GEO broadcast giants.",
      diff: "Illustrates the industry's shift from the equatorial 35,786 km GEO ring to dense low-Earth meshes.",
      wikiUrl: "https://en.wikipedia.org/wiki/Communications_satellite"
    },
    gnss: {
      title: "🧭 Global Navigation (GNSS)",
      meta: "GLONASS · GPS · Galileo · BeiDou · ~20,000 km (MEO)",
      summary: "Four global atomic-clock navigation constellations powering positioning and timing for smartphones, aircraft, ships and drones worldwide.",
      diff: "Modern smartphones lock onto 20–35 multi-GNSS satellites simultaneously for 1–2 meter accuracy.",
      wikiUrl: "https://en.wikipedia.org/wiki/Satellite_navigation"
    },
    nav_glonass: {
      title: "🇷🇺 GLONASS (Russia)",
      meta: "USSR / Russia · since 1982 · 19,130 km (MEO, 64.8°)",
      summary: "Russia's global 24+ satellite navigation constellation in 3 orbital planes — one of two systems offering decades of continuous global coverage.",
      diff: "Steeper 64.8° inclination (vs GPS's 55°) provides superior accuracy across high northern latitudes and the Arctic.",
      wikiUrl: "https://en.wikipedia.org/wiki/GLONASS"
    },
    nav_gps: {
      title: "🇺🇸 GPS / NAVSTAR (USA)",
      meta: "USA · since 1978 · 20,200 km (MEO, 55°)",
      summary: "The world's first fully operational global navigation constellation (31 satellites in 6 planes), underpinning global aviation, finance and timing.",
      diff: "Each GPS satellite completes one orbit in exactly half a sidereal day (11h 58m), repeating its ground track daily.",
      wikiUrl: "https://en.wikipedia.org/wiki/Global_Positioning_System"
    },
    nav_galileo: {
      title: "🇪🇺 Galileo (Europe)",
      meta: "EU / ESA · since 2011 · 23,222 km (MEO, 56°)",
      summary: "Europe's next-generation civilian global navigation system built for independent, high-accuracy positioning.",
      diff: "The only purely civilian GNSS; offers free 20 cm High Accuracy Service (HAS) and Search-and-Rescue return-link confirmation.",
      wikiUrl: "https://en.wikipedia.org/wiki/Galileo_(satellite_navigation)"
    },
    nav_beidou: {
      title: "🇨🇳 BeiDou (China)",
      meta: "China · since 2000 (BDS-3 2020) · MEO + GEO + IGSO",
      summary: "China's global navigation system ('Big Dipper'), completed worldwide in 2020 and now the largest GNSS fleet by active satellite count (45+).",
      diff: "Unique hybrid MEO + GEO + inclined IGSO architecture that also supports two-way short SMS messaging directly via satellite!",
      wikiUrl: "https://en.wikipedia.org/wiki/BeiDou"
    },
    science: {
      title: "🔭 Science, Weather & Earth Observation",
      meta: "International · LEO / SSO / GEO",
      summary: "Remote sensing, meteorology, climate monitoring and space telescopes — from daily global land imaging to hurricane tracking and deep-space astronomy.",
      diff: "Most EO spacecraft fly in Sun-Synchronous Orbits (SSO), crossing every city at the same local solar time for consistent lighting.",
      wikiUrl: "https://en.wikipedia.org/wiki/Earth_observation_satellite"
    },
    sci_planet: {
      title: "🌎 Planet Labs — Flock / Dove",
      meta: "USA (Planet Labs) · since 2013 · ~475–520 km (SSO)",
      summary: "The world's largest optical Earth-imaging fleet. 'Flock' refers to each launch batch, while 'Dove' are loaf-of-bread-sized 3U CubeSats (~5 kg) carrying a compact telescope.",
      diff: "Acting together as a planetary line-scanner, they photograph ALL of Earth's landmass EVERY single day at ~3 m/pixel resolution.",
      wikiUrl: "https://en.wikipedia.org/wiki/Planet_Labs"
    },
    sci_spire: {
      title: "🌦 Spire Global — Lemur",
      meta: "USA / Luxembourg · since 2014 · ~500–600 km (LEO)",
      summary: "Fleet of 3U Lemur CubeSats collecting global radio data: maritime ship tracking (AIS), oceanic aircraft tracking (ADS-B) and atmospheric weather profiles.",
      diff: "Uses GPS radio occultation — measuring how GNSS signals bend through Earth's atmosphere to gauge temperature & pressure over oceans.",
      wikiUrl: "https://en.wikipedia.org/wiki/Spire_Global"
    },
    sci_ru_eo: {
      title: "🇷🇺 Russian EO & Weather (Meteor / Kanopus / Arktika-M)",
      meta: "Russia (Roscosmos) · SSO & HEO Molniya",
      summary: "Russian meteorology & Earth monitoring fleet: Meteor-M global weather, Kanopus-V / Resurs-P disaster & mapping imagery, and Arktika-M in Molniya orbits.",
      diff: "Arktika-M is the world's first continuous 24/7 weather monitoring system for the Arctic and Northern Sea Route.",
      wikiUrl: "https://en.wikipedia.org/wiki/Arktika-M"
    },
    sci_cosmos: {
      title: "🛰️ Kosmos Series (USSR / Russia)",
      meta: "USSR / Russia · since 1962 · LEO / MEO / HEO",
      summary: "Historic umbrella designation for Soviet and Russian scientific, technology-demo, navigation and specialized spacecraft (over 2,580 numbered missions).",
      diff: "The longest-running and largest satellite naming series in spaceflight history, spanning every orbital regime.",
      wikiUrl: "https://en.wikipedia.org/wiki/Kosmos_(satellite)"
    },
    sci_telescopes: {
      title: "🌌 Telescopes & Climate (Hubble, Sentinel, Landsat, NOAA)",
      meta: "NASA / ESA / NOAA · since 1972 · ~530–830 km",
      summary: "Flagship observatories & climate missions: the iconic Hubble Space Telescope (1990), Europe's Sentinel fleet, NOAA weather spacecraft and Landsat (continuous Earth archive since 1972).",
      diff: "Provide the multi-decade scientific baselines for climate change, glacier retreat and deep-universe astrophysics.",
      wikiUrl: "https://en.wikipedia.org/wiki/Hubble_Space_Telescope"
    }
  };

  const EN_CITY_NAMES = {
    "Санкт-Петербург": "Saint Petersburg",
    "Москва": "Moscow",
    "Симферополь": "Simferopol",
    "Мурманск": "Murmansk",
    "Владивосток": "Vladivostok"
  };

  const EN_ALT_RINGS = {
    "420 км · МКС": "420 km · ISS",
    "550 км · НОО (Starlink / Рассвет)": "550 km · LEO (Starlink / Rassvet)",
    "1 200 км · OneWeb": "1,200 km · OneWeb",
    "8 070 км · СОО (Скиф-Д)": "8,070 km · MEO",
    "19 130 км · ГЛОНАСС / GPS": "19,130 km · GLONASS / GPS",
    "35 786 км · Геостационарная (ГСО)": "35,786 km · Geostationary (GEO)"
  };

  // Capture original Russian DOM text once so switching EN -> RU restores 100% faithfully!
  let ruCaptured = false;
  function captureOriginalRu() {
    if (ruCaptured || typeof document === "undefined") return;
    ruCaptured = true;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      if (!el.dataset.i18nRu) el.dataset.i18nRu = el.textContent;
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      if (!el.dataset.i18nRuHtml) el.dataset.i18nRuHtml = el.innerHTML;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      if (!el.dataset.i18nRuPh) el.dataset.i18nRuPh = el.placeholder || "";
    });
  }

  function applyDomTranslations() {
    if (typeof document === "undefined") return;
    captureOriginalRu();
    const isEn = currentLang === "en";
    document.documentElement.lang = currentLang;
    document.title = isEn
      ? "ORBITA — Real-Time 3D Earth Satellite Tracker"
      : "ORBITA — 3D Мониторинг спутников Земли в реальном времени";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.dataset.i18n;
      el.textContent = isEn && EN_STRINGS[k] ? EN_STRINGS[k] : (el.dataset.i18nRu || el.textContent);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const k = el.dataset.i18nHtml;
      el.innerHTML = isEn && EN_STRINGS[k] ? EN_STRINGS[k] : (el.dataset.i18nRuHtml || el.innerHTML);
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      const k = el.dataset.i18nPh;
      el.placeholder = isEn && EN_STRINGS[k] ? EN_STRINGS[k] : (el.dataset.i18nRuPh || "");
    });
  }

  window.OrbitaI18n = {
    getLang() { return currentLang; },
    isEn() { return currentLang === "en"; },
    setLang(lang) {
      currentLang = lang === "en" ? "en" : "ru";
      try { localStorage.setItem("orbita_lang", currentLang); } catch (_) {}
      applyDomTranslations();
    },
    t(key, ruFallback) {
      if (currentLang === "en" && EN_STRINGS[key]) return EN_STRINGS[key];
      return ruFallback;
    },
    filterGroupTitle(id, ruTitle) {
      return currentLang === "en" && EN_FILTER_GROUPS[id] ? EN_FILTER_GROUPS[id] : ruTitle;
    },
    filterItemLabel(key, ruLabel) {
      return currentLang === "en" && EN_FILTER_LABELS[key] ? EN_FILTER_LABELS[key] : ruLabel;
    },
    counterLabel(key, ruLabel) {
      return currentLang === "en" && EN_COUNTER_LABELS[key] ? EN_COUNTER_LABELS[key] : ruLabel;
    },
    cityLabel(ruName) {
      return currentLang === "en" && EN_CITY_NAMES[ruName] ? EN_CITY_NAMES[ruName] : ruName;
    },
    altRingLabel(ruLabel) {
      return currentLang === "en" && EN_ALT_RINGS[ruLabel] ? EN_ALT_RINGS[ruLabel] : ruLabel;
    },
    getDossier(key) {
      const base = (window.FILTER_DOSSIERS || {})[key];
      if (!base) return null;
      if (currentLang === "en" && EN_DOSSIERS[key]) {
        return { ...base, ...EN_DOSSIERS[key] };
      }
      return base;
    },
    applyDomTranslations
  };
})();
