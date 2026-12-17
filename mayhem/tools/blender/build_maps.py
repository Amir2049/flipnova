"""
Build the per-mode maps from src/game/maps/<id>.json with the arena's own clay pieces (build_arena.py):
islands and islets with their grass lip, plank bridges, the ring when a map has one, and the static set
(pines, rocks, ring posts) and the ring are cloned by the game from arena.glb. No background: every map reuses the sky, mountains and
clouds of arena.glb.

  blender -b --factory-startup -P tools/blender/build_maps.py -- <models_out>/maps <blend_out> [id,id,...]

Outputs <models_out>/maps/<id>.glb. Lower face budgets than the main arena (FACE_SCALE) keep the single-file build small.
"""
import bpy, sys, os, json, math, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, clay_lib, build_arena as BA
importlib.reload(clay_lib); importlib.reload(BA)
from clay_lib import reset_scene, bake_vertex_ao, export_glb

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp/maps"
BLEND = argv[1] if len(argv) > 1 else OUT
ONLY = set(argv[2].split(",")) if len(argv) > 2 and argv[2] else None
SRC = os.path.join(BA.ROOT, "src", "game", "maps")
BA.FACE_SCALE = 0.32


def on_bridge_fn(L):
    """(game x, game z) on or right next to any bridge deck: the grass lip leaves a gap there"""
    segs = []
    for br in L["bridges"]:
        (x0, z0), (x1, z1) = br["from"], br["to"]
        dx, dz = x1 - x0, z1 - z0
        n = math.hypot(dx, dz)
        segs.append((x0, z0, dx / n, dz / n, n, br["hw"]))

    def f(x, z):
        for x0, z0, ux, uz, n, hw in segs:
            px, pz = x - x0, z - z0
            t = px * ux + pz * uz
            if -0.4 < t < n + 0.4 and abs(-px * uz + pz * ux) < hw + 0.15:
                return True
        return False
    return f


def build(mid, L):
    reset_scene()
    BA.LAYOUT = L
    BA.RND.seed(hash(mid) % 10000)
    sc = bpy.context.scene
    # pines, rocks, ring posts and the ring itself are cloned at runtime from arena.glb (same meshes, no extra bytes)
    on_bridge = on_bridge_fn(L)
    lands, lips = [], []
    if L.get("island"):
        lands.append(BA.island(L["island"]))
        lips.append(BA.grass_lip(L["island"], skip=lambda x, gz: on_bridge(x, gz)))
    for k, it in enumerate(L["islets"]):
        gx, gz = it["c"]
        lands.append(BA.island(it, f"islet{k}", gx, -gz))
        lips.append(BA.grass_lip(it, f"islet_lip{k}", gx, -gz, skip=lambda x, y_, gz0=gz: on_bridge(x, gz0 + y_)))
    pieces = []
    for br in L["bridges"]:
        pieces += BA.bridge(br)
    bake_vertex_ao(lands + lips + pieces, rays=12, dist=0.6, strength=0.7)
    for isl in lands:
        BA.strata_colors(isl)
    os.makedirs(OUT, exist_ok=True)
    export_glb(os.path.join(OUT, f"{mid}.glb"), objects=[o for o in sc.collection.objects])
    print(f"[maps] {mid}: {len(lands)} lands, {len(L['bridges'])} bridges, ring {bool(L.get('ring'))}", flush=True)


for path in sorted(glob.glob(os.path.join(SRC, "*.json"))):
    mid = os.path.splitext(os.path.basename(path))[0]
    if ONLY and mid not in ONLY:
        continue
    build(mid, json.load(open(path)))
