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
    body_earth: "🌍 Earth",
    body_moon: "🌙 Moon",
    title_body_earth: "Earth Orbit (or click the 3D Earth in the lunar sky!)",
    title_body_moon: "Fly to Lunar Orbit — or click directly on the 3D Moon in space!",
    search_ph: "Search ISS, Rassvet (Buro 1440), LRO, Queqiao-2, Starlink, Hubble or NORAD ID...",
    scale_caption_html: "True-to-scale Earth &amp; orbits<br />Rotate — mouse/trackpad · Zoom — wheel/pinch",
    view_globe: "🌍 3D Globe",
    view_pin: "📍 My Point · Sky & Comm",
    view_hangar: "🛰️ 3D Hangar",
    view_analytics: "📚 Knowledge Hub",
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
    lyr_trails_t: "Satellite Motion Trails (Wake)",
    lyr_trails_d: "Airy curved luminous wake along each satellite's velocity vector to show flight direction",
    lyr_clouds_t: "Volumetric 3D Cloud Cover",
    lyr_clouds_d: "Elevated drifting satellite cloud shell with shadows on Earth",
    lyr_night_t: "Nighttime City Lights",
    lyr_night_d: "ISS-grade pinpoint urban networks & garlands on the night side",
    lyr_term_t: "Solar Terminator Ring",
    lyr_term_d: "Boundary of day, twilight and Earth's shadow cone",
    lyr_centers_t: "Mission Control Centers & ITU",
    lyr_centers_d: "Clickable pins for world space control centers & ITU Geneva HQ",
    lyr_grat_t: "Earth Lat/Lon Graticule",
    lyr_grat_d: "Meridians, parallels and equatorial line",

    // Ground Control Centers card
    gc_photo_ext: "🏢 Exterior",
    gc_photo_int: "🖥️ Inside MCC",
    gc_controls_lbl: "Controls in orbit",

    // Settings popover
    set_preset: "Graphics Preset",
    preset_max: "Maximum",
    preset_std: "Standard",
    preset_custom: "Custom",
    set_sat_detail: "3D Satellite Model Detail",
    opt_normal: "Normal",
    opt_high: "High",
    opt_max: "Maximum",
    opt_low: "Normal",
    set_hangar_note: "Maximum adds full PBR micro-detail & orbital EVA cosmonaut on ISS; 3D Hangar always uses Maximum",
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
    set_lang: "🌐 Language",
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
    pin_scope_vis: "Observable",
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
    skydome_sub_default: "Looking up from Earth (E left, W right) · Center = zenith",
    skydome_leg_iss: "ISS / Pass Arc",
    skydome_leg_sun: "Sunlit (visible)",
    skydome_show_all: "Show dim / shadowed",
    skydome_hint_html: "Matches looking up at the real sky (East is on the left, West on the right). Orient by <strong>Ursa Major</strong>, <strong>Polaris</strong>, <strong>Cassiopeia</strong>, <strong>Orion</strong> — click any dot for details.",

    // Filter Info Card & Hangar & Analytics
    btn_wiki: "📖 Read more on Wikipedia ↗",
    hangar_title: "3D SPACECRAFT HANGAR",
    hangar_sub: "Editable .glb models · Drag to rotate & zoom · Drop a .glb file to preview",
    hangar_drop_btn: "📂 Preview custom .glb",
    hangar_expand_btn: "🛰️ Hangar ▶",
    title_hangar_collapse: "Collapse panel to the side",
    an_growth_h: "GROWTH OF EARTH'S SATELLITE FLEET (1957 — 2026)",
    an_growth_p: "From Sputnik-1 (October 4, 1957) to the era of low-Earth broadband mega-constellations.",
    an_ru_note_html:
      "<strong style=\"color:#fff;\">Russian Fleet &amp; Buro 1440 Overview:</strong><br />" +
      "The catalog includes <strong>Rassvet-1</strong> (2023), <strong>Rassvet-2</strong> (2024) and production <strong>Rassvet-3</strong> (2026) clusters, " +
      "a 1:1 <strong>ISS</strong> model (Zvezda, Zarya, Nauka, Prichal), <strong>GLONASS</strong> navigation, highly-elliptical <strong>Arktika-M</strong> and EO/comms spacecraft.",
    an_ops_h: "OPERATORS & CONSTELLATIONS",
    kh_title: "ORBITA SATELLITE KNOWLEDGE & ANALYTICS CENTER",
    kh_sub: "Live orbital statistics, spaceflight history, interactive orbital physics & satellite encyclopedia",
    kh_tab_overview: "📈 Charts & Fleet",
    kh_tab_history: "📜 History & Future",
    kh_tab_physics: "🧭 Orbital Physics",
    kh_tab_guide: "🛰️ Types & Missions",
    kh_tab_faq: "❓ Myths & FAQ",
    kh_regimes_h: "DISTRIBUTION BY ORBITAL ALTITUDE",
    kh_countries_h: "SHARE BY SPACEFARING NATION",
    kh_era_all: "All eras",
    kh_era_past: "🏛 Past (1957–2010)",
    kh_era_present: "⚡ Present (2011–2026)",
    kh_era_future: "🚀 Future (2026–2035+)",
    kh_phys_h: "INTERACTIVE ORBITAL PHYSICS LAB",
    kh_phys_alt_lbl: "Orbital altitude above Earth:",
    kh_phys_calc_h: "EXACT KEPLER & NEWTON CALCULATION",
    kh_m_vel: "Orbital velocity",
    kh_m_per: "Orbital period",
    kh_m_revs: "Orbits per day",
    kh_m_rtt: "Radio ping RTT (speed of light)",
    kh_m_vis: "Earth surface visible",
    kh_m_grav: "Gravity at this altitude",
    kh_c1_t: "🍏 Kepler's Law",
    kh_c1_b: "Higher orbits move slower (ISS ~7.66 km/s vs GEO ~3.07 km/s) and take much longer to complete one revolution.",
    kh_c2_t: "☀️ Sun-Synchronous (SSO)",
    kh_c2_b: "Slightly retrograde polar orbit (~97–99°): the orbital plane precesses 0.986°/day with the Sun so Earth imagery has consistent lighting.",
    kh_c3_t: "📡 Clarke Belt (GEO)",
    kh_c3_b: "At 35,786 km above the equator, one orbit takes exactly one sidereal day (23h 56m 4s) — the satellite stays fixed in the sky.",
    kh_c4_t: "🛡️ Kessler Syndrome",
    kh_c4_b: "A cascading chain reaction of orbital debris collisions in LEO — prevented via 5-year deorbit rules and space traffic coordination.",

    // Bottom bar & Install modal
    spd_1: "1× Real",
    btn_now: "↺ Now",
    spark_1957: "1957 · Sputnik-1",
    spark_2000: "2000 · ISS",
    inst_title: "INSTALL & SHARE ORBITA",
    inst_sub: "Works natively on macOS, Windows, Linux, iOS & Android — even completely offline.",
    inst_mac_html:
      "<strong>🍎 macOS (Native App):</strong><br />" +
      "A universal <code>OrbitTracker.app</code> (Apple Silicon + Intel) is built in the project folder. Open it directly or drag it into your <code>Applications</code> folder.",
    inst_win_html:
      "<strong>🪟 Windows 10 / 11:</strong><br />" +
      "Double-click <code>Launch_Windows.bat</code> to run in a dedicated standalone window, or <code>Install_Windows_Shortcut.bat</code> to add a Desktop shortcut.",
    inst_web_html:
      "<strong>🌐 Web / iOS / Android / Share:</strong><br />" +
      "Zip the <code>orbit_tracker</code> folder to share offline (<code>web/index.html</code> opens on double-click), or deploy <code>web/</code> to GitHub Pages / Netlify / Vercel to install as a PWA on iPhone &amp; Android!",
    btn_pwa_direct: "⚡ Install as App (PWA)",
    pin_sky_loading: "Loading cloud cover forecast...",
    pin_cloud_models: "Cross-checking 4 models: ECMWF / ICON / GFS / MET Norway",
    skydome_sub_default: "Center = zenith overhead · Edge = horizon",
    title_leo: "Low Earth Orbit (< 2,000 km)",
    title_meo: "Medium Earth Orbit (GLONASS / GPS)",
    title_geo: "Geostationary Belt (~35,786 km)",
    title_heo: "Highly Elliptical Orbit (Molniya / Arktika-M)",
    title_speed: "Orbital simulation speed",
    btn_close_inst: "Got it"
  };

  const EN_TITLES = {
    "btn-zen-mode": "Clean screen — hide / show UI (H key)",
    "btn-more-menu": "Language, graphics, ambient music, orbit sync & sharing",
    "btn-layers-menu": "Toggle visual map & orbital altitude layers",
    "btn-my-location": "My location — fly camera to me and align Earth",
    "btn-align-north": "Align view to North (reset panoramic Earth view)",
    "btn-zoom-in": "Zoom camera in (hold for smooth zoom)",
    "btn-zoom-out": "Zoom camera out (hold for smooth zoom)",
    "cam-alt-pill": "Camera altitude above surface",
    "btn-play": "Pause / Resume simulation",
    "btn-now": "Return to real-time UTC",
    "insp-close": "Close panel",
    "btn-pin-close": "Close panel and return to 3D Globe",
    "btn-pin-pick-globe": "Click anywhere on the 3D Earth to place pin",
    "btn-pin-my-gps": "Detect my current GPS location",
    "btn-pin-clear": "Remove pin from the 3D globe",
    "btn-skydome-size": "Expand / collapse sky map",
    "btn-skydome-close": "Hide sky map",
    "search-clear": "Clear search",
    "btn-filter-info-close": "Hide info"
  };

  const EN_COUNTRY_NAMES = {
    RU: "🇷🇺 Russia / USSR",
    US: "🇺🇸 USA",
    CN: "🇨🇳 China",
    GB: "🇬🇧 United Kingdom",
    EU: "🇪🇺 Europe (ESA)",
    JP: "🇯🇵 Japan",
    IN: "🇮🇳 India",
    KR: "🇰🇷 South Korea",
    BR: "🇧🇷 Brazil",
    TR: "🇹🇷 Turkey",
    SA: "🇸🇦 Saudi Arabia",
    INT: "🌐 International"
  };

  const EN_ORBIT_CLASSES = [
    "LEO (Low Earth Orbit)",
    "MEO (Medium Earth Orbit)",
    "GEO (Geostationary)",
    "HEO (Molniya / Elliptical)"
  ];

  const EN_MODEL_SPECS = {
    iss: {
      title: "International Space Station (ISS)",
      subtitle: "Crewed Orbital Research Complex (ROS + USOS)",
      mass: "~445,000 kg · Span 109 × 73 m",
      orbitInfo: "LEO 416–423 km · Inclination 51.6°",
      story: "Humanity's largest engineering project in space. Assembly began on November 20, 1998 with the Russian Zarya Functional Cargo Block launched from Baikonur. Continuously inhabited since November 2000, hosting hundreds of microgravity experiments in medicine, materials science and biotechnology, while cosmonauts in Orlan-MKS suits regularly perform spacewalks outside.",
      wikiUrl: "https://en.wikipedia.org/wiki/International_Space_Station",
      features: [
        "Russian Segment: Zarya FGB, Zvezda SM, Nauka MLM with ERA robotic arm, Prichal node, Rassvet, Poisk, 2× Soyuz MS & 2× Progress MS",
        "US & Partner Segment: Unity, Quest, Tranquility with 7-window Cupola, BEAM & Bishop airlock, Destiny, Harmony, Columbus (ESA), Kibo (JAXA), Crew Dragon & Cygnus",
        "109 m Integrated Truss (S0–S6 / P1–P6) with SARJ rotary joints, Canadarm2, 6 HRS & 8 PVR radiators, 8 golden SAW wings & 6 iROSA arrays"
      ]
    },
    tiangong: {
      title: "Tiangong Space Station (CSS)",
      subtitle: "T-Shaped Modular Chinese Space Station (Tianhe + Wentian + Mengtian)",
      mass: "~66,000–100,000 kg · Span 55 × 39 m",
      orbitInfo: "LEO 385–405 km · Inclination 41.5°",
      story: "China's multi-module crewed space station ('Heavenly Palace'), assembled in orbit during 2021–2022. Its symmetric T-shaped layout connects the Tianhe core module with the Wentian and Mengtian science laboratories, powered by giant 30-meter flexible solar wings and serviced by Shenzhou crew and Tianzhou cargo spacecraft.",
      wikiUrl: "https://en.wikipedia.org/wiki/Tiangong_space_station",
      features: [
        "Symmetric T-shaped core: Tianhe habitation module, 5-port docking hub, and Wentian & Mengtian science labs",
        "Dual pairs of 30 m flexible solar array wings on rotary masts plus exterior robotic arm (Chinarm)",
        "Docked Shenzhou crew spacecraft (nadir port) & Tianzhou cargo resupply vessel (aft port)"
      ]
    },
    buro1440: {
      title: "Rassvet Platform (Buro 1440)",
      subtitle: "LEO Broadband 5G NTN + Inter-Satellite Laser Links",
      mass: "~300–450 kg (production class)",
      orbitInfo: "LEO 500–800 km · Inclination 82.3° / 97.5°",
      story: "Private Russian aerospace company Buro 1440 (named after Sputnik-1's 1,440 orbits) is building a global low-latency LEO broadband constellation. Experimental Rassvet-1 (2023) and Rassvet-2 (2024) missions verified 10 Gbps optical laser crosslinks and direct 5G NTN protocols, paving the way for production deployment.",
      wikiUrl: "https://en.wikipedia.org/wiki/Bureau_1440",
      features: [
        "6 nadir Ka/Ku-band active phased-array antennas (AESA) + feeder link",
        "4 dual-axis optical inter-satellite laser terminals (up to 10 Gbps)",
        "Hall-effect plasma thruster, xenon tanks, RCS thruster quads & star trackers",
        "Dual 3-panel GaAs solar array wings on SADA rotary drives"
      ]
    },
    starlink: {
      title: "SpaceX Starlink v2 Mini",
      subtitle: "Flat-Pack Broadband Bus with Vertical Solar Wing & Direct-to-Cell",
      mass: "~740–800 kg",
      orbitInfo: "LEO 485–570 km · Shells 43° / 53° / 70° / 97.6°",
      story: "Launched starting May 2019, Starlink revolutionized satellite manufacturing. To stack dozens of satellites inside a single Falcon 9 fairing, engineers replaced bulky boxes with an ultra-flat chassis. Generation v2 Mini adds argon Hall thrusters and Direct-to-Cell connectivity to unmodified smartphones.",
      wikiUrl: "https://en.wikipedia.org/wiki/Starlink",
      features: [
        "Ultra-flat ribbed chassis with 4 phased-array panels & deployable Direct-to-Cell antenna",
        "Tall 5-segment vertical solar array wing with lattice deployment boom",
        "3 optical inter-satellite laser links, 2 E-band backhaul dishes & argon Hall thruster"
      ]
    },
    leo_flat_comms: {
      title: "LEO Broadband Mega-Constellation Bus (Qianfan G60 / Kuiper)",
      subtitle: "Flat-Pack Broadband Spacecraft with Twin Symmetric Solar Wings",
      mass: "~300–600 kg",
      orbitInfo: "LEO 590–1,070 km · Inclinations 33°–89°",
      story: "Next-generation flat-pack LEO broadband platforms built for high-volume batch launches, including China's Qianfan (G60 Spacesail) and Amazon's Project Kuiper. Unlike Starlink's single upright wing, this platform uses twin symmetric solar arrays, a wide nadir Ka/Ku phased-array antenna, and 100 Gbps optical laser crosslinks.",
      wikiUrl: "https://en.wikipedia.org/wiki/Kuiper_Systems",
      features: [
        "Low-profile flat-pack trapezoidal CFRP bus with top thermal radiators & gold MLI skirts",
        "Wide nadir Ka/Ku active phased-array panel, twin gateway Ka-band dishes & dual laser ISL turrets",
        "Twin symmetric articulated solar wings on SADA drives & rear Hall-effect plasma thruster"
      ]
    },
    cubesat: {
      title: "3U / 6U CubeSat Nanosatellite (Flock / Lemur / SITRO-AIS)",
      subtitle: "Compact Modular Earth-Imaging, Radio-Occultation & Maritime AIS Bus",
      mass: "~4.5–12 kg · 10×10×34 cm CubeSat Form Factor",
      orbitInfo: "SSO 475–580 km · Sun-Synchronous Orbits",
      story: "The CubeSat revolution enabled fleets of loaf-of-bread-sized satellites to deliver daily global Earth imagery and atmospheric telemetry. Planet Labs' Flock/SuperDove spacecraft photograph Earth's entire landmass every day at 3 m resolution, while Spire Lemur and Russian SITRO-AIS CubeSats track global ships, aircraft and weather profiles.",
      wikiUrl: "https://en.wikipedia.org/wiki/CubeSat",
      features: [
        "Precision-machined aluminum CubeSat launch rails with anodized structural ribs & gold MLI panels",
        "Front nadir Cassegrain optical Earth-imaging telescope aperture & coated primary lens",
        "Deployable 'peacock / butterfly' solar wings, VHF/UHF AIS dipole rods & GNSS-RO helical antenna"
      ]
    },
    glonass: {
      title: "GLONASS-K / GLONASS-K2",
      subtitle: "3rd-Generation Russian Navigation Spacecraft",
      mass: "~935–1,645 kg",
      orbitInfo: "MEO 19,100 km · 3 planes · Inclination 64.8°",
      story: "Russia's global navigation constellation has operated since 1982 for all-weather positioning on land, sea and air. Its steep 64.8° orbital inclination gives superior accuracy in high northern latitudes and the Arctic. Modern GLONASS-K/K2 satellites by Reshetnev feature an unpressurized bus and broadcast both CDMA and FDMA navigation signals.",
      wikiUrl: "https://en.wikipedia.org/wiki/GLONASS-K",
      features: [
        "Unpressurized octagonal bus wrapped in gold MLI thermal blankets & radiators",
        "Nadir phased array of 12 L-band helical navigation antennas (FDMA + CDMA)",
        "Laser retroreflector panel & deployable open-lattice magnetometer boom"
      ]
    },
    russian_eo: {
      title: "Meteor-M / Arktika-M / Kondor-FKA",
      subtitle: "Russian Earth Observation & Hydrometeorology Spacecraft",
      mass: "~2,100–2,750 kg",
      orbitInfo: "SSO 500–830 km & HEO Molniya (up to 39,800 km)",
      story: "Continuously monitor cyclones, wildfires and Arctic sea-ice shipping lanes. The flagship Arktika-M system flies in a highly elliptical Molniya orbit, hovering near 40,000 km apogee directly over the Russian Arctic — providing 24/7 polar weather views impossible from equatorial GEO.",
      wikiUrl: "https://en.wikipedia.org/wiki/Arktika-M",
      features: [
        "Nadir multispectral optical scanner drum with sun baffle & coated optics",
        "Gimbaled X-band parabolic dish, S-band helical antenna & magnetometer boom",
        "Octagonal titanium-ribbed bus with crinkled gold MLI & RCS attitude pods"
      ]
    },
    oneweb: {
      title: "OneWeb (Arrow-150 Platform)",
      subtitle: "Polar Ku/Ka-Band Broadband Satellite",
      mass: "~147 kg",
      orbitInfo: "LEO 1,200 km · 12 polar planes (87.9°)",
      story: "One of the first mass-produced LEO broadband constellations, assembling lightweight 150 kg spacecraft on a high-rate line. Orbiting in 12 near-polar planes at 1,200 km altitude, just ~630 satellites deliver continuous pole-to-pole global coverage.",
      wikiUrl: "https://en.wikipedia.org/wiki/OneWeb",
      features: [
        "Trapezoidal bus with zenith magnetic grapple fixture for end-of-life deorbit",
        "Dual Ku-band horn antennas & xenon plasma Hall thruster",
        "Twin 2-panel articulated solar array wings"
      ]
    },
    geo_comms: {
      title: "Express-AMU / Yamal-601",
      subtitle: "Heavy Geostationary Telecommunications Satellite",
      mass: "~3,400–5,900 kg",
      orbitInfo: "GEO 35,786 km above the Equator",
      story: "Classic telecom giants along the geostationary Clarke Belt (35,786 km), where orbital period matches Earth's sidereal rotation (23h 56m) so the satellite appears stationary in the sky — powering broadcast TV, trunk internet and maritime links.",
      wikiUrl: "https://en.wikipedia.org/wiki/Geostationary_orbit",
      features: [
        "Twin massive deployable East/West reflectors on carbon truss booms + nadir feed tower",
        "Four-segment high-power solar wings (up to 15 kW) & apogee kick engine",
        "Gold MLI thermal blankets & optical solar reflector radiators"
      ]
    },
    telescope: {
      title: "Space Telescope (Hubble / Resurs-P)",
      subtitle: "Ultra-High-Resolution Orbital Optical Observatory",
      mass: "~6,500–11,100 kg",
      orbitInfo: "LEO 475–525 km",
      story: "Operating above Earth's blurring atmosphere at the diffraction limit of optics. Since 1990 the Hubble Space Telescope has revealed deep cosmic fields and the expansion of the universe, while similar high-aperture Earth-imaging spacecraft capture sub-meter multispectral views of Earth.",
      wikiUrl: "https://en.wikipedia.org/wiki/Hubble_Space_Telescope",
      features: [
        "Stepped silver-MLI optical tube with structural rings, open aperture door & sun baffle",
        "Primary & secondary mirror assembly mounted on spider vanes inside light shield",
        "Twin high-gain parabolic communication booms & steerable solar wings"
      ]
    },
    lunar_orbiter: {
      title: "Lunar Science Orbiter (LRO / Chandrayaan-2 / Danuri)",
      subtitle: "Robotic Lunar Remote-Sensing & Mapping Spacecraft",
      mass: "~678–2,379 kg",
      orbitInfo: "Lunar Polar Orbit 50–160 km",
      story: "Robotic lunar explorers such as NASA's LRO (operating since 2009), India's Chandrayaan-2 orbiter and South Korea's Danuri (KPLO) continuously map the Moon at sub-meter resolution, hunting for water ice inside permanently shadowed South Pole craters using laser altimeters (LOLA) and ultra-sensitive ShadowCam optics.",
      wikiUrl: "https://en.wikipedia.org/wiki/Lunar_Reconnaissance_Orbiter",
      features: [
        "Octagonal gold-MLI spacecraft bus with nadir-pointing LROC camera bay and LOLA laser altimeter",
        "Large articulated high-gain parabolic dish (HGA) for deep-space Earth communications",
        "Asymmetric multi-panel rotating solar array wing and counterbalance magnetometer boom"
      ]
    },
    queqiao_relay: {
      title: "Queqiao-2 (Lunar Relay Satellite)",
      subtitle: "Deep-Space Relay for the Lunar Far Side & South Pole",
      mass: "~1,200 kg",
      orbitInfo: "Elliptical Frozen Lunar Orbit 300 × 16,940 km",
      story: "China's Queqiao-2 ('Magpie Bridge 2', launched March 2024) delivers continuous high-bandwidth communications between Earth, the lunar Far Side (supporting Chang'e-6 sample return), and future South Pole bases. Its unmistakable centerpiece is a deployable 4.2-meter golden umbrella mesh parabolic dish.",
      wikiUrl: "https://en.wikipedia.org/wiki/Queqiao-2",
      features: [
        "Deployable 4.2m golden mesh umbrella parabolic reflector with 12 carbon ribs and tripod feed horn",
        "Dual symmetrical rotating solar array wings and side-mounted X-band Earth link dish",
        "Gold-MLI bus with orbit-maintenance propulsion for 24-hour South Pole loitering"
      ]
    }
  };

  const EN_STARS = {
    "Полярная": "Polaris",
    "Дубхе (Ковш)": "Dubhe (Big Dipper)",
    "Шедар (Кассиопея)": "Schedar (Cas)",
    "Вега": "Vega",
    "Денеб": "Deneb",
    "Альтаир": "Altair",
    "Бетельгейзе": "Betelgeuse",
    "Ригель": "Rigel",
    "Сириус": "Sirius",
    "Капелла": "Capella",
    "Арктур": "Arcturus",
    "Альдебаран": "Aldebaran",
    "Процион": "Procyon",
    "Поллукс": "Pollux",
    "Регул": "Regulus",
    "Спика": "Spica",
    "Антарес": "Antares"
  };

  const EN_COMPASS = {
    "С": "N", "ССВ": "NNE", "СВ": "NE", "ВСВ": "ENE",
    "В": "E", "ВЮВ": "ESE", "ЮВ": "SE", "ЮЮВ": "SSE",
    "Ю": "S", "ЮЮЗ": "SSW", "ЮЗ": "SW", "ЗЮЗ": "WSW",
    "З": "W", "ЗСЗ": "WNW", "СЗ": "NW", "ССЗ": "NNW"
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
      meta: "International (15 nations) / China · since 1998 · ~385–423 km (LEO)",
      summary: "Humanity's two permanently crewed orbital laboratories. The ISS (~420–450 t, since 1998) unites Russia, the US, Europe, Japan and Canada; China's Tiangong (~66–100 t, since 2021) is CMSA's modular station.",
      diff: "Low altitude and massive solar arrays make them the brightest artificial objects in the night sky (ISS reaches −3.8m, rivaling Venus).",
      wikiUrl: "https://en.wikipedia.org/wiki/International_Space_Station"
    },
    country_US: {
      title: "🇺🇸 United States Orbital Fleet",
      meta: "USA · since 1958 · #1 globally · LEO / MEO / GEO",
      summary: "The world's largest fleet (~65–70% of all active satellites), led by SpaceX Starlink (consumer & enterprise broadband in 100+ countries) and Amazon Kuiper, free global GPS navigation, Planet Labs / Spire EO and NASA science missions.",
      diff: "Reusable Falcon 9 rockets enabled deploying dozens of satellites per launch at unprecedented cadence.",
      wikiUrl: "https://en.wikipedia.org/wiki/Space_program_of_the_United_States"
    },
    country_GB: {
      title: "🇬🇧 United Kingdom Fleet",
      meta: "UK · since 1962 · #3 globally · mostly 1,200 km (LEO)",
      summary: "Anchored by London-headquartered Eutelsat OneWeb (~630+ active polar broadband satellites; merged with France's Eutelsat in 2023 while the UK government kept a national-security 'golden share'), plus Inmarsat maritime/aviation comms and Surrey smallsats.",
      diff: "Who can use it: unlike Starlink, OneWeb operates B2B/B2G — serving telecom carriers, aviation, maritime, energy and government users (including full polar coverage), not direct retail consumers.",
      wikiUrl: "https://en.wikipedia.org/wiki/OneWeb"
    },
    country_CN: {
      title: "🇨🇳 China Orbital Fleet",
      meta: "China · since 1970 · #2 globally · LEO / MEO / GEO",
      summary: "The world's second-largest and fastest-growing national fleet (>1,000 active satellites): Tiangong space station, free global BeiDou-3 navigation, Qianfan (G60) & Guowang LEO broadband constellations, and hundreds of Yaogan/Gaofen/Jilin EO satellites.",
      diff: "Operates a fully independent full stack: crewed station, global GNSS, lunar relay satellites and LEO broadband.",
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
      meta: "Russia (ICS Holding) · since 2023 · ~500–800 km (LEO)",
      summary: "Private Russian low-latency LEO broadband system built for remote regions of Russia, aviation, maritime, railways and telecom operators. Following test missions Rassvet-1 (2023) and Rassvet-2 (2024), batch production launches began in 2026 ahead of commercial service in 2027.",
      diff: "First Russian constellation to demonstrate 10 Gbps optical laser inter-satellite links up to 1,000 km and direct 5G NTN connectivity.",
      wikiUrl: "https://en.wikipedia.org/wiki/Bureau_1440"
    },
    starlink: {
      title: "🛰️ SpaceX Starlink",
      meta: "USA (SpaceX) · since 2019 · ~485–570 km (LEO)",
      summary: "The largest satellite constellation in history — thousands of LEO satellites available directly to consumers, enterprises, airlines and ships in 100+ countries (not licensed in Russia).",
      diff: "Delivers 100–300 Mbps at ~25–40 ms latency using optical laser crosslinks; newer units add Direct-to-Cell for standard 4G/LTE smartphones.",
      wikiUrl: "https://en.wikipedia.org/wiki/Starlink"
    },
    oneweb: {
      title: "🌐 Eutelsat OneWeb",
      meta: "UK / France (Eutelsat Group) · since 2019 · 1,200 km (LEO)",
      summary: "Global polar LEO broadband network (~630+ active spacecraft built with Airbus). Merged with France's Eutelsat in 2023 while the UK government kept a golden share. Sold B2B/B2G to carriers, aviation, maritime, governments and Arctic users (not direct retail).",
      diff: "Orbits twice as high as Starlink (1,200 km in 12 polar planes ~87.9°), achieving global pole-to-pole coverage with ~10× fewer satellites (~55–70 ms ping).",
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
    },
    moon_science: {
      title: "🔭 Lunar Science & Mapping (LLO)",
      meta: "NASA · ISRO · KARI · low polar orbits 50–100 km",
      summary: "Robotic orbiters skimming low polar orbits (LRO, Chandrayaan-2, Danuri): capturing surface maps down to 25–50 cm/pixel, 3D elevation models, radiation levels and hunting for water ice inside permanently shadowed South Pole craters.",
      diff: "Their imagery directly selects safe landing sites for future crewed missions and lunar bases — even resolving Apollo rover tracks.",
      wikiUrl: "https://en.wikipedia.org/wiki/Lunar_Reconnaissance_Orbiter"
    },
    moon_relay: {
      title: "📡 Lunar Communications Relay (Queqiao-2)",
      meta: "China (CNSA) · frozen elliptical orbit 254 × 15,772 km (24h period)",
      summary: "Why have comms satellites around an uninhabited Moon? The Moon is tidally locked, so Earth is never visible from the lunar Far Side or deep South Pole craters — direct radio contact is impossible. Queqiao-2 and Tiandu-1/2 relay commands, photos and telemetry between robotic landers/rovers (Chang'e-6/7/8) and Earth.",
      diff: "Their 24-hour eccentric orbit lets them linger high above the South Pole and Far Side while keeping Earth in continuous line of sight.",
      wikiUrl: "https://en.wikipedia.org/wiki/Queqiao-2"
    },
    moon_cislunar: {
      title: "🌌 Halo NRHO, ARTEMIS & DRO Orbits",
      meta: "NASA · CNSA · cislunar Earth–Moon orbits (1,500–70,000 km)",
      summary: "Spacecraft flying gravity-balanced Earth–Moon orbits: CAPSTONE (pathfinding the future Lunar Gateway station orbit), ARTEMIS P1/P2 (studying solar wind around the Moon), and China's DRO-A/B pair on a Distant Retrograde Orbit.",
      diff: "CAPSTONE's Near Rectilinear Halo Orbit requires minimal station-keeping fuel and maintains uninterrupted radio sightlines to Earth.",
      wikiUrl: "https://en.wikipedia.org/wiki/CAPSTONE_(spacecraft)"
    },
    moon_country_US: {
      title: "🇺🇸 NASA (USA) in Lunar Orbit",
      meta: "USA (NASA) · LRO · CAPSTONE · ARTEMIS P1 / P2",
      summary: "America's active lunar fleet: veteran LRO (mapping nearly the entire Moon at 50 cm resolution since 2009), the CAPSTONE NRHO pathfinder for Artemis / Lunar Gateway, and the twin ARTEMIS P1 & P2 plasma probes.",
      diff: "LRO and CAPSTONE data directly underpin Artemis South Pole landing site selection and Gateway orbital operations.",
      wikiUrl: "https://en.wikipedia.org/wiki/Artemis_program"
    },
    moon_country_CN: {
      title: "🇨🇳 China (CNSA) in Lunar Orbit",
      meta: "China (CNSA) · Queqiao-2 · Tiandu-1/2 · DRO-A/B",
      summary: "The largest active lunar communications and navigation architecture: Queqiao-2 enabled humanity's first Far Side sample return (Chang'e-6), while Tiandu-1/2 and DRO-A/B test future lunar PNT ('lunar GPS').",
      diff: "China established the world's first dedicated relay bridge to the Moon's Far Side for the International Lunar Research Station (ILRS).",
      wikiUrl: "https://en.wikipedia.org/wiki/Chinese_Lunar_Exploration_Program"
    },
    moon_country_IN: {
      title: "🇮🇳 India (ISRO) in Lunar Orbit",
      meta: "India (ISRO) · Chandrayaan-2 Orbiter · 100 km polar LLO",
      summary: "Operating in a 100 km polar orbit since 2019, the Chandrayaan-2 orbiter carries the OHRC camera (the sharpest lunar imager at ~25 cm/pixel) and a dual-frequency radar searching for buried polar water ice.",
      diff: "Provided landing-site reconnaissance and backup communications relay for India's historic Chandrayaan-3 South Pole touchdown in 2023.",
      wikiUrl: "https://en.wikipedia.org/wiki/Chandrayaan-2"
    },
    moon_country_KR: {
      title: "🇰🇷 South Korea (KARI) in Lunar Orbit",
      meta: "South Korea (KARI) · Danuri (KPLO) · 100 km polar LLO",
      summary: "South Korea's first lunar orbiter (launched 2022). Carries NASA's ultra-sensitive ShadowCam, capable of photographing inside permanently shadowed polar craters using only faint sunlight reflected off crater rims.",
      diff: "Also demonstrated Delay-Tolerant Networking (DTN) — 'space internet' — beaming photos and video from lunar orbit.",
      wikiUrl: "https://en.wikipedia.org/wiki/Danuri"
    }
  };

  const EN_GROUPS = {
    moon_science: {
      label: "Lunar Science & Mapping",
      desc: "Polar & equatorial lunar orbiters mapping topography, geology and polar water ice (LRO, Chandrayaan-2, Danuri, ARTEMIS)."
    },
    moon_relay: {
      label: "Lunar Comms Relay (Queqiao-2)",
      desc: "Deep-space lunar relay & navigation spacecraft serving the lunar Far Side and South Pole (Queqiao-2, Tiandu-1/2)."
    },
    moon_cislunar: {
      label: "Halo NRHO & DRO Orbits",
      desc: "Spacecraft pioneering cislunar Near Rectilinear Halo Orbits (CAPSTONE) and Distant Retrograde Orbits (DRO-A/B)."
    },
    buro1440: {
      label: "Buro 1440 · Rassvet",
      desc: "Russian low-Earth-orbit 5G NTN broadband constellation with optical laser inter-satellite links (Rassvet-1, Rassvet-2, Rassvet-3)."
    },
    russia_gov: {
      label: "Russia (EO · Comms · Sfera)",
      desc: "Spacecraft operated by Roscosmos, RSCC, Gazprom Space Systems and Russian private operators: Arktika-M, Meteor-M, Resurs-P, Express, Yamal, Gonets, Skif-D, Zorky-2M."
    },
    starlink: {
      label: "SpaceX Starlink",
      desc: "The world's largest LEO broadband constellation at 485–570 km altitude in Walker-Delta orbital shells."
    },
    oneweb: {
      label: "OneWeb",
      desc: "Polar low-Earth-orbit broadband constellation at 1,200 km altitude (12 orbital planes, 87.9° inclination)."
    },
    gnss: {
      label: "Navigation (GLONASS · GPS · Galileo · BeiDou)",
      desc: "Global Medium Earth Orbit navigation satellite constellations (19,100–23,222 km) plus IGSO/GEO augmentation."
    },
    stations: {
      label: "Space Stations (ISS · Tiangong)",
      desc: "Crewed multi-module orbital laboratories in low Earth orbit (~390–420 km)."
    },
    science: {
      label: "Science, Weather & Earth Observation",
      desc: "Space telescopes (Hubble), weather satellites, and optical/radar Earth observation missions."
    },
    other_comms: {
      label: "Comms (GEO Belt · Iridium · Kuiper · Qianfan)",
      desc: "Geostationary communications belt (35,786 km), Iridium NEXT, Amazon Project Kuiper, and Qianfan (G60)."
    }
  };

  const EN_CITY_NAMES = {
    "Санкт-Петербург": "Saint Petersburg",
    "Москва": "Moscow",
    "Симферополь": "Simferopol",
    "Мурманск": "Murmansk",
    "Владивосток": "Vladivostok",
    "Тикси (Арктика)": "Tiksi (Arctic)",
    "Сочи (Красная Поляна)": "Sochi (Krasnaya Polyana)",
    "Иркутск · Байкал": "Irkutsk · Lake Baikal",
    "Иркутск": "Irkutsk",
    "Казань": "Kazan",
    "Екатеринбург": "Yekaterinburg",
    "Новосибирск": "Novosibirsk",
    "Нижний Новгород": "Nizhny Novgorod",
    "Самара": "Samara",
    "Ростов-на-Дону": "Rostov-on-Don",
    "Краснодар": "Krasnodar",
    "Воронеж": "Voronezh",
    "Пермь": "Perm",
    "Челябинск": "Chelyabinsk",
    "Уфа": "Ufa",
    "Красноярск": "Krasnoyarsk",
    "Омск": "Omsk",
    "Томск": "Tomsk",
    "Хабаровск": "Khabarovsk",
    "Петропавловск-Камчатский": "Petropavlovsk-Kamchatsky",
    "Якутск": "Yakutsk",
    "Калининград": "Kaliningrad",
    "Архангельск": "Arkhangelsk",
    "Архыз · САО РАН": "Arkhyz · SAO RAS Observatory",
    "Космодром Байконур": "Baikonur Cosmodrome",
    "Космодром Восточный": "Vostochny Cosmodrome",
    "Земля Франца-Иосифа": "Franz Josef Land",
    "Минск": "Minsk",
    "Алматы": "Almaty",
    "Ташкент": "Tashkent",
    "Ереван": "Yerevan",
    "Тбилиси": "Tbilisi",
    "Дубай": "Dubai",
    "Токио": "Tokyo",
    "Париж": "Paris",
    "Нью-Йорк": "New York",
    "Лондон": "London",
    "Берлин": "Berlin",
    "Лос-Анджелес": "Los Angeles",
    "Ваш часовой пояс": "Your Timezone",
    "Моя геопозиция": "My Location"
  };

  const EN_CITY_SUBS = {
    "Россия · СЗФО": "Russia · Northwest",
    "Россия · ЦФО": "Russia · Central",
    "Крым · 44.9° с.ш.": "Crimea · 44.9° N",
    "Заполярье · 68.9° с.ш.": "Arctic Circle · 68.9° N",
    "Дальний Восток · 43.1° с.ш.": "Far East · 43.1° N",
    "Севморпуть · 71.6° с.ш.": "Northern Sea Route · 71.6° N",
    "Юг России · 43.6° с.ш.": "Southern Russia · 43.6° N",
    "Восточная Сибирь": "Eastern Siberia",
    "Поволжье": "Volga Region",
    "Урал": "Ural Region",
    "Академгородок": "Akademgorodok",
    "ЮФО": "Southern Russia",
    "ЦФО": "Central Russia",
    "Башкортостан": "Bashkortostan",
    "Сибирь": "Siberia",
    "Дальний Восток": "Russian Far East",
    "Камчатка": "Kamchatka",
    "Саха (Якутия)": "Sakha (Yakutia)",
    "Балтика": "Baltic Coast",
    "Русский Север": "Russian North",
    "Крупнейший телескоп РФ (БТА)": "Largest Russian Telescope (BTA-6)",
    "Площадка Гагарина": "Gagarin's Start",
    "Амурская область": "Amur Region",
    "Высокая Арктика · 80.6° с.ш.": "High Arctic · 80.6° N",
    "Беларусь": "Belarus",
    "Казахстан · Тянь-Шань": "Kazakhstan · Tian Shan",
    "Узбекистан": "Uzbekistan",
    "Армения · Бюракан": "Armenia · Byurakan",
    "Грузия": "Georgia",
    "ОАЭ": "UAE",
    "Япония": "Japan",
    "Франция": "France",
    "США": "USA"
  };

  const CYR_MAP = {
    "А":"A","Б":"B","В":"V","Г":"G","Д":"D","Е":"E","Ё":"E","Ж":"Zh","З":"Z","И":"I","Й":"Y",
    "К":"K","Л":"L","М":"M","Н":"N","О":"O","П":"P","Р":"R","С":"S","Т":"T","У":"U","Ф":"F",
    "Х":"Kh","Ц":"Ts","Ч":"Ch","Ш":"Sh","Щ":"Shch","Ъ":"","Ы":"Y","Ь":"","Э":"E","Ю":"Yu","Я":"Ya",
    "а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ё":"e","ж":"zh","з":"z","и":"i","й":"y",
    "к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f",
    "х":"kh","ц":"ts","ч":"ch","ш":"sh","щ":"shch","ъ":"","ы":"y","ь":"","э":"e","ю":"yu","я":"ya"
  };

  const EN_META_OPERATOR = {
    "CMSA (Китай)": "CMSA (China)",
    "NASA / ESA": "NASA / ESA",
    "АО «Спутниковая система Гонец»": "Gonets Satellite System JSC",
    "Бюро 1440 (ИКС Холдинг)": "Buro 1440 (ICS Holding)",
    "ГПКС": "RSCC (Russian Satellite Communications Co.)",
    "ГПКС (Космическая связь)": "RSCC (Russian Satellite Communications Co.)",
    "Газпром космические системы": "Gazprom Space Systems",
    "Роскосмос": "Roscosmos",
    "Роскосмос / NASA / ESA / JAXA / CSA": "Roscosmos / NASA / ESA / JAXA / CSA",
    "Роскосмос / ВКС РФ": "Roscosmos / Russian Space Forces",
    "Роскосмос / ИСС Решетнёва": "Roscosmos / Reshetnev ISS",
    "Роскосмос / НПО Машиностроения": "Roscosmos / NPO Mashinostroyeniya",
    "Роскосмос / Росгидромет": "Roscosmos / Roshydromet",
    "Роскосмос / ФГБУ «Планета» / ГПКС": "Roscosmos / Planeta SRC / RSCC",
    "СПУТНИКС (Sitronics Group)": "Sputnix (Sitronics Group)"
  };

  const EN_META_SITE = {
    "Байконур / Кеннеди": "Baikonur / Kennedy Space Center",
    "Байконур / Плесецк (Союз-2.1б / Фрегат)": "Baikonur / Plesetsk (Soyuz-2.1b / Fregat)",
    "Восточный (Союз-2.1б)": "Vostochny Cosmodrome (Soyuz-2.1b)",
    "Восточный / Байконур": "Vostochny / Baikonur Cosmodrome",
    "Вэньчан (Чанчжэн-5B)": "Wenchang (Long March 5B)",
    "Космодром Байконур (Протон-М)": "Baikonur Cosmodrome (Proton-M)",
    "Космодром Восточный": "Vostochny Cosmodrome",
    "Космодром Восточный (Союз-2.1б)": "Vostochny Cosmodrome (Soyuz-2.1b)",
    "Космодром Плесецк": "Plesetsk Cosmodrome",
    "Космодром Плесецк (Союз-2.1б)": "Plesetsk Cosmodrome (Soyuz-2.1b)",
    "Космодром Плесецк / Байконур": "Plesetsk / Baikonur Cosmodrome",
    "Мыс Канаверал (Space Shuttle Discovery)": "Cape Canaveral (Space Shuttle Discovery)"
  };

  const EN_META_ROLE = {
    "Атлантический геостационарный узел связи": "Atlantic geostationary communications hub",
    "Вещание и связь для Сибири и Дальнего Востока": "Broadcasting and communications for Siberia and the Far East",
    "Всепогодный радиолокационный спутник ДЗЗ S-диапазона (РСА)": "All-weather S-band synthetic aperture radar (SAR) Earth observation satellite",
    "Второй аппарат арктической гидрометеорологической системы «Арктика-М»": "Second spacecraft of the Arktika-M Arctic hydrometeorological constellation",
    "Второй радиолокационный аппарат всепогодной съёмки Севморпути": "Second all-weather SAR radar imaging satellite for the Northern Sea Route",
    "Второй серийный кластер коммерческой низкоорбитальной системы ШПД «Рассвет»": "Second production batch of the Rassvet commercial LEO broadband constellation",
    "Высокодетальное оптико-электронное зондирование Земли (<1 м)": "High-resolution electro-optical Earth observation (<1 m)",
    "Высокоэллиптическая система широкополосной связи над всей территорией России и Арктикой": "Highly elliptical broadband communications system covering Russia and the Arctic",
    "Геостационарный гидрометеорологический спутник": "Geostationary hydrometeorological weather satellite",
    "Геостационарный метеоспутник Дальневосточного сектора": "Geostationary weather satellite covering the Far East sector",
    "Геостационарный метеоспутник над Индийским океаном и Сибирью": "Geostationary weather satellite over the Indian Ocean and Siberia",
    "Геостационарный спутник связи и вещания": "Geostationary communications and broadcast satellite",
    "Геостационарный спутник-ретранслятор системы «Луч»": "Geostationary data relay satellite of the Luch system",
    "Геостационарный телекоммуникационный аппарат": "Geostationary telecommunications spacecraft",
    "Гидрометеорологический мониторинг Арктического региона с высокоэллиптической орбиты «Молния»": "Arctic hydrometeorological monitoring from a Molniya highly elliptical orbit",
    "Гидрометеорологический спутник солнечно-синхронной орбиты": "Sun-synchronous hydrometeorological weather satellite",
    "Гиперспектральная и высокодетальная съёмка Земли": "Hyperspectral and high-resolution Earth imaging",
    "Глобальная навигационная спутниковая система ГЛОНАСС (1-я орбитальная плоскость)": "GLONASS global navigation satellite system (Orbital Plane 1)",
    "Глобальная навигационная спутниковая система ГЛОНАСС (2-я орбитальная плоскость)": "GLONASS global navigation satellite system (Orbital Plane 2)",
    "Глобальная навигационная спутниковая система ГЛОНАСС (3-я орбитальная плоскость)": "GLONASS global navigation satellite system (Orbital Plane 3)",
    "Демонстратор среднеорбитальной системы ШПД проекта «Сфера» (8 070 км)": "Medium-Earth-orbit broadband demonstrator for the Sfera program (8,070 km)",
    "Китайская многомодульная орбитальная пилотируемая станция «Тяньгун»": "China's multi-module crewed orbital space station Tiangong",
    "Космический оптический и УФ-телескоп с зеркалом 2.4 м": "Optical and ultraviolet space telescope with a 2.4 m primary mirror",
    "Международная космическая станция (вкл. Российский сегмент: Заря, Звезда, МЛМ «Наука», Причал)": "International Space Station (including Russian segment: Zarya, Zvezda, Nauka MLM, Prichal)",
    "Миссия «Рассвет-2»: стандарт 5G NTN и терминалы межспутниковой лазерной связи (10 Гбит/с)": "Rassvet-2 mission: 5G NTN payload and 10 Gbps optical inter-satellite laser links",
    "Низкоорбитальная система персональной спутниковой связи и передачи данных": "Low-Earth-orbit personal satellite communications and data messaging system",
    "Новейший метеорологический КА серии «Метеор-М»": "Latest-generation Meteor-M meteorological spacecraft",
    "Оперативная метеорология, мониторинг облачности и ледовой обстановки": "Operational meteorology, cloud cover and sea-ice monitoring",
    "Оперативный мониторинг техногенных и природных ЧС, лесных пожаров": "Operational monitoring of natural & industrial emergencies and wildfires",
    "Первый серийный кластер коммерческой группировки ШПД «Рассвет» (5G NTN + лазерное кольцо)": "First production cluster of the Rassvet commercial LEO broadband constellation (5G NTN + laser ring)",
    "Самый мощный КА связи в Ka-диапазоне в парке «Газпром СП»": "Most powerful Ka-band communications satellite in the Gazprom Space Systems fleet",
    "Связь в Сибири, АТР и Индийском океане": "Communications across Siberia, Asia-Pacific and the Indian Ocean",
    "Связь и ШПД в C/Ku/L-диапазонах": "C/Ku/L-band satellite communications and broadband",
    "Спутник связи Северного морского пути на высокоэллиптической орбите": "Highly elliptical orbit communications satellite for the Northern Sea Route",
    "Спутник связи серии «Ямал»": "Yamal series communications satellite",
    "Тяжёлый геостационарный аппарат связи": "Heavy geostationary communications spacecraft",
    "Частный российский малый КА ДЗЗ / мониторинга морских судов АИС": "Private Russian smallsat for Earth observation & maritime AIS vessel tracking",
    "Экспериментальная миссия ШПД «Рассвет-1», тест Ка/Ku-диапазона и ЭРД": "Rassvet-1 experimental LEO broadband mission testing Ka/Ku-band payloads and electric propulsion",
    "Экспериментальный спутник интернета вещей (IoT)": "Experimental Internet-of-Things (IoT) satellite"
  };

  function translateSatDate(ruDate) {
    if (!ruDate) return "";
    return ruDate
      .replace(/\s*г\.$/, "")
      .replace("января", "Jan").replace("февраля", "Feb").replace("марта", "Mar")
      .replace("апреля", "Apr").replace("мая", "May").replace("июня", "Jun")
      .replace("июля", "Jul").replace("августа", "Aug").replace("сентября", "Sep")
      .replace("октября", "Oct").replace("ноября", "Nov").replace("декабря", "Dec");
  }

  function satMeta(meta) {
    if (!meta || currentLang !== "en") return meta;
    if (meta.en) return { ...meta.en, wikiUrl: meta.wikiUrl };
    return {
      date: translateSatDate(meta.date),
      site: EN_META_SITE[meta.site] || translitCyrillic(meta.site),
      operator: EN_META_OPERATOR[meta.operator] || translitCyrillic(meta.operator),
      role: EN_META_ROLE[meta.role] || translitCyrillic(meta.role),
      wikiUrl: meta.wikiUrl
    };
  }

  function translitCyrillic(str) {
    if (!str || !/[А-Яа-яЁё№]/.test(str)) return str;
    let out = str
      .replace("МКС / ISS (Звезда · Наука · Destiny)", "ISS (Zvezda · Nauka · Destiny)")
      .replace("Телескоп Хаббл (Hubble / HST)", "Hubble Space Telescope (HST)")
      .replace("Тяньгун / CSS Tiangong (Тяньхэ)", "Tiangong Space Station (CSS / Tianhe)")
      .replace("СКИФ-Д (Сфера)", "SKIF-D (Sfera)")
      .replace("МАРАФОН-IoT Демо", "MARATHON-IoT Demo")
      .replace(/ЭКСПРЕСС-АМУ/g, "EXPRESS-AMU")
      .replace(/ЭКСПРЕСС-АМ/g, "EXPRESS-AM")
      .replace(/ЭКСПРЕСС-РВ/g, "EXPRESS-RV")
      .replace(/ЭКСПРЕСС/g, "EXPRESS")
      .replace(/ЭЛЕКТРО-Л/g, "ELEKTRO-L")
      .replace(/АРКТИКА-М/g, "ARKTIKA-M")
      .replace(/ГЛОНАСС/g, "GLONASS")
      .replace(/ГОНЕЦ-М/g, "GONETS-M")
      .replace(/ЗОРКИЙ/g, "ZORKY")
      .replace(/КАНОПУС-В/g, "KANOPUS-V")
      .replace(/КОНДОР-ФКА/g, "KONDOR-FKA")
      .replace(/КОСМОС/g, "COSMOS")
      .replace(/ЛУЧ/g, "LUCH")
      .replace(/МЕРИДИАН-М/g, "MERIDIAN-M")
      .replace(/МЕТЕОР-М/g, "METEOR-M")
      .replace(/РАССВЕТ/g, "RASSVET")
      .replace(/РЕСУРС-П/g, "RESURS-P")
      .replace(/СИТРО-АИС/g, "SITRO-AIS")
      .replace(/ЯМАЛ/g, "YAMAL")
      .replace(/ЦЮЭЦЯО-2/g, "QUEQIAO-2")
      .replace(/ТЯНЬДУ-1/g, "TIANDU-1")
      .replace(/ТЯНЬДУ-2/g, "TIANDU-2")
      .replace(/ДАЛЬНЯЯ РЕТРОГРАДНАЯ/g, "DISTANT RETROGRADE")
      .replace(/ЦИСЛУННАЯ НАВИГАЦИЯ/g, "CISLUNAR NAV")
      .replace(/№/g, "#");
    if (/[А-Яа-яЁё]/.test(out)) {
      out = out.replace(/[А-Яа-яЁё]/g, (ch) => CYR_MAP[ch] ?? ch);
    }
    return out;
  }

  const EN_ALT_RINGS = {
    "420 км · МКС": "420 km · ISS",
    "550 км · НОО (Starlink / Рассвет)": "550 km · LEO (Starlink / Rassvet)",
    "1 200 км · OneWeb": "1,200 km · OneWeb",
    "8 070 км · СОО (Скиф-Д)": "8,070 km · MEO",
    "19 130 км · ГЛОНАСС / GPS": "19,130 km · GLONASS / GPS",
    "35 786 км · Геостационарная (ГСО)": "35,786 km · Geostationary (GEO)",
    "100 км · НЛО (LRO / Чандраян-2 / Danuri)": "100 km · LLO (LRO / Chandrayaan-2 / Danuri)",
    "500 км · СЛО": "500 km · MLO",
    "4 000 км · Средняя лунная": "4,000 km · Medium Lunar",
    "16 940 км · Цюэцяо-2 (связь)": "16,940 km · Queqiao-2 Relay",
    "36 000 км · Орбита DRO": "36,000 km · DRO Orbit",
    "68 500 км · Гало NRHO (CAPSTONE)": "68,500 km · NRHO Halo (CAPSTONE)"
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
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      if (!el.dataset.i18nRuTitle) el.dataset.i18nRuTitle = el.title || "";
    });
    Object.keys(EN_TITLES).forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.dataset.i18nRuTitle) el.dataset.i18nRuTitle = el.title || "";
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
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const k = el.dataset.i18nTitle;
      el.title = isEn && EN_STRINGS[k] ? EN_STRINGS[k] : (el.dataset.i18nRuTitle || el.title);
    });
    Object.keys(EN_TITLES).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.title = isEn ? EN_TITLES[id] : (el.dataset.i18nRuTitle || el.title);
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
    countryName(code, ruFallback) {
      return currentLang === "en" && EN_COUNTRY_NAMES[code] ? EN_COUNTRY_NAMES[code] : (ruFallback || code);
    },
    orbitClassLabel(idx, ruFallback) {
      return currentLang === "en" && EN_ORBIT_CLASSES[idx] ? EN_ORBIT_CLASSES[idx] : ruFallback;
    },
    starName(ruName) {
      return currentLang === "en" && EN_STARS[ruName] ? EN_STARS[ruName] : ruName;
    },
    compass(ruDir) {
      return currentLang === "en" && EN_COMPASS[ruDir] ? EN_COMPASS[ruDir] : ruDir;
    },
    modelSpec(key, ruSpec) {
      if (currentLang === "en" && EN_MODEL_SPECS[key]) {
        return { ...ruSpec, ...EN_MODEL_SPECS[key] };
      }
      return ruSpec;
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
      if (currentLang !== "en") return ruName;
      return EN_CITY_NAMES[ruName] || translitCyrillic(ruName);
    },
    citySub(ruSub) {
      if (currentLang !== "en") return ruSub;
      return EN_CITY_SUBS[ruSub] || translitCyrillic(ruSub);
    },
    groupLabel(key, ruLabel) {
      return currentLang === "en" && EN_GROUPS[key] ? EN_GROUPS[key].label : ruLabel;
    },
    groupDesc(key, ruDesc) {
      return currentLang === "en" && EN_GROUPS[key] ? EN_GROUPS[key].desc : ruDesc;
    },
    satName(rawName) {
      return currentLang === "en" ? translitCyrillic(rawName) : rawName;
    },
    satMeta(meta) {
      return satMeta(meta);
    },
    numLocale() {
      return currentLang === "en" ? "en-US" : "ru-RU";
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
