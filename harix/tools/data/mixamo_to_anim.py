#!/usr/bin/env python3
"""Turn a Mixamo (or any FBX/BVH) clip into a gameplay-football .anim, keeping a template anim's metadata.

  BLENDER=<blender> python3 harix/tools/data/mixamo_to_anim.py <clip.fbx> <start_s> <end_s> <template.anim> <out.anim>

The motion goes through tools/cmu_retarget.py (the same 14-bone retarget AFC's mocap uses), at the engine's
100 frames a second. Axes: the retarget is y-up / +z forward (Godot); the engine is z-up, so a quaternion
(x, y, z, w) becomes (x, -z, y, w) and a position (x, y, z) becomes (x, -z, y) - the inverse of what
scripts/view/engine_player_view.gd does to the engine's joints. Bones the retarget does not make (hands,
extension, hip, chest, head) and the trailing metadata (ball direction, type, power) come from the template.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "tools"))
import cmu_retarget as rt  # noqa: E402

STEP = 4   # a keyframe every 4 engine frames (40 ms)
# The engine's shoulders count from its T-pose rig (arms out); the retarget's from arms down. Measured once
# from the two standing poses (engine 000_idlelevel1 vs Mixamo "offensive idle"): engine = ours * C.
SHOULDER_C = {"left_shoulder": (-0.0682, 0.7634, -0.0352, 0.6413),
              "right_shoulder": (0.0233, -0.7472, 0.1707, 0.6419)}


def qmul(a, b):
    x1, y1, z1, w1 = a
    x2, y2, z2, w2 = b
    return (w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
            w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2, w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2)


def main(clip, start, end, template, out):
    rt.FPS = 100.0
    m = rt.retarget(clip, float(start), float(end))
    n = m["frames"]
    keys = list(range(0, n, STEP)) + ([n - 1] if (n - 1) % STEP else [])
    lines = {}
    root = m["root"]
    lines["player"] = "player," + ",".join("%d,%.6f,%.6f,%.6f" % (f, root[f][0], -root[f][2], root[f][1]) for f in keys)
    for bone, qs in m["rot"].items():
        eq = [(q[0], -q[2], q[1], q[3]) for q in qs]
        if bone in SHOULDER_C:
            eq = [qmul(q, SHOULDER_C[bone]) for q in eq]
        lines[bone] = bone + "," + ",".join("%d,%.6f,%.6f,%.6f,%.6f" % ((f,) + tuple(eq[f])) for f in keys)
    tpl = Path(template).read_text().split("\n")
    body, meta = [], []
    for ln in tpl:
        name = ln.split(",")[0]
        if "," in ln and name.replace("_", "").isalpha():
            body.append(lines.get(name, ln))
        else:
            meta.append(ln)
    Path(out).write_text("\n".join(body + meta))
    print("wrote", out, n, "frames")


if __name__ == "__main__":
    main(*sys.argv[1:6])
