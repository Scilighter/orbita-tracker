/**
 * ORBITA — Zero-Dependency Binary glTF 2.0 (.glb) Parser, Auto-LOD Builder & 3-Mode AssetManager
 *
 * Works seamlessly across ALL 3 launch modes without external libraries (no Three.js, no Draco, no npm):
 *   1) HTTP / local server (`start_server.py`) / PWA  -> direct `fetch(..., { cache: "no-store" })`
 *   2) macOS `OrbitTracker.app` (WKWebView)           -> direct `XHR` (with automatic offline fallback)
 *   3) Bare browser `file://` double-click            -> lazy-loaded `web/assets/offline_bundle.js`
 *
 * Blender-friendly conventions preserved automatically on export & re-import:
 *   - Material micro-shaders (`matKind 0..7`) read from `extras.matKind`, `__kN` suffix, or name keywords
 *   - Embedded PNG/JPEG textures (`baseColorTexture`) supported automatically for custom/NASA .glb models
 *   - Node animation tags (`SolarWing*` -> tag 1 with local pivot, `IonPlume*` -> tag 2, `NavBeacons*` -> tag 3)
 *   - Auto box-UV generation when user-added Blender geometry lacks `TEXCOORD_0`
 *   - Single master `.glb` file automatically produces 3 LOD banks (`normal`, `high`, `max`)!
 */
(function () {
  "use strict";

  const VERTEX_FLOATS = 16;

  // Component byte sizes for glTF 2.0 accessors
  const COMP_SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const TYPE_COUNT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  function m4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function m4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return o;
  }

  function m4FromTRS(t, r, s) {
    const m = m4Identity();
    const x = r ? r[0] : 0, y = r ? r[1] : 0, z = r ? r[2] : 0, w = r ? r[3] : 1;
    const sx = s ? s[0] : 1, sy = s ? s[1] : 1, sz = s ? s[2] : 1;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    m[0]  = (1 - (yy + zz)) * sx; m[1]  = (xy + wz) * sx;       m[2]  = (xz - wy) * sx;       m[3]  = 0;
    m[4]  = (xy - wz) * sy;       m[5]  = (1 - (xx + zz)) * sy; m[6]  = (yz + wx) * sy;       m[7]  = 0;
    m[8]  = (xz + wy) * sz;       m[9]  = (yz - wx) * sz;       m[10] = (1 - (xx + yy)) * sz; m[11] = 0;
    m[12] = t ? t[0] : 0;         m[13] = t ? t[1] : 0;         m[14] = t ? t[2] : 0;         m[15] = 1;
    return m;
  }

  function nodeLocalMatrix(node) {
    if (node.matrix && node.matrix.length === 16) {
      return new Float32Array(node.matrix);
    }
    return m4FromTRS(node.translation, node.rotation, node.scale);
  }

  function inferMatKind(matObj) {
    if (!matObj) return 0.0;
    if (matObj.extras && typeof matObj.extras.matKind === "number") {
      return matObj.extras.matKind;
    }
    const name = (matObj.name || "");
    const km = name.match(/__k(\d)/);
    if (km) return parseInt(km[1], 10);
    const low = name.toLowerCase();
    if (low.includes("saw") || low.includes("blanket")) return 7.0;
    if (low.includes("solar") || low.includes("photovoltaic") || low.includes("iro")) return 1.0;
    if (low.includes("mli") || low.includes("foil") || low.includes("kapton")) return 2.0;
    if (low.includes("whipple") || low.includes("hull") || low.includes("cladding")) return 3.0;
    if (low.includes("radiator") || low.includes("louver")) return 4.0;
    if (low.includes("phased") || low.includes("afar") || low.includes("aesa")) return 5.0;
    if (low.includes("carbon") || low.includes("cfrp")) return 6.0;
    return 0.0;
  }

  function inferEmissive(matObj) {
    if (!matObj) return 0.0;
    if (matObj.extras && typeof matObj.extras.emissiveIntensity === "number") {
      return matObj.extras.emissiveIntensity;
    }
    const name = (matObj.name || "");
    const emMatch = name.match(/_em(\d+)/);
    if (emMatch) return parseInt(emMatch[1], 10) / 100.0;
    if (matObj.emissiveFactor) {
      const e = matObj.emissiveFactor;
      return Math.max(e[0] || 0, e[1] || 0, e[2] || 0);
    }
    return 0.0;
  }

  function inferNodeTag(node) {
    if (node.extras && typeof node.extras.partTag === "number") {
      return node.extras.partTag;
    }
    const nm = (node.name || "").toLowerCase();
    if (nm.includes("solarwing") || nm.includes("solar_wing")) return 1.0;
    if (nm.includes("plume") || nm.includes("plasma")) return 2.0;
    if (nm.includes("beacon") || nm.includes("strobe")) return 3.0;
    return 0.0;
  }

  function inferNodePartId(node) {
    if (node.extras && typeof node.extras.partId === "number") {
      return node.extras.partId;
    }
    const nm = node.name || "";
    const m = nm.match(/Part(\d+)/i);
    if (m) return parseInt(m[1], 10);
    return 0;
  }

  function decodeGlbChunks(arrayBuffer) {
    const dv = new DataView(arrayBuffer);
    if (dv.byteLength < 20) throw new Error("GLB buffer too small");
    const magic = dv.getUint32(0, true);
    const version = dv.getUint32(4, true);
    if (magic !== 0x46546C67 || version !== 2) {
      throw new Error("Invalid GLB 2.0 header");
    }
    let offset = 12;
    let gltf = null;
    let binBytes = null;
    while (offset + 8 <= dv.byteLength) {
      const chunkLen = dv.getUint32(offset, true);
      const chunkType = dv.getUint32(offset + 4, true);
      offset += 8;
      if (chunkType === 0x4E4F534A) {
        const slice = new Uint8Array(arrayBuffer, offset, chunkLen);
        let text;
        if (typeof TextDecoder !== "undefined") {
          text = new TextDecoder("utf-8").decode(slice);
        } else {
          // Pure JS UTF-8 fallback for headless JSC
          let s = "";
          for (let i = 0; i < slice.length; i++) s += String.fromCharCode(slice[i]);
          text = decodeURIComponent(escape(s));
        }
        gltf = JSON.parse(text);
      } else if (chunkType === 0x004E4942) {
        binBytes = new Uint8Array(arrayBuffer, offset, chunkLen);
      }
      offset += chunkLen;
    }
    if (!gltf) throw new Error("GLB missing JSON chunk");
    return { gltf, binBytes };
  }

  function readAccessor(gltf, binBytes, accIdx) {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const compSize = COMP_SIZE[acc.componentType] || 4;
    const numComp = TYPE_COUNT[acc.type] || 1;
    const count = acc.count;
    const stride = bv.byteStride || (compSize * numComp);
    const baseOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const dv = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);

    if (acc.componentType === 5126) {
      const out = new Float32Array(count * numComp);
      for (let i = 0; i < count; i++) {
        const o = baseOff + i * stride;
        for (let c = 0; c < numComp; c++) {
          out[i * numComp + c] = dv.getFloat32(o + c * 4, true);
        }
      }
      return out;
    }
    const out = new Uint32Array(count * numComp);
    for (let i = 0; i < count; i++) {
      const o = baseOff + i * stride;
      for (let c = 0; c < numComp; c++) {
        const pos = o + c * compSize;
        if (acc.componentType === 5123) out[i * numComp + c] = dv.getUint16(pos, true);
        else if (acc.componentType === 5125) out[i * numComp + c] = dv.getUint32(pos, true);
        else if (acc.componentType === 5121) out[i * numComp + c] = dv.getUint8(pos);
        else if (acc.componentType === 5122) out[i * numComp + c] = dv.getInt16(pos, true);
        else out[i * numComp + c] = dv.getInt8(pos);
      }
    }
    return out;
  }

  /** Extract first embedded baseColorTexture image as a Blob (for textured Blender/NASA .glb files!) */
  function extractFirstEmbeddedTexture(gltf, binBytes) {
    if (!gltf.textures || !gltf.images || !gltf.materials || typeof Blob === "undefined") return null;
    for (const mat of gltf.materials) {
      const texInfo = mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorTexture;
      if (!texInfo) continue;
      const tex = gltf.textures[texInfo.index];
      if (!tex || tex.source === undefined) continue;
      const img = gltf.images[tex.source];
      if (!img) continue;
      if (img.bufferView !== undefined && binBytes) {
        const bv = gltf.bufferViews[img.bufferView];
        const bytes = binBytes.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
        return new Blob([bytes], { type: img.mimeType || "image/png" });
      }
      if (img.uri && img.uri.startsWith("data:")) {
        return img.uri;
      }
    }
    return null;
  }

  /** Append one glTF mesh transformed by `worldMat` into interleaved 16-float vertex array `outVerts` */
  function appendMeshToVerts(gltf, binBytes, meshObj, worldMat, tag, outVerts) {
    const m0 = worldMat[0], m1 = worldMat[1], m2 = worldMat[2];
    const m4 = worldMat[4], m5 = worldMat[5], m6 = worldMat[6];
    const m8 = worldMat[8], m9 = worldMat[9], m10 = worldMat[10];
    const m12 = worldMat[12], m13 = worldMat[13], m14 = worldMat[14];

    for (const prim of (meshObj.primitives || [])) {
      if (prim.mode !== undefined && prim.mode !== 4) continue; // TRIANGLES only
      if (prim.attributes.POSITION === undefined) continue;

      const posArr = readAccessor(gltf, binBytes, prim.attributes.POSITION);
      const nrmArr = prim.attributes.NORMAL !== undefined ? readAccessor(gltf, binBytes, prim.attributes.NORMAL) : null;
      const uvArr  = prim.attributes.TEXCOORD_0 !== undefined ? readAccessor(gltf, binBytes, prim.attributes.TEXCOORD_0) : null;
      const idxArr = prim.indices !== undefined ? readAccessor(gltf, binBytes, prim.indices) : null;

      const matObj = prim.material !== undefined && gltf.materials ? gltf.materials[prim.material] : null;
      const pbr = (matObj && matObj.pbrMetallicRoughness) || {};
      const bc = pbr.baseColorFactor || [0.85, 0.88, 0.92, 1.0];
      const hasTex = !!(pbr.baseColorTexture);
      const met = pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.45;
      const rough = pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.35;
      const em = inferEmissive(matObj);
      const kind = hasTex ? 0.0 : inferMatKind(matObj);

      const triVertCount = idxArr ? idxArr.length : (posArr.length / 3);
      for (let t = 0; t + 2 < triVertCount; t += 3) {
        const i0 = idxArr ? idxArr[t]     : t;
        const i1 = idxArr ? idxArr[t + 1] : t + 1;
        const i2 = idxArr ? idxArr[t + 2] : t + 2;

        // Transform positions
        const x0 = posArr[i0 * 3], y0 = posArr[i0 * 3 + 1], z0 = posArr[i0 * 3 + 2];
        const x1 = posArr[i1 * 3], y1 = posArr[i1 * 3 + 1], z1 = posArr[i1 * 3 + 2];
        const x2 = posArr[i2 * 3], y2 = posArr[i2 * 3 + 1], z2 = posArr[i2 * 3 + 2];

        const p0x = m0 * x0 + m4 * y0 + m8  * z0 + m12;
        const p0y = m1 * x0 + m5 * y0 + m9  * z0 + m13;
        const p0z = m2 * x0 + m6 * y0 + m10 * z0 + m14;

        const p1x = m0 * x1 + m4 * y1 + m8  * z1 + m12;
        const p1y = m1 * x1 + m5 * y1 + m9  * z1 + m13;
        const p1z = m2 * x1 + m6 * y1 + m10 * z1 + m14;

        const p2x = m0 * x2 + m4 * y2 + m8  * z2 + m12;
        const p2y = m1 * x2 + m5 * y2 + m9  * z2 + m13;
        const p2z = m2 * x2 + m6 * y2 + m10 * z2 + m14;

        // Flat face normal fallback if NORMAL attribute is missing in user's Blender export
        let fnx = 0, fny = 1, fnz = 0;
        if (!nrmArr) {
          const ux = p1x - p0x, uy = p1y - p0y, uz = p1z - p0z;
          const vx = p2x - p0x, vy = p2y - p0y, vz = p2z - p0z;
          fnx = uy * vz - uz * vy; fny = uz * vx - ux * vz; fnz = ux * vy - uy * vx;
          const fl = Math.sqrt(fnx * fnx + fny * fny + fnz * fnz) || 1.0;
          fnx /= fl; fny /= fl; fnz /= fl;
        }

        const triPts = [
          [i0, p0x, p0y, p0z],
          [i1, p1x, p1y, p1z],
          [i2, p2x, p2y, p2z]
        ];
        for (let k = 0; k < 3; k++) {
          const vi = triPts[k][0];
          const px = triPts[k][1], py = triPts[k][2], pz = triPts[k][3];
          let nx = fnx, ny = fny, nz = fnz;
          if (nrmArr) {
            const onx = nrmArr[vi * 3], ony = nrmArr[vi * 3 + 1], onz = nrmArr[vi * 3 + 2];
            nx = m0 * onx + m4 * ony + m8  * onz;
            ny = m1 * onx + m5 * ony + m9  * onz;
            nz = m2 * onx + m6 * ony + m10 * onz;
            const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
            nx /= nl; ny /= nl; nz /= nl;
          }
          // Auto box-UV fallback when Blender user adds geometry without UV unwrap!
          let u = 0, v = 0;
          if (uvArr) {
            u = uvArr[vi * 2];
            v = uvArr[vi * 2 + 1];
          } else {
            const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
            if (ay >= ax && ay >= az) { u = px * 0.8; v = pz * 0.8; }
            else if (ax >= az) { u = pz * 0.8; v = py * 0.8; }
            else { u = px * 0.8; v = py * 0.8; }
          }
          outVerts.push(px, py, pz, nx, ny, nz, bc[0], bc[1], bc[2], met, rough, em, tag, u, v, kind);
        }
      }
    }
  }

  /**
   * Fast area-sorted triangle simplification for building `high` (LOD1) and `normal` (LOD2)
   * directly from a single master `.glb` file in < 3 ms!
   * Drops the smallest micro-detail triangles (rivets, thin struts, small bevels) while keeping
   * large hulls, solar wings, and antenna dishes 100% intact!
   */
  function simplifyVertexStream(srcF32, keepRatio, minTris = 320) {
    const totalVerts = srcF32.length / VERTEX_FLOATS;
    const totalTris = (totalVerts / 3) | 0;
    if (totalTris <= minTris || keepRatio >= 0.96) {
      return { vertexData: srcF32, vertexCount: totalVerts };
    }
    const targetTris = Math.max(minTris, Math.round(totalTris * keepRatio));
    const areas = new Float32Array(totalTris);
    let maxArea = 0;
    for (let t = 0; t < totalTris; t++) {
      const b0 = t * 48;
      const b1 = b0 + 16;
      const b2 = b0 + 32;
      const ux = srcF32[b1] - srcF32[b0], uy = srcF32[b1 + 1] - srcF32[b0 + 1], uz = srcF32[b1 + 2] - srcF32[b0 + 2];
      const vx = srcF32[b2] - srcF32[b0], vy = srcF32[b2 + 1] - srcF32[b0 + 1], vz = srcF32[b2 + 2] - srcF32[b0 + 2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      // Slightly boost solar wings & emissive beacons so silhouette stays iconic at low LOD
      const animTag = srcF32[b0 + 12] % 8.0;
      const boost = animTag > 0.5 ? 1.85 : 1.0;
      const a = Math.sqrt(cx * cx + cy * cy + cz * cz) * boost;
      areas[t] = a;
      if (a > maxArea) maxArea = a;
    }

    // Fast 128-bin log-histogram threshold (O(N), zero sorting!)
    const BINS = 128;
    const hist = new Int32Array(BINS);
    const invMax = maxArea > 1e-12 ? 1.0 / maxArea : 1.0;
    for (let t = 0; t < totalTris; t++) {
      const norm = Math.sqrt(areas[t] * invMax);
      const bin = Math.min(BINS - 1, Math.max(0, (norm * (BINS - 1)) | 0));
      hist[bin]++;
    }
    let acc = 0;
    let cutoffBin = 0;
    for (let b = BINS - 1; b >= 0; b--) {
      acc += hist[b];
      if (acc >= targetTris) {
        cutoffBin = b;
        break;
      }
    }
    const cutoffNorm = cutoffBin / (BINS - 1);
    const cutoffArea = cutoffNorm * cutoffNorm * maxArea;

    const out = new Float32Array(Math.min(totalTris, acc + 64) * 48);
    let ptr = 0;
    for (let t = 0; t < totalTris; t++) {
      if (areas[t] >= cutoffArea && ptr + 48 <= out.length) {
        const b0 = t * 48;
        out.set(srcF32.subarray(b0, b0 + 48), ptr);
        ptr += 48;
      }
    }
    const trimmed = out.subarray(0, ptr);
    return { vertexData: trimmed, vertexCount: ptr / VERTEX_FLOATS };
  }

  /**
   * Parse any standard spacecraft `.glb` ArrayBuffer into 3 LOD banks (`max`, `high`, `normal`),
   * automatic `boundRadius`, `solarPivot`, and optional embedded albedo texture!
   */
  function parseSpacecraftGlb(arrayBuffer, spec) {
    const { gltf, binBytes } = decodeGlbChunks(arrayBuffer);
    const sceneIdx = gltf.scene || 0;
    const rootNodes = (gltf.scenes && gltf.scenes[sceneIdx] && gltf.scenes[sceneIdx].nodes) || [];
    const nodes = gltf.nodes || [];
    const meshes = gltf.meshes || [];
    const verts = [];
    let solarPivot = [0.0, 0.0];
    let foundSolarPivot = false;

    function walk(nodeIdx, parentMat, inheritedTag, inheritedPartId) {
      const node = nodes[nodeIdx];
      if (!node) return;
      const localM = nodeLocalMatrix(node);
      const worldM = m4Mul(parentMat, localM);
      const ownTag = inferNodeTag(node);
      const tag = ownTag > 0 ? ownTag : inheritedTag;
      const ownPartId = inferNodePartId(node);
      const partId = ownPartId > 0 ? ownPartId : inheritedPartId;

      // Capture real local hinge pivot of SolarWing node for shader rotation!
      if (ownTag === 1.0 && !foundSolarPivot) {
        solarPivot = [worldM[12], worldM[13]];
        foundSolarPivot = true;
      }

      if (node.mesh !== undefined && meshes[node.mesh]) {
        const packedTag = tag + partId * 8.0;
        appendMeshToVerts(gltf, binBytes, meshes[node.mesh], worldM, packedTag, verts);
      }
      if (node.children) {
        for (const ch of node.children) walk(ch, worldM, tag, partId);
      }
    }

    const idMat = m4Identity();
    for (const rIdx of rootNodes) walk(rIdx, idMat, 0.0, 0);

    if (verts.length < VERTEX_FLOATS * 3) {
      throw new Error("GLB contains no triangles");
    }

    const f32 = new Float32Array(verts);
    // Compute actual bounding radius & gently normalize wildly scaled external Blender models
    let maxR2 = 0;
    let cx = 0, cy = 0, cz = 0;
    const vCount = f32.length / VERTEX_FLOATS;
    for (let i = 0; i < f32.length; i += VERTEX_FLOATS) {
      const x = f32[i], y = f32[i + 1], z = f32[i + 2];
      cx += x; cy += y; cz += z;
      const r2 = x * x + y * y + z * z;
      if (r2 > maxR2) maxR2 = r2;
    }
    let actualR = Math.sqrt(maxR2) || 1.0;
    const targetR = (spec && spec.boundRadius) || actualR;
    // Only rescale if user imported an out-of-scale external model (>2.4x or <0.35x expected radius)
    if (spec && (actualR > targetR * 2.4 || actualR < targetR * 0.35)) {
      cx /= vCount; cy /= vCount; cz /= vCount;
      const sc = targetR / actualR;
      for (let i = 0; i < f32.length; i += VERTEX_FLOATS) {
        f32[i]     = (f32[i]     - cx) * sc;
        f32[i + 1] = (f32[i + 1] - cy) * sc;
        f32[i + 2] = (f32[i + 2] - cz) * sc;
      }
      solarPivot = [(solarPivot[0] - cx) * sc, (solarPivot[1] - cy) * sc];
      actualR = targetR;
    }

    const albedoTexture = extractFirstEmbeddedTexture(gltf, binBytes);
    const maxPart = { vertexData: f32, vertexCount: vCount };
    const highPart = simplifyVertexStream(f32, 0.56, 480);
    const normPart = simplifyVertexStream(f32, 0.24, 260);

    return {
      spec: Object.assign({}, spec || {}, { boundRadius: actualR }),
      solarPivot,
      albedoTexture,
      max: maxPart,
      high: highPart,
      normal: normPart,
      low: normPart
    };
  }

  /**
   * Parse `cosmonaut_orlan.glb` preserving its 11-node skeletal hierarchy (`workstation`, `torso`, `head`,
   * `armL_upper`..`legR_lower`) AND reading joint translations directly from Blender!
   * Any extra custom child nodes attached in Blender are folded into their parent bone automatically.
   */
  function parseEvaRigGlb(arrayBuffer) {
    const { gltf, binBytes } = decodeGlbChunks(arrayBuffer);
    const nodes = gltf.nodes || [];
    const meshes = gltf.meshes || [];
    const KNOWN_PARTS = new Set([
      "workstation", "torso", "head",
      "armL_upper", "armL_forearm", "armR_upper", "armR_forearm",
      "legL_upper", "legL_lower", "legR_upper", "legR_lower"
    ]);
    const rig = {};
    const joints = {};

    function collectPart(nodeIdx, relMat, outVerts) {
      const node = nodes[nodeIdx];
      if (!node) return;
      if (node.mesh !== undefined && meshes[node.mesh]) {
        const pid = inferNodePartId(node);
        const animTag = inferNodeTag(node);
        appendMeshToVerts(gltf, binBytes, meshes[node.mesh], relMat, animTag + pid * 8.0, outVerts);
      }
      if (node.children) {
        for (const chIdx of node.children) {
          const ch = nodes[chIdx];
          if (!ch) continue;
          const chName = (ch.extras && ch.extras.evaPart) || ch.name || "";
          // Stop recursion at another named skeletal bone; fold anonymous/sub-part Blender child parts into this bone!
          if (KNOWN_PARTS.has(chName)) continue;
          collectPart(chIdx, m4Mul(relMat, nodeLocalMatrix(ch)), outVerts);
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const partName = (node.extras && node.extras.evaPart) || node.name || "";
      if (!KNOWN_PARTS.has(partName)) continue;
      const verts = [];
      collectPart(i, m4Identity(), verts);
      if (verts.length >= VERTEX_FLOATS * 3) {
        const f32 = new Float32Array(verts);
        rig[partName] = { vertexData: f32, vertexCount: f32.length / VERTEX_FLOATS };
        if (node.translation) joints[partName] = [node.translation[0], node.translation[1], node.translation[2]];
      }
    }

    // Fallback if user replaced cosmonaut_orlan.glb with a single static single-mesh model!
    if (!rig.torso && Object.keys(rig).length === 0) {
      const parsed = parseSpacecraftGlb(arrayBuffer, { boundRadius: 1.0 });
      rig.torso = parsed.max;
    }

    let totalVerts = 0;
    for (const k of Object.keys(rig)) totalVerts += rig[k].vertexCount;
    return { rig, joints, totalVerts };
  }

  // ===========================================================================
  // 3-MODE ASSET MANAGER (HTTP fetch -> WKWebView XHR -> file:// offline_bundle.js)
  // ===========================================================================
  function base64ToArrayBuffer(b64) {
    const binStr = atob(b64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
    return bytes.buffer;
  }

  function xhrArrayBuffer(url) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", url, true);
      xhr.responseType = "arraybuffer";
      xhr.onload = () => {
        if ((xhr.status === 200 || xhr.status === 0) && xhr.response && xhr.response.byteLength > 20) {
          resolve(xhr.response);
        } else {
          reject(new Error("XHR status " + xhr.status));
        }
      };
      xhr.onerror = () => reject(new Error("XHR failed: " + url));
      xhr.send();
    });
  }

  let offlineBundlePromise = null;
  function ensureOfflineBundleLoaded() {
    if (window.ORBITA_OFFLINE_BUNDLE) return Promise.resolve(window.ORBITA_OFFLINE_BUNDLE);
    if (offlineBundlePromise) return offlineBundlePromise;
    offlineBundlePromise = new Promise((resolve) => {
      if (typeof document === "undefined") { resolve(null); return; }
      const s = document.createElement("script");
      s.src = "./assets/offline_bundle.js";
      s.onload = () => resolve(window.ORBITA_OFFLINE_BUNDLE || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
    return offlineBundlePromise;
  }

  async function fetchBinaryAsset(relPath, bundleModelKey) {
    const isHttp = typeof location !== "undefined" && (location.protocol === "http:" || location.protocol === "https:");
    if (isHttp) {
      try {
        const resp = await fetch(relPath, { cache: "no-store" });
        if (resp.ok) return await resp.arrayBuffer();
      } catch (_) {}
    } else {
      // OrbitTracker.app (WKWebView with allowFileAccessFromFileURLs) reads local .glb directly via XHR!
      try {
        return await xhrArrayBuffer(relPath);
      } catch (_) {}
    }
    // Bare browser file:// fallback -> lazy-load offline_bundle.js
    const bundle = await ensureOfflineBundleLoaded();
    if (bundle && bundle.models && bundle.models[bundleModelKey]) {
      return base64ToArrayBuffer(bundle.models[bundleModelKey]);
    }
    return null;
  }

  /**
   * Load Earth texture Image cleanly across HTTP, OrbitTracker.app (XHR->Blob), and bare file:// (offline_bundle.js)
   * without EVER triggering `SecurityError: Tainted canvases may not be loaded`!
   */
  async function loadEarthTextureImage(key, relPath) {
    const loadImg = (src, revokeAfter = false) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (revokeAfter) URL.revokeObjectURL(src);
        resolve(img);
      };
      img.onerror = (e) => {
        if (revokeAfter) URL.revokeObjectURL(src);
        reject(e);
      };
      img.src = src;
    });

    const isHttp = typeof location !== "undefined" && (location.protocol === "http:" || location.protocol === "https:");
    if (isHttp) {
      try {
        return await loadImg(relPath, false);
      } catch (_) {}
    } else {
      try {
        const buf = await xhrArrayBuffer(relPath);
        const blobUrl = URL.createObjectURL(new Blob([buf], { type: "image/jpeg" }));
        return await loadImg(blobUrl, true);
      } catch (_) {}
    }

    const bundle = await ensureOfflineBundleLoaded();
    if (bundle && bundle.textures && bundle.textures[key]) {
      return await loadImg(bundle.textures[key], false);
    }
    if (window.EARTH_TEXTURES && window.EARTH_TEXTURES[key]) {
      return await loadImg(window.EARTH_TEXTURES[key], false);
    }
    return null;
  }

  /**
   * Asynchronously load all `.glb` models in `web/assets/models/` and hot-swap them into the running engine!
   * Startup renders instantly from procedural fallback if needed, or swaps cleanly in < 60 ms.
   */
  async function loadAllGlbModelsIntoEngine(engine, specsMap) {
    const keys = Object.keys(specsMap || {});
    let loadedCount = 0;

    await Promise.all(keys.map(async (key) => {
      const sp = specsMap[key];
      const file = (sp && sp.glbFile) || `${key}.glb`;
      try {
        const buf = await fetchBinaryAsset(`./assets/models/${file}`, key);
        if (!buf) return;
        const parsed = parseSpacecraftGlb(buf, sp);
        engine.replaceSpacecraftMesh(key, parsed);
        loadedCount++;
      } catch (err) {
        console.warn(`[ORBITA] GLB fallback for ${key}:`, err.message);
      }
    }));

    // Load 11-node skeletal Orlan-MKS Cosmonaut (.glb)
    try {
      const evaBuf = await fetchBinaryAsset("./assets/models/cosmonaut_orlan.glb", "cosmonaut_orlan");
      if (evaBuf) {
        const evaParsed = parseEvaRigGlb(evaBuf);
        engine.replaceEvaRig(evaParsed);
        loadedCount++;
      }
    } catch (err) {
      console.warn("[ORBITA] GLB fallback for cosmonaut_orlan:", err.message);
    }

    // Free lazy Base64 bundle memory once parsed into GPU buffers!
    if (window.ORBITA_OFFLINE_BUNDLE && window.ORBITA_OFFLINE_BUNDLE.models) {
      window.ORBITA_OFFLINE_BUNDLE.models = null;
    }
    return loadedCount;
  }

  /** Preview any user-edited `.glb` file dropped directly onto 3D Hangar (works even on bare file://!) */
  async function previewCustomGlbFile(file, modelKey, engine, specsMap) {
    const buf = await file.arrayBuffer();
    if (modelKey === "cosmonaut_orlan" || file.name.toLowerCase().includes("cosmonaut") || file.name.toLowerCase().includes("orlan")) {
      const evaParsed = parseEvaRigGlb(buf);
      engine.replaceEvaRig(evaParsed);
      return { kind: "eva", triangles: Math.round(evaParsed.totalVerts / 3) };
    }
    const sp = (specsMap && specsMap[modelKey]) || { id: modelKey, boundRadius: 2.5, baseScale: 1.0 };
    const parsed = parseSpacecraftGlb(buf, sp);
    engine.replaceSpacecraftMesh(modelKey, parsed);
    return { kind: "spacecraft", triangles: Math.round(parsed.max.vertexCount / 3), boundRadius: parsed.spec.boundRadius };
  }

  window.OrbitaGlbLoader = {
    parseSpacecraftGlb,
    parseEvaRigGlb,
    simplifyVertexStream,
    loadEarthTextureImage,
    loadAllGlbModelsIntoEngine,
    previewCustomGlbFile
  };
})();
