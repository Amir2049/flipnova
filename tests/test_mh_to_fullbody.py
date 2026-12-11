import os
import sys

import numpy as np
import pytest

pytest.importorskip("scipy")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "harix", "tools", "data"))
import mh_to_fullbody as mf  # noqa: E402


def test_turn_takes_one_direction_onto_another():
    a, b = np.array([1.0, 0, -1]), np.array([0.2, -0.1, -1])
    R = mf.turn(a, b)
    got = R @ (a / np.linalg.norm(a))
    np.testing.assert_allclose(got, b / np.linalg.norm(b), atol=1e-9)
    np.testing.assert_allclose(R @ R.T, np.eye(3), atol=1e-9)


def test_axes_are_a_proper_rotation():
    """glTF -> engine keeps handedness (no mirrored, inside-out mesh)"""
    M = mf.to_engine(np.eye(3))
    assert np.isclose(np.linalg.det(M), 1.0)
    np.testing.assert_allclose(mf.to_engine([0, 1, 0]), [0, 0, 1])      # up stays up
    np.testing.assert_allclose(mf.to_engine([0, 0, 1]), [0, -1, 0])     # the face turns to -y


def test_repose_moves_each_piece_by_its_own_joint():
    corr = {"a": (np.eye(3), np.zeros(3), np.array([0, 0, 1.0])), "b": (mf.turn(np.array([1.0, 0, 0]), np.array([0, 1.0, 0])), np.zeros(3), np.zeros(3))}
    P = np.array([[1.0, 0, 0], [1.0, 0, 0]])
    J = np.array([["a", "a"], ["b", "b"]])
    W = np.array([[1.0, 0], [1.0, 0]])
    out = mf.repose(P, J, W, corr)
    np.testing.assert_allclose(out[0], [1, 0, 1], atol=1e-9)
    np.testing.assert_allclose(out[1], [0, 1, 0], atol=1e-9)


def bind():
    z = lambda v: (np.array(v, float), np.array([0, 0, 0, 1.0]))
    return {"chest": z([0, 0, 1.26]), "head": z([0, 0, 1.64]), "left_elbow": z([0.4, 0, 1.26]),
            "left_hand": z([0.6, 0, 1.06])}


def test_engine_weights_split_the_long_gltf_bones():
    en = bind()
    P = np.array([[0, 0, 1.45], [0, 0, 1.0], [0, 0, 1.75], [0.68, 0, 0.98], [0.0, 0, 0.95]])
    J = np.array([["middle", "x"], ["middle", "x"], ["neck", "x"], ["left_elbow", "x"], ["body", "x"]])
    W = np.array([[1.0, 0], [1.0, 0], [1.0, 0], [1.0, 0], [1.0, 0]])
    got = [dict(w) for w in mf.engine_weights(P, J, W, en)]
    assert got[0] == {mf.JID["chest"]: 1.0}                 # high on the spine: the chest carries it
    assert got[1] == {mf.JID["middle"]: 1.0}                # low on the spine: the middle does
    assert got[2] == {mf.JID["head"]: 1.0}                  # above the head joint: the head
    assert got[3] == {mf.JID["left_hand"]: 1.0}             # past the wrist: the hand
    assert got[4] == {mf.JID["hip"]: 1.0}                   # the glTF pelvis rides the engine's hip
    for w in got:
        assert abs(sum(w.values()) - 1) < 1e-9


def test_kit_uvs_never_mix_two_stock_parts_in_one_triangle():
    """a triangle over the front/back seam takes all three corners from one stock part"""
    front = (np.array([[0, -0.1, 0], [1, -0.1, 0], [0, -0.1, 1.0]]), np.array([[0, 1, 2]]),
             np.array([[0.1, 0.1, 0], [0.4, 0.1, 0], [0.1, 0.4, 0]]), np.array([[0, 1, 2]]))
    back = (np.array([[0, 0.1, 0], [1, 0.1, 0], [0, 0.1, 1.0]]), np.array([[0, 2, 1]]),
            np.array([[0.6, 0.1, 0], [0.9, 0.1, 0], [0.6, 0.4, 0]]), np.array([[0, 2, 1]]))
    P = np.array([[0.2, -0.09, 0.2], [0.3, -0.05, 0.2], [0.2, 0.08, 0.3]])   # two corners in front, one at the back
    uv = mf.transfer_kit_uvs(P, np.array([[0, 1, 2]]), [front, back])
    assert (uv[0, :, 0] < 0.5).all(), uv                    # every corner in the front island


def test_cloth_gets_an_inside():
    """the reversed copy has opposite winding and normals, so exactly one side faces any camera"""
    assert "kit" in mf.DOUBLE_SIDED


ASSET = os.path.join(os.path.dirname(__file__), "..", "assets", "player.glb")
ENGINE_DATA = os.environ.get("HARIX_ENGINE_DATA")


@pytest.mark.skipif(not (ENGINE_DATA and os.path.exists(ASSET)), reason="needs the engine data (HARIX_ENGINE_DATA)")
def test_convert_writes_a_loadable_body(tmp_path):
    import shutil
    data = tmp_path / "data"
    for rel in ("media/objects/players/player.object", "media/objects/players/models/fullbody.ase",
                "media/animations/base.anim.util"):
        (data / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(os.path.join(ENGINE_DATA, rel), data / rel)
    info = mf.convert(ASSET, str(data))
    ase = (data / "media/objects/players/models/fullbody_harix.ase").read_text()
    assert "*SCENE_FILENAME" in ase and "kit_template.png" in ase and "skin.jpg" in ase
    lines = (data / "media/objects/players/models/fullbody_harix.weights").read_text().splitlines()
    assert lines[0] == mf.HEADER and len(lines) - 1 == info["weights"] > 10000
    for line in lines[1:200]:
        infl = [tuple(map(float, t.split(":"))) for t in line.split()[3:]]
        assert 1 <= len(infl) <= mf.MAX_INFLUENCES
        assert abs(sum(w for _, w in infl) - 1) < 1e-4
        assert all(0 <= j < len(mf.BODY_JOINTS) for j, _ in infl)
