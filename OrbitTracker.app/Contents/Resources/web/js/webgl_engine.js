/**
 * ORBITA — AAA WebGL2 3D Orbital Renderer Engine (v4 — Modular, Instanced & Baked Cubemap)
 * Consumes `window.OrbitaShaders` (`web/js/shaders.js`) and supports live `.glb` hot-swap
 * via `window.OrbitaGlbLoader` (`web/js/glb_loader.js`).
 */
(function () {
  "use strict";

  const M = window.OrbitaShaders.math;
  const G = window.OrbitaShaders.glsl;
  const {
    mat4Identity, mat4Perspective, mat4LookAt, mat4Multiply,
    mat4RotateY, buildSpacecraftMatrix, normalizeAngleDiff
  } = M;

  const EARTH_ALTITUDE_RINGS = [
    { altKm: 420,   r: 1.0658, label: "420 км · МКС" },
    { altKm: 550,   r: 1.0862, label: "550 км · НОО (Starlink / Рассвет)" },
    { altKm: 1200,  r: 1.1881, label: "1 200 км · OneWeb" },
    { altKm: 8070,  r: 2.2653, label: "8 070 км · СОО (Скиф-Д)" },
    { altKm: 19130, r: 3.9993, label: "19 130 км · ГЛОНАСС / GPS" },
    { altKm: 35786, r: 6.6107, label: "35 786 км · Геостационарная (ГСО)" }
  ];

  const MOON_ALTITUDE_RINGS = [
    { altKm: 100,   r: 1.0576, label: "100 км · НЛО (LRO / Чандраян-2 / Danuri)" },
    { altKm: 500,   r: 1.2878, label: "500 км · СЛО" },
    { altKm: 4000,  r: 3.3023, label: "4 000 км · Средняя лунная" },
    { altKm: 16940, r: 10.750, label: "16 940 км · Цюэцяо-2 (связь)" },
    { altKm: 36000, r: 21.721, label: "36 000 км · Орбита DRO" },
    { altKm: 68500, r: 40.427, label: "68 500 км · Гало NRHO (CAPSTONE)" }
  ];

  // Static 72-second 8-phase Orlan-MKS EVA choreography poses (hoisted out of render loop -> 0 GC!)
  const EVA_POSES = [
    [ 0.16,  0.00,  0.03,  0.14,  0.10,  0.04, -0.78,  0.22, -0.82, -0.62, -0.18, -0.95, 0.0],
    [ 0.22, -0.10,  0.06,  0.18, -0.06, -0.04, -0.85,  0.20, -0.78, -1.28, -0.06, -0.52, 1.0],
    [ 0.06,  0.08, -0.04,  0.42,  0.24,  0.08, -0.92, -0.35, -1.35, -0.55,  0.28, -1.28, 0.0],
    [ 0.26,  0.02,  0.00,  0.25,  0.00,  0.02, -1.12, -0.16, -0.65, -1.14,  0.14, -0.68, 0.0],
    [-0.08,  0.46, -0.08, -0.22,  0.52, -0.08, -0.45,  0.34, -0.68, -0.42, -0.30, -0.72, 0.0],
    [ 0.18, -0.14,  0.05,  0.22, -0.12,  0.03, -0.82,  0.24, -0.80, -0.98, -0.14, -0.78, 0.7],
    [-0.02, -0.42, -0.04, -0.06, -0.46,  0.06, -2.05,  0.55, -0.55, -0.48, -0.22, -0.88, 0.0],
    [ 0.12,  0.04,  0.02,  0.10,  0.04, -0.02, -0.88,  0.18, -0.76, -0.72, -0.16, -0.86, 0.0]
  ];

  const DEFAULT_EVA_JOINTS = {
    torso:        [0.845, 0.268, 0.445],
    head:         [0.0, 0.52, 0.02],
    armL_upper:   [0.24, 0.39, 0.02],
    armL_forearm: [0.0, -0.30, 0.0],
    armR_upper:   [-0.24, 0.39, 0.02],
    armR_forearm: [0.0, -0.30, 0.0],
    legL_upper:   [0.115, -0.09, 0.0],
    legL_lower:   [0.0, -0.39, 0.0],
    legR_upper:   [-0.115, -0.09, 0.0],
    legR_lower:   [0.0, -0.39, 0.0]
  };

  const MAX_CANDIDATES = 512;
  const INST_FLOATS = 18; // 16 matrix floats + 2 phase floats (solarAngle, timeOffset)
  const TRIANGLE_BUDGET_PASS5 = 1200000;

  const UP_VEC = new Float32Array([0, 1, 0]);
  const COL_TERM = new Float32Array([1.0, 0.62, 0.25, 0.72]);
  const COL_PIN_PULSE = new Float32Array([0.95, 0.14, 0.16, 0.86]);
  const COL_PIN_CONE = new Float32Array([0.25, 0.90, 1.0, 0.68]);
  const COL_COMM_BEAM = new Float32Array([0.0, 0.94, 1.0, 0.72]);
  const COL_NADIR = new Float32Array([1.0, 0.92, 0.45, 0.75]);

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
      if (!gl) {
        throw new Error(window.OrbitaI18n && window.OrbitaI18n.isEn()
          ? "WebGL2 is not supported in this browser."
          : "WebGL2 не поддерживается в данном браузере.");
      }
      this.gl = gl;
      this.contextLost = false;
      this.extAniso =
        gl.getExtension("EXT_texture_filter_anisotropic") ||
        gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");

      // Camera state (Saturn-ring overview framing Earth & full GEO belt cleanly on startup)
      this.camYaw = -0.68;
      this.camPitch = 0.43;
      this.camDist = 15.6;
      this.targetYaw = -0.68;
      this.targetPitch = 0.43;
      this.targetDist = 15.6;

      this.camTarget = new Float32Array([0, 0, 0]);
      this.camEye = new Float32Array([0, 0, 15.6]);

      // Free Camera Pan (focus offset from planet/satellite/hangar center + Hand mode toggle)
      this.panOffset = new Float32Array([0, 0, 0]);
      this.targetPanOffset = new Float32Array([0, 0, 0]);
      this.panMode = false;
      this.isPanning = false;
      this.onPanStateChange = null;
      this._lastNotifiedPanned = false;

      this.viewMode = "globe"; // "globe" | "follow" | "hangar"
      this.activeBody = (orbitalSystem && orbitalSystem.bodyId) || "earth"; // "earth" | "moon"
      this.hoveredCompanion = null;
      this.bodyTransition = null;
      this.onCompanionHover = null;
      this.onCompanionClick = null;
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
      this.positionsDirty = true;
      this._moonDir = new Float32Array([1, 0, 0]);
      this._earthDirFromMoon = new Float32Array([-1, 0, 0]);
      this._mCompanion = new Float32Array(16);
      this._companionHit = { active: false, body: null, sx: 0, sy: 0, sr: 0 };
      this._fovDeg = 40.0;

      // Graphics Settings (DEFAULT = MAXIMUM with 3-tier satDetail: "normal" | "high" | "max")
      this.graphics = {
        satDetail: "max",
        modelDistance: "far",
        earthDetail: "ultra",
        opticalFx: true
      };

      // Dedicated Layers state
      this.layers = {
        altitudeScale: true,
        terminatorRing: false,
        graticule: false,
        nightLights: true,
        clouds: true,
        models3D: true,
        trails: true,
        groundCenters: true
      };

      // Adaptive Multi-Hardware FPS Governor
      this.nativeDpr = Math.min(window.devicePixelRatio || 1, 2.0);
      this.dprScale = 1.0;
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
      this.instWorkBuf = new Float32Array(MAX_CANDIDATES * INST_FLOATS);
      this.sunVertBuf = new Float32Array(7);
      this.tmpPos = new Float32Array(3);
      this.tmpVel = new Float32Array(3);
      this._sunDir = new Float32Array(3);
      this._issPos = new Float32Array(3);
      this._issVel = new Float32Array(3);
      this._colScratch = new Float32Array(4);
      this._scaleProjs = [];
      const maxRingCount = Math.max(EARTH_ALTITUDE_RINGS.length, MOON_ALTITUDE_RINGS.length);
      for (let i = 0; i < maxRingCount; i++) {
        this._scaleProjs.push({ label: "", x: 0, y: 0 });
      }
      this._scaleProjCount = 0;

      // Orbit curve GPU VBO cache (avoid uploading 181 pts every frame when curve hasn't changed!)
      this._cachedOrbitIdx = -1;
      this._cachedOrbitBucket = -1;

      // Throttled pointer hover state (prevents 500Hz pointermove raycasting!)
      this._hoverDirty = false;
      this._hoverMx = 0;
      this._hoverMy = 0;
      this._hoverClientX = 0;
      this._hoverClientY = 0;

      this.cloudDrift = 0.0;
      this.orbitCurveSegments = 180;
      this.evaJoints = Object.assign({}, DEFAULT_EVA_JOINTS);

      // Clickable Ground Centers (blinking WebGL beacons -> 3D miniature buildings on close zoom)
      this.groundCenters = [];
      this.hoveredGroundCenterIdx = -1;
      this.selectedGroundCenterIdx = -1;
      this.onGroundCenterHover = null;
      this.onGroundCenterClick = null;
      this._gcBeaconBuf = new Float32Array(24 * 7);

      // 3D Hangar Interactive Anatomy Picking & Highlighting State
      this.onHangarPartHover = null;
      this.onHangarPartSelect = null;
      this.hangarHoverPartId = 0;
      this.hangarSelectedPartId = 0;
      this._pickFbo = null;
      this._pickTex = null;
      this._pickDepth = null;
      this._pickW = 0;
      this._pickH = 0;
      this._pickPixel = new Uint8Array(4);
      this._lastHangarTimeSec = 0;
      this._lastHangarSolar = 0;
      this._hangarHoverDirty = false;
      this._hangarHoverX = 0;
      this._hangarHoverY = 0;

      this._initShaders();
      this._bakeSkyboxCubemap();
      this._initStarfield();
      this._initEarthGeometry();
      this._initAltitudeScaleGeometry();
      this._initTextures();
      this._initSwarmBuffers();
      this._initLineBuffers();
      this._initSpacecraftVAOs();
      this._initMapPinVAO();
      this._initGroundCentersVAO();
      this._bindControls();
      this.resize();

      // Release raw procedural vertex Float32Arrays from JS heap once uploaded to static GPU VBOs!
      this._releaseCpuMeshBuffers();
    }

    setGraphicsConfig(partial) {
      if (partial && partial.satDetail === "low") {
        partial = Object.assign({}, partial, { satDetail: "normal" });
      }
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
      const gl = this.gl;
      this.progSkybox = this._compile(G.SKYBOX_VS, G.SKYBOX_FS);
      this.uSkybox = this._uniforms(this.progSkybox, ["uViewProjNoTrans", "uSkyCube", "uSunDir"]);

      this.progMoon = this._compile(G.MOON_VS, G.MOON_FS);
      this.uMoon = this._uniforms(this.progMoon, [
        "uViewProj", "uModel", "uTexMoon", "uTexMoonBump",
        "uSunDir", "uCamPos", "uEarthDir", "uHasMoonTex", "uIsHero", "uShowGraticule"
      ]);
      gl.useProgram(this.progMoon);
      gl.uniform1i(this.uMoon.uTexMoon, 5);
      gl.uniform1i(this.uMoon.uTexMoonBump, 6);

      this.progStar = this._compile(G.STAR_VS, G.STAR_FS);
      this.uStar = this._uniforms(this.progStar, ["uViewProjNoTrans", "uDpr"]);

      this.progEarth = this._compile(G.EARTH_VS, G.EARTH_FS);
      this.uEarth = this._uniforms(this.progEarth, [
        "uViewProj", "uModel", "uTexDay", "uTexMaps", "uTexNight",
        "uEarthUltra", "uOpticalFx", "uShowClouds", "uShowNightLights", "uShowGraticule",
        "uSunDir", "uCamPos", "uCloudDrift", "uTimeSec"
      ]);
      // Bind constant texture unit indices ONCE at startup (instead of every frame!)
      gl.useProgram(this.progEarth);
      gl.uniform1i(this.uEarth.uTexDay, 0);
      gl.uniform1i(this.uEarth.uTexMaps, 1);
      gl.uniform1i(this.uEarth.uTexNight, 2);

      this.progCloud = this._compile(G.CLOUD_VS, G.CLOUD_FS);
      this.uCloud = this._uniforms(this.progCloud, ["uViewProj", "uModel", "uTexMaps", "uSunDir", "uCamPos", "uCloudDrift"]);
      gl.useProgram(this.progCloud);
      gl.uniform1i(this.uCloud.uTexMaps, 1);

      this.progAtmo = this._compile(G.ATMO_VS, G.ATMO_FS);
      this.uAtmo = this._uniforms(this.progAtmo, ["uViewProj", "uSunDir", "uCamPos", "uOpticalFx"]);

      this.progSwarm = this._compile(G.SWARM_VS, G.SWARM_FS);
      this.uSwarm = this._uniforms(this.progSwarm, [
        "uViewProj", "uCamPos", "uSunDir", "uDpr", "uBaseSize",
        "uSelectedIdx", "uHoveredIdx", "uIssIdx", "uHideIssPoint", "uTimeSec", "uHideSelectedPoint"
      ]);

      this.progTrail = this._compile(G.TRAIL_VS, G.TRAIL_FS);
      this.uTrail = this._uniforms(this.progTrail, [
        "uViewProj", "uCamPos", "uSunDir", "uSelectedIdx", "uIssIdx", "uTimeSec", "uDpr"
      ]);

      this.progLine = this._compile(G.LINE_VS, G.LINE_FS);
      this.uLine = this._uniforms(this.progLine, ["uViewProj", "uColor"]);

      this.progPbr = this._compile(G.PBR_VS, G.PBR_FS);
      this.uPbr = this._uniforms(this.progPbr, [
        "uViewProj", "uModel", "uUseInstancing", "uSolarAngle", "uSolarPivot", "uTimeSec",
        "uOverridePartId", "uSunDir", "uCamPos", "uIsHangar", "uPbrQuality",
        "uHasAlbedoTex", "uTexAlbedo", "uHoverPartId", "uSelectedPartId"
      ]);
      gl.useProgram(this.progPbr);
      gl.uniform1i(this.uPbr.uTexAlbedo, 3);
      gl.uniform1f(this.uPbr.uOverridePartId, 0.0);
      gl.uniform1f(this.uPbr.uHoverPartId, 0.0);
      gl.uniform1f(this.uPbr.uSelectedPartId, 0.0);

      this.progPick = this._compile(G.PICK_VS, G.PICK_FS);
      this.uPick = this._uniforms(this.progPick, [
        "uViewProj", "uModel", "uSolarAngle", "uSolarPivot", "uOverridePartId"
      ]);

      try {
        this.progOutline = this._compile(G.OUTLINE_VS, G.OUTLINE_FS);
        this.uOutline = this._uniforms(this.progOutline, [
          "uPickTex", "uTexelSize", "uHoverPartId", "uSelectedPartId", "uTimeSec"
        ]);
        gl.useProgram(this.progOutline);
        gl.uniform1i(this.uOutline.uPickTex, 7);
        this._outlineVao = gl.createVertexArray();
      } catch (outlineErr) {
        console.warn("[ORBITA] Outline shader fallback:", outlineErr);
        this.progOutline = null;
      }

      gl.useProgram(this.progSkybox);
      gl.uniform1i(this.uSkybox.uSkyCube, 4);
    }

    /** Bake expensive 200-hash procedural Milky Way ONCE into a 512x512x6 cubemap (< 2 ms at startup!) */
    _bakeSkyboxCubemap() {
      const gl = this.gl;
      const SZ = 512;
      const cube = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube);
      const faces = [
        { target: gl.TEXTURE_CUBE_MAP_POSITIVE_X, fwd: [ 1, 0, 0], right: [ 0, 0,-1], up: [ 0,-1, 0] },
        { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_X, fwd: [-1, 0, 0], right: [ 0, 0, 1], up: [ 0,-1, 0] },
        { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Y, fwd: [ 0, 1, 0], right: [ 1, 0, 0], up: [ 0, 0, 1] },
        { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, fwd: [ 0,-1, 0], right: [ 1, 0, 0], up: [ 0, 0,-1] },
        { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Z, fwd: [ 0, 0, 1], right: [ 1, 0, 0], up: [ 0,-1, 0] },
        { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, fwd: [ 0, 0,-1], right: [-1, 0, 0], up: [ 0,-1, 0] }
      ];
      for (const f of faces) {
        gl.texImage2D(f.target, 0, gl.RGBA, SZ, SZ, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);

      // Bake all 6 faces via offscreen FBO (safe in both real GPU & headless test proxy!)
      if (typeof gl.createFramebuffer === "function") {
        const progBake = this._compile(G.SKYBOX_BAKE_VS, G.SKYBOX_BAKE_FS);
        const uR = gl.getUniformLocation(progBake, "uFaceRight");
        const uU = gl.getUniformLocation(progBake, "uFaceUp");
        const uF = gl.getUniformLocation(progBake, "uFaceFwd");
        const fbo = gl.createFramebuffer();
        const emptyVao = gl.createVertexArray();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, SZ, SZ);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        gl.useProgram(progBake);
        gl.bindVertexArray(emptyVao);
        for (const f of faces) {
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, f.target, cube, 0);
          gl.uniform3fv(uR, f.right);
          gl.uniform3fv(uU, f.up);
          gl.uniform3fv(uF, f.fwd);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.bindVertexArray(null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteVertexArray(emptyVao);
        gl.deleteFramebuffer(fbo);
        gl.deleteProgram(progBake);
      }
      this.texSkyCube = cube;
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
          const th = rnd() * Math.PI * 2;
          const gy = (rnd() + rnd() + rnd() - 1.5) * 0.24;
          const rxy = Math.sqrt(Math.max(0.01, 1.0 - gy * gy));
          const gx = rxy * Math.cos(th);
          const gz = rxy * Math.sin(th);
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
        if (temp < 0.26) { cr = 0.74; cg = 0.86; cb = 1.0; }
        else if (temp > 0.72) { cr = 1.0; cg = 0.86; cb = 0.68; }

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

    _buildSphereVAO(latSegs, lonSegs) {
      const gl = this.gl;
      const verts = [];
      const indices = [];
      for (let j = 0; j <= latSegs; j++) {
        const v = j / latSegs;
        const lat = (0.5 - v) * Math.PI;
        const clat = Math.cos(lat), slat = Math.sin(lat);
        for (let i = 0; i <= lonSegs; i++) {
          const u = i / lonSegs;
          const lon = (u - 0.5) * Math.PI * 2.0;
          verts.push(clat * Math.cos(lon), slat, -clat * Math.sin(lon), u, v);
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
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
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
      return { vao, indexCount: indices.length };
    }

    _initEarthGeometry() {
      // High-res sphere (96x192) for Earth surface & 3D Clouds
      const hi = this._buildSphereVAO(96, 192);
      this.vaoEarth = hi.vao;
      this.earthIndexCount = hi.indexCount;
      // Lightweight sphere (24x48 = 2,304 tris vs 36,864!) for Skybox, 3D Moon & Outer Atmosphere!
      const lo = this._buildSphereVAO(24, 48);
      this.vaoSphereLow = lo.vao;
      this.sphereLowIndexCount = lo.indexCount;
    }

    _getActiveRings() {
      return this.activeBody === "moon" ? MOON_ALTITUDE_RINGS : EARTH_ALTITUDE_RINGS;
    }

    _initAltitudeScaleGeometry() {
      const gl = this.gl;
      const rings = this._getActiveRings();
      const verts = [];
      const segs = 144;
      for (let rIdx = 0; rIdx < rings.length; rIdx++) {
        const R = rings[rIdx].r;
        const isMajor = rIdx === 0 || rIdx === 3 || rIdx === 4 || rIdx === 5;
        const baseAlpha = isMajor ? 0.24 : 0.14;
        for (let s = 0; s < segs; s++) {
          if (!isMajor && s % 2 === 1) continue;
          const a0 = (s / segs) * Math.PI * 2;
          const a1 = ((s + 1) / segs) * Math.PI * 2;
          verts.push(R * Math.cos(a0), 0, R * Math.sin(a0), baseAlpha);
          verts.push(R * Math.cos(a1), 0, R * Math.sin(a1), baseAlpha);
        }
      }
      const maxR = rings[rings.length - 1].r;
      const bodyR = this.activeBody === "moon" ? 1737.4 : 6378.137;
      const tickStep = this.activeBody === "moon" ? 10000 : 5000;
      const tickMax = this.activeBody === "moon" ? 60000 : 35000;
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2 + Math.PI / 6;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        verts.push(1.03 * ca, 0, 1.03 * sa, 0.22);
        verts.push(maxR * ca, 0, maxR * sa, 0.10);
        if (k === 0) {
          for (let km = tickStep; km <= tickMax; km += tickStep) {
            const rt = 1.0 + km / bodyR;
            verts.push(rt * ca, -0.04, rt * sa, 0.24);
            verts.push(rt * ca,  0.04, rt * sa, 0.24);
          }
        }
      }
      this.scaleLineCount = verts.length / 4;
      if (!this.vaoScale) {
        this.vaoScale = gl.createVertexArray();
        this.vboScale = gl.createBuffer();
      }
      gl.bindVertexArray(this.vaoScale);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboScale);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
      gl.bindVertexArray(null);
    }

    /** Zero-GC projection of 3D Altitude Scale Ring labels strictly occluded behind Earth / Moon */
    getScaleLabelProjections() {
      if (!this.layers.altitudeScale || this.viewMode === "hangar" || this.bodyTransition) {
        this._scaleProjCount = 0;
        return this._scaleProjs.slice(0, 0);
      }
      const rings = this._getActiveRings();
      const vp = this.mViewProj;
      const w = this.viewportW, h = this.viewportH;
      const ex = this.camEye[0], ey = this.camEye[1], ez = this.camEye[2];
      const camR = Math.sqrt(ex * ex + ey * ey + ez * ez) || 3.0;

      const earthW = vp[15] || 1.0;
      const earthSx = ((vp[12] / earthW) * 0.5 + 0.5) * w;
      const earthSy = (0.5 - (vp[13] / earthW) * 0.5) * h;
      const earthScreenR = (1.0 / (Math.max(1.05, camR) * Math.tan((this._fovDeg * 0.5) * Math.PI / 180.0))) * (h * 0.5);

      const baseAng = -this.camYaw + 0.58;
      const ca = Math.cos(baseAng), sa = Math.sin(baseAng);
      let count = 0;

      for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        if (ring.r < 1.32 && camR > 4.6) continue;

        const x = ring.r * sa;
        const z = ring.r * ca;
        const dx = x - ex, dy = -ey, dz = z - ez;
        const d2 = dx * dx + dy * dy + dz * dz;
        const t = -(ex * dx + ey * dy + ez * dz) / (d2 + 1e-7);
        if (t > 0.0 && t < 1.0 && camR > 1.02) {
          const qx = ex + t * dx, qy = ey + t * dy, qz = ez + t * dz;
          if (qx * qx + qy * qy + qz * qz < 1.06) continue;
        }

        const cw = vp[3] * x + vp[11] * z + vp[15];
        if (cw <= 0.05) continue;
        const invW = 1.0 / cw;
        const nx = (vp[0] * x + vp[8] * z + vp[12]) * invW;
        const ny = (vp[1] * x + vp[9] * z + vp[13]) * invW;
        if (nx < -0.94 || nx > 0.94 || ny < -0.88 || ny > 0.85) continue;

        const sx = (nx * 0.5 + 0.5) * w;
        const sy = (0.5 - ny * 0.5) * h;
        const dsx = sx - earthSx, dsy = sy - earthSy;
        if (dsx * dsx + dsy * dsy < (earthScreenR * 1.14) * (earthScreenR * 1.14)) continue;

        const slot = this._scaleProjs[count++];
        slot.label = ring.label;
        slot.x = sx;
        slot.y = sy;
      }
      this._scaleProjCount = count;
      return this._scaleProjs;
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
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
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
      this.texMoon = makePlaceholder(140, 138, 134);
      this.texMoonBump = makePlaceholder(128, 128, 128);
      this.hasMoonTex = false;
      this.texWhite1x1 = makePlaceholder(255, 255, 255);

      // Load 8K/4K JPEG textures from web/assets/textures/*.jpg (with automatic WKWebView & file:// offline fallback!)
      const loader = window.OrbitaGlbLoader;
      if (loader && typeof loader.loadEarthTextureImage === "function") {
        const jobs = [
          [this.texDay,      "day",      "./assets/textures/earth_day_8k.jpg"],
          [this.texMaps,     "maps",     "./assets/textures/earth_maps_4k.jpg"],
          [this.texNight,    "night",    "./assets/textures/earth_night_8k.jpg"],
          [this.texMoon,     "moon",     "./assets/textures/moon_surface_8k.jpg"],
          [this.texMoonBump, "moonBump", "./assets/textures/moon_bump_4k.jpg"]
        ];
        Promise.all(jobs.map(async ([tex, key, relPath]) => {
          try {
            const img = await loader.loadEarthTextureImage(key, relPath);
            if (img) {
              this._uploadImageToTexture(tex, img);
              if (key === "moon") this.hasMoonTex = true;
            }
          } catch (_) {}
        })).then(() => {
          // Free temporary offline texture strings from JS heap once uploaded to VRAM!
          if (window.ORBITA_OFFLINE_BUNDLE && window.ORBITA_OFFLINE_BUNDLE.textures) {
            window.ORBITA_OFFLINE_BUNDLE.textures = null;
          }
          if (window.EARTH_TEXTURES) window.EARTH_TEXTURES = null;
        });
      } else if (window.EARTH_TEXTURES) {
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
      this.vboSwarmVel = gl.createBuffer();
      this.vboSwarmCol = gl.createBuffer();
      this.vboSwarmVis = gl.createBuffer();
      this.vboTrailSize = gl.createBuffer();

      // Static 6-segment curved ribbon template for Hardware-Instanced Satellite Motion Trails (36 verts = 12 tris)
      const SEGS = 6;
      const segVerts = [];
      for (let s = 0; s < SEGS; s++) {
        const t0 = s / SEGS;
        const t1 = (s + 1) / SEGS;
        segVerts.push(t0, -1.0,  t0,  1.0,  t1,  1.0);
        segVerts.push(t0, -1.0,  t1,  1.0,  t1, -1.0);
      }
      this.trailVertCount = segVerts.length / 2;
      this.vaoTrails = gl.createVertexArray();
      this.vboTrailGeom = gl.createBuffer();
      gl.bindVertexArray(this.vaoTrails);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboTrailGeom);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(segVerts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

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

      // Velocity buffer & instanced bindings for Motion Trails VAO (shares Pos/Col/Vis VBOs -> 0 extra RAM!)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmVel);
      gl.bufferData(gl.ARRAY_BUFFER, this.sys.velocities.byteLength, gl.DYNAMIC_DRAW);

      gl.bindVertexArray(this.vaoTrails);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmPos);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(1, 1);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmVel);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(2, 1);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmCol);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(3, 1);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmVis);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(4, 1);

      // Per-satellite visual size factor for Motion Trails (smaller on compact/dense sats, fuller on large/GEO sats)
      const MODEL_TRAIL_SIZE = {
        cubesat: 0.60,
        cubesat_ais: 0.60,
        starlink: 0.78,
        leo_flat_comms: 0.82,
        buro1440: 1.05,
        lunar_orbiter: 1.16,
        oneweb: 1.24,
        glonass: 1.28,
        telescope: 1.28,
        russian_eo: 1.35,
        meteor_m: 1.38,
        queqiao_relay: 1.36,
        geo_comms: 1.72,
        tiangong: 1.65,
        iss: 1.85
      };
      this.trailBaseSize = new Float32Array(this.sys.count);
      this.trailSizeBuf = new Float32Array(this.sys.count);
      for (let i = 0; i < this.sys.count; i++) {
        const mk = this.sys.modelKeys[i];
        const sz = MODEL_TRAIL_SIZE[mk] || 1.0;
        this.trailBaseSize[i] = sz;
        this.trailSizeBuf[i] = sz;
      }
      this.trailSizeDirty = false;
      this._hadTrailSizeOverride = false;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboTrailSize);
      gl.bufferData(gl.ARRAY_BUFFER, this.trailSizeBuf, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 1, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(5, 1);

      gl.bindVertexArray(null);
      this.positionsDirty = true;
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

      // Dedicated static-cached VBO for the selected satellite's 3D orbital ellipse
      this.vaoOrbitCache = gl.createVertexArray();
      gl.bindVertexArray(this.vaoOrbitCache);
      this.vboOrbitCache = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboOrbitCache);
      gl.bufferData(gl.ARRAY_BUFFER, 256 * 16, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
      gl.bindVertexArray(null);
    }

    _buildSingleMeshVAO(meshPart, baseScale, boundRadius, solarPivot = [0, 0], albedoTex = null) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, meshPart.vertexData, gl.STATIC_DRAW);
      const stride = 16 * 4;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 36);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 52);

      // Attach shared per-instance matrix + phase buffer (locations 5..9, divisor = 1) for Hardware Instancing!
      if (this.vboInst) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboInst);
        const iStride = INST_FLOATS * 4;
        for (let c = 0; c < 4; c++) {
          gl.enableVertexAttribArray(5 + c);
          gl.vertexAttribPointer(5 + c, 4, gl.FLOAT, false, iStride, c * 16);
          gl.vertexAttribDivisor(5 + c, 1);
        }
        gl.enableVertexAttribArray(9);
        gl.vertexAttribPointer(9, 2, gl.FLOAT, false, iStride, 64);
        gl.vertexAttribDivisor(9, 1);
      }

      gl.bindVertexArray(null);
      return {
        vao,
        vbo,
        count: meshPart.vertexCount,
        baseScale,
        boundRadius: boundRadius || 3.0,
        solarPivot: solarPivot || [0, 0],
        albedoTex: albedoTex || null
      };
    }

    _disposeMeshVAO(obj) {
      if (!obj) return;
      const gl = this.gl;
      if (obj.vao && typeof gl.deleteVertexArray === "function") gl.deleteVertexArray(obj.vao);
      if (obj.vbo && typeof gl.deleteBuffer === "function") gl.deleteBuffer(obj.vbo);
    }

    _initSpacecraftVAOs() {
      const gl = this.gl;
      this.vboInst = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboInst);
      gl.bufferData(gl.ARRAY_BUFFER, MAX_CANDIDATES * INST_FLOATS * 4, gl.DYNAMIC_DRAW);

      this.meshVAOsMax = {};
      this.meshVAOsHigh = {};
      this.meshVAOsNormal = {};
      // Keep alias `meshVAOsLow` for backward compatibility with external tests
      this.meshVAOsLow = this.meshVAOsNormal;
      this.modelTextures = {};
      this.evaRigVAOs = null;

      const defaultPivots = { iss: [0.52, 0.27], tiangong: [0.76, 0.0] };
      for (const key of Object.keys(this.meshes)) {
        if (key === "_eva_cosmonaut" || key === "_eva_rig_joints") continue;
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
        const piv = entry.solarPivot || defaultPivots[key] || [0, 0];
        const maxPart = entry.max || entry.high;
        const hiPart  = entry.high || maxPart;
        const normPart = entry.normal || entry.low || hiPart;
        this.meshVAOsMax[key]    = this._buildSingleMeshVAO(maxPart,  entry.spec.baseScale, br, piv);
        this.meshVAOsHigh[key]   = this._buildSingleMeshVAO(hiPart,   entry.spec.baseScale, br, piv);
        this.meshVAOsNormal[key] = this._buildSingleMeshVAO(normPart, entry.spec.baseScale, br, piv);
      }

      this._mEvaTmp = new Float32Array(16);
      this._mEvaTorso = new Float32Array(16);
      this._mEvaLimb = new Float32Array(16);
      this._mEvaChild = new Float32Array(16);
      this._mInstTmp = new Float32Array(16);
    }

    /** Free static CPU Float32Array copies after GPU upload (saves ~16–24 MB JS RAM!) */
    _releaseCpuMeshBuffers() {
      if (!this.meshes) return;
      for (const key of Object.keys(this.meshes)) {
        if (key === "_eva_cosmonaut" || key === "_eva_rig_joints") continue;
        if (key === "_eva_rig") {
          const rig = this.meshes._eva_rig;
          for (const pk of Object.keys(rig)) rig[pk] = { vertexCount: rig[pk].vertexCount };
          continue;
        }
        const e = this.meshes[key];
        if (e && e.max)    e.max    = { vertexCount: e.max.vertexCount };
        if (e && e.high)   e.high   = { vertexCount: e.high.vertexCount };
        if (e && e.normal) e.normal = { vertexCount: e.normal.vertexCount };
        if (e && e.low)    e.low    = { vertexCount: e.low.vertexCount };
      }
    }

    /** Hot-swap any spacecraft 3D model from a loaded `.glb` (updates all 3 LOD VAOs + optional texture!) */
    replaceSpacecraftMesh(key, parsed) {
      const gl = this.gl;
      this._disposeMeshVAO(this.meshVAOsMax[key]);
      this._disposeMeshVAO(this.meshVAOsHigh[key]);
      this._disposeMeshVAO(this.meshVAOsNormal[key]);

      let albedoTex = null;
      if (this.modelTextures[key] && typeof gl.deleteTexture === "function") {
        gl.deleteTexture(this.modelTextures[key]);
        delete this.modelTextures[key];
      }
      if (parsed.albedoTexture) {
        albedoTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, albedoTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
        this.modelTextures[key] = albedoTex;
        const src = parsed.albedoTexture;
        const url = typeof src === "string" ? src : URL.createObjectURL(src);
        const img = new Image();
        img.onload = () => {
          this._uploadImageToTexture(albedoTex, img);
          if (typeof src !== "string") URL.revokeObjectURL(url);
        };
        img.src = url;
      }

      const br = parsed.spec.boundRadius || 3.0;
      const bs = parsed.spec.baseScale || 1.0;
      const piv = parsed.solarPivot || [0, 0];
      this.meshVAOsMax[key]    = this._buildSingleMeshVAO(parsed.max,    bs, br, piv, albedoTex);
      this.meshVAOsHigh[key]   = this._buildSingleMeshVAO(parsed.high,   bs, br, piv, albedoTex);
      this.meshVAOsNormal[key] = this._buildSingleMeshVAO(parsed.normal, bs, br, piv, albedoTex);

      if (this.meshes[key]) {
        this.meshes[key].max    = { vertexCount: parsed.max.vertexCount };
        this.meshes[key].high   = { vertexCount: parsed.high.vertexCount };
        this.meshes[key].normal = { vertexCount: parsed.normal.vertexCount };
        this.meshes[key].low    = { vertexCount: parsed.normal.vertexCount };
        this.meshes[key].spec.boundRadius = br;
      }
    }

    /** Hot-swap 11-part skeletal Orlan-MKS Cosmonaut rig from `cosmonaut_orlan.glb` */
    replaceEvaRig(evaParsed) {
      if (this.evaRigVAOs) {
        for (const pk of Object.keys(this.evaRigVAOs)) {
          this._disposeMeshVAO(this.evaRigVAOs[pk]);
        }
      }
      this.evaRigVAOs = {};
      for (const pk of Object.keys(evaParsed.rig)) {
        this.evaRigVAOs[pk] = this._buildSingleMeshVAO(evaParsed.rig[pk], 1.0, 1.0);
      }
      if (evaParsed.joints) {
        this.evaJoints = Object.assign({}, DEFAULT_EVA_JOINTS, evaParsed.joints);
      }
      if (this.meshes && this.meshes._eva_cosmonaut) {
        this.meshes._eva_cosmonaut.vertexCount = evaParsed.totalVerts;
      }
    }

    _buildJointMat(out, tx, ty, tz, rx, ry, rz, s = 1.0) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cz = Math.cos(rz), sz = Math.sin(rz);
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

    _drawSinglePbrPart(part, mat, pickPass = false) {
      if (!part) return;
      const gl = this.gl;
      if (pickPass) {
        gl.uniformMatrix4fv(this.uPick.uModel, false, mat);
      } else {
        gl.uniformMatrix4fv(this.uPbr.uModel, false, mat);
      }
      gl.bindVertexArray(part.vao);
      gl.drawArrays(gl.TRIANGLES, 0, part.count);
    }

    /** Render articulated 11-part Orlan-MKS Cosmonaut (both on ISS S0 and standalone in 3D Hangar!) */
    _renderAnimatedEvaCosmonaut(issMat, timeSec, opts = {}) {
      if (!this.evaRigVAOs) return;
      const gl = this.gl;
      const rig = this.evaRigVAOs;
      const j = this.evaJoints;
      const pickPass = !!opts.pickPass;
      const standalone = !!opts.standalone;
      const overrideId = opts.overridePartId || 0.0;

      if (pickPass) {
        gl.uniform1f(this.uPick.uSolarAngle, 0.0);
        gl.uniform2f(this.uPick.uSolarPivot, 0.0, 0.0);
        gl.uniform1f(this.uPick.uOverridePartId, overrideId);
      } else {
        gl.uniform1i(this.uPbr.uUseInstancing, 0);
        gl.uniform1i(this.uPbr.uHasAlbedoTex, 0);
        gl.uniform1f(this.uPbr.uSolarAngle, 0.0);
        gl.uniform2f(this.uPbr.uSolarPivot, 0.0, 0.0);
        gl.uniform1f(this.uPbr.uTimeSec, timeSec);
        gl.uniform1f(this.uPbr.uOverridePartId, overrideId);
      }

      if (!standalone) {
        this._drawSinglePbrPart(rig.workstation, issMat, pickPass);
      }

      const CYCLE = 72.0;
      const segDur = CYCLE / EVA_POSES.length;
      const tMod = ((timeSec % CYCLE) + CYCLE) % CYCLE;
      const idx0 = Math.floor(tMod / segDur) % EVA_POSES.length;
      const idx1 = (idx0 + 1) % EVA_POSES.length;
      const uRaw = (tMod - idx0 * segDur) / segDur;
      const tTrans = Math.max(0.0, Math.min(1.0, (uRaw - 0.52) / 0.48));
      const ease = tTrans * tTrans * tTrans * (tTrans * (tTrans * 6.0 - 15.0) + 10.0);

      const p0 = EVA_POSES[idx0], p1 = EVA_POSES[idx1];
      let tPitch = standalone ? 0.04 : (p0[0] + (p1[0] - p0[0]) * ease);
      let tYaw   = standalone ? Math.sin(timeSec * 0.35) * 0.12 : (p0[1] + (p1[1] - p0[1]) * ease);
      let tRoll  = standalone ? Math.cos(timeSec * 0.30) * 0.025 : (p0[2] + (p1[2] - p0[2]) * ease);
      let hPitch = standalone ? Math.sin(timeSec * 0.48) * 0.05 : (p0[3] + (p1[3] - p0[3]) * ease);
      let hYaw   = standalone ? Math.sin(timeSec * 0.42) * 0.16 : (p0[4] + (p1[4] - p0[4]) * ease);
      let hRoll  = standalone ? 0.0 : (p0[5] + (p1[5] - p0[5]) * ease);
      let lPitch = standalone ? -0.54 + Math.sin(timeSec * 0.55) * 0.05 : (p0[6] + (p1[6] - p0[6]) * ease);
      let lRoll  = standalone ? 0.22 : (p0[7] + (p1[7] - p0[7]) * ease);
      let lElbow = standalone ? -0.76 : (p0[8] + (p1[8] - p0[8]) * ease);
      let rPitch = standalone ? -0.68 + Math.cos(timeSec * 0.50) * 0.05 : (p0[9] + (p1[9] - p0[9]) * ease);
      let rRoll  = standalone ? -0.16 : (p0[10] + (p1[10] - p0[10]) * ease);
      let rElbow = standalone ? -0.82 : (p0[11] + (p1[11] - p0[11]) * ease);
      const toolVib = standalone ? 0.0 : (p0[12] + (p1[12] - p0[12]) * ease);

      if (!standalone) {
        if (idx0 === 0 && uRaw < 0.7) {
          hYaw += Math.sin(timeSec * 1.1) * 0.24;
          hPitch += Math.cos(timeSec * 0.85) * 0.08;
        } else if ((idx0 === 1 || idx0 === 5) && uRaw < 0.72) {
          rPitch += Math.sin(timeSec * 1.45) * 0.16;
          rElbow += Math.sin(timeSec * 14.0) * 0.018 * toolVib;
          tRoll  -= Math.sin(timeSec * 6.0) * 0.025 * toolVib;
        } else if (idx0 === 2 && uRaw < 0.72) {
          rElbow += Math.sin(timeSec * 2.2) * 0.12;
          hPitch += Math.sin(timeSec * 1.3) * 0.06;
        } else if (idx0 === 3 && uRaw < 0.72) {
          lPitch += Math.sin(timeSec * 1.9) * 0.09;
          rPitch += Math.cos(timeSec * 2.1) * 0.09;
          lElbow += Math.cos(timeSec * 1.9) * 0.10;
        } else if (idx0 === 6 && uRaw < 0.75) {
          lRoll  += Math.sin(timeSec * 2.5) * 0.26;
          lElbow += Math.sin(timeSec * 2.5 - 0.5) * 0.22;
          hPitch += Math.sin(timeSec * 1.8) * 0.08;
        }
      }

      const driftX = Math.sin(timeSec * 0.52) * (standalone ? 0.0 : 0.004);
      const driftY = Math.sin(timeSec * 0.74 + 0.6) * (standalone ? 0.02 : 0.006);
      const driftZ = Math.cos(timeSec * 0.44) * (standalone ? 0.0 : 0.004);
      if (!standalone) {
        tPitch += Math.sin(timeSec * 0.65) * 0.028;
        tRoll  += Math.cos(timeSec * 0.48) * 0.024;
      }

      if (standalone) {
        this._buildJointMat(this._mEvaTorso, 0.0, 0.18 + driftY, 0.0, tPitch, tYaw, tRoll, 1.16);
      } else {
        const jt = j.torso || DEFAULT_EVA_JOINTS.torso;
        this._buildJointMat(this._mEvaTmp, jt[0] + driftX, jt[1] + driftY, jt[2] + driftZ, tPitch, -2.12 + tYaw, tRoll, 0.135);
        mat4Multiply(this._mEvaTorso, issMat, this._mEvaTmp);
      }
      this._drawSinglePbrPart(rig.torso, this._mEvaTorso, pickPass);

      const jh = j.head || DEFAULT_EVA_JOINTS.head;
      this._buildJointMat(this._mEvaTmp, jh[0], jh[1], jh[2], hPitch, hYaw, hRoll, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      this._drawSinglePbrPart(rig.head, this._mEvaLimb, pickPass);

      const jlu = j.armL_upper || DEFAULT_EVA_JOINTS.armL_upper;
      const jlf = j.armL_forearm || DEFAULT_EVA_JOINTS.armL_forearm;
      this._buildJointMat(this._mEvaTmp, jlu[0], jlu[1], jlu[2], lPitch, 0.0, lRoll, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      this._drawSinglePbrPart(rig.armL_upper, this._mEvaLimb, pickPass);
      this._buildJointMat(this._mEvaTmp, jlf[0], jlf[1], jlf[2], lElbow, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      this._drawSinglePbrPart(rig.armL_forearm, this._mEvaChild, pickPass);

      const jru = j.armR_upper || DEFAULT_EVA_JOINTS.armR_upper;
      const jrf = j.armR_forearm || DEFAULT_EVA_JOINTS.armR_forearm;
      this._buildJointMat(this._mEvaTmp, jru[0], jru[1], jru[2], rPitch, 0.0, rRoll, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      this._drawSinglePbrPart(rig.armR_upper, this._mEvaLimb, pickPass);
      this._buildJointMat(this._mEvaTmp, jrf[0], jrf[1], jrf[2], rElbow, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      this._drawSinglePbrPart(rig.armR_forearm, this._mEvaChild, pickPass);

      const legCounterPitch = standalone ? Math.sin(timeSec * 0.45) * 0.035 : (-tPitch * 0.55 + Math.sin(timeSec * 0.58) * 0.05);
      const kneeBendL = standalone ? 0.12 : (0.28 + Math.max(0.0, tPitch * 0.45) + Math.sin(timeSec * 0.62) * 0.04);
      const kneeBendR = standalone ? 0.10 : (0.24 + Math.max(0.0, tPitch * 0.45) + Math.cos(timeSec * 0.55) * 0.04);

      const jlgu = j.legL_upper || DEFAULT_EVA_JOINTS.legL_upper;
      const jlgl = j.legL_lower || DEFAULT_EVA_JOINTS.legL_lower;
      this._buildJointMat(this._mEvaTmp, jlgu[0], jlgu[1], jlgu[2], legCounterPitch - 0.08, -tYaw * 0.25, 0.05, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      this._drawSinglePbrPart(rig.legL_upper, this._mEvaLimb, pickPass);
      this._buildJointMat(this._mEvaTmp, jlgl[0], jlgl[1], jlgl[2], kneeBendL, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      this._drawSinglePbrPart(rig.legL_lower, this._mEvaChild, pickPass);

      const jrgu = j.legR_upper || DEFAULT_EVA_JOINTS.legR_upper;
      const jrgl = j.legR_lower || DEFAULT_EVA_JOINTS.legR_lower;
      this._buildJointMat(this._mEvaTmp, jrgu[0], jrgu[1], jrgu[2], legCounterPitch - 0.06, -tYaw * 0.25, -0.05, 1.0);
      mat4Multiply(this._mEvaLimb, this._mEvaTorso, this._mEvaTmp);
      this._drawSinglePbrPart(rig.legR_upper, this._mEvaLimb, pickPass);
      this._buildJointMat(this._mEvaTmp, jrgl[0], jrgl[1], jrgl[2], kneeBendR, 0.0, 0.0, 1.0);
      mat4Multiply(this._mEvaChild, this._mEvaLimb, this._mEvaTmp);
      this._drawSinglePbrPart(rig.legR_lower, this._mEvaChild, pickPass);

      if (pickPass) {
        gl.uniform1f(this.uPick.uOverridePartId, 0.0);
      } else {
        gl.uniform1f(this.uPbr.uOverridePartId, 0.0);
      }
    }

    _ensurePickFBO() {
      const gl = this.gl;
      const scale = this.canvas.width > 1600 ? (1600 / this.canvas.width) : 1.0;
      const w = Math.max(2, Math.round(this.canvas.width * scale));
      const h = Math.max(2, Math.round(this.canvas.height * scale));
      if (this._pickFbo && this._pickW === w && this._pickH === h) return;
      if (this._pickFbo) gl.deleteFramebuffer(this._pickFbo);
      if (this._pickTex) gl.deleteTexture(this._pickTex);
      if (this._pickDepth) gl.deleteRenderbuffer(this._pickDepth);

      this._pickW = w;
      this._pickH = h;
      this._pickFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._pickFbo);

      this._pickTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this._pickTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this._pickTex, 0);

      this._pickDepth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this._pickDepth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this._pickDepth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /** Render Hangar anatomical part IDs into offscreen _pickFbo (leaves _pickFbo bound for optional readPixels) */
    _renderHangarPickBuffer() {
      const gl = this.gl;
      this._ensurePickFBO();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._pickFbo);
      gl.viewport(0, 0, this._pickW, this._pickH);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(this.progPick);
      gl.uniformMatrix4fv(this.uPick.uViewProj, false, this.mViewProj);
      gl.uniform1f(this.uPick.uOverridePartId, 0.0);

      if (this.hangarModelKey === "orlan_mks" && this.evaRigVAOs) {
        mat4Identity(this.mSat);
        this._renderAnimatedEvaCosmonaut(this.mSat, this._lastHangarTimeSec, {
          pickPass: true,
          standalone: true
        });
      } else {
        const mesh = this.meshVAOsMax[this.hangarModelKey] || this.meshVAOsMax.buro1440;
        if (mesh) {
          const specScale = (mesh.baseScale || 1.0) * 0.56;
          mat4Identity(this.mSat);
          this.mSat[0] = this.mSat[5] = this.mSat[10] = specScale;
          gl.uniformMatrix4fv(this.uPick.uModel, false, this.mSat);
          gl.uniform1f(this.uPick.uSolarAngle, this._lastHangarSolar);
          gl.uniform2f(this.uPick.uSolarPivot, mesh.solarPivot[0], mesh.solarPivot[1]);
          gl.bindVertexArray(mesh.vao);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
          if (this.hangarModelKey === "iss" && this.evaRigVAOs) {
            this._renderAnimatedEvaCosmonaut(this.mSat, this._lastHangarTimeSec, {
              pickPass: true,
              overridePartId: 15.0
            });
          }
        }
      }
    }

    /** Read one pixel partId from the currently bound _pickFbo */
    _readPickPixel(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return 0;
      const nx = (clientX - rect.left) / rect.width;
      const ny = 1.0 - (clientY - rect.top) / rect.height;
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return 0;
      const px = Math.min(this._pickW - 1, Math.max(0, Math.floor(nx * this._pickW)));
      const py = Math.min(this._pickH - 1, Math.max(0, Math.floor(ny * this._pickH)));
      this.gl.readPixels(px, py, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this._pickPixel);
      return this._pickPixel[0];
    }

    /** Pixel-exact offscreen WebGL2 anatomical part picking in 3D Hangar */
    pickHangarPart(clientX, clientY) {
      if (this.viewMode !== "hangar" || this.contextLost || !this.progPick) return 0;
      const gl = this.gl;
      this._renderHangarPickBuffer();
      const pid = this._readPickPixel(clientX, clientY);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      return pid;
    }

    _initMapPinVAO() {
      const data = [];
      const pushVert = (px, py, pz, nx, ny, nz, r, g, b, met, rough, emi) => {
        data.push(px, py, pz, nx, ny, nz, r, g, b, met, rough, emi, 0, 0, 0, 0);
      };
      const pushTri = (a, b, c, col, met, rough, emi) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= l; ny /= l; nz /= l;
        pushVert(a[0], a[1], a[2], nx, ny, nz, col[0], col[1], col[2], met, rough, emi);
        pushVert(b[0], b[1], b[2], nx, ny, nz, col[0], col[1], col[2], met, rough, emi);
        pushVert(c[0], c[1], c[2], nx, ny, nz, col[0], col[1], col[2], met, rough, emi);
      };
      const segs = 20;
      const needleCol = [0.78, 0.84, 0.90];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const b0 = [0.018 * Math.cos(a0), 0.0, 0.018 * Math.sin(a0)];
        const b1 = [0.018 * Math.cos(a1), 0.0, 0.018 * Math.sin(a1)];
        const t0 = [0.11 * Math.cos(a0), 1.50, 0.11 * Math.sin(a0)];
        const t1 = [0.11 * Math.cos(a1), 1.50, 0.11 * Math.sin(a1)];
        pushTri(b0, t1, t0, needleCol, 0.85, 0.24, 0.12);
        pushTri(b0, b1, t1, needleCol, 0.85, 0.24, 0.12);
      }
      const latS = 14, lonS = 22, headY = 1.88, headR = 0.48;
      const redCol = [0.88, 0.02, 0.03];
      const sphPt = (j, i) => {
        const phi = (j / latS) * Math.PI, th = (i / lonS) * Math.PI * 2;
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

    /** Build miniature 3D Mission Control building (with dish) & 3D ITU Geneva tower + WebGL blinking beacons */
    _initGroundCentersVAO() {
      const gl = this.gl;

      // 1. Dynamic WebGL beacon points buffer (same 7-float format as progStar: xyz, rgb, size)
      this.vaoGroundBeacons = gl.createVertexArray();
      gl.bindVertexArray(this.vaoGroundBeacons);
      this.vboGroundBeacons = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboGroundBeacons);
      gl.bufferData(gl.ARRAY_BUFFER, this._gcBeaconBuf.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
      gl.bindVertexArray(null);

      // Shared geometry helpers for miniature 3D surface buildings (standing along +Y from y=0)
      const makeBuilder = () => {
        const d = [];
        const pv = (px, py, pz, nx, ny, nz, c, met, rough, emi) => {
          d.push(px, py, pz, nx, ny, nz, c[0], c[1], c[2], met, rough, emi, 0, 0, 0, 0);
        };
        const tri = (a, b, c, col, met, rough, emi) => {
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
          const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          nx /= l; ny /= l; nz /= l;
          pv(a[0], a[1], a[2], nx, ny, nz, col, met, rough, emi);
          pv(b[0], b[1], b[2], nx, ny, nz, col, met, rough, emi);
          pv(c[0], c[1], c[2], nx, ny, nz, col, met, rough, emi);
        };
        const box = (cx, cy, cz, sx, sy, sz, col, met, rough, emi) => {
          const x0 = cx - sx * 0.5, x1 = cx + sx * 0.5;
          const y0 = cy - sy * 0.5, y1 = cy + sy * 0.5;
          const z0 = cz - sz * 0.5, z1 = cz + sz * 0.5;
          const faces = [
            [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], // +Z
            [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], // -Z
            [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], // +X
            [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], // -X
            [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], // +Y
            [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], // -Y
          ];
          for (const f of faces) {
            tri(f[0], f[1], f[2], col, met, rough, emi);
            tri(f[0], f[2], f[3], col, met, rough, emi);
          }
        };
        const cyl = (cx, y0, y1, cz, r0, r1, segs, col, met, rough, emi) => {
          for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2;
            const a1 = ((i + 1) / segs) * Math.PI * 2;
            const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            const b0 = [cx + r0 * c0, y0, cz + r0 * s0];
            const b1 = [cx + r0 * c1, y0, cz + r0 * s1];
            const t0 = [cx + r1 * c0, y1, cz + r1 * s0];
            const t1 = [cx + r1 * c1, y1, cz + r1 * s1];
            tri(b0, t1, t0, col, met, rough, emi);
            tri(b0, b1, t1, col, met, rough, emi);
            if (r1 > 0.001) tri([cx, y1, cz], t0, t1, col, met, rough, emi);
          }
        };
        return { d, tri, box, cyl };
      };

      // 2. Miniature 3D Mission Control Center building (modern complex + glowing windows + parabolic dish!)
      {
        const b = makeBuilder();
        const padCol = [0.22, 0.28, 0.36];
        const rimCol = [0.18, 0.85, 1.00];
        const wallCol = [0.82, 0.87, 0.93];
        const roofCol = [0.34, 0.42, 0.52];
        const winCol = [0.35, 0.92, 1.00];
        const dishCol = [0.95, 0.97, 1.00];
        const tipCol = [1.00, 0.45, 0.35];

        // Circular concrete pad + glowing cyan accent ring
        b.cyl(0, 0.0, 0.14, 0, 1.08, 1.02, 18, padCol, 0.25, 0.65, 0.06);
        b.cyl(0, 0.14, 0.19, 0, 1.03, 1.03, 18, rimCol, 0.15, 0.3, 0.85);
        // Main MCC building hall + second wing
        b.box(-0.08, 0.56, 0.0, 1.24, 0.76, 0.88, wallCol, 0.20, 0.42, 0.14);
        b.box(0.0, 0.98, 0.0, 1.28, 0.10, 0.92, roofCol, 0.45, 0.35, 0.08);
        // Panoramic glowing mission-control windows on front/back/sides
        b.box(-0.08, 0.62, 0.455, 0.96, 0.24, 0.03, winCol, 0.10, 0.15, 0.95);
        b.box(-0.08, 0.62, -0.455, 0.96, 0.24, 0.03, winCol, 0.10, 0.15, 0.95);
        b.box(-0.715, 0.62, 0.0, 0.03, 0.24, 0.62, winCol, 0.10, 0.15, 0.85);
        // Upper operations penthouse
        b.box(-0.24, 1.20, 0.0, 0.58, 0.34, 0.54, wallCol, 0.25, 0.40, 0.16);
        b.box(-0.24, 1.24, 0.285, 0.42, 0.12, 0.03, winCol, 0.10, 0.15, 0.95);
        // Parabolic satellite dish pedestal + dish bowl on roof
        b.cyl(0.36, 1.02, 1.48, 0.0, 0.09, 0.06, 10, roofCol, 0.65, 0.30, 0.10);
        b.cyl(0.42, 1.48, 1.72, 0.0, 0.08, 0.44, 14, dishCol, 0.35, 0.28, 0.25);
        // Tall telemetry mast + glowing beacon tip
        b.cyl(-0.38, 1.37, 2.02, -0.14, 0.035, 0.02, 8, roofCol, 0.75, 0.25, 0.12);
        b.cyl(-0.38, 2.02, 2.16, -0.14, 0.065, 0.01, 8, tipCol, 0.10, 0.20, 1.15);

        const arr = new Float32Array(b.d);
        this.vaoGroundMcc = this._buildSingleMeshVAO({ vertexData: arr, vertexCount: arr.length / 16 }, 1.0, 2.3);
      }

      // 3. Miniature 3D ITU Geneva Tower (Montbrillant Tower + golden UN dome/spire!)
      {
        const b = makeBuilder();
        const padCol = [0.26, 0.24, 0.20];
        const goldCol = [1.00, 0.82, 0.35];
        const glassCol = [0.78, 0.86, 0.96];
        const winCol = [1.00, 0.88, 0.52];
        const roofCol = [0.38, 0.42, 0.50];

        b.cyl(0, 0.0, 0.14, 0, 1.12, 1.04, 18, padCol, 0.25, 0.60, 0.08);
        b.cyl(0, 0.14, 0.20, 0, 1.06, 1.06, 18, goldCol, 0.45, 0.25, 0.90);
        // Podium + Montbrillant glass tower
        b.box(0, 0.38, 0, 1.10, 0.38, 0.96, glassCol, 0.25, 0.38, 0.14);
        b.box(0, 1.24, 0, 0.68, 1.44, 0.68, glassCol, 0.35, 0.26, 0.18);
        // Illuminated floor bands around the tower
        for (const wy of [0.76, 1.06, 1.36, 1.66]) {
          b.box(0, wy, 0.355, 0.56, 0.12, 0.025, winCol, 0.10, 0.18, 0.95);
          b.box(0, wy, -0.355, 0.56, 0.12, 0.025, winCol, 0.10, 0.18, 0.95);
          b.box(0.355, wy, 0, 0.025, 0.12, 0.56, winCol, 0.10, 0.18, 0.95);
          b.box(-0.355, wy, 0, 0.025, 0.12, 0.56, winCol, 0.10, 0.18, 0.95);
        }
        // Crown & golden beacon spire
        b.cyl(0, 1.96, 2.16, 0, 0.36, 0.18, 14, roofCol, 0.55, 0.30, 0.18);
        b.cyl(0, 2.16, 2.58, 0, 0.04, 0.012, 8, goldCol, 0.65, 0.20, 1.10);

        const arr = new Float32Array(b.d);
        this.vaoGroundItu = this._buildSingleMeshVAO({ vertexData: arr, vertexCount: arr.length / 16 }, 1.0, 2.6);
      }
    }

    setGroundCenters(list) {
      const parseHex = (hex) => {
        const h = (hex || "#6eb6ff").replace("#", "");
        const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16) || 0x6eb6ff;
        return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
      };
      this.groundCenters = Array.isArray(list)
        ? list.map((c) => Object.assign({}, c, { _rgb: parseHex(c.color) }))
        : [];
    }

    pickGroundCenter(cssX, cssY, radiusPx = 16) {
      if (
        this.activeBody !== "earth" ||
        this.viewMode === "hangar" ||
        this.bodyTransition ||
        !this.layers.groundCenters ||
        !this.groundCenters.length
      ) {
        return -1;
      }
      const gmst = window.OrbitalMath.gmstFromJd(this.lastRenderJd || window.OrbitalMath.msToJulianDate(Date.now()));
      const vp = this.mViewProj;
      const cx = this.camEye[0], cy = this.camEye[1], cz = this.camEye[2];
      const w = this.viewportW || 1, h = this.viewportH || 1;
      const hitR = this.camDist < 3.45 ? Math.max(radiusPx, 20) : radiusPx;
      let bestIdx = -1;
      let bestD2 = hitR * hitR;

      for (let i = 0; i < this.groundCenters.length; i++) {
        const c = this.groundCenters[i];
        const lat = (c.lat * Math.PI) / 180.0;
        const lonEci = (c.lon * Math.PI) / 180.0 + gmst;
        const cl = Math.cos(lat);
        const nx = cl * Math.cos(lonEci), ny = Math.sin(lat), nz = -cl * Math.sin(lonEci);
        const x = nx * 1.008, y = ny * 1.008, z = nz * 1.008;

        const vx = cx - x, vy = cy - y, vz = cz - z;
        const vLen = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1.0;
        if ((nx * vx + ny * vy + nz * vz) / vLen < 0.12) continue;

        const clipW = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
        if (clipW <= 0.01) continue;
        const sx = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / clipW * 0.5 + 0.5) * w;
        const sy = (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / clipW * 0.5) * h;
        const d2 = (sx - cssX) * (sx - cssX) + (sy - cssY) * (sy - cssY);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    zoomBy(factor) {
      this._applyZoomFactor(factor);
    }

    getCameraAltitudeKm() {
      if (this.viewMode === "hangar") return null;
      const rUnits = Math.hypot(this.camEye[0], this.camEye[1], this.camEye[2]);
      const bodyR = this.activeBody === "moon" ? 1737.4 : 6378.137;
      return Math.max(0, (rUnits - 1.0) * bodyR);
    }

    _getMaxPanRadius() {
      if (this.viewMode === "hangar") {
        const m = this.meshVAOsMax[this.hangarModelKey] || this.meshVAOsMax.iss;
        return Math.max(1.8, (m && m.boundRadius ? m.boundRadius : 2.5) * 1.25);
      }
      if (this.viewMode === "follow") {
        const mdlKey = this.selectedIdx >= 0 ? (this.sys.modelKeys[this.selectedIdx] || "buro1440") : "buro1440";
        const m = this.meshVAOsMax[mdlKey] || this.meshVAOsMax.buro1440;
        const worldR = this._getFollowHeroScale(mdlKey) * (m && m.boundRadius ? m.boundRadius : 2.5);
        return Math.max(0.12, worldR * 3.8);
      }
      return this.activeBody === "moon" ? 5.5 : 7.5;
    }

    isPanned() {
      const thresh = this.viewMode === "follow" ? 0.004 : 0.035;
      const p = this.targetPanOffset;
      return (p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) > (thresh * thresh);
    }

    _notifyPanState(force = false) {
      const panned = this.isPanned();
      if (force || panned !== this._lastNotifiedPanned) {
        this._lastNotifiedPanned = panned;
        if (this.onPanStateChange) this.onPanStateChange(panned, this.panMode);
      }
    }

    setPanMode(enabled) {
      const next = !!enabled;
      const turnedOff = this.panMode && !next;
      this.panMode = next;
      if (turnedOff) {
        this.resetPan(false);
      }
      if (this.canvas && !this.pinPickMode) {
        this.canvas.style.cursor = this.panMode ? "grab" : "";
      }
      this._notifyPanState(true);
    }

    resetPan(instant = false) {
      this.targetPanOffset[0] = 0;
      this.targetPanOffset[1] = 0;
      this.targetPanOffset[2] = 0;
      if (instant) {
        this.panOffset[0] = 0;
        this.panOffset[1] = 0;
        this.panOffset[2] = 0;
      }
      this._notifyPanState();
    }

    _applyScreenPan(dxPx, dyPx) {
      if (this.bodyTransition) return;
      const h = Math.max(1, this.viewportH || window.innerHeight || 800);
      const fovRad = ((this._fovDeg || 40.0) * Math.PI) / 180.0;
      const worldPerPx = (2.0 * this.camDist * Math.tan(fovRad * 0.5)) / h;

      const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
      const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);

      // Camera right = (cy, 0, -sy), camera up = (-sy*sp, cp, -cy*sp)
      const moveX = -dxPx * worldPerPx;
      const moveY = dyPx * worldPerPx;

      let nx = this.targetPanOffset[0] + cy * moveX + (-sy * sp) * moveY;
      let ny = this.targetPanOffset[1] + cp * moveY;
      let nz = this.targetPanOffset[2] + (-sy) * moveX + (-cy * sp) * moveY;

      const maxR = this._getMaxPanRadius();
      const len = Math.hypot(nx, ny, nz);
      if (len > maxR && len > 1e-6) {
        const s = maxR / len;
        nx *= s;
        ny *= s;
        nz *= s;
      }
      this.targetPanOffset[0] = nx;
      this.targetPanOffset[1] = ny;
      this.targetPanOffset[2] = nz;
      this._notifyPanState();
    }

    _applyZoomFactor(factor) {
      if (this.bodyTransition) return;
      if (this.viewMode === "follow") {
        const mdlKey = this.selectedIdx >= 0 ? this.sys.modelKeys[this.selectedIdx] : "buro1440";
        const minFollow = this._getFollowMinDist(mdlKey);
        this.targetDist = Math.max(minFollow, Math.min(2.8, this.targetDist * factor));
      } else if (this.viewMode === "hangar") {
        this.targetDist = Math.max(0.55, Math.min(8.5, this.targetDist * factor));
      } else {
        const issIdx = this.sys.noradToIndex.has(25544) ? this.sys.noradToIndex.get(25544) : -1;
        const panR = Math.hypot(this.targetPanOffset[0], this.targetPanOffset[1], this.targetPanOffset[2]);
        const baseMin = this.selectedIdx === issIdx ? 1.155 : 1.12;
        // When focus is panned off-planet, allow zooming closely into orbital shells in cross-section!
        const minGlobe = panR > 1.08 ? Math.max(0.28, baseMin - (panR - 1.08) * 0.85) : baseMin;
        const maxGlobe = this.activeBody === "moon" ? 68.0 : 22.0;
        this.targetDist = Math.max(minGlobe, Math.min(maxGlobe, this.targetDist * factor));
      }
    }

    _bindControls() {
      const c = this.canvas;
      let dragging = false;
      let dragAction = "rotate"; // "rotate" | "pan"
      let moved = false;
      let spaceHeld = false;
      let startX = 0, startY = 0, lastX = 0, lastY = 0;
      const activePointers = new Map();
      let lastPinchDist = 0;
      let lastMidX = 0, lastMidY = 0;

      // Hold Spacebar for instant Figma/Photoshop-style hand panning on MacBook trackpads!
      window.addEventListener("keydown", (e) => {
        if (e.code !== "Space") return;
        const tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "SELECT") return;
        e.preventDefault();
        if (!spaceHeld) {
          spaceHeld = true;
          if (!dragging && !this.pinPickMode) c.style.cursor = this.panMode ? "" : "grab";
        }
      });
      window.addEventListener("keyup", (e) => {
        if (e.code === "Space") {
          spaceHeld = false;
          if (!dragging && !this.pinPickMode) c.style.cursor = this.panMode ? "grab" : "";
        }
      });
      window.addEventListener("blur", () => { spaceHeld = false; });

      c.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.contextLost = true;
      });
      c.addEventListener("webglcontextrestored", () => {
        this.contextLost = false;
      });

      // Suppress native context menu on 3D canvas so Right-Click Drag smoothly pans the camera
      c.addEventListener("contextmenu", (e) => {
        e.preventDefault();
      });

      c.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1 && e.button !== 2) return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 1) {
          dragging = true;
          moved = false;
          const modPressed = e.shiftKey || e.altKey || spaceHeld;
          const wantPan = (e.button === 2 || e.button === 1) ? true : (this.panMode ? !modPressed : modPressed);
          dragAction = wantPan ? "pan" : "rotate";
          this.isPanning = wantPan;
          if (wantPan) c.style.cursor = "grabbing";
          startX = lastX = e.clientX;
          startY = lastY = e.clientY;
        } else if (activePointers.size === 2) {
          dragging = false;
          moved = true;
          this.isPanning = true;
          const pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
          lastMidX = (pts[0].x + pts[1].x) * 0.5;
          lastMidY = (pts[0].y + pts[1].y) * 0.5;
        }
        if (typeof c.setPointerCapture === "function") c.setPointerCapture(e.pointerId);
      });

      c.addEventListener("pointermove", (e) => {
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
          const midX = (pts[0].x + pts[1].x) * 0.5;
          const midY = (pts[0].y + pts[1].y) * 0.5;
          if (lastPinchDist > 1) {
            this._applyZoomFactor(lastPinchDist / d);
          }
          const mdx = midX - lastMidX;
          const mdy = midY - lastMidY;
          if (Math.abs(mdx) > 0.25 || Math.abs(mdy) > 0.25) {
            this._applyScreenPan(mdx, mdy);
          }
          lastPinchDist = d;
          lastMidX = midX;
          lastMidY = midY;
          return;
        }

        if (dragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          if (Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;

          if (dragAction === "pan") {
            this._applyScreenPan(dx, dy);
          } else {
            const sens = this.viewMode === "globe" ? 0.0052 * Math.min(1.2, this.camDist * 0.36) : 0.0068;
            this.targetYaw -= dx * sens;
            this.targetPitch = Math.max(-1.48, Math.min(1.48, this.targetPitch + dy * sens));
          }
        } else if (this.viewMode === "hangar") {
          this._hangarHoverDirty = true;
          this._hangarHoverX = e.clientX;
          this._hangarHoverY = e.clientY;
        } else if (this.viewMode !== "hangar") {
          if (this.pinPickMode) {
            c.style.cursor = "crosshair";
          } else if (this.panMode) {
            c.style.cursor = "grab";
          } else {
            // Defer pickSatellite to the next animation frame (1x/frame instead of 500Hz raw mouse events!)
            this._hoverDirty = true;
            this._hoverMx = e.clientX;
            this._hoverMy = e.clientY;
            this._hoverClientX = e.clientX;
            this._hoverClientY = e.clientY;
          }
        }
      });

      const endDrag = (e) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) {
          lastPinchDist = 0;
          if (!dragging) this.isPanning = false;
        }
        if (!dragging) return;
        const wasRightOrMid = (e.pointerType === "mouse" && e.button !== 0);
        dragging = false;
        this.isPanning = false;
        if (!this.pinPickMode) {
          c.style.cursor = this.panMode ? "grab" : (this.viewMode === "hangar" ? "grab" : "");
        }
        if (wasRightOrMid) return;
        if (!moved && this.viewMode === "hangar") {
          const pid = this.pickHangarPart(e.clientX, e.clientY);
          this.hangarSelectedPartId = pid > 0 ? pid : 0;
          if (this.onHangarPartSelect) this.onHangarPartSelect(this.hangarModelKey, this.hangarSelectedPartId);
          return;
        }
        if (!moved && this.viewMode !== "hangar" && !this.bodyTransition) {
          const mx = e.clientX;
          const my = e.clientY;
          if (this.pinPickMode) {
            const geo = this.screenToEarthLatLon(mx, my, this.lastRenderJd);
            if (geo && this.onEarthPick) this.onEarthPick(geo.latDeg, geo.lonDeg);
            return;
          }
          const hit = this.pickSatellite(mx, my, 18);
          if (hit >= 0) {
            if (this.onSelect) this.onSelect(hit);
          } else {
            const gcHit = this.pickGroundCenter(mx, my, 18);
            if (gcHit >= 0 && this.onGroundCenterClick) {
              this.onGroundCenterClick(gcHit);
            } else {
              const compBody = this.pickCompanionBody(mx, my);
              if (compBody && this.onCompanionClick) {
                this.onCompanionClick(compBody);
              } else if (this.allowClickPinOnGlobe) {
                const geo = this.screenToEarthLatLon(mx, my, this.lastRenderJd);
                if (geo && this.onEarthPick) this.onEarthPick(geo.latDeg, geo.lonDeg);
              }
            }
          }
        }
      };
      c.addEventListener("pointerup", endDrag);
      c.addEventListener("pointercancel", (e) => {
        activePointers.delete(e.pointerId);
        dragging = false;
        this.isPanning = false;
        lastPinchDist = 0;
      });

      // Double-click on empty space smoothly re-centers panned camera focus
      c.addEventListener("dblclick", (e) => {
        if (!this.isPanned() || this.bodyTransition) return;
        if (this.viewMode === "hangar") {
          const pid = this.pickHangarPart(e.clientX, e.clientY);
          if (pid > 0) return;
        } else {
          if (this.pickSatellite(e.clientX, e.clientY, 18) >= 0) return;
          if (this.pickGroundCenter(e.clientX, e.clientY, 18) >= 0) return;
          if (this.pickCompanionBody(e.clientX, e.clientY)) return;
        }
        this.resetPan(false);
        if (this.onPanRecenter) this.onPanRecenter();
      });

      c.addEventListener("wheel", (e) => {
        e.preventDefault();
        // Keep macOS trackpad 2-finger swipe = Zoom, and support trackpad pinch (ctrlKey) cleanly
        const mult = e.ctrlKey ? 0.0048 : 0.0011;
        this._applyZoomFactor(Math.exp(e.deltaY * mult));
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

    _stepPerformanceGovernor(dtRealSec) {
      const ms = dtRealSec * 1000.0;
      if (ms > 1.0 && ms < 250.0) {
        this.emaFrameMs = this.emaFrameMs * 0.92 + ms * 0.08;
      }
      if (this.governorCooldown > 0) {
        this.governorCooldown -= dtRealSec;
        return;
      }
      if (this.emaFrameMs > 44.0 && this.dprScale > 0.72) {
        this.dprScale = Math.max(0.72, this.dprScale - 0.12);
        this.resize();
        this.governorCooldown = 2.0;
      } else if (this.emaFrameMs < 16.5 && this.dprScale < 1.0) {
        this.dprScale = Math.min(1.0, this.dprScale + 0.10);
        this.resize();
        this.governorCooldown = 2.0;
      }
    }

    _getFollowHeroScale(modelKey) {
      const m = this.meshVAOsMax[modelKey] || this.meshVAOsMax.buro1440;
      return 0.0155 * (m.baseScale / 1.05);
    }

    _getFollowMinDist(modelKey) {
      const m = this.meshVAOsMax[modelKey] || this.meshVAOsMax.buro1440;
      const worldR = this._getFollowHeroScale(modelKey) * m.boundRadius;
      return Math.max(0.045, worldR * 1.18);
    }

    setMode(mode, satIndex = -1) {
      this.viewMode = mode;
      this.resetPan(mode === "hangar");
      if (mode === "follow" && satIndex >= 0) {
        this.selectedIdx = satIndex;
        const mdlKey = this.sys.modelKeys[satIndex] || "buro1440";
        this.targetDist = this._getFollowMinDist(mdlKey) * 2.35;
        this.targetPitch = 0.34;
      } else if (mode === "hangar") {
        const isStation = this.hangarModelKey === "iss" || this.hangarModelKey === "tiangong";
        this.targetDist = this.hangarModelKey === "iss" ? 4.65 : (isStation ? 4.20 : 3.50);
        this.targetPitch = 0.34;
        this.targetYaw = -0.62;
      } else if (mode === "globe") {
        if (this.targetDist < 1.25) this.targetDist = 2.95;
      }
    }

    /** Switch central celestial body ("earth" <-> "moon") & swap orbital catalog buffers */
    setActiveBody(bodyId, newSys) {
      this.activeBody = bodyId === "moon" ? "moon" : "earth";
      this.resetPan(true);
      if (newSys) this.sys = newSys;
      this.selectedIdx = -1;
      this.hoveredIdx = -1;
      this.hoveredCompanion = null;
      this.userLocation = null;
      this.activeCommLinkIndices = [];
      this._cachedOrbitIdx = -1;
      this.syncCatalogBuffers();
      this._initAltitudeScaleGeometry();
    }

    /** Cinematic 1.75s spacecraft fly-to transition between Earth and Moon (depart -> warp -> brake into orbit!) */
    flyToBody(targetBody, onMidpointSwap) {
      if (targetBody === this.activeBody && !this.bodyTransition) return;
      if (this.viewMode === "follow" || this.viewMode === "hangar") this.viewMode = "globe";
      this.resetPan(false);

      // Aim camera directly toward the distant companion body during Stage 1 approach!
      const jd = this.lastRenderJd;
      const mDir = window.OrbitalMath.moonDirectionInto(jd, this._moonDir);
      const tx = targetBody === "moon" ? mDir[0] : -mDir[0];
      const ty = targetBody === "moon" ? mDir[1] : -mDir[1];
      const tz = targetBody === "moon" ? mDir[2] : -mDir[2];
      const aimYaw = normalizeAngleDiff(Math.atan2(-tx, -tz), this.camYaw);
      const aimPitch = Math.max(-1.38, Math.min(1.38, -Math.asin(Math.max(-0.98, Math.min(0.98, ty)))));

      // Arrival framing: showcase the sunlit crescent / near side cleanly with distant Earth/Moon visible
      const sunDir = window.OrbitalMath.sunDirectionInto(jd, this._sunDir);
      const arrYawBase = Math.atan2(sunDir[0], sunDir[2]) + (targetBody === "moon" ? -0.58 : -0.68);

      this.bodyTransition = {
        targetBody,
        elapsed: 0.0,
        duration: 1.75,
        swapped: false,
        onMidpointSwap,
        startYaw: this.camYaw,
        startPitch: this.camPitch,
        startDist: this.camDist,
        aimYaw,
        aimPitch,
        arrYaw: arrYawBase,
        arrPitch: targetBody === "moon" ? 0.24 : 0.43,
        arrStartDist: targetBody === "moon" ? 13.5 : 22.0,
        arrEndDist: targetBody === "moon" ? 3.25 : 15.6
      };
      this.selectedIdx = -1;
      this.hoveredIdx = -1;
      this.hoveredCompanion = null;
    }

    /** Screen-space hit test for clicking or hovering the distant 3D Moon (from Earth) or 3D Earth (from Moon) */
    pickCompanionBody(cssX, cssY) {
      const h = this._companionHit;
      if (!h || !h.active || !h.body) return null;
      const hitR = Math.max(24, h.sr * 1.28);
      const dx = cssX - h.sx, dy = cssY - h.sy;
      if (dx * dx + dy * dy <= hitR * hitR) return h.body;
      return null;
    }

    flyToGeoLocation(latDeg, lonDeg, jd) {
      this.userLocation = { latDeg, lonDeg };
      if (this.viewMode === "follow" || this.viewMode === "hangar") this.viewMode = "globe";
      this.resetPan(false);
      const spinRad = this.sys.getBodyRotationRad ? this.sys.getBodyRotationRad(jd) : window.OrbitalMath.gmstFromJd(jd);
      const lat = (latDeg * Math.PI) / 180.0;
      const lonEci = (lonDeg * Math.PI) / 180.0 + spinRad;
      const desiredYaw = Math.atan2(Math.cos(lat) * Math.cos(lonEci), -Math.cos(lat) * Math.sin(lonEci));
      this.targetYaw = normalizeAngleDiff(desiredYaw, this.camYaw);
      this.targetPitch = Math.max(-1.42, Math.min(1.42, lat));
      this.targetDist = 2.25;
    }

    /** Gently rotate & zoom to a geographic landmark without overwriting the observer Pin */
    focusOnGeoLocation(latDeg, lonDeg, jd, dist = 2.65) {
      if (this.viewMode === "follow" || this.viewMode === "hangar") this.viewMode = "globe";
      this.resetPan(false);
      const spinRad = this.sys.getBodyRotationRad ? this.sys.getBodyRotationRad(jd) : window.OrbitalMath.gmstFromJd(jd);
      const lat = (latDeg * Math.PI) / 180.0;
      const lonEci = (lonDeg * Math.PI) / 180.0 + spinRad;
      const desiredYaw = Math.atan2(Math.cos(lat) * Math.cos(lonEci), -Math.cos(lat) * Math.sin(lonEci));
      this.targetYaw = normalizeAngleDiff(desiredYaw, this.camYaw);
      this.targetPitch = Math.max(-1.42, Math.min(1.42, lat));
      this.targetDist = Math.min(this.camDist, dist);
    }

    /** Project surface landmarks (ITU & Mission Control Centers) to screen CSS pixels (zero-GC) */
    getGroundCenterProjections(centers, jd) {
      if (!this._gcProjs) this._gcProjs = [];
      const out = this._gcProjs;
      const n = centers ? centers.length : 0;
      while (out.length < n) out.push({ visible: false, x: 0, y: 0 });

      const show =
        this.activeBody === "earth" &&
        this.viewMode !== "hangar" &&
        !this.bodyTransition &&
        this.layers.groundCenters &&
        this.camDist < 34.0;

      if (!show || !n) {
        for (let i = 0; i < out.length; i++) out[i].visible = false;
        return out;
      }

      const gmst = window.OrbitalMath.gmstFromJd(jd);
      const vp = this.mViewProj;
      const cx = this.camEye[0], cy = this.camEye[1], cz = this.camEye[2];
      const w = this.viewportW || 1, h = this.viewportH || 1;
      const r = 1.006;

      for (let i = 0; i < n; i++) {
        const c = centers[i];
        const p = out[i];
        const lat = (c.lat * Math.PI) / 180.0;
        const lonEci = (c.lon * Math.PI) / 180.0 + gmst;
        const cl = Math.cos(lat);
        const nx = cl * Math.cos(lonEci);
        const ny = Math.sin(lat);
        const nz = -cl * Math.sin(lonEci);
        const x = nx * r, y = ny * r, z = nz * r;

        // Front-hemisphere occlusion (hide behind Earth and right on the limb)
        const vx = cx - x, vy = cy - y, vz = cz - z;
        const vLen = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1.0;
        const facing = (nx * vx + ny * vy + nz * vz) / vLen;
        if (facing < 0.14) {
          p.visible = false;
          continue;
        }

        const clipW = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
        if (clipW <= 0.01) {
          p.visible = false;
          continue;
        }
        const ndcX = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / clipW;
        const ndcY = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / clipW;
        if (ndcX < -1.04 || ndcX > 1.04 || ndcY < -1.04 || ndcY > 1.04) {
          p.visible = false;
          continue;
        }
        p.visible = true;
        p.x = (ndcX * 0.5 + 0.5) * w;
        p.y = (0.5 - ndcY * 0.5) * h;
      }
      return out;
    }

    resetOrientation(jd) {
      if (this.viewMode === "follow") this.viewMode = "globe";
      this.resetPan(false);
      if (this.viewMode === "hangar") {
        this.targetYaw = normalizeAngleDiff(-0.62, this.camYaw);
        this.targetPitch = 0.34;
        this.targetDist = this.hangarModelKey === "iss" ? 4.65 : 3.50;
        return;
      }
      const spinRad = this.sys.getBodyRotationRad ? this.sys.getBodyRotationRad(jd) : window.OrbitalMath.gmstFromJd(jd);
      const lonDeg = this.userLocation ? this.userLocation.lonDeg : (this.activeBody === "moon" ? 0.0 : 37.62);
      const lonEci = (lonDeg * Math.PI) / 180.0 + spinRad;
      const desiredYaw = Math.atan2(Math.cos(lonEci), -Math.sin(lonEci));
      this.targetYaw = normalizeAngleDiff(desiredYaw, this.camYaw);
      this.targetPitch = this.activeBody === "moon" ? 0.24 : 0.43;
      this.targetDist = this.activeBody === "moon" ? 3.25 : 15.6;
    }

    focusOnSatellite(satIndex, enterFollow = false) {
      if (satIndex < 0 || satIndex >= this.sys.count) return;
      this.selectedIdx = satIndex;
      this.resetPan(false);
      const p3 = satIndex * 3;
      const px = this.sys.positions[p3], py = this.sys.positions[p3 + 1], pz = this.sys.positions[p3 + 2];
      const r = Math.sqrt(px * px + py * py + pz * pz) || 1.1;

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
        const maxFocus = this.activeBody === "moon" ? 58.0 : 9.5;
        this.targetDist = satIndex === issIdx ? 1.72 : Math.max(2.10, Math.min(maxFocus, r * 1.38));
      }
    }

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
      const dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1.0;
      dx /= dl; dy /= dl; dz /= dl;

      const ex = this.camEye[0], ey = this.camEye[1], ez = this.camEye[2];
      const b = ex * dx + ey * dy + ez * dz;
      const c = ex * ex + ey * ey + ez * ez - 1.0;
      const disc = b * b - c;
      if (disc < 0.0) return null;
      const t = -b - Math.sqrt(disc);
      if (t <= 0.0) return null;

      const hx = ex + t * dx, hy = ey + t * dy, hz = ez + t * dz;
      const spinRad = this.sys.getBodyRotationRad ? this.sys.getBodyRotationRad(jd) : window.OrbitalMath.gmstFromJd(jd);
      const latDeg = (Math.asin(Math.max(-1.0, Math.min(1.0, hy))) * 180.0) / Math.PI;
      const ra = Math.atan2(-hz, hx);
      let lonDeg = (((ra - spinRad) * 180.0) / Math.PI) % 360.0;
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
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ptsFloat4, 0, count * 4);
      gl.drawArrays(mode, 0, count);
    }

    _getLodBank(lodKey) {
      if (lodKey === "max") return this.meshVAOsMax;
      if (lodKey === "high") return this.meshVAOsHigh;
      return this.meshVAOsNormal;
    }

    _drawSpacecraftMesh(modelKey, lodKey, worldMat, solarAngle, timeSec) {
      const gl = this.gl;
      const bank = this._getLodBank(lodKey);
      const m = bank[modelKey] || bank.buro1440;
      gl.uniform1i(this.uPbr.uUseInstancing, 0);
      gl.uniformMatrix4fv(this.uPbr.uModel, false, worldMat);
      gl.uniform1f(this.uPbr.uSolarAngle, solarAngle);
      gl.uniform2f(this.uPbr.uSolarPivot, m.solarPivot[0], m.solarPivot[1]);
      gl.uniform1f(this.uPbr.uTimeSec, timeSec);
      if (m.albedoTex) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, m.albedoTex);
        gl.uniform1i(this.uPbr.uHasAlbedoTex, 1);
      } else {
        gl.uniform1i(this.uPbr.uHasAlbedoTex, 0);
      }
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }

    _renderMoonMesh(viewProjMat, modelMat, sunDir, camPos, earthDir, isHero) {
      const gl = this.gl;
      gl.useProgram(this.progMoon);
      gl.uniformMatrix4fv(this.uMoon.uViewProj, false, viewProjMat);
      gl.uniformMatrix4fv(this.uMoon.uModel, false, modelMat);
      gl.uniform3fv(this.uMoon.uSunDir, sunDir);
      gl.uniform3fv(this.uMoon.uCamPos, camPos);
      gl.uniform3fv(this.uMoon.uEarthDir, earthDir);
      gl.uniform1i(this.uMoon.uHasMoonTex, this.hasMoonTex ? 1 : 0);
      gl.uniform1i(this.uMoon.uIsHero, isHero ? 1 : 0);
      gl.uniform1i(this.uMoon.uShowGraticule, isHero && this.layers.graticule ? 1 : 0);

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, this.texMoon);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, this.texMoonBump);

      if (isHero) {
        gl.bindVertexArray(this.vaoEarth);
        gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);
      } else {
        gl.bindVertexArray(this.vaoSphereLow);
        gl.drawElements(gl.TRIANGLES, this.sphereLowIndexCount, gl.UNSIGNED_INT, 0);
      }
    }

    /** Draw deep-space baked Milky Way Cubemap + Stars + Clickable Companion (Moon or Earth!) + Solar Corona */
    _renderDeepSpaceBackdrop(jd, sunDir, useDepthTest, gmst = 0, timeSec = 0) {
      const gl = this.gl;
      gl.depthMask(false);
      if (useDepthTest) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
      } else {
        gl.disable(gl.DEPTH_TEST);
      }

      // 1A. Baked Milky Way Skybox Cubemap (1 lookup per pixel vs old 200 hashes/pixel!)
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.useProgram(this.progSkybox);
      gl.uniformMatrix4fv(this.uSkybox.uViewProjNoTrans, false, this.mViewProjNoTrans);
      gl.uniform3fv(this.uSkybox.uSunDir, sunDir);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.texSkyCube);
      gl.bindVertexArray(this.vaoSphereLow);
      gl.drawElements(gl.TRIANGLES, this.sphereLowIndexCount, gl.UNSIGNED_INT, 0);

      // 1B. 18,000-Star Field
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(this.progStar);
      gl.uniformMatrix4fv(this.uStar.uViewProjNoTrans, false, this.mViewProjNoTrans);
      gl.uniform1f(this.uStar.uDpr, this.dpr);
      gl.bindVertexArray(this.vaoStar);
      gl.drawArrays(gl.POINTS, 0, this.starCount);

      // 1C. Clickable Companion Body: 8K 3D Moon (when at Earth) OR 8K 3D Earthrise (when at Moon)!
      const mDir = window.OrbitalMath.moonDirectionInto(jd, this._moonDir);
      const isMoonMode = this.activeBody === "moon" && this.viewMode !== "hangar";
      const compBody = isMoonMode ? "earth" : "moon";
      const cxDir = isMoonMode ? -mDir[0] : mDir[0];
      const cyDir = isMoonMode ? -mDir[1] : mDir[1];
      const czDir = isMoonMode ? -mDir[2] : mDir[2];

      let compDist = isMoonMode ? 36.0 : 38.0;
      const compRadius = isMoonMode ? 3.45 : 1.32;

      // During Stage 1 of spacecraft flight, rush the target Moon/Earth straight toward the camera!
      if (this.bodyTransition && !this.bodyTransition.swapped && this.bodyTransition.targetBody === compBody) {
        const p1 = Math.min(1.0, this.bodyTransition.elapsed / (this.bodyTransition.duration * 0.5));
        const easeIn = p1 * p1 * p1;
        const closeDist = isMoonMode ? 7.2 : 3.2;
        compDist = compDist * Math.pow(closeDist / compDist, easeIn);
      }

      const tx = cxDir * compDist, ty = cyDir * compDist, tz = czDir * compDist;

      // Project companion center & screen radius for click/hover picking!
      this._companionHit.active = false;
      if (this.viewMode !== "hangar" && !this.bodyTransition) {
        const vpNT = this.mViewProjNoTrans;
        const cw = vpNT[3] * tx + vpNT[7] * ty + vpNT[11] * tz + vpNT[15];
        if (cw > 0.2) {
          const nx = (vpNT[0] * tx + vpNT[4] * ty + vpNT[8] * tz + vpNT[12]) / cw;
          const ny = (vpNT[1] * tx + vpNT[5] * ty + vpNT[9] * tz + vpNT[13]) / cw;
          if (nx > -1.08 && nx < 1.08 && ny > -1.08 && ny < 1.08) {
            const sx = (nx * 0.5 + 0.5) * this.viewportW;
            const sy = (0.5 - ny * 0.5) * this.viewportH;
            const sr = (compRadius / (compDist * Math.tan((this._fovDeg * 0.5) * Math.PI / 180.0))) * (this.viewportH * 0.5);
            const gW = this.mViewProj[15] || 1.0;
            const gSx = ((this.mViewProj[12] / gW) * 0.5 + 0.5) * this.viewportW;
            const gSy = (0.5 - (this.mViewProj[13] / gW) * 0.5) * this.viewportH;
            const gSr = (1.0 / (Math.max(1.05, this.camDist) * Math.tan((this._fovDeg * 0.5) * Math.PI / 180.0))) * (this.viewportH * 0.5);
            if (Math.hypot(sx - gSx, sy - gSy) > gSr * 0.92) {
              this._companionHit.active = true;
              this._companionHit.body = compBody;
              this._companionHit.sx = sx;
              this._companionHit.sy = sy;
              this._companionHit.sr = sr;
            }
          }
        }
      }

      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      if (!isMoonMode) {
        const moonSpin = window.OrbitalMath.moonSpinAngleFromJd(jd);
        const mc = this._mCompanion;
        mat4RotateY(mc, moonSpin);
        for (let k = 0; k < 12; k++) mc[k] *= compRadius;
        mc[12] = tx; mc[13] = ty; mc[14] = tz; mc[15] = 1.0;
        this._earthDirFromMoon[0] = -mDir[0];
        this._earthDirFromMoon[1] = -mDir[1];
        this._earthDirFromMoon[2] = -mDir[2];
        this._renderMoonMesh(this.mViewProjNoTrans, mc, sunDir, [0, 0, 0], this._earthDirFromMoon, false);

        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(this.progStar);
        const mv = this.sunVertBuf;
        mv[0] = cxDir * (compDist + 1.0); mv[1] = cyDir * (compDist + 1.0); mv[2] = czDir * (compDist + 1.0);
        mv[3] = 0.24; mv[4] = 0.29; mv[5] = 0.38; mv[6] = this.hoveredCompanion === "moon" ? 26.0 : 14.0;
        gl.bindVertexArray(this.vaoSun);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSun);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, mv);
        gl.drawArrays(gl.POINTS, 0, 1);
      } else {
        const mc = this._mCompanion;
        mat4RotateY(mc, gmst);
        for (let k = 0; k < 12; k++) mc[k] *= compRadius;
        mc[12] = tx; mc[13] = ty; mc[14] = tz; mc[15] = 1.0;

        gl.useProgram(this.progEarth);
        gl.uniformMatrix4fv(this.uEarth.uViewProj, false, this.mViewProjNoTrans);
        gl.uniformMatrix4fv(this.uEarth.uModel, false, mc);
        gl.uniform1i(this.uEarth.uEarthUltra, this.graphics.earthDetail === "ultra" ? 1 : 0);
        gl.uniform1i(this.uEarth.uOpticalFx, this.graphics.opticalFx ? 1 : 0);
        gl.uniform1i(this.uEarth.uShowClouds, this.layers.clouds ? 1 : 0);
        gl.uniform1i(this.uEarth.uShowNightLights, this.layers.nightLights ? 1 : 0);
        gl.uniform1i(this.uEarth.uShowGraticule, 0);
        gl.uniform3fv(this.uEarth.uSunDir, sunDir);
        gl.uniform3f(this.uEarth.uCamPos, 0, 0, 0);
        gl.uniform1f(this.uEarth.uCloudDrift, this.cloudDrift);
        gl.uniform1f(this.uEarth.uTimeSec, timeSec);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texDay);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.texMaps);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.texNight);
        gl.bindVertexArray(this.vaoSphereLow);
        gl.drawElements(gl.TRIANGLES, this.sphereLowIndexCount, gl.UNSIGNED_INT, 0);

        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(this.progStar);
        const ev = this.sunVertBuf;
        ev[0] = cxDir * (compDist + 1.0); ev[1] = cyDir * (compDist + 1.0); ev[2] = czDir * (compDist + 1.0);
        ev[3] = 0.22; ev[4] = 0.56; ev[5] = 1.0; ev[6] = this.hoveredCompanion === "earth" ? 42.0 : 28.0;
        gl.bindVertexArray(this.vaoSun);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSun);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, ev);
        gl.drawArrays(gl.POINTS, 0, 1);
      }

      // 1D. Solar Corona Disc
      if (this.graphics.opticalFx) {
        const sv = this.sunVertBuf;
        sv[0] = sunDir[0] * 50.0; sv[1] = sunDir[1] * 50.0; sv[2] = sunDir[2] * 50.0;
        sv[3] = 1.0; sv[4] = 0.95; sv[5] = 0.85; sv[6] = 74.0;
        gl.bindVertexArray(this.vaoSun);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSun);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sv);
        gl.drawArrays(gl.POINTS, 0, 1);
      }
      gl.depthFunc(gl.LESS);
    }

    render(jd, dtRealSec, timeSec) {
      if (this.contextLost) return null;
      this.lastRenderJd = jd;
      this._stepPerformanceGovernor(dtRealSec);

      const gl = this.gl;
      const gmst = window.OrbitalMath.gmstFromJd(jd);
      const spinRad = this.sys.getBodyRotationRad ? this.sys.getBodyRotationRad(jd) : gmst;
      const sunDir = window.OrbitalMath.sunDirectionInto(jd, this._sunDir);
      this.cloudDrift = (this.cloudDrift + dtRealSec * 0.00038) % 1.0;

      // Cinematic Spacecraft Flight Transition between Earth and Moon ("жух!")
      let fovDeg = 40.0;
      if (this.bodyTransition) {
        const tr = this.bodyTransition;
        tr.elapsed += dtRealSec;
        const u = Math.min(1.0, tr.elapsed / tr.duration);
        fovDeg = 40.0 + 24.0 * Math.sin(u * Math.PI);

        if (u < 0.5) {
          const p = u / 0.5;
          const ease = p * p * (3.0 - 2.0 * p);
          this.camYaw = tr.startYaw + (tr.aimYaw - tr.startYaw) * ease;
          this.camPitch = tr.startPitch + (tr.aimPitch - tr.startPitch) * ease;
          this.camDist = tr.startDist + (Math.max(tr.startDist * 1.45, 9.0) - tr.startDist) * (p * p);
          this.targetYaw = this.camYaw;
          this.targetPitch = this.camPitch;
          this.targetDist = this.camDist;
        } else {
          if (!tr.swapped) {
            tr.swapped = true;
            if (typeof tr.onMidpointSwap === "function") tr.onMidpointSwap(tr.targetBody);
            this.camYaw = tr.arrYaw - 0.55;
            this.camPitch = tr.arrPitch + 0.14;
            this.camDist = tr.arrStartDist;
            this.camTarget[0] = this.camTarget[1] = this.camTarget[2] = 0;
          }
          const p = (u - 0.5) / 0.5;
          const easeOut = 1.0 - Math.pow(1.0 - p, 3.0);
          this.camYaw = (tr.arrYaw - 0.55) + 0.55 * easeOut;
          this.camPitch = (tr.arrPitch + 0.14) - 0.14 * easeOut;
          this.camDist = tr.arrStartDist + (tr.arrEndDist - tr.arrStartDist) * easeOut;
          this.targetYaw = tr.arrYaw;
          this.targetPitch = tr.arrPitch;
          this.targetDist = tr.arrEndDist;
        }
        if (u >= 1.0) {
          this.camYaw = tr.arrYaw;
          this.camPitch = tr.arrPitch;
          this.camDist = tr.arrEndDist;
          this.bodyTransition = null;
          fovDeg = 40.0;
        }
      } else {
        const damp = 1.0 - Math.exp(-dtRealSec * 10.5);
        this.camYaw += (this.targetYaw - this.camYaw) * damp;
        this.camPitch += (this.targetPitch - this.camPitch) * damp;
        this.camDist += (this.targetDist - this.camDist) * damp;
      }
      this._fovDeg = fovDeg;

      const dampT = 1.0 - Math.exp(-dtRealSec * 10.5);
      let selState = null;
      if (this.selectedIdx >= 0 && this.selectedIdx < this.sys.count) {
        selState = this.sys.getSatelliteState(this.selectedIdx, jd);
      }

      // Soft auto-centering when zooming far out (prevents losing the planet/spacecraft at overview scale!)
      if (!this.isPanning && !this.bodyTransition) {
        const tp = this.targetPanOffset;
        const tpLenSq = tp[0] * tp[0] + tp[1] * tp[1] + tp[2] * tp[2];
        if (tpLenSq > 1e-8) {
          let decayRate = 0.0;
          if (this.viewMode === "globe") {
            const softStart = this.activeBody === "moon" ? 9.0 : 12.5;
            const softFull = this.activeBody === "moon" ? 19.0 : 20.5;
            if (this.targetDist > softStart) {
              const t = Math.min(1.0, (this.targetDist - softStart) / (softFull - softStart));
              decayRate = 1.1 + 4.8 * t * t;
            }
          } else if (this.viewMode === "hangar" && this.targetDist > 6.2) {
            const t = Math.min(1.0, (this.targetDist - 6.2) / 2.3);
            decayRate = 1.4 + 4.0 * t * t;
          }
          if (decayRate > 0.0) {
            const pull = Math.exp(-dtRealSec * decayRate);
            tp[0] *= pull;
            tp[1] *= pull;
            tp[2] *= pull;
            if (tp[0] * tp[0] + tp[1] * tp[1] + tp[2] * tp[2] < 1.6e-5) {
              tp[0] = tp[1] = tp[2] = 0;
            }
            this._notifyPanState();
          }
        }
      }

      this.panOffset[0] += (this.targetPanOffset[0] - this.panOffset[0]) * dampT;
      this.panOffset[1] += (this.targetPanOffset[1] - this.panOffset[1]) * dampT;
      this.panOffset[2] += (this.targetPanOffset[2] - this.panOffset[2]) * dampT;

      if (this.viewMode === "follow" && selState) {
        this.camTarget[0] = selState.pos[0] + this.panOffset[0];
        this.camTarget[1] = selState.pos[1] + this.panOffset[1];
        this.camTarget[2] = selState.pos[2] + this.panOffset[2];
      } else if (this.viewMode === "hangar") {
        this.camTarget[0] = this.panOffset[0];
        this.camTarget[1] = this.panOffset[1];
        this.camTarget[2] = this.panOffset[2];
      } else {
        this.camTarget[0] += (this.panOffset[0] - this.camTarget[0]) * dampT;
        this.camTarget[1] += (this.panOffset[1] - this.camTarget[1]) * dampT;
        this.camTarget[2] += (this.panOffset[2] - this.camTarget[2]) * dampT;
      }

      const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
      const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
      this.camEye[0] = this.camTarget[0] + this.camDist * cp * sy;
      this.camEye[1] = this.camTarget[1] + this.camDist * sp;
      this.camEye[2] = this.camTarget[2] + this.camDist * cp * cy;

      // Surface collision guard: camera eye smoothly glides above Earth/Moon atmosphere, never clips inside!
      if (this.viewMode !== "hangar") {
        const eyeR = Math.hypot(this.camEye[0], this.camEye[1], this.camEye[2]);
        const minEyeR = 1.045;
        if (eyeR < minEyeR && eyeR > 1e-5) {
          const push = minEyeR / eyeR;
          this.camEye[0] *= push;
          this.camEye[1] *= push;
          this.camEye[2] *= push;
        }
      }

      const aspect = (this.canvas.width || 1) / (this.canvas.height || 1);
      const zNear = this.viewMode === "follow" ? 0.002 : (this.camDist < 1.9 ? 0.003 : 0.030);
      const zFar = 140.0;
      mat4Perspective(this.mProj, fovDeg * Math.PI / 180.0, aspect, zNear, zFar);
      mat4LookAt(this.mView, this.camEye, this.camTarget, UP_VEC);
      mat4Multiply(this.mViewProj, this.mProj, this.mView);

      this.mViewNoTrans.set(this.mView);
      this.mViewNoTrans[12] = this.mViewNoTrans[13] = this.mViewNoTrans[14] = 0;
      mat4Multiply(this.mViewProjNoTrans, this.mProj, this.mViewNoTrans);

      // Process throttled 1x/frame pointer hover raycast (Satellites + Ground Centers + Distant Moon/Earth!)
      if (this._hoverDirty && this.viewMode !== "hangar" && !this.bodyTransition) {
        this._hoverDirty = false;
        const hit = this.pickSatellite(this._hoverMx, this._hoverMy, 15);
        const gcHit = hit < 0 ? this.pickGroundCenter(this._hoverMx, this._hoverMy, 16) : -1;
        const compHit = (hit < 0 && gcHit < 0) ? this.pickCompanionBody(this._hoverMx, this._hoverMy) : null;
        if (hit !== this.hoveredIdx) {
          this.hoveredIdx = hit;
          if (this.onHover) this.onHover(hit, this._hoverClientX, this._hoverClientY);
        } else if (hit >= 0 && this.onHover) {
          this.onHover(hit, this._hoverClientX, this._hoverClientY);
        }
        if (gcHit !== this.hoveredGroundCenterIdx) {
          this.hoveredGroundCenterIdx = gcHit;
          if (this.onGroundCenterHover) this.onGroundCenterHover(gcHit, this._hoverClientX, this._hoverClientY);
        } else if (gcHit >= 0 && this.onGroundCenterHover) {
          this.onGroundCenterHover(gcHit, this._hoverClientX, this._hoverClientY);
        }
        if (compHit !== this.hoveredCompanion) {
          this.hoveredCompanion = compHit;
          if (this.onCompanionHover) this.onCompanionHover(compHit, this._hoverClientX, this._hoverClientY);
        } else if (compHit && this.onCompanionHover) {
          this.onCompanionHover(compHit, this._hoverClientX, this._hoverClientY);
        }
        this.canvas.style.cursor = (hit >= 0 || gcHit >= 0 || compHit) ? "pointer" : (this.allowClickPinOnGlobe ? "crosshair" : "grab");
      }

      gl.clearColor(0.005, 0.008, 0.020, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // -----------------------------------------------------------------------
      // MODE BRANCH: 3D HANGAR (ALWAYS MAXIMUM DETAIL + SPACEWALKING COSMONAUT ON ISS!)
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

        // Early-Z Skybox + Stars + Moon behind Hangar Earth!
        this._renderDeepSpaceBackdrop(jd, sunDir, true, gmst, timeSec);

        if (this.graphics.earthDetail === "ultra" && this.layers.clouds) {
          gl.enable(gl.DEPTH_TEST);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          this._renderCloudShell(sunDir);
          gl.depthMask(true);
        }

        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.progPbr);
        gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
        gl.uniform3f(this.uPbr.uSunDir, 0.62, 0.58, 0.52);
        gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
        gl.uniform1i(this.uPbr.uIsHangar, 1);
        gl.uniform1i(this.uPbr.uPbrQuality, 2);
        gl.uniform1f(this.uPbr.uOverridePartId, 0.0);
        gl.uniform1f(this.uPbr.uHoverPartId, this.hangarHoverPartId);
        gl.uniform1f(this.uPbr.uSelectedPartId, this.hangarSelectedPartId);
        gl.uniform1f(this.uPbr.uTimeSec, timeSec);

        const slowSolar = Math.sin(timeSec * 0.40) * 0.42;
        this._lastHangarTimeSec = timeSec;
        this._lastHangarSolar = slowSolar;

        if (this.hangarModelKey === "orlan_mks" && this.evaRigVAOs) {
          mat4Identity(this.mSat);
          this._renderAnimatedEvaCosmonaut(this.mSat, timeSec, { standalone: true });
        } else {
          const specScale = (this.meshVAOsMax[this.hangarModelKey]?.baseScale || 1.0) * 0.56;
          mat4Identity(this.mSat);
          this.mSat[0] = this.mSat[5] = this.mSat[10] = specScale;
          this._drawSpacecraftMesh(this.hangarModelKey, "max", this.mSat, slowSolar, timeSec);

          if (this.hangarModelKey === "iss" && this.evaRigVAOs) {
            this._renderAnimatedEvaCosmonaut(this.mSat, timeSec, { overridePartId: 15.0 });
          }
        }

        // Render shared offscreen ID buffer ONCE per frame when hovering or displaying a silhouette contour!
        const needPick = this._hangarHoverDirty || this.hangarHoverPartId > 0 || this.hangarSelectedPartId > 0;
        if (needPick && this.progPick) {
          this._renderHangarPickBuffer();
          if (this._hangarHoverDirty) {
            this._hangarHoverDirty = false;
            const pid = this._readPickPixel(this._hangarHoverX, this._hangarHoverY);
            this.hangarHoverPartId = pid;
            this.canvas.style.cursor = pid > 0 ? "pointer" : "grab";
            if (this.onHangarPartHover) {
              this.onHangarPartHover(this.hangarModelKey, pid, this._hangarHoverX, this._hangarHoverY);
            }
          }
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, this.canvas.width, this.canvas.height);

          // Screen-space glowing silhouette contour outline strictly around hovered / selected part!
          if ((this.hangarHoverPartId > 0 || this.hangarSelectedPartId > 0) && this.progOutline && this._pickTex) {
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(this.progOutline);
            gl.activeTexture(gl.TEXTURE7);
            gl.bindTexture(gl.TEXTURE_2D, this._pickTex);
            gl.uniform2f(this.uOutline.uTexelSize, 1.0 / this._pickW, 1.0 / this._pickH);
            gl.uniform1f(this.uOutline.uHoverPartId, this.hangarHoverPartId);
            gl.uniform1f(this.uOutline.uSelectedPartId, this.hangarSelectedPartId);
            gl.uniform1f(this.uOutline.uTimeSec, timeSec);
            gl.bindVertexArray(this._outlineVao);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.bindVertexArray(null);
            gl.depthMask(true);
            gl.enable(gl.DEPTH_TEST);
          }
        }
        return selState;
      }

      // -----------------------------------------------------------------------
      // PASS 1 (EARLY-Z): OPAQUE CENTRAL BODY (8K EARTH OR 8K NASA LRO MOON!)
      // -----------------------------------------------------------------------
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      if (this.activeBody === "moon") {
        mat4RotateY(this.mEarth, spinRad);
        const mDir = window.OrbitalMath.moonDirectionInto(jd, this._moonDir);
        this._earthDirFromMoon[0] = -mDir[0];
        this._earthDirFromMoon[1] = -mDir[1];
        this._earthDirFromMoon[2] = -mDir[2];
        this._renderMoonMesh(this.mViewProj, this.mEarth, sunDir, this.camEye, this._earthDirFromMoon, true);
      } else {
        mat4RotateY(this.mEarth, gmst);
        this._renderEarthMesh(sunDir, timeSec);
      }

      // PASS 2: DEEP SPACE BACKDROP (Baked Milky Way Cubemap + Stars + Clickable Companion + Corona)
      this._renderDeepSpaceBackdrop(jd, sunDir, true, gmst, timeSec);

      // PASS 2B: ELEVATED 3D CLOUD SHELL + PHYSICAL RAYLEIGH/MIE ATMOSPHERE (Earth only — Moon is airless!)
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      if (this.activeBody === "earth") {
        if (this.graphics.earthDetail === "ultra" && this.layers.clouds) {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          this._renderCloudShell(sunDir);
        }

        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.cullFace(gl.FRONT);
        gl.useProgram(this.progAtmo);
        gl.uniformMatrix4fv(this.uAtmo.uViewProj, false, this.mViewProj);
        gl.uniform3fv(this.uAtmo.uSunDir, sunDir);
        gl.uniform3fv(this.uAtmo.uCamPos, this.camEye);
        gl.uniform1i(this.uAtmo.uOpticalFx, this.graphics.opticalFx ? 1 : 0);
        gl.bindVertexArray(this.vaoSphereLow);
        gl.drawElements(gl.TRIANGLES, this.sphereLowIndexCount, gl.UNSIGNED_INT, 0);
        gl.cullFace(gl.BACK);
      }

      // -----------------------------------------------------------------------
      // PASS 2C: ALTITUDE SCALE DIAGRAM, TERMINATOR RING & 3D OBSERVER PIN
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
        const lx = sunDir[0], ly = sunDir[1], lz = sunDir[2];
        const upX = Math.abs(ly) < 0.9 ? 0 : 1, upY = Math.abs(ly) < 0.9 ? 1 : 0;
        let t1x = upY * lz, t1y = -upX * lz, t1z = upX * ly - upY * lx;
        const lt = Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z) || 1;
        t1x /= lt; t1y /= lt; t1z /= lt;
        const t2x = ly * t1z - lz * t1y, t2y = lz * t1x - lx * t1z, t2z = lx * t1y - ly * t1x;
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
        this._drawPolyLine(buf, segs + 1, COL_TERM, gl.LINE_STRIP);
      }

      if (this.userLocation) {
        const lat = (this.userLocation.latDeg * Math.PI) / 180.0;
        const lonEci = (this.userLocation.lonDeg * Math.PI) / 180.0 + spinRad;
        const nx = Math.cos(lat) * Math.cos(lonEci);
        const ny = Math.sin(lat);
        const nz = -Math.cos(lat) * Math.sin(lonEci);

        const upX = Math.abs(ny) < 0.9 ? 0 : 1, upY = Math.abs(ny) < 0.9 ? 1 : 0;
        let t1x = upY * nz, t1y = -upX * nz, t1z = upX * ny - upY * nx;
        const lt = Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z) || 1;
        t1x /= lt; t1y /= lt; t1z /= lt;
        const t2x = ny * t1z - nz * t1y, t2y = nz * t1x - nx * t1z, t2z = nx * t1y - ny * t1x;

        const buf = this.lineWorkBuf;
        if (this.vaoMapPin) {
          const pinScale = Math.min(0.022, Math.max(0.0045, this.camDist * 0.0052));
          const m = this.mSat;
          m[0] = t1x * pinScale; m[1] = t1y * pinScale; m[2] = t1z * pinScale; m[3] = 0;
          m[4] = nx * pinScale;  m[5] = ny * pinScale;  m[6] = nz * pinScale;  m[7] = 0;
          m[8] = t2x * pinScale; m[9] = t2y * pinScale; m[10] = t2z * pinScale; m[11] = 0;
          m[12] = nx * 1.002;    m[13] = ny * 1.002;    m[14] = nz * 1.002;    m[15] = 1;

          gl.disable(gl.BLEND);
          gl.depthMask(true);
          gl.enable(gl.DEPTH_TEST);
          gl.useProgram(this.progPbr);
          gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
          gl.uniformMatrix4fv(this.uPbr.uModel, false, m);
          gl.uniform1i(this.uPbr.uUseInstancing, 0);
          gl.uniform1i(this.uPbr.uHasAlbedoTex, 0);
          gl.uniform1f(this.uPbr.uSolarAngle, 0.0);
          gl.uniform2f(this.uPbr.uSolarPivot, 0.0, 0.0);
          gl.uniform1f(this.uPbr.uTimeSec, timeSec);
          gl.uniform3fv(this.uPbr.uSunDir, sunDir);
          gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
          gl.uniform1i(this.uPbr.uIsHangar, 1); // FIXED: was uniform1f -> GL_INVALID_OPERATION!
          gl.uniform1i(this.uPbr.uPbrQuality, 1);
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
        this._drawPolyLine(buf, segs + 1, COL_PIN_PULSE, gl.LINE_STRIP);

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
          this._drawPolyLine(buf, hSegs + 1, COL_PIN_CONE, gl.LINE_STRIP);
        }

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
          if (vPtr > 0) this._drawPolyLine(buf, vPtr / 4, COL_COMM_BEAM, gl.LINES);
        }
      }

      // PASS 2B: GROUND CENTERS (Blinking WebGL beacons from orbit -> 3D miniature buildings on close zoom!)
      if (
        this.activeBody === "earth" &&
        !this.bodyTransition &&
        this.layers.groundCenters &&
        this.groundCenters.length > 0
      ) {
        const houseT = Math.max(0.0, Math.min(1.0, (3.45 - this.camDist) / 1.35));
        const houseEase = houseT * houseT * (3.0 - 2.0 * houseT);
        const cx = this.camEye[0], cy = this.camEye[1], cz = this.camEye[2];

        // A. Render miniature 3D buildings standing on Earth when zoomed in closely
        if (houseEase > 0.01 && this.vaoGroundMcc && this.vaoGroundItu) {
          const bScale = Math.min(0.0175, Math.max(0.0044, this.camDist * 0.0052)) * houseEase;
          gl.disable(gl.BLEND);
          gl.depthMask(true);
          gl.enable(gl.DEPTH_TEST);
          gl.useProgram(this.progPbr);
          gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
          gl.uniform1i(this.uPbr.uUseInstancing, 0);
          gl.uniform1i(this.uPbr.uHasAlbedoTex, 0);
          gl.uniform1f(this.uPbr.uSolarAngle, 0.0);
          gl.uniform2f(this.uPbr.uSolarPivot, 0.0, 0.0);
          gl.uniform1f(this.uPbr.uTimeSec, timeSec);
          gl.uniform3fv(this.uPbr.uSunDir, sunDir);
          gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
          gl.uniform1i(this.uPbr.uIsHangar, 1);
          gl.uniform1i(this.uPbr.uPbrQuality, 1);

          for (let i = 0; i < this.groundCenters.length; i++) {
            const c = this.groundCenters[i];
            const lat = (c.lat * Math.PI) / 180.0;
            const lonEci = (c.lon * Math.PI) / 180.0 + spinRad;
            const cl = Math.cos(lat);
            const nx = cl * Math.cos(lonEci), ny = Math.sin(lat), nz = -cl * Math.sin(lonEci);
            const vx = cx - nx, vy = cy - ny, vz = cz - nz;
            const vLen = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1.0;
            if ((nx * vx + ny * vy + nz * vz) / vLen < 0.06) continue;

            const upX = Math.abs(ny) < 0.9 ? 0 : 1, upY = Math.abs(ny) < 0.9 ? 1 : 0;
            let t1x = upY * nz, t1y = -upX * nz, t1z = upX * ny - upY * nx;
            const lt = Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z) || 1;
            t1x /= lt; t1y /= lt; t1z /= lt;
            const t2x = ny * t1z - nz * t1y, t2y = nz * t1x - nx * t1z, t2z = nx * t1y - ny * t1x;

            const sc = (i === this.hoveredGroundCenterIdx || i === this.selectedGroundCenterIdx) ? bScale * 1.18 : bScale;
            const m = this.mSat;
            m[0] = t1x * sc; m[1] = t1y * sc; m[2] = t1z * sc; m[3] = 0;
            m[4] = nx * sc;  m[5] = ny * sc;  m[6] = nz * sc;  m[7] = 0;
            m[8] = t2x * sc; m[9] = t2y * sc; m[10] = t2z * sc; m[11] = 0;
            m[12] = nx * 1.0018; m[13] = ny * 1.0018; m[14] = nz * 1.0018; m[15] = 1;

            gl.uniformMatrix4fv(this.uPbr.uModel, false, m);
            const vaoObj = c.kind === "regulator" ? this.vaoGroundItu : this.vaoGroundMcc;
            gl.bindVertexArray(vaoObj.vao);
            gl.drawArrays(gl.TRIANGLES, 0, vaoObj.count);
          }

          gl.enable(gl.BLEND);
          gl.depthMask(false);
        }

        // B. Blinking compact WebGL beacon dots on Earth (like ISS beacon; shrinks softly when 3D building appears)
        let bCount = 0;
        const bBuf = this._gcBeaconBuf;
        for (let i = 0; i < this.groundCenters.length && bCount < 24; i++) {
          const c = this.groundCenters[i];
          const lat = (c.lat * Math.PI) / 180.0;
          const lonEci = (c.lon * Math.PI) / 180.0 + spinRad;
          const cl = Math.cos(lat);
          const nx = cl * Math.cos(lonEci), ny = Math.sin(lat), nz = -cl * Math.sin(lonEci);
          const vx = cx - nx, vy = cy - ny, vz = cz - nz;
          const vLen = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1.0;
          if ((nx * vx + ny * vy + nz * vz) / vLen < 0.08) continue;

          const isHot = i === this.hoveredGroundCenterIdx || i === this.selectedGroundCenterIdx;
          const blink = 0.48 + 0.52 * Math.sin(timeSec * 3.1 + i * 1.47);
          const lift = 1.0045 + houseEase * 0.022;
          const rgb = c._rgb || [0.43, 0.71, 1.0];
          const intensity = isHot ? 1.0 : (0.52 + 0.48 * blink);
          const baseSz = c.kind === "regulator" ? 10.5 : 8.5;
          const sz = isHot
            ? (15.5 * (1.0 - houseEase * 0.35))
            : ((baseSz + blink * 4.5) * (1.0 - houseEase * 0.55));

          const off = bCount * 7;
          bBuf[off]     = nx * lift;
          bBuf[off + 1] = ny * lift;
          bBuf[off + 2] = nz * lift;
          bBuf[off + 3] = rgb[0] * intensity;
          bBuf[off + 4] = rgb[1] * intensity;
          bBuf[off + 5] = rgb[2] * intensity;
          bBuf[off + 6] = sz;
          bCount++;

          // Subtle pulsing ground ring when hovered or selected
          if (isHot) {
            const upX = Math.abs(ny) < 0.9 ? 0 : 1, upY = Math.abs(ny) < 0.9 ? 1 : 0;
            let t1x = upY * nz, t1y = -upX * nz, t1z = upX * ny - upY * nx;
            const lt = Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z) || 1;
            t1x /= lt; t1y /= lt; t1z /= lt;
            const t2x = ny * t1z - nz * t1y, t2y = nz * t1x - nx * t1z, t2z = nx * t1y - ny * t1x;
            const pulse = (timeSec * 0.85) % 1.0;
            const rad = 0.006 + pulse * 0.018;
            const segs = 32;
            const lBuf = this.lineWorkBuf;
            for (let s = 0; s <= segs; s++) {
              const a = (s / segs) * Math.PI * 2;
              const ca = Math.cos(a), sa = Math.sin(a);
              lBuf[s * 4]     = (nx + (t1x * ca + t2x * sa) * rad) * 1.005;
              lBuf[s * 4 + 1] = (ny + (t1y * ca + t2y * sa) * rad) * 1.005;
              lBuf[s * 4 + 2] = (nz + (t1z * ca + t2z * sa) * rad) * 1.005;
              lBuf[s * 4 + 3] = 1.0 - pulse;
            }
            this._colScratch[0] = rgb[0]; this._colScratch[1] = rgb[1]; this._colScratch[2] = rgb[2]; this._colScratch[3] = 0.88;
            this._drawPolyLine(lBuf, segs + 1, this._colScratch, gl.LINE_STRIP);
          }
        }

        if (bCount > 0 && this.vaoGroundBeacons) {
          gl.enable(gl.DEPTH_TEST);
          gl.depthMask(false);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
          gl.useProgram(this.progStar);
          gl.uniformMatrix4fv(this.uStar.uViewProj, false, this.mViewProj);
          gl.uniform1f(this.uStar.uDpr, this.dpr);
          gl.bindVertexArray(this.vaoGroundBeacons);
          gl.bindBuffer(gl.ARRAY_BUFFER, this.vboGroundBeacons);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, bBuf, 0, bCount * 7);
          gl.drawArrays(gl.POINTS, 0, bCount);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        }
      }

      // -----------------------------------------------------------------------
      // PASS 3: SELECTED SATELLITE ORBIT TRAJECTORY (CACHED VBO!), NADIR & FOOTPRINT
      // -----------------------------------------------------------------------
      if (selState) {
        const gCol = (this.sys.groups[selState.group]?.color) || [0.0, 0.9, 1.0];
        if (this.showOrbitPath) {
          const cnt = this.orbitCurveSegments + 1;
          const bucket = Math.floor(jd * 2880); // ~30 sim seconds cache window!
          if (this._cachedOrbitIdx !== selState.index || this._cachedOrbitBucket !== bucket) {
            this._cachedOrbitIdx = selState.index;
            this._cachedOrbitBucket = bucket;
            const curve = this.sys.sampleOrbitCurve(selState.index, jd, this.orbitCurveSegments);
            const buf = this.lineWorkBuf;
            for (let s = 0; s < cnt; s++) {
              buf[s * 4] = curve[s * 3];
              buf[s * 4 + 1] = curve[s * 3 + 1];
              buf[s * 4 + 2] = curve[s * 3 + 2];
              buf[s * 4 + 3] = 0.72;
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, this.vboOrbitCache);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, cnt * 4);
          }
          gl.useProgram(this.progLine);
          gl.uniformMatrix4fv(this.uLine.uViewProj, false, this.mViewProj);
          gl.uniform4f(this.uLine.uColor, gCol[0], gCol[1], gCol[2], 0.85);
          gl.bindVertexArray(this.vaoOrbitCache);
          gl.drawArrays(gl.LINE_STRIP, 0, cnt);
        }

        if (this.showFootprint) {
          const px = selState.pos[0], py = selState.pos[1], pz = selState.pos[2];
          const r = Math.sqrt(px * px + py * py + pz * pz) || 1.1;
          const nx = px / r, ny = py / r, nz = pz / r;
          const buf = this.lineWorkBuf;
          buf[0] = px; buf[1] = py; buf[2] = pz; buf[3] = 0.95;
          buf[4] = nx * 1.002; buf[5] = ny * 1.002; buf[6] = nz * 1.002; buf[7] = 0.35;
          this._drawPolyLine(buf, 2, COL_NADIR, gl.LINES);

          if (r > 1.005) {
            const cosTh = Math.min(0.999, 1.0 / r);
            const sinTh = Math.sqrt(1.0 - cosTh * cosTh);
            const upX = Math.abs(ny) < 0.9 ? 0 : 1, upY = Math.abs(ny) < 0.9 ? 1 : 0;
            let t1x = upY * nz, t1y = -upX * nz, t1z = upX * ny - upY * nx;
            const lt = Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z) || 1;
            t1x /= lt; t1y /= lt; t1z /= lt;
            const t2x = ny * t1z - nz * t1y, t2y = nz * t1x - nx * t1z, t2z = nx * t1y - ny * t1x;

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
            this._colScratch[0] = gCol[0]; this._colScratch[1] = gCol[1];
            this._colScratch[2] = gCol[2]; this._colScratch[3] = 0.65;
            this._drawPolyLine(buf, fSegs + 1, this._colScratch, gl.LINE_STRIP);
          }
        }
      }

      // -----------------------------------------------------------------------
      // HERO ISS (NORAD 25544) — ZERO-GC EXACT FLOAT64 POSITION & VELOCITY!
      // -----------------------------------------------------------------------
      const pos = this.sys.positions;
      const vis = this.sys.visibleMask;
      const ex = this.camEye[0], ey = this.camEye[1], ez = this.camEye[2];
      const camDistSq = ex * ex + ey * ey + ez * ez;

      const issIdx = this.sys.noradToIndex.has(25544) ? this.sys.noradToIndex.get(25544) : -1;
      const isIssSelected = issIdx >= 0 && this.selectedIdx === issIdx;
      const issVisibleInFilter = issIdx >= 0 && (vis[issIdx] > 0.5 || isIssSelected);
      let issDistToCam = 999.0;
      let issRender3D = false;
      let issScale = 0.0;

      if (issVisibleInFilter) {
        if (isIssSelected && selState) {
          this._issPos[0] = selState.pos[0]; this._issPos[1] = selState.pos[1]; this._issPos[2] = selState.pos[2];
          this._issVel[0] = selState.vel[0]; this._issVel[1] = selState.vel[1]; this._issVel[2] = selState.vel[2];
        } else {
          this.sys.getPosVelInto(issIdx, jd, this._issPos, this._issVel);
        }
        pos[issIdx * 3]     = this._issPos[0];
        pos[issIdx * 3 + 1] = this._issPos[1];
        pos[issIdx * 3 + 2] = this._issPos[2];

        const idxDx = this._issPos[0] - ex, idxDy = this._issPos[1] - ey, idxDz = this._issPos[2] - ez;
        const issD2 = idxDx * idxDx + idxDy * idxDy + idxDz * idxDz;
        issDistToCam = Math.sqrt(issD2);

        let issOccluded = false;
        const tIss = -(ex * idxDx + ey * idxDy + ez * idxDz) / (issD2 + 1e-7);
        if (tIss > 0.0 && tIss < 1.0 && camDistSq > 1.02) {
          const qx = ex + tIss * idxDx, qy = ey + tIss * idxDy, qz = ez + tIss * idxDz;
          if (qx * qx + qy * qy + qz * qz < 0.990) issOccluded = true;
        }

        const issMesh = this.meshVAOsMax.iss;
        if (this.viewMode === "follow" && isIssSelected) {
          issRender3D = true;
          issScale = this._getFollowHeroScale("iss");
        } else if (!issOccluded && (isIssSelected || (this.layers.models3D && issDistToCam < 4.6))) {
          issRender3D = true;
          const issFade = isIssSelected ? 1.0 : Math.min(1.0, (4.6 - issDistToCam) / 1.05);
          const desiredWorldR =
            Math.min(0.18, 0.014 + Math.pow(Math.max(0.02, issDistToCam), 0.58) * 0.046) *
            (isIssSelected ? 1.22 : 1.0) * issFade;
          const maxSafeCamWorldR = Math.max(0.004, (issDistToCam - zNear * 2.5) * 0.52);
          issScale = Math.min(desiredWorldR, maxSafeCamWorldR) / issMesh.boundRadius;
        }
      }

      const selDistToCam = selState
        ? Math.sqrt((selState.pos[0] - ex) ** 2 + (selState.pos[1] - ey) ** 2 + (selState.pos[2] - ez) ** 2)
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

      // Upload latest positions & velocity directions ONCE per propagation frame
      if (this.positionsDirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmPos);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sys.positions);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSwarmVel);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sys.velocities);
        this.positionsDirty = false;
      }

      // -----------------------------------------------------------------------
      // PASS 3B: INSTANCED SATELLITE MOTION TRAILS (Airy curved orbital wake in 1 GPU draw call!)
      // -----------------------------------------------------------------------
      if (this.layers.trails && this.vaoTrails && this.progTrail) {
        if (this.trailSizeDirty && this.trailSizeBuf) {
          gl.bindBuffer(gl.ARRAY_BUFFER, this.vboTrailSize);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.trailSizeBuf);
          this.trailSizeDirty = false;
        }
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(this.progTrail);
        gl.uniformMatrix4fv(this.uTrail.uViewProj, false, this.mViewProj);
        gl.uniform3fv(this.uTrail.uCamPos, this.camEye);
        gl.uniform3fv(this.uTrail.uSunDir, sunDir);
        gl.uniform1i(this.uTrail.uSelectedIdx, this.selectedIdx);
        gl.uniform1i(this.uTrail.uIssIdx, issIdx);
        gl.uniform1f(this.uTrail.uTimeSec, timeSec);
        gl.uniform1f(this.uTrail.uDpr, this.dpr);
        gl.bindVertexArray(this.vaoTrails);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, this.trailVertCount, this.sys.count);
      }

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
      gl.drawArrays(gl.POINTS, 0, this.sys.count);

      // -----------------------------------------------------------------------
      // PASS 5: HERO ISS + INSTANCED 3-TIER LOD COLLISION-FREE 3D PBR SPACECRAFT
      // -----------------------------------------------------------------------
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.progPbr);
      gl.uniformMatrix4fv(this.uPbr.uViewProj, false, this.mViewProj);
      gl.uniform3fv(this.uPbr.uSunDir, sunDir);
      gl.uniform3fv(this.uPbr.uCamPos, this.camEye);
      gl.uniform1i(this.uPbr.uIsHangar, 0);
      gl.uniform1f(this.uPbr.uOverridePartId, 0.0);
      gl.uniform1f(this.uPbr.uHoverPartId, 0.0);
      gl.uniform1f(this.uPbr.uSelectedPartId, 0.0);

      // 3-tier detail policy: "normal" (0) | "high" (1) | "max" (2)
      const detailMode = this.graphics.satDetail || "max";
      const pbrQuality = detailMode === "max" ? 2 : (detailMode === "high" ? 1 : 0);
      gl.uniform1i(this.uPbr.uPbrQuality, pbrQuality);

      const sunAngle = Math.atan2(sunDir[1], sunDir[0]) * 0.65;
      let triBudgetUsed = 0;

      // 5-ISS: Flagship International Space Station (+ Orbital Orlan-MKS Cosmonaut on Maximum detail!)
      if (issRender3D && issScale > 0.00002) {
        const issLod = detailMode === "normal" ? "high" : "max";
        buildSpacecraftMatrix(this.mSat, this._issPos, this._issVel, issScale);
        this._drawSpacecraftMesh("iss", issLod, this.mSat, sunAngle, timeSec);
        triBudgetUsed += (this._getLodBank(issLod).iss.count / 3) | 0;

        // Maximum Detail Bonus: live 72-second EVA Cosmonaut working outside ISS right in Earth orbit!
        if (detailMode === "max" && this.evaRigVAOs && (issDistToCam < 0.85 || (this.viewMode === "follow" && isIssSelected))) {
          this._renderAnimatedEvaCosmonaut(this.mSat, timeSec);
          triBudgetUsed += 13640;
        }
      }

      const distCfg = this.graphics.modelDistance;
      let candCount = 0;
      const baseRange = distCfg === "far" ? 3.25 : (distCfg === "medium" ? 2.55 : 1.95);
      const camRadius = Math.sqrt(camDistSq);
      const isMoonBody = this.activeBody === "moon";
      const deepSpaceGate = (this.viewMode === "follow" || isMoonBody)
        ? 1.0
        : (camRadius > 14.5 ? Math.max(0.0, 1.0 - (camRadius - 14.5) / 3.8) : 1.0);
      const vp = this.mViewProj;

      const tierCap = detailMode === "max" ? 420 : (detailMode === "high" ? 280 : 160);
      const distCap = distCfg === "far" ? 420 : (distCfg === "medium" ? 260 : 140);
      const maxModelsBase = Math.min(tierCap, distCap);
      const maxModels = this.dprScale < 0.85 ? Math.max(180, Math.round(maxModelsBase * 0.70)) : maxModelsBase;
      let capHit = false;
      let worstK = 0;
      let worstD2 = -1.0;

      if (this.layers.models3D && deepSpaceGate > 0.01) {
        const N = this.sys.count;
        const isFollow = this.viewMode === "follow";
        for (let i = 0; i < N; i++) {
          if (i === this.selectedIdx || i === issIdx || vis[i] < 0.5) continue;
          const p3 = i * 3;
          const sx = pos[p3], sy = pos[p3 + 1], sz = pos[p3 + 2];

          const clipW = vp[3] * sx + vp[7] * sy + vp[11] * sz + vp[15];
          if (clipW <= 0.02) continue;
          const invW = 1.0 / clipW;
          const ndcX = (vp[0] * sx + vp[4] * sy + vp[8] * sz + vp[12]) * invW;
          if (ndcX < -1.16 || ndcX > 1.16) continue;
          const ndcY = (vp[1] * sx + vp[5] * sy + vp[9] * sz + vp[13]) * invW;
          if (ndcY < -1.16 || ndcY > 1.16) continue;

          const dx = sx - ex, dy = sy - ey, dz = sz - ez;
          const d2 = dx * dx + dy * dy + dz * dz;
          const oCls = this.sys.orbitClass[i];
          let satMaxRange;
          if (isFollow) {
            satMaxRange = 1.15;
          } else if (isMoonBody) {
            // Only 11 active lunar orbiters -> render them as crisp 3D PBR spacecraft generously across cislunar zoom!
            const rSat = Math.sqrt(sx * sx + sy * sy + sz * sz);
            satMaxRange = baseRange * (3.6 + Math.max(0.0, rSat - 1.0) * 1.15);
          } else if (oCls === 1) {
            if (camRadius < 3.55) continue;
            satMaxRange = baseRange * 2.55 * Math.min(1.0, (camRadius - 3.55) / 0.85) * deepSpaceGate;
          } else if (oCls === 2 || oCls === 3) {
            if (camRadius < 4.2) continue;
            const rSat = Math.sqrt(sx * sx + sy * sy + sz * sz);
            satMaxRange = baseRange * (1.0 + Math.max(0.0, rSat - 1.0) * 0.72) * Math.min(1.0, (camRadius - 4.2) / 1.2) * deepSpaceGate;
          } else {
            const rSat = Math.sqrt(sx * sx + sy * sy + sz * sz);
            satMaxRange = baseRange * (0.94 + Math.max(0.0, rSat - 1.0) * 0.38) * deepSpaceGate;
          }
          if (d2 >= satMaxRange * satMaxRange) continue;

          const tOcc = -(ex * dx + ey * dy + ez * dz) / (d2 + 1e-7);
          if (tOcc > 0.0 && tOcc < 1.0 && camDistSq > 1.02) {
            const qx = ex + tOcc * dx, qy = ey + tOcc * dy, qz = ez + tOcc * dz;
            if (qx * qx + qy * qy + qz * qz < 0.99) continue;
          }

          if (candCount < maxModels) {
            this.candIndices[candCount] = i;
            this.candDistSq[candCount] = d2;
            this.candNormDist[candCount] = Math.sqrt(d2) / satMaxRange;
            if (d2 > worstD2) { worstD2 = d2; worstK = candCount; }
            candCount++;
          } else {
            capHit = true;
            if (d2 < worstD2) {
              this.candIndices[worstK] = i;
              this.candDistSq[worstK] = d2;
              this.candNormDist[worstK] = Math.sqrt(d2) / satMaxRange;
              worstK = 0; worstD2 = this.candDistSq[0];
              for (let k = 1; k < candCount; k++) {
                if (this.candDistSq[k] > worstD2) { worstD2 = this.candDistSq[k]; worstK = k; }
              }
            }
          }
        }
      }
      this.candCount = candCount;
      const rawCapDist = (capHit && worstD2 > 0) ? Math.sqrt(worstD2) : 0.0;
      if (rawCapDist > 0.0) {
        if (!this._smoothCapDist || this._smoothCapDist <= 0.0) {
          this._smoothCapDist = rawCapDist * 1.18;
        }
        const capDamp = 1.0 - Math.exp(-Math.min(0.1, dtRealSec) * 7.5);
        this._smoothCapDist += (rawCapDist - this._smoothCapDist) * capDamp;
      } else {
        this._smoothCapDist = 0.0;
      }
      const capDist = rawCapDist > 0.0 ? Math.max(rawCapDist, this._smoothCapDist) : 0.0;

      // Compute mathematically collision-free neighbor separation (symmetric half-matrix -> 2x faster!)
      let selMinSep = 999.0;
      const issWorldClearance = issRender3D ? issScale * this.meshVAOsMax.iss.boundRadius : 0.0;
      for (let a = 0; a < candCount; a++) {
        const ia = this.candIndices[a] * 3;
        const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2];
        let minSep = 999.0;
        if (selState && !isIssSelected) {
          const sdx = ax - selState.pos[0], sdy = ay - selState.pos[1], sdz = az - selState.pos[2];
          const sd = Math.sqrt(sdx * sdx + sdy * sdy + sdz * sdz);
          if (sd > 1e-5) {
            if (sd < minSep) minSep = sd;
            if (sd < selMinSep) selMinSep = sd;
          }
        }
        if (issRender3D) {
          const idx = ax - this._issPos[0], idy = ay - this._issPos[1], idz = az - this._issPos[2];
          const distToIssHull = Math.max(0.0, Math.sqrt(idx * idx + idy * idy + idz * idz) - issWorldClearance * 1.08);
          if (distToIssHull * 2.0 < minSep) minSep = distToIssHull * 2.0;
        }
        this.candMinSep[a] = minSep * minSep; // store squared during symmetric pass
      }
      for (let a = 0; a < candCount; a++) {
        const ia = this.candIndices[a] * 3;
        const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2];
        let minSepSqA = this.candMinSep[a];
        for (let b = a + 1; b < candCount; b++) {
          const ib = this.candIndices[b] * 3;
          const bdx = ax - pos[ib], bdy = ay - pos[ib + 1], bdz = az - pos[ib + 2];
          const bd2 = bdx * bdx + bdy * bdy + bdz * bdz;
          if (bd2 < minSepSqA) minSepSqA = bd2;
          if (bd2 < this.candMinSep[b]) this.candMinSep[b] = bd2;
        }
        this.candMinSep[a] = Math.sqrt(minSepSqA);
      }

      // 5A. Render Hero Selected Regular Spacecraft
      if (selState && !isIssSelected) {
        const meshInfo = this.meshVAOsMax[selState.model] || this.meshVAOsMax.buro1440;
        let mScale;
        if (this.viewMode === "follow") {
          mScale = this._getFollowHeroScale(selState.model);
        } else {
          const desiredWorldR =
            Math.min(0.24, Math.pow(Math.max(0.02, selDistToCam), 0.62) * 0.021) *
            meshInfo.baseScale * meshInfo.boundRadius;
          const maxCamWorldR = Math.max(0.003, (selDistToCam - zNear * 2.5) * 0.50);
          const maxNeighborWorldR = selMinSep * 0.46;
          mScale = Math.min(desiredWorldR, maxCamWorldR, maxNeighborWorldR) / meshInfo.boundRadius;
        }
        if (mScale > 0.00002) {
          const heroLod = this.viewMode === "follow" ? "max" : (detailMode === "normal" ? "high" : "max");
          buildSpacecraftMatrix(this.mSat, selState.pos, selState.vel, mScale);
          this._drawSpacecraftMesh(selState.model, heroLod, this.mSat, sunAngle, timeSec);
          triBudgetUsed += ((this._getLodBank(heroLod)[selState.model] || this.meshVAOsMax.buro1440).count / 3) | 0;
        }
      }

      // 5B. HARDWARE-INSTANCED BATCHED NEIGHBORS with Triangle Budget Cap (4-8 draw calls instead of 88!)
      if (candCount > 0) {
        const batches = new Map(); // "modelKey|lodKey" -> [k, ...]
        for (let k = 0; k < candCount; k++) {
          const satIdx = this.candIndices[k];
          const normDist = this.candNormDist[k];
          const mdlKey = this.sys.modelKeys[satIdx] || "buro1440";
          let lodKey;
          if (detailMode === "max") {
            lodKey = (normDist < 0.78 && this.dprScale > 0.78) ? "max" : "high";
          } else if (detailMode === "high") {
            lodKey = (normDist < 0.48 && this.dprScale > 0.78) ? "high" : "normal";
          } else {
            lodKey = "normal";
          }
          // Enforce Triangle Budget Cap (protects FPS if user imports a huge custom Blender model!)
          const candTris = ((this._getLodBank(lodKey)[mdlKey] || this.meshVAOsNormal.buro1440).count / 3) | 0;
          if (triBudgetUsed + candTris > TRIANGLE_BUDGET_PASS5 && lodKey !== "normal") {
            lodKey = "normal";
          }
          triBudgetUsed += ((this._getLodBank(lodKey)[mdlKey] || this.meshVAOsNormal.buro1440).count / 3) | 0;

          const bKey = mdlKey + "|" + lodKey;
          let arr = batches.get(bKey);
          if (!arr) { arr = []; batches.set(bKey, arr); }
          arr.push(k);
        }

        gl.uniform1i(this.uPbr.uUseInstancing, 1);
        gl.uniform1f(this.uPbr.uTimeSec, timeSec);
        const instBuf = this.instWorkBuf;

        if (this.trailBaseSize && this.trailSizeBuf) {
          if (this._hadTrailSizeOverride) {
            this.trailSizeBuf.set(this.trailBaseSize);
            this.trailSizeDirty = true;
            this._hadTrailSizeOverride = false;
          }
        }

        for (const [bKey, kList] of batches.entries()) {
          const sep = bKey.indexOf("|");
          const mdlKey = bKey.slice(0, sep);
          const lodKey = bKey.slice(sep + 1);
          const bank = this._getLodBank(lodKey);
          const mesh = bank[mdlKey] || bank.buro1440;

          let instCount = 0;
          for (let j = 0; j < kList.length; j++) {
            const k = kList[j];
            const satIdx = this.candIndices[k];
            const d = Math.sqrt(this.candDistSq[k]);
            const normDist = this.candNormDist[k];
            const rangeFade = Math.min(1.0, Math.max(0.0, (1.0 - normDist) / 0.30));
            const capFade = capDist > 0.0
              ? Math.min(1.0, Math.max(0.0, (capDist - d) / (capDist * 0.24 + 1e-5)))
              : 1.0;
            const smoothFade = rangeFade * capFade;
            const satOrbitCls = this.sys.orbitClass[satIdx];
            const orbitSizeMult = satOrbitCls === 1 ? 0.48 : (satOrbitCls >= 2 ? 0.58 : 1.0);

            const desiredScale = Math.min(0.22, Math.pow(Math.max(0.02, d), 0.62) * 0.0155) * mesh.baseScale * orbitSizeMult * smoothFade;
            const maxCamScale = Math.max(0.0005, (d - zNear * 2.5) * 0.48) / mesh.boundRadius;
            const maxSafeScale = (this.candMinSep[k] * 0.46) / mesh.boundRadius;
            const sc = Math.min(desiredScale, maxCamScale, maxSafeScale);
            if (sc < 0.00003) continue;

            if (this.trailBaseSize && this.trailSizeBuf) {
              // Negative value signals TRAIL_VS that this satellite is rendered as a 3D model with exact world radius = sc * boundRadius!
              // Guarantees trail ALWAYS scales 1:1 with the actual 3D model (incl. anti-collision) and is never swallowed by the hull.
              this.trailSizeBuf[satIdx] = -(sc * mesh.boundRadius);
              this.trailSizeDirty = true;
              this._hadTrailSizeOverride = true;
            }

            const p3 = satIdx * 3;
            this.tmpPos[0] = pos[p3]; this.tmpPos[1] = pos[p3 + 1]; this.tmpPos[2] = pos[p3 + 2];
            this.sys.computeVelocityInto(satIdx, jd, this.tmpVel);

            const off = instCount * INST_FLOATS;
            buildSpacecraftMatrix(instBuf, this.tmpPos, this.tmpVel, sc, off);
            instBuf[off + 16] = 0.32;
            instBuf[off + 17] = (satIdx * 0.37) % 100.0;
            instCount++;
          }
          if (instCount === 0) continue;

          gl.bindBuffer(gl.ARRAY_BUFFER, this.vboInst);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, instBuf, 0, instCount * INST_FLOATS);
          gl.uniform2f(this.uPbr.uSolarPivot, mesh.solarPivot[0], mesh.solarPivot[1]);
          if (mesh.albedoTex) {
            gl.activeTexture(gl.TEXTURE3);
            gl.bindTexture(gl.TEXTURE_2D, mesh.albedoTex);
            gl.uniform1i(this.uPbr.uHasAlbedoTex, 1);
          } else {
            gl.uniform1i(this.uPbr.uHasAlbedoTex, 0);
          }
          gl.bindVertexArray(mesh.vao);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.count, instCount);
        }
        gl.uniform1i(this.uPbr.uUseInstancing, 0);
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
      gl.uniform1i(this.uEarth.uEarthUltra, this.graphics.earthDetail === "ultra" ? 1 : 0);
      gl.uniform1i(this.uEarth.uOpticalFx, this.graphics.opticalFx ? 1 : 0);
      gl.uniform1i(this.uEarth.uShowClouds, this.layers.clouds ? 1 : 0);
      gl.uniform1i(this.uEarth.uShowNightLights, this.layers.nightLights ? 1 : 0);
      gl.uniform1i(this.uEarth.uShowGraticule, this.layers.graticule ? 1 : 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texDay);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMaps);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.texNight);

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

      gl.bindVertexArray(this.vaoEarth);
      gl.drawElements(gl.TRIANGLES, this.earthIndexCount, gl.UNSIGNED_INT, 0);
    }
  }

  window.OrbitalEngine = OrbitalEngine;
})();
