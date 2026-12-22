"""
Shrink a character glb without touching its shape: normals to 16-bit, colours and skin weights to 8-bit (KHR_mesh_quantization,
which three.js reads natively). Positions stay 32-bit because the clay shader reads them in metres.
  python3 -I tools/blender/pack_glb.py in.glb out.glb
"""
import sys, json, struct
import numpy as np

src, dst = sys.argv[1:3]
raw = open(src, "rb").read()
n = struct.unpack("<I", raw[12:16])[0]
g = json.loads(raw[20:20 + n]); blob = raw[20 + n + 8:]
DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def read(i):
    a = g["accessors"][i]; v = g["bufferViews"][a["bufferView"]]; k = NC[a["type"]]; t = np.dtype(DT[a["componentType"]])
    assert "byteStride" not in v or v["byteStride"] == k * t.itemsize, "interleaved"
    return np.frombuffer(blob, t, a["count"] * k, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k)


use = {}
for m in g["meshes"]:
    for p in m["primitives"]:
        for nm, i in p["attributes"].items():
            use[i] = nm
out, views = bytearray(), []
for i, a in enumerate(g["accessors"]):
    d, nm, stride = read(i), use.get(i), None
    f = d.astype(np.float64) / (np.iinfo(d.dtype).max if a.get("normalized") else 1)
    if nm == "NORMAL":
        d = np.zeros((len(f), 4), np.int16); d[:, :3] = np.round(f * 32767); stride = 8
        a.update(componentType=5122, normalized=True)
    elif nm == "COLOR_0":
        d = np.round(np.clip(f, 0, 1) * 255).astype(np.uint8); a.update(componentType=5121, normalized=True)
    elif nm == "WEIGHTS_0":
        w = np.floor(f / f.sum(1, keepdims=True) * 255); w[np.arange(len(w)), f.argmax(1)] += 255 - w.sum(1)      # still sums to one
        d = w.astype(np.uint8); a.update(componentType=5121, normalized=True)
    for k in ("min", "max"):
        if nm != "POSITION" and nm:
            a.pop(k, None)
    out += b"\0" * (-len(out) % 4)
    v = dict(buffer=0, byteOffset=len(out), byteLength=d.nbytes)
    if nm:
        v["target"] = 34962
        if stride:
            v["byteStride"] = stride
    out += d.tobytes(); a["bufferView"] = len(views); a.pop("byteOffset", None); views.append(v)
out += b"\0" * (-len(out) % 4)
g["bufferViews"], g["buffers"] = views, [dict(byteLength=len(out))]
for k in ("extensionsUsed", "extensionsRequired"):
    g[k] = sorted(set(g.get(k, [])) | {"KHR_mesh_quantization"})
j = json.dumps(g, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4)
open(dst, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(out), 0x004E4942) + out)
print(f"[pack] {dst}: {len(raw) / 1e6:.2f} -> {(28 + len(j) + len(out)) / 1e6:.2f} MB")
