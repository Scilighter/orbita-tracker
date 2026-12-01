/**
 * ORBITA — High-Detail Dual-LOD (HIGH & LOW) 3D PBR Spacecraft Model Library
 * Includes:
 *   - 1:1 Authentic International Space Station (МКС / ISS) with all ROS & USOS modules,
 *     open-lattice 109m ITS truss, SARJ rotary joints, HRS & PVR radiators, Canadarm2, ERA,
 *     Crew Dragon, Cygnus, 2x Soyuz MS, 2x Progress MS, 8x split golden SAW blankets + 6x angled iROSA!
 *   - AURORA-7 grade mechanical detail on all 7 satellite platforms (Buro 1440 Rassvet, Starlink v2 Mini,
 *     GLONASS-K, Meteor-M / Arktika-M, OneWeb, Express-AMU / Yamal, Hubble / Resurs-P):
 *     SADA drive drums, clevis yokes, hinged solar wings, quad RCS thruster bells, toroidal collars,
 *     open-lattice truss booms, helical coils, tripod Cassegrain dishes, star trackers & crinkled MLI.
 *
 * Interleaved Vertex Layout (16 floats = 64 bytes per vertex):
 *   [0..2]   vec3 aPos       (px, py, pz)
 *   [3..5]   vec3 aNorm      (nx, ny, nz)
 *   [6..8]   vec3 aBaseColor (r, g, b)
 *   [9..12]  vec4 aMatTag    (metallic, roughness, emissive, partTag)
 *   [13..15] vec3 aUvKind    (u, v, matKind)
 *
 * matKind procedural shader micro-materials:
 *   0 = Smooth aerospace metal / paint / glass
 *   1 = Photovoltaic silicon solar cell grid (chamfered cells + busbars + micro-fingers)
 *   2 = Crinkled Gold / Silver Kapton MLI foil (ridged Voronoi creases + quilt seams)
 *   3 = Ribbed pressurized Whipple shield / riveted aerospace hull panels
 *   4 = Thermal radiator accordion & heat-pipe louvers
 *   5 = Active phased-array (AFAR) / SAR antenna subarray tiles
 *   6 = Carbon-fiber composite weave (CFRP)
 *   7 = ISS golden-amber SAW solar blanket grid
 */
(function () {
  "use strict";

  const VERTEX_FLOATS = 16;

  // Material presets: [r, g, b, metallic, roughness, emissive, matKind]
  const MAT = {
    GOLD_MLI:      [0.97, 0.74, 0.20, 0.96, 0.20, 0.00, 2.0],
    GOLD_DARK:     [0.82, 0.56, 0.13, 0.94, 0.28, 0.00, 2.0],
    SILVER_MLI:    [0.91, 0.93, 0.97, 0.94, 0.17, 0.00, 2.0],
    TITANIUM:      [0.80, 0.83, 0.88, 0.91, 0.20, 0.00, 3.0],
    ALUM_WHIPPLE:  [0.88, 0.91, 0.95, 0.90, 0.18, 0.00, 3.0],
    ROS_CREAM:     [0.86, 0.84, 0.78, 0.68, 0.25, 0.00, 3.0],
    ROS_OLIVE:     [0.34, 0.40, 0.36, 0.64, 0.27, 0.00, 3.0],
    BEAM_TAN:      [0.78, 0.70, 0.57, 0.22, 0.46, 0.00, 2.0],
    WHITE_THERM:   [0.92, 0.94, 0.97, 0.32, 0.26, 0.00, 3.0],
    RADIATOR:      [0.91, 0.94, 0.98, 0.65, 0.20, 0.00, 4.0],
    DARK_ANOD:     [0.15, 0.18, 0.23, 0.85, 0.28, 0.00, 0.0],
    CARBON:        [0.10, 0.12, 0.16, 0.35, 0.34, 0.00, 6.0],
    SOLAR_CELL:    [0.05, 0.19, 0.56, 0.46, 0.11, 0.02, 1.0],
    SOLAR_IROSA:   [0.04, 0.13, 0.40, 0.52, 0.10, 0.02, 1.0],
    SOLAR_ISS_SAW: [0.86, 0.56, 0.15, 0.78, 0.19, 0.03, 7.0],
    PHASED_ARRAY:  [0.85, 0.88, 0.92, 0.55, 0.22, 0.00, 5.0],
    COPPER:        [0.88, 0.49, 0.25, 0.96, 0.19, 0.00, 0.0],
    OPTIC_GLASS:   [0.05, 0.60, 0.78, 0.35, 0.04, 0.42, 0.0],
    LASER_LENS:    [0.10, 0.94, 0.80, 0.15, 0.05, 1.55, 0.0],
    ION_PLASMA:    [0.24, 0.86, 1.00, 0.00, 0.10, 2.25, 0.0],
    BEACON_GREEN:  [0.15, 1.00, 0.42, 0.00, 0.10, 2.65, 0.0],
    BEACON_RED:    [1.00, 0.18, 0.16, 0.00, 0.10, 2.65, 0.0],
    BEACON_WHITE:  [1.00, 0.95, 0.84, 0.00, 0.10, 2.40, 0.0],
    SUIT_WHITE:    [0.94, 0.95, 0.97, 0.18, 0.36, 0.00, 0.0],
    SUIT_GREY:     [0.64, 0.68, 0.74, 0.25, 0.44, 0.00, 0.0],
    VISOR_GOLD:    [0.98, 0.78, 0.24, 0.98, 0.06, 0.06, 0.0],
    RU_RED:        [0.86, 0.16, 0.16, 0.30, 0.32, 0.00, 0.0],
    RU_ACCENT:     [0.12, 0.38, 0.82, 0.38, 0.28, 0.00, 0.0]
  };

  class MeshBuilder {
    constructor() {
      this.verts = [];
    }

    pushTri(p0, p1, p2, n0, n1, n2, uv0, uv1, uv2, mat, tag = 0.0) {
      const v = this.verts;
      const pts = [p0, p1, p2];
      const nms = [n0, n1, n2];
      const uvs = [uv0, uv1, uv2];
      const kind = mat[6] !== undefined ? mat[6] : 0.0;
      for (let k = 0; k < 3; k++) {
        v.push(
          pts[k][0], pts[k][1], pts[k][2],
          nms[k][0], nms[k][1], nms[k][2],
          mat[0], mat[1], mat[2],
          mat[3], mat[4], mat[5], tag,
          uvs[k][0], uvs[k][1], kind
        );
      }
    }

    pushFlatTri(p0, p1, p2, uv0, uv1, uv2, mat, tag = 0.0) {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1.0;
      const n = [nx / l, ny / l, nz / l];
      this.pushTri(p0, p1, p2, n, n, n, uv0, uv1, uv2, mat, tag);
    }

    pushQuad(p0, p1, p2, p3, mat, tag = 0.0, uScale = 1.0, vScale = 1.0) {
      const u0 = [0, 0], u1 = [uScale, 0], u2 = [uScale, vScale], u3 = [0, vScale];
      this.pushFlatTri(p0, p1, p2, u0, u1, u2, mat, tag);
      this.pushFlatTri(p0, p2, p3, u0, u2, u3, mat, tag);
    }

    _xf(p, tx, ty, tz, rx, ry, rz) {
      let x = p[0], y = p[1], z = p[2];
      if (rx) { const c = Math.cos(rx), s = Math.sin(rx); const ny = y * c - z * s; z = y * s + z * c; y = ny; }
      if (ry) { const c = Math.cos(ry), s = Math.sin(ry); const nx = x * c + z * s; z = -x * s + z * c; x = nx; }
      if (rz) { const c = Math.cos(rz), s = Math.sin(rz); const nx = x * c - y * s; y = x * s + y * c; x = nx; }
      return [x + tx, y + ty, z + tz];
    }

    _xfN(n, rx, ry, rz) {
      return this._xf(n, 0, 0, 0, rx, ry, rz);
    }

    addBox(sx, sy, sz, mat, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, tag = 0.0, uvScale = [1, 1] } = opts;
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const [us, vs] = uvScale;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);
      this.pushQuad(f(-hx,-hy, hz), f( hx,-hy, hz), f( hx, hy, hz), f(-hx, hy, hz), mat, tag, us, vs);
      this.pushQuad(f( hx,-hy,-hz), f(-hx,-hy,-hz), f(-hx, hy,-hz), f( hx, hy,-hz), mat, tag, us, vs);
      this.pushQuad(f( hx,-hy, hz), f( hx,-hy,-hz), f( hx, hy,-hz), f( hx, hy, hz), mat, tag, us, vs);
      this.pushQuad(f(-hx,-hy,-hz), f(-hx,-hy, hz), f(-hx, hy, hz), f(-hx, hy,-hz), mat, tag, us, vs);
      this.pushQuad(f(-hx, hy, hz), f( hx, hy, hz), f( hx, hy,-hz), f(-hx, hy,-hz), mat, tag, us, vs);
      this.pushQuad(f(-hx,-hy,-hz), f( hx,-hy,-hz), f( hx,-hy, hz), f(-hx,-hy, hz), mat, tag, us, vs);
    }

    addCrinkledBox(sx, sy, sz, mat, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, amp = 0.016, segs = 5, tag = 0.0 } = opts;
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);

      const faces = [
        { u: [sx, 0, 0], v: [0, sy, 0], n: [0, 0, 1], o: [-hx, -hy, hz] },
        { u: [-sx, 0, 0], v: [0, sy, 0], n: [0, 0, -1], o: [hx, -hy, -hz] },
        { u: [0, 0, -sz], v: [0, sy, 0], n: [1, 0, 0], o: [hx, -hy, hz] },
        { u: [0, 0, sz], v: [0, sy, 0], n: [-1, 0, 0], o: [-hx, -hy, -hz] },
        { u: [sx, 0, 0], v: [0, 0, -sz], n: [0, 1, 0], o: [-hx, hy, hz] },
        { u: [sx, 0, 0], v: [0, 0, sz], n: [0, -1, 0], o: [-hx, -hy, -hz] }
      ];

      for (let fi = 0; fi < faces.length; fi++) {
        const fc = faces[fi];
        const grid = [];
        for (let j = 0; j <= segs; j++) {
          const row = [];
          const tv = j / segs;
          for (let i = 0; i <= segs; i++) {
            const tu = i / segs;
            const border = Math.min(tu, 1 - tu, tv, 1 - tv);
            const env = border > 0.01 ? 1.0 : 0.0;
            const h = (Math.sin(i * 7.3 + j * 11.7 + fi * 3.1) + 0.5 * Math.cos(i * 13.1 - j * 5.9)) * amp * env;
            const px = fc.o[0] + fc.u[0] * tu + fc.v[0] * tv + fc.n[0] * h;
            const py = fc.o[1] + fc.u[1] * tu + fc.v[1] * tv + fc.n[1] * h;
            const pz = fc.o[2] + fc.u[2] * tu + fc.v[2] * tv + fc.n[2] * h;
            row.push({ p: f(px, py, pz), uv: [tu * 2.0, tv * 2.0] });
          }
          grid.push(row);
        }
        for (let j = 0; j < segs; j++) {
          for (let i = 0; i < segs; i++) {
            const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
            const m = ((i + j + fi) % 3 === 0 && mat === MAT.GOLD_MLI) ? MAT.GOLD_DARK : mat;
            this.pushFlatTri(a.p, b.p, c.p, a.uv, b.uv, c.uv, m, tag);
            this.pushFlatTri(a.p, c.p, d.p, a.uv, c.uv, d.uv, mat, tag);
          }
        }
      }
    }

    addCylinder(rBot, rTop, height, segs, mat, opts = {}) {
      const {
        tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0,
        capBot = true, capTop = true, smooth = true, tag = 0.0, uvScale = [2, 1], angleOffset = 0.0
      } = opts;
      const hy = height * 0.5;
      const dr = rBot - rTop;
      const sl = Math.hypot(dr, height) || 1.0;
      const nyL = dr / sl, nrL = height / sl;
      const [us, vs] = uvScale;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);
      const fn = (x, y, z) => this._xfN([x, y, z], rx, ry, rz);

      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs;
        const a0 = angleOffset + u0 * Math.PI * 2;
        const a1 = angleOffset + u1 * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p00 = f(rBot * c0, -hy, rBot * s0);
        const p10 = f(rBot * c1, -hy, rBot * s1);
        const p11 = f(rTop * c1,  hy, rTop * s1);
        const p01 = f(rTop * c0,  hy, rTop * s0);

        if (smooth) {
          const n0 = fn(nrL * c0, nyL, nrL * s0);
          const n1 = fn(nrL * c1, nyL, nrL * s1);
          this.pushTri(p00, p01, p11, n0, n0, n1, [u0*us, 0], [u0*us, vs], [u1*us, vs], mat, tag);
          this.pushTri(p00, p11, p10, n0, n1, n1, [u0*us, 0], [u1*us, vs], [u1*us, 0], mat, tag);
        } else {
          this.pushQuad(p00, p01, p11, p10, mat, tag, us / segs * 4, vs);
        }
        if (capTop && rTop > 1e-5) {
          const nt = fn(0, 1, 0);
          this.pushTri(f(0, hy, 0), p11, p01, nt, nt, nt, [0.5, 0.5], [0.5+0.5*c1, 0.5+0.5*s1], [0.5+0.5*c0, 0.5+0.5*s0], mat, tag);
        }
        if (capBot && rBot > 1e-5) {
          const nb = fn(0, -1, 0);
          this.pushTri(f(0, -hy, 0), p00, p10, nb, nb, nb, [0.5, 0.5], [0.5+0.5*c0, 0.5+0.5*s0], [0.5+0.5*c1, 0.5+0.5*s1], mat, tag);
        }
      }
    }

    addTorus(majorR, minorR, majSegs, minSegs, mat, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, tag = 0.0 } = opts;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);
      const fn = (x, y, z) => this._xfN([x, y, z], rx, ry, rz);

      for (let i = 0; i < majSegs; i++) {
        const u0 = i / majSegs, u1 = (i + 1) / majSegs;
        const t0 = u0 * Math.PI * 2, t1 = u1 * Math.PI * 2;
        const ct0 = Math.cos(t0), st0 = Math.sin(t0);
        const ct1 = Math.cos(t1), st1 = Math.sin(t1);
        for (let j = 0; j < minSegs; j++) {
          const v0 = j / minSegs, v1 = (j + 1) / minSegs;
          const p0 = v0 * Math.PI * 2, p1 = v1 * Math.PI * 2;
          const cp0 = Math.cos(p0), sp0 = Math.sin(p0);
          const cp1 = Math.cos(p1), sp1 = Math.sin(p1);

          const vtx = (ct, st, cp, sp) => f((majorR + minorR * cp) * ct, minorR * sp, (majorR + minorR * cp) * st);
          const nrm = (ct, st, cp, sp) => fn(cp * ct, sp, cp * st);

          const a = vtx(ct0, st0, cp0, sp0), b = vtx(ct1, st1, cp0, sp0);
          const c = vtx(ct1, st1, cp1, sp1), d = vtx(ct0, st0, cp1, sp1);
          const na = nrm(ct0, st0, cp0, sp0), nb = nrm(ct1, st1, cp0, sp0);
          const nc = nrm(ct1, st1, cp1, sp1), nd = nrm(ct0, st0, cp1, sp1);

          this.pushTri(a, b, c, na, nb, nc, [u0*4, v0], [u1*4, v0], [u1*4, v1], mat, tag);
          this.pushTri(a, c, d, na, nc, nd, [u0*4, v0], [u1*4, v1], [u0*4, v1], mat, tag);
        }
      }
    }

    addSphere(radius, latSegs, lonSegs, mat, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, sx = 1, sy = 1, sz = 1, tag = 0.0 } = opts;
      for (let j = 0; j < latSegs; j++) {
        const v0 = j / latSegs, v1 = (j + 1) / latSegs;
        const p0 = v0 * Math.PI, p1 = v1 * Math.PI;
        for (let i = 0; i < lonSegs; i++) {
          const u0 = i / lonSegs, u1 = (i + 1) / lonSegs;
          const t0 = u0 * Math.PI * 2, t1 = u1 * Math.PI * 2;
          const n00 = [Math.sin(p0)*Math.cos(t0), Math.cos(p0), Math.sin(p0)*Math.sin(t0)];
          const n10 = [Math.sin(p0)*Math.cos(t1), Math.cos(p0), Math.sin(p0)*Math.sin(t1)];
          const n11 = [Math.sin(p1)*Math.cos(t1), Math.cos(p1), Math.sin(p1)*Math.sin(t1)];
          const n01 = [Math.sin(p1)*Math.cos(t0), Math.cos(p1), Math.sin(p1)*Math.sin(t0)];
          const v = (n) => [tx + n[0]*radius*sx, ty + n[1]*radius*sy, tz + n[2]*radius*sz];
          this.pushTri(v(n00), v(n10), v(n11), n00, n10, n11, [u0*2, v0*2], [u1*2, v0*2], [u1*2, v1*2], mat, tag);
          this.pushTri(v(n00), v(n11), v(n01), n00, n11, n01, [u0*2, v0*2], [u1*2, v1*2], [u0*2, v1*2], mat, tag);
        }
      }
    }

    addTube(p0, p1, radius, segs, mat, tag = 0.0) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) return;
      const ax = [dx / len, dy / len, dz / len];
      const up = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let s1 = [up[1]*ax[2] - up[2]*ax[1], up[2]*ax[0] - up[0]*ax[2], up[0]*ax[1] - up[1]*ax[0]];
      const ls = Math.hypot(s1[0], s1[1], s1[2]) || 1;
      s1 = [s1[0]/ls, s1[1]/ls, s1[2]/ls];
      const s2 = [ax[1]*s1[2] - ax[2]*s1[1], ax[2]*s1[0] - ax[0]*s1[2], ax[0]*s1[1] - ax[1]*s1[0]];

      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs;
        const a0 = u0 * Math.PI * 2, a1 = u1 * Math.PI * 2;
        const n0 = [s1[0]*Math.cos(a0) + s2[0]*Math.sin(a0), s1[1]*Math.cos(a0) + s2[1]*Math.sin(a0), s1[2]*Math.cos(a0) + s2[2]*Math.sin(a0)];
        const n1 = [s1[0]*Math.cos(a1) + s2[0]*Math.sin(a1), s1[1]*Math.cos(a1) + s2[1]*Math.sin(a1), s1[2]*Math.cos(a1) + s2[2]*Math.sin(a1)];
        const v00 = [p0[0] + n0[0]*radius, p0[1] + n0[1]*radius, p0[2] + n0[2]*radius];
        const v01 = [p1[0] + n0[0]*radius, p1[1] + n0[1]*radius, p1[2] + n0[2]*radius];
        const v11 = [p1[0] + n1[0]*radius, p1[1] + n1[1]*radius, p1[2] + n1[2]*radius];
        const v10 = [p0[0] + n1[0]*radius, p0[1] + n1[1]*radius, p0[2] + n1[2]*radius];
        this.pushTri(v00, v01, v11, n0, n0, n1, [u0, 0], [u0, 1], [u1, 1], mat, tag);
        this.pushTri(v00, v11, v10, n0, n1, n1, [u0, 0], [u1, 1], [u1, 0], mat, tag);
      }
    }

    /** Open-lattice 3D aerospace truss between p0 and p1 (sides=3 or 4, with diagonal bracing!) */
    addTruss(p0, p1, radius, bays, sides, strutR, mat, tag = 0.0) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) return;
      const ax = [dx / len, dy / len, dz / len];
      const up = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let s1 = [up[1]*ax[2] - up[2]*ax[1], up[2]*ax[0] - up[0]*ax[2], up[0]*ax[1] - up[1]*ax[0]];
      const ls = Math.hypot(s1[0], s1[1], s1[2]) || 1;
      s1 = [s1[0]/ls, s1[1]/ls, s1[2]/ls];
      const s2 = [ax[1]*s1[2] - ax[2]*s1[1], ax[2]*s1[0] - ax[0]*s1[2], ax[0]*s1[1] - ax[1]*s1[0]];

      const ringAt = (t) => {
        const cx = p0[0] + dx * t, cy = p0[1] + dy * t, cz = p0[2] + dz * t;
        const pts = [];
        for (let k = 0; k < sides; k++) {
          const ang = (k / sides) * Math.PI * 2 + Math.PI / sides;
          const ca = Math.cos(ang) * radius, sa = Math.sin(ang) * radius;
          pts.push([cx + s1[0]*ca + s2[0]*sa, cy + s1[1]*ca + s2[1]*sa, cz + s1[2]*ca + s2[2]*sa]);
        }
        return pts;
      };

      const rStart = ringAt(0), rEnd = ringAt(1);
      for (let k = 0; k < sides; k++) {
        this.addTube(rStart[k], rEnd[k], strutR * 1.2, 5, mat, tag);
      }
      for (let b = 0; b <= bays; b++) {
        const rCur = ringAt(b / bays);
        for (let k = 0; k < sides; k++) {
          this.addTube(rCur[k], rCur[(k + 1) % sides], strutR * 0.85, 4, mat, tag);
        }
        if (b < bays) {
          const rNext = ringAt((b + 1) / bays);
          for (let k = 0; k < sides; k++) {
            const kNext = (k + 1) % sides;
            if (b % 2 === 0) this.addTube(rCur[k], rNext[kNext], strutR * 0.72, 4, mat, tag);
            else this.addTube(rCur[kNext], rNext[k], strutR * 0.72, 4, mat, tag);
          }
        }
      }
    }

    /** Contoured parabolic rocket/RCS bell nozzle pointing along local -Y */
    addThrusterBell(rThroat, rExit, height, segs, mat, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, tag = 0.0 } = opts;
      const rings = 5;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);
      const fn = (x, y, z) => this._xfN([x, y, z], rx, ry, rz);

      for (let j = 0; j < rings; j++) {
        const t0 = j / rings, t1 = (j + 1) / rings;
        const r0 = rThroat + (rExit - rThroat) * (1.0 - Math.pow(1.0 - t0, 1.8));
        const r1 = rThroat + (rExit - rThroat) * (1.0 - Math.pow(1.0 - t1, 1.8));
        const y0 = -t0 * height, y1 = -t1 * height;
        for (let i = 0; i < segs; i++) {
          const u0 = i / segs, u1 = (i + 1) / segs;
          const a0 = u0 * Math.PI * 2, a1 = u1 * Math.PI * 2;
          const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          const p00 = f(r0*c0, y0, r0*s0), p10 = f(r0*c1, y0, r0*s1);
          const p11 = f(r1*c1, y1, r1*s1), p01 = f(r1*c0, y1, r1*s0);
          const n0 = fn(c0, 0.32, s0), n1 = fn(c1, 0.32, s1);
          this.pushTri(p00, p10, p11, n0, n1, n1, [u0, t0], [u1, t0], [u1, t1], mat, tag);
          this.pushTri(p00, p11, p01, n0, n1, n0, [u0, t0], [u1, t1], [u0, t1], mat, tag);
        }
      }
    }

    /** 3D coiled helical antenna along local +Y */
    addHelix(turns, coilR, height, tubeR, steps, mat, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, tag = 0.0 } = opts;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);
      let prev = f(coilR, 0, 0);
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const ang = t * turns * Math.PI * 2;
        const cur = f(coilR * Math.cos(ang), t * height, coilR * Math.sin(ang));
        this.addTube(prev, cur, tubeR, 5, mat, tag);
        prev = cur;
      }
    }

    /** Parabolic reflector dish with rim torus, rear stiffener ribs, tripod & Cassegrain feed horn */
    addDish(radius, depth, matDish, matTrim, opts = {}) {
      const { tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, hi = true, tag = 0.0 } = opts;
      const rSegs = hi ? 8 : 4;
      const aSegs = hi ? 26 : 14;
      const f = (x, y, z) => this._xf([x, y, z], tx, ty, tz, rx, ry, rz);
      const fn = (x, y, z) => this._xfN([x, y, z], rx, ry, rz);

      for (let j = 0; j < rSegs; j++) {
        const t0 = j / rSegs, t1 = (j + 1) / rSegs;
        const r0 = radius * t0, r1 = radius * t1;
        const y0 = depth * t0 * t0, y1 = depth * t1 * t1;
        for (let i = 0; i < aSegs; i++) {
          const u0 = i / aSegs, u1 = (i + 1) / aSegs;
          const a0 = u0 * Math.PI * 2, a1 = u1 * Math.PI * 2;
          const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          const p00 = f(r0*c0, y0, r0*s0), p10 = f(r0*c1, y0, r0*s1);
          const p11 = f(r1*c1, y1, r1*s1), p01 = f(r1*c0, y1, r1*s0);
          const n0 = fn(-0.4*t0*c0, 0.92, -0.4*t0*s0);
          const n1 = fn(-0.4*t1*c1, 0.92, -0.4*t1*s1);
          this.pushTri(p00, p11, p10, n0, n1, n0, [u0, t0], [u1, t1], [u1, t0], matDish, tag);
          this.pushTri(p00, p01, p11, n0, n1, n1, [u0, t0], [u0, t1], [u1, t1], matDish, tag);
          const nb = fn(0.4*t1*c0, -0.92, 0.4*t1*s0);
          this.pushTri(p00, p10, p11, nb, nb, nb, [u0, t0], [u1, t0], [u1, t1], MAT.CARBON, tag);
          this.pushTri(p00, p11, p01, nb, nb, nb, [u0, t0], [u1, t1], [u0, t1], MAT.CARBON, tag);
        }
      }
      if (hi) {
        this.addTorus(radius, radius * 0.026, 24, 6, matTrim, { tx, ty: ty, tz, rx, ry, rz, tag });
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          this.addTube(
            f(0, -radius * 0.03, 0),
            f(radius * 0.52 * ca, depth * 0.27 - radius * 0.05, radius * 0.52 * sa),
            radius * 0.022, 5, MAT.DARK_ANOD, tag
          );
          this.addTube(
            f(radius * 0.52 * ca, depth * 0.27 - radius * 0.05, radius * 0.52 * sa),
            f(radius * 0.92 * ca, depth * 0.84 - radius * 0.03, radius * 0.92 * sa),
            radius * 0.018, 5, MAT.DARK_ANOD, tag
          );
        }
      }
      const apex = f(0, depth + radius * 0.52, 0);
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI * 2) / 3 + 0.5;
        const base = f(radius * 0.68 * Math.cos(ang), depth * 0.46, radius * 0.68 * Math.sin(ang));
        this.addTube(base, apex, radius * 0.020, hi ? 6 : 4, MAT.DARK_ANOD, tag);
      }
      this.addCylinder(radius * 0.14, radius * 0.06, radius * 0.13, hi ? 14 : 8, matTrim, {
        tx: apex[0], ty: apex[1], tz: apex[2], rx, ry, rz, tag
      });
    }

    /** AURORA-7 grade articulated solar wing along Z axis (SADA drum + clevis yoke + framed cells + rear ribs + hinges) */
    addSolarWingZ(sign, startZ, nPanels, panelLen, panelWidth, hi = true, cellMat = MAT.SOLAR_CELL, tag = 1.0) {
      const zDrum = sign * (startZ - 0.04);
      const zHinge = sign * (startZ + 0.08);
      const zFirst = sign * (startZ + 0.28);

      // SADA Drive Drum + yoke spreader struts
      if (hi) {
        this.addCylinder(0.085, 0.072, 0.10, 14, MAT.TITANIUM, { tz: zDrum, rx: Math.PI / 2 });
        this.addCylinder(0.042, 0.042, 0.14, 12, MAT.GOLD_MLI, { tz: zHinge, rx: Math.PI / 2, tag });
      }
      this.addTube([0, 0, zDrum], [0, 0, zHinge], 0.028, hi ? 8 : 5, MAT.DARK_ANOD, tag);
      this.addTube([0, 0, zHinge], [ panelWidth * 0.36, 0, zFirst], 0.017, hi ? 6 : 4, MAT.TITANIUM, tag);
      this.addTube([0, 0, zHinge], [-panelWidth * 0.36, 0, zFirst], 0.017, hi ? 6 : 4, MAT.TITANIUM, tag);
      if (hi) {
        this.addTube([-panelWidth * 0.38, 0, zFirst], [panelWidth * 0.38, 0, zFirst], 0.015, 6, MAT.TITANIUM, tag);
      }

      const gap = 0.045;
      const rail = 0.028;
      for (let p = 0; p < nPanels; p++) {
        const cz = sign * (startZ + 0.28 + p * (panelLen + gap) + panelLen * 0.5);
        if (hi) {
          // 4 outer anodized frame rails
          this.addBox(panelWidth, 0.026, rail, MAT.DARK_ANOD, { tz: cz - panelLen * 0.5 + rail * 0.5, tag });
          this.addBox(panelWidth, 0.026, rail, MAT.DARK_ANOD, { tz: cz + panelLen * 0.5 - rail * 0.5, tag });
          this.addBox(rail, 0.026, panelLen, MAT.DARK_ANOD, { tx: -panelWidth * 0.5 + rail * 0.5, tz: cz, tag });
          this.addBox(rail, 0.026, panelLen, MAT.DARK_ANOD, { tx:  panelWidth * 0.5 - rail * 0.5, tz: cz, tag });
          // Front procedural silicon cell sheet (+Y) & Rear CFRP substrate (-Y) + Kapton harness
          this.addBox(panelWidth - rail * 1.8, 0.010, panelLen - rail * 1.8, cellMat, {
            ty: 0.008, tz: cz, tag, uvScale: [1.0, 1.4]
          });
          this.addBox(panelWidth - rail * 1.8, 0.010, panelLen - rail * 1.8, MAT.CARBON, {
            ty: -0.008, tz: cz, tag, uvScale: [2.0, 2.0]
          });
          this.addBox(0.032, 0.014, panelLen - rail, MAT.GOLD_MLI, { tx:  panelWidth * 0.22, ty: -0.015, tz: cz, tag });
          this.addBox(0.032, 0.014, panelLen - rail, MAT.GOLD_MLI, { tx: -panelWidth * 0.22, ty: -0.015, tz: cz, tag });
        } else {
          this.addBox(panelWidth, 0.020, panelLen, MAT.DARK_ANOD, { tz: cz, tag });
          this.addBox(panelWidth - 0.04, 0.024, panelLen - 0.04, cellMat, { tz: cz, tag, uvScale: [1.0, 1.4] });
        }

        if (p < nPanels - 1) {
          const hz = sign * (startZ + 0.28 + (p + 1) * panelLen + (p + 0.5) * gap);
          for (const hxPos of [-panelWidth * 0.32, panelWidth * 0.32]) {
            this.addBox(0.036, 0.028, gap + 0.03, MAT.GOLD_MLI, { tx: hxPos, tz: hz, tag });
          }
        }
      }
    }

    /** Add 4 corner RCS quad-thruster pods to a satellite bus */
    addRcsQuadPods(rxPos, ryPos, rzPos, scale = 1.0) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const px = sx * rxPos, py = ryPos, pz = sz * rzPos;
          this.addBox(0.065 * scale, 0.055 * scale, 0.065 * scale, MAT.DARK_ANOD, { tx: px, ty: py, tz: pz });
          this.addThrusterBell(0.008 * scale, 0.022 * scale, 0.048 * scale, 8, MAT.TITANIUM, {
            tx: px, ty: py - 0.028 * scale, tz: pz
          });
          this.addThrusterBell(0.007 * scale, 0.019 * scale, 0.042 * scale, 8, MAT.TITANIUM, {
            tx: px, ty: py, tz: pz + sz * 0.032 * scale, rx: sz * Math.PI * 0.5
          });
        }
      }
    }

    /** Add docked Soyuz MS or Progress MS spacecraft centered at (tx, ty, tz), pointing along axisYSign (+1 or -1) */
    addSoyuzOrProgress(tx, ty, tz, dirY, isSoyuz, hi) {
      const segs = hi ? 16 : 8;
      const hullMat = isSoyuz ? MAT.ROS_OLIVE : MAT.DARK_ANOD;
      // Docking probe collar -> Spherical Orbital Module (БО) -> Descent Module bell (СА) -> Instrument Module (ПАО)
      this.addCylinder(0.045, 0.045, 0.06, segs, MAT.TITANIUM, { tx, ty: ty + dirY * 0.03, tz });
      this.addSphere(0.095, hi ? 10 : 6, segs, hullMat, { tx, ty: ty + dirY * 0.13, tz });
      this.addCylinder(0.095, 0.105, 0.13, segs, hullMat, {
        tx, ty: ty + dirY * 0.27, tz
      });
      this.addCylinder(0.105, 0.115, 0.16, segs, MAT.WHITE_THERM, {
        tx, ty: ty + dirY * 0.41, tz, uvScale: [2, 1]
      });
      if (hi) {
        this.addThrusterBell(0.018, 0.042, 0.06, 10, MAT.TITANIUM, {
          tx, ty: ty + dirY * 0.50, tz, rx: dirY > 0 ? Math.PI : 0
        });
      }
      // Twin Russian solar wings
      this.addBox(0.09, 0.010, 0.68, MAT.SOLAR_CELL, { tx, ty: ty + dirY * 0.39, tz, uvScale: [0.5, 1.2] });
    }

    toFloat32Array() {
      return new Float32Array(this.verts);
    }
  }

  // ===========================================================================
  // 1. HERO MODEL: 1:1 INTERNATIONAL SPACE STATION (МКС / ISS)
  // ===========================================================================
  function buildISS(hi = true) {
    const b = new MeshBuilder();
    const cSegs = hi ? 20 : 10;

    // -------------------------------------------------------------------------
    // A. 109-METER INTEGRATED TRUSS STRUCTURE (S6..S0..P6 along Z = -3.35..+3.35)
    // -------------------------------------------------------------------------
    const trussX = 0.52, trussY = 0.27;
    if (hi) {
      // Genuine open-lattice 3D girder backbone (S3..P3 central span + outboard arms)
      b.addTruss([trussX, trussY, -1.62], [trussX, trussY, 1.62], 0.135, 18, 4, 0.011, MAT.TITANIUM);
      b.addTruss([trussX, trussY,  1.68], [trussX, trussY, 3.32], 0.095, 10, 4, 0.009, MAT.TITANIUM);
      b.addTruss([trussX, trussY, -1.68], [trussX, trussY, -3.32], 0.095, 10, 4, 0.009, MAT.TITANIUM);
      // SARJ (Solar Alpha Rotary Joints) — big circular ring gears at P3/S3 (z = +/-1.64)!
      for (const sz of [-1.64, 1.64]) {
        b.addTorus(0.165, 0.024, 20, 8, MAT.TITANIUM, { tx: trussX, ty: trussY, tz: sz, rx: Math.PI / 2 });
        b.addCylinder(0.14, 0.14, 0.08, 16, MAT.DARK_ANOD, { tx: trussX, ty: trussY, tz: sz, rx: Math.PI / 2 });
      }
      // Mobile Transporter Cart + Canadarm2 (SSRMS) articulated robotic arm above Destiny/Harmony!
      b.addBox(0.18, 0.08, 0.24, MAT.GOLD_MLI, { tx: trussX + 0.14, ty: trussY + 0.06, tz: 0.22 });
      b.addTube([trussX + 0.14, trussY + 0.08, 0.22], [trussX + 0.48, trussY + 0.56, 0.04], 0.018, 8, MAT.WHITE_THERM);
      b.addSphere(0.028, 6, 8, MAT.GOLD_MLI, { tx: trussX + 0.48, ty: trussY + 0.56, tz: 0.04 });
      b.addTube([trussX + 0.48, trussY + 0.56, 0.04], [1.16, 0.34, -0.14], 0.018, 8, MAT.WHITE_THERM);
      b.addCylinder(0.024, 0.024, 0.09, 8, MAT.DARK_ANOD, { tx: 1.16, ty: 0.30, tz: -0.14 });
      // External Stowage Platforms (ESP-2 / ESP-3 / ELCs) mounted along truss
      for (const ez of [-1.18, -0.58, 0.62, 1.22]) {
        b.addBox(0.24, 0.14, 0.22, MAT.GOLD_MLI, { tx: trussX - 0.12, ty: trussY - 0.08, tz: ez });
      }
    } else {
      b.addBox(0.18, 0.18, 6.50, MAT.TITANIUM, { tx: trussX, ty: trussY, tz: 0.0 });
    }

    // 6 Main White Accordion HRS Thermal Radiators (3 on S1, 3 on P1 trailing aft -X)
    for (const side of [-1, 1]) {
      for (let r = 0; r < 3; r++) {
        const rzPos = side * (0.68 + r * 0.20);
        b.addBox(0.96, 0.014, 0.155, MAT.RADIATOR, {
          tx: trussX - 0.62, ty: trussY - 0.02, tz: rzPos, rx: 0.18 * side, uvScale: [3, 1]
        });
        if (hi) {
          b.addBox(0.98, 0.022, 0.016, MAT.TITANIUM, { tx: trussX - 0.62, ty: trussY - 0.02, tz: rzPos });
        }
      }
    }

    // 8 Photovoltaic Truss Radiators (PVR) at P6, P4, S4, S6 + 8 Split Golden SAW Wings + 6 Angled iROSA!
    const wingStations = [
      { z: -3.22, hasIrosa: true },
      { z: -2.08, hasIrosa: true },
      { z:  2.08, hasIrosa: true },
      { z:  3.22, hasIrosa: false } // Half of S6 has iROSA -> authentic asymmetry!
    ];

    for (const st of wingStations) {
      const wz = st.z;
      // PVR Radiator sticking out aft/nadir from each P4/P6/S4/S6 battery box!
      b.addBox(0.26, 0.22, 0.34, MAT.GOLD_MLI, { tx: trussX, ty: trussY, tz: wz });
      b.addBox(0.56, 0.014, 0.24, MAT.RADIATOR, {
        tx: trussX - 0.44, ty: trussY - 0.12, tz: wz, rz: 0.25, uvScale: [2, 1]
      });

      // Beta Gimbal Assembly (BGA) canisters & 2 opposite Solar Array Wings (+X and -X directions, sun-tracking tag=1.0)
      for (let dIdx = 0; dIdx < 2; dIdx++) {
        const dirX = dIdx === 0 ? 1 : -1;
        const wingLen = 2.18;
        const cx = trussX + dirX * (0.24 + wingLen * 0.5);

        if (hi) {
          b.addCylinder(0.065, 0.065, 0.22, 12, MAT.DARK_ANOD, {
            tx: trussX + dirX * 0.16, ty: trussY, tz: wz, rz: Math.PI / 2, tag: 1.0
          });
          // Central open-lattice mast between the two split golden SAW blankets!
          b.addTruss(
            [trussX + dirX * 0.22, trussY, wz],
            [trussX + dirX * (0.24 + wingLen), trussY, wz],
            0.026, 12, 3, 0.005, MAT.GOLD_MLI, 1.0
          );
          // Split Left & Right Golden SAW Blankets flanking the central mast!
          for (const bOff of [-0.21, 0.21]) {
            b.addBox(wingLen, 0.008, 0.33, MAT.SOLAR_ISS_SAW, {
              tx: cx, ty: trussY, tz: wz + bOff, tag: 1.0, uvScale: [4.0, 1.0]
            });
          }
          // End spreader bar
          b.addBox(0.03, 0.022, 0.78, MAT.TITANIUM, {
            tx: trussX + dirX * (0.24 + wingLen), ty: trussY, tz: wz, tag: 1.0
          });

          // Angled Roll-Out Solar Array (iROSA) deployed at ~14° cant over inner 62% of SAW!
          if (st.hasIrosa || dIdx === 0) {
            const iLen = 1.38;
            const icx = trussX + dirX * (0.26 + iLen * 0.5);
            const cant = dirX * 0.22;
            const liftY = trussY + 0.17;
            b.addBox(iLen, 0.010, 0.44, MAT.SOLAR_IROSA, {
              tx: icx, ty: liftY, tz: wz, rz: -cant, tag: 1.0, uvScale: [2.5, 1.2]
            });
            // Carbon deployment side booms of iROSA
            b.addBox(iLen + 0.04, 0.020, 0.022, MAT.CARBON, { tx: icx, ty: liftY, tz: wz - 0.23, rz: -cant, tag: 1.0 });
            b.addBox(iLen + 0.04, 0.020, 0.022, MAT.CARBON, { tx: icx, ty: liftY, tz: wz + 0.23, rz: -cant, tag: 1.0 });
          }
        } else {
          b.addBox(wingLen, 0.014, 0.72, MAT.SOLAR_ISS_SAW, { tx: cx, ty: trussY, tz: wz, tag: 1.0, uvScale: [3, 1] });
        }
      }
    }

    // -------------------------------------------------------------------------
    // B. US ORBITAL SEGMENT (USOS) + INTERNATIONAL PARTNER MODULES (+X Spine)
    // -------------------------------------------------------------------------
    // 1. Unity (Node 1) at x = +0.08
    b.addCylinder(0.165, 0.165, 0.44, cSegs, MAT.ALUM_WHIPPLE, { tx: 0.08, rz: Math.PI / 2, uvScale: [3, 1] });
    if (hi) {
      b.addTorus(0.168, 0.016, 18, 6, MAT.TITANIUM, { tx: -0.14, rz: Math.PI / 2 });
      b.addTorus(0.168, 0.016, 18, 6, MAT.TITANIUM, { tx:  0.30, rz: Math.PI / 2 });
      // Z1 Truss & Ku-band dome on Unity Zenith (+Y)
      b.addBox(0.24, 0.22, 0.24, MAT.TITANIUM, { tx: 0.08, ty: 0.24, tz: 0 });
      b.addDish(0.13, 0.04, MAT.WHITE_THERM, MAT.GOLD_MLI, { tx: 0.08, ty: 0.38, tz: 0.12, rx: 0.4, hi: false });
    }
    // Quest Joint Airlock on Unity Port (-Z)
    b.addCylinder(0.13, 0.13, 0.26, cSegs, MAT.WHITE_THERM, { tx: 0.08, tz: -0.28, rx: Math.PI / 2 });
    b.addCylinder(0.095, 0.095, 0.24, cSegs, MAT.WHITE_THERM, { tx: 0.08, tz: -0.50, rx: Math.PI / 2 });

    // Tranquility (Node 3) on Unity Starboard (+Z) + Bishop Airlock + BEAM + 7-Window Cupola (-Y)!
    b.addCylinder(0.165, 0.165, 0.52, cSegs, MAT.ALUM_WHIPPLE, { tx: 0.08, tz: 0.42, rx: Math.PI / 2, uvScale: [3, 1] });
    // Bishop Commercial Airlock bell cap at +Z end of Tranquility
    b.addSphere(0.13, hi ? 10 : 6, cSegs, MAT.WHITE_THERM, { tx: 0.08, tz: 0.70, sz: 0.85 });
    // BEAM expandable habitat on aft (-X) port of Tranquility
    b.addSphere(0.135, hi ? 10 : 6, cSegs, MAT.BEAM_TAN, { tx: -0.14, tz: 0.44, sx: 1.25 });
    // Cupola (Earth-facing -Y 7-window observation dome!)
    b.addCylinder(0.115, 0.085, 0.10, 7, MAT.TITANIUM, { tx: 0.08, ty: -0.20, tz: 0.42, smooth: false });
    b.addSphere(0.078, 6, 8, MAT.OPTIC_GLASS, { tx: 0.08, ty: -0.24, tz: 0.42, sy: 0.35 });

    // 2. Destiny (US Laboratory) at x = +0.62
    b.addCylinder(0.168, 0.168, 0.66, cSegs, MAT.ALUM_WHIPPLE, { tx: 0.62, rz: Math.PI / 2, uvScale: [4, 1] });
    if (hi) {
      b.addTorus(0.172, 0.015, 18, 6, MAT.TITANIUM, { tx: 0.94, rz: Math.PI / 2 });
    }

    // 3. Harmony (Node 2) at x = +1.18
    b.addCylinder(0.168, 0.168, 0.54, cSegs, MAT.ALUM_WHIPPLE, { tx: 1.20, rz: Math.PI / 2, uvScale: [3, 1] });
    // Zenith PMA-3 / IDA-3 docking adapter
    b.addCylinder(0.11, 0.085, 0.18, 14, MAT.DARK_ANOD, { tx: 1.20, ty: 0.24, tz: 0 });
    b.addTorus(0.088, 0.015, 14, 6, MAT.WHITE_THERM, { tx: 1.20, ty: 0.34, tz: 0 });
    // Nadir berthed Northrop Grumman Cygnus cargo spacecraft (silver barrel + 2 circular UltraFlex cymbals!)
    if (hi) {
      b.addCylinder(0.125, 0.125, 0.42, 16, MAT.SILVER_MLI, { tx: 1.20, ty: -0.40, tz: 0 });
      b.addCylinder(0.24, 0.24, 0.012, 16, MAT.SOLAR_CELL, { tx: 1.20, ty: -0.56, tz:  0.30, rx: Math.PI / 2 });
      b.addCylinder(0.24, 0.24, 0.012, 16, MAT.SOLAR_CELL, { tx: 1.20, ty: -0.56, tz: -0.30, rx: Math.PI / 2 });
    }

    // 4. Columbus (ESA Lab — Starboard +Z of Harmony)
    b.addCylinder(0.165, 0.162, 0.52, cSegs, MAT.ALUM_WHIPPLE, { tx: 1.20, tz: 0.44, rx: Math.PI / 2, uvScale: [3, 1] });
    if (hi) {
      b.addBox(0.18, 0.14, 0.12, MAT.WHITE_THERM, { tx: 1.20, ty: -0.04, tz: 0.74 }); // External payload racks
    }

    // 5. Kibo (JAXA JEM — Port -Z of Harmony) + JEM-ELM-PS + Exposed Terrace ("Porch")!
    b.addCylinder(0.175, 0.175, 0.78, cSegs, MAT.ALUM_WHIPPLE, { tx: 1.20, tz: -0.56, rx: Math.PI / 2, uvScale: [4, 1] });
    // JEM-ELM-PS vertical logistics module sitting on top (+Y) of Kibo
    b.addCylinder(0.155, 0.155, 0.32, cSegs, MAT.ALUM_WHIPPLE, { tx: 1.20, ty: 0.31, tz: -0.48 });
    // JEM Exposed Facility ("Japanese Porch") at -Z tip of Kibo
    b.addBox(0.32, 0.08, 0.40, MAT.TITANIUM, { tx: 1.20, ty: -0.06, tz: -1.14 });
    if (hi) {
      b.addBox(0.12, 0.10, 0.11, MAT.GOLD_MLI, { tx: 1.30, ty: 0.03, tz: -1.06 });
      b.addBox(0.11, 0.09, 0.12, MAT.WHITE_THERM, { tx: 1.08, ty: 0.03, tz: -1.20 });
    }

    // 6. Forward Docked SpaceX Crew Dragon at PMA-2 / IDA-2 (+X nose of Harmony)!
    b.addCylinder(0.11, 0.085, 0.16, 14, MAT.DARK_ANOD, { tx: 1.54, rz: Math.PI / 2 }); // PMA-2
    b.addCylinder(0.085, 0.145, 0.28, cSegs, MAT.WHITE_THERM, { tx: 1.76, rz: Math.PI / 2 }); // Dragon Capsule
    b.addCylinder(0.145, 0.145, 0.26, cSegs, MAT.WHITE_THERM, { tx: 2.03, rz: Math.PI / 2 }); // Dragon Trunk
    if (hi) {
      b.addCylinder(0.147, 0.147, 0.24, 14, MAT.SOLAR_IROSA, { tx: 2.03, ty: -0.01, rz: Math.PI / 2 });
    }

    // -------------------------------------------------------------------------
    // C. RUSSIAN ORBITAL SEGMENT (ROS — Aft -X Spine: Zarya, Zvezda, Nauka, Prichal, Rassvet, Poisk, Soyuz, Progress)
    // -------------------------------------------------------------------------
    // PMA-1 angled black/silver adapter between Unity and Zarya
    b.addCylinder(0.11, 0.10, 0.22, 14, MAT.DARK_ANOD, { tx: -0.22, ty: 0.02, rz: 1.48 });

    // 1. ФГБ «Заря» (Zarya FGB) at x = -0.68
    b.addCylinder(0.162, 0.162, 0.56, cSegs, MAT.ROS_CREAM, { tx: -0.64, rz: Math.PI / 2, uvScale: [4, 1] });
    b.addCylinder(0.162, 0.115, 0.18, cSegs, MAT.ROS_CREAM, { tx: -0.30, rz: Math.PI / 2 });
    b.addSphere(0.125, hi ? 10 : 6, cSegs, MAT.ROS_CREAM, { tx: -0.98 }); // Zarya aft docking sphere
    // Zarya folded accordion solar wings
    b.addBox(0.16, 0.024, 0.62, MAT.GOLD_MLI, { tx: -0.66, ty: 0.0, tz: 0.0 });
    // МИМ-1 «Рассвет» (MRM-1) on Zarya Nadir (-Y) + Docked Soyuz MS #1!
    b.addCylinder(0.098, 0.098, 0.34, cSegs, MAT.ROS_CREAM, { tx: -0.66, ty: -0.32, tz: 0 });
    b.addSoyuzOrProgress(-0.66, -0.49, 0, -1, true, hi);

    // 2. СМ «Звезда» (Zvezda Service Module) at x = -1.42
    b.addSphere(0.135, hi ? 10 : 6, cSegs, MAT.ROS_CREAM, { tx: -1.16 }); // Transfer sphere ПхО
    b.addCylinder(0.118, 0.118, 0.26, cSegs, MAT.ROS_OLIVE, { tx: -1.36, rz: Math.PI / 2 });
    b.addCylinder(0.118, 0.165, 0.14, cSegs, MAT.ROS_CREAM, { tx: -1.55, rz: Math.PI / 2 });
    b.addCylinder(0.165, 0.165, 0.44, cSegs, MAT.ROS_CREAM, { tx: -1.82, rz: Math.PI / 2, uvScale: [3, 1] });
    // Zvezda twin swept solar wings
    b.addBox(0.24, 0.012, 1.48, MAT.SOLAR_CELL, { tx: -1.62, ty: 0.0, tz: 0.0, uvScale: [0.8, 2.5] });
    // МИМ-2 «Поиск» (Poisk / MRM-2) on Zvezda Zenith (+Y) + Docked Progress MS #1!
    b.addCylinder(0.095, 0.095, 0.28, cSegs, MAT.ROS_OLIVE, { tx: -1.16, ty: 0.26, tz: 0 });
    b.addSoyuzOrProgress(-1.16, 0.40, 0, +1, false, hi);
    // Aft Docked Progress MS #2 at Zvezda -X tail!
    if (hi) {
      b.addCylinder(0.10, 0.105, 0.36, 14, MAT.DARK_ANOD, { tx: -2.24, rz: Math.PI / 2 });
      b.addSphere(0.095, 8, 12, MAT.ROS_OLIVE, { tx: -2.48 });
      b.addBox(0.10, 0.010, 0.68, MAT.SOLAR_CELL, { tx: -2.28, ty: 0, tz: 0 });
    }

    // 3. МЛМ «Наука» (Nauka Multipurpose Lab) on Zvezda Nadir (-Y) + ERA + УМ «Причал» + Soyuz MS #2!
    b.addCylinder(0.115, 0.165, 0.18, cSegs, MAT.ROS_CREAM, { tx: -1.16, ty: -0.22, tz: 0 });
    b.addCylinder(0.165, 0.165, 0.56, cSegs, MAT.ROS_CREAM, { tx: -1.16, ty: -0.58, tz: 0, uvScale: [3, 1] });
    b.addCylinder(0.165, 0.125, 0.14, cSegs, MAT.ROS_OLIVE, { tx: -1.16, ty: -0.92, tz: 0 });
    // Nauka's wide Russian solar wings + white radiator panel + ERA robotic arm!
    b.addBox(0.24, 0.012, 1.46, MAT.SOLAR_CELL, { tx: -1.16, ty: -0.62, tz: 0, uvScale: [0.8, 2.4] });
    b.addBox(0.015, 0.44, 0.26, MAT.RADIATOR,   { tx: -1.02, ty: -0.56, tz: 0.22 });
    if (hi) {
      b.addTube([-1.00, -0.32, -0.14], [-0.94, -0.62, -0.24], 0.014, 6, MAT.GOLD_MLI); // ERA arm
      b.addTube([-0.94, -0.62, -0.24], [-1.02, -0.88, -0.14], 0.014, 6, MAT.GOLD_MLI);
    }
    // УМ «Причал» (Prichal spherical 6-port node) at Nauka Nadir (-Y) + Docked Soyuz MS #2!
    b.addSphere(0.125, hi ? 10 : 6, cSegs, MAT.TITANIUM, { tx: -1.16, ty: -1.08, tz: 0 });
    if (hi) {
      for (let p = 0; p < 4; p++) {
        const a = (p * Math.PI) / 2;
        b.addTorus(0.048, 0.010, 10, 5, MAT.DARK_ANOD, {
          tx: -1.16 + 0.12 * Math.cos(a), ty: -1.08, tz: 0.12 * Math.sin(a),
          rz: p % 2 === 0 ? Math.PI / 2 : 0, rx: p % 2 === 1 ? Math.PI / 2 : 0
        });
      }
    }
    b.addSoyuzOrProgress(-1.16, -1.20, 0, -1, true, hi);

    // Additional Metallic Whipple Cladding Sleeves, Zvezda Radiator Jacket, Trunnion Pins & EVA Handrails!
    if (hi) {
      // Segmented brushed aluminum/titanium Whipple armor sleeves on Destiny, Harmony, Unity & Zarya
      for (const [sx, len, mat] of [
        [0.46, 0.22, MAT.ALUM_WHIPPLE], [0.78, 0.22, MAT.TITANIUM],
        [1.10, 0.18, MAT.ALUM_WHIPPLE], [1.32, 0.18, MAT.TITANIUM],
        [-0.50, 0.18, MAT.TITANIUM],    [-0.78, 0.18, MAT.ALUM_WHIPPLE]
      ]) {
        b.addCylinder(0.172, 0.172, len, 12, mat, { tx: sx, rz: Math.PI / 2, smooth: false, uvScale: [4, 1] });
      }
      // Segmented Whipple armor bands on Kibo (-Z) and Columbus (+Z)
      b.addCylinder(0.179, 0.179, 0.24, 12, MAT.TITANIUM, { tx: 1.20, tz: -0.38, rx: Math.PI / 2, smooth: false, uvScale: [4, 1] });
      b.addCylinder(0.179, 0.179, 0.24, 12, MAT.ALUM_WHIPPLE, { tx: 1.20, tz: -0.74, rx: Math.PI / 2, smooth: false, uvScale: [4, 1] });
      b.addCylinder(0.168, 0.168, 0.20, 12, MAT.TITANIUM, { tx: 1.20, tz: 0.44, rx: Math.PI / 2, smooth: false, uvScale: [4, 1] });

      // Zvezda's iconic silver-metallic conical & cylindrical ribbed radiator jacket!
      b.addCylinder(0.123, 0.169, 0.14, 16, MAT.RADIATOR, { tx: -1.55, rz: Math.PI / 2, smooth: false, uvScale: [4, 1] });
      b.addCylinder(0.169, 0.169, 0.26, 16, MAT.RADIATOR, { tx: -1.78, rz: Math.PI / 2, smooth: false, uvScale: [4, 1] });

      // Structural circumferential titanium field-joint rings
      for (const mx of [-1.96, -1.68, -0.82, -0.48, 0.32, 0.62, 0.92, 1.06, 1.34]) {
        b.addTorus(0.174, 0.009, 20, 5, MAT.TITANIUM, { tx: mx, rz: Math.PI / 2 });
      }
      for (const kz of [-0.86, -0.56, -0.26, 0.32, 0.56]) {
        b.addTorus(0.180, 0.009, 20, 5, MAT.TITANIUM, { tx: 1.20, tz: kz, rx: Math.PI / 2 });
      }

      // Iconic Shuttle Payload-Bay Trunnion Pins sticking out port/starboard of USOS modules!
      for (const px of [0.42, 0.82, 1.12]) {
        for (const sgn of [-1, 1]) {
          b.addCylinder(0.014, 0.014, 0.065, 8, MAT.GOLD_MLI, { tx: px, ty: -0.03, tz: sgn * 0.195, rx: Math.PI / 2 });
        }
      }

      // External metallic ammonia coolant jumpers & avionics cable trays between S0 Truss and Destiny
      b.addTube([0.48, 0.175,  0.10], [0.52, 0.24,  0.12], 0.012, 6, MAT.TITANIUM);
      b.addTube([0.48, 0.175, -0.10], [0.52, 0.24, -0.12], 0.012, 6, MAT.TITANIUM);

      // Golden EVA handrails along Destiny, Zarya, Zvezda & Nauka
      b.addTube([0.36, 0.182, 0.06], [0.92, 0.182, 0.06], 0.006, 5, MAT.GOLD_MLI);
      b.addTube([-0.90, 0.178, 0.06], [-0.38, 0.178, 0.06], 0.006, 5, MAT.GOLD_MLI);
      b.addTube([-1.16, -0.30, 0.176], [-1.16, -0.85, 0.176], 0.006, 5, MAT.GOLD_MLI);

      // Zvezda, Nauka & Destiny illuminated portholes
      b.addSphere(0.026, 6, 8, MAT.OPTIC_GLASS, { tx: -1.36, ty: -0.118, tz: 0, sy: 0.35 });
      b.addSphere(0.028, 6, 8, MAT.OPTIC_GLASS, { tx: 0.62, ty: -0.174, tz: 0, sy: 0.35 });
    }

    // Navigation & docking strobes
    b.addSphere(0.036, 6, 8, MAT.BEACON_GREEN, { tx: 1.30, ty: 0.24, tz:  0.80, tag: 3.0 });
    b.addSphere(0.036, 6, 8, MAT.BEACON_RED,   { tx: 1.30, ty: 0.24, tz: -0.95, tag: 3.0 });
    b.addSphere(0.032, 6, 8, MAT.BEACON_WHITE, { tx: -1.85, ty: 0.22, tz: 0.0, tag: 3.0 });

    return b.toFloat32Array();
  }

  /**
   * Museum-Grade Articulated Orlan-MKS ("Орлан-МКС") EVA Cosmonaut Rig + ISS S0 Workstation
   * Built in authentic anatomical proportions (1.84m suited human in local meters, scaled at render time):
   *   - Semi-rigid Hard Upper Torso ("кираса") + Rear-Entry Hatch PLSS Backpack ("раневая СЖО")
   *   - Red & Blue NPP Zvezda Orlan-MKS identification stripes, Russian tricolor & chest console (БРТА) with glowing OLED
   *   - Polycarbonate pressure helmet + mirror-smooth 24k Gold Sun Visor + twin EVA LED headlamps + top camera
   *   - Corrugated pressure-suit bellows rings at shoulders, elbows, waist, knees & ankles + aluminum bearing collars
   *   - Left wrist checklist & flip-mirror + Right EVA glove gripping Pistol-Grip Power Tool (PGT / Гайковёрт)
   *   - Articulated thighs, knees, shins & ribbed EVA boots positioned in ISS APFR Foot Restraint ("Якорь")
   */
  function buildEvaCosmonautRig() {
    const addBellows = (mb, x, y0, y1, z, rOuter, rInner, count, mat = MAT.SUIT_GREY) => {
      const step = (y1 - y0) / count;
      for (let i = 0; i < count; i++) {
        const ya = y0 + i * step;
        const ym = ya + step * 0.5;
        const yb = ya + step;
        mb.addCylinder(rInner, rOuter, step * 0.52, 14, mat, { tx: x, ty: ya + step * 0.25, tz: z });
        mb.addCylinder(rOuter, rInner, step * 0.52, 14, mat, { tx: x, ty: ym + step * 0.25, tz: z });
        void yb;
      }
    };

    // -------------------------------------------------------------------------
    // 0. WORKSTATION ON ISS S0 TRUSS (Fixed in ISS local coordinates!)
    // -------------------------------------------------------------------------
    const ws = new MeshBuilder();
    // S0 Avionics ORU housing + gold MLI thermal blankets + open hinged inspection door
    ws.addBox(0.085, 0.042, 0.045, MAT.TITANIUM, { tx: 0.615, ty: 0.295, tz: 0.36 });
    ws.addBox(0.072, 0.115, 0.105, MAT.GOLD_MLI, { tx: 0.668, ty: 0.295, tz: 0.36 });
    ws.addBox(0.018, 0.088, 0.082, MAT.DARK_ANOD, { tx: 0.706, ty: 0.295, tz: 0.36 });
    // Internal circuit cards, copper busbar, gold fasteners & 3 diagnostic status LEDs
    ws.addBox(0.012, 0.032, 0.068, MAT.COPPER, { tx: 0.714, ty: 0.314, tz: 0.36 });
    ws.addBox(0.012, 0.030, 0.068, MAT.SOLAR_CELL, { tx: 0.714, ty: 0.276, tz: 0.36 });
    ws.addSphere(0.005, 8, 10, MAT.BEACON_GREEN, { tx: 0.720, ty: 0.332, tz: 0.336 });
    ws.addSphere(0.005, 8, 10, MAT.LASER_LENS,   { tx: 0.720, ty: 0.332, tz: 0.352 });
    ws.addSphere(0.005, 8, 10, MAT.BEACON_RED,   { tx: 0.720, ty: 0.332, tz: 0.368 });
    // Hinged open metallic inspection hatch door
    ws.addBox(0.010, 0.105, 0.092, MAT.ALUM_WHIPPLE, { tx: 0.735, ty: 0.368, tz: 0.36, rz: -0.62 });
    // Gold EVA Handrails flanking the avionics bay
    ws.addTube([0.710, 0.225, 0.295], [0.710, 0.365, 0.295], 0.0045, 8, MAT.GOLD_MLI);
    ws.addTube([0.710, 0.225, 0.425], [0.710, 0.365, 0.425], 0.0045, 8, MAT.GOLD_MLI);
    ws.addTube([0.675, 0.225, 0.295], [0.710, 0.225, 0.295], 0.004, 6, MAT.TITANIUM);
    ws.addTube([0.675, 0.365, 0.295], [0.710, 0.365, 0.295], 0.004, 6, MAT.TITANIUM);
    ws.addTube([0.675, 0.225, 0.425], [0.710, 0.225, 0.425], 0.004, 6, MAT.TITANIUM);
    ws.addTube([0.675, 0.365, 0.425], [0.710, 0.365, 0.425], 0.004, 6, MAT.TITANIUM);
    // Articulating Portable Foot Restraint ("Якорь" / APFR) anchored to Destiny/S0 Truss
    ws.addTube([0.62, 0.165, 0.12], [0.79, 0.145, 0.43], 0.0085, 8, MAT.TITANIUM);
    ws.addCylinder(0.018, 0.018, 0.025, 10, MAT.DARK_ANOD, { tx: 0.79, ty: 0.148, tz: 0.43 });
    ws.addBox(0.072, 0.012, 0.105, MAT.TITANIUM, { tx: 0.815, ty: 0.142, tz: 0.445, ry: -0.45 });
    // Safety tether from ISS handrail to Cosmonaut workstation
    ws.addTube([0.710, 0.250, 0.295], [0.790, 0.255, 0.365], 0.0032, 6, MAT.GOLD_MLI);
    ws.addTube([0.790, 0.255, 0.365], [0.835, 0.275, 0.430], 0.0032, 6, MAT.GOLD_MLI);

    // -------------------------------------------------------------------------
    // 1. TORSO (Waist/Pelvis + Hard Upper Torso "Кираса" + Orlan-MKS PLSS Backpack + БРТА Chest Console)
    //    Local coordinates in meters: (0,0,0) = Waist center, +Y = Up, +Z = Forward, +X = Left
    // -------------------------------------------------------------------------
    const torso = new MeshBuilder();
    // Pelvis / Lower Torso Brief + Metallic Waist Bearing Ring
    torso.addCylinder(0.168, 0.182, 0.16, 20, MAT.SUIT_WHITE, { ty: -0.02 });
    torso.addSphere(0.172, 12, 18, MAT.SUIT_WHITE, { ty: -0.08 });
    torso.addCylinder(0.186, 0.186, 0.030, 22, MAT.TITANIUM, { ty: 0.065 });
    torso.addCylinder(0.190, 0.190, 0.014, 22, MAT.DARK_ANOD, { ty: 0.065 });
    // Waist tool belt, carabiner D-rings & spare tether pouch
    torso.addCylinder(0.194, 0.194, 0.024, 20, MAT.SUIT_GREY, { ty: 0.01 });
    torso.addBox(0.065, 0.085, 0.050, MAT.SUIT_GREY, { tx: -0.195, ty: 0.01, tz: 0.03 });
    torso.addBox(0.045, 0.055, 0.040, MAT.GOLD_MLI, { tx: 0.195, ty: 0.01, tz: 0.04 });

    // Contoured Hard Upper Torso ("Кираса") — rounded ergonomic shell, NOT a flat box!
    torso.addCylinder(0.185, 0.215, 0.34, 22, MAT.SUIT_WHITE, { ty: 0.25 });
    torso.addBox(0.37, 0.31, 0.24, MAT.SUIT_WHITE, { ty: 0.26, tz: 0.01 });
    torso.addSphere(0.208, 12, 20, MAT.SUIT_WHITE, { ty: 0.37, tz: 0.01 });
    // Red & Blue Orlan-MKS identification waist/torso bands
    torso.addCylinder(0.196, 0.196, 0.022, 20, MAT.RU_RED, { ty: 0.125 });
    torso.addCylinder(0.196, 0.196, 0.018, 20, MAT.RU_ACCENT, { ty: 0.102 });
    // Shoulder scye bearing collars (brushed titanium rings where arms attach!)
    torso.addCylinder(0.092, 0.092, 0.036, 18, MAT.TITANIUM, { tx: 0.22, ty: 0.39, tz: 0.02, rz: Math.PI * 0.44 });
    torso.addCylinder(0.092, 0.092, 0.036, 18, MAT.TITANIUM, { tx: -0.22, ty: 0.39, tz: 0.02, rz: -Math.PI * 0.44 });
    // Rigid Neck Locking Collar Ring
    torso.addCylinder(0.128, 0.136, 0.042, 22, MAT.TITANIUM, { ty: 0.505, tz: 0.02 });
    torso.addCylinder(0.132, 0.132, 0.012, 22, MAT.RU_RED, { ty: 0.515, tz: 0.02 });

    // Signature Orlan-MKS Rear-Entry Hatch PLSS Backpack ("Раневая СЖО")
    torso.addBox(0.41, 0.56, 0.26, MAT.SUIT_WHITE, { ty: 0.28, tz: -0.22 });
    // Rounded chamfered side & top shoulders of PLSS backpack
    torso.addCylinder(0.125, 0.125, 0.54, 14, MAT.SUIT_WHITE, { tx: 0.18, ty: 0.28, tz: -0.22 });
    torso.addCylinder(0.125, 0.125, 0.54, 14, MAT.SUIT_WHITE, { tx: -0.18, ty: 0.28, tz: -0.22 });
    torso.addBox(0.36, 0.06, 0.22, MAT.ALUM_WHIPPLE, { ty: 0.58, tz: -0.21 });
    // Rear entry door latch seam & mechanical crank lock
    torso.addBox(0.33, 0.44, 0.022, MAT.SUIT_GREY, { ty: 0.27, tz: -0.352 });
    torso.addBox(0.28, 0.39, 0.020, MAT.SUIT_WHITE, { ty: 0.27, tz: -0.360 });
    // Iconic horizontal Red & Blue Orlan-MKS stripes + Russian flag patch on backpack!
    torso.addBox(0.425, 0.048, 0.272, MAT.RU_RED,    { ty: 0.46, tz: -0.22 });
    torso.addBox(0.425, 0.042, 0.272, MAT.RU_ACCENT, { ty: 0.12, tz: -0.22 });
    // Top PLSS telemetry whip antennas & cooling radiator louvers
    torso.addTube([0.14, 0.59, -0.26], [0.17, 0.86, -0.29], 0.008, 8, MAT.TITANIUM);
    torso.addSphere(0.014, 8, 10, MAT.BEACON_RED, { tx: 0.17, ty: 0.87, tz: -0.29 });
    torso.addTube([-0.14, 0.59, -0.26], [-0.16, 0.78, -0.27], 0.007, 8, MAT.TITANIUM);
    torso.addBox(0.22, 0.12, 0.03, MAT.RADIATOR, { ty: 0.30, tz: -0.372 });
    // Bottom PLSS oxygen / coolant valves & gauges
    torso.addCylinder(0.032, 0.032, 0.07, 12, MAT.TITANIUM, { tx: -0.10, ty: -0.02, tz: -0.22 });
    torso.addCylinder(0.032, 0.032, 0.07, 12, MAT.COPPER,   { tx:  0.10, ty: -0.02, tz: -0.22 });

    // Chest Control & Telemetry Console (БРТА / БРИ) + Glowing Color Display + Umbilicals!
    torso.addBox(0.22, 0.15, 0.095, MAT.ALUM_WHIPPLE, { ty: 0.28, tz: 0.195, rx: 0.20 });
    torso.addBox(0.18, 0.085, 0.018, MAT.DARK_ANOD,   { ty: 0.305, tz: 0.242, rx: 0.20 });
    torso.addBox(0.13, 0.058, 0.014, MAT.LASER_LENS,  { ty: 0.308, tz: 0.250, rx: 0.20 });
    // 4 tactile switches + rotary O2 valve knob
    torso.addCylinder(0.016, 0.016, 0.026, 10, MAT.RU_RED,    { tx: -0.065, ty: 0.235, tz: 0.242, rx: Math.PI / 2 });
    torso.addCylinder(0.014, 0.014, 0.024, 10, MAT.RU_ACCENT, { tx:  0.065, ty: 0.235, tz: 0.242, rx: Math.PI / 2 });
    torso.addBox(0.016, 0.024, 0.022, MAT.TITANIUM, { tx: -0.020, ty: 0.235, tz: 0.240 });
    torso.addBox(0.016, 0.024, 0.022, MAT.TITANIUM, { tx:  0.020, ty: 0.235, tz: 0.240 });
    // Dual umbilical hoses curving from chest console back into PLSS
    torso.addTube([-0.10, 0.24, 0.19], [-0.18, 0.17, 0.06], 0.014, 8, MAT.DARK_ANOD);
    torso.addTube([-0.18, 0.17, 0.06], [-0.19, 0.16, -0.10], 0.014, 8, MAT.DARK_ANOD);
    torso.addTube([ 0.10, 0.24, 0.19], [ 0.18, 0.17, 0.06], 0.014, 8, MAT.SUIT_GREY);
    torso.addTube([ 0.18, 0.17, 0.06], [ 0.19, 0.16, -0.10], 0.014, 8, MAT.SUIT_GREY);

    // -------------------------------------------------------------------------
    // 2. HEAD / ORLAN-MKS HELMET (Pivot at Neck (0, 0.52, 0.02))
    // -------------------------------------------------------------------------
    const head = new MeshBuilder();
    // Main white pressure helmet shell
    head.addSphere(0.155, 16, 24, MAT.SUIT_WHITE, { ty: 0.145, tz: -0.005 });
    // Upper sun-visor protective brow shroud & side pivot hinges
    head.addCylinder(0.160, 0.145, 0.085, 22, MAT.SUIT_WHITE, { ty: 0.215, tz: 0.010, rx: 0.22 });
    head.addBox(0.028, 0.065, 0.055, MAT.TITANIUM, { tx:  0.156, ty: 0.145, tz: 0.01 });
    head.addBox(0.028, 0.065, 0.055, MAT.TITANIUM, { tx: -0.156, ty: 0.145, tz: 0.01 });
    // Mirror-smooth 24k Gold-Coated Sun Visor dome facing +Z!
    head.addSphere(0.146, 16, 24, MAT.VISOR_GOLD, { ty: 0.138, tz: 0.036 });
    // Metallic visor chin trim frame
    head.addCylinder(0.138, 0.148, 0.026, 20, MAT.DARK_ANOD, { ty: 0.035, tz: 0.018 });
    // Twin Side EVA LED Headlamps (bright white emissive lenses + titanium housings)
    head.addBox(0.044, 0.042, 0.070, MAT.TITANIUM, { tx:  0.162, ty: 0.175, tz: 0.045 });
    head.addBox(0.044, 0.042, 0.070, MAT.TITANIUM, { tx: -0.162, ty: 0.175, tz: 0.045 });
    head.addSphere(0.020, 10, 12, MAT.BEACON_WHITE, { tx:  0.162, ty: 0.175, tz: 0.082 });
    head.addSphere(0.020, 10, 12, MAT.BEACON_WHITE, { tx: -0.162, ty: 0.175, tz: 0.082 });
    // Top-Mounted EVA Helmet Camera + tiny red REC indicator
    head.addBox(0.058, 0.046, 0.076, MAT.DARK_ANOD, { ty: 0.312, tz: 0.025 });
    head.addCylinder(0.018, 0.018, 0.026, 12, MAT.OPTIC_GLASS, { ty: 0.312, tz: 0.068, rx: Math.PI / 2 });
    head.addSphere(0.008, 8, 10, MAT.BEACON_RED, { tx: 0.024, ty: 0.326, tz: 0.060 });

    // -------------------------------------------------------------------------
    // 3. LEFT ARM (Upper Arm + Forearm with Wrist Checklist/Mirror + EVA Glove)
    //    Pivot at Left Shoulder (+0.24, +0.39, +0.02), hanging along -Y!
    // -------------------------------------------------------------------------
    const armLU = new MeshBuilder();
    armLU.addSphere(0.080, 12, 16, MAT.SUIT_WHITE, { ty: 0.0 });
    addBellows(armLU, 0, -0.02, -0.095, 0, 0.076, 0.064, 4, MAT.SUIT_GREY);
    armLU.addCylinder(0.066, 0.072, 0.18, 16, MAT.SUIT_WHITE, { ty: -0.185 });
    // Iconic Orlan-MKS Red & Blue upper-arm identification stripes!
    armLU.addCylinder(0.073, 0.073, 0.028, 16, MAT.RU_RED,    { ty: -0.155 });
    armLU.addCylinder(0.071, 0.071, 0.022, 16, MAT.RU_ACCENT, { ty: -0.185 });
    // Elbow bearing + corrugated bellows joint
    armLU.addSphere(0.068, 12, 14, MAT.SUIT_GREY, { ty: -0.295 });

    const armLF = new MeshBuilder();
    addBellows(armLF, 0, 0.01, -0.065, 0, 0.066, 0.056, 3, MAT.SUIT_GREY);
    armLF.addCylinder(0.054, 0.064, 0.17, 16, MAT.SUIT_WHITE, { ty: -0.145 });
    // Orlan-MKS Wrist Checklist Cuff & Flip-Up Mirror on left forearm!
    armLF.addBox(0.068, 0.072, 0.026, MAT.DARK_ANOD, { ty: -0.165, tz: 0.056 });
    armLF.addBox(0.054, 0.054, 0.012, MAT.ALUM_WHIPPLE, { ty: -0.165, tz: 0.069 });
    // Titanium Wrist Disconnect Ring
    armLF.addCylinder(0.056, 0.056, 0.024, 16, MAT.TITANIUM, { ty: -0.238 });
    // Insulated EVA Pressure Glove (palm + thumb + curved fingers)
    armLF.addBox(0.066, 0.088, 0.044, MAT.SUIT_GREY, { ty: -0.292, tz: 0.005 });
    armLF.addBox(0.060, 0.058, 0.022, MAT.DARK_ANOD, { ty: -0.348, tz: 0.022, rx: -0.38 });
    armLF.addTube([-0.036, -0.275, 0.015], [-0.055, -0.315, 0.038], 0.015, 8, MAT.SUIT_GREY);

    // -------------------------------------------------------------------------
    // 4. RIGHT ARM (Upper Arm + Forearm + EVA Glove + Pistol-Grip Power Tool PGT!)
    //    Pivot at Right Shoulder (-0.24, +0.39, +0.02), hanging along -Y!
    // -------------------------------------------------------------------------
    const armRU = new MeshBuilder();
    armRU.addSphere(0.080, 12, 16, MAT.SUIT_WHITE, { ty: 0.0 });
    addBellows(armRU, 0, -0.02, -0.095, 0, 0.076, 0.064, 4, MAT.SUIT_GREY);
    armRU.addCylinder(0.066, 0.072, 0.18, 16, MAT.SUIT_WHITE, { ty: -0.185 });
    armRU.addCylinder(0.073, 0.073, 0.028, 16, MAT.RU_RED,    { ty: -0.155 });
    armRU.addCylinder(0.071, 0.071, 0.022, 16, MAT.RU_ACCENT, { ty: -0.185 });
    armRU.addSphere(0.068, 12, 14, MAT.SUIT_GREY, { ty: -0.295 });

    const armRF = new MeshBuilder();
    addBellows(armRF, 0, 0.01, -0.065, 0, 0.066, 0.056, 3, MAT.SUIT_GREY);
    armRF.addCylinder(0.054, 0.064, 0.17, 16, MAT.SUIT_WHITE, { ty: -0.145 });
    armRF.addCylinder(0.056, 0.056, 0.024, 16, MAT.TITANIUM, { ty: -0.238 });
    // Insulated EVA Glove gripping the Pistol-Grip Tool (PGT)
    armRF.addBox(0.066, 0.088, 0.046, MAT.SUIT_GREY, { ty: -0.292, tz: 0.008 });
    armRF.addBox(0.060, 0.052, 0.026, MAT.DARK_ANOD, { ty: -0.335, tz: 0.032, rx: -0.55 });
    armRF.addTube([0.036, -0.275, 0.018], [0.052, -0.312, 0.042], 0.015, 8, MAT.SUIT_GREY);
    // Authentic EVA Pistol-Grip Power Driver (PGT / Гайковёрт) pointing forward (+Z) out of hand!
    armRF.addBox(0.044, 0.110, 0.054, MAT.GOLD_MLI,     { ty: -0.320, tz: 0.052, rx: 0.18 });
    armRF.addBox(0.058, 0.042, 0.072, MAT.DARK_ANOD,    { ty: -0.382, tz: 0.042 }); // Battery pack
    armRF.addCylinder(0.036, 0.038, 0.165, 14, MAT.ALUM_WHIPPLE, { ty: -0.278, tz: 0.115, rx: Math.PI / 2 });
    armRF.addCylinder(0.022, 0.028, 0.095, 12, MAT.TITANIUM,     { ty: -0.278, tz: 0.228, rx: Math.PI / 2 });
    armRF.addCylinder(0.013, 0.013, 0.055, 10, MAT.DARK_ANOD,    { ty: -0.278, tz: 0.295, rx: Math.PI / 2 });
    // Digital torque OLED screen on back of PGT + front LED worklight ring
    armRF.addBox(0.038, 0.028, 0.012, MAT.LASER_LENS, { ty: -0.252, tz: 0.032 });
    armRF.addSphere(0.014, 8, 10, MAT.BEACON_WHITE,   { ty: -0.295, tz: 0.205 });

    // -------------------------------------------------------------------------
    // 5. LEGS (Left & Right Thighs + Knees + Shins + Chunky EVA Boots)
    //    Hip pivots at (±0.115, -0.09, 0.0), Knee pivots at (0, -0.40, 0)
    // -------------------------------------------------------------------------
    const buildLegUpper = () => {
      const m = new MeshBuilder();
      m.addSphere(0.095, 12, 16, MAT.SUIT_WHITE, { ty: 0.0 });
      addBellows(m, 0, -0.02, -0.10, 0, 0.092, 0.078, 3, MAT.SUIT_GREY);
      m.addCylinder(0.076, 0.090, 0.25, 16, MAT.SUIT_WHITE, { ty: -0.225 });
      // Metallic knee pad & bellows
      m.addSphere(0.080, 12, 14, MAT.SUIT_GREY, { ty: -0.375 });
      m.addBox(0.086, 0.082, 0.036, MAT.ALUM_WHIPPLE, { ty: -0.375, tz: 0.066 });
      return m;
    };

    const buildLegLower = () => {
      const m = new MeshBuilder();
      addBellows(m, 0, 0.01, -0.075, 0, 0.076, 0.064, 3, MAT.SUIT_GREY);
      m.addCylinder(0.064, 0.074, 0.25, 16, MAT.SUIT_WHITE, { ty: -0.20 });
      addBellows(m, 0, -0.32, -0.38, 0, 0.070, 0.058, 3, MAT.SUIT_GREY);
      // Chunky Insulated EVA Space Boot with ribbed metallic sole & APFR heel clip!
      m.addBox(0.115, 0.095, 0.245, MAT.SUIT_WHITE, { ty: -0.435, tz: 0.055 });
      m.addBox(0.122, 0.034, 0.258, MAT.DARK_ANOD,  { ty: -0.488, tz: 0.055 });
      m.addBox(0.108, 0.055, 0.065, MAT.SUIT_GREY,  { ty: -0.440, tz: 0.165 }); // reinforced toe cap
      m.addBox(0.090, 0.042, 0.042, MAT.TITANIUM,   { ty: -0.460, tz: -0.065 }); // heel restraint lug
      return m;
    };

    const legLU = buildLegUpper();
    const legLL = buildLegLower();
    const legRU = buildLegUpper();
    const legRL = buildLegLower();

    const packPart = (mb) => {
      const arr = mb.toFloat32Array();
      return { vertexData: arr, vertexCount: arr.length / VERTEX_FLOATS };
    };

    return {
      workstation: packPart(ws),
      torso:       packPart(torso),
      head:        packPart(head),
      armL_upper:  packPart(armLU),
      armL_forearm:packPart(armLF),
      armR_upper:  packPart(armRU),
      armR_forearm:packPart(armRF),
      legL_upper:  packPart(legLU),
      legL_lower:  packPart(legLL),
      legR_upper:  packPart(legRU),
      legR_lower:  packPart(legRL)
    };
  }

  // ===========================================================================
  // 2. ПЛАТФОРМА «РАССВЕТ» (БЮРО 1440) — HIGH & LOW LOD
  // ===========================================================================
  function buildBuro1440(hi = true) {
    const b = new MeshBuilder();
    // Flat-trapezoidal composite core chassis + structural corner longerons + crinkled Gold MLI upper deck
    b.addBox(1.22, 0.26, 0.88, MAT.ALUM_WHIPPLE, { ty: 0.0, uvScale: [2, 1] });
    b.addCrinkledBox(1.08, 0.17, 0.76, MAT.GOLD_MLI, { ty: 0.15, amp: hi ? 0.018 : 0.008, segs: hi ? 6 : 2 });
    b.addBox(1.26, 0.045, 0.92, MAT.DARK_ANOD, { ty: -0.13 });
    b.addBox(0.92, 0.055, 0.93, MAT.RU_ACCENT, { ty: 0.02 });
    b.addBox(0.66, 0.16, 0.91, MAT.RADIATOR, { tx: -0.14, ty: 0.01, uvScale: [2, 1] });

    if (hi) {
      b.addRcsQuadPods(0.58, -0.08, 0.42, 0.85);
      // Twin spherical xenon/krypton propellant tanks partially visible in aft bay + copper feed pipes
      for (const sz of [-0.20, 0.20]) {
        b.addSphere(0.095, 10, 14, MAT.TITANIUM, { tx: -0.52, ty: 0.06, tz: sz });
        b.addTorus(0.097, 0.010, 14, 6, MAT.GOLD_MLI, { tx: -0.52, ty: 0.06, tz: sz, rz: Math.PI / 2 });
        b.addTube([-0.52, 0.06, sz], [-0.62, 0.0, 0.0], 0.009, 6, MAT.COPPER);
      }
    }

    // Nadir (-Y) 6x Ka/Ku-band 5G NTN Active Phased-Array Tiles + Calibration Horn
    for (let ix = -1; ix <= 1; ix++) {
      for (const iz of [-0.5, 0.5]) {
        b.addBox(0.34, 0.032, 0.35, MAT.DARK_ANOD, { tx: ix * 0.37, ty: -0.162, tz: iz * 0.39 });
        b.addBox(0.30, 0.018, 0.31, MAT.PHASED_ARRAY, {
          tx: ix * 0.37, ty: -0.182, tz: iz * 0.39, uvScale: [2, 2]
        });
      }
    }
    if (hi) {
      // Gimbaled Ka-band gateway feeder link dish on nadir-aft
      b.addDish(0.19, 0.055, MAT.WHITE_THERM, MAT.GOLD_MLI, { tx: -0.42, ty: -0.26, tz: 0, rx: 2.9, hi: true });
    }

    // 4 Optical Inter-Satellite Laser Communication Terminals (МСЛС — 10 Gbps!) on azimuth/elevation gimbals
    const islCoords = [
      [ 0.58, 0.17,  0.29], [ 0.58, 0.17, -0.29],
      [-0.52, 0.17,  0.30], [-0.52, 0.17, -0.30]
    ];
    for (const [lx, ly, lz] of islCoords) {
      const sgn = lx > 0 ? 1 : -1;
      b.addCylinder(0.068, 0.060, 0.09, hi ? 14 : 8, MAT.TITANIUM, { tx: lx, ty: ly + 0.04, tz: lz });
      if (hi) {
        b.addBox(0.03, 0.09, 0.11, MAT.DARK_ANOD, { tx: lx, ty: ly + 0.10, tz: lz });
        b.addTorus(0.056, 0.009, 14, 6, MAT.GOLD_MLI, { tx: lx + sgn * 0.09, ty: ly + 0.10, tz: lz, rz: Math.PI / 2 });
      }
      b.addCylinder(0.054, 0.058, 0.12, hi ? 14 : 8, MAT.CARBON, {
        tx: lx + sgn * 0.04, ty: ly + 0.10, tz: lz, rz: Math.PI / 2
      });
      b.addSphere(0.044, hi ? 8 : 5, hi ? 12 : 8, MAT.LASER_LENS, {
        tx: lx + sgn * 0.095, ty: ly + 0.10, tz: lz, sx: 0.35
      });
    }

    // Twin Star Trackers & S-band helical TT&C antenna on zenith (+Y)
    if (hi) {
      for (const sz of [-0.15, 0.15]) {
        b.addCylinder(0.038, 0.064, 0.15, 12, MAT.DARK_ANOD, { tx: 0.18, ty: 0.29, tz: sz, rx: sz > 0 ? 0.38 : -0.38 });
        b.addSphere(0.034, 6, 10, MAT.OPTIC_GLASS, { tx: 0.18, ty: 0.27, tz: sz });
      }
      b.addHelix(3.5, 0.034, 0.20, 0.006, 28, MAT.COPPER, { tx: -0.15, ty: 0.24, tz: 0 });
    }

    // Aft (-X) Hall-Effect Electric Plasma Thruster + Cathode + Pulsing Cyan Plume
    b.addCylinder(0.12, 0.14, 0.11, hi ? 20 : 10, MAT.DARK_ANOD, { tx: -0.66, rz: Math.PI / 2 });
    if (hi) {
      b.addTorus(0.11, 0.016, 20, 8, MAT.TITANIUM, { tx: -0.71, rz: Math.PI / 2 });
      b.addTorus(0.082, 0.012, 18, 6, MAT.ION_PLASMA, { tx: -0.71, rz: Math.PI / 2 });
      b.addTube([-0.64, 0.13, 0], [-0.74, 0.11, 0], 0.011, 6, MAT.COPPER);
    }
    b.addCylinder(0.022, 0.115, 0.62, hi ? 16 : 8, MAT.ION_PLASMA, {
      tx: -1.02, rz: -Math.PI / 2, capBot: false, capTop: false, tag: 2.0
    });

    b.addSphere(0.030, 6, 8, MAT.BEACON_GREEN, { tx: 0.58, ty: 0.12, tz:  0.45, tag: 3.0 });
    b.addSphere(0.030, 6, 8, MAT.BEACON_RED,   { tx: 0.58, ty: 0.12, tz: -0.45, tag: 3.0 });

    // Twin detailed 3-panel GaAs solar wings
    b.addSolarWingZ(+1, 0.46, 3, 0.74, 0.58, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.46, 3, 0.74, 0.58, hi, MAT.SOLAR_CELL, 1.0);
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 3. SPACEX STARLINK v2 MINI — HIGH & LOW LOD
  // ===========================================================================
  function buildStarlink(hi = true) {
    const b = new MeshBuilder();
    // Ultra-flat brushed metallic chassis + edge stiffener ribs + Direct-to-Cell array boom
    b.addBox(1.62, 0.082, 0.78, MAT.ALUM_WHIPPLE, { ty: 0.0, uvScale: [3, 1] });
    b.addBox(1.66, 0.028, 0.80, MAT.DARK_ANOD, { ty: -0.044 });
    if (hi) {
      for (let rx = -0.65; rx <= 0.66; rx += 0.325) {
        b.addBox(0.028, 0.035, 0.76, MAT.TITANIUM, { tx: rx, ty: 0.052 });
      }
      // 3 Optical Space-Laser gimbals on chassis perimeter
      for (const [lx, lz] of [[0.78, 0.25], [0.78, -0.25], [-0.78, 0.25]]) {
        b.addCylinder(0.045, 0.045, 0.07, 12, MAT.DARK_ANOD, { tx: lx, ty: 0.06, tz: lz });
        b.addSphere(0.032, 6, 10, MAT.LASER_LENS, { tx: lx + (lx > 0 ? 0.04 : -0.04), ty: 0.07, tz: lz });
      }
      // Direct-to-Cell rectangular phased-array boom on +Z edge
      b.addBox(0.95, 0.024, 0.24, MAT.PHASED_ARRAY, { tx: 0.1, ty: -0.03, tz: 0.54, uvScale: [3, 1] });
    }
    // 4 Nadir (-Y) white/grey Ku/Ka phased-array tiles + 2 parabolic E-band gateway dishes
    for (let k = 0; k < 4; k++) {
      b.addBox(0.36, 0.018, 0.68, MAT.PHASED_ARRAY, { tx: -0.57 + k * 0.38, ty: -0.062, uvScale: [1, 2] });
    }
    b.addDish(0.16, 0.045, MAT.WHITE_THERM, MAT.TITANIUM, { tx: 0.64, ty: -0.12, tz:  0.22, rx: Math.PI, hi });
    b.addDish(0.16, 0.045, MAT.WHITE_THERM, MAT.TITANIUM, { tx: 0.64, ty: -0.12, tz: -0.22, rx: Math.PI, hi });

    // Argon Hall thruster + violet-cyan plume at aft (-X)
    if (hi) {
      b.addCylinder(0.065, 0.075, 0.08, 14, MAT.DARK_ANOD, { tx: -0.84, rz: Math.PI / 2 });
      b.addTorus(0.055, 0.010, 14, 6, MAT.ION_PLASMA, { tx: -0.88, rz: Math.PI / 2 });
    }
    b.addCylinder(0.016, 0.075, 0.45, hi ? 14 : 8, MAT.ION_PLASMA, {
      tx: -1.10, rz: -Math.PI / 2, capBot: false, capTop: false, tag: 2.0
    });

    // Iconic tall vertical "shark-fin" zig-zag solar array rising along +Y on -Z edge!
    const nSegs = 5, segH = 0.58;
    b.addCylinder(0.045, 0.045, 0.86, hi ? 12 : 6, MAT.TITANIUM, { tx: -0.05, ty: 0.07, tz: -0.38, rz: Math.PI / 2 });
    if (hi) {
      // Rear deployment astromast behind vertical solar blanket
      b.addTruss([-0.05, 0.10, -0.43], [-0.05, 0.14 + nSegs * 0.60, -0.43], 0.028, 10, 3, 0.005, MAT.TITANIUM);
    }
    for (let s = 0; s < nSegs; s++) {
      const cy = 0.14 + s * (segH + 0.022) + segH * 0.5;
      b.addBox(0.86, segH, 0.018, MAT.DARK_ANOD, { tx: -0.05, ty: cy, tz: -0.38 });
      b.addBox(0.81, segH - 0.03, 0.024, MAT.SOLAR_CELL, { tx: -0.05, ty: cy, tz: -0.376, uvScale: [1.6, 1.0] });
    }
    b.addSphere(0.026, 6, 8, MAT.BEACON_WHITE, { tx: 0.80, ty: 0.06, tz: 0.37, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 4. ГЛОНАСС-К / ГЛОНАСС-К2 — HIGH & LOW LOD
  // ===========================================================================
  function buildGlonass(hi = true) {
    const b = new MeshBuilder();
    // Octagonal avionics frame + crinkled Gold MLI bays + Radiator panels + Corner longerons
    b.addCylinder(0.48, 0.48, 1.24, 8, MAT.ALUM_WHIPPLE, { smooth: false, angleOffset: Math.PI / 8, uvScale: [4, 2] });
    b.addCrinkledBox(0.72, 0.64, 0.72, MAT.GOLD_MLI, { ty: 0.16, amp: hi ? 0.020 : 0.008, segs: hi ? 5 : 2 });
    b.addBox(0.56, 0.52, 0.94, MAT.RADIATOR, { ty: -0.18, uvScale: [2, 2] });
    b.addCylinder(0.58, 0.58, 0.07, hi ? 24 : 12, MAT.TITANIUM, { ty: -0.62 });

    if (hi) {
      b.addTorus(0.58, 0.018, 24, 6, MAT.GOLD_MLI, { ty: -0.65 });
      b.addRcsQuadPods(0.42, 0.54, 0.42, 0.9);
    }

    // Iconic 12-element L-band navigation antenna array on Nadir (-Y): real 3D copper helices inside gold cups!
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const r = k < 4 ? 0.18 : 0.39;
      const ax = r * Math.cos(ang), az = r * Math.sin(ang);
      b.addCylinder(0.048, 0.032, 0.09, hi ? 10 : 6, MAT.GOLD_MLI, { tx: ax, ty: -0.69, tz: az });
      if (hi) {
        b.addHelix(3.5, 0.024, 0.24, 0.0055, 22, MAT.COPPER, { tx: ax, ty: -0.94, tz: az });
      } else {
        b.addCylinder(0.022, 0.022, 0.24, 6, MAT.COPPER, { tx: ax, ty: -0.82, tz: az });
      }
    }
    // Laser Retroreflector Array (Уголковые отражатели) on Nadir center
    b.addBox(0.22, 0.035, 0.22, MAT.OPTIC_GLASS, { ty: -0.66 });

    // Zenith open-lattice Magnetometer Truss Boom + Fluxgate Sphere
    if (hi) {
      b.addTruss([0, 0.62, 0], [0, 1.38, 0], 0.045, 6, 3, 0.007, MAT.CARBON);
    } else {
      b.addTube([0, 0.62, 0], [0, 1.38, 0], 0.02, 6, MAT.CARBON);
    }
    b.addSphere(0.068, 8, 12, MAT.GOLD_MLI, { ty: 1.42 });

    b.addSolarWingZ(+1, 0.52, 3, 0.80, 0.70, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.52, 3, 0.80, 0.70, hi, MAT.SOLAR_CELL, 1.0);
    b.addSphere(0.034, 6, 8, MAT.BEACON_GREEN, { tx: 0.44, ty: 0.58, tz: 0.34, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 5. РОССИЙСКИЙ КА ДЗЗ / ГИДРОМЕТЕО («МЕТЕОР-М» / «АРКТИКА-М» / «КОНДОР-ФКА»)
  // ===========================================================================
  function buildRussianEO(hi = true) {
    const b = new MeshBuilder();
    // Octagonal pressurized/instrument bus + rich crinkled Gold MLI + Titanium longerons (AURORA-7 style!)
    b.addCylinder(0.54, 0.54, 1.38, 8, MAT.ALUM_WHIPPLE, {
      rz: Math.PI / 2, smooth: false, angleOffset: Math.PI / 8, uvScale: [4, 2]
    });
    b.addCrinkledBox(1.02, 0.80, 0.80, MAT.GOLD_MLI, { tx: -0.04, amp: hi ? 0.024 : 0.010, segs: hi ? 6 : 2 });

    if (hi) {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        b.addCylinder(0.024, 0.024, 1.42, 6, MAT.TITANIUM, {
          ty: 0.54 * Math.cos(a), tz: 0.54 * Math.sin(a), rz: Math.PI / 2, smooth: false
        });
      }
      b.addRcsQuadPods(-0.62, 0.42, 0.42, 1.0);
      // Deployable magnetometer truss boom
      b.addTruss([-0.35, 0.48, -0.35], [-0.95, 1.18, -0.82], 0.045, 6, 3, 0.007, MAT.CARBON);
      b.addSphere(0.065, 8, 12, MAT.GOLD_MLI, { tx: -0.98, ty: 1.21, tz: -0.85 });
    }

    // Nadir (-Y) Multispectral Optical Scanner Drum (МСУ-МР / МСУ-ГС) with sun baffle & emerald lens!
    b.addCylinder(0.25, 0.28, 0.44, hi ? 24 : 12, MAT.CARBON, { tx: 0.36, ty: -0.56, tz: 0 });
    if (hi) {
      b.addTorus(0.27, 0.015, 22, 6, MAT.TITANIUM, { tx: 0.36, ty: -0.52, tz: 0 });
      b.addTorus(0.295, 0.016, 22, 6, MAT.GOLD_MLI, { tx: 0.36, ty: -0.78, tz: 0 });
    }
    b.addSphere(0.22, hi ? 10 : 6, hi ? 18 : 10, MAT.OPTIC_GLASS, { tx: 0.36, ty: -0.74, tz: 0, sy: 0.26 });

    // Gimbaled X-Band High-Gain Parabolic Dish + Helical S-Band Antenna
    b.addDish(0.40, 0.12, MAT.WHITE_THERM, MAT.GOLD_MLI, { tx: -0.36, ty: -0.60, tz: 0.26, rx: 2.75, hi });
    if (hi) {
      b.addHelix(4.0, 0.045, 0.32, 0.008, 28, MAT.COPPER, { tx: 0.56, ty: -0.72, tz: -0.26 });
    }

    // Aft (-X) Propulsion & Adapter Ring
    b.addCylinder(0.36, 0.44, 0.26, hi ? 22 : 10, MAT.DARK_ANOD, { tx: -0.82, rz: Math.PI / 2 });
    if (hi) {
      b.addTorus(0.37, 0.022, 22, 6, MAT.TITANIUM, { tx: -0.95, rz: Math.PI / 2 });
      b.addThrusterBell(0.05, 0.14, 0.18, 16, MAT.TITANIUM, { tx: -0.95, rz: -Math.PI / 2 });
    }

    b.addSolarWingZ(+1, 0.56, 3, 0.82, 0.76, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.56, 3, 0.82, 0.76, hi, MAT.SOLAR_CELL, 1.0);
    b.addSphere(0.036, 6, 8, MAT.BEACON_RED,   { tx: 0.66, ty: 0.48, tz: -0.44, tag: 3.0 });
    b.addSphere(0.036, 6, 8, MAT.BEACON_GREEN, { tx: 0.66, ty: 0.48, tz:  0.44, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 6. ONEWEB (ARROW-150 PLATFORM) — HIGH & LOW LOD
  // ===========================================================================
  function buildOneWeb(hi = true) {
    const b = new MeshBuilder();
    b.addCylinder(0.50, 0.38, 0.86, 4, MAT.WHITE_THERM, { ry: Math.PI / 4, smooth: false, uvScale: [2, 1] });
    b.addCrinkledBox(0.58, 0.48, 0.58, MAT.GOLD_MLI, { ty: 0.06, amp: hi ? 0.016 : 0.008, segs: hi ? 5 : 2 });
    if (hi) {
      b.addBox(0.62, 0.36, 0.64, MAT.RADIATOR, { ty: 0.02, uvScale: [2, 1] });
      b.addTorus(0.28, 0.018, 18, 6, MAT.TITANIUM, { ty: 0.44 }); // Magnetic grapple fixture on zenith!
    }
    // Dual Ku-band nadir horn antennas + user phased patch
    for (const sx of [-0.17, 0.17]) {
      b.addCylinder(0.115, 0.052, 0.24, hi ? 16 : 8, MAT.GOLD_MLI, { tx: sx, ty: -0.52 });
      if (hi) b.addTorus(0.115, 0.012, 16, 6, MAT.TITANIUM, { tx: sx, ty: -0.64 });
    }
    b.addSolarWingZ(+1, 0.44, 2, 0.78, 0.64, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.44, 2, 0.78, 0.64, hi, MAT.SOLAR_CELL, 1.0);
    b.addCylinder(0.016, 0.085, 0.42, hi ? 12 : 6, MAT.ION_PLASMA, {
      tx: -0.60, rz: -Math.PI / 2, capBot: false, capTop: false, tag: 2.0
    });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 7. ТЯЖЁЛЫЙ ГЕОСТАЦИОНАРНЫЙ КА СВЯЗИ («ЭКСПРЕСС-АМУ» / «ЯМАЛ-601»)
  // ===========================================================================
  function buildGeoComms(hi = true) {
    const b = new MeshBuilder();
    b.addCrinkledBox(0.98, 1.18, 0.94, MAT.GOLD_MLI, { amp: hi ? 0.024 : 0.010, segs: hi ? 6 : 2 });
    b.addBox(1.02, 1.20, 0.05, MAT.RADIATOR, { tz:  0.47, uvScale: [2, 3] });
    b.addBox(1.02, 1.20, 0.05, MAT.RADIATOR, { tz: -0.47, uvScale: [2, 3] });

    // Nadir (-Y) C/Ku/Ka Feed-Horn Tower + Steerable Spot-Beam Dish
    b.addBox(0.58, 0.38, 0.58, MAT.CARBON, { ty: -0.74, uvScale: [2, 2] });
    if (hi) {
      for (let ix = -1; ix <= 1; ix += 2) {
        for (let iz = -1; iz <= 1; iz += 2) {
          b.addCylinder(0.06, 0.03, 0.16, 10, MAT.COPPER, { tx: ix * 0.16, ty: -0.98, tz: iz * 0.16 });
        }
      }
      b.addRcsQuadPods(0.48, 0.54, 0.46, 1.0);
      // Apogee kick engine nozzle on Zenith (+Y)
      b.addThrusterBell(0.06, 0.16, 0.22, 16, MAT.DARK_ANOD, { ty: 0.78, rx: Math.PI });
    }
    b.addDish(0.34, 0.095, MAT.WHITE_THERM, MAT.GOLD_MLI, { tx: 0.24, ty: -0.96, tz: 0, rx: Math.PI, hi });

    // Two Huge Deployable East/West Golden-Mesh & Composite Reflectors on Open Truss Booms!
    if (hi) {
      b.addTruss([ 0.48, -0.18, 0], [ 1.16, -0.48, 0], 0.045, 5, 3, 0.008, MAT.CARBON);
      b.addTruss([-0.48, -0.18, 0], [-1.16, -0.48, 0], 0.045, 5, 3, 0.008, MAT.CARBON);
    } else {
      b.addTube([ 0.48, -0.18, 0], [ 1.16, -0.48, 0], 0.028, 6, MAT.CARBON);
      b.addTube([-0.48, -0.18, 0], [-1.16, -0.48, 0], 0.028, 6, MAT.CARBON);
    }
    b.addDish(0.66, 0.17, MAT.GOLD_MLI, MAT.COPPER,     { tx:  1.22, ty: -0.58, tz: 0, rx: 2.85, rz: -0.25, hi });
    b.addDish(0.60, 0.15, MAT.WHITE_THERM, MAT.GOLD_MLI, { tx: -1.22, ty: -0.58, tz: 0, rx: 2.85, rz:  0.25, hi });

    // Massive 4-segment high-power solar array wings
    b.addSolarWingZ(+1, 0.58, 4, 0.80, 0.74, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.58, 4, 0.80, 0.74, hi, MAT.SOLAR_CELL, 1.0);
    b.addSphere(0.040, 6, 8, MAT.BEACON_GREEN, { ty: 0.65, tz:  0.50, tag: 3.0 });
    b.addSphere(0.040, 6, 8, MAT.BEACON_RED,   { ty: 0.65, tz: -0.50, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 8. КОСМИЧЕСКИЙ ТЕЛЕСКОП (HUBBLE / РЕСУРС-П) — HIGH & LOW LOD
  // ===========================================================================
  function buildTelescope(hi = true) {
    const b = new MeshBuilder();
    const segs = hi ? 28 : 14;
    // Aft Support Systems Bay + Forward Light-Shield Optical Tube (ribbed silver MLI!)
    b.addCylinder(0.56, 0.56, 0.96, segs, MAT.SILVER_MLI, { tx: -0.56, rz: Math.PI / 2, uvScale: [4, 2] });
    b.addCylinder(0.43, 0.43, 1.32, segs, MAT.ALUM_WHIPPLE, { tx:  0.50, rz: Math.PI / 2, uvScale: [5, 2] });

    if (hi) {
      for (const rxPos of [-0.98, -0.10, 0.35, 0.80, 1.14]) {
        const tr = rxPos < 0 ? 0.575 : 0.445;
        b.addTorus(tr, 0.016, 24, 6, MAT.TITANIUM, { tx: rxPos, rz: Math.PI / 2 });
      }
      // Aft Gold MLI instrumentation bulkhead & magnetic torquer bars
      b.addCylinder(0.52, 0.52, 0.06, 20, MAT.GOLD_MLI, { tx: -1.05, rz: Math.PI / 2 });
      for (const sz of [-0.48, 0.48]) {
        b.addTube([0.0, 0.0, sz], [0.95, 0.0, sz], 0.016, 6, MAT.GOLD_MLI);
      }
    }

    // Dark baffled interior + glowing primary mirror + secondary mirror spider struts!
    b.addCylinder(0.39, 0.39, 0.10, segs, MAT.DARK_ANOD, { tx: 1.12, rz: Math.PI / 2 });
    b.addSphere(0.36, hi ? 12 : 6, segs, MAT.OPTIC_GLASS, { tx: 0.92, sx: 0.22 });
    if (hi) {
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        b.addTube([1.12, 0.38*Math.cos(a), 0.38*Math.sin(a)], [1.02, 0, 0], 0.008, 4, MAT.DARK_ANOD);
      }
      b.addCylinder(0.06, 0.06, 0.08, 12, MAT.GOLD_MLI, { tx: 1.02, rz: Math.PI / 2 });
    }

    // Iconic open Aperture Door at +X!
    b.addCylinder(0.43, 0.43, 0.72, hi ? 20 : 10, MAT.SILVER_MLI, { tx: 1.40, ty: 0.54, rz: 0.38 });
    b.addBox(0.68, 0.025, 0.74, MAT.GOLD_MLI, { tx: 1.38, ty: 0.48, rz: 0.38 });

    // Twin High-Gain Antenna Masts (+Y and -Y)
    for (const sy of [-1, 1]) {
      b.addTube([0.05, sy * 0.43, 0], [0.05, sy * 1.12, 0], 0.020, 6, MAT.TITANIUM);
      b.addDish(0.22, 0.06, MAT.WHITE_THERM, MAT.GOLD_MLI, {
        tx: 0.05, ty: sy * 1.16, tz: 0, rx: sy > 0 ? 0 : Math.PI, hi
      });
    }

    b.addSolarWingZ(+1, 0.48, 2, 0.94, 0.64, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.48, 2, 0.94, 0.64, hi, MAT.SOLAR_CELL, 1.0);
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 9. TIANGONG SPACE STATION (CSS — Tianhe + Wentian + Mengtian + Shenzhou + Tianzhou)
  // ===========================================================================
  // ===========================================================================
  // 9. TIANGONG CHINESE SPACE STATION (CSS — Tianhe + Wentian + Mengtian + Shenzhou + Tianzhou)
  // ===========================================================================
  function buildTiangong(hi = true) {
    const b = new MeshBuilder();
    const segs = hi ? 22 : 10;

    // 1. Tianhe Core Module (16.6 m, Ø 4.2 m) along X (-1.12 .. +0.76) — stem of the "T"
    b.addCylinder(0.27, 0.27, 0.90, segs, MAT.WHITE_THERM, { tx: -0.50, rz: Math.PI / 2, uvScale: [3, 2] });
    b.addCylinder(0.27, 0.20, 0.22, segs, MAT.ALUM_WHIPPLE, { tx: 0.05, rz: Math.PI / 2 });
    b.addCylinder(0.20, 0.20, 0.42, segs, MAT.ALUM_WHIPPLE, { tx: 0.37, rz: Math.PI / 2, uvScale: [2, 2] });
    // Spherical 5-port docking node hub at +X (0.76)
    b.addSphere(0.24, hi ? 14 : 8, segs, MAT.ALUM_WHIPPLE, { tx: 0.76 });
    b.addCylinder(0.11, 0.11, 0.12, segs, MAT.TITANIUM, { tx: 1.00, rz: Math.PI / 2 });
    // Tianhe aft service/propulsion section & twin thermal radiators
    b.addCylinder(0.23, 0.27, 0.24, segs, MAT.GOLD_MLI, { tx: -1.07, rz: Math.PI / 2 });
    b.addBox(0.70, 0.028, 0.34, MAT.RADIATOR, { tx: -0.50, ty: 0.29 });
    b.addBox(0.70, 0.028, 0.34, MAT.RADIATOR, { tx: -0.50, ty: -0.29 });
    if (hi) {
      for (const rxPos of [-0.88, -0.50, -0.14, 0.37]) {
        b.addTorus(rxPos < 0 ? 0.276 : 0.206, 0.013, 18, 6, MAT.TITANIUM, { tx: rxPos, rz: Math.PI / 2 });
      }
      // Chinarm exterior robotic manipulator along Tianhe dorsal handrail
      b.addTube([0.48, 0.22, 0.08], [0.02, 0.35, 0.15], 0.022, 7, MAT.WHITE_THERM);
      b.addSphere(0.036, 8, 10, MAT.GOLD_MLI, { tx: 0.02, ty: 0.35, tz: 0.15 });
      b.addTube([0.02, 0.35, 0.15], [-0.46, 0.27, 0.12], 0.022, 7, MAT.WHITE_THERM);
    }
    // Tianhe core twin smaller rigid solar wings along +-Z (at aft resource section x=-0.84)
    for (const sgn of [-1, 1]) {
      b.addTube([-0.84, 0, sgn * 0.25], [-0.84, 0, sgn * 0.36], 0.018, 6, MAT.TITANIUM);
      b.addBox(0.26, 0.016, 0.92, MAT.SOLAR_CELL, { tx: -0.84, tz: sgn * 0.82, uvScale: [1, 2.4] });
      if (hi) {
        b.addBox(0.28, 0.020, 0.022, MAT.TITANIUM, { tx: -0.84, tz: sgn * 0.82 });
      }
    }

    // 2. Wentian (+Z, 17.9 m) & Mengtian (-Z, 17.9 m) Lab Modules — crossbar of the "T"
    for (const zDir of [1, -1]) {
      // Main pressurized laboratory cylinder extending along +-Z from docking hub (x=0.76)
      b.addCylinder(0.25, 0.25, 1.06, segs, MAT.WHITE_THERM, { tx: 0.76, tz: zDir * 0.77, rx: Math.PI / 2, uvScale: [3, 2] });
      // Outer section: Wentian (+Z) has narrower EVA airlock cabin; Mengtian (-Z) has cargo airlock + payload bay
      b.addCylinder(0.25, 0.19, 0.16, segs, MAT.ALUM_WHIPPLE, { tx: 0.76, tz: zDir * 1.38, rx: zDir * Math.PI / 2 });
      b.addCylinder(0.19, 0.19, 0.28, segs, MAT.WHITE_THERM, { tx: 0.76, tz: zDir * 1.60, rx: Math.PI / 2 });
      // Rotary SADA power mast hub at tip of each lab (z = +-1.78)
      b.addCylinder(0.13, 0.13, 0.16, segs, MAT.GOLD_MLI, { tx: 0.76, tz: zDir * 1.78, rx: Math.PI / 2 });
      if (hi) {
        if (zDir > 0) {
          // Wentian EVA airlock hatch & dorsal observation cupola
          b.addCylinder(0.11, 0.09, 0.10, 12, MAT.TITANIUM, { tx: 0.76, ty: 0.21, tz: 1.56 });
        } else {
          // Mengtian exposed experiment racks & payload airlock blister
          b.addBox(0.22, 0.18, 0.34, MAT.GOLD_MLI, { tx: 0.76, ty: 0.23, tz: -1.16 });
        }
        b.addTorus(0.256, 0.013, 18, 6, MAT.TITANIUM, { tx: 0.76, tz: zDir * 0.56, rx: Math.PI / 2 });
        b.addTorus(0.256, 0.013, 18, 6, MAT.TITANIUM, { tx: 0.76, tz: zDir * 1.06, rx: Math.PI / 2 });
      }

      // Iconic Giant Twin 55m-span Flexible Solar Wings extending PERPENDICULAR (+X / -X) from each lab tip!
      // Because PBR_VS rotates XY around uSolarPivot=(0.76, 0.0), tag=1.0 rotates these wings cleanly on the lab's Z-axis!
      for (const xDir of [-1, 1]) {
        b.addTube([0.76, 0, zDir * 1.78], [0.76 + xDir * 0.22, 0, zDir * 1.78], 0.024, hi ? 8 : 5, MAT.TITANIUM, 1.0);
        const nSeg = hi ? 4 : 1;
        const segLen = hi ? 0.38 : 1.60;
        for (let p = 0; p < nSeg; p++) {
          const cx = 0.76 + xDir * (0.24 + (p + 0.5) * segLen + p * 0.022);
          b.addBox(segLen, 0.016, 0.42, MAT.SOLAR_IROSA, { tx: cx, tz: zDir * 1.78, tag: 1.0, uvScale: [2.0, 1.2] });
          if (hi) {
            b.addBox(0.022, 0.020, 0.44, MAT.TITANIUM, { tx: cx - xDir * segLen * 0.5, tz: zDir * 1.78, tag: 1.0 });
            b.addBox(segLen, 0.018, 0.024, MAT.GOLD_MLI, { tx: cx, ty: -0.012, tz: zDir * 1.78, tag: 1.0 });
          }
        }
      }
    }

    // 3. Docked Tianzhou Cargo Spacecraft at aft (-X) port
    b.addCylinder(0.22, 0.22, 0.54, segs, MAT.ALUM_WHIPPLE, { tx: -1.46, rz: Math.PI / 2 });
    b.addCylinder(0.22, 0.16, 0.26, segs, MAT.DARK_ANOD, { tx: -1.86, rz: Math.PI / 2 });
    for (const sgn of [-1, 1]) {
      b.addBox(0.18, 0.015, 0.44, MAT.SOLAR_CELL, { tx: -1.80, tz: sgn * 0.44, uvScale: [1, 1.8] });
    }

    // 4. Docked Shenzhou Crew Spacecraft at nadir (-Y) port of Tianhe hub
    b.addSoyuzOrProgress(0.76, -0.24, 0.0, -1, true, hi);

    // Navigation strobes on lab tips
    b.addSphere(0.028, 6, 8, MAT.BEACON_GREEN, { tx: 0.76, ty: 0.22, tz: 1.80, tag: 3.0 });
    b.addSphere(0.028, 6, 8, MAT.BEACON_RED, { tx: 0.76, ty: 0.22, tz: -1.80, tag: 3.0 });

    return b.toFloat32Array();
  }

  // ===========================================================================
  // 10. LEO FLAT-PANEL BROADBAND MEGA-CONSTELLATION (Qianfan G60 / Amazon Kuiper / Orbcomm)
  // ===========================================================================
  function buildLeoFlatComms(hi = true) {
    const b = new MeshBuilder();

    // Sleek flat trapezoidal low-profile broadband chassis (stacked flat in rocket fairings)
    b.addBox(1.18, 0.22, 0.88, MAT.CARBON, { uvScale: [2.2, 1.8] });
    // Beveled golden MLI thermal side skirts & top white thermal radiator deck
    b.addBox(1.22, 0.08, 0.92, MAT.GOLD_MLI, { ty: -0.04, uvScale: [2, 1] });
    b.addBox(1.06, 0.045, 0.76, MAT.RADIATOR, { ty: 0.125, uvScale: [2.5, 2.0] });
    if (hi) {
      b.addBox(1.24, 0.032, 0.04, MAT.TITANIUM, { ty: 0.11, tz: 0.44 });
      b.addBox(1.24, 0.032, 0.04, MAT.TITANIUM, { ty: 0.11, tz: -0.44 });
      b.addRcsQuadPods(0.55, 0.04, 0.41, 0.72);
    }

    // Large nadir (-Y) dual-band Ka/Ku Active Phased-Array (AFAR) matrix
    b.addBox(0.96, 0.048, 0.68, MAT.PHASED_ARRAY, { ty: -0.135, uvScale: [2.4, 2.0] });
    // Twin gimballed Ka-band gateway mini-dishes on fore/aft nadir edge
    b.addDish(0.20, 0.07, MAT.WHITE_THERM, MAT.TITANIUM, { tx: 0.56, ty: -0.18, tz: 0.16, rx: Math.PI, hi });
    b.addDish(0.20, 0.07, MAT.WHITE_THERM, MAT.TITANIUM, { tx: -0.56, ty: -0.18, tz: -0.16, rx: Math.PI, hi });

    // Twin optical inter-satellite laser link (ISL) turrets on fore/aft top corners
    for (const sx of [-1, 1]) {
      b.addCylinder(0.068, 0.068, 0.10, hi ? 14 : 8, MAT.TITANIUM, { tx: sx * 0.44, ty: 0.17, tz: sx * 0.24 });
      b.addSphere(0.056, hi ? 10 : 6, hi ? 12 : 8, MAT.DARK_ANOD, { tx: sx * 0.44, ty: 0.23, tz: sx * 0.24 });
      b.addCylinder(0.034, 0.034, 0.04, 10, MAT.LASER_LENS, { tx: sx * 0.49, ty: 0.23, tz: sx * 0.24, rz: -sx * Math.PI / 2 });
    }

    // Rear Hall-effect ion thruster bell + cyan plasma glow
    b.addThrusterBell(0.035, 0.088, 0.15, hi ? 14 : 8, MAT.TITANIUM, { tx: -0.62, ty: 0.0, rz: -Math.PI / 2 });
    b.addCylinder(0.052, 0.014, 0.18, hi ? 12 : 6, MAT.ION_PLASMA, { tx: -0.78, ty: 0.0, rz: Math.PI / 2, tag: 2.0 });

    // Twin symmetric 2-panel articulated solar wings along +-Z
    b.addSolarWingZ( 1, 0.48, hi ? 3 : 2, hi ? 0.64 : 0.96, 0.66, hi, MAT.SOLAR_CELL, 1.0);
    b.addSolarWingZ(-1, 0.48, hi ? 3 : 2, hi ? 0.64 : 0.96, 0.66, hi, MAT.SOLAR_CELL, 1.0);

    b.addSphere(0.022, 6, 8, MAT.BEACON_GREEN, { tx: 0.58, ty: 0.15, tz: 0.42, tag: 3.0 });
    b.addSphere(0.022, 6, 8, MAT.BEACON_RED, { tx: -0.58, ty: 0.15, tz: -0.42, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 11. 3U/6U CUBESAT NANOSATELLITE (Planet SuperDove / Spire Lemur / SITRO-AIS)
  // ===========================================================================
  function buildCubeSat(hi = true) {
    const b = new MeshBuilder();

    // Classic 3U/6U CubeSat rectangular chassis (elongated along X, machined anodized rails)
    b.addBox(0.92, 0.34, 0.36, MAT.DARK_ANOD, { uvScale: [2.0, 1.0] });
    // Golden Kapton MLI & dark PCB side faces
    b.addBox(0.84, 0.28, 0.38, MAT.GOLD_MLI, { uvScale: [2.0, 1.0] });
    b.addBox(0.84, 0.36, 0.28, MAT.CARBON, { uvScale: [2.0, 1.0] });

    // 4 iconic CubeSat P-POD launch-rail corner bars along X (signature nanosatellite detail!)
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.addBox(0.98, 0.044, 0.044, MAT.ALUM_WHIPPLE, { ty: sy * 0.175, tz: sz * 0.185 });
      }
    }
    if (hi) {
      // Transverse structural ribs dividing 1U / 2U / 3U bays
      for (const rxPos of [-0.30, 0.0, 0.30]) {
        b.addBox(0.026, 0.38, 0.40, MAT.TITANIUM, { tx: rxPos });
      }
    }

    // Front (+X / nadir-tilted) Cassegrain Earth-Imaging Telescope Baffle & Optical Lens (Planet SuperDove!)
    b.addCylinder(0.145, 0.132, 0.22, hi ? 20 : 10, MAT.DARK_ANOD, { tx: 0.54, rz: Math.PI / 2 });
    b.addCylinder(0.118, 0.118, 0.04, hi ? 18 : 10, MAT.OPTIC_GLASS, { tx: 0.61, rz: Math.PI / 2 });
    if (hi) {
      b.addTorus(0.142, 0.015, 20, 6, MAT.TITANIUM, { tx: 0.64, rz: Math.PI / 2 });
      b.addCylinder(0.036, 0.036, 0.05, 12, MAT.DARK_ANOD, { tx: 0.63, rz: Math.PI / 2 });
    }

    // Iconic Planet Dove "peacock / butterfly" deployable solar wings (2 main + 2 angled upper petals!)
    for (const sgn of [-1, 1]) {
      // Main cantilevered hinged wing along +-Z
      b.addBox(0.82, 0.020, 0.64, MAT.DARK_ANOD, { tz: sgn * 0.56, tag: 1.0 });
      b.addBox(0.76, 0.024, 0.58, MAT.SOLAR_CELL, { ty: 0.005, tz: sgn * 0.56, tag: 1.0, uvScale: [1.4, 1.4] });
      // Outer tip panel
      b.addBox(0.78, 0.020, 0.52, MAT.DARK_ANOD, { tz: sgn * 1.18, tag: 1.0 });
      b.addBox(0.72, 0.024, 0.46, MAT.SOLAR_CELL, { ty: 0.005, tz: sgn * 1.18, tag: 1.0, uvScale: [1.4, 1.2] });
      // Angled dihedral upper "butterfly" solar petal (+Y)
      b.addBox(0.76, 0.020, 0.54, MAT.SOLAR_CELL, {
        ty: 0.34, tz: sgn * 0.42, rx: -sgn * 0.68, uvScale: [1.4, 1.2]
      });
      if (hi) {
        b.addBox(0.04, 0.028, 0.09, MAT.GOLD_MLI, { tx: -0.24, tz: sgn * 0.22, tag: 1.0 });
        b.addBox(0.04, 0.028, 0.09, MAT.GOLD_MLI, { tx:  0.24, tz: sgn * 0.22, tag: 1.0 });
      }
    }

    // Aft (-X) deployable VHF/UHF/AIS dipole whip rods + GNSS radio-occultation helical antenna (Spire Lemur / SITRO!)
    b.addHelix(hi ? 5 : 3, 0.055, 0.30, 0.009, hi ? 22 : 10, MAT.COPPER, { tx: -0.46, ty: -0.05, rz: Math.PI / 2 });
    const whipDirs = [[0.22, 0.38], [0.22, -0.38], [-0.22, 0.38], [-0.22, -0.38]];
    for (const [wy, wz] of whipDirs) {
      b.addTube([-0.46, 0, 0], [-0.94, wy, wz], 0.007, hi ? 6 : 4, MAT.TITANIUM);
    }
    // Copper S-band patch antenna on nadir face
    b.addBox(0.24, 0.024, 0.24, MAT.COPPER, { tx: -0.10, ty: -0.195 });
    b.addSphere(0.020, 6, 8, MAT.BEACON_WHITE, { tx: 0.44, ty: 0.20, tz: 0.16, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 12. SCIENTIFIC LUNAR ORBITER (NASA LRO / ISRO Chandrayaan-2 / KARI Danuri / ARTEMIS)
  // ===========================================================================
  function buildLunarOrbiter(hi = true) {
    const b = new MeshBuilder();
    const segs = hi ? 16 : 8;

    // Main octagonal gold MLI spacecraft bus + upper radiator deck
    b.addCylinder(0.56, 0.56, 0.88, 8, MAT.GOLD_MLI, { uvScale: [3, 2] });
    b.addCylinder(0.52, 0.58, 0.14, 8, MAT.ALUM_WHIPPLE, { ty: 0.50 });
    b.addBox(0.76, 0.06, 0.58, MAT.RADIATOR, { ty: 0.59, uvScale: [2, 2] });

    // Nadir (-Y) LROC high-res narrow-angle optical camera bay + LOLA laser altimeter lenses
    b.addCylinder(0.19, 0.22, 0.44, segs, MAT.DARK_ANOD, { tx: 0.18, ty: -0.58 });
    b.addCylinder(0.15, 0.15, 0.06, segs, MAT.OPTIC_GLASS, { tx: 0.18, ty: -0.80 });
    b.addCylinder(0.13, 0.15, 0.36, segs, MAT.TITANIUM, { tx: -0.18, ty: -0.54, tz: 0.12 });
    b.addCylinder(0.09, 0.09, 0.05, segs, MAT.LASER_LENS, { tx: -0.18, ty: -0.72, tz: 0.12 });
    // Main bi-propellant orbit insertion engine nozzle (-X aft)
    b.addCylinder(0.11, 0.22, 0.32, segs, MAT.TITANIUM, { tx: -0.66, ty: -0.10, rz: Math.PI / 2 });

    // Large High-Gain Parabolic Dish (HGA) on articulated dorsal-side boom (Earth comms!)
    b.addTube([0.24, 0.46, -0.26], [0.58, 0.92, -0.68], 0.032, hi ? 8 : 5, MAT.TITANIUM);
    b.addDish(0.58, 0.17, MAT.WHITE_THERM, MAT.GOLD_MLI, { tx: 0.62, ty: 0.96, tz: -0.72, rx: -0.55, rz: -0.35, hi });

    // Iconic LRO / Danuri asymmetric large multi-panel solar array wing along +Z (rotates via tag=1.0!)
    b.addTube([0, 0.05, 0.52], [0, 0.05, 0.74], 0.034, hi ? 8 : 5, MAT.TITANIUM, 1.0);
    const nPan = hi ? 3 : 1;
    const pLen = hi ? 0.62 : 1.92;
    for (let p = 0; p < nPan; p++) {
      const cz = 0.78 + (p + 0.5) * pLen + p * 0.03;
      b.addBox(0.86, 0.024, pLen, MAT.DARK_ANOD, { ty: 0.05, tz: cz, tag: 1.0 });
      b.addBox(0.80, 0.028, pLen - 0.05, MAT.SOLAR_CELL, { ty: 0.056, tz: cz, tag: 1.0, uvScale: [1.8, 1.6] });
      if (hi) {
        b.addBox(0.88, 0.032, 0.028, MAT.GOLD_MLI, { ty: 0.05, tz: cz - pLen * 0.5, tag: 1.0 });
      }
    }

    // Counterbalance magnetometer boom along -Z (Danuri / ARTEMIS magnetic field sensor!)
    b.addTube([0, 0.12, -0.52], [0, 0.18, -1.38], 0.016, hi ? 6 : 4, MAT.CARBON);
    b.addSphere(0.055, 8, 10, MAT.GOLD_MLI, { ty: 0.18, tz: -1.38 });
    if (hi) {
      b.addRcsQuadPods(0.46, -0.25, 0.42, 0.85);
    }
    b.addSphere(0.028, 6, 8, MAT.BEACON_WHITE, { tx: 0.42, ty: 0.62, tz: 0.25, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // 13. QUEQIAO-2 / TIANDU-1 LUNAR RELAY SPACECRAFT (4.2m Golden Mesh Umbrella Dish!)
  // ===========================================================================
  function buildQueqiaoRelay(hi = true) {
    const b = new MeshBuilder();
    const segs = hi ? 24 : 12;

    // Compact gold MLI cube-octagonal bus + white radiator side panels
    b.addBox(0.76, 0.72, 0.76, MAT.GOLD_MLI, { uvScale: [2.4, 2.2] });
    b.addBox(0.80, 0.56, 0.54, MAT.RADIATOR, { uvScale: [2, 2] });
    b.addCylinder(0.12, 0.24, 0.30, hi ? 14 : 8, MAT.TITANIUM, { ty: -0.50, rx: Math.PI });

    // ICONIC 4.2-METER GOLDEN UMBRELLA DEPLOYABLE MESH PARABOLIC ANTENNA on +Y zenith mast!
    b.addCylinder(0.09, 0.12, 0.34, 10, MAT.TITANIUM, { ty: 0.52 });
    // Golden translucent-look metallic mesh reflector bowl (large 1.28-radius signature silhouette!)
    b.addDish(1.28, 0.36, MAT.GOLD_MLI, MAT.TITANIUM, { ty: 0.70, hi });
    if (hi) {
      // 12 radial deployable umbrella ribs + outer tension rim ring
      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        b.addTube([0, 0.70, 0], [Math.cos(a) * 1.26, 1.06, Math.sin(a) * 1.26], 0.011, 5, MAT.CARBON);
      }
      b.addTorus(1.26, 0.016, 24, 6, MAT.GOLD_MLI, { ty: 1.06 });
      // Central feed horn tower & tripod struts rising above umbrella bowl
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        b.addTube([Math.cos(a) * 0.52, 0.78, Math.sin(a) * 0.52], [0, 1.38, 0], 0.014, 6, MAT.TITANIUM);
      }
      b.addCylinder(0.08, 0.11, 0.18, 12, MAT.COPPER, { ty: 1.38 });
    }

    // Secondary Earth-link X-band parabolic dish on +X face
    b.addDish(0.32, 0.09, MAT.WHITE_THERM, MAT.TITANIUM, { tx: 0.56, ty: -0.05, rz: -Math.PI / 2, hi });

    // Twin symmetrical 3-panel solar array wings along +-Z (rotating via tag=1.0)
    for (const sgn of [-1, 1]) {
      b.addTube([0, -0.04, sgn * 0.40], [0, -0.04, sgn * 0.64], 0.030, hi ? 8 : 5, MAT.TITANIUM, 1.0);
      const nPan = hi ? 3 : 1;
      const pLen = hi ? 0.56 : 1.72;
      for (let p = 0; p < nPan; p++) {
        const cz = sgn * (0.68 + (p + 0.5) * pLen + p * 0.025);
        b.addBox(0.58, 0.022, pLen, MAT.DARK_ANOD, { ty: -0.04, tz: cz, tag: 1.0 });
        b.addBox(0.52, 0.026, pLen - 0.05, MAT.SOLAR_CELL, { ty: -0.034, tz: cz, tag: 1.0, uvScale: [1.5, 1.5] });
      }
    }
    b.addSphere(0.026, 6, 8, MAT.BEACON_GOLD || MAT.BEACON_WHITE, { tx: -0.40, ty: 0.38, tz: 0.36, tag: 3.0 });
    return b.toFloat32Array();
  }

  // ===========================================================================
  // MODEL REGISTRY & TRIPLE-LOD BUILDER (reads metadata from window.SPACECRAFT_SPECS!)
  // ===========================================================================
  const MODEL_BUILDERS = {
    iss: buildISS,
    tiangong: buildTiangong,
    buro1440: buildBuro1440,
    starlink: buildStarlink,
    leo_flat_comms: buildLeoFlatComms,
    cubesat: buildCubeSat,
    glonass: buildGlonass,
    russian_eo: buildRussianEO,
    oneweb: buildOneWeb,
    geo_comms: buildGeoComms,
    telescope: buildTelescope,
    lunar_orbiter: buildLunarOrbiter,
    queqiao_relay: buildQueqiaoRelay
  };

  // Exact Orlan-MKS skeletal joint translations in suit-local space (used by both WebGL animator & .glb exporter!)
  const EVA_RIG_JOINTS = {
    workstation:  { parent: null,          pos: [0.0, 0.0, 0.0] },
    torso:        { parent: null,          pos: [0.845, 0.268, 0.445] },
    head:         { parent: "torso",       pos: [0.0, 0.52, 0.02] },
    armL_upper:   { parent: "torso",       pos: [0.24, 0.39, 0.02] },
    armL_forearm: { parent: "armL_upper",  pos: [0.0, -0.30, 0.0] },
    armR_upper:   { parent: "torso",       pos: [-0.24, 0.39, 0.02] },
    armR_forearm: { parent: "armR_upper",  pos: [0.0, -0.30, 0.0] },
    legL_upper:   { parent: "torso",       pos: [0.115, -0.09, 0.0] },
    legL_lower:   { parent: "legL_upper",  pos: [0.0, -0.39, 0.0] },
    legR_upper:   { parent: "torso",       pos: [-0.115, -0.09, 0.0] },
    legR_lower:   { parent: "legR_upper",  pos: [0.0, -0.39, 0.0] }
  };

  const MODEL_SPECS = {};
  const srcSpecs = (typeof window !== "undefined" && window.SPACECRAFT_SPECS) || {};
  for (const key of Object.keys(MODEL_BUILDERS)) {
    const base = srcSpecs[key] || { id: key, glbFile: `${key}.glb`, title: key, subtitle: "", mass: "", orbitInfo: "", boundRadius: 2.5, baseScale: 1.0, story: "", wikiUrl: "", features: [] };
    MODEL_SPECS[key] = Object.assign({}, base, { build: MODEL_BUILDERS[key] });
  }

  window.SpacecraftLibrary = {
    VERTEX_FLOATS,
    MODEL_SPECS,
    EVA_RIG_JOINTS,
    buildAllMeshes() {
      const built = {};
      for (const key of Object.keys(MODEL_SPECS)) {
        const vMax = MODEL_SPECS[key].build(true);
        const vNormal = MODEL_SPECS[key].build(false);
        let maxR2 = 0;
        for (let i = 0; i < vMax.length; i += VERTEX_FLOATS) {
          const x = vMax[i], y = vMax[i + 1], z = vMax[i + 2];
          const r2 = x * x + y * y + z * z;
          if (r2 > maxR2) maxR2 = r2;
        }
        MODEL_SPECS[key].boundRadius = Math.max(MODEL_SPECS[key].boundRadius || 1.0, Math.sqrt(maxR2));
        const maxPart = { vertexData: vMax, vertexCount: vMax.length / VERTEX_FLOATS };
        const normPart = { vertexData: vNormal, vertexCount: vNormal.length / VERTEX_FLOATS };
        built[key] = {
          spec: MODEL_SPECS[key],
          max: maxPart,
          high: maxPart,
          normal: normPart,
          low: normPart
        };
      }
      const evaRig = buildEvaCosmonautRig();
      let totalEvaVerts = 0;
      for (const partKey of Object.keys(evaRig)) {
        totalEvaVerts += evaRig[partKey].vertexCount;
      }
      built._eva_rig = evaRig;
      built._eva_rig_joints = EVA_RIG_JOINTS;
      // Metadata-only vertex count for UI polygon counter & QA (never uploaded as a broken VBO!)
      built._eva_cosmonaut = { vertexCount: totalEvaVerts };
      return built;
    }
  };
})();
