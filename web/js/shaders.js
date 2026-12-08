/**
 * ORBITA — WebGL2 GLSL Shaders (#version 300 es) & Zero-GC 4x4 Matrix Math
 * Extracted cleanly from `webgl_engine.js` so graphics shaders and math live in one dedicated file.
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
    let len = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.sqrt(xx * xx + xy * xy + xz * xz);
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

  function buildSpacecraftMatrix(out, pos, vel, scale, offset = 0) {
    let yx = pos[0], yy = pos[1], yz = pos[2];
    let ly = Math.sqrt(yx * yx + yy * yy + yz * yz) || 1;
    yx /= ly; yy /= ly; yz /= ly;

    let xx = vel[0], xy = vel[1], xz = vel[2];
    const vd = xx * yx + xy * yy + xz * yz;
    xx -= vd * yx; xy -= vd * yy; xz -= vd * yz;
    let lx = Math.sqrt(xx * xx + xy * xy + xz * xz);
    if (lx < 1e-5) {
      xx = -yz; xy = 0; xz = yx;
      lx = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1;
    }
    xx /= lx; xy /= lx; xz /= lx;

    const zx = xy * yz - xz * yy;
    const zy = xz * yx - xx * yz;
    const zz = xx * yy - xy * yx;

    out[offset]      = xx * scale; out[offset + 1]  = xy * scale; out[offset + 2]  = xz * scale; out[offset + 3]  = 0;
    out[offset + 4]  = yx * scale; out[offset + 5]  = yy * scale; out[offset + 6]  = yz * scale; out[offset + 7]  = 0;
    out[offset + 8]  = zx * scale; out[offset + 9]  = zy * scale; out[offset + 10] = zz * scale; out[offset + 11] = 0;
    out[offset + 12] = pos[0];     out[offset + 13] = pos[1];     out[offset + 14] = pos[2];     out[offset + 15] = 1;
    return out;
  }

  function normalizeAngleDiff(target, current) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff;
  }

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

  // One-time startup Skybox Cubemap Baker (evaluates 200-hash Milky Way ONCE into 512x512x6 cubemap!)
  const SKYBOX_BAKE_VS = `#version 300 es
  uniform vec3 uFaceRight;
  uniform vec3 uFaceUp;
  uniform vec3 uFaceFwd;
  out vec3 vDir;
  void main() {
    vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
    vDir = uFaceFwd + uFaceRight * p.x + uFaceUp * p.y;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const SKYBOX_BAKE_FS = `#version 300 es
  precision highp float;
  in vec3 vDir;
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
    vec3 g;
    g.x =  0.8677 * d.x + 0.1981 * d.y - 0.4559 * d.z;
    g.y = -0.4971 * d.x + 0.3459 * d.y - 0.7959 * d.z;
    g.z =  0.0000 * d.x + 0.9171 * d.y + 0.3987 * d.z;

    float lat = abs(g.y);
    float bandWide = exp(-lat * lat * 9.0);
    float bandCore = exp(-lat * lat * 32.0);
    float bulgeMask = smoothstep(-0.25, 1.0, g.x) * exp(-lat * lat * 14.0);

    float cloudBig = fbm3(g * 3.2);
    float cloudFine = fbm3(g * 9.0 + vec3(2.4, -1.8, 4.1));
    float starDust = fbm3(g * 22.0 + vec3(-5.1, 3.7, 1.9));
    float riftNoise = fbm3(vec3(g.x * 4.8, g.y * 12.5, g.z * 4.8) + vec3(7.1, 0.4, -3.2));
    float dustRift = smoothstep(0.38, 0.70, riftNoise) * exp(-lat * lat * 75.0);

    vec3 col = vec3(0.010, 0.016, 0.034);
    col += vec3(0.008, 0.014, 0.030) * (0.35 + 0.65 * cloudBig);

    vec3 armCol = vec3(0.16, 0.22, 0.35);
    vec3 coreCol = vec3(0.36, 0.29, 0.21);
    float mwIntensity = (bandWide * (0.42 + 0.58 * cloudBig) + bandCore * (0.35 + 0.65 * cloudFine) * 0.72);
    mwIntensity *= (0.85 + 0.30 * starDust);
    mwIntensity *= (1.0 - dustRift * 0.74);
    col += mix(armCol, coreCol, bulgeMask * 0.65) * mwIntensity * 0.92;

    float nebMask = smoothstep(0.56, 0.84, fbm3(g * 4.4 + vec3(-4.2, 6.1, 2.3))) * bandWide;
    col += vec3(0.11, 0.055, 0.145) * nebMask * 0.52;
    fragColor = vec4(col, 1.0);
  }`;

  // Ultra-Fast Per-Frame Skybox Sampler (1 cubemap lookup + zodiacal sun glow, drawn with Early-Z LEQUAL!)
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
  uniform samplerCube uSkyCube;
  uniform vec3 uSunDir;
  out vec4 fragColor;
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = texture(uSkyCube, d).rgb;
    float sunAlign = max(0.0, dot(d, normalize(uSunDir)));
    col += vec3(0.045, 0.038, 0.028) * pow(sunAlign, 7.0);
    fragColor = vec4(col, 1.0);
  }`;

  // 3D Astronomical Moon Shader (NASA LRO 8K Albedo + LOLA Elevation Bump + Regolith Lommel-Seeliger Shading + Earthshine)
  const MOON_VS = `#version 300 es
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

  const MOON_FS = `#version 300 es
  precision highp float;
  in vec3 vLocalPos;
  in vec3 vWorldPos;
  in vec3 vWorldNorm;
  in vec2 vUv;

  uniform sampler2D uTexMoon;
  uniform sampler2D uTexMoonBump;
  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform vec3 uEarthDir;
  uniform int uHasMoonTex;
  uniform int uIsHero;
  uniform int uShowGraticule;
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

  void main() {
    vec3 N0 = normalize(vWorldNorm);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(uCamPos - vWorldPos);
    float ndlMacro = dot(N0, L);

    vec3 albedo;
    vec3 N = N0;

    if (uHasMoonTex == 1) {
      albedo = texture(uTexMoon, vUv).rgb;
      // Compute crisp LOLA + 8K micro-crater normal relief near terminator & sunlit side!
      if (uIsHero == 1 && ndlMacro > -0.14) {
        vec2 duvB = vec2(1.0 / 1440.0, 1.0 / 720.0);
        float hL = texture(uTexMoonBump, vUv - vec2(duvB.x, 0.0)).r;
        float hR = texture(uTexMoonBump, vUv + vec2(duvB.x, 0.0)).r;
        float hD = texture(uTexMoonBump, vUv + vec2(0.0, duvB.y)).r;
        float hU = texture(uTexMoonBump, vUv - vec2(0.0, duvB.y)).r;

        // Also blend fine 8K crater rim micro-relief from albedo luminance
        vec2 duvF = vec2(1.0 / 4096.0, 1.0 / 2048.0);
        float fL = dot(texture(uTexMoon, vUv - vec2(duvF.x, 0.0)).rgb, vec3(0.333));
        float fR = dot(texture(uTexMoon, vUv + vec2(duvF.x, 0.0)).rgb, vec3(0.333));
        float fD = dot(texture(uTexMoon, vUv + vec2(0.0, duvF.y)).rgb, vec3(0.333));
        float fU = dot(texture(uTexMoon, vUv - vec2(0.0, duvF.y)).rgb, vec3(0.333));

        float dX = (hL - hR) * 3.4 + (fL - fR) * 0.75;
        float dY = (hD - hU) * 3.4 + (fD - fU) * 0.75;

        vec3 upRef = abs(N0.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N0));
        vec3 B = cross(N0, T);
        N = normalize(N0 + T * dX + B * dY);
      }
    } else {
      vec3 ln = normalize(vLocalPos);
      float m = smoothstep(0.42, 0.62, vnoise3(ln * 3.2) * 0.6 + vnoise3(ln * 7.5) * 0.4);
      albedo = mix(vec3(0.76, 0.75, 0.72), vec3(0.34, 0.36, 0.39), m);
    }

    // Physically realistic Lunar dusty regolith (Lommel-Seeliger + subtle opposition surge, zero wet specular!)
    float ndl = max(0.0, dot(N, L));
    float ndv = max(0.08, dot(N, V));
    float termSoft = smoothstep(-0.045, 0.065, ndlMacro);
    float lommel = (ndl / (ndl + ndv * 0.72 + 0.001)) * 1.48;
    float oppSurge = 1.0 + 0.14 * pow(max(0.0, dot(V, L)), 6.0);
    float lit = termSoft * mix(ndl, lommel, 0.62) * oppSurge;

    // Cool pale-blue Earthshine illuminating the dark lunar side facing Earth!
    float earthSide = max(0.0, dot(N0, normalize(uEarthDir)));
    vec3 earthshine = albedo * vec3(0.048, 0.068, 0.112) * (0.35 + 0.65 * earthSide);
    vec3 col = albedo * lit * 1.28 + earthshine * (1.0 - termSoft * 0.78);

    // Optional selenographic lat/lon graticule when active in Layers
    if (uIsHero == 1 && uShowGraticule == 1) {
      float lonDeg = (vUv.x - 0.5) * 360.0;
      float latDeg = (0.5 - vUv.y) * 180.0;
      float gLon = smoothstep(0.32, 0.0, abs(fract((lonDeg + 180.0) / 30.0 + 0.5) - 0.5) * 30.0);
      float gLat = smoothstep(0.32, 0.0, abs(fract((latDeg + 90.0) / 30.0 + 0.5) - 0.5) * 30.0);
      float eqLine = smoothstep(0.45, 0.0, abs(latDeg));
      float grid = max(max(gLon, gLat) * 0.32, eqLine * 0.55);
      col = mix(col, vec3(0.55, 0.88, 1.0), grid * 0.42);
    }

    // Gentle exposure curve to prevent bright highlands (Tycho/Aristarchus) from clipping
    col = col / (1.0 + col * 0.18);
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

  float citySparkLayer(vec3 spherePos, float freq, float density, float sharpness) {
    vec3 p = spherePos * freq;
    vec3 cell = floor(p);
    vec3 fracP = fract(p);
    float rndExist = hash31(cell);
    float rndX = hash31(cell + vec3(19.1, 7.3, 3.7));
    float rndY = hash31(cell + vec3(5.9, 23.4, 11.2));
    float rndZ = hash31(cell + vec3(13.3, 2.7, 29.8));

    float activeMask = smoothstep(rndExist * 0.92, rndExist * 0.92 + 0.08, density);
    if (activeMask <= 0.001) return 0.0;

    vec3 center = vec3(0.18 + 0.64 * rndX, 0.18 + 0.64 * rndY, 0.18 + 0.64 * rndZ);
    float dist = length(fracP - center);
    float radius = mix(0.17, 0.33, density);
    float spark = smoothstep(radius, 0.0, dist);
    spark = pow(spark, sharpness) * (0.55 + 0.75 * rndZ);
    return spark * activeMask;
  }

  float extractCityDensity(vec3 rawNight, float ocean) {
    float warmSignal = max(0.0, rawNight.r - rawNight.b * 0.66);
    float coreSignal = max(0.0, dot(rawNight, vec3(0.46, 0.46, 0.08)) - 0.068);
    float d = clamp(max(warmSignal * 1.42, coreSignal * 1.15), 0.0, 1.0);
    d = smoothstep(0.022, 0.92, d) * (1.0 - smoothstep(0.42, 0.82, ocean));
    return d;
  }

  void main() {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    // Use uniform whole-planet camera altitude (not per-pixel distance) so detail LOD
    // layers in smoothly from ~50,000 km (7.85 R_E) down to ~2,900 km without any pop!
    float camAlt = max(0.0, length(uCamPos) - 1.0);
    float closeTexBlend = smoothstep(7.85, 0.45, camAlt);

    vec3 dayCol = uEarthUltra == 1
      ? sample8KSmooth(uTexDay, vUv, closeTexBlend)
      : textureLod(uTexDay, vUv, 2.0).rgb;
    vec3 maps = uEarthUltra == 1
      ? sample8KSmooth(uTexMaps, vUv, closeTexBlend * 0.75)
      : textureLod(uTexMaps, vUv, 1.0).rgb;

    float oceanMask = smoothstep(0.32, 0.72, maps.r);
    float landFactor = 1.0 - oceanMask;
    float ndlMacro = dot(N, L);

    vec3 east = normalize(vec3(-N.z, 0.0, N.x) + vec3(1e-5, 0.0, 0.0));
    vec3 north = normalize(cross(N, east));
    vec3 bumpedN = N;

    // Performance win: only sample 4K DEM & 8K land relief gradients on sunlit/twilight hemisphere!
    if (ndlMacro > -0.18) {
      vec2 texel4k = vec2(1.0 / 4096.0, 1.0 / 2048.0);
      float hR = texture(uTexMaps, vUv + vec2(texel4k.x, 0.0)).g;
      float hL = texture(uTexMaps, vUv - vec2(texel4k.x, 0.0)).g;
      float hU = texture(uTexMaps, vUv - vec2(0.0, texel4k.y)).g;
      float hD = texture(uTexMaps, vUv + vec2(0.0, texel4k.y)).g;
      float dHx = (hR - hL) * 4.2;
      float dHy = (hU - hD) * 4.2;

      // Skip 4 expensive 8K albedo fetches over open ocean & in 2K Classic mode!
      if (uEarthUltra == 1 && landFactor > 0.03) {
        vec2 texel8k = vec2(1.0 / 8192.0, 1.0 / 4096.0);
        float aR = dot(texture(uTexDay, vUv + vec2(texel8k.x, 0.0)).rgb, vec3(0.333));
        float aL = dot(texture(uTexDay, vUv - vec2(texel8k.x, 0.0)).rgb, vec3(0.333));
        float aU = dot(texture(uTexDay, vUv - vec2(0.0, texel8k.y)).rgb, vec3(0.333));
        float aD = dot(texture(uTexDay, vUv + vec2(0.0, texel8k.y)).rgb, vec3(0.333));
        dHx += (aR - aL) * 1.45 * landFactor;
        dHy += (aU - aD) * 1.45 * landFactor;
      }
      bumpedN = normalize(N - east * dHx - north * dHy);

      if (uEarthUltra == 1) {
        float zoomFade = pow(smoothstep(7.85, 0.45, camAlt), 1.35);
        if (zoomFade > 0.001) {
          if (oceanMask < 0.5) {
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
    }

    float ndlBump = max(0.0, dot(bumpedN, L));
    float ndv = max(0.001, dot(N, V));
    float dayFactor = smoothstep(-0.14, 0.18, ndlMacro);
    float twilight = exp(-pow((ndlMacro + 0.02) / 0.135, 2.0));

    vec2 sunTan = vec2(dot(L, east), -dot(L, north)) * 0.0034;
    vec2 shadowUv = vec2(fract(vUv.x - uCloudDrift - sunTan.x), clamp(vUv.y - sunTan.y, 0.0, 1.0));
    float cloudShadow = (uShowClouds == 1 && dayFactor > 0.005) ? texture(uTexMaps, shadowUv).b : 0.0;
    vec2 cloudUv = vec2(fract(vUv.x - uCloudDrift), vUv.y);
    float flatCloud = (uEarthUltra == 0 && uShowClouds == 1) ? texture(uTexMaps, cloudUv).b : 0.0;

    vec3 sunTint = mix(vec3(1.04, 1.01, 0.98), vec3(1.08, 0.58, 0.30), twilight * 0.78);
    vec3 litSurface = dayCol * sunTint * (0.03 + 1.22 * ndlBump) * (1.0 - 0.52 * cloudShadow * dayFactor);

    if (oceanMask > 0.05 && ndlMacro > -0.15) {
      vec3 H = normalize(L + V);
      float ndh = max(0.0, dot(bumpedN, H));
      float waterFresnel = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(bumpedN, V)), 5.0);
      float sunVis = (1.0 - cloudShadow * 0.82) * smoothstep(-0.05, 0.22, ndlMacro);
      float specCore = pow(ndh, 160.0) * 1.45;
      float specGlitter = pow(ndh, 28.0) * 0.34;
      vec3 sunGlintCol = mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.52, 0.24), twilight * 0.85);
      litSurface += sunGlintCol * (specCore + specGlitter) * oceanMask * sunVis;
      vec3 skyRefl = mix(vec3(0.14, 0.42, 0.86), vec3(0.95, 0.48, 0.24), twilight * 0.7) * dayFactor;
      litSurface = mix(litSurface, skyRefl * 0.65, waterFresnel * oceanMask * 0.55);
    }

    if (flatCloud > 0.005) {
      vec3 cloudTint = mix(vec3(1.0), vec3(1.0, 0.56, 0.32), twilight * 0.75);
      float cloudLit = 0.04 + 1.12 * smoothstep(-0.16, 0.26, ndlMacro);
      litSurface = mix(litSurface, cloudTint * cloudLit, flatCloud * 0.86);
    }

    float nightFactor = smoothstep(0.05, -0.16, ndlMacro);
    vec3 nightCol = vec3(0.0);
    if (uShowNightLights == 1 && nightFactor > 0.002 && oceanMask < 0.82) {
      float cloudCoverHere = uShowClouds == 1 ? texture(uTexMaps, cloudUv).b : 0.0;
      if (uEarthUltra == 0) {
        vec3 oldNight = textureLod(uTexNight, vUv, 2.0).rgb;
        float oldD = extractCityDensity(oldNight, oceanMask);
        nightCol = vec3(1.0, 0.72, 0.34) * pow(oldD, 1.25) * nightFactor * (1.0 - cloudCoverHere * 0.5) * 1.45;
      } else {
        vec3 rawNight = sample8KSmooth(uTexNight, vUv, closeTexBlend);
        float cityD = extractCityDensity(rawNight, oceanMask);
        if (cityD > 0.003) {
          vec2 texel8k = vec2(1.0 / 8192.0, 1.0 / 4096.0);
          float dE = extractCityDensity(texture(uTexNight, vUv + vec2(texel8k.x, 0.0)).rgb, oceanMask);
          float dW = extractCityDensity(texture(uTexNight, vUv - vec2(texel8k.x, 0.0)).rgb, oceanMask);
          float dN = extractCityDensity(texture(uTexNight, vUv - vec2(0.0, texel8k.y)).rgb, oceanMask);
          float dS = extractCityDensity(texture(uTexNight, vUv + vec2(0.0, texel8k.y)).rgb, oceanMask);
          float avgNb = 0.25 * (dE + dW + dN + dS);
          float filamentBoost = clamp((cityD - avgNb * 0.76) * 2.2, 0.0, 0.55);
          float effD = clamp(cityD + filamentBoost * 0.35, 0.0, 1.0);

          float zoomMid = smoothstep(7.85, 0.65, camAlt);
          float zoomClose = smoothstep(3.2, 0.30, camAlt);

          float spkTown    = citySparkLayer(vLocalPos, 1150.0, effD, 1.65);
          float spkGarland = citySparkLayer(vLocalPos, 2650.0, pow(effD, 0.82), 1.85);
          float spkStreet  = zoomClose > 0.01 ? citySparkLayer(vLocalPos, 5600.0, pow(effD, 0.75), 2.10) : 0.0;

          float webNoise = noise3D(vLocalPos * 920.0);
          float roadString = smoothstep(0.42, 0.68, webNoise);

          float macroWeb = pow(effD, 1.38) * (0.68 + 0.52 * roadString);
          float microGarlands = spkTown * 0.85 + spkGarland * (0.75 + 0.55 * zoomMid) + spkStreet * 1.15 * zoomClose;
          float coreBlaze = pow(cityD, 3.0) * 1.35;

          float pointMix = mix(0.42, 0.88, zoomMid);
          float crispLum = mix(macroWeb, microGarlands * (0.55 + 0.85 * effD) + coreBlaze, pointMix);

          vec3 colRural    = vec3(1.00, 0.46, 0.13);
          vec3 colSuburb   = vec3(1.00, 0.69, 0.27);
          vec3 colDowntown = vec3(1.00, 0.94, 0.78);
          float cMix1 = smoothstep(0.05, 0.48, effD);
          float cMix2 = smoothstep(0.55, 0.94, cityD + microGarlands * 0.22);
          vec3 lampColor = mix(mix(colRural, colSuburb, cMix1), colDowntown, cMix2);

          vec3 directLights = lampColor * crispLum * (1.0 - cloudCoverHere * 0.80) * 1.95;
          vec3 sodiumAtmoGlow = vec3(1.00, 0.58, 0.20) * pow(avgNb, 1.85) * (0.20 + cloudCoverHere * 0.65);

          nightCol = (directLights + sodiumAtmoGlow) * nightFactor;
        }
      }
    }
    vec3 ambientNight = dayCol * vec3(0.011, 0.020, 0.042) * (1.0 - dayFactor);

    float viewOpticalDepth = 1.0 / max(0.14, ndv);
    float fresnel = pow(1.0 - ndv, 3.0);
    float forwardSun = pow(max(0.0, dot(-V, L)), 6.0);
    vec3 rayleighCol = vec3(0.20, 0.56, 1.00);
    vec3 mieSunsetCol = vec3(1.00, 0.46, 0.18);
    vec3 atmoScatter = mix(rayleighCol, mieSunsetCol, clamp(twilight * 0.75 + forwardSun * 0.55, 0.0, 1.0));
    float atmoIntensity = (smoothstep(-0.34, 0.38, ndlMacro) * 0.92 + 0.06) * (uOpticalFx == 1 ? 1.0 : 0.60);
    vec3 aerialHaze = atmoScatter * (fresnel * 0.85 + 0.035 * viewOpticalDepth * dayFactor) * atmoIntensity;

    vec3 finalCol = litSurface + nightCol + ambientNight + aerialHaze;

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

    float camAlt = max(0.0, length(uCamPos) - 1.0);
    float zoomDetail = pow(smoothstep(7.85, 0.45, camAlt), 1.35);
    float density = baseCloud;
    if (zoomDetail > 0.001) {
      vec3 cp = vLocalPos * 95.0 + vec3(uCloudDrift * 40.0, 0.0, 0.0);
      float puff = 0.62 * noise3D(cp) + 0.38 * noise3D(cp * 2.7);
      density = clamp(baseCloud * mix(1.0, 0.69 + 0.62 * puff, zoomDetail), 0.0, 1.0);
    }
    if (density < 0.02) discard;

    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    float ndl = dot(N, L);
    float twilight = exp(-pow((ndl + 0.03) / 0.15, 2.0));
    float silverLining = pow(max(0.0, dot(-V, L)), 5.0) * (1.0 - density) * 0.55;
    float lit = (0.04 + 1.12 * smoothstep(-0.18, 0.28, ndl) + silverLining) * (0.82 + 0.24 * density);

    vec3 tint = mix(vec3(0.98, 0.99, 1.0), vec3(1.0, 0.54, 0.28), twilight * 0.82);
    float alpha = density * 0.88;
    fragColor = vec4(tint * lit, alpha);
  }`;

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
    float b = dot(uCamPos, rayDir);
    vec3 closest = uCamPos - rayDir * b;
    float h = length(closest);
    if (h > 1.062) discard;

    float normH = clamp((h - 0.992) / (1.062 - 0.992), 0.0, 1.0);
    float density = exp(-normH * 5.2) * (1.0 - normH);

    vec3 N = normalize(vPos);
    float sunDot = dot(N, L);
    float sunVis = smoothstep(-0.36, 0.40, sunDot);
    float twilight = exp(-pow((sunDot + 0.04) / 0.20, 2.0));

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
      float pulse = 0.5 + 0.5 * sin(uTimeSec * 2.0);
      sz = max(sz * 1.55, 10.2 + pulse * 4.2);
      vHighlight = 3.0 + pulse;
      vColor = mix(vec3(1.0, 0.90, 0.48), vec3(1.0, 0.99, 0.92), 0.45 + 0.35 * pulse);
    }
    gl_Position = uViewProj * vec4(aPos, 1.0);
    if (gl_Position.w <= 0.02 || dist < 0.012) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    sz *= smoothstep(0.012, 0.045, dist);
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
  // AAA PBR SPACECRAFT SHADER (Supports Hardware Instancing, 3-Tier Quality, Local Solar Pivots & .glb Textures!)
  // ===========================================================================
  const PBR_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNorm;
  layout(location=2) in vec3 aBaseColor;
  layout(location=3) in vec4 aMatTag; // x=metallic, y=roughness, z=emissive, w=partTag
  layout(location=4) in vec3 aUvKind; // x=u, y=v, z=matKind

  // Per-instance attributes (active when uUseInstancing == 1, divisor = 1)
  layout(location=5) in vec4 aInstCol0;
  layout(location=6) in vec4 aInstCol1;
  layout(location=7) in vec4 aInstCol2;
  layout(location=8) in vec4 aInstCol3;
  layout(location=9) in vec2 aInstPhase; // x=solarAngle, y=timeOffset

  uniform mat4 uViewProj;
  uniform mat4 uModel;
  uniform int uUseInstancing;
  uniform float uSolarAngle;
  uniform vec2 uSolarPivot;
  uniform float uTimeSec;
  uniform float uOverridePartId;

  out vec3 vLocalPos;
  out vec3 vWorldPos;
  out vec3 vWorldNorm;
  out vec3 vAlbedo;
  out vec3 vMatProps;
  out vec3 vUvKind;
  flat out float vPartId;

  void main() {
    vec3 lp = aPos;
    vec3 ln = aNorm;
    float rawTag = aMatTag.w;
    float tag = mod(rawTag, 8.0);
    float partId = uOverridePartId > 0.5 ? uOverridePartId : floor(rawTag / 8.0 + 0.01);
    float em = aMatTag.z;
    float solAng = uUseInstancing == 1 ? aInstPhase.x : uSolarAngle;
    float tSec = uUseInstancing == 1 ? (uTimeSec + aInstPhase.y) : uTimeSec;

    if (tag > 0.5 && tag < 1.5) {
      // Rotate solar wing cleanly around its real local hinge (uSolarPivot) so Blender edits never detach!
      float c = cos(solAng), s = sin(solAng);
      vec2 rel = lp.xy - uSolarPivot;
      lp.xy = uSolarPivot + vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
      ln.xy = vec2(ln.x * c - ln.y * s, ln.x * s + ln.y * c);
    } else if (tag > 1.5 && tag < 2.5) {
      float pulse = 0.88 + 0.18 * sin(tSec * 14.0) + 0.07 * cos(tSec * 23.0);
      em *= pulse;
    } else if (tag > 2.5 && tag < 3.5) {
      float phase = fract(tSec * 0.95 + lp.z * 0.5 + lp.x * 1.7);
      float blink = smoothstep(0.18, 0.02, phase);
      em *= (0.06 + 1.55 * blink);
    }

    mat4 M = uUseInstancing == 1 ? mat4(aInstCol0, aInstCol1, aInstCol2, aInstCol3) : uModel;
    vLocalPos = lp;
    vec4 wp = M * vec4(lp, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize(mat3(M) * ln);
    vAlbedo = aBaseColor;
    vMatProps = vec3(aMatTag.x, aMatTag.y, em);
    vUvKind = aUvKind;
    vPartId = partId;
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
  flat in float vPartId;

  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform int uIsHangar;
  uniform int uPbrQuality;   // 0 = Normal (fast), 1 = High (full IBL), 2 = Maximum (micro-detail)
  uniform int uHasAlbedoTex; // 1 when custom Blender/NASA .glb embeds a baseColorTexture
  uniform sampler2D uTexAlbedo;
  uniform float uHoverPartId;
  uniform float uSelectedPartId;
  uniform float uTimeSec;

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

  vec3 sampleOrbitalIBL(vec3 R, float roughness, vec3 L, vec3 nadirDir) {
    float gloss = 1.0 - roughness;
    float earthDot = dot(R, nadirDir);
    float earthMask = smoothstep(-0.14 - roughness * 0.32, 0.28 + roughness * 0.22, earthDot);
    float cloudSwirl = 0.5 + 0.5 * sin(R.x * 9.0 + sin(R.z * 7.0)) * cos(R.y * 8.0);
    vec3 earthOcean = vec3(0.08, 0.40, 0.92);
    vec3 earthClouds = vec3(0.92, 0.96, 1.00);
    float earthSunlit = uIsHangar == 1 ? 0.95 : smoothstep(-0.35, 0.35, dot(-nadirDir, L));
    vec3 earthRefl = mix(earthOcean, earthClouds, cloudSwirl * 0.62 * gloss + 0.18) * (0.16 + 1.25 * earthSunlit);

    float horizonRibbon = exp(-pow(earthDot / (0.14 + roughness * 0.28), 2.0));
    vec3 spaceEnv = vec3(0.03, 0.05, 0.10) + vec3(0.38, 0.62, 0.95) * horizonRibbon * 0.72;
    if (uIsHangar == 1) {
      float keyBox = pow(max(0.0, dot(R, normalize(vec3(0.35, 0.86, 0.36)))), mix(14.0, 2.0, roughness));
      float rimBox = pow(max(0.0, dot(R, normalize(vec3(-0.72, 0.28, 0.62)))), mix(10.0, 2.0, roughness));
      spaceEnv += vec3(0.85, 0.90, 0.98) * keyBox * 0.95 + vec3(0.36, 0.72, 1.00) * rimBox * 0.75;
    }

    float sunRefl = pow(max(0.0, dot(R, L)), mix(135.0, 6.0, roughness)) * (0.30 + 2.0 * gloss);
    return mix(spaceEnv, earthRefl, earthMask * 0.84) + vec3(1.0, 0.96, 0.88) * sunRefl * earthSunlit;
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

    if (uHasAlbedoTex == 1) {
      albedo *= texture(uTexAlbedo, uv).rgb;
    }

    // Procedural aerospace micro-detail (skipped on Normal quality uPbrQuality == 0 for max GPU FPS!)
    if (uPbrQuality >= 1 && uHasAlbedoTex == 0 && kind > 0.5) {
      float sgnZ = N.z >= 0.0 ? 1.0 : -1.0;
      float aBasis = -1.0 / (sgnZ + N.z);
      float bBasis = N.x * N.y * aBasis;
      vec3 T = vec3(1.0 + sgnZ * N.x * N.x * aBasis, sgnZ * bBasis, -sgnZ * N.x);
      vec3 B = vec3(bBasis, sgnZ + N.y * N.y * aBasis, -N.y);

      if (kind < 1.5) {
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
          } else if (uPbrQuality >= 2 && fract(f.y * 12.0) < 0.09) {
            albedo = mix(albedo, vec3(0.64, 0.72, 0.82), 0.48);
          }
        }
      } else if (kind < 2.5) {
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
      } else if (kind < 3.5) {
        vec2 tile = uv * vec2(4.0, 6.0);
        vec2 tid = floor(tile);
        vec2 tf = fract(tile);
        float plateVar = (hash21(tid) - 0.5) * 0.09;
        float brush = uPbrQuality >= 2 ? sin(uv.y * 190.0 + uv.x * 12.0) * 0.035 : 0.0;
        albedo = clamp(albedo * (1.0 + plateVar + brush), 0.0, 1.0);
        float seamX = smoothstep(0.065, 0.015, min(tf.x, 1.0 - tf.x));
        float seamY = smoothstep(0.075, 0.018, min(tf.y, 1.0 - tf.y));
        float seam = max(seamX, seamY);
        float bevelX = (tf.x < 0.06 ? -1.0 : (tf.x > 0.94 ? 1.0 : 0.0));
        float bevelY = (tf.y < 0.07 ? -1.0 : (tf.y > 0.93 ? 1.0 : 0.0));
        N = normalize(N + T * (bevelX * 0.24 + brush * 1.4) + B * (bevelY * 0.24));
        if (seam > 0.45) {
          albedo *= (1.0 - 0.36 * seam);
          roughness = clamp(roughness + 0.22 * seam, 0.1, 0.8);
        } else if (uPbrQuality >= 2) {
          vec2 rv = abs(tf - 0.5);
          if (rv.x > 0.36 && rv.y > 0.35 && length(rv - vec2(0.40, 0.39)) < 0.032) {
            albedo *= 1.12;
            N = normalize(N + T * 0.18 + B * 0.18);
          }
        }
      } else if (kind < 4.5) {
        float slat = fract(uv.y * 16.0);
        float rib = fract(uv.x * 4.0);
        if (rib < 0.045) {
          albedo *= 0.74; metallic = 0.90; roughness = 0.18;
        } else {
          albedo *= (0.86 + 0.20 * slat);
          N = normalize(N + B * (slat - 0.5) * 0.26);
        }
      } else if (kind < 5.5) {
        vec2 g = fract(uv * 10.0);
        if (g.x < 0.13 || g.y < 0.13) {
          albedo *= 0.52;
        } else if (length(g - 0.55) < 0.22) {
          albedo = mix(albedo, vec3(0.90, 0.74, 0.36), 0.38);
          metallic = 0.85;
        }
      } else if (kind < 6.5) {
        vec2 w = floor(fract(uv * 18.0) * 2.0);
        float chk = mod(w.x + w.y, 2.0);
        albedo *= (0.80 + 0.38 * chk);
      } else if (kind < 7.5) {
        vec2 g = fract(uv * vec2(16.0, 7.0));
        if (g.x < 0.085 || g.y < 0.075) {
          albedo = vec3(0.98, 0.76, 0.24); metallic = 0.94; roughness = 0.16;
        } else {
          albedo = mix(vAlbedo, vec3(0.26, 0.18, 0.10), 0.28);
          N = normalize(N + T * (g.x - 0.5) * 0.10);
        }
      }
    }

    roughness = clamp(roughness, 0.05, 1.0);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(V + L);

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

    float ao = 0.78 + 0.22 * clamp(length(vLocalPos) * 0.85, 0.0, 1.0);
    vec3 F0 = mix(vec3(0.04), albedo, metallic);
    float ndv = max(dot(N, V), 0.001);
    float ndl = max(dot(N, L), 0.0);

    vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
    float D = distGGX(N, H, roughness);
    float k = (roughness + 1.0) * (roughness + 1.0) / 8.0;
    float G = (ndv / (ndv * (1.0 - k) + k)) * (ndl / (ndl * (1.0 - k) + k));
    vec3 specular = (D * G * F) / max(4.0 * ndv * ndl, 0.001);
    vec3 kD = (vec3(1.0) - F) * (1.0 - metallic);
    vec3 direct = (kD * albedo / PI + specular) * sunLightColor * ndl;

    vec3 nadirDir = uIsHangar == 1 ? normalize(vec3(-0.45, -0.35, -0.82)) : normalize(-vWorldPos);
    float earthFill = max(0.0, dot(N, nadirDir));
    vec3 diffuseEnv = albedo * (1.0 - metallic) * (0.14 + vec3(0.24, 0.56, 0.98) * earthFill * 0.55);

    vec3 iblSpec;
    if (uPbrQuality >= 1) {
      vec3 R = reflect(-V, N);
      vec3 F_ibl = F0 + (max(vec3(1.0 - roughness), F0) - F0) * pow(1.0 - ndv, 5.0);
      iblSpec = sampleOrbitalIBL(R, roughness, L, nadirDir) * F_ibl;
    } else {
      iblSpec = F0 * (0.28 + 0.55 * earthFill) * (1.0 - roughness * 0.65);
    }

    vec3 color = direct + (diffuseEnv + iblSpec) * ao + albedo * emissive * 1.65;
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(max(color, vec3(0.0)), vec3(1.0 / 2.15));

    // Keep PBR materials 100% authentic on hover/selection — crisp contour outline is rendered in screen space!
    if (uIsHangar == 1 && uSelectedPartId > 0.5) {
      bool isSel = abs(vPartId - uSelectedPartId) < 0.25;
      bool isHov = (uHoverPartId > 0.5 && abs(vPartId - uHoverPartId) < 0.25);
      if (!isSel && !isHov) {
        color *= 0.82;
      }
    }

    float alpha = emissive > 1.8 ? 0.78 : 1.0;
    // matKind == 8: True transparent optical glass (Cupola 7-window observation dome, portholes)
    if (abs(kind - 8.0) < 0.35) {
      float fresGlass = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.5);
      float specGlint = pow(max(dot(N, H), 0.0), 96.0);
      vec3 glassCol = mix(vec3(0.08, 0.24, 0.38), vec3(0.76, 0.93, 1.0), fresGlass) + vec3(1.0) * specGlint * 1.4;
      color = glassCol;
      alpha = clamp(0.24 + fresGlass * 0.56 + specGlint * 0.45, 0.22, 0.90);
    }
    fragColor = vec4(color, alpha);
  }`;

  // Offscreen WebGL2 pixel-exact part ID picking shader for 3D Hangar Anatomy Explorer
  const PICK_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=3) in vec4 aMatTag;

  uniform mat4 uViewProj;
  uniform mat4 uModel;
  uniform float uSolarAngle;
  uniform vec2 uSolarPivot;
  uniform float uOverridePartId;

  flat out float vPartId;

  void main() {
    vec3 lp = aPos;
    float rawTag = aMatTag.w;
    float tag = mod(rawTag, 8.0);
    float partId = uOverridePartId > 0.5 ? uOverridePartId : floor(rawTag / 8.0 + 0.01);
    if (tag > 0.5 && tag < 1.5) {
      float c = cos(uSolarAngle), s = sin(uSolarAngle);
      vec2 rel = lp.xy - uSolarPivot;
      lp.xy = uSolarPivot + vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
    }
    vPartId = partId;
    gl_Position = uViewProj * (uModel * vec4(lp, 1.0));
  }`;

  const PICK_FS = `#version 300 es
  precision highp float;
  flat in float vPartId;
  out vec4 fragColor;
  void main() {
    float pid = clamp(floor(vPartId + 0.5), 0.0, 255.0) / 255.0;
    fragColor = vec4(pid, 0.0, 0.0, 1.0);
  }`;

  // Crisp 2D screen-space silhouette contour outline pass for 3D Hangar (0 interior fill!)
  const OUTLINE_VS = `#version 300 es
  precision highp float;
  out vec2 vUv;
  void main() {
    vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
    vUv = pos * 0.5 + 0.5;
    gl_Position = vec4(pos, 0.0, 1.0);
  }`;

  const OUTLINE_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uPickTex;
  uniform vec2 uTexelSize;
  uniform float uHoverPartId;
  uniform float uSelectedPartId;
  uniform float uTimeSec;
  out vec4 fragColor;

  float sampleId(vec2 uv) {
    return floor(texture(uPickTex, clamp(uv, vec2(0.0), vec2(1.0))).r * 255.0 + 0.5);
  }

  float matchAt(vec2 dir, float radius, float targetId) {
    float n = sampleId(vUv + dir * uTexelSize * radius);
    return (abs(n - targetId) < 0.25) ? 1.0 : 0.0;
  }

  vec2 evalContour(float targetId, float cId) {
    if (targetId < 0.5) return vec2(0.0);
    bool inside = abs(cId - targetId) < 0.25;

    float coreHit = 0.0;
    float haloHit = 0.0;
    if (!inside) {
      float r1 = 1.45;
      float r2 = 3.10;
      float d = 0.70710678;

      coreHit = max(coreHit, matchAt(vec2( 1.0,  0.0), r1, targetId));
      coreHit = max(coreHit, matchAt(vec2(-1.0,  0.0), r1, targetId));
      coreHit = max(coreHit, matchAt(vec2( 0.0,  1.0), r1, targetId));
      coreHit = max(coreHit, matchAt(vec2( 0.0, -1.0), r1, targetId));
      coreHit = max(coreHit, matchAt(vec2(  d,    d),  r1, targetId));
      coreHit = max(coreHit, matchAt(vec2( -d,    d),  r1, targetId));
      coreHit = max(coreHit, matchAt(vec2(  d,   -d),  r1, targetId));
      coreHit = max(coreHit, matchAt(vec2( -d,   -d),  r1, targetId));

      haloHit += matchAt(vec2( 1.0,  0.0), r2, targetId);
      haloHit += matchAt(vec2(-1.0,  0.0), r2, targetId);
      haloHit += matchAt(vec2( 0.0,  1.0), r2, targetId);
      haloHit += matchAt(vec2( 0.0, -1.0), r2, targetId);
      haloHit += matchAt(vec2(  d,    d),  r2, targetId);
      haloHit += matchAt(vec2( -d,    d),  r2, targetId);
      haloHit += matchAt(vec2(  d,   -d),  r2, targetId);
      haloHit += matchAt(vec2( -d,   -d),  r2, targetId);
      haloHit *= 0.14;
    } else {
      // Razor-thin 1px inner border so recessed parts inside a hull still get a crisp closed contour
      float r0 = 1.05;
      if (matchAt(vec2( 1.0,  0.0), r0, targetId) < 0.5 ||
          matchAt(vec2(-1.0,  0.0), r0, targetId) < 0.5 ||
          matchAt(vec2( 0.0,  1.0), r0, targetId) < 0.5 ||
          matchAt(vec2( 0.0, -1.0), r0, targetId) < 0.5) {
        coreHit = 0.78;
      }
    }
    return vec2(coreHit, clamp(haloHit, 0.0, 0.55));
  }

  void main() {
    float cId = sampleId(vUv);
    vec2 sel = evalContour(uSelectedPartId, cId);
    vec2 hov = evalContour(uHoverPartId, cId);

    vec3 outCol = vec3(0.0);
    float outA = 0.0;

    if (sel.x > 0.01 || sel.y > 0.01) {
      float pulse = 0.88 + 0.12 * sin(uTimeSec * 3.2);
      vec3 gold = vec3(1.0, 0.80, 0.24);
      float a = clamp(sel.x * 0.96 * pulse + sel.y * 0.60 * pulse, 0.0, 0.98);
      outCol = mix(gold * 0.9, vec3(1.0, 0.94, 0.68), sel.x);
      outA = a;
    }
    if (hov.x > 0.01 || hov.y > 0.01) {
      vec3 cyan = vec3(0.22, 0.92, 1.0);
      float a = clamp(hov.x * 0.98 + hov.y * 0.65, 0.0, 0.98);
      vec3 c = mix(cyan, vec3(0.84, 0.99, 1.0), hov.x * 0.65);
      outCol = mix(outCol, c, clamp(a * 1.15, 0.0, 1.0));
      outA = max(outA, a);
    }

    if (outA < 0.01) discard;
    fragColor = vec4(outCol, outA);
  }`;

  const TRAIL_VS = `#version 300 es
  layout(location=0) in vec2 aSeg;      // x = t along wake (0=head..1=tail), y = side (-1..+1)
  layout(location=1) in vec3 aSatPos;   // per-instance world position (body radii)
  layout(location=2) in vec3 aSatVel;   // per-instance unit velocity direction
  layout(location=3) in vec3 aSatCol;   // per-instance group color
  layout(location=4) in float aSatVis;  // per-instance visibility mask
  layout(location=5) in float aSatSize; // per-instance visual spacecraft size factor (~0.68..1.60)

  uniform mat4 uViewProj;
  uniform vec3 uCamPos;
  uniform vec3 uSunDir;
  uniform int uSelectedIdx;
  uniform int uIssIdx;
  uniform float uTimeSec;
  uniform float uDpr;

  out vec2 vUv;
  out vec3 vColor;
  out float vAlpha;
  out float vSeed;

  void main() {
    int idx = gl_InstanceID;
    bool isSel = (idx == uSelectedIdx);
    bool isIss = (idx == uIssIdx);

    if (aSatVis < 0.5 && !isSel) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }

    float velLen = length(aSatVel);
    if (velLen < 0.01) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    vec3 vDir = aSatVel / velLen;

    // Fast planet occlusion cull (hide trails behind Earth/Moon)
    vec3 toSat = aSatPos - uCamPos;
    float camDist = length(toSat);
    // Match Pass 5 camera-frustum & near-plane culling so trail + dot + 3D model disappear together!
    vec4 headClip = uViewProj * vec4(aSatPos, 1.0);
    if (headClip.w <= 0.02 || camDist < 0.012) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    vec2 headNdc = headClip.xy / headClip.w;
    if (abs(headNdc.x) > 1.16 || abs(headNdc.y) > 1.16) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float segLenSq = max(1e-6, dot(toSat, toSat));
    float tHit = clamp(-dot(uCamPos, toSat) / segLenSq, 0.0, 1.0);
    vec3 closest = uCamPos + toSat * tHit;
    if (tHit > 0.0 && tHit < 1.0 && dot(closest, closest) < 0.985 && dot(uCamPos, uCamPos) > 1.02) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }

    float r = max(1.0, length(aSatPos));
    vec3 radDir = aSatPos / r;

    // Non-linear zoom adaptation curve driven purely by 3D camera-to-satellite distance (camDist)
    // so LEO, MEO, GEO, HEO & Lunar spacecraft all behave consistently:
    //   - Very close-up (camDist < 0.25): rich, clearly visible wake matching 3D spacecraft scale
    //   - Mid-range (5,500–9,000 km alt, camDist ~0.85..2.0): gently bowed so tails stay sleek yet clearly visible
    //   - Far overview (camDist 8..20): delicate airy direction cues
    float closeBoost = pow(1.0 - smoothstep(0.12, 2.15, camDist), 1.9);
    float farFactor  = smoothstep(2.6, 10.0, camDist);

    // Dot-mode baseline (positive aSatSize = model class factor) vs 3D-model mode (negative aSatSize = -actual 3D worldRadius!)
    bool is3DModel = (aSatSize < 0.0);
    float satSz = is3DModel ? 1.0 : clamp(aSatSize, 0.55, 1.85);
    float sizeLenMult = mix(1.0, satSz, 0.72);
    float sizeWidthMult = mix(1.0, satSz, 0.55);

    // Distance-based wake length for dot-mode satellites
    float baseLen = 0.0175 * pow(max(0.05, camDist), 0.75) + 0.019 * closeBoost;
    float closeClamp = mix(0.46, 1.0, smoothstep(0.03, 0.55, camDist));
    float dotTrailLen = baseLen * closeClamp * sizeLenMult * (isSel ? 1.55 : (isIss ? 1.38 : 1.0));

    float trailLen = dotTrailLen;
    if (is3DModel) {
      float worldR = -aSatSize;
      // Exact 1:1 coupling to rendered 3D model radius (incl. anti-collision!):
      // Always extends ~3.5x past the spacecraft tail so large models (GEO, Jilin, Qianfan, OneWeb) never swallow their own trail,
      // while anti-collision-shrunk satellites shrink their trails proportionally!
      float modelLen = worldR * 4.4 * (isSel ? 1.45 : (isIss ? 1.25 : 1.0));
      trailLen = max(modelLen, dotTrailLen * 0.70);
    }

    // Curved orbital arc behind the spacecraft (2nd-order circular/Keplerian tangent+curvature)
    float t = aSeg.x;
    float side = aSeg.y;
    float arcDist = t * trailLen;
    float curvDrop = 0.5 * (arcDist * arcDist) / r;
    vec3 centerPos = aSatPos - vDir * arcDist - radDir * curvDrop;

    // Camera-facing ribbon cross vector with sub-linear power curve for width:
    // thicker & richer up close, razor-fine & unobtrusive when viewing the whole planet!
    vec3 viewDir = normalize(uCamPos - centerPos);
    vec3 sideVec = cross(vDir, viewDir);
    float sideLen = length(sideVec);
    sideVec = sideLen > 1e-4 ? (sideVec / sideLen) : radDir;

    float wPow = pow(max(0.04, camDist), 0.46);
    float dotHalfW = wPow * (isSel ? 0.0042 : (isIss ? 0.0036 : 0.00205));
    dotHalfW *= mix(0.74, 1.45, closeBoost) * sizeWidthMult;
    dotHalfW = clamp(dotHalfW, 0.00075, 0.018);

    float baseHalfW = dotHalfW;
    if (is3DModel) {
      float worldR = -aSatSize;
      float modelHalfW = clamp(worldR * (isSel ? 0.34 : (isIss ? 0.30 : 0.24)), 0.00085, 0.036);
      baseHalfW = max(modelHalfW, dotHalfW * 0.65);
    }
    float plumeSpread = mix(0.55, 1.52, pow(t, 0.70));
    vec3 worldPos = centerPos + sideVec * (side * baseHalfW * plumeSpread);

    // Subtle sunlit vs Earth-shadow modulation for realism
    float sunProj = dot(aSatPos, uSunDir);
    float lit = 1.0;
    if (sunProj < 0.0) {
      vec3 perp = aSatPos - uSunDir * sunProj;
      lit = smoothstep(0.97, 1.03, length(perp));
    }

    // Lift darker group colors slightly toward luminous cyan-white so blue/violet trails (Qianfan, Jilin, GEO) read as clearly as white Starlink
    vec3 baseCol = isSel ? vec3(1.0, 0.94, 0.62) : (isIss ? vec3(1.0, 0.88, 0.42) : mix(aSatCol, vec3(0.86, 0.95, 1.0), 0.44));
    vColor = mix(baseCol * vec3(0.56, 0.72, 0.96), baseCol * vec3(1.08, 1.04, 1.0), lit);

    // Vivid, balanced opacity: dot-mode stays airy at Earth overview, while 3D-mode satellites ALWAYS keep a crisp visible wake!
    float regularAlpha = is3DModel
      ? mix(0.42, 0.62, pow(closeBoost, 0.85))
      : (mix(0.18, 0.56, pow(closeBoost, 0.85)) * mix(1.0, 0.82, farFactor));
    float heroAlpha = mix(isSel ? 0.54 : 0.44, isSel ? 0.80 : 0.70, closeBoost);
    float litAlpha = mix(0.56, 1.0, lit);
    float nearCamFade = smoothstep(0.012, 0.055, camDist);
    vAlpha = clamp(((isSel || isIss) ? heroAlpha : regularAlpha) * litAlpha * nearCamFade, 0.0, 0.88);
    vUv = aSeg;
    vSeed = fract(float(idx) * 0.6180339) * 6.283185;
    gl_Position = uViewProj * vec4(worldPos, 1.0);
  }`;

  const TRAIL_FS = `#version 300 es
  precision mediump float;
  in vec2 vUv;
  in vec3 vColor;
  in float vAlpha;
  in float vSeed;
  uniform float uTimeSec;
  out vec4 fragColor;

  void main() {
    if (vAlpha <= 0.002) discard;
    float t = vUv.x;
    float s = vUv.y;

    // Soft Gaussian core + airy outer wisp (feels like a subtle luminous contrail/ion wake, not a flat bar)
    float core = exp(-s * s * 9.0);
    float wisp = exp(-s * s * 2.2) * 0.38 * (0.45 + 0.55 * t);

    // Gentle start just behind the satellite body + smooth exponential dissipation toward the tail
    float headFade = smoothstep(0.0, 0.085, t);
    float tailFade = pow(max(0.0, 1.0 - t), 1.80);

    // Subtle flowing micro-turbulence / vapor shimmer along the wake
    float wave = 0.82 + 0.18 * sin(t * 20.0 - uTimeSec * 4.0 + vSeed) * cos(s * 2.2 + t * 8.0);
    float profile = (core + wisp) * headFade * tailFade * wave;

    float a = profile * vAlpha;
    if (a < 0.004) discard;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), core * (1.0 - t) * 0.38);
    fragColor = vec4(col, a);
  }`;

  window.OrbitaShaders = {
    math: {
      mat4Identity,
      mat4Perspective,
      mat4LookAt,
      mat4Multiply,
      mat4RotateY,
      buildSpacecraftMatrix,
      normalizeAngleDiff
    },
    glsl: {
      STAR_VS, STAR_FS,
      SKYBOX_BAKE_VS, SKYBOX_BAKE_FS,
      SKYBOX_VS, SKYBOX_FS,
      MOON_VS, MOON_FS,
      EARTH_VS, EARTH_FS,
      CLOUD_VS, CLOUD_FS,
      ATMO_VS, ATMO_FS,
      SWARM_VS, SWARM_FS,
      TRAIL_VS, TRAIL_FS,
      LINE_VS, LINE_FS,
      PBR_VS, PBR_FS,
      PICK_VS, PICK_FS,
      OUTLINE_VS, OUTLINE_FS
    }
  };
})();
