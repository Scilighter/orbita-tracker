/**
 * ORBITA — AAA WebGL2 3D Orbital Engine (v3)
 * Features:
 *   - Physical Rayleigh + Henyey-Greenstein Mie Atmosphere, Solar Corona & Earth Umbra/Penumbra Eclipse Shadows
 *   - Analytical 360° Orbital IBL Reflection Cubemap + Brushed Metallic Whipple Cladding (fixes ISS metal skin!)
 *   - Works across ALL orbits (LEO, MEO, GEO 35,786 km, HEO) with mathematically collision-free neighbor scaling
 *   - Subtle 3D Orbital Altitude Scale Diagram + Configurable Layers System
 *   - Spacewalking Orlan-MKS Cosmonaut outside ISS in 3D Hangar
 *   - Adaptive Multi-Hardware FPS Governor (100–165+ FPS Desktop GPU, 60 FPS M2 Air, >=24–30 FPS Mobile/Low-end)
 */
(function () {
  "use strict";

  // ===========================================================================
  // 4x4 MATRIX & VECTOR UTILITIES (Zero per-frame GC)
  // ===========================================================================
  function mat4Identity(out) {
    out.fill(0);
    out[0] = out[5] = out[10] = out[15] = 1;
    return out;
  }

  function mat4Perspective(out, fovyRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovyRad * 0.5);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1.0;
    out[14] = (2.0 * far * near) / (near - far);
    return out;
  }

  function mat4LookAt(out, eye, center, up) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz);
    if (len < 1e-6) { xx = 1; xy = 0; xz = 0; } else { xx /= len; xy /= len; xz /= len; }

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function mat4Multiply(out, a, b) {
    const a00=a[0],a01=a[1],a02=a[2],a03=a[3], a10=a[4],a11=a[5],a12=a[6],a13=a[7];
    const a20=a[8],a21=a[9],a22=a[10],a23=a[11], a30=a[12],a31=a[13],a32=a[14],a33=a[15];
    for (let i = 0; i < 4; i++) {
      const b0=b[i*4], b1=b[i*4+1], b2=b[i*4+2], b3=b[i*4+3];
      out[i*4]   = b0*a00 + b1*a10 + b2*a20 + b3*a30;
      out[i*4+1] = b0*a01 + b1*a11 + b2*a21 + b3*a31;
      out[i*4+2] = b0*a02 + b1*a12 + b2*a22 + b3*a32;
      out[i*4+3] = b0*a03 + b1*a13 + b2*a23 + b3*a33;
    }
    return out;
  }

  function mat4RotateY(out, rad) {
    mat4Identity(out);
    const c = Math.cos(rad), s = Math.sin(rad);
    out[0] = c; out[2] = -s;
    out[8] = s; out[10] = c;
    return out;
  }

  function buildSpacecraftMatrix(out, pos, vel, scale) {
    let yx = pos[0], yy = pos[1], yz = pos[2];
    let ly = Math.hypot(yx, yy, yz) || 1;
    yx /= ly; yy /= ly; yz /= ly;

    let xx = vel[0], xy = vel[1], xz = vel[2];
    const vd = xx * yx + xy * yy + xz * yz;
    xx -= vd * yx; xy -= vd * yy; xz -= vd * yz;
    let lx = Math.hypot(xx, xy, xz);
    if (lx < 1e-5) {
      xx = -yz; xy = 0; xz = yx;
      lx = Math.hypot(xx, xy, xz) || 1;
    }
    xx /= lx; xy /= lx; xz /= lx;

    const zx = xy * yz - xz * yy;
    const zy = xz * yx - xx * yz;
    const zz = xx * yy - xy * yx;

    out[0] = xx * scale; out[1] = xy * scale; out[2] = xz * scale; out[3] = 0;
    out[4] = yx * scale; out[5] = yy * scale; out[6] = yz * scale; out[7] = 0;
    out[8] = zx * scale; out[9] = zy * scale; out[10] = zz * scale; out[11] = 0;
    out[12] = pos[0];    out[13] = pos[1];    out[14] = pos[2];    out[15] = 1;
    return out;
  }

  function normalizeAngleDiff(target, current) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff;
  }

  // Altitude Scale Reference Rings: [altKm, radiusUnits, label]
  const ALTITUDE_RINGS = [
    { altKm: 420,   r: 1.0658, label: "420 км · МКС" },
    { altKm: 550,   r: 1.0862, label: "550 км · НОО (Starlink / Рассвет)" },
    { altKm: 1200,  r: 1.1881, label: "1 200 км · OneWeb" },
    { altKm: 8070,  r: 2.2653, label: "8 070 км · СОО (Скиф-Д)" },
    { altKm: 19130, r: 3.9993, label: "19 130 км · ГЛОНАСС / GPS" },
    { altKm: 35786, r: 6.6107, label: "35 786 км · Геостационарная (ГСО)" }
  ];

  // ===========================================================================
  // AAA GLSL SHADERS (#version 300 es)
  // ===========================================================================

  const STAR_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec4 aColorSize;
  uniform mat4 uViewProjNoTrans;
  uniform float uDpr;
  out vec3 vColor;
  out float vIsSun;
  void main() {
    vColor = aColorSize.rgb;
    vIsSun = aColorSize.a > 20.0 ? 1.0 : 0.0;
    vec4 clip = uViewProjNoTrans * vec4(aPos, 1.0);
    gl_Position = clip.xyww;
    gl_PointSize = aColorSize.a * uDpr;
  }`;

  const STAR_FS = `#version 300 es
  precision highp float;
  in vec3 vColor;
  in float vIsSun;
  out vec4 fragColor;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d) * 2.0;
    if (r > 1.0) discard;
    if (vIsSun > 0.5) {
      // Blazing solar disc + anamorphic/radial AAA corona flare
      float core = smoothstep(0.18, 0.03, r);
      float streakH = exp(-abs(d.y) * 34.0) * exp(-abs(d.x) * 3.5) * 0.55;
      float halo = exp(-r * 4.0) * 0.90 + exp(-r * 1.65) * 0.28 + streakH;
      vec3 col = mix(vec3(1.0, 0.82, 0.52), vec3(1.0, 1.0, 0.98), core);
      float a = clamp(core + halo, 0.0, 1.0);
      fragColor = vec4(col * a * 1.55, a);
    } else {
      float alpha = exp(-r * r * 2.8);
      fragColor = vec4(vColor * alpha, alpha);
    }
  }`;

  // Deep Space Celestial Skybox (Milky Way Galactic Band + Great Rift Dust Lanes + Subtle Deep-Space Nebula)
  // Carefully calibrated to stay atmospheric & low-noise so satellites remain 100% crisp and unmistakable!
  const SKYBOX_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  uniform mat4 uViewProjNoTrans;
  out vec3 vDir;
  void main() {
    vDir = aPos;
    vec4 clip = uViewProjNoTrans * vec4(aPos * 60.0, 1.0);
    gl_Position = clip.xyww;
  }`;

  const SKYBOX_FS = `#version 300 es
  precision highp float;
  in vec3 vDir;
  uniform vec3 uSunDir;
  out vec4 fragColor;

  float hash31(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * vnoise3(p);
      p = p * 2.04 + vec3(13.7, -7.3, 5.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);

    // Rotate ECI direction into real Galactic coordinates (~62.8 deg inclination to celestial equator)
    // Match the exact rotation matrix used in _initStarfield() so Milky Way stars & band align 1:1!
    vec3 g;
    g.x =  0.8677 * d.x + 0.1981 * d.y - 0.4559 * d.z;
    g.y = -0.4971 * d.x + 0.3459 * d.y - 0.7959 * d.z;
    g.z =  0.0000 * d.x + 0.9171 * d.y + 0.3987 * d.z;

    // Galactic latitude (g.y = 0 along the Milky Way plane)
    float lat = abs(g.y);
    float bandWide = exp(-lat * lat * 9.0);
    float bandCore = exp(-lat * lat * 32.0);

    // Galactic center bulge (Sagittarius direction around +X in galactic coords)
    float bulgeMask = smoothstep(-0.25, 1.0, g.x) * exp(-lat * lat * 14.0);

    // Multi-scale Milky Way star-cloud structure + dark Great Rift dust lane
    float cloudBig = fbm3(g * 3.2);
    float cloudFine = fbm3(g * 9.0 + vec3(2.4, -1.8, 4.1));
    float starDust = fbm3(g * 22.0 + vec3(-5.1, 3.7, 1.9));
    float riftNoise = fbm3(vec3(g.x * 4.8, g.y * 12.5, g.z * 4.8) + vec3(7.1, 0.4, -3.2));
    float dustRift = smoothstep(0.38, 0.70, riftNoise) * exp(-lat * lat * 75.0);

    // Rich deep-space cosmic navy base (atmospheric, never flat dead black)
    vec3 col = vec3(0.010, 0.016, 0.034);
    col += vec3(0.008, 0.014, 0.030) * (0.35 + 0.65 * cloudBig);

    // Photographic Milky Way: luminous indigo-silver arms + warm champagne galactic core + dark Great Rift
    vec3 armCol = vec3(0.16, 0.22, 0.35);
    vec3 coreCol = vec3(0.36, 0.29, 0.21);
    float mwIntensity = (bandWide * (0.42 + 0.58 * cloudBig) + bandCore * (0.35 + 0.65 * cloudFine) * 0.72);
    mwIntensity *= (0.85 + 0.30 * starDust);
    mwIntensity *= (1.0 - dustRift * 0.74);
    col += mix(armCol, coreCol, bulgeMask * 0.65) * mwIntensity * 0.92;

    // Subtle deep-space rose/violet & teal nebula wisps embedded in the Milky Way
    float nebMask = smoothstep(0.56, 0.84, fbm3(g * 4.4 + vec3(-4.2, 6.1, 2.3))) * bandWide;
    col += vec3(0.11, 0.055, 0.145) * nebMask * 0.52;

    // Gentle zodiacal glow near the Sun direction
    float sunAlign = max(0.0, dot(d, normalize(uSunDir)));
    col += vec3(0.045, 0.038, 0.028) * pow(sunAlign, 7.0);

    fragColor = vec4(col, 1.0);
  }`;

  // 3D Astronomical Moon Shader (Procedural Lunar Maria + Craters + Real Sun Phase + Earthshine!)
  const MOON_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  uniform mat4 uViewProjNoTrans;
  uniform vec3 uMoonCenter;
  uniform float uMoonRadius;
  out vec3 vLocalNorm;
  void main() {
    vLocalNorm = normalize(aPos);
    vec3 worldPos = uMoonCenter + aPos * uMoonRadius;
    gl_Position = uViewProjNoTrans * vec4(worldPos, 1.0);
  }`;

  const MOON_FS = `#version 300 es
  precision highp float;
  in vec3 vLocalNorm;
  uniform vec3 uSunDir;
  out vec4 fragColor;

  float hash31(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }

  float fbmMoon(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * vnoise3(p);
      p = p * 2.12 + vec3(4.3, -2.9, 6.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vLocalNorm);
    vec3 L = normalize(uSunDir);

    // Lunar Maria (dark basaltic seas) vs bright anorthosite highlands
    float mariaNoise = fbmMoon(N * 2.4 + vec3(1.2, -0.5, 2.8));
    float mariaMask = smoothstep(0.44, 0.60, mariaNoise);
    float microCraters = fbmMoon(N * 14.5);
    float fineDust = vnoise3(N * 34.0);

    vec3 highlands = vec3(0.84, 0.83, 0.79);
    vec3 maria = vec3(0.36, 0.38, 0.42);
    vec3 albedo = mix(highlands, maria, mariaMask);
    albedo *= (0.82 + 0.30 * microCraters) * (0.92 + 0.14 * fineDust);

    // Subtle crater rim shading along terminator
    float bump = (microCraters - 0.5) * 0.28;
    float ndl = dot(N, L) + bump * 0.38;
    // Lommel-Seeliger-like powdery regolith falloff (crisp terminator, luminous matte lunar surface)
    float lit = smoothstep(-0.05, 0.12, ndl) * pow(max(0.0, ndl), 0.65);

    // Soft blue-grey Earthshine ("пепельный свет") on the dark side so full lunar disc is always recognizable
    vec3 earthshine = vec3(0.075, 0.092, 0.130) * albedo;
    vec3 col = albedo * lit * 1.38 + earthshine * (1.0 - lit * 0.65);

    fragColor = vec4(col, 1.0);
  }`;

  const EARTH_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec2 aUv;
  uniform mat4 uViewProj;
  uniform mat4 uModel;
  out vec3 vLocalPos;
  out vec3 vWorldPos;
  out vec3 vWorldNorm;
  out vec2 vUv;
  void main() {
    vLocalPos = aPos;
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize((uModel * vec4(aPos, 0.0)).xyz);
    vUv = aUv;
    gl_Position = uViewProj * wp;
  }`;

  const EARTH_FS = `#version 300 es
  precision highp float;
  in vec3 vLocalPos;
  in vec3 vWorldPos;
  in vec3 vWorldNorm;
  in vec2 vUv;

  uniform sampler2D uTexDay;
  uniform sampler2D uTexMaps;
  uniform sampler2D uTexNight;
  uniform sampler2D uTexOnlineTopo;
  uniform sampler2D uTexOnlineWater;
  uniform int uHasOnlineMaps;
  uniform int uEarthUltra;
  uniform int uOpticalFx;
  uniform int uShowClouds;
  uniform int uShowNightLights;
  uniform int uShowGraticule;
  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform float uCloudDrift;
  uniform float uTimeSec;

  out vec4 fragColor;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
          mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
          mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float microFbm(vec3 p) {
    float v = 0.52 * noise3D(p);
    v += 0.28 * noise3D(p * 2.35);
    v += 0.14 * noise3D(p * 5.6);
    return v;
  }

  // Quintic C2 sub-texel filter eliminates rectangular bilinear "pixel blocks/flowers" on close LEO zoom!
  vec3 sample8KSmooth(sampler2D tex, vec2 uv, float closeBlend) {
    vec3 base = texture(tex, uv).rgb;
    if (closeBlend <= 0.005) return base;
    vec2 res = vec2(textureSize(tex, 0));
    vec2 p = uv * res - 0.5;
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 sf = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 smoothUv = (i + 0.5 + sf) / res;
    vec3 crisp = textureLod(tex, smoothUv, 0.0).rgb;
    return mix(base, crisp, closeBlend);
  }

  // 3D Cellular Micro-Spark Lattice on Unit Sphere (zero UV pole distortion, tiny crisp burning city points!)
  float citySparkLayer(vec3 spherePos, float freq, float density, float sharpness) {
    vec3 p = spherePos * freq;
    vec3 cell = floor(p);
    vec3 fracP = fract(p);
    float rndExist = hash31(cell);
    float rndX = hash31(cell + vec3(19.1, 7.3, 3.7));
    float rndY = hash31(cell + vec3(5.9, 23.4, 11.2));
    float rndZ = hash31(cell + vec3(13.3, 2.7, 29.8));

    // Probability of a lit town/intersection in this cell scales directly with real VIIRS urban density!
    float activeMask = smoothstep(rndExist * 0.92, rndExist * 0.92 + 0.08, density);
    if (activeMask <= 0.001) return 0.0;

    vec3 center = vec3(0.18 + 0.64 * rndX, 0.18 + 0.64 * rndY, 0.18 + 0.64 * rndZ);
    float dist = length(fracP - center);
    // Tiny hot core + tight halo -> reads as a crisp burning pinpoint, never a blurry blob
    float radius = mix(0.17, 0.33, density);
    float spark = smoothstep(radius, 0.0, dist);
    spark = pow(spark, sharpness) * (0.55 + 0.75 * rndZ);
    return spark * activeMask;
  }

  // Clean zero-noise human settlement density from 8K NASA Suomi NPP Black Marble
  float extractCityDensity(vec3 rawNight, float ocean) {
    // Unlit oceans/deserts in Black Marble have B >= R; all real human lights have warm R > B or high R+G!
    float warmSignal = max(0.0, rawNight.r - rawNight.b * 0.66);
    float coreSignal = max(0.0, dot(rawNight, vec3(0.46, 0.46, 0.08)) - 0.068);
    float d = clamp(max(warmSignal * 1.42, coreSignal * 1.15), 0.0, 1.0);
    // Crisp noise floor cut + ocean mask so uninhabited areas are 100% dark
    d = smoothstep(0.022, 0.92, d) * (1.0 - smoothstep(0.42, 0.82, ocean));
    return d;
  }

  void main() {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    float camDist = length(uCamPos - vWorldPos);
    float closeTexBlend = smoothstep(1.35, 0.35, camDist);

    vec3 dayCol = uEarthUltra == 1
      ? sample8KSmooth(uTexDay, vUv, closeTexBlend)
      : textureLod(uTexDay, vUv, 2.0).rgb;
    vec3 maps = uEarthUltra == 1
      ? sample8KSmooth(uTexMaps, vUv, closeTexBlend * 0.75)
      : textureLod(uTexMaps, vUv, 1.0).rgb;

    float oceanMask = smoothstep(0.32, 0.72, maps.r);

    // 4K DEM + 8K Albedo Micro-Slope Normal Mapping (4x sharper coastlines, mountains & river valleys!)
    vec2 texel4k = vec2(1.0 / 4096.0, 1.0 / 2048.0);
    vec2 texel8k = vec2(1.0 / 8192.0, 1.0 / 4096.0);
    float hR = texture(uTexMaps, vUv + vec2(texel4k.x, 0.0)).g;
    float hL = texture(uTexMaps, vUv - vec2(texel4k.x, 0.0)).g;
    float hU = texture(uTexMaps, vUv - vec2(0.0, texel4k.y)).g;
    float hD = texture(uTexMaps, vUv + vec2(0.0, texel4k.y)).g;

    // Fine 8K satellite photo relief gradient on land (captures real canyons, ridges & coastlines at 8192x4096!)
    float aR = dot(texture(uTexDay, vUv + vec2(texel8k.x, 0.0)).rgb, vec3(0.333));
    float aL = dot(texture(uTexDay, vUv - vec2(texel8k.x, 0.0)).rgb, vec3(0.333));
    float aU = dot(texture(uTexDay, vUv - vec2(0.0, texel8k.y)).rgb, vec3(0.333));
    float aD = dot(texture(uTexDay, vUv + vec2(0.0, texel8k.y)).rgb, vec3(0.333));
    float landFactor = 1.0 - oceanMask;

    vec3 east = normalize(vec3(-N.z, 0.0, N.x) + vec3(1e-5, 0.0, 0.0));
    vec3 north = normalize(cross(N, east));
    float dHx = (hR - hL) * 4.2 + (aR - aL) * 1.45 * landFactor;
    float dHy = (hU - hD) * 4.2 + (aU - aD) * 1.45 * landFactor;
    vec3 bumpedN = normalize(N - east * dHx - north * dHy);

    if (uEarthUltra == 1) {
      float zoomFade = smoothstep(3.2, 0.22, camDist);
      if (zoomFade > 0.01) {
        if (oceanMask < 0.5) {
          // Multi-octave ultra-fine continental micro-texture so close LEO views never blur into pixels!
          vec3 sp = vLocalPos * 240.0;
          float m0 = microFbm(sp);
          float mX = microFbm(sp + vec3(0.06, 0.0, 0.0));
          float mY = microFbm(sp + vec3(0.0, 0.06, 0.0));
          float ultraFine = noise3D(vLocalPos * 1450.0) * 0.6 + noise3D(vLocalPos * 3400.0) * 0.4 - 0.5;
          vec3 microGrad = vec3(mX - m0, mY - m0, 0.0) * (1.75 * zoomFade);
          bumpedN = normalize(bumpedN - east * microGrad.x - north * microGrad.y);
          dayCol *= (1.0 + ((m0 - 0.46) * 0.18 + ultraFine * 0.13) * zoomFade);
        } else {
          vec3 wp = vLocalPos * 340.0 + vec3(uTimeSec * 0.05, 0.0, -uTimeSec * 0.035);
          float w0 = noise3D(wp);
          float w1 = noise3D(wp + vec3(0.12, 0.0, 0.12));
          bumpedN = normalize(N + east * (w1 - w0) * 0.20 * zoomFade + north * (w0 - 0.5) * 0.14 * zoomFade);
        }
      }
    }

    float ndlMacro = dot(N, L);
    float ndlBump = max(0.0, dot(bumpedN, L));
    float ndv = max(0.001, dot(N, V));
    float dayFactor = smoothstep(-0.14, 0.18, ndlMacro);
    float twilight = exp(-pow((ndlMacro + 0.02) / 0.135, 2.0));

    // Projected shadow from elevated 3D clouds (offset opposite to solar azimuth!)
    vec2 sunTan = vec2(dot(L, east), -dot(L, north)) * 0.0034;
    vec2 shadowUv = vec2(fract(vUv.x - uCloudDrift - sunTan.x), clamp(vUv.y - sunTan.y, 0.0, 1.0));
    float cloudShadow = uShowClouds == 1 ? texture(uTexMaps, shadowUv).b : 0.0;
    vec2 cloudUv = vec2(fract(vUv.x - uCloudDrift), vUv.y);
    float flatCloud = (uEarthUltra == 0 && uShowClouds == 1) ? texture(uTexMaps, cloudUv).b : 0.0;

    // Warm golden low-angle sunlight tint at sunrise/sunset terminator!
    vec3 sunTint = mix(vec3(1.04, 1.01, 0.98), vec3(1.08, 0.58, 0.30), twilight * 0.78);
    vec3 litSurface = dayCol * sunTint * (0.03 + 1.22 * ndlBump) * (1.0 - 0.52 * cloudShadow * dayFactor);

    // AAA Physical Fresnel + GGX Ocean Reflection (water reflects sky blue at grazing angles + blazing solar path!)
    if (oceanMask > 0.05) {
      vec3 H = normalize(L + V);
      float ndh = max(0.0, dot(bumpedN, H));
      float waterFresnel = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(bumpedN, V)), 5.0);
      float sunVis = (1.0 - cloudShadow * 0.82) * smoothstep(-0.05, 0.22, ndlMacro);
      float specCore = pow(ndh, 160.0) * 1.45;
      float specGlitter = pow(ndh, 28.0) * 0.34;
      vec3 sunGlintCol = mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.52, 0.24), twilight * 0.85);
      litSurface += sunGlintCol * (specCore + specGlitter) * oceanMask * sunVis;
      // Sky Rayleigh reflection on grazing ocean horizon
      vec3 skyRefl = mix(vec3(0.14, 0.42, 0.86), vec3(0.95, 0.48, 0.24), twilight * 0.7) * dayFactor;
      litSurface = mix(litSurface, skyRefl * 0.65, waterFresnel * oceanMask * 0.55);
    }

    if (flatCloud > 0.005) {
      vec3 cloudTint = mix(vec3(1.0), vec3(1.0, 0.56, 0.32), twilight * 0.75);
      float cloudLit = 0.04 + 1.12 * smoothstep(-0.16, 0.26, ndlMacro);
      litSurface = mix(litSurface, cloudTint * cloudLit, flatCloud * 0.86);
    }

    // Authentic ISS Cupola Night City Lights:
    // Density-driven tiny burning pinpoints folding into highway garlands + glowing metropolitan cores!
    float nightFactor = smoothstep(0.05, -0.16, ndlMacro);
    float cloudCoverHere = uShowClouds == 1 ? texture(uTexMaps, cloudUv).b : 0.0;
    vec3 nightCol = vec3(0.0);
    if (uShowNightLights == 1 && nightFactor > 0.002 && oceanMask < 0.82) {
      if (uEarthUltra == 0) {
        // Classic 2K night lights mode (when user selects "2K Классическая" in Settings)
        vec3 oldNight = textureLod(uTexNight, vUv, 2.0).rgb;
        float oldD = extractCityDensity(oldNight, oceanMask);
        nightCol = vec3(1.0, 0.72, 0.34) * pow(oldD, 1.25) * nightFactor * (1.0 - cloudCoverHere * 0.5) * 1.45;
      } else {
        vec3 rawNight = sample8KSmooth(uTexNight, vUv, closeTexBlend);
        float cityD = extractCityDensity(rawNight, oceanMask);
        if (cityD > 0.003) {
          // Detect thin highway/river corridors & urban edges at 8K resolution
          float dE = extractCityDensity(texture(uTexNight, vUv + vec2(texel8k.x, 0.0)).rgb, oceanMask);
          float dW = extractCityDensity(texture(uTexNight, vUv - vec2(texel8k.x, 0.0)).rgb, oceanMask);
          float dN = extractCityDensity(texture(uTexNight, vUv - vec2(0.0, texel8k.y)).rgb, oceanMask);
          float dS = extractCityDensity(texture(uTexNight, vUv + vec2(0.0, texel8k.y)).rgb, oceanMask);
          float avgNb = 0.25 * (dE + dW + dN + dS);
          float filamentBoost = clamp((cityD - avgNb * 0.76) * 2.2, 0.0, 0.55);
          float effD = clamp(cityD + filamentBoost * 0.35, 0.0, 1.0);

          // Multi-tier tiny burning sparks: sparse necklaces on highways/towns, packed glittering webs in megacities!
          float zoomMid = smoothstep(3.4, 0.65, camDist);
          float zoomClose = smoothstep(1.6, 0.28, camDist);

          float spkTown    = citySparkLayer(vLocalPos, 1150.0, effD, 1.65);
          float spkGarland = citySparkLayer(vLocalPos, 2650.0, pow(effD, 0.82), 1.85);
          float spkStreet  = zoomClose > 0.01 ? citySparkLayer(vLocalPos, 5600.0, pow(effD, 0.75), 2.10) : 0.0;

          // Filament network modulation so avenues/highways form interconnected glowing strings
          float webNoise = noise3D(vLocalPos * 920.0);
          float roadString = smoothstep(0.42, 0.68, webNoise);

          // Far view: crisp 8K VIIRS filaments + subtle point sparkle; Close zoom: razor-sharp individual pinpoint garlands!
          float macroWeb = pow(effD, 1.38) * (0.68 + 0.52 * roadString);
          float microGarlands = spkTown * 0.85 + spkGarland * (0.75 + 0.55 * zoomMid) + spkStreet * 1.15 * zoomClose;
          float coreBlaze = pow(cityD, 3.0) * 1.35; // dense metropolitan downtown core (Moscow Sadovoye, Paris, Cairo, Tokyo)

          float pointMix = mix(0.42, 0.88, zoomMid);
          float crispLum = mix(macroWeb, microGarlands * (0.55 + 0.85 * effD) + coreBlaze, pointMix);

          // Physical street-lighting color spectrum by building/population density:
          // Rural/highway sparks = deep sodium orange -> Suburbs = warm golden amber -> Downtown core = warm-white LED/gold!
          vec3 colRural    = vec3(1.00, 0.46, 0.13);
          vec3 colSuburb   = vec3(1.00, 0.69, 0.27);
          vec3 colDowntown = vec3(1.00, 0.94, 0.78);
          float cMix1 = smoothstep(0.05, 0.48, effD);
          float cMix2 = smoothstep(0.55, 0.94, cityD + microGarlands * 0.22);
          vec3 lampColor = mix(mix(colRural, colSuburb, cMix1), colDowntown, cMix2);

          // Sharp lights attenuated by clouds + soft warm sodium glow diffused through night cloud cover!
          vec3 directLights = lampColor * crispLum * (1.0 - cloudCoverHere * 0.80) * 1.95;
          vec3 sodiumAtmoGlow = vec3(1.00, 0.58, 0.20) * pow(avgNb, 1.85) * (0.20 + cloudCoverHere * 0.65);

          nightCol = (directLights + sodiumAtmoGlow) * nightFactor;
        }
      }
    }
    vec3 ambientNight = dayCol * vec3(0.011, 0.020, 0.042) * (1.0 - dayFactor);

    // Physical Aerial Perspective & Rayleigh/Mie Limb Atmosphere In-Scattering
    float viewOpticalDepth = 1.0 / max(0.14, ndv);
    float fresnel = pow(1.0 - ndv, 3.0);
    float forwardSun = pow(max(0.0, dot(-V, L)), 6.0);
    vec3 rayleighCol = vec3(0.20, 0.56, 1.00);
    vec3 mieSunsetCol = vec3(1.00, 0.46, 0.18);
    vec3 atmoScatter = mix(rayleighCol, mieSunsetCol, clamp(twilight * 0.75 + forwardSun * 0.55, 0.0, 1.0));
    float atmoIntensity = (smoothstep(-0.34, 0.38, ndlMacro) * 0.92 + 0.06) * (uOpticalFx == 1 ? 1.0 : 0.60);
    vec3 aerialHaze = atmoScatter * (fresnel * 0.85 + 0.035 * viewOpticalDepth * dayFactor) * atmoIntensity;

    vec3 finalCol = litSurface + nightCol + ambientNight + aerialHaze;

    // Optional Subtle Cartographic Lat/Lon Graticule Layer (from Слои menu)
    if (uShowGraticule == 1) {
      float lonLines = abs(fract(vUv.x * 12.0) - 0.5);
      float latLines = abs(fract(vUv.y * 6.0) - 0.5);
      float eqLine = abs(vUv.y - 0.5);
      float grid = max(smoothstep(0.006, 0.001, lonLines), smoothstep(0.006, 0.001, latLines));
      float eq = smoothstep(0.004, 0.0008, eqLine);
      finalCol += vec3(0.20, 0.78, 1.0) * grid * 0.14 + vec3(0.0, 0.95, 1.0) * eq * 0.28;
    }

    finalCol = (finalCol * (2.51 * finalCol + 0.03)) / (finalCol * (2.43 * finalCol + 0.59) + 0.14);
    fragColor = vec4(finalCol, 1.0);
  }`;

  const CLOUD_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec2 aUv;
  uniform mat4 uViewProj;
  uniform mat4 uModel;
  out vec3 vLocalPos;
  out vec3 vWorldPos;
  out vec3 vWorldNorm;
  out vec2 vUv;
  void main() {
    vec3 p = aPos * 1.0055;
    vLocalPos = aPos;
    vec4 wp = uModel * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize((uModel * vec4(aPos, 0.0)).xyz);
    vUv = aUv;
    gl_Position = uViewProj * wp;
  }`;

  const CLOUD_FS = `#version 300 es
  precision highp float;
  in vec3 vLocalPos;
  in vec3 vWorldPos;
  in vec3 vWorldNorm;
  in vec2 vUv;

  uniform sampler2D uTexMaps;
  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform float uCloudDrift;

  out vec4 fragColor;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
          mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
          mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec2 cloudUv = vec2(fract(vUv.x - uCloudDrift), vUv.y);
    float baseCloud = texture(uTexMaps, cloudUv).b;
    if (baseCloud < 0.02) discard;

    float camDist = length(uCamPos - vWorldPos);
    float zoomDetail = smoothstep(2.8, 0.3, camDist);
    vec3 cp = vLocalPos * 95.0 + vec3(uCloudDrift * 40.0, 0.0, 0.0);
    float puff = 0.62 * noise3D(cp) + 0.38 * noise3D(cp * 2.7);
    float density = clamp(baseCloud * mix(1.0, 0.72 + 0.62 * puff, zoomDetail), 0.0, 1.0);
    if (density < 0.02) discard;

    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    float ndl = dot(N, L);
    float twilight = exp(-pow((ndl + 0.03) / 0.15, 2.0));
    // Forward silver-lining scatter through thin cloud edges!
    float silverLining = pow(max(0.0, dot(-V, L)), 5.0) * (1.0 - density) * 0.55;
    float lit = (0.04 + 1.12 * smoothstep(-0.18, 0.28, ndl) + silverLining) * (0.82 + 0.24 * density);

    vec3 tint = mix(vec3(0.98, 0.99, 1.0), vec3(1.0, 0.54, 0.28), twilight * 0.82);
    float alpha = density * 0.88;
    fragColor = vec4(tint * lit, alpha);
  }`;

  // AAA Physical Rayleigh + Henyey-Greenstein Mie Outer Atmospheric Halo Shader!
  const ATMO_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  uniform mat4 uViewProj;
  out vec3 vPos;
  void main() {
    vPos = aPos * 1.062;
    gl_Position = uViewProj * vec4(vPos, 1.0);
  }`;

  const ATMO_FS = `#version 300 es
  precision highp float;
  in vec3 vPos;
  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform int uOpticalFx;
  out vec4 fragColor;
  void main() {
    vec3 L = normalize(uSunDir);
    vec3 rayDir = normalize(vPos - uCamPos);
    // Analytical ray-sphere closest approach to Earth center (0,0,0) -> atmospheric optical depth!
    float b = dot(uCamPos, rayDir);
    vec3 closest = uCamPos - rayDir * b;
    float h = length(closest); // impact parameter: 1.0 = grazing surface, 1.062 = outer atmosphere edge
    if (h > 1.062) discard;

    float normH = clamp((h - 0.992) / (1.062 - 0.992), 0.0, 1.0);
    float density = exp(-normH * 5.2) * (1.0 - normH);

    vec3 N = normalize(vPos);
    float sunDot = dot(N, L);
    float sunVis = smoothstep(-0.36, 0.40, sunDot);
    float twilight = exp(-pow((sunDot + 0.04) / 0.20, 2.0));

    // Henyey-Greenstein Mie forward scattering (creates breathtaking orbital sunrise/sunset halo!)
    float cosTheta = dot(rayDir, L);
    float g = 0.76;
    float miePhase = (1.0 - g * g) / (4.0 * 3.14159 * pow(1.0 + g * g - 2.0 * g * cosTheta, 1.5));

    vec3 rayleighCol = vec3(0.18, 0.58, 1.00);
    vec3 sunsetCol = vec3(1.00, 0.48, 0.20);
    vec3 baseScatter = mix(rayleighCol, sunsetCol, twilight * 0.72);
    vec3 mieGlow = vec3(1.0, 0.72, 0.42) * min(2.2, miePhase * 0.45) * smoothstep(-0.25, 0.25, sunDot);

    float fxScale = uOpticalFx == 1 ? 1.55 : 0.95;
    float alpha = clamp(density * (0.12 + 1.65 * sunVis) * fxScale, 0.0, 0.92);
    vec3 finalCol = (baseScatter * alpha + mieGlow * density * (uOpticalFx == 1 ? 1.2 : 0.3));
    fragColor = vec4(finalCol, alpha);
  }`;

  const SWARM_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aColor;
  layout(location=2) in float aVisible;

  uniform mat4 uViewProj;
  uniform vec3 uCamPos;
  uniform vec3 uSunDir;
  uniform float uDpr;
  uniform float uBaseSize;
  uniform int uSelectedIdx;
  uniform int uHoveredIdx;
  uniform int uIssIdx;
  uniform int uHideIssPoint;
  uniform float uTimeSec;
  uniform int uHideSelectedPoint;

  out vec3 vColor;
  out float vHighlight;

  void main() {
    if (
      aVisible < 0.5 ||
      (gl_VertexID == uSelectedIdx && uHideSelectedPoint == 1) ||
      (gl_VertexID == uIssIdx && uHideIssPoint == 1)
    ) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    float dist = length(uCamPos - aPos);

    // Subtle Earth Umbra dimming on satellites passing through Earth's night shadow!
    vec3 L = normalize(uSunDir);
    float projSun = dot(aPos, L);
    float perpDist = length(aPos - L * projSun);
    float eclipse = 1.0;
    if (projSun < 0.0) {
      eclipse = 0.42 + 0.58 * smoothstep(0.985, 1.045, perpDist);
    }

    vColor = aColor * eclipse;
    vHighlight = 0.0;
    float sz = clamp(uBaseSize / max(0.35, sqrt(dist)), 2.4, 9.2);
    if (gl_VertexID == uSelectedIdx) {
      sz = 14.0;
      vHighlight = 2.0;
      vColor = aColor;
    } else if (gl_VertexID == uHoveredIdx) {
      sz = 11.5;
      vHighlight = 1.0;
      vColor = aColor;
    } else if (gl_VertexID == uIssIdx) {
      // ISS: slightly brighter warm golden-white star with a calm, slow breathing glow!
      float pulse = 0.5 + 0.5 * sin(uTimeSec * 2.0);
      sz = max(sz * 1.55, 10.2 + pulse * 4.2);
      vHighlight = 3.0 + pulse;
      vColor = mix(vec3(1.0, 0.90, 0.48), vec3(1.0, 0.99, 0.92), 0.45 + 0.35 * pulse);
    }
    gl_Position = uViewProj * vec4(aPos, 1.0);
    gl_PointSize = sz * uDpr;
  }`;

  const SWARM_FS = `#version 300 es
  precision highp float;
  in vec3 vColor;
  in float vHighlight;
  out vec4 fragColor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    if (vHighlight > 2.5) {
      float pulse = vHighlight - 3.0;
      float core = smoothstep(0.45, 0.08, r);
      float halo = exp(-r * r * (2.8 - 0.75 * pulse)) * (0.55 + 0.35 * pulse);
      vec3 col = mix(vColor, vec3(1.0, 1.0, 0.98), core * 0.85) + vec3(1.0, 0.85, 0.38) * halo * 0.85;
      float a = clamp(max(core, halo), 0.0, 1.0);
      fragColor = vec4(col, a);
    } else if (vHighlight > 0.5) {
      float core = smoothstep(0.52, 0.15, r);
      float ring = smoothstep(0.98, 0.80, r) * smoothstep(0.58, 0.76, r);
      vec3 col = mix(vColor, vec3(1.0), core * 0.75) + vec3(1.0, 0.96, 0.82) * ring;
      float a = max(core, ring * 0.95);
      fragColor = vec4(col, a);
    } else {
      float core = exp(-r * r * 3.4);
      vec3 col = mix(vColor, vec3(1.0), core * 0.48);
      fragColor = vec4(col, core * 0.94);
    }
  }`;

  const LINE_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in float aAlpha;
  uniform mat4 uViewProj;
  out float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }`;

  const LINE_FS = `#version 300 es
  precision highp float;
  in float vAlpha;
  uniform vec4 uColor;
  out vec4 fragColor;
  void main() {
    fragColor = vec4(uColor.rgb, uColor.a * vAlpha);
  }`;

  // ===========================================================================
  // AAA PBR SPACECRAFT SHADER:
  //   - Analytical 360° Orbital IBL Reflection Map (reflecting sunlit Earth, clouds, Sun & cosmos!)
  //   - Brushed Metallic Micrometeoroid Whipple Cladding & Riveted Panel Relief (fixes ISS skin!)
  //   - Real Earth Umbra / Atmospheric Sunset Penumbra Eclipse Shadowing in Orbit!
  //   - Animated Solar Wings (tag=1), Plasma Plumes (tag=2), Strobes (tag=3), Zero-G EVA Cosmonaut (tag=4)!
  // ===========================================================================
  const PBR_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNorm;
  layout(location=2) in vec3 aBaseColor;
  layout(location=3) in vec4 aMatTag; // x=metallic, y=roughness, z=emissive, w=partTag
  layout(location=4) in vec3 aUvKind; // x=u, y=v, z=matKind

  uniform mat4 uViewProj;
  uniform mat4 uModel;
  uniform float uSolarAngle;
  uniform float uTimeSec;

  out vec3 vLocalPos;
  out vec3 vWorldPos;
  out vec3 vWorldNorm;
  out vec3 vAlbedo;
  out vec3 vMatProps;
  out vec3 vUvKind;

  void main() {
    vec3 lp = aPos;
    vec3 ln = aNorm;
    float tag = aMatTag.w;
    float em = aMatTag.z;

    if (tag > 0.5 && tag < 1.5) {
      float c = cos(uSolarAngle), s = sin(uSolarAngle);
      lp = vec3(lp.x * c - lp.y * s, lp.x * s + lp.y * c, lp.z);
      ln = vec3(ln.x * c - ln.y * s, ln.x * s + ln.y * c, ln.z);
    } else if (tag > 1.5 && tag < 2.5) {
      float pulse = 0.88 + 0.18 * sin(uTimeSec * 14.0) + 0.07 * cos(uTimeSec * 23.0);
      em *= pulse;
    } else if (tag > 2.5 && tag < 3.5) {
      float phase = fract(uTimeSec * 0.95 + lp.z * 0.5 + lp.x * 1.7);
      float blink = smoothstep(0.18, 0.02, phase);
      em *= (0.06 + 1.55 * blink);
    } else if (tag > 3.5 && tag < 4.5) {
      // Gentle zero-gravity EVA bobbing for Spacewalking Cosmonaut in 3D Hangar!
      lp.y += sin(uTimeSec * 1.35) * 0.012;
      lp.z += cos(uTimeSec * 0.95) * 0.007;
    } else if (tag > 4.5) {
      // Animated EVA repair arm & torque wrench turning bolts on S0 avionics panel!
      lp.y += sin(uTimeSec * 1.35) * 0.012 + sin(uTimeSec * 5.2) * 0.006;
      lp.z += cos(uTimeSec * 0.95) * 0.007 + cos(uTimeSec * 5.2) * 0.006;
    }

    vLocalPos = lp;
    vec4 wp = uModel * vec4(lp, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize(mat3(uModel) * ln);
    vAlbedo = aBaseColor;
    vMatProps = vec3(aMatTag.x, aMatTag.y, em);
    vUvKind = aUvKind;
    gl_Position = uViewProj * wp;
  }`;

  const PBR_FS = `#version 300 es
  precision highp float;
  in vec3 vLocalPos;
  in vec3 vWorldPos;
  in vec3 vWorldNorm;
  in vec3 vAlbedo;
  in vec3 vMatProps;
  in vec3 vUvKind;

  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform int uIsHangar;

  out vec4 fragColor;

  const float PI = 3.14159265359;

  float distGGX(vec3 N, vec3 H, float rough) {
    float a = rough * rough;
    float a2 = a * a;
    float ndh = max(dot(N, H), 0.0);
    float d = ndh * ndh * (a2 - 1.0) + 1.0;
    return a2 / max(PI * d * d, 1e-5);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  /**
   * Analytical 360° HDR Orbital Environment Reflection Cubemap!
   * High-contrast metallic horizon bands give ISS Whipple shields, titanium ribs, gold foil,
   * and solar glass crisp aerospace reflections of Earth's oceans/clouds, Sun & deep space!
   */
  vec3 sampleOrbitalIBL(vec3 R, float roughness, vec3 L, vec3 nadirDir) {
    float gloss = 1.0 - roughness;
    // 1. Earth horizon reflection (when R points toward Nadir / Earth!)
    float earthDot = dot(R, nadirDir);
    float earthMask = smoothstep(-0.14 - roughness * 0.32, 0.28 + roughness * 0.22, earthDot);
    float cloudSwirl = 0.5 + 0.5 * sin(R.x * 9.0 + sin(R.z * 7.0)) * cos(R.y * 8.0);
    vec3 earthOcean = vec3(0.08, 0.40, 0.92);
    vec3 earthClouds = vec3(0.92, 0.96, 1.00);
    float earthSunlit = uIsHangar == 1 ? 0.95 : smoothstep(-0.35, 0.35, dot(-nadirDir, L));
    vec3 earthRefl = mix(earthOcean, earthClouds, cloudSwirl * 0.62 * gloss + 0.18) * (0.16 + 1.25 * earthSunlit);

    // 2. Crisp metallic horizon band & deep-space / studio reflection dome
    float horizonRibbon = exp(-pow(earthDot / (0.14 + roughness * 0.28), 2.0));
    vec3 spaceEnv = vec3(0.03, 0.05, 0.10) + vec3(0.38, 0.62, 0.95) * horizonRibbon * 0.72;
    if (uIsHangar == 1) {
      // High-contrast aerospace studio softboxes in 3D Hangar so curved metal modules gleam!
      float keyBox = pow(max(0.0, dot(R, normalize(vec3(0.35, 0.86, 0.36)))), mix(14.0, 2.0, roughness));
      float rimBox = pow(max(0.0, dot(R, normalize(vec3(-0.72, 0.28, 0.62)))), mix(10.0, 2.0, roughness));
      spaceEnv += vec3(0.85, 0.90, 0.98) * keyBox * 0.95 + vec3(0.36, 0.72, 1.00) * rimBox * 0.75;
    }

    // 3. Roughness-filtered solar reflection lobe
    float sunRefl = pow(max(0.0, dot(R, L)), mix(135.0, 6.0, roughness)) * (0.30 + 2.0 * gloss);
    vec3 env = mix(spaceEnv, earthRefl, earthMask * 0.84) + vec3(1.0, 0.96, 0.88) * sunRefl * earthSunlit;
    return env;
  }

  void main() {
    vec3 N = normalize(vWorldNorm);
    if (!gl_FrontFacing) N = -N;

    vec3 albedo = vAlbedo;
    float metallic = vMatProps.x;
    float roughness = vMatProps.y;
    float emissive = vMatProps.z;
    vec2 uv = vUvKind.xy;
    float kind = vUvKind.z;

    // Continuous singularity-free Duff/Pixar orthonormal tangent frame (zero seam on cylinders!)
    float sgnZ = N.z >= 0.0 ? 1.0 : -1.0;
    float aBasis = -1.0 / (sgnZ + N.z);
    float bBasis = N.x * N.y * aBasis;
    vec3 T = vec3(1.0 + sgnZ * N.x * N.x * aBasis, sgnZ * bBasis, -sgnZ * N.x);
    vec3 B = vec3(bBasis, sgnZ + N.y * N.y * aBasis, -N.y);

    if (kind > 0.5 && kind < 1.5) {
      // 1. PHOTOVOLTAIC SILICON SOLAR CELL GRID
      vec2 grid = uv * vec2(6.0, 10.0);
      vec2 cid = floor(grid);
      vec2 f = fract(grid);
      bool gap = f.x < 0.05 || f.x > 0.95 || f.y < 0.06 || f.y > 0.94;
      float corner = min(f.x, 1.0 - f.x) + min(f.y, 1.0 - f.y);
      if (gap) {
        if (f.x > 0.44 && f.x < 0.56) {
          albedo = vec3(0.82, 0.68, 0.34); metallic = 0.94; roughness = 0.20;
        } else {
          albedo = vec3(0.04, 0.05, 0.08); metallic = 0.15; roughness = 0.60;
        }
      } else if (corner < 0.16) {
        albedo = vec3(0.76, 0.80, 0.86); metallic = 0.90; roughness = 0.20;
      } else {
        float cellVar = (hash21(cid) - 0.5) * 0.05;
        albedo = vAlbedo + vec3(cellVar * 0.3, cellVar * 0.6, cellVar);
        if (abs(f.x - 0.28) < 0.022 || abs(f.x - 0.72) < 0.022) {
          albedo = vec3(0.80, 0.86, 0.94); metallic = 0.94; roughness = 0.15;
        } else if (fract(f.y * 12.0) < 0.09) {
          albedo = mix(albedo, vec3(0.64, 0.72, 0.82), 0.48);
        }
      }
    } else if (kind > 1.5 && kind < 2.5) {
      // 2. CRINKLED GOLD / SILVER KAPTON MLI FOIL
      vec2 p = uv * 9.5;
      float cr1 = sin(p.x * 3.7 + sin(p.y * 4.3)) * cos(p.y * 3.9 - sin(p.x * 3.1));
      float cr2 = sin(p.x * 9.1 - p.y * 7.7) * 0.48;
      float cr = cr1 + cr2;
      N = normalize(N + T * (cr1 * 0.26) + B * (cr2 * 0.30));
      vec2 q = abs(fract(uv * 2.0) - 0.5);
      if (q.x > 0.47 || q.y > 0.47) {
        albedo *= 0.65; roughness = 0.48;
      } else {
        albedo *= (0.90 + 0.18 * cr);
        roughness = clamp(roughness - cr * 0.06, 0.10, 0.48);
      }
    } else if (kind > 2.5 && kind < 3.5) {
      // 3. METALLIC MICROMETEOROID WHIPPLE SHIELD & BRUSHED AEROSPACE CLADDING (ISS & Bus Hulls!)
      vec2 tile = uv * vec2(4.0, 6.0);
      vec2 tid = floor(tile);
      vec2 tf = fract(tile);
      // Individual aluminum/titanium Whipple armor plate variation + anisotropic brushed metal grain!
      float plateVar = (hash21(tid) - 0.5) * 0.09;
      float brush = sin(uv.y * 190.0 + uv.x * 12.0) * 0.035;
      albedo = clamp(albedo * (1.0 + plateVar + brush), 0.0, 1.0);

      // Beveled 3D panel seams + circumferential structural ribs + corner fasteners!
      float seamX = smoothstep(0.065, 0.015, min(tf.x, 1.0 - tf.x));
      float seamY = smoothstep(0.075, 0.018, min(tf.y, 1.0 - tf.y));
      float seam = max(seamX, seamY);
      float bevelX = (tf.x < 0.06 ? -1.0 : (tf.x > 0.94 ? 1.0 : 0.0));
      float bevelY = (tf.y < 0.07 ? -1.0 : (tf.y > 0.93 ? 1.0 : 0.0));
      N = normalize(N + T * (bevelX * 0.24 + brush * 1.4) + B * (bevelY * 0.24));

      if (seam > 0.45) {
        albedo *= (1.0 - 0.36 * seam);
        roughness = clamp(roughness + 0.22 * seam, 0.1, 0.8);
      } else {
        // Corner micro-rivets on each Whipple shield plate
        vec2 rv = abs(tf - 0.5);
        if (rv.x > 0.36 && rv.y > 0.35 && length(rv - vec2(0.40, 0.39)) < 0.032) {
          albedo *= 1.12;
          N = normalize(N + T * 0.18 + B * 0.18);
        }
      }
    } else if (kind > 3.5 && kind < 4.5) {
      // 4. METALLIC THERMAL RADIATOR ACCORDION LOUVERS
      float slat = fract(uv.y * 16.0);
      float rib = fract(uv.x * 4.0);
      if (rib < 0.045) {
        albedo *= 0.74; metallic = 0.90; roughness = 0.18;
      } else {
        albedo *= (0.86 + 0.20 * slat);
        N = normalize(N + B * (slat - 0.5) * 0.26);
      }
    } else if (kind > 4.5 && kind < 5.5) {
      // 5. ACTIVE PHASED-ARRAY (AFAR) PATCH MATRIX
      vec2 g = fract(uv * 10.0);
      if (g.x < 0.13 || g.y < 0.13) {
        albedo *= 0.52;
      } else if (length(g - 0.55) < 0.22) {
        albedo = mix(albedo, vec3(0.90, 0.74, 0.36), 0.38);
        metallic = 0.85;
      }
    } else if (kind > 5.5 && kind < 6.5) {
      // 6. CARBON-FIBER COMPOSITE WEAVE
      vec2 w = floor(fract(uv * 18.0) * 2.0);
      float chk = mod(w.x + w.y, 2.0);
      albedo *= (0.80 + 0.38 * chk);
    } else if (kind > 6.5) {
      // 7. ISS GOLDEN SAW BLANKET GRID
      vec2 g = fract(uv * vec2(16.0, 7.0));
      if (g.x < 0.085 || g.y < 0.075) {
        albedo = vec3(0.98, 0.76, 0.24); metallic = 0.94; roughness = 0.16;
      } else {
        albedo = mix(vAlbedo, vec3(0.26, 0.18, 0.10), 0.28);
        N = normalize(N + T * (g.x - 0.5) * 0.10);
      }
    }

    roughness = clamp(roughness, 0.05, 1.0);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(V + L);
    vec3 R = reflect(-V, N);

    // Real Astronomical Earth Umbra & Sunset Refraction Shadow on Orbiting Spacecraft!
    vec3 sunLightColor = vec3(3.25, 3.12, 2.98);
    if (uIsHangar == 0) {
      float projSun = dot(vWorldPos, L);
      if (projSun < 0.0) {
        float perpDist = length(vWorldPos - L * projSun);
        float penumbra = smoothstep(0.982, 1.045, perpDist);
        float sunsetBand = exp(-pow((perpDist - 1.012) / 0.022, 2.0));
        vec3 refractedRed = vec3(2.2, 0.68, 0.22) * sunsetBand;
        sunLightColor = sunLightColor * penumbra + refractedRed;
      }
    }

    // Subtle geometric Cavity / Ambient Occlusion near central module junctions
    float ao = 0.78 + 0.22 * clamp(length(vLocalPos) * 0.85, 0.0, 1.0);

    vec3 F0 = mix(vec3(0.04), albedo, metallic);
    float ndv = max(dot(N, V), 0.001);
    float ndl = max(dot(N, L), 0.0);

    // Direct Solar Cook-Torrance GGX
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
    float D = distGGX(N, H, roughness);
    float k = (roughness + 1.0) * (roughness + 1.0) / 8.0;
    float G = (ndv / (ndv * (1.0 - k) + k)) * (ndl / (ndl * (1.0 - k) + k));
    vec3 specular = (D * G * F) / max(4.0 * ndv * ndl, 0.001);
    vec3 kD = (vec3(1.0) - F) * (1.0 - metallic);
    vec3 direct = (kD * albedo / PI + specular) * sunLightColor * ndl;

    // 360° Orbital IBL Specular & Diffuse Reflection!
    vec3 nadirDir = uIsHangar == 1 ? normalize(vec3(-0.45, -0.35, -0.82)) : normalize(-vWorldPos);
    vec3 F_ibl = F0 + (max(vec3(1.0 - roughness), F0) - F0) * pow(1.0 - ndv, 5.0);
    vec3 iblSpec = sampleOrbitalIBL(R, roughness, L, nadirDir) * F_ibl;

    float earthFill = max(0.0, dot(N, nadirDir));
    vec3 diffuseEnv = albedo * (1.0 - metallic) * (0.14 + vec3(0.24, 0.56, 0.98) * earthFill * 0.55);

    vec3 color = direct + (diffuseEnv + iblSpec) * ao + albedo * emissive * 1.65;
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(max(color, vec3(0.0)), vec3(1.0 / 2.15));

    float alpha = emissive > 1.8 ? 0.78 : 1.0;
    fragColor = vec4(color, alpha);
  }`;

  // ===========================================================================
  // MAIN WEBGL2 ORBITAL ENGINE CLASS
  // ===========================================================================
  const MAX_CANDIDATES = 128;

  class OrbitalEngine {
    constructor(canvas, orbitalSystem, spacecraftMeshes) {
      this.canvas = canvas;
      this.sys = orbitalSystem;
      this.meshes = spacecraftMeshes;

      const gl = canvas.getContext("webgl2", {
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
      });
      if (!gl) throw new Error("WebGL2 не поддерживается в данном браузере.");
      this.gl = gl;
      this.extAniso =
        gl.getExtension("EXT_texture_filter_anisotropic") ||
        gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");

      // Camera state (Saturn-ring overview framing the full GEO belt + Earth cleanly on startup!)
      this.camYaw = -0.68;
      this.camPitch = 0.43;
      this.camDist = 15.6;
      this.targetYaw = -0.68;
      this.targetPitch = 0.43;
      this.targetDist = 15.6;

      this.camTarget = [0, 0, 0];
      this.camEye = [0, 0, 15.6];

      this.viewMode = "globe"; // "globe" | "follow" | "hangar"
      this.hangarModelKey = "iss";
      this.selectedIdx = -1;
      this.hoveredIdx = -1;
      this.showOrbitPath = true;
      this.showFootprint = true;
      this.userLocation = null;
      this.pinPickMode = false;
      this.allowClickPinOnGlobe = false;
      this.activeCommLinkIndices = [];
      this.lastRenderJd = 2461374.5;

      // Graphics Settings (DEFAULT = MAXIMUM)
      this.graphics = {
        satDetail: "high",
        modelDistance: "far",
        earthDetail: "ultra",
        opticalFx: true
      };

      // Dedicated "Слои" (Layers) state
      this.layers = {
        altitudeScale: true,    // Ненавязчивая схема расстояний и орбитальных поясов (км)
        terminatorRing: false,  // Граница конуса тени Земли (терминатор)
        graticule: false,       // Координатная сетка меридианов и параллелей
        nightLights: true,      // Огни ночных городов
        clouds: true,           // Объёмный облачный покров Земли
        models3D: true          // 3D-модели спутников при приближении
      };

      // Adaptive Multi-Hardware FPS Governor State
      this.nativeDpr = Math.min(window.devicePixelRatio || 1, 2.0);
      this.dprScale = 1.0; // Dynamically adapts 0.72..1.0 to guarantee >=24-30 FPS on weak GPUs & 60-144+ FPS on M2/3070Ti!
      this.dpr = this.nativeDpr;
      this.emaFrameMs = 16.0;
      this.governorCooldown = 0;

      // Preallocated matrices & zero-GC scratch arrays
      this.mProj = new Float32Array(16);
      this.mView = new Float32Array(16);
      this.mViewNoTrans = new Float32Array(16);
      this.mViewProj = new Float32Array(16);
      this.mViewProjNoTrans = new Float32Array(16);
      this.mEarth = new Float32Array(16);
      this.mSat = new Float32Array(16);

      this.candIndices = new Int32Array(MAX_CANDIDATES);
      this.candDistSq = new Float32Array(MAX_CANDIDATES);
      this.candNormDist = new Float32Array(MAX_CANDIDATES);
      this.candMinSep = new Float32Array(MAX_CANDIDATES);
      this.sunVertBuf = new Float32Array(7);
      this.tmpPos = new Float32Array(3);
      this.tmpVel = new Float32Array(3);

      this.cloudDrift = 0.0;
      this.orbitCurveSegments = 180;
      this.hasOnlineMaps = 0;

      this._initShaders();
      this._initStarfield();
      this._initEarthGeometry();
      this._initAltitudeScaleGeometry();
      this._initTextures();
      this._initSwarmBuffers();
      this._initLineBuffers();
      this._initSpacecraftVAOs();
      this._initMapPinVAO();
      this._bindControls();
      this.resize();
    }

    setGraphicsConfig(partial) {
      Object.assign(this.graphics, partial);
    }

    setLayersConfig(partial) {
      Object.assign(this.layers, partial);
    }

    _compile(vsSrc, fsSrc) {
      const gl = this.gl;
      const comp = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(s));
        }
        return s;
      };
      const prog = gl.createProgram();
      const vs = comp(gl.VERTEX_SHADER, vsSrc);
      const fs = comp(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog));
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return prog;
    }

    _uniforms(prog, names) {
      const u = {};
      for (const n of names) u[n] = this.gl.getUniformLocation(prog, n);
      return u;
    }

    _initShaders() {
      this.progSkybox = this._compile(SKYBOX_VS, SKYBOX_FS);
      this.uSkybox = this._uniforms(this.progSkybox, ["uViewProjNoTrans", "uSunDir"]);

      this.progMoon = this._compile(MOON_VS, MOON_FS);
      this.uMoon = this._uniforms(this.progMoon, ["uViewProjNoTrans", "uMoonCenter", "uMoonRadius", "uSunDir"]);

      this.progStar = this._compile(STAR_VS, STAR_FS);
      this.uStar = this._uniforms(this.progStar, ["uViewProjNoTrans", "uDpr"]);

      this.progEarth = this._compile(EARTH_VS, EARTH_FS);
      this.uEarth = this._uniforms(this.progEarth, [
        "uViewProj", "uModel", "uTexDay", "uTexMaps", "uTexNight",
        "uTexOnlineTopo", "uTexOnlineWater", "uHasOnlineMaps",
        "uEarthUltra", "uOpticalFx", "uShowClouds", "uShowNightLights", "uShowGraticule",
        "uSunDir", "uCamPos", "uCloudDrift", "uTimeSec"
      ]);

      this.progCloud = this._compile(CLOUD_VS, CLOUD_FS);
      this.uCloud = this._uniforms(this.progCloud, ["uViewProj", "uModel", "uTexMaps", "uSunDir", "uCamPos", "uCloudDrift"]);

      this.progAtmo = this._compile(ATMO_VS, ATMO_FS);
      this.uAtmo = this._uniforms(this.progAtmo, ["uViewProj", "uSunDir", "uCamPos", "uOpticalFx"]);

      this.progSwarm = this._compile(SWARM_VS, SWARM_FS);
      this.uSwarm = this._uniforms(this.progSwarm, [
        "uViewProj", "uCamPos", "uSunDir", "uDpr", "uBaseSize",
        "uSelectedIdx", "uHoveredIdx", "uIssIdx", "uHideIssPoint", "uTimeSec", "uHideSelectedPoint"
      ]);

      this.progLine = this._compile(LINE_VS, LINE_FS);
      this.uLine = this._uniforms(this.progLine, ["uViewProj", "uColor"]);

      this.progPbr = this._compile(PBR_VS, PBR_FS);
      this.uPbr = this._uniforms(this.progPbr, ["uViewProj", "uModel", "uSolarAngle", "uTimeSec", "uSunDir", "uCamPos", "uIsHangar"]);
    }

    _initStarfield() {
      const gl = this.gl;
      const N = 18000;
      const data = new Float32Array(N * 7);
      let seed = 42;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let i = 0; i < N; i++) {
        let x, y, z;
        const isMilkyWay = i < N * 0.48;
        if (isMilkyWay) {
          // Concentrate 48% of stars along the exact Galactic plane (gy ~ 0) matching SKYBOX_FS!
          const th = rnd() * Math.PI * 2;
          const gy = (rnd() + rnd() + rnd() - 1.5) * 0.24;
          const rxy = Math.sqrt(Math.max(0.01, 1.0 - gy * gy));
          const gx = rxy * Math.cos(th);
          const gz = rxy * Math.sin(th);
          // Transform Galactic -> ECI via R^T (exact transpose of SKYBOX_FS matrix)
          x =  0.8677 * gx - 0.4971 * gy;
          y =  0.1981 * gx + 0.3459 * gy + 0.9171 * gz;
          z = -0.4559 * gx - 0.7959 * gy + 0.3987 * gz;
        } else {
          const u = rnd() * 2 - 1;
          const th = rnd() * Math.PI * 2;
          const rxy = Math.sqrt(1 - u * u);
          x = rxy * Math.cos(th);
          y = u;
          z = rxy * Math.sin(th);
        }

        const temp = rnd();
        let cr = 0.90, cg = 0.94, cb = 1.0;
        if (temp < 0.26) { cr = 0.74; cg = 0.86; cb = 1.0; }       // crisp B/A blue-white
        else if (temp > 0.72) { cr = 1.0; cg = 0.86; cb = 0.68; }  // warm K/M golden-amber

        // Crisp, rich deep-space starfield clearly visible on laptop screens, yet softer & smaller than satellites!
        const isLandmark = !isMilkyWay && i > N - 220;
        const bright = isLandmark
          ? (0.76 + rnd() * 0.22)
          : (isMilkyWay ? (0.28 + Math.pow(rnd(), 2.2) * 0.50) : (0.30 + Math.pow(rnd(), 2.4) * 0.52));
        const size = isLandmark
          ? (2.6 + rnd() * 1.1)
          : (1.15 + Math.pow(rnd(), 3.6) * 1.65);

        const k = i * 7;
        data[k] = x * 55.0; data[k+1] = y * 55.0; data[k+2] = z * 55.0;
        data[k+3] = cr * bright; data[k+4] = cg * bright; data[k+5] = cb * bright; data[k+6] = size;
      }

      this.starCount = N;
      this.vaoStar = gl.createVertexArray();
      gl.bindVertexArray(this.vaoStar);
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);

      this.vaoSun = gl.createVertexArray();
      gl.bindVertexArray(this.vaoSun);
      this.vboSun = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSun);
      gl.bufferData(gl.ARRAY_BUFFER, 28, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);
    }

    _initEarthGeometry() {
      const gl = this.gl;
      const latSegs = 96, lonSegs = 192;
      const verts = [];
      const indices = [];

      for (let j = 0; j <= latSegs; j++) {
        const v = j / latSegs;
        const lat = (0.5 - v) * Math.PI;
        const clat = Math.cos(lat), slat = Math.sin(lat);
        for (let i = 0; i <= lonSegs; i++) {
          const u = i / lonSegs;
          const lon = (u - 0.5) * Math.PI * 2.0;
          const x = clat * Math.cos(lon);
          const y = slat;
          const z = -clat * Math.sin(lon);
          verts.push(x, y, z, u, v);
        }
      }

      const stride = lonSegs + 1;
      for (let j = 0; j < latSegs; j++) {
        for (let i = 0; i < lonSegs; i++) {
          const p00 = j * stride + i;
          const p10 = p00 + 1;
          const p01 = (j + 1) * stride + i;
          const p11 = p01 + 1;
          indices.push(p00, p01, p11, p00, p11, p10);
        }
      }

      this.earthIndexCount = indices.length;
      this.vaoEarth = gl.createVertexArray();
      gl.bindVertexArray(this.vaoEarth);

      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    }

    /** Prebuild subtle 3D Orbital Distance & Altitude Scale Diagram VAO (concentric equatorial rings + radial ruler!) */
    _initAltitudeScaleGeometry() {
      const gl = this.gl;
      const verts = []; // [x, y, z, alpha] rendered as gl.LINES

      const segs = 144;
      for (let rIdx = 0; rIdx < ALTITUDE_RINGS.length; rIdx++) {
        const R = ALTITUDE_RINGS[rIdx].r;
        const isMajor = rIdx === 0 || rIdx === 4 || rIdx === 5;
        const baseAlpha = isMajor ? 0.24 : 0.14;
        for (let s = 0; s < segs; s++) {
          // Subtle dashed look on minor rings, solid hairline on major rings
          if (!isMajor && s % 2 === 1) continue;
          const a0 = (s / segs) * Math.PI * 2;
          const a1 = ((s + 1) / segs) * Math.PI * 2;
          verts.push(R * Math.cos(a0), 0, R * Math.sin(a0), baseAlpha);
          verts.push(R * Math.cos(a1), 0, R * Math.sin(a1), baseAlpha);
        }
      }

      // 4 subtle radial distance ruler spokes from Earth surface (r=1.02) out to GEO (r=6.61)
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2 + Math.PI / 6;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        verts.push(1.03 * ca, 0, 1.03 * sa, 0.22);
        verts.push(6.6107 * ca, 0, 6.6107 * sa, 0.10);
        // Small vertical tick marks every 5,000 km along spoke #0!
        if (k === 0) {
          for (let km = 5000; km <= 35000; km += 5000) {
            const rt = 1.0 + km / 6378.137;
            verts.push(rt * ca, -0.04, rt * sa, 0.24);
            verts.push(rt * ca,  0.04, rt * sa, 0.24);
          }
        }
      }

      this.scaleLineCount = verts.length / 4;
      this.vaoScale = gl.createVertexArray();
      gl.bindVertexArray(this.vaoScale);
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
      gl.bindVertexArray(null);
    }

    /** Project 3D Altitude Scale Ring labels to 2D screen coords — strictly occluded behind Earth! */
    getScaleLabelProjections() {
      if (!this.layers.altitudeScale || this.viewMode === "hangar") return [];
      const out = [];
      const vp = this.mViewProj;
      const w = this.viewportW, h = this.viewportH;
      const ex = this.camEye[0], ey = this.camEye[1], ez = this.camEye[2];
      const camR = Math.hypot(ex, ey, ez) || 3.0;

      // Project Earth center & screen-space radius so labels never overlap Earth's silhouette
      const earthW = vp[15] || 1.0;
      const earthSx = ((vp[12] / earthW) * 0.5 + 0.5) * w;
      const earthSy = (0.5 - (vp[13] / earthW) * 0.5) * h;
      const earthScreenR = (1.0 / (Math.max(1.05, camR) * Math.tan(20.0 * Math.PI / 180.0))) * (h * 0.5);

      // Place labels along an unobstructed spoke to the side of Earth
      const baseAng = -this.camYaw + 0.58;
      const ca = Math.cos(baseAng), sa = Math.sin(baseAng);

      for (const ring of ALTITUDE_RINGS) {
        // Hide crowded low-orbit labels when zoomed far out (they would pile up on Earth's rim)
        if (ring.r < 1.25 && camR > 4.2) continue;

        const x = ring.r * sa;
        const y = 0.0;
        const z = ring.r * ca;

        // Exact 3D ray-sphere occlusion check from camera to label point against Earth (r = 1.03)
        const dx = x - ex, dy = y - ey, dz = z - ez;
        const d2 = dx * dx + dy * dy + dz * dz;
        const t = -(ex * dx + ey * dy + ez * dz) / (d2 + 1e-7);
        if (t > 0.0 && t < 1.0 && camR > 1.02) {
          const qx = ex + t * dx, qy = ey + t * dy, qz = ez + t * dz;
          if (qx * qx + qy * qy + qz * qz < 1.06) continue;
        }

        const cw = vp[3]*x + vp[7]*y + vp[11]*z + vp[15];
        if (cw <= 0.05) continue;
        const invW = 1.0 / cw;
        const nx = (vp[0]*x + vp[4]*y + vp[8]*z + vp[12]) * invW;
        const ny = (vp[1]*x + vp[5]*y + vp[9]*z + vp[13]) * invW;
        if (nx < -0.94 || nx > 0.94 || ny < -0.88 || ny > 0.85) continue;

        const sx = (nx * 0.5 + 0.5) * w;
        const sy = (0.5 - ny * 0.5) * h;
        // Also hide if projected screen point falls directly over Earth's disc!
        if (Math.hypot(sx - earthSx, sy - earthSy) < earthScreenR * 1.14) continue;

        out.push({ label: ring.label, x: sx, y: sy });
      }
      return out;
    }

    _uploadImageToTexture(tex, img) {
      const gl = this.gl;
      let src = img;
      const maxSz = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 8192;
      if (img.width > maxSz || img.height > maxSz) {
        const scale = Math.min(maxSz / img.width, maxSz / img.height);
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        const ctx2d = cv.getContext("2d");
        ctx2d.drawImage(img, 0, 0, cv.width, cv.height);
        src = cv;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (this.extAniso) {
        const maxA = gl.getParameter(this.extAniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4;
        gl.texParameterf(gl.TEXTURE_2D, this.extAniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, maxA));
      }
    }

    _initTextures() {
      const gl = this.gl;
      const makePlaceholder = (r, g, b) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b]));
        return tex;
      };

      this.texDay = makePlaceholder(12, 48, 120);
      this.texMaps = makePlaceholder(220, 60, 0);
      this.texNight = makePlaceholder(0, 0, 0);
      this.texOnlineTopo = makePlaceholder(128, 128, 128);
      this.texOnlineWater = makePlaceholder(0, 0, 0);

      // Load real 8K (8192x4096) NASA Blue Marble, 8K Suomi NPP Black Marble & 4K Topo/Water/Clouds!
      // (Never overwrite with low-res 2K CDN textures!)
      if (window.EARTH_TEXTURES) {
        for (const [tex, src] of [
          [this.texDay, window.EARTH_TEXTURES.day],
          [this.texMaps, window.EARTH_TEXTURES.maps],
          [this.texNight, window.EARTH_TEXTURES.night]
        ]) {
          if (!src) continue;
          const img = new Image();
          img.onload = () => this._uploadImageToTexture(tex, img);
          img.src = src;
        }
      }
    }

    _initSwarmBuffers() {
      const gl = this.gl;
      this.vaoSwarm = gl.createVertexArray();
      gl.bindVertexArray(this.vaoSwarm);
      this.vboSwarmPos = gl.createBuffer();
      this.vboSwarmCol = gl.createBuffer();
      this.vboSwarmVis = gl.createBuffer();
      this.syncCatalogBuffers();
      gl.bindVertexArray(null);
    }

    syncCatalogBuffers() {
      const gl = this.gl;
      gl.bindVertexArray(this.vaoSwarm);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmPos);
      gl.bufferData(gl.ARRAY_BUFFER, this.sys.positions.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmCol);
      gl.bufferData(gl.ARRAY_BUFFER, this.sys.colors, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmVis);
      gl.bufferData(gl.ARRAY_BUFFER, this.sys.visibleMask, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

      gl.bindVertexArray(null);
    }

    updateVisibilityBuffer() {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmVis);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sys.visibleMask);
    }

    _initLineBuffers() {
      const gl = this.gl;
      this.vaoLine = gl.createVertexArray();
      gl.bindVertexArray(this.vaoLine);
      this.vboLine = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboLine);
      gl.bufferData(gl.ARRAY_BUFFER, 512 * 16, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
      gl.bindVertexArray(null);
      this.lineWorkBuf = new Float32Array(512 * 4);
    }

    _buildSingleMeshVAO(meshPart, baseScale, boundRadius) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, meshPart.vertexData, gl.STATIC_DRAW);
      const stride = 16 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 36);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 52);
      gl.bindVertexArray(null);
      return { vao, count: meshPart.vertexCount, baseScale, boundRadius: boundRadius || 3.0 };
    }

    _initSpacecraftVAOs() {
      this.meshVAOsHigh = {};
      this.meshVAOsLow = {};
      this.evaRigVAOs = null;
      for (const key of Object.keys(this.meshes)) {
        if (key === "_eva_cosmonaut") {
          this.vaoEvaCosmonaut = this._buildSingleMeshVAO(this.meshes._eva_cosmonaut, 1.5, 0.5);
          continue;
        }
        if (key === "_eva_rig") {
          this.evaRigVAOs = {};
          const rig = this.meshes._eva_rig;
          for (const partKey of Object.keys(rig)) {
            this.evaRigVAOs[partKey] = this._buildSingleMeshVAO(rig[partKey], 1.0, 1.0);
          }
          continue;
        }
        const entry = this.meshes[key];
        const br = entry.spec.boundRadius || 3.0;
        this.meshVAOsHigh[key] = this._buildSingleMeshVAO(entry.high, entry.spec.baseScale, br);
        this.meshVAOsLow[key] = this._buildSingleMeshVAO(entry.low, entry.spec.baseScale, br);
      }
      // Preallocated scratch matrices for hierarchical 72-second EVA Cosmonaut skeletal animation
      this._mEvaTmp = new Float32Array(16);
      this._mEvaTorso = new Float32Array(16);
      this._mEvaLimb = new Float32Array(16);
      this._mEvaChild = new Float32Array(16);
    }

    /** Build local joint transform T(tx,ty,tz) * Ry(ry) * Rx(rx) * Rz(rz) * S(s) into out */
    _buildJointMat(out, tx, ty, tz, rx, ry, rz, s = 1.0) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cz = Math.cos(rz), sz = Math.sin(rz);
      // R = Ry * Rx * Rz (column-major)
      out[0] = (cy * cz + sy * sx * sz) * s;
      out[1] = (cx * sz) * s;
      out[2] = (-sy * cz + cy * sx * sz) * s;
      out[3] = 0;

      out[4] = (-cy * sz + sy * sx * cz) * s;
      out[5] = (cx * cz) * s;
      out[6] = (sy * sz + cy * sx * cz) * s;
      out[7] = 0;

      out[8]  = (sy * cx) * s;
      out[9]  = (-sx) * s;
      out[10] = (cy * cx) * s;
      out[11] = 0;

      out[12] = tx;
      out[13] = ty;
      out[14] = tz;
      out[15] = 1;
    }

    /** Render articulated 11-part Orlan-MKS Cosmonaut with 72-second 8-phase EVA choreography & zero-G physics */
    _renderAnimatedEvaCosmonaut(issMat, timeSec) {
      if (!this.evaRigVAOs) return;
      const gl = this.gl;
      const rig = this.evaRigVAOs;
      const drawPart = (part, mat) => {
        if (!part) return;
        gl.uniformMatrix4fv(this.uPbr.uModel, false, mat);
        gl.bindVertexArray(part.vao);
        gl.drawArrays(gl.TRIANGLES, 0, part.count);
      };

      gl.uniform1f(this.uPbr.uSolarAngle, 0.0);
      gl.uniform1f(this.uPbr.uTimeSec, timeSec);

      // 1. Fixed S0 Truss Avionics Workstation, Handrails & APFR Foot Restraint ("Якорь")
      drawPart(rig.workstation, issMat);

      // 2. Evaluate 72-second 8-Phase Non-Repetitive EVA Routine (smooth Hermite interpolation + zero-G physics!)
      // Keyframe pose: [torsoPitch, torsoYaw, torsoRoll, headPitch, headYaw, headRoll,
      //                 armLPitch, armLRoll, elbowL, armRPitch, armRRoll, elbowR, toolVib]
      const POSES = [
        // 0 (0-9s): Panel Inspection — leaning toward open S0 bay, left hand on handrail, right tool ready
        [ 0.16,  0.00,  0.03,  0.14,  0.10,  0.04, -0.78,  0.22, -0.82, -0.62, -0.18, -0.95, 0.0],
        // 1 (9-19s): Power Tool Bolt Torque — right arm drives upper/lower fasteners with recoil!
        [ 0.22, -0.10,  0.06,  0.18, -0.06, -0.04, -0.85,  0.20, -0.78, -1.28, -0.06, -0.52, 1.0],
        // 2 (19-28s): Chest Console (БРТА) & Left Wrist Checklist Inspection
        [ 0.06,  0.08, -0.04,  0.42,  0.24,  0.08, -0.92, -0.35, -1.35, -0.55,  0.28, -1.28, 0.0],
        // 3 (28-37s): Two-Handed Precision Avionics Cable Reseating inside S0 Bay
        [ 0.26,  0.02,  0.00,  0.25,  0.00,  0.02, -1.12, -0.16, -0.65, -1.14,  0.14, -0.68, 0.0],
        // 4 (37-46s): Earth & ISS Solar Array Gaze — drifting back gently in neutral zero-G posture!
        [-0.08,  0.46, -0.08, -0.22,  0.52, -0.08, -0.45,  0.34, -0.68, -0.42, -0.30, -0.72, 0.0],
        // 5 (46-55s): Lower Fastener Tightening & Clipping Power Tool toward Waist Caddy
        [ 0.18, -0.14,  0.05,  0.22, -0.12,  0.03, -0.82,  0.24, -0.80, -0.98, -0.14, -0.78, 0.7],
        // 6 (55-64s): Friendly Slow Pressurized-Suit Wave toward Camera!
        [-0.02, -0.42, -0.04, -0.06, -0.46,  0.06, -2.05,  0.55, -0.55, -0.48, -0.22, -0.88, 0.0],
        // 7 (64-72s): Handrail Regrip & Zero-G Stabilization before looping seamlessly
        [ 0.12,  0.04,  0.02,  0.10,  0.04, -0.02, -0.88,  0.18, -0.76, -0.72, -0.16, -0.86, 0.0]
      ];

      const CYCLE = 72.0;
      const segDur = CYCLE / POSES.length; // 9.0 seconds per phase
      const tMod = ((timeSec % CYCLE) + CYCLE) % CYCLE;
      const idx0 = Math.floor(tMod / segDur) % POSES.length;
      const idx1 = (idx0 + 1) % POSES.length;
      const uRaw = (tMod - idx0 * segDur) / segDur;
      // Hold each action cleanly for ~55% of its phase, then transition smoothly with quintic easing!
      const tTrans = Math.max(0.0, Math.min(1.0, (uRaw - 0.52) / 0.48));
      const ease = tTrans * tTrans * tTrans * (tTrans * (tTrans * 6.0 - 15.0) + 10.0);

      const p0 = POSES[idx0], p1 = POSES[idx1];
      const lerp = (k) => p0[k] + (p1[k] - p0[k]) * ease;

      let tPitch = lerp(0), tYaw = lerp(1), tRoll = lerp(2);
      let hPitch = lerp(3), hYaw = lerp(4), hRoll = lerp(5);
      let lPitch = lerp(6), lRoll = lerp(7), lElbow = lerp(8);
      let rPitch = lerp(9), rRoll = lerp(10), rElbow = lerp(11);
      const toolVib = lerp(12);

      // Phase-specific live micro-actions so the cosmonaut is NEVER frozen during a hold!
      if (idx0 === 0 && uRaw < 0.7) {
        // Scanning avionics panel left-to-right with helmet headlamps
        hYaw += Math.sin(timeSec * 1.1) * 0.24;
        hPitch += Math.cos(timeSec * 0.85) * 0.08;
      } else if ((idx0 === 1 || idx0 === 5) && uRaw < 0.72) {
        // Driving upper then lower bolt with realistic torque recoil
        const boltShift = Math.sin(timeSec * 1.45) * 0.16;
        rPitch += boltShift;
        rElbow += Math.sin(timeSec * 14.0) * 0.018 * toolVib;
        tRoll  -= Math.sin(timeSec * 6.0) * 0.025 * toolVib; // Newton's 3rd law zero-G counter-torque!
      } else if (idx0 === 2 && uRaw < 0.72) {
        // Adjusting chest valve & reading wrist checklist
        rElbow += Math.sin(timeSec * 2.2) * 0.12;
        hPitch += Math.sin(timeSec * 1.3) * 0.06;
      } else if (idx0 === 3 && uRaw < 0.72) {
        // Fine alternating two-hand cable manipulation
        lPitch += Math.sin(timeSec * 1.9) * 0.09;
        rPitch += Math.cos(timeSec * 2.1) * 0.09;
        lElbow += Math.cos(timeSec * 1.9) * 0.10;
      } else if (idx0 === 6 && uRaw < 0.75) {
        // Authentic slow weighted spacesuit wave (2 deliberate sweeps!) + gentle nod
        lRoll  += Math.sin(timeSec * 2.5) * 0.26;
        lElbow += Math.sin(timeSec * 2.5 - 0.5) * 0.22;
        hPitch += Math.sin(timeSec * 1.8) * 0.08;
      }

      // Continuous organic microgravity buoyancy & breathing drift
      const driftX = Math.sin(timeSec * 0.52) * 0.004;
      const driftY = Math.sin(timeSec * 0.74 + 0.6) * 0.006;
      const driftZ = Math.cos(timeSec * 0.44) * 0.004;
      tPitch += Math.sin(timeSec * 0.65) * 0.028;
      tRoll  += Math.cos(timeSec * 0.48) * 0.024;

      // Root cosmonaut transform in ISS local space (anchored in APFR "Якорь", facing -X/-Z into S0 avionics bay!)
      const suitScale = 0.135;
      const baseYaw = -2.12;
      this._buildJointMat(
        this._mEvaTmp,
        0.845 + driftX, 0.268 + driftY, 0.445 + driftZ,
        tPitch, baseYaw + tYaw, tRoll, suitScale
      );
      mat4Multiply(this._mEvaTorso, issMat, this._mEvaTmp);
      drawPart(rig.torso, this._mEvaTorso);

      // Head / Orlan-MKS Helmet (child of Torso at neck pivot (0, 0.52, 0.02))
      this._buildJointMat(this._mEvaTmp, 0.0, 0.52, 0.02, hPitch, hYaw, hRoll, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      drawPart(rig.head, this._mEvaLimb);

      // Left Arm (Shoulder -> Forearm with wrist checklist)
      this._buildJointMat(this._mEvaTmp, 0.24, 0.39, 0.02, lPitch, 0.0, lRoll, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      drawPart(rig.armL_upper, this._mEvaLimb);

      this._buildJointMat(this._mEvaTmp, 0.0, -0.30, 0.0, lElbow, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      drawPart(rig.armL_forearm, this._mEvaChild);

      // Right Arm (Shoulder -> Forearm gripping Pistol-Grip Power Tool)
      this._buildJointMat(this._mEvaTmp, -0.24, 0.39, 0.02, rPitch, 0.0, rRoll, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      drawPart(rig.armR_upper, this._mEvaLimb);

      this._buildJointMat(this._mEvaTmp, 0.0, -0.30, 0.0, rElbow, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      drawPart(rig.armR_forearm, this._mEvaChild);

      // Legs (Microgravity counter-balance physics: knees & hips gently flex opposite to torso pitch/yaw!)
      const legCounterPitch = -tPitch * 0.55 + Math.sin(timeSec * 0.58) * 0.05;
      const kneeBendL = 0.28 + Math.max(0.0, tPitch * 0.45) + Math.sin(timeSec * 0.62) * 0.04;
      const kneeBendR = 0.24 + Math.max(0.0, tPitch * 0.45) + Math.cos(timeSec * 0.55) * 0.04;

      // Left Leg
      this._buildJointMat(this._mEvaTmp, 0.115, -0.09, 0.0, legCounterPitch - 0.14, -tYaw * 0.35, 0.05, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      drawPart(rig.legL_upper, this._mEvaLimb);

      this._buildJointMat(this._mEvaTmp, 0.0, -0.39, 0.0, kneeBendL, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      drawPart(rig.legL_lower, this._mEvaChild);

      // Right Leg
      this._buildJointMat(this._mEvaTmp, -0.115, -0.09, 0.0, legCounterPitch - 0.10, -tYaw * 0.35, -0.05, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      drawPart(rig.legR_upper, this._mEvaLimb);

      this._buildJointMat(this._mEvaTmp, 0.0, -0.39, 0.0, kneeBendR, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      drawPart(rig.legR_lower, this._mEvaChild);
    }

    /** Build a small, sleek 3D crimson-red Map Pin (slim metallic needle + glossy red sphere head) for progPbr */
    _initMapPinVAO() {
      const data = [];
      const pushVert = (px, py, pz, nx, ny, nz, r, g, b, met, rough, emi) => {
        data.push(px, py, pz, nx, ny, nz, r, g, b, met, rough, emi, 0, 0, 0, 0);
      };
      const pushTri = (a, b, c, col, met, rough, emi) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        pushVert(a[0], a[1], a[2], nx, ny, nz, col[0], col[1], col[2], met, rough, emi);
        pushVert(b[0], b[1], b[2], nx, ny, nz, col[0], col[1], col[2], met, rough, emi);
        pushVert(c[0], c[1], c[2], nx, ny, nz, col[0], col[1], col[2], met, rough, emi);
      };

      // 1. Slim metallic needle cone from tip y=0.0 up to collar y=1.50
      const segs = 20;
      const needleCol = [0.78, 0.84, 0.90];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const rBot = 0.018, rTop = 0.11;
        const b0 = [rBot * Math.cos(a0), 0.0,  rBot * Math.sin(a0)];
        const b1 = [rBot * Math.cos(a1), 0.0,  rBot * Math.sin(a1)];
        const t0 = [rTop * Math.cos(a0), 1.50, rTop * Math.sin(a0)];
        const t1 = [rTop * Math.cos(a1), 1.50, rTop * Math.sin(a1)];
        pushTri(b0, t1, t0, needleCol, 0.85, 0.24, 0.12);
        pushTri(b0, b1, t1, needleCol, 0.85, 0.24, 0.12);
      }

      // 2. Neat, deep crimson-red 3D spherical pinhead centered at (0, 1.88, 0), radius 0.48
      const latS = 14, lonS = 22;
      const headY = 1.88, headR = 0.48;
      const redCol = [0.88, 0.02, 0.03];
      const sphPt = (j, i) => {
        const phi = (j / latS) * Math.PI;
        const th = (i / lonS) * Math.PI * 2;
        const sp = Math.sin(phi), cp = Math.cos(phi);
        const nx = sp * Math.cos(th), ny = cp, nz = sp * Math.sin(th);
        return { p: [nx * headR, headY + ny * headR, nz * headR], n: [nx, ny, nz] };
      };
      for (let j = 0; j < latS; j++) {
        for (let i = 0; i < lonS; i++) {
          const v00 = sphPt(j, i), v10 = sphPt(j, i + 1);
          const v01 = sphPt(j + 1, i), v11 = sphPt(j + 1, i + 1);
          const emitV = (v) => pushVert(v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2], redCol[0], redCol[1], redCol[2], 0.06, 0.26, 0.26);
          emitV(v00); emitV(v11); emitV(v01);
          emitV(v00); emitV(v10); emitV(v11);
        }
      }

      const arr = new Float32Array(data);
      this.vaoMapPin = this._buildSingleMeshVAO({ vertexData: arr, vertexCount: arr.length / 16 }, 1.0, 2.4);
    }

    _bindControls() {
      const c = this.canvas;
      let dragging = false;
      let moved = false;
      let startX = 0, startY = 0, lastX = 0, lastY = 0;

      c.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        c.setPointerCapture(e.pointerId);
      });

      c.addEventListener("pointermove", (e) => {
        const rect = c.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (dragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          if (Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;

          const sens = this.viewMode === "globe" ? 0.0052 * Math.min(1.2, this.camDist * 0.36) : 0.0068;
          this.targetYaw -= dx * sens;
          this.targetPitch = Math.max(-1.48, Math.min(1.48, this.targetPitch + dy * sens));
        } else if (this.viewMode !== "hangar") {
          if (this.pinPickMode) {
            c.style.cursor = "crosshair";
          } else {
            const hit = this.pickSatellite(mx, my, 15);
            if (hit !== this.hoveredIdx) {
              this.hoveredIdx = hit;
              c.style.cursor = hit >= 0 ? "pointer" : (this.allowClickPinOnGlobe ? "crosshair" : "grab");
              if (this.onHover) this.onHover(hit, e.clientX, e.clientY);
            } else if (hit >= 0 && this.onHover) {
              this.onHover(hit, e.clientX, e.clientY);
            }
          }
        }
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        if (!moved && this.viewMode !== "hangar") {
          const rect = c.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          if (this.pinPickMode) {
            const geo = this.screenToEarthLatLon(mx, my, this.lastRenderJd);
            if (geo && this.onEarthPick) this.onEarthPick(geo.latDeg, geo.lonDeg);
            return;
          }
          const hit = this.pickSatellite(mx, my, 18);
          if (hit >= 0) {
            if (this.onSelect) this.onSelect(hit);
          } else if (this.allowClickPinOnGlobe) {
            const geo = this.screenToEarthLatLon(mx, my, this.lastRenderJd);
            if (geo && this.onEarthPick) this.onEarthPick(geo.latDeg, geo.lonDeg);
          }
        }
      };
      c.addEventListener("pointerup", endDrag);
      c.addEventListener("pointercancel", () => { dragging = false; });

      c.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = Math.exp(e.deltaY * 0.0011);
        if (this.viewMode === "follow") {
          const mdlKey = this.selectedIdx >= 0 ? this.sys.modelKeys[this.selectedIdx] : "buro1440";
          const minFollow = this._getFollowMinDist(mdlKey);
          this.targetDist = Math.max(minFollow, Math.min(2.8, this.targetDist * factor));
        } else if (this.viewMode === "hangar") {
          this.targetDist = Math.max(0.72, Math.min(8.5, this.targetDist * factor));
        } else {
          const issIdx = this.sys.noradToIndex.has(25544) ? this.sys.noradToIndex.get(25544) : -1;
          const minGlobe = this.selectedIdx === issIdx ? 1.155 : 1.12;
          this.targetDist = Math.max(minGlobe, Math.min(22.0, this.targetDist * factor));
        }
      }, { passive: false });

      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      this.nativeDpr = Math.min(window.devicePixelRatio || 1, 2.0);
      this.dpr = Math.max(0.75, this.nativeDpr * this.dprScale);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.viewportW = w;
      this.viewportH = h;
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    /** Multi-hardware Adaptive Resolution & LOD Governor (guarantees >=24-30 FPS on weak GPUs & 60-165+ FPS on M2 / RTX 3070Ti) */
    _stepPerformanceGovernor(dtRealSec) {
      const ms = dtRealSec * 1000.0;
      if (ms > 1.0 && ms < 250.0) {
        this.emaFrameMs = this.emaFrameMs * 0.92 + ms * 0.08;
      }
      if (this.governorCooldown > 0) {
        this.governorCooldown -= dtRealSec;
        return;
      }
      if (this.emaFrameMs > 36.0 && this.dprScale > 0.72) {
        // Frame rate dipped below ~28 FPS -> smoothly scale down internal render DPR
        this.dprScale = Math.max(0.72, this.dprScale - 0.14);
        this.resize();
        this.governorCooldown = 1.5;
      } else if (this.emaFrameMs < 13.5 && this.dprScale < 1.0) {
        // Plenty of GPU headroom -> restore crisp native Retina DPR
        this.dprScale = Math.min(1.0, this.dprScale + 0.10);
        this.resize();
        this.governorCooldown = 2.0;
      }
    }

    /** Stable world-space scale & safe close-up camera distance for Follow mode (fixes ISS zoom & jitter!) */
    _getFollowHeroScale(modelKey) {
      const m = this.meshVAOsHigh[modelKey] || this.meshVAOsHigh.buro1440;
      return 0.0155 * (m.baseScale / 1.05);
    }

    _getFollowMinDist(modelKey) {
      const m = this.meshVAOsHigh[modelKey] || this.meshVAOsHigh.buro1440;
      const worldR = this._getFollowHeroScale(modelKey) * m.boundRadius;
      return Math.max(0.045, worldR * 1.18);
    }

    setMode(mode, satIndex = -1) {
      this.viewMode = mode;
      if (mode === "follow" && satIndex >= 0) {
        this.selectedIdx = satIndex;
        const mdlKey = this.sys.modelKeys[satIndex] || "buro1440";
        this.targetDist = this._getFollowMinDist(mdlKey) * 2.35;
        this.targetPitch = 0.34;
      } else if (mode === "hangar") {
        const isStation = this.hangarModelKey === "iss";
        this.targetDist = isStation ? 4.65 : 3.50;
        this.targetPitch = 0.34;
        this.targetYaw = -0.62;
      } else if (mode === "globe") {
        if (this.targetDist < 1.25) this.targetDist = 2.95;
      }
    }

    flyToGeoLocation(latDeg, lonDeg, jd) {
      this.userLocation = { latDeg, lonDeg };
      if (this.viewMode === "follow" || this.viewMode === "hangar") {
        this.viewMode = "globe";
      }
      const gmst = window.OrbitalMath.gmstFromJd(jd);
      const lat = (latDeg * Math.PI) / 180.0;
      const lonEci = (lonDeg * Math.PI) / 180.0 + gmst;
      const wx = Math.cos(lat) * Math.cos(lonEci);
      const wz = -Math.cos(lat) * Math.sin(lonEci);

      const desiredYaw = Math.atan2(wx, wz);
      this.targetYaw = normalizeAngleDiff(desiredYaw, this.camYaw);
      this.targetPitch = Math.max(-1.42, Math.min(1.42, lat));
      this.targetDist = 2.25;
    }

    resetOrientation(jd) {
      if (this.viewMode === "follow") {
        this.viewMode = "globe";
      }
      if (this.viewMode === "hangar") {
        this.targetYaw = normalizeAngleDiff(-0.62, this.camYaw);
        this.targetPitch = 0.34;
        this.targetDist = this.hangarModelKey === "iss" ? 4.65 : 3.50;
        return;
      }
      const gmst = window.OrbitalMath.gmstFromJd(jd);
      const lonDeg = this.userLocation ? this.userLocation.lonDeg : 37.62;
      const lonEci = (lonDeg * Math.PI) / 180.0 + gmst;
      const desiredYaw = Math.atan2(Math.cos(lonEci), -Math.sin(lonEci));
      this.targetYaw = normalizeAngleDiff(desiredYaw, this.camYaw);
      this.targetPitch = 0.43;
      this.targetDist = 15.6;
    }

    focusOnSatellite(satIndex, enterFollow = false) {
      if (satIndex < 0 || satIndex >= this.sys.count) return;
      this.selectedIdx = satIndex;
      const p3 = satIndex * 3;
      const px = this.sys.positions[p3], py = this.sys.positions[p3 + 1], pz = this.sys.positions[p3 + 2];
      const r = Math.hypot(px, py, pz) || 1.1;

      if (enterFollow) {
        this.viewMode = "follow";
        const mdlKey = this.sys.modelKeys[satIndex] || "buro1440";
        this.targetDist = this._getFollowMinDist(mdlKey) * 2.35;
        this.targetPitch = 0.32;
        this.targetYaw = normalizeAngleDiff(Math.atan2(px, pz) + 0.65, this.camYaw);
      } else {
        this.viewMode = "globe";
        const issIdx = this.sys.noradToIndex.has(25544) ? this.sys.noradToIndex.get(25544) : -1;
        this.targetYaw = normalizeAngleDiff(Math.atan2(px, pz), this.camYaw);
        this.targetPitch = Math.max(-1.35, Math.min(1.35, Math.asin(py / r)));
        // Dedicated hero framing for ISS (closer & clearer than regular satellites!)
        this.targetDist = satIndex === issIdx
          ? 1.72
          : Math.max(2.10, Math.min(9.5, r * 1.35));
      }
    }

    /** Exact 3D ray-sphere intersection on rotating Earth -> geographic (latDeg, lonDeg) */
    screenToEarthLatLon(cssX, cssY, jd) {
      const w = this.viewportW || 1, h = this.viewportH || 1;
      const ndcX = (cssX / w) * 2.0 - 1.0;
      const ndcY = 1.0 - (cssY / h) * 2.0;
      const aspect = (this.canvas.width || w) / (this.canvas.height || h);
      const tanHalfFov = Math.tan((40.0 * Math.PI) / 360.0);

      const v = this.mView;
      const rx = v[0], ry = v[4], rz = v[8];
      const ux = v[1], uy = v[5], uz = v[9];
      const fx = -v[2], fy = -v[6], fz = -v[10];

      const sx = ndcX * aspect * tanHalfFov;
      const sy = ndcY * tanHalfFov;
      let dx = fx + rx * sx + ux * sy;
      let dy = fy + ry * sx + uy * sy;
      let dz = fz + rz * sx + uz * sy;
      const dl = Math.hypot(dx, dy, dz) || 1.0;
      dx /= dl; dy /= dl; dz /= dl;

      const ex = this.camEye[0], ey = this.camEye[1], ez = this.camEye[2];
      const b = ex * dx + ey * dy + ez * dz;
      const c = ex * ex + ey * ey + ez * ez - 1.0;
      const disc = b * b - c;
      if (disc < 0.0) return null;
      const t = -b - Math.sqrt(disc);
      if (t <= 0.0) return null;

      const hx = ex + t * dx;
      const hy = ey + t * dy;
      const hz = ez + t * dz;

      const gmst = window.OrbitalMath.gmstFromJd(jd);
      const latDeg = (Math.asin(Math.max(-1.0, Math.min(1.0, hy))) * 180.0) / Math.PI;
      const ra = Math.atan2(-hz, hx);
      let lonDeg = (((ra - gmst) * 180.0) / Math.PI) % 360.0;
      if (lonDeg > 180.0) lonDeg -= 360.0;
      if (lonDeg < -180.0) lonDeg += 360.0;
      return { latDeg, lonDeg };
    }

    pickSatellite(cssX, cssY, radiusPx = 16) {
      const N = this.sys.count;
      const pos = this.sys.positions;
      const vis = this.sys.visibleMask;
      const vp = this.mViewProj;
      const cx = this.camEye[0], cy = this.camEye[1], cz = this.camEye[2];
      const camDistSq = cx * cx + cy * cy + cz * cz;
      const w = this.viewportW, h = this.viewportH;

      let bestIdx = -1;
      let bestD2 = radiusPx * radiusPx;

      for (let i = 0; i < N; i++) {
        if (vis[i] < 0.5) continue;
        const p3 = i * 3;
        const x = pos[p3], y = pos[p3 + 1], z = pos[p3 + 2];

        const dx = x - cx, dy = y - cy, dz = z - cz;
        const segLenSq = dx * dx + dy * dy + dz * dz;
        const t = -(cx * dx + cy * dy + cz * dz) / segLenSq;
        if (t > 0.0 && t < 1.0) {
          const qx = cx + t * dx, qy = cy + t * dy, qz = cz + t * dz;
          if (qx * qx + qy * qy + qz * qz < 0.992 && camDistSq > 1.02) continue;
        }

        const clipW = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
        if (clipW <= 0.01) continue;
        const invW = 1.0 / clipW;
        const ndcX = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) * invW;
        const ndcY = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) * invW;
        if (ndcX < -1.05 || ndcX > 1.05 || ndcY < -1.05 || ndcY > 1.05) continue;

        const sx = (ndcX * 0.5 + 0.5) * w;
        const sy = (0.5 - ndcY * 0.5) * h;
        const d2 = (sx - cssX) * (sx - cssX) + (sy - cssY) * (sy - cssY);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    _drawPolyLine(ptsFloat4, count, colorRgba, mode = this.gl.LINE_STRIP) {
      const gl = this.gl;
      gl.useProgram(this.progLine);
      gl.uniformMatrix4fv(this.uLine.uViewProj, false, this.mViewProj);
      gl.uniform4fv(this.uLine.uColor, colorRgba);
      gl.bindVertexArray(this.vaoLine);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboLine);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ptsFloat4.subarray(0, count * 4));
      gl.drawArrays(mode, 0, count);
    }

    _drawSpacecraftMesh(modelKey, useHighLod, worldMat, solarAngle, timeSec) {
      const gl = this.gl;
      const bank = useHighLod ? this.meshVAOsHigh : this.meshVAOsLow;
      const m = bank[modelKey] || bank.buro1440;
      gl.uniformMatrix4fv(this.uPbr.uModel, false, worldMat);
      gl.uniform1f(this.uPbr.uSolarAngle, solarAngle);
      gl.uniform1f(this.uPbr.uTimeSec, timeSec);
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }

    render(jd, dtRealSec, timeSec) {
      this.lastRenderJd = jd;
      this._stepPerformanceGovernor(dtRealSec);

      const gl = this.gl;
      const gmst = window.OrbitalMath.gmstFromJd(jd);
      const sunDir = window.OrbitalMath.sunDirectionFromJd(jd);
      this.cloudDrift = (this.cloudDrift + dtRealSec * 0.00038) % 1.0;

      const damp = 1.0 - Math.exp(-dtRealSec * 10.5);
      this.camYaw += (this.targetYaw - this.camYaw) * damp;
      this.camPitch += (this.targetPitch - this.camPitch) * damp;
      this.camDist += (this.targetDist - this.camDist) * damp;

      let selState = null;
      if (this.selectedIdx >= 0 && this.selectedIdx < this.sys.count) {
        selState = this.sys.getSatelliteState(this.selectedIdx, jd);
      }

      if (this.viewMode === "follow" && selState) {
        this.camTarget[0] = selState.pos[0];
        this.camTarget[1] = selState.pos[1];
        this.camTarget[2] = selState.pos[2];
      } else if (this.viewMode === "hangar") {
        this.camTarget[0] = 0.0;
        this.camTarget[1] = 0.0;
        this.camTarget[2] = 0.0;
      } else {
        this.camTarget[0] += (0 - this.camTarget[0]) * damp;
        this.camTarget[1] += (0 - this.camTarget[1]) * damp;
        this.camTarget[2] += (0 - this.camTarget[2]) * damp;
      }

      const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
      const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
      this.camEye[0] = this.camTarget[0] + this.camDist * cp * sy;
      this.camEye[1] = this.camTarget[1] + this.camDist * sp;
      this.camEye[2] = this.camTarget[2] + this.camDist * cp * cy;

      const aspect = (this.canvas.width || 1) / (this.canvas.height || 1);
      const zNear = this.viewMode === "follow" ? 0.002 : (this.camDist < 1.9 ? 0.003 : 0.030);
      const zFar = 95.0;
      mat4Perspective(this.mProj, 40.0 * Math.PI / 180.0, aspect, zNear, zFar);
      mat4LookAt(this.mView, this.camEye, this.camTarget, [0, 1, 0]);
      mat4Multiply(this.mViewProj, this.mProj, this.mView);

      this.mViewNoTrans.set(this.mView);
      this.mViewNoTrans[12] = this.mViewNoTrans[13] = this.mViewNoTrans[14] = 0;
      mat4Multiply(this.mViewProjNoTrans, this.mProj, this.mViewNoTrans);

      gl.clearColor(0.005, 0.008, 0.020, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // -----------------------------------------------------------------------
      // PASS 1: DEEP SPACE SKYBOX (MILKY WAY) + SUBTLE STARFIELD + 3D MOON + SOLAR CORONA
      // -----------------------------------------------------------------------
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);

      // 1A. Celestial Skybox Sphere (Milky Way Galactic Band + Great Rift + Subtle Nebula)
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.useProgram(this.progSkybox);
      gl.uniformMatrix4fv(this.uSkybox.uViewProjNoTrans, false, this.mViewProjNoTrans);
      gl.uniform3fv(this.uSkybox.uSunDir, sunDir);
      gl.bindVertexArray(this.vaoEarth);
      gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);

      // 1B. Delicate Multi-Magnitude Starfield (11,500 stars aligned with Milky Way)
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(this.progStar);
      gl.uniformMatrix4fv(this.uStar.uViewProjNoTrans, false, this.mViewProjNoTrans);
      gl.uniform1f(this.uStar.uDpr, this.dpr);
      gl.bindVertexArray(this.vaoStar);
      gl.drawArrays(gl.POINTS, 0, this.starCount);

      // 1C. Astronomical 3D Moon with Lunar Maria, Craters, Real Sun Phase & Faint Earthshine
      {
        const dJ2000 = jd - 2451545.0;
        const DEG = Math.PI / 180.0;
        const L = (218.316 + 13.176396 * dJ2000) * DEG;
        const M = (134.963 + 13.064993 * dJ2000) * DEG;
        const F = (93.272 + 13.229350 * dJ2000) * DEG;
        const lam = L + 6.289 * DEG * Math.sin(M);
        const beta = 5.128 * DEG * Math.sin(F);
        const eps = 23.439 * DEG;
        const cb = Math.cos(beta), sb = Math.sin(beta);
        const xe = cb * Math.cos(lam), ye = cb * Math.sin(lam), ze = sb;
        const mx = xe;
        const my = ye * Math.sin(eps) + ze * Math.cos(eps);
        const mz = -(ye * Math.cos(eps) - ze * Math.sin(eps));

        gl.disable(gl.BLEND);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.useProgram(this.progMoon);
        gl.uniformMatrix4fv(this.uMoon.uViewProjNoTrans, false, this.mViewProjNoTrans);
        gl.uniform3f(this.uMoon.uMoonCenter, mx * 44.0, my * 44.0, mz * 44.0);
        gl.uniform1f(this.uMoon.uMoonRadius, 0.88);
        gl.uniform3fv(this.uMoon.uSunDir, sunDir);
        gl.bindVertexArray(this.vaoEarth);
        gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);

        // Subtle pale silver moonlight halo around the Moon so it catches the eye naturally
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(this.progStar);
        const mv = this.sunVertBuf;
        mv[0] = mx * 45.0; mv[1] = my * 45.0; mv[2] = mz * 45.0;
        mv[3] = 0.20; mv[4] = 0.24; mv[5] = 0.32; mv[6] = 10.5;
        gl.bindVertexArray(this.vaoSun);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSun);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, mv);
        gl.drawArrays(gl.POINTS, 0, 1);
      }

      // 1D. Solar Corona Disc
      if (this.graphics.opticalFx) {
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(this.progStar);
        const sv = this.sunVertBuf;
        sv[0] = sunDir[0] * 50.0; sv[1] = sunDir[1] * 50.0; sv[2] = sunDir[2] * 50.0;
        sv[3] = 1.0; sv[4] = 0.95; sv[5] = 0.85; sv[6] = 74.0;
        gl.bindVertexArray(this.vaoSun);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSun);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sv);
        gl.drawArrays(gl.POINTS, 0, 1);
      }

      // -----------------------------------------------------------------------
      // MODE BRANCH: 3D HANGAR (ALWAYS MAX DETAIL + SPACEWALKING COSMONAUT ON ISS!)
      // -----------------------------------------------------------------------
      if (this.viewMode === "hangar") {
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);

        mat4RotateY(this.mEarth, gmst);
        this.mEarth[12] = -2.6;
        this.mEarth[13] = -1.25;
        this.mEarth[14] = -4.6;
        this._renderEarthMesh(sunDir, timeSec);

        if (this.graphics.earthDetail === "ultra" && this.layers.clouds) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          this._renderCloudShell(sunDir);
          gl.depthMask(true);
        }

        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.progPbr);
        gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
        gl.uniform3f(this.uPbr.uSunDir, 0.62, 0.58, 0.52);
        gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
        gl.uniform1i(this.uPbr.uIsHangar, 1);

        const specScale = (this.meshVAOsHigh[this.hangarModelKey]?.baseScale || 1.0) * 0.56;
        mat4Identity(this.mSat);
        this.mSat[0] = this.mSat[5] = this.mSat[10] = specScale;
        const slowSolar = Math.sin(timeSec * 0.40) * 0.42;
        this._drawSpacecraftMesh(this.hangarModelKey, true, this.mSat, slowSolar, timeSec);

        // Articulated Spacewalking Orlan-MKS Cosmonaut performing 72-second EVA routine outside ISS in 3D Hangar!
        if (this.hangarModelKey === "iss" && this.evaRigVAOs) {
          this._renderAnimatedEvaCosmonaut(this.mSat, timeSec);
        }
        return selState;
      }

      // -----------------------------------------------------------------------
      // PASS 2: GOOGLE-EARTH GRADE SURFACE + ELEVATED 3D CLOUD SHELL + AAA ATMOSPHERE
      // -----------------------------------------------------------------------
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      mat4RotateY(this.mEarth, gmst);
      this._renderEarthMesh(sunDir, timeSec);

      gl.enable(gl.BLEND);
      gl.depthMask(false);

      if (this.graphics.earthDetail === "ultra" && this.layers.clouds) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this._renderCloudShell(sunDir);
      }

      // Physical Rayleigh + Mie Outer Atmospheric Halo
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.cullFace(gl.FRONT);
      gl.useProgram(this.progAtmo);
      gl.uniformMatrix4fv(this.uAtmo.uViewProj, false, this.mViewProj);
      gl.uniform3fv(this.uAtmo.uSunDir, sunDir);
      gl.uniform3fv(this.uAtmo.uCamPos, this.camEye);
      gl.uniform1i(this.uAtmo.uOpticalFx, this.graphics.opticalFx ? 1 : 0);
      gl.bindVertexArray(this.vaoEarth);
      gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);
      gl.cullFace(gl.BACK);

      // -----------------------------------------------------------------------
      // PASS 2B: LAYERS — SUBTLE ORBITAL ALTITUDE SCALE DIAGRAM & TERMINATOR RING
      // -----------------------------------------------------------------------
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      if (this.layers.altitudeScale) {
        gl.useProgram(this.progLine);
        gl.uniformMatrix4fv(this.uLine.uViewProj, false, this.mViewProj);
        gl.uniform4f(this.uLine.uColor, 0.42, 0.84, 1.0, 0.65);
        gl.bindVertexArray(this.vaoScale);
        gl.drawArrays(gl.LINES, 0, this.scaleLineCount);
      }

      if (this.layers.terminatorRing) {
        // Draw day/night terminator circle & Earth shadow boundary on surface
        const lx = sunDir[0], ly = sunDir[1], lz = sunDir[2];
        const up = Math.abs(ly) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        let t1x = up[1]*lz - up[2]*ly, t1y = up[2]*lx - up[0]*lz, t1z = up[0]*ly - up[1]*lx;
        const lt = Math.hypot(t1x, t1y, t1z) || 1;
        t1x /= lt; t1y /= lt; t1z /= lt;
        const t2x = ly*t1z - lz*t1y, t2y = lz*t1x - lx*t1z, t2z = lx*t1y - ly*t1x;
        const buf = this.lineWorkBuf;
        const segs = 96;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          buf[s * 4]     = (t1x * ca + t2x * sa) * 1.005;
          buf[s * 4 + 1] = (t1y * ca + t2y * sa) * 1.005;
          buf[s * 4 + 2] = (t1z * ca + t2z * sa) * 1.005;
          buf[s * 4 + 3] = 0.65;
        }
        this._drawPolyLine(buf, segs + 1, [1.0, 0.62, 0.25, 0.72], gl.LINE_STRIP);
      }

      if (this.userLocation) {
        const lat = (this.userLocation.latDeg * Math.PI) / 180.0;
        const lonEci = (this.userLocation.lonDeg * Math.PI) / 180.0 + gmst;
        const nx = Math.cos(lat) * Math.cos(lonEci);
        const ny = Math.sin(lat);
        const nz = -Math.cos(lat) * Math.sin(lonEci);

        const up = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        let t1x = up[1]*nz - up[2]*ny, t1y = up[2]*nx - up[0]*nz, t1z = up[0]*ny - up[1]*nx;
        const lt = Math.hypot(t1x, t1y, t1z) || 1;
        t1x /= lt; t1y /= lt; t1z /= lt;
        const t2x = ny*t1z - nz*t1y, t2y = nz*t1x - nx*t1z, t2z = nx*t1y - ny*t1x;

        const buf = this.lineWorkBuf;
        // Small, neat 3D Crimson-Red Map Pin standing along Earth surface normal
        if (this.vaoMapPin) {
          const pinScale = Math.min(0.022, Math.max(0.0045, this.camDist * 0.0052));
          const M = this.mSat;
          M[0] = t1x * pinScale; M[1] = t1y * pinScale; M[2] = t1z * pinScale; M[3] = 0;
          M[4] = nx * pinScale;  M[5] = ny * pinScale;  M[6] = nz * pinScale;  M[7] = 0;
          M[8] = t2x * pinScale; M[9] = t2y * pinScale; M[10] = t2z * pinScale; M[11] = 0;
          M[12] = nx * 1.002;    M[13] = ny * 1.002;    M[14] = nz * 1.002;    M[15] = 1;

          gl.disable(gl.BLEND);
          gl.depthMask(true);
          gl.enable(gl.DEPTH_TEST);
          gl.useProgram(this.progPbr);
          gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
          gl.uniformMatrix4fv(this.uPbr.uModel, false, M);
          gl.uniform1f(this.uPbr.uSolarAngle, 0.0);
          gl.uniform1f(this.uPbr.uTimeSec, timeSec);
          gl.uniform3fv(this.uPbr.uSunDir, sunDir);
          gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
          gl.uniform1f(this.uPbr.uIsHangar, 1.0);
          gl.bindVertexArray(this.vaoMapPin.vao);
          gl.drawArrays(gl.TRIANGLES, 0, this.vaoMapPin.count);
          gl.enable(gl.BLEND);
          gl.depthMask(false);
        }

        const pulse = (timeSec * 0.75) % 1.0;
        const rad = 0.004 + pulse * 0.018;
        const segs = 36;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          buf[s * 4]     = (nx + (t1x * ca + t2x * sa) * rad) * 1.006;
          buf[s * 4 + 1] = (ny + (t1y * ca + t2y * sa) * rad) * 1.006;
          buf[s * 4 + 2] = (nz + (t1z * ca + t2z * sa) * rad) * 1.006;
          buf[s * 4 + 3] = 1.0 - pulse;
        }
        this._drawPolyLine(buf, segs + 1, [0.95, 0.14, 0.16, 0.86], gl.LINE_STRIP);

        // Tight practical visibility cone ring (>25° above urban horizon, ~0.13 rad central angle)
        if (this.allowClickPinOnGlobe) {
          const hSegs = 64;
          const cosH = Math.cos(0.13), sinH = Math.sin(0.13);
          for (let s = 0; s <= hSegs; s++) {
            const a = (s / hSegs) * Math.PI * 2;
            const ca = Math.cos(a), sa = Math.sin(a);
            buf[s * 4]     = 1.005 * (nx * cosH + (t1x * ca + t2x * sa) * sinH);
            buf[s * 4 + 1] = 1.005 * (ny * cosH + (t1y * ca + t2y * sa) * sinH);
            buf[s * 4 + 2] = 1.005 * (nz * cosH + (t1z * ca + t2z * sa) * sinH);
            buf[s * 4 + 3] = s % 2 === 0 ? 0.50 : 0.14;
          }
          this._drawPolyLine(buf, hSegs + 1, [0.25, 0.90, 1.0, 0.68], gl.LINE_STRIP);
        }

        // Live RF / Laser Telecom Link Beams from Pin to Overhead Satellites!
        if (this.activeCommLinkIndices && this.activeCommLinkIndices.length > 0) {
          const linkCnt = Math.min(24, this.activeCommLinkIndices.length);
          let vPtr = 0;
          for (let k = 0; k < linkCnt; k++) {
            const sIdx = this.activeCommLinkIndices[k];
            if (sIdx < 0 || sIdx >= this.sys.count) continue;
            const p3 = sIdx * 3;
            buf[vPtr++] = nx * 1.004; buf[vPtr++] = ny * 1.004; buf[vPtr++] = nz * 1.004; buf[vPtr++] = 0.85;
            buf[vPtr++] = this.sys.positions[p3];
            buf[vPtr++] = this.sys.positions[p3 + 1];
            buf[vPtr++] = this.sys.positions[p3 + 2];
            buf[vPtr++] = 0.32;
          }
          if (vPtr > 0) {
            this._drawPolyLine(buf, vPtr / 4, [0.0, 0.94, 1.0, 0.72], gl.LINES);
          }
        }
      }

      // -----------------------------------------------------------------------
      // PASS 3: SELECTED SATELLITE ORBIT TRAJECTORY, NADIR BEAM & FOOTPRINT
      // -----------------------------------------------------------------------
      if (selState) {
        const gCol = (this.sys.groups[selState.group]?.color) || [0.0, 0.9, 1.0];
        if (this.showOrbitPath) {
          const curve = this.sys.sampleOrbitCurve(selState.index, jd, this.orbitCurveSegments);
          const cnt = this.orbitCurveSegments + 1;
          const buf = this.lineWorkBuf;
          for (let s = 0; s < cnt; s++) {
            buf[s * 4] = curve[s * 3];
            buf[s * 4 + 1] = curve[s * 3 + 1];
            buf[s * 4 + 2] = curve[s * 3 + 2];
            buf[s * 4 + 3] = 0.72;
          }
          this._drawPolyLine(buf, cnt, [gCol[0], gCol[1], gCol[2], 0.85], gl.LINE_STRIP);
        }

        if (this.showFootprint) {
          const px = selState.pos[0], py = selState.pos[1], pz = selState.pos[2];
          const r = Math.hypot(px, py, pz) || 1.1;
          const nx = px / r, ny = py / r, nz = pz / r;
          const buf = this.lineWorkBuf;
          buf[0] = px; buf[1] = py; buf[2] = pz; buf[3] = 0.95;
          buf[4] = nx * 1.002; buf[5] = ny * 1.002; buf[6] = nz * 1.002; buf[7] = 0.35;
          this._drawPolyLine(buf, 2, [1.0, 0.92, 0.45, 0.75], gl.LINES);

          if (r > 1.005) {
            const cosTh = Math.min(0.999, 1.0 / r);
            const sinTh = Math.sqrt(1.0 - cosTh * cosTh);
            const up = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0];
            let t1x = up[1]*nz - up[2]*ny, t1y = up[2]*nx - up[0]*nz, t1z = up[0]*ny - up[1]*nx;
            const lt = Math.hypot(t1x, t1y, t1z) || 1;
            t1x /= lt; t1y /= lt; t1z /= lt;
            const t2x = ny*t1z - nz*t1y, t2y = nz*t1x - nx*t1z, t2z = nx*t1y - ny*t1x;

            const fSegs = 72;
            for (let s = 0; s <= fSegs; s++) {
              const a = (s / fSegs) * Math.PI * 2.0;
              const ca = Math.cos(a), sa = Math.sin(a);
              const Rsurf = 1.006;
              buf[s * 4]     = Rsurf * (nx * cosTh + (t1x * ca + t2x * sa) * sinTh);
              buf[s * 4 + 1] = Rsurf * (ny * cosTh + (t1y * ca + t2y * sa) * sinTh);
              buf[s * 4 + 2] = Rsurf * (nz * cosTh + (t1z * ca + t2z * sa) * sinTh);
              buf[s * 4 + 3] = 0.65;
            }
            this._drawPolyLine(buf, fSegs + 1, [gCol[0], gCol[1], gCol[2], 0.65], gl.LINE_STRIP);
          }
        }
      }

      // -----------------------------------------------------------------------
      // PRE-COMPUTE DEDICATED HERO ISS (NORAD 25544) STATE
      // ISS has its OWN standalone rules for visibility, zoom growth & zero-jitter stability!
      // -----------------------------------------------------------------------
      const pos = this.sys.positions;
      const vis = this.sys.visibleMask;
      const ex = this.camEye[0], ey = this.camEye[1], ez = this.camEye[2];
      const camDistSq = ex * ex + ey * ey + ez * ez;

      const issIdx = this.sys.noradToIndex.has(25544) ? this.sys.noradToIndex.get(25544) : -1;
      const isIssSelected = issIdx >= 0 && this.selectedIdx === issIdx;
      const issVisibleInFilter = issIdx >= 0 && (vis[issIdx] > 0.5 || isIssSelected);
      let issState = null;
      let issDistToCam = 999.0;
      let issRender3D = false;
      let issScale = 0.0;

      if (issVisibleInFilter) {
        issState = isIssSelected ? selState : this.sys.getSatelliteState(issIdx, jd);
        // Sync Float32 buffer to exact Float64 state so point, orbit line, nadir & 3D station match to 0.000000!
        pos[issIdx * 3]     = issState.pos[0];
        pos[issIdx * 3 + 1] = issState.pos[1];
        pos[issIdx * 3 + 2] = issState.pos[2];

        const idxDx = issState.pos[0] - ex, idxDy = issState.pos[1] - ey, idxDz = issState.pos[2] - ez;
        const issD2 = idxDx * idxDx + idxDy * idxDy + idxDz * idxDz;
        issDistToCam = Math.sqrt(issD2);

        // Check if Earth sphere blocks line of sight from camera to ISS
        let issOccluded = false;
        const tIss = -(ex * idxDx + ey * idxDy + ez * idxDz) / (issD2 + 1e-7);
        if (tIss > 0.0 && tIss < 1.0 && camDistSq > 1.02) {
          const qx = ex + tIss * idxDx, qy = ey + tIss * idxDy, qz = ez + tIss * idxDz;
          if (qx * qx + qy * qy + qz * qz < 0.990) issOccluded = true;
        }

        const issMesh = this.meshVAOsHigh.iss;
        if (this.viewMode === "follow" && isIssSelected) {
          issRender3D = true;
          issScale = this._getFollowHeroScale("iss");
        } else if (!issOccluded && (isIssSelected || (this.layers.models3D && issDistToCam < 4.6))) {
          issRender3D = true;
          const issFade = isIssSelected ? 1.0 : Math.min(1.0, (4.6 - issDistToCam) / 1.05);
          // Dedicated smooth hero growth curve: clearly visible from afar, grows huge on close zoom, NEVER jitters!
          const desiredWorldR =
            Math.min(0.18, 0.014 + Math.pow(Math.max(0.02, issDistToCam), 0.58) * 0.046) *
            (isIssSelected ? 1.22 : 1.0) *
            issFade;
          // Anti-clipping safety cushion: station never crosses zNear or swallows camera at max close zoom!
          const maxSafeCamWorldR = Math.max(0.004, (issDistToCam - zNear * 2.5) * 0.52);
          const finalWorldR = Math.min(desiredWorldR, maxSafeCamWorldR);
          issScale = finalWorldR / issMesh.boundRadius;
        }
      }

      // Hide yellow dot / pulsing point sprite when 3D spacecraft is close & large so dot never covers the 3D hull!
      const selDistToCam = selState
        ? Math.hypot(selState.pos[0] - ex, selState.pos[1] - ey, selState.pos[2] - ez)
        : 999.0;
      const hideSelDot =
        (this.viewMode === "follow" && !!selState) ||
        (isIssSelected && issRender3D && issDistToCam < 2.8) ||
        (!!selState && !isIssSelected && selDistToCam < 0.65);
      const hideIssDot =
        issRender3D &&
        ((this.viewMode === "follow" && isIssSelected) ||
         (isIssSelected && issDistToCam < 2.8) ||
         (!isIssSelected && issDistToCam < 1.85 && this.hoveredIdx !== issIdx));

      // -----------------------------------------------------------------------
      // PASS 4: GLOBAL SATELLITE SWARM (9,000+ satellites in 1 GPU draw call!)
      // -----------------------------------------------------------------------
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.progSwarm);
      gl.uniformMatrix4fv(this.uSwarm.uViewProj, false, this.mViewProj);
      gl.uniform3fv(this.uSwarm.uCamPos, this.camEye);
      gl.uniform3fv(this.uSwarm.uSunDir, sunDir);
      gl.uniform1f(this.uSwarm.uDpr, this.dpr);
      gl.uniform1f(this.uSwarm.uBaseSize, 6.2);
      gl.uniform1i(this.uSwarm.uSelectedIdx, this.selectedIdx);
      gl.uniform1i(this.uSwarm.uHoveredIdx, this.hoveredIdx);
      gl.uniform1i(this.uSwarm.uIssIdx, issIdx);
      gl.uniform1i(this.uSwarm.uHideIssPoint, hideIssDot ? 1 : 0);
      gl.uniform1f(this.uSwarm.uTimeSec, timeSec);
      gl.uniform1i(this.uSwarm.uHideSelectedPoint, hideSelDot ? 1 : 0);

      gl.bindVertexArray(this.vaoSwarm);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sys.positions);
      gl.drawArrays(gl.POINTS, 0, this.sys.count);

      // -----------------------------------------------------------------------
      // PASS 5: DEDICATED HERO ISS + ALL-ORBIT COLLISION-FREE 3D PBR SPACECRAFT
      // -----------------------------------------------------------------------
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.progPbr);
      gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
      gl.uniform3fv(this.uPbr.uSunDir, sunDir);
      gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
      gl.uniform1i(this.uPbr.uIsHangar, 0);

      // 5-ISS: Render Flagship International Space Station FIRST in guaranteed HIGH detail!
      const sunAngle = Math.atan2(sunDir[1], sunDir[0]) * 0.65;
      if (issRender3D && issState && issScale > 0.00002) {
        buildSpacecraftMatrix(this.mSat, issState.pos, issState.vel, issScale);
        this._drawSpacecraftMesh("iss", true, this.mSat, sunAngle, timeSec);
      }

      const useHighOrbit = this.graphics.satDetail === "high" && this.dprScale > 0.78;
      const distCfg = this.graphics.modelDistance;

      // Collect closest visible regular satellites in camera frustum across ALL orbits (LEO, MEO, GEO, HEO)
      let candCount = 0;
      const baseRange = distCfg === "far" ? 2.45 : (distCfg === "medium" ? 1.95 : 1.50);
      const camRadius = Math.sqrt(camDistSq);
      const deepSpaceGate = this.viewMode === "follow"
        ? 1.0
        : (camRadius > 13.5 ? Math.max(0.0, 1.0 - (camRadius - 13.5) / 3.5) : 1.0);
      const vp = this.mViewProj;

      const maxModelsBase = distCfg === "far" ? 84 : (distCfg === "medium" ? 48 : 26);
      const maxModels = this.dprScale < 0.85 ? Math.min(26, maxModelsBase) : maxModelsBase;

      if (this.layers.models3D && deepSpaceGate > 0.01) {
        const N = this.sys.count;
        const isFollow = this.viewMode === "follow";
        for (let i = 0; i < N; i++) {
          // ISS is handled exclusively by PASS 5-ISS above; skip selectedIdx & issIdx here!
          if (i === this.selectedIdx || i === issIdx || vis[i] < 0.5) continue;
          const p3 = i * 3;
          const sx = pos[p3], sy = pos[p3 + 1], sz = pos[p3 + 2];

          // 1. View-frustum culling
          const clipW = vp[3] * sx + vp[7] * sy + vp[11] * sz + vp[15];
          if (clipW <= 0.02) continue;
          const invW = 1.0 / clipW;
          const ndcX = (vp[0] * sx + vp[4] * sy + vp[8] * sz + vp[12]) * invW;
          if (ndcX < -1.16 || ndcX > 1.16) continue;
          const ndcY = (vp[1] * sx + vp[5] * sy + vp[9] * sz + vp[13]) * invW;
          if (ndcY < -1.16 || ndcY > 1.16) continue;

          // 2. Per-satellite orbital-class-scaled range:
          //    LEO keeps existing close-zoom feel; MEO requires closer zoom so only nearby MEO sats morph to 3D!
          const dx = sx - ex, dy = sy - ey, dz = sz - ez;
          const d2 = dx * dx + dy * dy + dz * dz;
          const rSat = Math.sqrt(sx * sx + sy * sy + sz * sz);
          const oCls = this.sys.orbitClass[i];
          let satMaxRange;
          if (isFollow) {
            satMaxRange = 1.15;
          } else if (oCls === 1) {
            // MEO (GLONASS/GPS/Galileo): at default Earth view (camDist ~3.05, camera inside MEO shell),
            // keep MEO as crisp dots; smoothly enable 3D models once camera zooms out toward MEO (>3.6),
            // and keep a tighter range (6.7 vs old 9.65) so only the nearest MEO sats render as 3D models!
            if (camRadius < 3.55) continue;
            const meoZoomGate = Math.min(1.0, (camRadius - 3.55) / 0.85);
            satMaxRange = baseRange * 3.15 * meoZoomGate * deepSpaceGate;
          } else if (oCls === 2 || oCls === 3) {
            // GEO / HEO: keep clean dots at default Earth view (camDist ~3.05), enable 3D once zoomed out (>4.2)
            if (camRadius < 4.2) continue;
            const geoZoomGate = Math.min(1.0, (camRadius - 4.2) / 1.2);
            satMaxRange = baseRange * (1.0 + Math.max(0.0, rSat - 1.0) * 0.72) * geoZoomGate * deepSpaceGate;
          } else {
            // LEO: keep exact proven zoom appearance
            satMaxRange = baseRange * (1.0 + Math.max(0.0, rSat - 1.0) * 0.98) * deepSpaceGate;
          }
          const satMaxRangeSq = satMaxRange * satMaxRange;
          if (d2 >= satMaxRangeSq) continue;

          // 3. Exact ray-segment occlusion check against Earth sphere
          const tOcc = -(ex * dx + ey * dy + ez * dz) / (d2 + 1e-7);
          if (tOcc > 0.0 && tOcc < 1.0 && camDistSq > 1.02) {
            const qx = ex + tOcc * dx, qy = ey + tOcc * dy, qz = ez + tOcc * dz;
            if (qx * qx + qy * qy + qz * qz < 0.99) continue;
          }

          if (candCount < maxModels) {
            this.candIndices[candCount] = i;
            this.candDistSq[candCount] = d2;
            this.candNormDist[candCount] = Math.sqrt(d2) / satMaxRange;
            candCount++;
          } else {
            let worstK = 0;
            let worstD2 = this.candDistSq[0];
            for (let k = 1; k < candCount; k++) {
              if (this.candDistSq[k] > worstD2) {
                worstD2 = this.candDistSq[k];
                worstK = k;
              }
            }
            if (d2 < worstD2) {
              this.candIndices[worstK] = i;
              this.candDistSq[worstK] = d2;
              this.candNormDist[worstK] = Math.sqrt(d2) / satMaxRange;
            }
          }
        }
      }

      // Compute nearest-neighbor separation for regular satellites (regular satellites also give way to ISS!)
      let selMinSep = 999.0;
      const issWorldClearance = issRender3D ? issScale * this.meshVAOsHigh.iss.boundRadius : 0.0;
      for (let a = 0; a < candCount; a++) {
        const ia = this.candIndices[a] * 3;
        const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2];
        let minSep = 999.0;
        if (selState && !isIssSelected) {
          const sdx = ax - selState.pos[0], sdy = ay - selState.pos[1], sdz = az - selState.pos[2];
          const sd = Math.hypot(sdx, sdy, sdz);
          if (sd > 1e-5) {
            if (sd < minSep) minSep = sd;
            if (sd < selMinSep) selMinSep = sd;
          }
        }
        if (issRender3D && issState) {
          // Regular satellites give full clearance to ISS's actual 3D wingtips so nothing ever clips into ISS!
          const idx = ax - issState.pos[0], idy = ay - issState.pos[1], idz = az - issState.pos[2];
          const distToIssHull = Math.max(0.0, Math.hypot(idx, idy, idz) - issWorldClearance * 1.08);
          if (distToIssHull * 2.0 < minSep) minSep = distToIssHull * 2.0;
        }
        for (let b = 0; b < candCount; b++) {
          if (a === b) continue;
          const ib = this.candIndices[b] * 3;
          const bdx = ax - pos[ib], bdy = ay - pos[ib + 1], bdz = az - pos[ib + 2];
          const bd = Math.hypot(bdx, bdy, bdz);
          if (bd < minSep) minSep = bd;
        }
        this.candMinSep[a] = minSep;
      }

      // 5A. Render Hero Selected Regular Spacecraft (when selected satellite is NOT ISS)
      if (selState && !isIssSelected) {
        const meshInfo = this.meshVAOsHigh[selState.model] || this.meshVAOsHigh.buro1440;
        let mScale;
        if (this.viewMode === "follow") {
          mScale = this._getFollowHeroScale(selState.model);
        } else {
          const desiredWorldR =
            Math.min(0.24, Math.pow(Math.max(0.02, selDistToCam), 0.62) * 0.021) *
            meshInfo.baseScale *
            meshInfo.boundRadius;
          const maxCamWorldR = Math.max(0.003, (selDistToCam - zNear * 2.5) * 0.50);
          const maxNeighborWorldR = selMinSep * 0.46;
          mScale = Math.min(desiredWorldR, maxCamWorldR, maxNeighborWorldR) / meshInfo.boundRadius;
        }

        if (mScale > 0.00002) {
          buildSpacecraftMatrix(this.mSat, selState.pos, selState.vel, mScale);
          this._drawSpacecraftMesh(selState.model, this.viewMode === "follow" ? true : useHighOrbit, this.mSat, sunAngle, timeSec);
        }
      }

      // 5B. Render Neighboring 3D Spacecraft (grows noticeably on close zoom + strict non-collision clamp!)
      for (let k = 0; k < candCount; k++) {
        const satIdx = this.candIndices[k];
        const d = Math.sqrt(this.candDistSq[k]);
        const normDist = this.candNormDist[k];
        const rangeFade = Math.min(1.0, (1.0 - normDist) / 0.28);
        const mdlKey = this.sys.modelKeys[satIdx];
        const meshInfo = this.meshVAOsHigh[mdlKey] || this.meshVAOsHigh.buro1440;
        const satOrbitCls = this.sys.orbitClass[satIdx];
        const orbitSizeMult = satOrbitCls === 1 ? 0.48 : (satOrbitCls >= 2 ? 0.58 : 1.0);

        const desiredScale = Math.min(0.22, Math.pow(Math.max(0.02, d), 0.62) * 0.0155) * meshInfo.baseScale * orbitSizeMult * rangeFade;
        const maxCamScale = Math.max(0.0005, (d - zNear * 2.5) * 0.48) / meshInfo.boundRadius;
        const maxSafeScale = (this.candMinSep[k] * 0.46) / meshInfo.boundRadius;
        const sc = Math.min(desiredScale, maxCamScale, maxSafeScale);
        if (sc < 0.00003) continue;

        const p3 = satIdx * 3;
        this.tmpPos[0] = pos[p3];
        this.tmpPos[1] = pos[p3 + 1];
        this.tmpPos[2] = pos[p3 + 2];
        this.sys.computeVelocityInto(satIdx, jd, this.tmpVel);

        const useHiHere = useHighOrbit && normDist < 0.55;
        buildSpacecraftMatrix(this.mSat, this.tmpPos, this.tmpVel, sc);
        this._drawSpacecraftMesh(mdlKey, useHiHere, this.mSat, 0.32, timeSec + satIdx * 0.37);
      }

      gl.enable(gl.CULL_FACE);
      return selState;
    }

    _renderEarthMesh(sunDir, timeSec) {
      const gl = this.gl;
      gl.useProgram(this.progEarth);
      gl.uniformMatrix4fv(this.uEarth.uViewProj, false, this.mViewProj);
      gl.uniformMatrix4fv(this.uEarth.uModel, false, this.mEarth);
      gl.uniform3fv(this.uEarth.uSunDir, sunDir);
      gl.uniform3fv(this.uEarth.uCamPos, this.camEye);
      gl.uniform1f(this.uEarth.uCloudDrift, this.cloudDrift);
      gl.uniform1f(this.uEarth.uTimeSec, timeSec);
      gl.uniform1i(this.uEarth.uHasOnlineMaps, this.hasOnlineMaps);
      gl.uniform1i(this.uEarth.uEarthUltra, this.graphics.earthDetail === "ultra" ? 1 : 0);
      gl.uniform1i(this.uEarth.uOpticalFx, this.graphics.opticalFx ? 1 : 0);
      gl.uniform1i(this.uEarth.uShowClouds, this.layers.clouds ? 1 : 0);
      gl.uniform1i(this.uEarth.uShowNightLights, this.layers.nightLights ? 1 : 0);
      gl.uniform1i(this.uEarth.uShowGraticule, this.layers.graticule ? 1 : 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texDay);
      gl.uniform1i(this.uEarth.uTexDay, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMaps);
      gl.uniform1i(this.uEarth.uTexMaps, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.texNight);
      gl.uniform1i(this.uEarth.uTexNight, 2);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.texOnlineTopo);
      gl.uniform1i(this.uEarth.uTexOnlineTopo, 3);

      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.texOnlineWater);
      gl.uniform1i(this.uEarth.uTexOnlineWater, 4);

      gl.bindVertexArray(this.vaoEarth);
      gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);
    }

    _renderCloudShell(sunDir) {
      const gl = this.gl;
      gl.useProgram(this.progCloud);
      gl.uniformMatrix4fv(this.uCloud.uViewProj, false, this.mViewProj);
      gl.uniformMatrix4fv(this.uCloud.uModel, false, this.mEarth);
      gl.uniform3fv(this.uCloud.uSunDir, sunDir);
      gl.uniform3fv(this.uCloud.uCamPos, this.camEye);
      gl.uniform1f(this.uCloud.uCloudDrift, this.cloudDrift);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMaps);
      gl.uniform1i(this.uCloud.uTexMaps, 1);

      gl.bindVertexArray(this.vaoEarth);
      gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);
    }
  }

  window.OrbitalEngine = OrbitalEngine;
})();
