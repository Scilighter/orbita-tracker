#!/usr/bin/env python3
"""
ORBITA — Export 3D Spacecraft Models (.glb) & Earth Textures (.jpg)
Zero external dependencies (uses Python 3 stdlib + macOS JavaScriptCore `jsc` or `node`).

Outputs:
  web/assets/models/<id>.glb          (11 spacecraft + cosmonaut_orlan.glb = 12 editable glTF 2.0 files)
  web/assets/models/manifest.json     (registry of models, bounds & metadata)
  web/assets/textures/earth_day_8k.jpg
  web/assets/textures/earth_maps_4k.jpg
  web/assets/textures/earth_night_8k.jpg
"""
import base64
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
WEB_DIR = os.path.join(PROJECT_ROOT, "web")
MODELS_DIR = os.path.join(WEB_DIR, "assets", "models")
TEXTURES_DIR = os.path.join(WEB_DIR, "assets", "textures")

KIND_NAMES = {
    0: "Aerospace",
    1: "SolarCell",
    2: "MLI_Foil",
    3: "WhippleHull",
    4: "Radiator",
    5: "PhasedArray",
    6: "CarbonCFRP",
    7: "IssSAW",
    8: "GlassWindow",
}

TAG_NODE_NAMES = {
    0: "Hull",
    1: "SolarWing",
    2: "IonPlume",
    3: "NavBeacons",
}

# Known hinge pivots (x, y, z) for solar wings so Blender Origin sits on the true rotary axis!
SOLAR_PIVOTS = {
    "iss": (0.52, 0.27, 0.0),
    "tiangong": (0.76, 0.0, 0.0),
}


def find_js_runner():
    jsc = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc"
    if os.path.exists(jsc):
        return [jsc, "-e"]
    node = shutil.which("node")
    if node:
        return [node, "-e"]
    raise RuntimeError("Neither macOS JavaScriptCore (jsc) nor node was found.")


def extract_earth_textures():
    """Decode embedded data:image/jpeg Base64 textures from earth_textures.js into standard .jpg files."""
    src_path = os.path.join(WEB_DIR, "assets", "earth_textures.js")
    if not os.path.exists(src_path):
        print("  [skip] earth_textures.js not found (already extracted?)")
        return
    os.makedirs(TEXTURES_DIR, exist_ok=True)
    with open(src_path, "r", encoding="utf-8") as f:
        txt = f.read()

    mapping = {
        "day": "earth_day_8k.jpg",
        "maps": "earth_maps_4k.jpg",
        "night": "earth_night_8k.jpg",
    }
    for key, out_name in mapping.items():
        m = re.search(rf'\b{key}\s*:\s*"data:image/[^;]+;base64,([^"]+)"', txt)
        if not m:
            raise RuntimeError(f"Could not extract texture '{key}' from earth_textures.js")
        raw = base64.b64decode(m.group(1))
        out_path = os.path.join(TEXTURES_DIR, out_name)
        with open(out_path, "wb") as out_f:
            out_f.write(raw)
        print(f"  [TEX] {out_name:20s} -> {len(raw)/1024/1024:.2f} MB")


def dump_procedural_meshes_to_raw_dir(tmp_dir):
    """Run spacecraft_models.js in JSC/Node and dump binary Float32 vertex streams + JSON index."""
    os.makedirs(tmp_dir, exist_ok=True)
    runner = find_js_runner()
    is_node = "node" in os.path.basename(runner[0])
    if is_node:
        js = f"""
        const fs = require('fs');
        global.window = global;
        require('{WEB_DIR}/data/spacecraft_specs.js');
        require('{WEB_DIR}/js/spacecraft_models.js');
        const meshes = window.SpacecraftLibrary.buildAllMeshes();
        const meta = {{ models: {{}}, evaParts: {{}}, evaJoints: window.SpacecraftLibrary.EVA_RIG_JOINTS }};
        for (const k of Object.keys(window.SpacecraftLibrary.MODEL_SPECS)) {{
          const vd = meshes[k].max.vertexData;
          fs.writeFileSync('{tmp_dir}/' + k + '.f32', Buffer.from(vd.buffer, vd.byteOffset, vd.byteLength));
          meta.models[k] = {{
            vertexCount: meshes[k].max.vertexCount,
            boundRadius: meshes[k].spec.boundRadius,
            baseScale: meshes[k].spec.baseScale,
            glbFile: meshes[k].spec.glbFile || (k + '.glb')
          }};
        }}
        for (const pk of Object.keys(meshes._eva_rig)) {{
          const vd = meshes._eva_rig[pk].vertexData;
          fs.writeFileSync('{tmp_dir}/eva_' + pk + '.f32', Buffer.from(vd.buffer, vd.byteOffset, vd.byteLength));
          meta.evaParts[pk] = {{ vertexCount: meshes._eva_rig[pk].vertexCount }};
        }}
        fs.writeFileSync('{tmp_dir}/dump_meta.json', JSON.stringify(meta));
        """
        subprocess.run(runner + [js], check=True)
    else:
        # JavaScriptCore doesn't have binary fs.writeFileSync; base64-encode Float32Array chunks cleanly to stdout!
        js = f"""
        var window = globalThis;
        load("{WEB_DIR}/data/spacecraft_specs.js");
        load("{WEB_DIR}/js/spacecraft_models.js");
        var meshes = window.SpacecraftLibrary.buildAllMeshes();
        var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        function toB64(f32) {{
          var bytes = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength);
          var out = [];
          var len = bytes.length;
          for (var i = 0; i < len; i += 3) {{
            var b0 = bytes[i];
            var b1 = i + 1 < len ? bytes[i + 1] : 0;
            var b2 = i + 2 < len ? bytes[i + 2] : 0;
            var trip = (b0 << 16) | (b1 << 8) | b2;
            out.push(
              B64[(trip >> 18) & 63],
              B64[(trip >> 12) & 63],
              i + 1 < len ? B64[(trip >> 6) & 63] : "=",
              i + 2 < len ? B64[trip & 63] : "="
            );
          }}
          return out.join("");
        }}
        var meta = {{ models: {{}}, evaParts: {{}}, evaJoints: window.SpacecraftLibrary.EVA_RIG_JOINTS }};
        var keys = Object.keys(window.SpacecraftLibrary.MODEL_SPECS);
        for (var ki = 0; ki < keys.length; ki++) {{
          var k = keys[ki];
          var m = meshes[k];
          meta.models[k] = {{
            vertexCount: m.max.vertexCount,
            boundRadius: m.spec.boundRadius,
            baseScale: m.spec.baseScale,
            glbFile: m.spec.glbFile || (k + ".glb")
          }};
          print("CHUNK:" + k + ":" + toB64(m.max.vertexData));
        }}
        var pkeys = Object.keys(meshes._eva_rig);
        for (var pi = 0; pi < pkeys.length; pi++) {{
          var pk = pkeys[pi];
          meta.evaParts[pk] = {{ vertexCount: meshes._eva_rig[pk].vertexCount }};
          print("CHUNK:eva_" + pk + ":" + toB64(meshes._eva_rig[pk].vertexData));
        }}
        print("META:" + JSON.stringify(meta));
        """
        res = subprocess.run(runner + [js], check=True, capture_output=True, text=True)
        meta = None
        for line in res.stdout.splitlines():
            if line.startswith("CHUNK:"):
                _, name, b64 = line.split(":", 2)
                with open(os.path.join(tmp_dir, name + ".f32"), "wb") as bf:
                    bf.write(base64.b64decode(b64))
            elif line.startswith("META:"):
                meta = json.loads(line[5:])
        if not meta:
            raise RuntimeError("Failed to capture META from JSC")
        with open(os.path.join(tmp_dir, "dump_meta.json"), "w", encoding="utf-8") as mf:
            json.dump(meta, mf)


def pad4(buf: bytearray, fill=b"\x00"):
    rem = len(buf) % 4
    if rem:
        buf.extend(fill * (4 - rem))


def build_primitives_from_f32(raw_bytes, pivot=(0.0, 0.0, 0.0), group_by_tag=True):
    """
    Parse 16-float interleaved vertex stream into deduplicated indexed primitives grouped by ((part_id, anim_tag), matSig).
    Packed tag encoding from spacecraft_models.js: packed = anim_tag + part_id * 8.
    Returns dict: (part_id, anim_tag) -> list of { mat_key, positions, normals, uvs, indices, min_p, max_p }
    """
    num_floats = len(raw_bytes) // 4
    floats = struct.unpack(f"<{num_floats}f", raw_bytes)
    num_verts = num_floats // 16
    num_tris = num_verts // 3

    # Group triangles by ((part_id, anim_tag), quantized material signature)
    buckets = {}  # ((part_id, anim_tag), matKey) -> list of triangle vertex tuples
    px0, py0, pz0 = pivot
    for t in range(num_tris):
        base0 = (t * 3) * 16
        r, g, b = floats[base0 + 6], floats[base0 + 7], floats[base0 + 8]
        met, rough, em, tag_f = floats[base0 + 9], floats[base0 + 10], floats[base0 + 11], floats[base0 + 12]
        kind = int(round(floats[base0 + 15]))
        packed = int(round(tag_f))
        part_id = packed // 8
        anim_tag = (packed % 8) if group_by_tag else 0
        if anim_tag > 3:
            anim_tag = 0
        mat_key = (
            round(r, 3), round(g, 3), round(b, 3),
            round(met, 3), round(rough, 3), round(em, 3), kind
        )
        bkey = ((part_id, anim_tag), mat_key)
        lst = buckets.get(bkey)
        if lst is None:
            lst = []
            buckets[bkey] = lst

        # Subtract solar hinge pivot ONLY for SolarWing (anim_tag == 1) so Blender Origin sits on the true hinge!
        ox, oy, oz = (px0, py0, pz0) if (group_by_tag and anim_tag == 1) else (0.0, 0.0, 0.0)
        for k in range(3):
            vb = (t * 3 + k) * 16
            x = floats[vb] - ox
            y = floats[vb + 1] - oy
            z = floats[vb + 2] - oz
            nx, ny, nz = floats[vb + 3], floats[vb + 4], floats[vb + 5]
            nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            nx, ny, nz = nx / nl, ny / nl, nz / nl
            u, v = floats[vb + 13], floats[vb + 14]
            lst.append((x, y, z, nx, ny, nz, u, v))

    # Deduplicate vertices inside each bucket & build indexed geometry
    out_by_group = {}
    for (gkey, mat_key), vlist in buckets.items():
        vmap = {}
        positions = []
        normals = []
        uvs = []
        indices = []
        min_p = [1e9, 1e9, 1e9]
        max_p = [-1e9, -1e9, -1e9]
        for (x, y, z, nx, ny, nz, u, v) in vlist:
            qkey = (round(x, 5), round(y, 5), round(z, 5), round(nx, 4), round(ny, 4), round(nz, 4), round(u, 4), round(v, 4))
            idx = vmap.get(qkey)
            if idx is None:
                idx = len(positions) // 3
                vmap[qkey] = idx
                positions.extend((x, y, z))
                normals.extend((nx, ny, nz))
                uvs.extend((u, v))
                if x < min_p[0]: min_p[0] = x
                if y < min_p[1]: min_p[1] = y
                if z < min_p[2]: min_p[2] = z
                if x > max_p[0]: max_p[0] = x
                if y > max_p[1]: max_p[1] = y
                if z > max_p[2]: max_p[2] = z
            indices.append(idx)

        out_by_group.setdefault(gkey, []).append({
            "mat_key": mat_key,
            "positions": positions,
            "normals": normals,
            "uvs": uvs,
            "indices": indices,
            "min_p": min_p,
            "max_p": max_p,
        })
    return out_by_group


def write_glb_from_nodes(out_path, node_defs, asset_extras=None):
    """
    node_defs: list of {
      "name": str,
      "translation": [x, y, z] or None,
      "scale": [x, y, z] or None,
      "children": [node_idx, ...] or None,
      "primitives": [ { mat_key, positions, normals, uvs, indices, min_p, max_p }, ... ],
      "extras": dict or None
    }
    Writes a 100% spec-compliant Binary glTF 2.0 (.glb) file.
    """
    bin_buf = bytearray()
    buffer_views = []
    accessors = []
    materials = []
    mat_to_idx = {}
    meshes = []
    nodes = []
    root_nodes = []

    def add_bv(data_bytes, target):
        pad4(bin_buf, b"\x00")
        offset = len(bin_buf)
        bin_buf.extend(data_bytes)
        bv = {"buffer": 0, "byteOffset": offset, "byteLength": len(data_bytes)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    def get_material_idx(mat_key):
        if mat_key in mat_to_idx:
            return mat_to_idx[mat_key]
        r, g, b, met, rough, em, kind = mat_key
        idx = len(materials)
        k_label = KIND_NAMES.get(kind, "Aerospace")
        mat_name = f"MAT_{k_label}_{idx:02d}__k{kind}"
        if em > 0.01:
            mat_name += f"_em{int(round(em * 100))}"
        # Keep emissiveFactor within valid [0, 1] glTF 2.0 range while preserving exact intensity in extras!
        em_scale = min(1.0, em)
        mat_obj = {
            "name": mat_name,
            "doubleSided": True,
            "pbrMetallicRoughness": {
                "baseColorFactor": [r, g, b, 0.78 if em > 1.8 else 1.0],
                "metallicFactor": met,
                "roughnessFactor": max(0.05, min(1.0, rough)),
            },
            "extras": {
                "matKind": kind,
                "emissiveIntensity": em,
            },
        }
        if em > 1.8:
            mat_obj["alphaMode"] = "BLEND"
        if em > 0.005:
            mat_obj["emissiveFactor"] = [
                round(min(1.0, r * em_scale), 4),
                round(min(1.0, g * em_scale), 4),
                round(min(1.0, b * em_scale), 4),
            ]
        materials.append(mat_obj)
        mat_to_idx[mat_key] = idx
        return idx

    child_set = set()
    for nd in node_defs:
        for ch in (nd.get("children") or []):
            child_set.add(ch)

    for ni, nd in enumerate(node_defs):
        node_obj = {"name": nd["name"]}
        if nd.get("translation") and any(abs(v) > 1e-6 for v in nd["translation"]):
            node_obj["translation"] = [round(v, 6) for v in nd["translation"]]
        if nd.get("scale") and any(abs(v - 1.0) > 1e-6 for v in nd["scale"]):
            node_obj["scale"] = [round(v, 6) for v in nd["scale"]]
        if nd.get("children"):
            node_obj["children"] = list(nd["children"])
        if nd.get("extras"):
            node_obj["extras"] = nd["extras"]

        prims_in = nd.get("primitives") or []
        if prims_in:
            gltf_prims = []
            for p in prims_in:
                pos_bytes = struct.pack(f"<{len(p['positions'])}f", *p["positions"])
                nrm_bytes = struct.pack(f"<{len(p['normals'])}f", *p["normals"])
                uv_bytes = struct.pack(f"<{len(p['uvs'])}f", *p["uvs"])
                vcount = len(p["positions"]) // 3
                use_u16 = vcount < 65535
                idx_bytes = struct.pack(f"<{len(p['indices'])}{'H' if use_u16 else 'I'}", *p["indices"])

                bv_pos = add_bv(pos_bytes, 34962)
                bv_nrm = add_bv(nrm_bytes, 34962)
                bv_uv = add_bv(uv_bytes, 34962)
                bv_idx = add_bv(idx_bytes, 34963)

                acc_pos = len(accessors)
                accessors.append({
                    "bufferView": bv_pos, "componentType": 5126, "count": vcount, "type": "VEC3",
                    "min": [round(v, 6) for v in p["min_p"]],
                    "max": [round(v, 6) for v in p["max_p"]],
                })
                acc_nrm = len(accessors)
                accessors.append({
                    "bufferView": bv_nrm, "componentType": 5126, "count": vcount, "type": "VEC3",
                })
                acc_uv = len(accessors)
                accessors.append({
                    "bufferView": bv_uv, "componentType": 5126, "count": vcount, "type": "VEC2",
                })
                acc_idx = len(accessors)
                accessors.append({
                    "bufferView": bv_idx, "componentType": 5123 if use_u16 else 5125,
                    "count": len(p["indices"]), "type": "SCALAR",
                })

                gltf_prims.append({
                    "attributes": {"POSITION": acc_pos, "NORMAL": acc_nrm, "TEXCOORD_0": acc_uv},
                    "indices": acc_idx,
                    "material": get_material_idx(p["mat_key"]),
                })

            mesh_idx = len(meshes)
            meshes.append({"name": nd["name"] + "_Mesh", "primitives": gltf_prims})
            node_obj["mesh"] = mesh_idx

        nodes.append(node_obj)
        if ni not in child_set:
            root_nodes.append(ni)

    pad4(bin_buf, b"\x00")

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "ORBITA glTF 2.0 Exporter",
        },
        "scene": 0,
        "scenes": [{"name": "OrbitaScene", "nodes": root_nodes}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_buf)}],
    }
    if asset_extras:
        gltf["asset"]["extras"] = asset_extras

    json_bytes = bytearray(json.dumps(gltf, separators=(",", ":")).encode("utf-8"))
    pad4(json_bytes, b" ")

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    chunk_json = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk_bin = struct.pack("<II", len(bin_buf), 0x004E4942) + bin_buf

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(header)
        f.write(chunk_json)
        f.write(chunk_bin)
    return total_len


def main():
    print("=== ORBITA Asset Exporter (.glb + .jpg) ===")
    extract_earth_textures()

    tmp_dir = os.path.join(PROJECT_ROOT, ".tmp_export_f32")
    try:
        dump_procedural_meshes_to_raw_dir(tmp_dir)
        with open(os.path.join(tmp_dir, "dump_meta.json"), encoding="utf-8") as mf:
            meta = json.load(mf)

        os.makedirs(MODELS_DIR, exist_ok=True)
        manifest = {"version": 1, "models": {}, "eva": "cosmonaut_orlan.glb"}
        total_glb_bytes = 0

        # 1. Export all 16 spacecraft platforms as standalone Blender-ready .glb files with per-part nodes!
        for key, info in meta["models"].items():
            f32_path = os.path.join(tmp_dir, key + ".f32")
            with open(f32_path, "rb") as bf:
                raw = bf.read()
            pivot = SOLAR_PIVOTS.get(key, (0.0, 0.0, 0.0))
            by_group = build_primitives_from_f32(raw, pivot=pivot, group_by_tag=True)
            node_defs = []
            for (part_id, anim_tag) in sorted(by_group.keys()):
                t_name = TAG_NODE_NAMES.get(anim_tag, f"Tag{anim_tag}")
                n_name = f"Part{part_id:02d}_{t_name}" if part_id > 0 else t_name
                nd = {
                    "name": n_name,
                    "primitives": by_group[(part_id, anim_tag)],
                    "extras": {"partTag": anim_tag, "partId": part_id},
                }
                if anim_tag == 1 and any(abs(v) > 1e-6 for v in pivot):
                    nd["translation"] = list(pivot)
                node_defs.append(nd)

            glb_name = info["glbFile"]
            out_glb = os.path.join(MODELS_DIR, glb_name)
            sz = write_glb_from_nodes(out_glb, node_defs, asset_extras={
                "modelId": key,
                "boundRadius": round(info["boundRadius"], 4),
                "baseScale": info["baseScale"],
            })
            total_glb_bytes += sz
            tris = info["vertexCount"] // 3
            manifest["models"][key] = {
                "file": glb_name,
                "triangles": tris,
                "bytes": sz,
                "boundRadius": round(info["boundRadius"], 4),
                "baseScale": info["baseScale"],
            }
            print(f"  [GLB] {glb_name:22s} | {tris:6d} tris | {len(node_defs):2d} nodes | {sz/1024:7.1f} KB")

        # 2. Export 11-part articulated Orlan-MKS Cosmonaut with exact skeletal hierarchy & per-part IDs!
        joints = meta["evaJoints"]
        part_order = list(joints.keys())
        idx_map = {name: i for i, name in enumerate(part_order)}
        children_map = {name: [] for name in part_order}
        for name, jinfo in joints.items():
            parent = jinfo.get("parent")
            if parent and parent in children_map:
                children_map[parent].append(idx_map[name])

        eva_nodes = []
        sub_nodes = []
        eva_tris = 0
        for name in part_order:
            f32_path = os.path.join(tmp_dir, f"eva_{name}.f32")
            with open(f32_path, "rb") as bf:
                raw = bf.read()
            by_group = build_primitives_from_f32(raw, pivot=(0.0, 0.0, 0.0), group_by_tag=False)
            eva_tris += meta["evaParts"][name]["vertexCount"] // 3
            gkeys = sorted(by_group.keys())
            ch_list = list(children_map[name])
            bone_prims = []
            bone_pid = 0
            if len(gkeys) == 1:
                bone_pid = gkeys[0][0]
                bone_prims = by_group[gkeys[0]]
            else:
                for (pid, anim_tag) in gkeys:
                    sub_idx = len(part_order) + len(sub_nodes)
                    ch_list.append(sub_idx)
                    sub_nodes.append({
                        "name": f"{name}_Part{pid:02d}",
                        "primitives": by_group[(pid, anim_tag)],
                        "extras": {"partTag": anim_tag, "partId": pid},
                    })
            nd = {
                "name": name,
                "translation": list(joints[name]["pos"]),
                "children": ch_list if ch_list else None,
                "primitives": bone_prims,
                "extras": {"evaPart": name, "partId": bone_pid},
            }
            if name == "torso":
                nd["scale"] = [0.135, 0.135, 0.135]
            eva_nodes.append(nd)
        eva_nodes.extend(sub_nodes)

        eva_path = os.path.join(MODELS_DIR, "cosmonaut_orlan.glb")
        eva_sz = write_glb_from_nodes(eva_path, eva_nodes, asset_extras={"modelId": "cosmonaut_orlan", "rigParts": 11})
        total_glb_bytes += eva_sz
        manifest["evaInfo"] = {"file": "cosmonaut_orlan.glb", "triangles": eva_tris, "bytes": eva_sz, "parts": len(part_order)}
        print(f"  [GLB] {'cosmonaut_orlan.glb':22s} | {eva_tris:6d} tris | {len(eva_nodes):2d} nodes | {eva_sz/1024:7.1f} KB")

        manifest_path = os.path.join(MODELS_DIR, "manifest.json")
        with open(manifest_path, "w", encoding="utf-8") as mf:
            json.dump(manifest, mf, indent=2, ensure_ascii=False)
        print(f"\nExported {len(meta['models']) + 1} .glb files ({total_glb_bytes/1024/1024:.2f} MB total) + 3 .jpg textures + manifest.json!")
    finally:
        if os.path.exists(tmp_dir):
            shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
