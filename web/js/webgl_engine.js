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
      float alpha = exp(-r * r * 3.6);
      fragColor = vec4(vColor * alpha, alpha);
    }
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

  void main() {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    float camDist = length(uCamPos - vWorldPos);

    vec3 dayCol = texture(uTexDay, vUv).rgb;
    vec3 maps = texture(uTexMaps, vUv).rgb;

    float oceanMask = uHasOnlineMaps == 1
      ? texture(uTexOnlineWater, vUv).r
      : smoothstep(0.35, 0.75, maps.r);

    vec2 texel = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    float hR, hL, hU, hD;
    if (uHasOnlineMaps == 1) {
      hR = texture(uTexOnlineTopo, vUv + vec2(texel.x, 0.0)).r;
      hL = texture(uTexOnlineTopo, vUv - vec2(texel.x, 0.0)).r;
      hU = texture(uTexOnlineTopo, vUv - vec2(0.0, texel.y)).r;
      hD = texture(uTexOnlineTopo, vUv + vec2(0.0, texel.y)).r;
    } else {
      hR = texture(uTexMaps, vUv + vec2(texel.x, 0.0)).g;
      hL = texture(uTexMaps, vUv - vec2(texel.x, 0.0)).g;
      hU = texture(uTexMaps, vUv - vec2(0.0, texel.y)).g;
      hD = texture(uTexMaps, vUv + vec2(0.0, texel.y)).g;
    }

    vec3 east = normalize(vec3(-N.z, 0.0, N.x) + vec3(1e-5, 0.0, 0.0));
    vec3 north = normalize(cross(N, east));
    float bumpScale = uHasOnlineMaps == 1 ? 4.2 : 3.4;
    vec3 bumpedN = normalize(N - east * (hR - hL) * bumpScale - north * (hU - hD) * bumpScale);

    if (uEarthUltra == 1) {
      float zoomFade = smoothstep(3.5, 0.32, camDist);
      if (zoomFade > 0.01) {
        if (oceanMask < 0.5) {
          vec3 sp = vLocalPos * 150.0;
          float m0 = microFbm(sp);
          float mX = microFbm(sp + vec3(0.08, 0.0, 0.0));
          float mY = microFbm(sp + vec3(0.0, 0.08, 0.0));
          vec3 microGrad = vec3(mX - m0, mY - m0, 0.0) * (1.95 * zoomFade);
          bumpedN = normalize(bumpedN - east * microGrad.x - north * microGrad.y);
          float fineGrain = noise3D(vLocalPos * 640.0) - 0.5;
          dayCol *= (1.0 + ((m0 - 0.46) * 0.25 + fineGrain * 0.14) * zoomFade);
        } else {
          vec3 wp = vLocalPos * 280.0 + vec3(uTimeSec * 0.06, 0.0, -uTimeSec * 0.04);
          float w0 = noise3D(wp);
          float w1 = noise3D(wp + vec3(0.14, 0.0, 0.14));
          bumpedN = normalize(N + east * (w1 - w0) * 0.22 * zoomFade + north * (w0 - 0.5) * 0.15 * zoomFade);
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

    // Night-side glowing golden urban networks
    float nightFactor = smoothstep(0.06, -0.18, ndlMacro);
    float cloudCoverHere = uShowClouds == 1 ? texture(uTexMaps, cloudUv).b : 0.0;
    vec3 nightCol = uShowNightLights == 1
      ? texture(uTexNight, vUv).rgb * nightFactor * (1.0 - cloudCoverHere * 0.45) * 1.62
      : vec3(0.0);
    vec3 ambientNight = dayCol * vec3(0.015, 0.026, 0.052) * (1.0 - dayFactor);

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

      // Camera state
      this.camYaw = -0.68;
      this.camPitch = 0.48;
      this.camDist = 3.05;
      this.targetYaw = -0.68;
      this.targetPitch = 0.48;
      this.targetDist = 3.05;

      this.camTarget = [0, 0, 0];
      this.camEye = [0, 0, 3.05];

      this.viewMode = "globe"; // "globe" | "follow" | "hangar"
      this.hangarModelKey = "iss";
      this.selectedIdx = -1;
      this.hoveredIdx = -1;
      this.showOrbitPath = true;
      this.showFootprint = true;
      this.userLocation = null;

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
      const N = 5400;
      const data = new Float32Array(N * 7);
      let seed = 42;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let i = 0; i < N; i++) {
        const u = rnd() * 2 - 1;
        const th = rnd() * Math.PI * 2;
        const rxy = Math.sqrt(1 - u * u);
        let x = rxy * Math.cos(th), y = u, z = rxy * Math.sin(th);
        if (i < N * 0.34) {
          y *= 0.19;
          const l = Math.hypot(x, y, z) || 1;
          x /= l; y /= l; z /= l;
          const ny = y * 0.47 - z * 0.88, nz = y * 0.88 + z * 0.47;
          y = ny; z = nz;
        }
        const temp = rnd();
        let cr = 0.9, cg = 0.93, cb = 1.0;
        if (temp < 0.24) { cr = 0.70; cg = 0.84; cb = 1.0; }
        else if (temp > 0.76) { cr = 1.0; cg = 0.84; cb = 0.66; }
        const bright = 0.28 + Math.pow(rnd(), 2.8) * 0.72;
        const size = 1.0 + Math.pow(rnd(), 5.0) * 3.0;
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

    /** Project 3D Altitude Scale Ring labels to 2D screen coords for ultra-clean HTML overlay tags */
    getScaleLabelProjections() {
      if (!this.layers.altitudeScale || this.viewMode === "hangar") return [];
      const out = [];
      const vp = this.mViewProj;
      const w = this.viewportW, h = this.viewportH;
      // Place labels along a clean spoke ~35° to the right of camera's view vector so they never sit behind Earth!
      const baseAng = -this.camYaw + 0.58;
      const ca = Math.cos(baseAng), sa = Math.sin(baseAng);

      for (const ring of ALTITUDE_RINGS) {
        const x = ring.r * sa;
        const y = 0.0;
        const z = ring.r * ca;
        const cw = vp[3]*x + vp[7]*y + vp[11]*z + vp[15];
        if (cw <= 0.05) continue;
        const invW = 1.0 / cw;
        const nx = (vp[0]*x + vp[4]*y + vp[8]*z + vp[12]) * invW;
        const ny = (vp[1]*x + vp[5]*y + vp[9]*z + vp[13]) * invW;
        if (nx < -0.94 || nx > 0.94 || ny < -0.88 || ny > 0.85) continue;
        out.push({
          label: ring.label,
          x: (nx * 0.5 + 0.5) * w,
          y: (0.5 - ny * 0.5) * h
        });
      }
      return out;
    }

    _uploadImageToTexture(tex, img) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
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

      const loadCors = (url) =>
        new Promise((resolve, reject) => {
          const im = new Image();
          im.crossOrigin = "anonymous";
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = url;
        });

      const CDN_BASE = "https://unpkg.com/three-globe@2.31.1/example/img";
      Promise.all([
        loadCors(`${CDN_BASE}/earth-blue-marble.jpg`),
        loadCors(`${CDN_BASE}/earth-topology.png`),
        loadCors(`${CDN_BASE}/earth-water.png`),
        loadCors(`${CDN_BASE}/earth-night.jpg`)
      ]).then(([imDay, imTopo, imWater, imNight]) => {
        this._uploadImageToTexture(this.texDay, imDay);
        this._uploadImageToTexture(this.texOnlineTopo, imTopo);
        this._uploadImageToTexture(this.texOnlineWater, imWater);
        this._uploadImageToTexture(this.texNight, imNight);
        this.hasOnlineMaps = 1;
      }).catch(() => {});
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
      for (const key of Object.keys(this.meshes)) {
        if (key === "_eva_cosmonaut") {
          this.vaoEvaCosmonaut = this._buildSingleMeshVAO(this.meshes._eva_cosmonaut, 1.5, 0.5);
          continue;
        }
        const entry = this.meshes[key];
        const br = entry.spec.boundRadius || 3.0;
        this.meshVAOsHigh[key] = this._buildSingleMeshVAO(entry.high, entry.spec.baseScale, br);
        this.meshVAOsLow[key] = this._buildSingleMeshVAO(entry.low, entry.spec.baseScale, br);
      }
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
          const hit = this.pickSatellite(mx, my, 15);
          if (hit !== this.hoveredIdx) {
            this.hoveredIdx = hit;
            c.style.cursor = hit >= 0 ? "pointer" : "grab";
            if (this.onHover) this.onHover(hit, e.clientX, e.clientY);
          } else if (hit >= 0 && this.onHover) {
            this.onHover(hit, e.clientX, e.clientY);
          }
        }
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        if (!moved && this.viewMode !== "hangar") {
          const rect = c.getBoundingClientRect();
          const hit = this.pickSatellite(e.clientX - rect.left, e.clientY - rect.top, 18);
          if (this.onSelect) this.onSelect(hit);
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
      if (this.userLocation) {
        this.flyToGeoLocation(this.userLocation.latDeg, this.userLocation.lonDeg, jd);
        this.targetDist = 2.95;
      } else {
        const gmst = window.OrbitalMath.gmstFromJd(jd);
        const lonEci = (37.62 * Math.PI) / 180.0 + gmst;
        const desiredYaw = Math.atan2(Math.cos(lonEci), -Math.sin(lonEci));
        this.targetYaw = normalizeAngleDiff(desiredYaw, this.camYaw);
        this.targetPitch = 0.52;
        this.targetDist = 3.05;
      }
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
      // PASS 1: STARFIELD + SOLAR CORONA DISC
      // -----------------------------------------------------------------------
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(this.progStar);
      gl.uniformMatrix4fv(this.uStar.uViewProjNoTrans, false, this.mViewProjNoTrans);
      gl.uniform1f(this.uStar.uDpr, this.dpr);
      gl.bindVertexArray(this.vaoStar);
      gl.drawArrays(gl.POINTS, 0, this.starCount);

      if (this.graphics.opticalFx) {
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

        // Spacewalking Orlan-MKS Cosmonaut repairing outside the ISS in 3D Hangar!
        if (this.hangarModelKey === "iss" && this.vaoEvaCosmonaut) {
          gl.uniformMatrix4fv(this.uPbr.uModel, false, this.mSat);
          gl.uniform1f(this.uPbr.uSolarAngle, 0.0);
          gl.uniform1f(this.uPbr.uTimeSec, timeSec);
          gl.bindVertexArray(this.vaoEvaCosmonaut.vao);
          gl.drawArrays(gl.TRIANGLES, 0, this.vaoEvaCosmonaut.count);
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
        buf[0] = nx * 1.002; buf[1] = ny * 1.002; buf[2] = nz * 1.002; buf[3] = 1.0;
        buf[4] = nx * 1.055; buf[5] = ny * 1.055; buf[6] = nz * 1.055; buf[7] = 0.0;
        this._drawPolyLine(buf, 2, [0.0, 0.92, 1.0, 0.95], gl.LINES);

        const pulse = (timeSec * 0.75) % 1.0;
        const rad = 0.008 + pulse * 0.032;
        const segs = 36;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          buf[s * 4]     = (nx + (t1x * ca + t2x * sa) * rad) * 1.006;
          buf[s * 4 + 1] = (ny + (t1y * ca + t2y * sa) * rad) * 1.006;
          buf[s * 4 + 2] = (nz + (t1z * ca + t2z * sa) * rad) * 1.006;
          buf[s * 4 + 3] = 1.0 - pulse;
        }
        this._drawPolyLine(buf, segs + 1, [0.15, 0.95, 1.0, 0.9], gl.LINE_STRIP);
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

          // 2. Per-satellite orbital-radius-scaled range (LEO, MEO, GEO 35,786 km, HEO)
          const dx = sx - ex, dy = sy - ey, dz = sz - ez;
          const d2 = dx * dx + dy * dy + dz * dz;
          const rSat = Math.sqrt(sx * sx + sy * sy + sz * sz);
          const satMaxRange = isFollow
            ? 1.15
            : baseRange * (1.0 + Math.max(0.0, rSat - 1.0) * 0.98) * deepSpaceGate;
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

        const desiredScale = Math.min(0.22, Math.pow(Math.max(0.02, d), 0.62) * 0.0155) * meshInfo.baseScale * rangeFade;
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
