"""
build_world_props.py: set dressing for the clay worlds (src/game/worlds.js), sculpted from clay lumps.

Outputs:  world_props.glb  (prototypes; the game instances them on each world's rims and in its sea)
          world_props.blend

  frost:  ice_crystal (tilted glassy shards), snow_rock (a boulder with a snow cap)
  dunes:  cactus (column and two arms), mesa (stacked sandstone)
  lava:   basalt (a cluster of columns), magma_rock (a dark rock with glowing drips)
  candy:  gumdrop (a sugared dome), lollipop (a stick and a disc with a cream swirl)

Run:  blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_world_props.py -- public/models assets_src/blender
"""
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, clay_lib, build_arena as BA
importlib.reload(clay_lib); importlib.reload(BA)
from clay_lib import reset_scene, ball, cap, ell, box, export_glb

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp"
BLEND = argv[1] if len(argv) > 1 else OUT

BA.COL.update(dict(
    ice_w="#bfe6f8", ice_w2="#e9f8ff", snowcap="#f6f9fc", greyrock="#8a93a3",
    cactus="#5f9a4a", cactus2="#7fb85a", sandstone="#d99a5c", sandstone2="#b9713f",
    basalt="#3a3236", basalt2="#2a2326", magma="#ff7a1e",
    gum_pink="#f26aa8", gum_mint="#6fd8b8", sugar="#fff6fb", stick="#f7efe3", swirl="#fff3f8", lolly="#ff5a8a",
))
P = BA.prop


def ice_crystal():
    shards = []
    for i, (a, tilt, h, r) in enumerate(((0.0, 0.0, 1.1, 0.16), (2.1, 0.45, 0.8, 0.12), (4.0, 0.38, 0.7, 0.11), (1.0, 0.6, 0.5, 0.09))):
        dx, dy = math.cos(a) * math.sin(tilt), math.sin(a) * math.sin(tilt)
        shards.append(cap((0, 0, 0), (dx * h, dy * h, math.cos(tilt) * h), r))
        shards.append(ball((dx * h, dy * h, math.cos(tilt) * h), r * 0.55))
    base = [ell((0, 0, 0.03), (0.32, 0.32, 0.08))]
    return P("ice_crystal", [("ice_w", shards, dict(kind="gloss", rough=0.25, voxel=0.018, faces=1600, lump=0.3)),
                             ("ice_w2", base, dict(voxel=0.02, faces=500, lump=0.6))], ao_dist=0.2)


def snow_rock():
    rock = [ell((0, 0, 0.28), (0.6, 0.48, 0.36)), ell((0.25, 0.18, 0.18), (0.32, 0.3, 0.24)), ell((-0.3, -0.1, 0.15), (0.28, 0.3, 0.2))]
    snow = [ell((0, 0, 0.56), (0.5, 0.4, 0.12)), ell((0.18, 0.12, 0.5), (0.26, 0.22, 0.1))]
    return P("snow_rock", [("greyrock", rock, dict(voxel=0.025, faces=1500, thumbs=6)), ("snowcap", snow, dict(voxel=0.02, faces=900, lump=0.5))])


def cactus():
    body = [cap((0, 0, 0), (0, 0, 1.15), 0.2), ball((0, 0, 1.15), 0.2),
            cap((0.18, 0, 0.5), (0.42, 0, 0.55), 0.11), cap((0.42, 0, 0.55), (0.44, 0, 0.9), 0.11), ball((0.44, 0, 0.9), 0.11),
            cap((-0.18, 0, 0.72), (-0.38, 0, 0.76), 0.1), cap((-0.38, 0, 0.76), (-0.4, 0, 1.02), 0.1), ball((-0.4, 0, 1.02), 0.1)]
    ribs = [cap((math.cos(a) * 0.19, math.sin(a) * 0.19, 0.08), (math.cos(a) * 0.19, math.sin(a) * 0.19, 1.1), 0.035) for a in [i / 8 * 2 * math.pi for i in range(8)]]
    return P("cactus", [("cactus", body, dict(voxel=0.018, faces=1800, thumbs=4)), ("cactus2", ribs, dict(voxel=0.012, faces=1200, lump=0.4))])


def mesa():
    layers = []
    for k, (z, rx, ry) in enumerate(((0.12, 0.7, 0.55), (0.36, 0.6, 0.48), (0.6, 0.48, 0.4), (0.8, 0.36, 0.3))):
        layers.append(ell((0.04 * k, -0.03 * k, z), (rx, ry, 0.14)))
    top = [ell((0.14, -0.1, 0.94), (0.28, 0.24, 0.08))]
    return P("mesa", [("sandstone", layers, dict(voxel=0.022, faces=1600, thumbs=8)), ("sandstone2", top, dict(voxel=0.02, faces=500))])


def basalt():
    cols = []
    for i, (x, y, h) in enumerate(((0, 0, 1.3), (0.3, 0.1, 0.9), (-0.22, 0.24, 1.05), (0.08, -0.3, 0.7), (-0.3, -0.18, 0.55), (0.36, -0.26, 0.45))):
        cols.append(box((x, y, h / 2), (0.1, 0.1, h / 2), r=0.05, rot=(math.cos(i * 0.25), 0, 0, math.sin(i * 0.25))))
    return P("basalt", [("basalt", cols, dict(voxel=0.016, faces=1800, lump=0.5, thumbs=3))])


def magma_rock():
    rock = [ell((0, 0, 0.3), (0.55, 0.5, 0.34)), ell((0.2, -0.2, 0.18), (0.3, 0.26, 0.2))]
    drips = [ell((0, 0, 0.62), (0.22, 0.2, 0.06))]
    for i in range(5):
        a = i / 5 * 2 * math.pi + 0.3
        drips.append(cap((math.cos(a) * 0.18, math.sin(a) * 0.18, 0.6), (math.cos(a) * 0.48, math.sin(a) * 0.44, 0.22 + 0.06 * (i % 2)), 0.05))
    return P("magma_rock", [("basalt2", rock, dict(voxel=0.022, faces=1400, thumbs=6)), ("magma", drips, dict(kind="gloss", rough=0.3, voxel=0.014, faces=900, lump=0.3))])


def gumdrop():
    dome = [ell((0, 0, 0.22), (0.32, 0.32, 0.26)), ell((0, 0, 0.06), (0.36, 0.36, 0.08))]
    sugar = [ball((math.cos(a) * r, math.sin(a) * r, z), 0.035) for (r, z, n) in ((0.3, 0.16, 11), (0.22, 0.34, 8), (0.1, 0.45, 4)) for a in [i / n * 2 * math.pi + r for i in range(n)]]
    return P("gumdrop", [("gum_pink", dome, dict(kind="gloss", rough=0.35, voxel=0.016, faces=1200, lump=0.4)), ("sugar", sugar, dict(voxel=0.01, faces=900, lump=0.2))])


def lollipop():
    stick = [cap((0, 0, 0), (0, 0, 1.0), 0.045)]
    disc = [ell((0, 0, 1.25), (0.34, 0.09, 0.34))]
    swirl = []
    for i in range(26):   # a cream spiral pressed onto the front face
        t = i / 25; a = t * 3.2 * math.pi; r = 0.05 + t * 0.26
        swirl.append(ball((math.cos(a) * r, -0.085, 1.25 + math.sin(a) * r), 0.035))
    return P("lollipop", [("stick", stick, dict(voxel=0.012, faces=300)), ("lolly", disc, dict(kind="gloss", rough=0.3, voxel=0.016, faces=1200, lump=0.3)),
                          ("swirl", swirl, dict(voxel=0.01, faces=900, lump=0.2))], ao_dist=0.12)


def main():
    reset_scene()
    protos = {}
    for fn in (ice_crystal, snow_rock, cactus, mesa, basalt, magma_rock, gumdrop, lollipop):
        o = fn(); protos[o.name] = o
    for i, (k, o) in enumerate(protos.items()):
        o.location = (i * 2.0, 20, 0); o.name = k
    os.makedirs(OUT, exist_ok=True)
    export_glb(os.path.join(OUT, "world_props.glb"), objects=list(protos.values()))
    os.makedirs(BLEND, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, "world_props.blend"))
    print("[clay] world props:", ", ".join(protos))


if __name__ == "__main__":
    main()
