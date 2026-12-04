/**
 * ORBITA — High-Performance J2 Secular & Keplerian Orbital Propagator + TLE Parser
 * Propagates 10,000+ satellites in < 2 ms per frame using Structure-of-Arrays TypedArrays.
 * Coordinate convention (Right-Handed WebGL Y-Up, 1 unit = R_EARTH = 6378.137 km):
 *   x =  X_eci
 *   y =  Z_eci (North Celestial Pole)
 *   z = -Y_eci
 */
(function () {
  "use strict";

  const R_EARTH_KM = 6378.137;       // WGS-84 equatorial radius (km)
  const WGS84_F = 1.0 / 298.257223563;
  const WGS84_E2 = WGS84_F * (2.0 - WGS84_F); // 0.006694379990141316
  const R_MOON_KM = 1737.4;          // IAU mean lunar radius (km)
  const MU_EARTH = 398600.4418;      // WGS-84 / EGM96 geocentric gravitational constant (km^3/s^2)
  const J2 = 1.08262668e-3;          // EGM96 zonal harmonic J2
  const DEG2RAD = Math.PI / 180.0;
  const RAD2DEG = 180.0 / Math.PI;
  const TWO_PI = Math.PI * 2.0;
  const SEC_PER_DAY = 86400.0;

  /** Convert JS Date / ms timestamp to Julian Date */
  function msToJulianDate(ms) {
    return ms / 86400000.0 + 2440587.5;
  }

  /** Greenwich Mean Sidereal Time (radians) from Julian Date (IAU formula) */
  function gmstFromJd(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    let gmstDeg =
      280.46061837 +
      360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T -
      (T * T * T) / 38710000.0;
    gmstDeg = ((gmstDeg % 360.0) + 360.0) % 360.0;
    return gmstDeg * DEG2RAD;
  }

  /** Unit vector from Earth toward Moon in WebGL ECI coordinates (Meeus Ch. 47 / Brown main periodic terms, ~0.15° accuracy) */
  function moonDirectionInto(jd, out) {
    const d = jd - 2451545.0;
    const L = (218.3164477 + 13.17639648 * d) * DEG2RAD; // Mean longitude
    const D = (297.8501921 + 12.19074912 * d) * DEG2RAD; // Mean elongation from Sun
    const Ms = (357.5291092 + 0.98560028 * d) * DEG2RAD; // Sun mean anomaly
    const M = (134.9633964 + 13.06499295 * d) * DEG2RAD; // Moon mean anomaly
    const F = (93.2720950 + 13.22935024 * d) * DEG2RAD;  // Argument of latitude

    // Major longitude perturbations: equation of center, evection, variation, annual equation, 2nd center term
    const lam =
      L +
      (6.288774 * Math.sin(M) +
        1.274027 * Math.sin(2.0 * D - M) +
        0.658314 * Math.sin(2.0 * D) +
        0.213618 * Math.sin(2.0 * M) -
        0.185116 * Math.sin(Ms) -
        0.114332 * Math.sin(2.0 * F)) *
        DEG2RAD;

    // Major latitude perturbations
    const bet =
      (5.128122 * Math.sin(F) +
        0.280602 * Math.sin(M + F) +
        0.277693 * Math.sin(M - F) +
        0.173237 * Math.sin(2.0 * D - F)) *
      DEG2RAD;

    const eps = (23.439291 - 0.0000003563 * d) * DEG2RAD;
    const cb = Math.cos(bet), sb = Math.sin(bet);
    const cl = Math.cos(lam), sl = Math.sin(lam);
    const xEq = cb * cl;
    const yEq = cb * sl * Math.cos(eps) - sb * Math.sin(eps);
    const zEq = cb * sl * Math.sin(eps) + sb * Math.cos(eps);
    const len = Math.sqrt(xEq * xEq + yEq * yEq + zEq * zEq) || 1.0;
    out[0] = xEq / len;
    out[1] = zEq / len;
    out[2] = -yEq / len;
    return out;
  }

  /** Lunar sidereal rotation angle (radians) — tidally locked so prime meridian (0° lon, Near Side) faces Earth! */
  const _moonTmpDir = [1, 0, 0];
  function moonSpinAngleFromJd(jd) {
    moonDirectionInto(jd, _moonTmpDir);
    return Math.atan2(_moonTmpDir[2], -_moonTmpDir[0]);
  }

  /** Zero-allocation Sun direction vector in WebGL ECI coordinates (x, y, z) */
  function sunDirectionInto(jd, out) {
    const n = jd - 2451545.0;
    const L = ((280.460 + 0.9856474 * n) % 360.0) * DEG2RAD;
    const g = ((357.528 + 0.9856003 * n) % 360.0) * DEG2RAD;
    const lambda = L + (1.915 * Math.sin(g) + 0.020 * Math.sin(2.0 * g)) * DEG2RAD;
    const eps = (23.439 - 0.0000004 * n) * DEG2RAD;
    const sinL = Math.sin(lambda);
    out[0] = Math.cos(lambda);
    out[1] = Math.sin(eps) * sinL;
    out[2] = -Math.cos(eps) * sinL;
    return out;
  }

  /** Approximate Sun direction vector in WebGL ECI coordinates (x, y, z) */
  function sunDirectionFromJd(jd) {
    return sunDirectionInto(jd, [0, 0, 0]);
  }

  /** Parse Two-Line Element (TLE) epoch string (YYDDD.DDDDDDDD) to Julian Date */
  function parseTleEpochToJd(epochStr) {
    const clean = epochStr.trim();
    const yy = parseInt(clean.slice(0, 2), 10);
    const year = yy < 57 ? 2000 + yy : 1900 + yy;
    const dayOfYear = parseFloat(clean.slice(2));
    const jan1Ms = Date.UTC(year, 0, 1, 0, 0, 0);
    const ms = jan1Ms + (dayOfYear - 1.0) * 86400000.0;
    return msToJulianDate(ms);
  }

  /** Parse raw 3-line or 2-line TLE text into array of orbital element objects */
  function parseTleText(tleText) {
    const lines = tleText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const results = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith("1 ") && i + 1 < lines.length && lines[i + 1].startsWith("2 ")) {
        const l1 = lines[i];
        const l2 = lines[i + 1];
        const name = i > 0 && !lines[i - 1].startsWith("1 ") && !lines[i - 1].startsWith("2 ")
          ? lines[i - 1]
          : "OBJECT " + l1.slice(2, 7).trim();
        const norad = parseInt(l1.slice(2, 7), 10);
        const epochJd = parseTleEpochToJd(l1.slice(18, 32));
        const inc = parseFloat(l2.slice(8, 16));
        const raan = parseFloat(l2.slice(17, 25));
        const ecc = parseFloat("0." + l2.slice(26, 33).trim());
        const argPe = parseFloat(l2.slice(34, 42));
        const meanAnom = parseFloat(l2.slice(43, 51));
        const meanMotion = parseFloat(l2.slice(52, 63));
        if (!isNaN(norad) && !isNaN(meanMotion) && meanMotion > 0.05 && ecc < 0.98) {
          const intlYear = parseInt(l1.slice(9, 11), 10);
          const launchYear = isNaN(intlYear) ? 2024 : (intlYear < 57 ? 2000 + intlYear : 1900 + intlYear);
          results.push({
            norad,
            name,
            epochJd,
            inc,
            raan,
            ecc,
            argPe,
            meanAnom,
            meanMotion,
            launchYear
          });
        }
        i++;
      }
    }
    return results;
  }

  class OrbitalSystem {
    constructor(catalogData) {
      const body = catalogData.body || {};
      this.bodyId = body.id || "earth";
      this.bodyRadiusKm = body.radiusKm || R_EARTH_KM;
      this.muBody = body.muKm3s2 || MU_EARTH;
      this.j2Body = body.j2 !== undefined ? body.j2 : J2;
      this.groups = catalogData.groups;
      this.history = catalogData.history || [];
      this.meta = catalogData.meta || catalogData.featuredMeta || {};
      this.landmarks = catalogData.landmarks || [];
      this.defaultEpochJd = catalogData.epochJd || msToJulianDate(Date.parse(catalogData.epochIso || "2026-11-30T00:00:00Z"));
      this._initFromRecords(catalogData.sats);
    }

    getBodyRotationRad(jd) {
      return this.bodyId === "moon" ? moonSpinAngleFromJd(jd) : gmstFromJd(jd);
    }

    _initFromRecords(records) {
      const N = records.length;
      this.count = N;

      // Metadata arrays
      this.norad = new Int32Array(N);
      this.names = new Array(N);
      this.groupKeys = new Array(N);
      this.countries = new Array(N);
      this.modelKeys = new Array(N);
      this.launchYears = new Int16Array(N);

      // Orbital element SoA arrays (radians & rad/sec)
      this.epochJd = new Float64Array(N);
      this.inc = new Float64Array(N);
      this.cosInc = new Float64Array(N);
      this.sinInc = new Float64Array(N);
      this.raan0 = new Float64Array(N);
      this.ecc = new Float64Array(N);
      this.argPe0 = new Float64Array(N);
      this.meanAnom0 = new Float64Array(N);
      this.meanMotion = new Float64Array(N); // rad / sec
      this.semiMajorUnits = new Float64Array(N); // in Earth radii
      this.semiMinorUnits = new Float64Array(N);
      this.semiMajorKm = new Float64Array(N);
      this.perigeeKm = new Float32Array(N);
      this.apogeeKm = new Float32Array(N);
      this.periodMin = new Float32Array(N);
      this.raanDot = new Float64Array(N); // J2 nodal precession (rad/sec)
      this.argPeDot = new Float64Array(N); // J2 apsidal rotation (rad/sec)
      this.orbitClass = new Uint8Array(N); // 0=LEO, 1=MEO, 2=GEO, 3=HEO

      // Output buffers updated every frame + cached J2 orbital plane basis [Px,Py,Pz,Qx,Qy,Qz]
      this.positions = new Float32Array(N * 3);  // WebGL world coords (in body radii)
      this.velocities = new Float32Array(N * 3); // Unit velocity direction in WebGL world coords (for GPU motion trails!)
      this.basisPQ = new Float32Array(N * 6);
      this._basisJd = -1e9;
      this.colors = new Float32Array(N * 3);
      this.visibleMask = new Float32Array(N); // 1.0 = visible, 0.0 = filtered out
      this.visibleMask.fill(1.0);

      // Fast lookup map NORAD -> index & reusable orbit curve buffer (zero GC!)
      this.noradToIndex = new Map();
      this.orbitCurveBuf = new Float32Array(256 * 3);

      const gmstEpochDeg = gmstFromJd(this.defaultEpochJd) * RAD2DEG;

      for (let i = 0; i < N; i++) {
        const r = records[i];
        const nid = r[0];
        this.norad[i] = nid;
        this.names[i] = r[1];
        this.groupKeys[i] = r[2];
        this.countries[i] = r[3];
        // Reserve 1:1 ISS exclusively for NORAD 25544; assign dedicated Tiangong CSS model to NORAD 48274
        if (nid === 48274) {
          this.modelKeys[i] = "tiangong";
        } else if (r[4] === "iss" && nid !== 25544) {
          this.modelKeys[i] = "tiangong";
        } else {
          this.modelKeys[i] = r[4];
        }
        this.launchYears[i] = r[5];
        if (!this.noradToIndex.has(nid)) {
          this.noradToIndex.set(nid, i);
        }

        // If Earth GEO satellite stored as explicit geographic longitude slot (argPe=0, inc<5°), align MA at epoch
        let raanDeg = r[7];
        let maDeg = r[10];
        const mmRevDay = r[11];
        if (this.bodyId === "earth" && mmRevDay > 0.98 && mmRevDay < 1.02 && r[6] < 5.0 && r[9] === 0) {
          raanDeg = 0.0;
          maDeg = ((gmstEpochDeg + r[10]) % 360.0 + 360.0) % 360.0;
        }

        this._setElementsAtIndex(i, this.defaultEpochJd, r[6], raanDeg, r[8], r[9], maDeg, mmRevDay);

        const gInfo = this.groups[r[2]] || { color: [0.8, 0.88, 1.0] };
        this.colors[i * 3] = gInfo.color[0];
        this.colors[i * 3 + 1] = gInfo.color[1];
        this.colors[i * 3 + 2] = gInfo.color[2];
        this.visibleMask[i] = 1.0;
      }
    }

    _setElementsAtIndex(i, epochJd, incDeg, raanDeg, eccVal, argPeDeg, maDeg, mmRevDay) {
      const incRad = incDeg * DEG2RAD;
      const e = Math.max(0.0, Math.min(0.95, eccVal));
      const nRadSec = (mmRevDay * TWO_PI) / SEC_PER_DAY;
      const aKm = Math.cbrt(this.muBody / (nRadSec * nRadSec));
      const aUnits = aKm / this.bodyRadiusKm;

      const pSemiLatus = aUnits * (1.0 - e * e);
      const j2Factor = 1.5 * this.j2Body * nRadSec / (pSemiLatus * pSemiLatus);
      const cosI = Math.cos(incRad);

      this.epochJd[i] = epochJd;
      this.inc[i] = incRad;
      this.cosInc[i] = cosI;
      this.sinInc[i] = Math.sin(incRad);
      this.raan0[i] = raanDeg * DEG2RAD;
      this.ecc[i] = e;
      this.argPe0[i] = argPeDeg * DEG2RAD;
      this.meanAnom0[i] = maDeg * DEG2RAD;
      this.meanMotion[i] = nRadSec;
      this.semiMajorKm[i] = aKm;
      this.semiMajorUnits[i] = aUnits;
      this.semiMinorUnits[i] = aUnits * Math.sqrt(1.0 - e * e);

      const perKm = aKm * (1.0 - e) - this.bodyRadiusKm;
      const apoKm = aKm * (1.0 + e) - this.bodyRadiusKm;
      this.perigeeKm[i] = perKm;
      this.apogeeKm[i] = apoKm;
      this.periodMin[i] = 1440.0 / mmRevDay;

      this.raanDot[i] = -j2Factor * cosI;
      this.argPeDot[i] = 0.5 * j2Factor * (5.0 * cosI * cosI - 1.0);

      if (this.bodyId === "moon") {
        // Moon orbit classes: 0=LLO (<500 km), 1=ELFO/Relay (Queqiao-2, Tiandu), 2=HEO/NRHO/DRO
        if (apoKm <= 600) this.orbitClass[i] = 0;
        else if (this.groupKeys[i] === "moon_relay") this.orbitClass[i] = 1;
        else this.orbitClass[i] = 2;
      } else {
        // Earth orbit classes: 0=LEO, 1=MEO, 2=GEO, 3=HEO
        if (e > 0.22) {
          this.orbitClass[i] = 3; // HEO / Molniya ("Арктика-М", "Меридиан", "Экспресс-РВ")
        } else if (perKm > 33000 && apoKm < 38500 && incDeg < 12.0) {
          this.orbitClass[i] = 2; // Equatorial GEO (ГСО)
        } else if (apoKm <= 2000) {
          this.orbitClass[i] = 0; // LEO
        } else {
          this.orbitClass[i] = 1; // MEO (ГЛОНАСС, GPS, Galileo, Скиф-Д)
        }
      }
    }

    /** Merge fresh live CelesTrak TLE entries into active catalog */
    applyLiveTles(tleItems) {
      let updated = 0;
      const newRecords = [];
      const seenNew = new Set();

      for (const item of tleItems) {
        const upName = item.name.toUpperCase().trim();
        // Skip debris, rocket bodies, and docked ISS/CSS sub-modules/ferries BEFORE checking noradToIndex!
        if (
          item.norad !== 25544 &&
          (item.norad === 49044 ||
            upName.includes(" DEB") ||
            upName.includes(" R/B") ||
            upName.startsWith("ISS (") ||
            upName.startsWith("ISS-") ||
            upName === "ISS" ||
            upName.includes("SOYUZ-MS") ||
            upName.includes("PROGRESS-MS") ||
            upName.includes("CREW DRAGON") ||
            upName.includes("CYGNUS") ||
            upName.startsWith("CSS (") ||
            upName.includes("SHENZHOU") ||
            upName.includes("TIANZHOU"))
        ) {
          continue;
        }

        const idx = this.noradToIndex.get(item.norad);
        if (idx !== undefined) {
          // Avoid overwriting synthetic procedural Starlink/OneWeb slots with unrelated NORAD IDs
          const curGrp = this.groupKeys[idx];
          if (idx >= 300 && curGrp === "starlink" && !upName.includes("STARLINK")) continue;
          if (idx >= 300 && curGrp === "oneweb" && !upName.includes("ONEWEB")) continue;

          this._setElementsAtIndex(
            idx,
            item.epochJd,
            item.inc,
            item.raan,
            item.ecc,
            item.argPe,
            item.meanAnom,
            item.meanMotion
          );
          updated++;
        } else if (!seenNew.has(item.norad)) {
          seenNew.add(item.norad);
          let grp = "other_comms";
          let cc = "US";
          let mdl = "leo_flat_comms";
          if (upName.includes("RASSVET") || upName.includes("BURO") || upName.includes("1440")) {
            grp = "buro1440"; cc = "RU"; mdl = "buro1440";
          } else if (upName.includes("STARLINK")) {
            grp = "starlink"; cc = "US"; mdl = "starlink";
          } else if (upName.includes("ONEWEB")) {
            grp = "oneweb"; cc = "GB"; mdl = "oneweb";
          } else if (upName.includes("QIANFAN") || upName.includes("G60")) {
            grp = "other_comms"; cc = "CN"; mdl = "leo_flat_comms";
          } else if (upName.includes("KUIPER") || upName.includes("ORBCOMM")) {
            grp = "other_comms"; cc = "US"; mdl = "leo_flat_comms";
          } else if (upName.includes("FLOCK") || upName.includes("DOVE") || upName.includes("LEMUR") || upName.includes("CUBESAT")) {
            grp = "science"; cc = "US"; mdl = "cubesat";
          } else if (upName.includes("ZORKIY") || upName.includes("SITRO")) {
            grp = "russia_gov"; cc = "RU"; mdl = "cubesat";
          } else if (upName.includes("COSMOS") || upName.includes("GLONASS")) {
            grp = upName.includes("GLONASS") ? "gnss" : "russia_gov";
            cc = "RU";
            mdl = upName.includes("GLONASS") ? "glonass" : "russian_eo";
          } else if (
            upName.includes("METEOR") || upName.includes("ARKTIKA") || upName.includes("RESURS") ||
            upName.includes("EXPRESS") || upName.includes("YAMAL") || upName.includes("GONETS") ||
            upName.includes("KONDOR")
          ) {
            grp = "russia_gov"; cc = "RU";
            mdl = (upName.includes("EXPRESS") || upName.includes("YAMAL")) ? "geo_comms" : "russian_eo";
          } else if (upName.startsWith("TIANHE") || upName.startsWith("TIANGONG") || item.norad === 48274) {
            grp = "stations"; cc = "CN"; mdl = "tiangong";
          } else if (upName.includes("BEIDOU")) {
            grp = "gnss"; cc = "CN"; mdl = "glonass";
          } else if (upName.includes("GALILEO")) {
            grp = "gnss"; cc = "EU"; mdl = "glonass";
          } else if (upName.includes("GPS") || upName.includes("NAVSTAR")) {
            grp = "gnss"; cc = "US"; mdl = "glonass";
          } else if (item.meanMotion > 0.96 && item.meanMotion < 1.04 && item.inc < 12.0) {
            mdl = "geo_comms";
          }
          newRecords.push({ item, grp, cc, mdl });
        }
      }

      if (newRecords.length > 0) {
        newRecords.sort((a, b) => {
          const prio = (g) => (g === "buro1440" ? 0 : g === "russia_gov" ? 1 : g === "stations" ? 2 : 3);
          return prio(a.grp) - prio(b.grp);
        });
        const slice = newRecords.slice(0, 2500);
        const oldN = this.count;
        const newN = oldN + slice.length;

        const grow = (OldArr, Ctor) => {
          const next = new Ctor(newN);
          next.set(OldArr);
          return next;
        };
        this.norad = grow(this.norad, Int32Array);
        this.launchYears = grow(this.launchYears, Int16Array);
        this.epochJd = grow(this.epochJd, Float64Array);
        this.inc = grow(this.inc, Float64Array);
        this.cosInc = grow(this.cosInc, Float64Array);
        this.sinInc = grow(this.sinInc, Float64Array);
        this.raan0 = grow(this.raan0, Float64Array);
        this.ecc = grow(this.ecc, Float64Array);
        this.argPe0 = grow(this.argPe0, Float64Array);
        this.meanAnom0 = grow(this.meanAnom0, Float64Array);
        this.meanMotion = grow(this.meanMotion, Float64Array);
        this.semiMajorUnits = grow(this.semiMajorUnits, Float64Array);
        this.semiMinorUnits = grow(this.semiMinorUnits, Float64Array);
        this.semiMajorKm = grow(this.semiMajorKm, Float64Array);
        this.perigeeKm = grow(this.perigeeKm, Float32Array);
        this.apogeeKm = grow(this.apogeeKm, Float32Array);
        this.periodMin = grow(this.periodMin, Float32Array);
        this.raanDot = grow(this.raanDot, Float64Array);
        this.argPeDot = grow(this.argPeDot, Float64Array);
        this.orbitClass = grow(this.orbitClass, Uint8Array);
        this.visibleMask = grow(this.visibleMask, Float32Array);

        const nextPos = new Float32Array(newN * 3);
        nextPos.set(this.positions.subarray(0, oldN * 3));
        this.positions = nextPos;
        const nextVel = new Float32Array(newN * 3);
        nextVel.set(this.velocities.subarray(0, oldN * 3));
        this.velocities = nextVel;
        this.basisPQ = new Float32Array(newN * 6);
        this._basisJd = -1e9;

        const nextCols = new Float32Array(newN * 3);
        nextCols.set(this.colors.subarray(0, oldN * 3));
        this.colors = nextCols;

        for (let k = 0; k < slice.length; k++) {
          const i = oldN + k;
          const { item, grp, cc, mdl } = slice[k];
          this.norad[i] = item.norad;
          this.names[i] = item.name;
          this.groupKeys[i] = grp;
          this.countries[i] = cc;
          this.modelKeys[i] = mdl;
          this.launchYears[i] = item.launchYear || 2026;
          this.noradToIndex.set(item.norad, i);
          this._setElementsAtIndex(i, item.epochJd, item.inc, item.raan, item.ecc, item.argPe, item.meanAnom, item.meanMotion);
          const gInfo = this.groups[grp] || { color: [0.8, 0.88, 1.0] };
          this.colors[i * 3] = gInfo.color[0];
          this.colors[i * 3 + 1] = gInfo.color[1];
          this.colors[i * 3 + 2] = gInfo.color[2];
          this.visibleMask[i] = 1.0;
        }
        this.count = newN;
      }

      // Invalidate cached J2 orbital plane basis when TLEs change
      if (updated > 0) this._basisJd = -1e9;
      return { updated, added: Math.min(newRecords.length, 2500) };
    }

    /** Refresh cached secular J2 orbital-plane basis vectors P, Q (changes only ~5°/day!) */
    _ensureBasisPQ(jd) {
      if (Math.abs(jd - this._basisJd) < 0.00035) return; // ~30 sim seconds tolerance (<0.002° error)
      this._basisJd = jd;
      const N = this.count;
      const epoch = this.epochJd;
      const cosIArr = this.cosInc;
      const sinIArr = this.sinInc;
      const raan0Arr = this.raan0;
      const argPe0Arr = this.argPe0;
      const rDotArr = this.raanDot;
      const wDotArr = this.argPeDot;
      const pq = this.basisPQ;

      for (let i = 0; i < N; i++) {
        const dt = (jd - epoch[i]) * SEC_PER_DAY;
        const raan = raan0Arr[i] + rDotArr[i] * dt;
        const argPe = argPe0Arr[i] + wDotArr[i] * dt;
        const cO = Math.cos(raan), sO = Math.sin(raan);
        const cw = Math.cos(argPe), sw = Math.sin(argPe);
        const ci = cosIArr[i], si = sinIArr[i];

        const k = i * 6;
        pq[k]     = cO * cw - sO * sw * ci;   // Px
        pq[k + 1] = sw * si;                  // Pz (WebGL Y)
        pq[k + 2] = -(sO * cw + cO * sw * ci);// -Py (WebGL Z)
        pq[k + 3] = -cO * sw - sO * cw * ci;  // Qx
        pq[k + 4] = cw * si;                  // Qz (WebGL Y)
        pq[k + 5] = -(-sO * sw + cO * cw * ci);// -Qy (WebGL Z)
      }
    }

    /** Propagate ALL satellites to Julian Date `jd` into `this.positions` & `this.velocities` (uses cached J2 plane basis!) */
    propagateAll(jd) {
      this._ensureBasisPQ(jd);
      const N = this.count;
      const pos = this.positions;
      const vel = this.velocities;
      const pq = this.basisPQ;
      const epoch = this.epochJd;
      const eccArr = this.ecc;
      const ma0Arr = this.meanAnom0;
      const mmArr = this.meanMotion;
      const aArr = this.semiMajorUnits;
      const bArr = this.semiMinorUnits;

      for (let i = 0; i < N; i++) {
        const dt = (jd - epoch[i]) * SEC_PER_DAY;
        const e = eccArr[i];
        let M = (ma0Arr[i] + mmArr[i] * dt) % TWO_PI;
        if (M < 0.0) M += TWO_PI;

        let E;
        if (e < 0.025) {
          const sM = Math.sin(M);
          E = M + e * sM * (1.0 + e * Math.cos(M));
        } else {
          E = e > 0.8 ? Math.PI : M;
          for (let it = 0; it < 6; it++) {
            const f = E - e * Math.sin(E) - M;
            E -= f / (1.0 - e * Math.cos(E));
            if (Math.abs(f) < 1e-8) break;
          }
        }

        const cosE = Math.cos(E);
        const sinE = Math.sin(E);
        const aU = aArr[i];
        const bU = bArr[i];
        const xOrb = aU * (cosE - e);
        const yOrb = bU * sinE;
        const vxOrb = -aU * sinE;
        const vyOrb = bU * cosE;

        const k = i * 6;
        const p3 = i * 3;
        const p0 = pq[k], p1 = pq[k + 1], p2 = pq[k + 2];
        const q0 = pq[k + 3], q1 = pq[k + 4], q2 = pq[k + 5];
        pos[p3]     = p0 * xOrb + q0 * yOrb;
        pos[p3 + 1] = p1 * xOrb + q1 * yOrb;
        pos[p3 + 2] = p2 * xOrb + q2 * yOrb;

        const vx = p0 * vxOrb + q0 * vyOrb;
        const vy = p1 * vxOrb + q1 * vyOrb;
        const vz = p2 * vxOrb + q2 * vyOrb;
        const invV = 1.0 / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1.0);
        vel[p3]     = vx * invV;
        vel[p3 + 1] = vy * invV;
        vel[p3 + 2] = vz * invV;
      }
    }

    /** Zero-allocation exact Float64 position & velocity into preallocated Float32/Array buffers (for Hero ISS!) */
    getPosVelInto(i, jd, outPos, outVel) {
      const dt = (jd - this.epochJd[i]) * SEC_PER_DAY;
      const e = this.ecc[i];
      let M = (this.meanAnom0[i] + this.meanMotion[i] * dt) % TWO_PI;
      if (M < 0.0) M += TWO_PI;

      let E = M;
      for (let it = 0; it < 6; it++) {
        E -= (E - e * Math.sin(E) - M) / (1.0 - e * Math.cos(E));
      }
      const cosE = Math.cos(E), sinE = Math.sin(E);
      const aUnits = this.semiMajorUnits[i];
      const bUnits = this.semiMinorUnits[i];
      const xOrb = aUnits * (cosE - e);
      const yOrb = bUnits * sinE;
      const vxOrb = -sinE;
      const vyOrb = (bUnits / aUnits) * cosE;

      const raan = this.raan0[i] + this.raanDot[i] * dt;
      const argPe = this.argPe0[i] + this.argPeDot[i] * dt;
      const cO = Math.cos(raan), sO = Math.sin(raan);
      const cw = Math.cos(argPe), sw = Math.sin(argPe);
      const ci = this.cosInc[i], si = this.sinInc[i];

      const Px = cO * cw - sO * sw * ci;
      const Py = sO * cw + cO * sw * ci;
      const Pz = sw * si;
      const Qx = -cO * sw - sO * cw * ci;
      const Qy = -sO * sw + cO * cw * ci;
      const Qz = cw * si;

      outPos[0] = Px * xOrb + Qx * yOrb;
      outPos[1] = Pz * xOrb + Qz * yOrb;
      outPos[2] = -(Py * xOrb + Qy * yOrb);

      outVel[0] = Px * vxOrb + Qx * vyOrb;
      outVel[1] = Pz * vxOrb + Qz * vyOrb;
      outVel[2] = -(Py * vxOrb + Qy * vyOrb);
    }

    /** Compute detailed state & velocity vector for a single satellite `i` at `jd` */
    getSatelliteState(i, jd) {
      const dt = (jd - this.epochJd[i]) * SEC_PER_DAY;
      const e = this.ecc[i];
      let M = (this.meanAnom0[i] + this.meanMotion[i] * dt) % TWO_PI;
      if (M < 0.0) M += TWO_PI;

      let E = M;
      for (let it = 0; it < 6; it++) {
        E -= (E - e * Math.sin(E) - M) / (1.0 - e * Math.cos(E));
      }

      const cosE = Math.cos(E);
      const sinE = Math.sin(E);
      const aUnits = this.semiMajorUnits[i];
      const aKm = this.semiMajorKm[i];
      const sqrt1me2 = Math.sqrt(1.0 - e * e);

      const xOrb = aUnits * (cosE - e);
      const yOrb = aUnits * sqrt1me2 * sinE;

      // Orbital plane velocity (km/s)
      const rUnits = aUnits * (1.0 - e * cosE);
      const rKm = rUnits * this.bodyRadiusKm;
      const vFactor = Math.sqrt(this.muBody * aKm) / rKm;
      const vxOrb = -vFactor * sinE;
      const vyOrb = vFactor * sqrt1me2 * cosE;

      const raan = this.raan0[i] + this.raanDot[i] * dt;
      const argPe = this.argPe0[i] + this.argPeDot[i] * dt;
      const inc = this.inc[i];

      const cO = Math.cos(raan), sO = Math.sin(raan);
      const cw = Math.cos(argPe), sw = Math.sin(argPe);
      const ci = this.cosInc[i], si = this.sinInc[i];

      const Px = cO * cw - sO * sw * ci;
      const Py = sO * cw + cO * sw * ci;
      const Pz = sw * si;
      const Qx = -cO * sw - sO * cw * ci;
      const Qy = -sO * sw + cO * cw * ci;
      const Qz = cw * si;

      const pos = [
        Px * xOrb + Qx * yOrb,
        Pz * xOrb + Qz * yOrb,
        -(Py * xOrb + Qy * yOrb)
      ];
      const vel = [
        Px * vxOrb + Qx * vyOrb,
        Pz * vxOrb + Qz * vyOrb,
        -(Py * vxOrb + Qy * vyOrb)
      ];

      const speedKmS = Math.hypot(vel[0], vel[1], vel[2]);

      // Sub-satellite geographic (WGS-84 geodetic ellipsoid for Earth) / selenographic (spherical for Moon) Lat/Lon & Altitude
      const spinRad = this.getBodyRotationRad(jd);
      const ra = Math.atan2(-pos[2], pos[0]);
      let lonDeg = ((ra - spinRad) * RAD2DEG) % 360.0;
      if (lonDeg > 180.0) lonDeg -= 360.0;
      if (lonDeg < -180.0) lonDeg += 360.0;

      let latDeg;
      let altKm;
      if (this.bodyId === "earth") {
        // Exact iterative WGS-84 geodetic latitude & height above ellipsoid (accurate to <10 m at all latitudes!)
        const pKm = Math.hypot(pos[0], pos[2]) * R_EARTH_KM;
        const zKm = pos[1] * R_EARTH_KM;
        let phi = Math.atan2(zKm, pKm * (1.0 - WGS84_E2));
        for (let k = 0; k < 4; k++) {
          const sPhi = Math.sin(phi);
          const N = R_EARTH_KM / Math.sqrt(1.0 - WGS84_E2 * sPhi * sPhi);
          phi = Math.atan2(zKm + WGS84_E2 * N * sPhi, pKm);
        }
        const sPhi = Math.sin(phi), cPhi = Math.cos(phi);
        const N = R_EARTH_KM / Math.sqrt(1.0 - WGS84_E2 * sPhi * sPhi);
        altKm = Math.abs(cPhi) > 0.1
          ? (pKm / cPhi - N)
          : (zKm / sPhi - N * (1.0 - WGS84_E2));
        latDeg = phi * RAD2DEG;
      } else {
        latDeg = Math.asin(Math.max(-1.0, Math.min(1.0, pos[1] / rUnits))) * RAD2DEG;
        altKm = rKm - this.bodyRadiusKm;
      }

      return {
        index: i,
        norad: this.norad[i],
        name: this.names[i],
        group: this.groupKeys[i],
        country: this.countries[i],
        model: this.modelKeys[i],
        launchYear: this.launchYears[i],
        pos,
        vel,
        speedKmS,
        altKm,
        perigeeKm: this.perigeeKm[i],
        apogeeKm: this.apogeeKm[i],
        incDeg: inc * RAD2DEG,
        periodMin: this.periodMin[i],
        latDeg,
        lonDeg,
        meta: this.meta[String(this.norad[i])] || null
      };
    }

    /** Zero-allocation velocity direction computation for fast 3D LOD neighbor orientation */
    computeVelocityInto(i, jd, outVel) {
      this._ensureBasisPQ(jd);
      const dt = (jd - this.epochJd[i]) * SEC_PER_DAY;
      const e = this.ecc[i];
      let M = (this.meanAnom0[i] + this.meanMotion[i] * dt) % TWO_PI;
      if (M < 0.0) M += TWO_PI;

      let E;
      if (e < 0.025) {
        const sM = Math.sin(M);
        E = M + e * sM * (1.0 + e * Math.cos(M));
      } else {
        E = M;
        for (let it = 0; it < 3; it++) {
          E -= (E - e * Math.sin(E) - M) / (1.0 - e * Math.cos(E));
        }
      }

      const vxOrb = -Math.sin(E);
      const vyOrb = (this.semiMinorUnits[i] / this.semiMajorUnits[i]) * Math.cos(E);

      const k = i * 6;
      const pq = this.basisPQ;
      outVel[0] = pq[k]     * vxOrb + pq[k + 3] * vyOrb;
      outVel[1] = pq[k + 1] * vxOrb + pq[k + 4] * vyOrb;
      outVel[2] = pq[k + 2] * vxOrb + pq[k + 5] * vyOrb;
    }

    /** Sample full 3D closed orbital ellipse into reusable preallocated buffer */
    sampleOrbitCurve(i, jd, segments = 180) {
      if (this._lastCurveIdx === i && this._lastCurveSegs === segments && Math.abs(jd - this._lastCurveJd) < 0.00004) {
        return this.orbitCurveBuf;
      }
      this._lastCurveIdx = i;
      this._lastCurveSegs = segments;
      this._lastCurveJd = jd;

      const dt = (jd - this.epochJd[i]) * SEC_PER_DAY;
      const e = this.ecc[i];
      const a = this.semiMajorUnits[i];
      const b = a * Math.sqrt(1.0 - e * e);
      const raan = this.raan0[i] + this.raanDot[i] * dt;
      const argPe = this.argPe0[i] + this.argPeDot[i] * dt;
      const inc = this.inc[i];

      const cO = Math.cos(raan), sO = Math.sin(raan);
      const cw = Math.cos(argPe), sw = Math.sin(argPe);
      const ci = this.cosInc[i], si = this.sinInc[i];

      const Px = cO * cw - sO * sw * ci;
      const Py = sO * cw + cO * sw * ci;
      const Pz = sw * si;
      const Qx = -cO * sw - sO * cw * ci;
      const Qy = -sO * sw + cO * cw * ci;
      const Qz = cw * si;

      if (this.orbitCurveBuf.length < (segments + 1) * 3) {
        this.orbitCurveBuf = new Float32Array((segments + 1) * 3);
      }
      const out = this.orbitCurveBuf;
      for (let s = 0; s <= segments; s++) {
        const E = (s / segments) * TWO_PI;
        const xOrb = a * (Math.cos(E) - e);
        const yOrb = b * Math.sin(E);
        const k = s * 3;
        out[k] = Px * xOrb + Qx * yOrb;
        out[k + 1] = Pz * xOrb + Qz * yOrb;
        out[k + 2] = -(Py * xOrb + Qy * yOrb);
      }
      return out;
    }
  }

  window.OrbitalMath = {
    R_EARTH_KM,
    R_MOON_KM,
    msToJulianDate,
    gmstFromJd,
    moonDirectionInto,
    moonSpinAngleFromJd,
    sunDirectionInto,
    sunDirectionFromJd,
    parseTleText,
    OrbitalSystem
  };
})();
