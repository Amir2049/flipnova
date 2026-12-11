#!/usr/bin/env python3
"""Lay MPFB2's bundled CC0 data out the way tools/mh_body.py reads MakeHuman's data directory.

    python3 tools/mpfb_to_mhdata.py <mpfb2 checkout>/src/mpfb/data <out dir>

MPFB2 (github.com/makehumancommunity/mpfb2, the Blender successor of MakeHuman) ships the same base mesh and
targets as MakeHuman 1.x, under CC0 (LICENSE.ASSETS.md); only the packaging differs:
- targets are gzipped (.target.gz) -> written out as .target, the arms/ and legs/ modifiers also under
  MakeHuman 1.x's armslegs/;
- the default rig is rig.default.json, each bone end placed by a strategy: CUBE (the centre of one of the
  base mesh's joint-* helper cubes), VERTEX (one vertex) or MEAN (the mean of a few vertices)
  -> default.mhskel, whose bones name joints and whose joints list vertex indices;
- the weights are weights.default.json -> default_weights.mhw ({"weights": {bone: [[vertex, w], ...]}}).
The code of MPFB2 is GPL and is not used; only its CC0 data is read.
"""
import gzip
import json
import shutil
import sys
from pathlib import Path


def obj_groups(path):
    """{group name: sorted vertex indices of its faces}"""
    out, group = {}, ""
    for line in open(path):
        if line.startswith("g "):
            group = line.split()[1]
        elif line.startswith("f "):
            out.setdefault(group, set()).update(int(p.split("/")[0]) - 1 for p in line.split()[1:])
    return {g: sorted(v) for g, v in out.items()}


def end_joint(end, groups, joints):
    """a bone end -> the name of a joint in `joints` (added when new)"""
    s = end["strategy"]
    if s == "CUBE":
        name = end["cube_name"]
        joints.setdefault(name, groups[name])
    elif s == "VERTEX":
        name = f"vertex-{end['vertex_index']}"
        joints.setdefault(name, [end["vertex_index"]])
    elif s == "MEAN":
        idx = sorted(end["vertex_indices"])
        name = "mean-" + "-".join(map(str, idx))
        joints.setdefault(name, idx)
    else:
        raise ValueError(f"unknown bone end strategy {s}")
    return name


def convert(mpfb_data, out):
    mpfb_data, out = Path(mpfb_data), Path(out)
    (out / "3dobjs").mkdir(parents=True, exist_ok=True)
    (out / "rigs").mkdir(parents=True, exist_ok=True)
    shutil.copy(mpfb_data / "3dobjs/base.obj", out / "3dobjs/base.obj")
    n = 0
    for gz in (mpfb_data / "targets").rglob("*.target.gz"):
        dst = out / "targets" / gz.relative_to(mpfb_data / "targets").with_suffix("")
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(gzip.decompress(gz.read_bytes()))
        n += 1
    # MakeHuman 1.x kept the arm and leg modifiers in one folder, armslegs/; MPFB2 splits it in two
    for part in ("arms", "legs"):
        for t in (out / "targets" / part).glob("*.target"):
            (out / "targets/armslegs").mkdir(exist_ok=True)
            shutil.copy(t, out / "targets/armslegs" / t.name)
    groups =obj_groups(mpfb_data / "3dobjs/base.obj")
    rig = json.loads((mpfb_data / "rigs/standard/rig.default.json").read_text())
    joints, bones = {}, {}
    for name, b in rig.items():
        bones[name] = {"parent": b.get("parent") or None, "head": end_joint(b["head"], groups, joints),
                       "tail": end_joint(b["tail"], groups, joints)}
    (out / "rigs/default.mhskel").write_text(json.dumps({"bones": bones, "joints": joints}))
    w = json.loads((mpfb_data / "rigs/standard/weights.default.json").read_text())
    (out / "rigs/default_weights.mhw").write_text(json.dumps({"weights": w["weights"]}))
    return dict(targets=n, bones=len(bones), joints=len(joints))


if __name__ == "__main__":
    print(json.dumps(convert(sys.argv[1], sys.argv[2])))
