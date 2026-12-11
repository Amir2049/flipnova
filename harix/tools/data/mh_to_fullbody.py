"""Turn the CC0 MakeHuman player (assets/player.glb) into an engine body: fullbody_harix.ase + .weights + .object.

    python3 mh_to_fullbody.py assets/player.glb <engine data dir> [--hair Hair_short]

The engine draws every outfield player from one skinned mesh (media/objects/players/<body>.object, chosen
with the config key player_body). The stock GF body is about 450 vertices; this one is about 17 000, with a
real head, hands and boots.

What has to line up:
- axes: glTF is y-up with the face toward +z; the engine is z-up with the face toward -y, so
  (x, y, z) -> (x, -z, y), a proper rotation;
- the bind pose: the engine binds the mesh to player.object posed by media/animations/base.anim.util (arms
  45 degrees down, legs a little apart). The glTF was bound to the old GF skeleton in nearly the same pose,
  so each joint only needs a small rigid correction: move the joint onto the engine's, and turn the bone
  (joint -> child) onto the engine's bone. Vertices move by their own skin weights (linear blend skinning),
  so the mesh follows the corrected bones without tearing;
- the joints: the glTF has 14, the engine 20 body joints (jointorder.cpp). Same names where they overlap;
  the pelvis rides "hip", and three glTF bones are split by position: the spine between middle and chest,
  the neck bone between neck and head, the forearm between elbow and hand;
- the kit: the engine swaps each team's kit into any material whose texture is kit_template.png, painted
  in its own layout (shirt front, shirt back, shorts). The kit surface's UVs are taken from the stock
  body's kit surface by closest point (both meshes are in the same bind pose), face by face within one
  stock part, so a triangle never straddles the front/back seam. Cloth is one sheet, and the engine culls
  back faces, so the kit also gets its inside as a reversed copy (seen through hems and the waist gap);
- the skin: any material whose texture is skin.jpg gets the player's skin tone (flat 16 x 16 swatches);
- skin weights ride the .weights sidecar (skinweights.hpp), up to four per vertex, keyed by position.
"""
import argparse
import json
import math
import os
import re
import struct

import numpy as np
from scipy.spatial import cKDTree

BODY_JOINTS = ["body", "hip", "left_thigh", "left_knee", "left_ankle", "right_thigh", "right_knee",
               "right_ankle", "middle", "chest", "neck", "head", "left_clavicle", "left_shoulder",
               "left_elbow", "left_hand", "right_clavicle", "right_shoulder", "right_elbow", "right_hand"]
JID = {n: i for i, n in enumerate(BODY_JOINTS)}
# the glTF bone each engine joint's correction is measured on: (joint, child it points at)
BONES = {"left_thigh": "left_knee", "left_knee": "left_ankle", "right_thigh": "right_knee",
         "right_knee": "right_ankle", "left_shoulder": "left_elbow", "right_shoulder": "right_elbow",
         "left_elbow": "left_hand", "right_elbow": "right_hand"}
GLTF_TO_ENGINE = {"body": "hip", "middle": "middle", "neck": "neck"}   # the rest keep their names
MAX_INFLUENCES = 4
HEADER = "# gfweights 1"
TEX = "media/objects/players/textures/"


# --- reading ----------------------------------------------------------------------------------------------

def read_glb(path):
    data = open(path, "rb").read()
    n = struct.unpack("<I", data[12:16])[0]
    gltf = json.loads(data[20:20 + n])
    return gltf, data[20 + n + 8:]


def accessor(gltf, blob, i):
    a = gltf["accessors"][i]
    v = gltf["bufferViews"][a["bufferView"]]
    comp = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a["componentType"]]
    width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = v.get("byteStride", 0)
    item = np.dtype(comp).itemsize * width
    if stride and stride != item:
        raw = np.frombuffer(blob, np.uint8, stride * (a["count"] - 1) + item, off)
        rows = np.lib.stride_tricks.as_strided(raw, (a["count"], item), (stride, 1))
        out = np.frombuffer(rows.copy().tobytes(), comp).reshape(a["count"], width)
    else:
        out = np.frombuffer(blob, comp, a["count"] * width, off).reshape(a["count"], width)
    if a.get("normalized"):
        out = out.astype(np.float32) / np.iinfo(comp).max
    return out.astype(np.float64) if comp == np.float32 or a.get("normalized") else out


def to_engine(p):
    """glTF (x, y, z), y up, face +z  ->  engine (x, -z, y), z up, face -y"""
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def read_player(path, hair):
    """-> joints {name: engine-axes bind position}, parts [(material, P, N, UV, J (names), W, F)]"""
    gltf, blob = read_glb(path)
    skin = gltf["skins"][0]
    names = [gltf["nodes"][j]["name"] for j in skin["joints"]]
    ibm = accessor(gltf, blob, skin["inverseBindMatrices"]).reshape(-1, 4, 4)
    joints = {n: to_engine(np.linalg.inv(m.T)[:3, 3]) for n, m in zip(names, ibm)}
    mats = [m.get("name") for m in gltf["materials"]]
    wanted = {"Body", hair}
    parts = []
    for node in gltf["nodes"]:
        if node.get("name") not in wanted or "mesh" not in node:
            continue
        for prim in gltf["meshes"][node["mesh"]]["primitives"]:
            at = prim["attributes"]
            P = to_engine(accessor(gltf, blob, at["POSITION"]))
            N = to_engine(accessor(gltf, blob, at["NORMAL"]))
            UV = accessor(gltf, blob, at["TEXCOORD_0"]) if "TEXCOORD_0" in at else np.zeros((len(P), 2))
            C = accessor(gltf, blob, at["COLOR_0"])[:, :3] if "COLOR_0" in at else np.ones((len(P), 3))
            J = accessor(gltf, blob, at["JOINTS_0"]).astype(int)
            W = accessor(gltf, blob, at["WEIGHTS_0"])
            F = accessor(gltf, blob, prim["indices"]).reshape(-1, 3).astype(int)
            parts.append(dict(material=mats[prim.get("material", 0)], P=P, N=N, UV=UV, C=C,
                              J=np.vectorize(lambda k: names[k])(J), W=W, F=F))
    return joints, parts


def engine_bind(object_path, anim_path):
    """{joint: (world position, world rotation quaternion xyzw)} of player.object posed by base.anim.util"""
    rot = {}
    for line in open(anim_path):
        f = line.strip().split(",")
        if len(f) >= 6 and f[1] == "0":
            try:
                rot[f[0]] = np.array([float(v) for v in f[2:6]])
            except ValueError:
                pass
    nodes, stack = [], []
    for tok in re.finditer(r"<node>|</node>|<name>(.*?)</name>|<position>(.*?)</position>", open(object_path).read()):
        g = tok.group(0)
        if g == "<node>":
            nodes.append({"parent": stack[-1] if stack else None})
            stack.append(len(nodes) - 1)
        elif g == "</node>":
            stack.pop()
        elif tok.group(1) is not None and stack and "name" not in nodes[stack[-1]]:
            nodes[stack[-1]]["name"] = tok.group(1)
        elif tok.group(2) is not None and stack and "off" not in nodes[stack[-1]]:
            nodes[stack[-1]]["off"] = np.array([float(v) for v in tok.group(2).split(",")])
    out = {}
    for n in nodes:
        q = rot.get(n["name"], np.array([0, 0, 0, 1.0]))
        q = q / np.linalg.norm(q)
        if n["parent"] is None:
            n["wp"], n["wq"] = n["off"], q
        else:
            p = nodes[n["parent"]]
            n["wp"], n["wq"] = p["wp"] + qrot(p["wq"], n["off"]), qmul(p["wq"], q)
        out[n["name"]] = (n["wp"], n["wq"])
    return out


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])


def qrot(q, v):
    u, w = np.asarray(q[:3]), q[3]
    return v + 2 * np.cross(u, np.cross(u, v) + w * v)


def turn(a, b):
    """3x3 rotation taking direction a onto direction b, the shortest way"""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(a @ b)
    if np.linalg.norm(v) < 1e-9:
        return np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


# --- the bind pose ----------------------------------------------------------------------------------------

def wrist(parts, joints, side):
    """the glTF has no hand bone: its wrist is the far end of what the forearm bone carries"""
    e = joints[f"{side}_elbow"]
    pts = np.vstack([p["P"][(p["J"] == f"{side}_elbow").any(1) & (p["W"].max(1) > 0.95)
                         & ((p["J"][:, 0] == f"{side}_elbow"))] for p in parts])
    d = pts - e
    axis = np.linalg.svd(d - d.mean(0))[2][0]
    if axis @ d.mean(0) < 0:
        axis = -axis
    return e + axis * np.percentile(d @ axis, 80)


def corrections(gl, en):
    """{glTF joint: (R, from, to)}: x -> R (x - from) + to puts that joint's piece where the engine binds it"""
    out = {}
    for name, at in gl.items():
        if name == "player":
            continue
        tgt = en[GLTF_TO_ENGINE.get(name, name)][0]
        R = np.eye(3)
        if name in BONES and BONES[name] in gl:
            R = turn(gl[BONES[name]] - at, en[BONES[name]][0] - tgt)
        out[name] = (R, at, tgt)
    return out


def repose(P, J, W, corr, normals=False):
    out = np.zeros_like(P)
    for k in range(J.shape[1]):
        for name in np.unique(J[:, k]):
            m = (J[:, k] == name) & (W[:, k] > 0)
            if not m.any() or name not in corr:
                continue
            R, a, b = corr[name]
            moved = P[m] @ R.T if normals else (P[m] - a) @ R.T + b
            out[m] += W[m, k, None] * moved
    if normals:
        out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
    return out


# the build: MakeHuman's default man next to PES 2017's players, both read the same way (mean silhouettes in
# metres through the fitted broadcast camera, tools/look and harix/tools/look/copy_camera.py), was narrow at the
# shoulders, wide and baggy at the waist and hips, and thin in the shins. Each region is scaled across (not
# up) about its own axis: the torso about the body's centre line, a leg about the line thigh-knee-ankle, the
# head about its joint. Per vertex the scales blend by the skin weights, so neighbours that ride different
# bones move together and no seam opens.
TORSO_SCALE = ((0.80, 1.0), (1.45, 1.0))   # (height m, across); 1.0 everywhere: the build is now made at the
ARM_SCALE = 1.0                             # source (tools/make_mh_player.py), these stay for fine trims
THIGH_SCALE = 1.0
SHIN_SCALE = 1.0
HEAD_SCALE = 1.0


def _axis_point(z, pts):
    """the point at height z on the polyline pts (top to bottom)"""
    zs = np.array([q[2] for q in pts])[::-1]
    xs = np.array([q[0] for q in pts])[::-1]
    ys = np.array([q[1] for q in pts])[::-1]
    return np.interp(z, zs, xs), np.interp(z, zs, ys)


def shape(P, J, W, en):
    """P in the engine bind pose -> P with the build above"""
    def across(Q, ax, ay, s):
        out = Q.copy()
        out[:, 0] = ax + (Q[:, 0] - ax) * s
        out[:, 1] = ay + (Q[:, 1] - ay) * s
        return out
    tz = [z for z, _ in TORSO_SCALE]
    torso_line = [en["neck"][0], en["chest"][0], en["middle"][0], en["hip"][0]]
    moved = {}
    def target(name):
        if name in moved:
            return moved[name]
        if name in ("body", "middle"):
            ax, ay = _axis_point(P[:, 2], torso_line)
            out = across(P, ax, ay, np.interp(P[:, 2], tz, [v for _, v in TORSO_SCALE]))
        elif name.endswith(("_thigh", "_knee")):
            side = name.split("_")[0]
            line = [en[f"{side}_thigh"][0], en[f"{side}_knee"][0], en[f"{side}_ankle"][0]]
            ax, ay = _axis_point(P[:, 2], line)
            out = across(P, ax, ay, THIGH_SCALE if name.endswith("_thigh") else SHIN_SCALE)
        elif name.endswith(("_shoulder", "_elbow")):
            ax, ay = _axis_point(P[:, 2], torso_line)
            out = P.copy()
            out[:, 0] = ax + (P[:, 0] - ax) * ARM_SCALE
        elif name == "neck":
            c = en["head"][0]
            out = c + (P - c) * HEAD_SCALE
            low = smooth01((P[:, 2] - en["neck"][0][2]) / 0.08)[:, None]   # the neck itself stays put
            out = P + (out - P) * low
        else:
            out = P
        moved[name] = out
        return out
    out = np.zeros_like(P)
    tot = np.zeros(len(P))
    for k in range(J.shape[1]):
        for name in np.unique(J[:, k]):
            m = (J[:, k] == name) & (W[:, k] > 0)
            if m.any():
                out[m] += W[m, k, None] * target(name)[m]
                tot[m] += W[m, k]
    keep = tot < 1e-6
    out[~keep] /= tot[~keep, None]
    out[keep] = P[keep]
    return out


def smooth01(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def engine_weights(P, J, W, en):
    """-> list per vertex of [(engine joint ID, weight)], at most MAX_INFLUENCES, summing to 1"""
    zc, zh = en["chest"][0][2], en["head"][0][2]
    out = []
    for p, js, ws in zip(P, J, W):
        acc = {}
        for name, w in zip(js, ws):
            if w <= 0:
                continue
            name = GLTF_TO_ENGINE.get(name, name)
            if name == "middle":
                t = smooth01((p[2] - (zc - 0.10)) / 0.20)
                split = (("middle", 1 - t), ("chest", t))
            elif name == "neck":
                t = smooth01((p[2] - (zh - 0.05)) / 0.10)
                split = (("neck", 1 - t), ("head", t))
            elif name.endswith("_elbow"):
                side = name.split("_")[0]
                e, h = en[name][0], en[f"{side}_hand"][0]
                axis = (h - e) / np.linalg.norm(h - e)
                t = smooth01(((p - e) @ axis - (np.linalg.norm(h - e) - 0.03)) / 0.06)
                split = ((name, 1 - t), (f"{side}_hand", t))
            else:
                split = ((name, 1.0),)
            for n, s in split:
                if s > 1e-4:
                    acc[JID[n]] = acc.get(JID[n], 0.0) + w * s
        kept = sorted(acc.items(), key=lambda t: (-t[1], t[0]))[:MAX_INFLUENCES]
        tot = sum(w for _, w in kept)
        out.append([(j, w / tot) for j, w in kept])
    return out


# --- kit UVs from the stock body ---------------------------------------------------------------------------

def read_ase_parts(path, material_name):
    """[(P, UV, faces)] for every GEOMOBJECT whose material is `material_name`"""
    text = open(path).read()
    mats = re.findall(r'\*MATERIAL (\d+) \{\s*\*MATERIAL_NAME "(.*?)"', text)
    ref = {int(i): n for i, n in mats}
    out = []
    for block in text.split("*GEOMOBJECT {")[1:]:
        m = re.search(r"\*MATERIAL_REF (\d+)", block)
        if not m or ref.get(int(m.group(1))) != material_name:
            continue
        P = np.array([[float(v) for v in g.groups()] for g in
                      re.finditer(r"\*MESH_VERTEX\s+\d+\s+(\S+)\s+(\S+)\s+(\S+)", block)])
        F = np.array([[int(v) for v in g.groups()] for g in
                      re.finditer(r"\*MESH_FACE\s+\d+:\s+A:\s+(\d+)\s+B:\s+(\d+)\s+C:\s+(\d+)", block)])
        T = np.array([[float(v) for v in g.groups()] for g in
                      re.finditer(r"\*MESH_TVERT\s+\d+\s+(\S+)\s+(\S+)", block)])
        TF = np.array([[int(v) for v in g.groups()] for g in
                       re.finditer(r"\*MESH_TFACE\s+\d+\s+(\d+)\s+(\d+)\s+(\d+)", block)])
        out.append((P, F, T, TF))
    return out


def closest_on_triangles(q, A, B, C):
    """closest points on triangles (A, B, C) (each (n, 3)) to points q (n, 3) -> barycentric (n, 3)"""
    ab, ac, ap = B - A, C - A, q - A
    d00, d01, d11 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1)
    d20, d21 = (ap * ab).sum(1), (ap * ac).sum(1)
    den = np.maximum(d00 * d11 - d01 * d01, 1e-12)
    v = (d11 * d20 - d01 * d21) / den
    w = (d00 * d21 - d01 * d20) / den
    bc = np.c_[1 - v - w, v, w]
    bc = np.clip(bc, 0, None)
    return bc / bc.sum(1, keepdims=True)


def transfer_kit_uvs(P, F, stock):
    """per-face-corner UVs (len(F), 3, 2) for the kit triangles F over vertices P.

    Each new triangle takes the stock triangle nearest its centre; its three corners are then mapped through
    the stock part (one GEOMOBJECT, one UV island set) that triangle belongs to, so corners of one triangle
    never land in two islands of the kit image."""
    tris, part_of = [], []
    for k, (SP, SF, ST, STF) in enumerate(stock):
        for f, tf in zip(SF, STF):
            tris.append((SP[f], ST[tf][:, :2]))
            part_of.append(k)
    centres = np.array([t[0].mean(0) for t in tris])
    part_of = np.array(part_of)
    tree = cKDTree(centres)
    _, near = tree.query(P[F].mean(1))
    out = np.zeros((len(F), 3, 2))
    for k in range(len(stock)):
        sel = np.nonzero(part_of[near] == k)[0]
        if not len(sel):
            continue
        idx = np.nonzero(part_of == k)[0]
        ktree = cKDTree(centres[idx])
        q = P[F[sel]].reshape(-1, 3)
        _, cand = ktree.query(q, k=min(8, len(idx)))
        cand = np.atleast_2d(cand)
        best_uv, best_d = np.zeros((len(q), 2)), np.full(len(q), np.inf)
        for c in range(cand.shape[1]):
            T = [tris[idx[i]] for i in cand[:, c]]
            A = np.array([t[0][0] for t in T]); B = np.array([t[0][1] for t in T]); C = np.array([t[0][2] for t in T])
            bc = closest_on_triangles(q, A, B, C)
            pt = bc[:, :1] * A + bc[:, 1:2] * B + bc[:, 2:] * C
            d = np.linalg.norm(pt - q, axis=1)
            uvA = np.array([t[1][0] for t in T]); uvB = np.array([t[1][1] for t in T]); uvC = np.array([t[1][2] for t in T])
            uv = bc[:, :1] * uvA + bc[:, 1:2] * uvB + bc[:, 2:] * uvC
            better = d < best_d
            best_d[better], best_uv[better] = d[better], uv[better]
        out[sel] = best_uv.reshape(-1, 3, 2)
    return out


# --- writing ----------------------------------------------------------------------------------------------

MATERIAL = ('\t*MATERIAL %(i)d {\n\t\t*MATERIAL_NAME "%(name)s"\n\t\t*MATERIAL_CLASS "Standard"\n'
            "\t\t*MATERIAL_AMBIENT 0.588\t0.588\t0.588\n\t\t*MATERIAL_DIFFUSE 0.588\t0.588\t0.588\n"
            "\t\t*MATERIAL_SPECULAR 0.900\t0.900\t0.900\n\t\t*MATERIAL_SHINE %(shine).3f\n"
            "\t\t*MATERIAL_SHADING Blinn\n\t\t*MATERIAL_SHINESTRENGTH 0.0\n\t\t*MATERIAL_SELFILLUM 0.0\n"
            '\t\t*MAP_DIFFUSE {\n\t\t\t*MAP_NAME "%(name)s"\n\t\t\t*MAP_CLASS "Bitmap"\n'
            '\t\t\t*BITMAP "%(tex)s"\n\t\t\t*MAP_TYPE Screen\n\t\t}\n\t}\n')


def fmt(v):
    return "%.6f" % v


def write_geom(out, name, ref, P, N, corners_uv, F):
    """one GEOMOBJECT; UVs are per face corner (TFACE indices into its own list)"""
    out.write('*GEOMOBJECT {\n\t*NODE_NAME "%s"\n\t*NODE_TM {\n\t\t*NODE_NAME "%s"\n' % (name, name))
    out.write("\t\t*INHERIT_POS 0 0 0\n\t\t*INHERIT_ROT 0 0 0\n\t\t*INHERIT_SCL 0 0 0\n")
    out.write("\t\t*TM_ROW0 1.0\t0.0\t0.0\n\t\t*TM_ROW1 0.0\t1.0\t0.0\n\t\t*TM_ROW2 0.0\t0.0\t1.0\n")
    out.write("\t\t*TM_ROW3 0.0\t0.0\t0.0\n\t}\n\t*MESH {\n\t\t*TIMEVALUE 0\n")
    out.write("\t\t*MESH_NUMVERTEX %d\n\t\t*MESH_NUMFACES %d\n\t\t*MESH_VERTEX_LIST {\n" % (len(P), len(F)))
    for i, p in enumerate(P):
        out.write("\t\t\t*MESH_VERTEX %d\t%s\t%s\t%s\n" % (i, fmt(p[0]), fmt(p[1]), fmt(p[2])))
    out.write("\t\t}\n\t\t*MESH_FACE_LIST {\n")
    for i, (a, b, c) in enumerate(F):
        out.write("\t\t\t*MESH_FACE %d: A: %d B: %d C: %d AB: 1 BC: 1 CA: 1 *MESH_SMOOTHING 1 *MESH_MTLID 0\n"
                  % (i, a, b, c))
    uv = corners_uv.reshape(-1, 2)
    out.write("\t\t}\n\t\t*MESH_NUMTVERTEX %d\n\t\t*MESH_TVERTLIST {\n" % len(uv))
    for i, (u, v) in enumerate(uv):
        out.write("\t\t\t*MESH_TVERT %d\t%.6f\t%.6f\t0.000000\n" % (i, u, v))
    out.write("\t\t}\n\t\t*MESH_NUMTVFACES %d\n\t\t*MESH_TFACELIST {\n" % len(F))
    for i in range(len(F)):
        out.write("\t\t\t*MESH_TFACE %d\t%d\t%d\t%d\n" % (i, 3 * i, 3 * i + 1, 3 * i + 2))
    out.write("\t\t}\n\t\t*MESH_NORMALS {\n")
    for i, (a, b, c) in enumerate(F):
        fn = np.cross(P[b] - P[a], P[c] - P[a])
        fn /= max(np.linalg.norm(fn), 1e-12)
        out.write("\t\t\t*MESH_FACENORMAL %d\t%s\t%s\t%s\n" % (i, fmt(fn[0]), fmt(fn[1]), fmt(fn[2])))
        for v in (a, b, c):
            out.write("\t\t\t\t*MESH_VERTEXNORMAL %d\t%s\t%s\t%s\n" % (v, fmt(N[v][0]), fmt(N[v][1]), fmt(N[v][2])))
    out.write("\t\t}\n\t}\n\t*PROP_MOTIONBLUR 0\n\t*PROP_CASTSHADOW 1\n\t*PROP_RECVSHADOW 1\n")
    out.write("\t*MATERIAL_REF %d\n}\n" % ref)


# surfaces: glTF material -> (engine material name, texture, shine)
SURFACES = {"kit": ("kit", TEX + "kit_template.png", 0.10), "skin": ("skin", TEX + "skin.jpg", 0.20),
            "shoe": ("shoe", TEX + "harix_boot.png", 0.30), "sole": ("sole", TEX + "harix_sole.png", 0.10),
            "eyes": ("eyes", TEX + "harix_eye.png", 0.60), "hair": ("hair", TEX + "harix_hair.png", 0.05)}


# cloth is a single sheet: the engine culls back faces, so its inside is drawn as a second, reversed copy
DOUBLE_SIDED = {"kit"}


def write_textures(tex_dir):
    """the small textures this body brings: flat boot and sole colours, an eye ramp (u = brightness), hair"""
    import cv2
    os.makedirs(tex_dir, exist_ok=True)
    cv2.imwrite(os.path.join(tex_dir, "harix_boot.png"), np.full((16, 16, 3), (28, 26, 24), np.uint8))
    cv2.imwrite(os.path.join(tex_dir, "harix_sole.png"), np.full((16, 16, 3), (215, 215, 210), np.uint8))
    ramp = np.linspace(20, 245, 64).astype(np.uint8)
    cv2.imwrite(os.path.join(tex_dir, "harix_eye.png"), np.repeat(np.repeat(ramp[None, :, None], 4, 0), 3, 2))
    cv2.imwrite(os.path.join(tex_dir, "harix_hair.png"), np.full((16, 16, 3), (22, 26, 34), np.uint8))


def convert(glb, data_dir, name="fullbody_harix", hair="Hair_short"):
    players = os.path.join(data_dir, "media", "objects", "players")
    en = engine_bind(os.path.join(players, "player.object"),
                     os.path.join(data_dir, "media", "animations", "base.anim.util"))
    gl, parts = read_player(glb, hair)
    for side in ("left", "right"):
        gl[f"{side}_hand"] = wrist(parts, gl, side)
    corr = corrections(gl, en)
    stock_kit = read_ase_parts(os.path.join(players, "models", "fullbody.ase"), "kit")

    surfaces = {}
    for p in parts:
        P = repose(p["P"], p["J"], p["W"], corr)
        P = shape(P, p["J"], p["W"], en)
        N = repose(p["N"], p["J"], p["W"], corr, normals=True)
        surf = p["material"]
        if surf == "kit":
            uv = transfer_kit_uvs(P, p["F"], stock_kit)
        elif surf == "eyes":
            lum = p["C"] @ np.array([0.3, 0.59, 0.11])
            uv = np.stack([np.clip(lum, 0.01, 0.99), np.full(len(P), 0.5)], 1)[p["F"]]
        else:
            uv = np.stack([p["UV"][:, 0], 1 - p["UV"][:, 1]], 1)[p["F"]]
        W = engine_weights(P, p["J"], p["W"], en)
        surfaces.setdefault(surf, []).append((P, N, uv, p["F"], W))
        if surf in DOUBLE_SIDED:   # the inside of the cloth: seen through the hems and the gap at the waist
            surfaces[surf].append((P, -N, uv[:, ::-1], p["F"][:, ::-1], W))

    models = os.path.join(players, "models")
    ase_path = os.path.join(models, name + ".ase")
    order = [s for s in SURFACES if s in surfaces]
    with open(ase_path, "w") as out:
        out.write("*3DSMAX_ASCIIEXPORT 200\n*COMMENT \"%s: CC0 MakeHuman body, tools/mh_to_fullbody.py\"\n" % name)
        out.write('*SCENE {\n\t*SCENE_FILENAME "%s.max"\n\t*SCENE_FIRSTFRAME 0\n\t*SCENE_LASTFRAME 100\n'
                  "\t*SCENE_FRAMESPEED 30\n\t*SCENE_TICKSPERFRAME 160\n}\n" % name)
        out.write("*MATERIAL_LIST {\n\t*MATERIAL_COUNT %d\n" % len(order))
        for i, s in enumerate(order):
            mname, tex, shine = SURFACES[s]
            out.write(MATERIAL % dict(i=i, name=mname, tex=tex, shine=shine))
        out.write("}\n")
        n = 0
        for i, s in enumerate(order):
            for k, (P, N, uv, F, _) in enumerate(surfaces[s]):
                write_geom(out, f"{name}_{s}_{k}", i, P, N, uv, F)
                n += len(P)
    lines, seen = [HEADER], set()
    for s in order:
        for P, _, _, _, W in surfaces[s]:
            for p, w in zip(P, W):
                key = tuple(fmt(c) for c in p)
                if key in seen:
                    continue
                seen.add(key)
                lines.append(" ".join(key) + " " + " ".join("%d:%.6f" % jw for jw in w))
    open(os.path.join(models, name + ".weights"), "w").write("\n".join(lines) + "\n")
    open(os.path.join(players, name + ".object"), "w").write(
        "<object>\n\n\t<geometry>\n\t\t<filename>models/%s.ase</filename>\n\t\t<name>fullbody</name>\n"
        "\t\t<position>0, 0, 0</position>\n\t\t<rotation>0, 0, 0, 0</rotation>\n\t</geometry>\n\n</object>\n" % name)
    write_textures(os.path.join(players, "textures"))
    return dict(vertices=n, weights=len(lines) - 1, joints={k: v[2].round(3).tolist() for k, v in corr.items()})


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("glb")
    ap.add_argument("data_dir", help="the engine's data directory (holds media/)")
    ap.add_argument("--name", default="fullbody_harix")
    ap.add_argument("--hair", default="Hair_short")
    a = ap.parse_args()
    print(json.dumps(convert(a.glb, a.data_dir, a.name, a.hair), indent=1))


if __name__ == "__main__":
    main()
