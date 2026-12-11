"""tools/mpfb_to_mhdata.py: MPFB2's packaging -> the MakeHuman data layout tools/mh_body.py reads"""
import gzip
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import mpfb_to_mhdata as m  # noqa: E402

OBJ = """v 0 0 0
v 1 0 0
v 0 1 0
v 2 2 2
v 3 2 2
v 2 3 2
g body
f 1 2 3
g joint-pelvis
f 4 5 6
"""


def test_cube_vertex_and_mean_ends_name_their_vertices():
    groups = {"joint-pelvis": [3, 4, 5]}
    joints = {}
    assert m.end_joint({"strategy": "CUBE", "cube_name": "joint-pelvis"}, groups, joints) == "joint-pelvis"
    assert m.end_joint({"strategy": "VERTEX", "vertex_index": 7}, groups, joints) == "vertex-7"
    name = m.end_joint({"strategy": "MEAN", "vertex_indices": [9, 2]}, groups, joints)
    assert joints == {"joint-pelvis": [3, 4, 5], "vertex-7": [7], name: [2, 9]}


def test_unknown_strategy_is_refused():
    with pytest.raises(ValueError):
        m.end_joint({"strategy": "SPLINE"}, {}, {})


def test_obj_groups_lists_each_groups_vertices(tmp_path):
    (tmp_path / "base.obj").write_text(OBJ)
    assert m.obj_groups(tmp_path / "base.obj") == {"body": [0, 1, 2], "joint-pelvis": [3, 4, 5]}


def test_convert_writes_the_makehuman_layout(tmp_path):
    src = tmp_path / "mpfb"
    (src / "3dobjs").mkdir(parents=True)
    (src / "3dobjs/base.obj").write_text(OBJ)
    for rel in ("legs/l-lowerleg-muscle-incr", "macrodetails/universal"):
        p = src / "targets" / (rel + ".target.gz")
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(gzip.compress(b"0 0.1 0 0\n"))
    (src / "rigs/standard").mkdir(parents=True)
    rig = {"root": {"parent": "", "head": {"strategy": "CUBE", "cube_name": "joint-pelvis"},
                    "tail": {"strategy": "VERTEX", "vertex_index": 1}}}
    (src / "rigs/standard/rig.default.json").write_text(json.dumps(rig))
    (src / "rigs/standard/weights.default.json").write_text(json.dumps({"weights": {"root": [[0, 1.0]]}}))
    out = tmp_path / "mh"
    r = m.convert(src, out)
    assert r == {"targets": 2, "bones": 1, "joints": 2}
    assert (out / "targets/legs/l-lowerleg-muscle-incr.target").read_text() == "0 0.1 0 0\n"
    assert (out / "targets/armslegs/l-lowerleg-muscle-incr.target").exists()      # MakeHuman 1.x's folder
    skel = json.loads((out / "rigs/default.mhskel").read_text())
    assert skel["bones"]["root"] == {"parent": None, "head": "joint-pelvis", "tail": "vertex-1"}
    assert skel["joints"]["joint-pelvis"] == [3, 4, 5]
    assert json.loads((out / "rigs/default_weights.mhw").read_text()) == {"weights": {"root": [[0, 1.0]]}}
