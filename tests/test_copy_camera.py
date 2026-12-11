import math
import os
import sys

import numpy as np
import pytest

cv2 = pytest.importorskip("cv2")
pytest.importorskip("scipy")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "harix", "tools", "look"))
import copy_camera as cc  # noqa: E402


def draw(cam):
    """a plain green pitch with white markings, seen through cam"""
    img = np.zeros((cc.H, cc.W, 3), np.uint8)
    img[:] = (60, 140, 90)
    uv, ok = cc.project(cam, cc.PITCH)
    for (u, v), o in zip(uv.astype(int), ok):
        if o and 0 <= u < cc.W and 0 <= v < cc.H:
            cv2.circle(img, (int(u), int(v)), 1, (240, 240, 240), -1)
    return img


CAM = cc.aimed(-6.0, -50.0, 18.0, -10.0, 2.0, 26.0)


def test_search_recovers_a_known_camera():
    frame = cc.Frame(cc.line_pixels(draw(CAM)))
    err, cam = cc.search(frame)
    got, want = cc.describe(cam), cc.describe(CAM)
    assert err < 1.5
    for k, tol in (("z", 0.5), ("back", 1.0), ("tilt", 0.5), ("fov", 0.5), ("aim_x", 0.5), ("aim_y", 0.5)):
        assert abs(got[k] - want[k]) < tol, (k, got[k], want[k])


def test_refine_tracks_a_small_move():
    moved = tuple(np.array(CAM) + np.array([1.5, 0, 0, 0.02, 0.01, 0.01]))
    frame = cc.Frame(cc.line_pixels(draw(moved)))
    err, cam = cc.refine(CAM, frame)
    assert err < 1.5
    assert abs(cc.describe(cam)["aim_x"] - cc.describe(moved)["aim_x"]) < 0.5


def test_truth_rows_read_an_engine_camera(tmp_path):
    """an R line written the way the engine writes it (OpenGL view and projection) reads back as the camera"""
    x, y, z, pan, tilt, fov = CAM
    r, u, f = cc.axes(pan, tilt)
    R = np.stack([r, u, -f])
    V = np.eye(4); V[:3, :3] = R; V[:3, 3] = -R @ np.array([x, y, z])
    P = np.zeros((4, 4)); t = 1 / math.tan(fov / 2)
    P[0, 0] = t * cc.H / cc.W; P[1, 1] = t; P[2, 2] = -1.0; P[2, 3] = -0.2; P[3, 2] = -1.0
    line = "R 7 1234 1280 720 " + " ".join(map(str, P.ravel())) + " " + " ".join(map(str, V.ravel())) + "\n"
    p = tmp_path / "track.txt"
    p.write_text(line)
    row = cc.truth_rows(str(p))[0]
    np.testing.assert_allclose(row["cam"], CAM, atol=1e-6)


def test_hud_boxes_are_not_read():
    img = draw(CAM)
    cv2.line(img, (int(cc.W * 0.45), int(cc.H * 0.85)), (int(cc.W * 0.55), int(cc.H * 0.85)), (255, 255, 255), 2)
    pix = cc.line_pixels(img)
    assert not cc.readable(pix[:, 0], pix[:, 1]).__invert__().any()


def test_white_off_the_grass_is_not_read():
    """a white board on a dark stand and a white mat with a red border are not pitch lines; a faint line is"""
    img = np.zeros((cc.H, cc.W, 3), np.uint8)
    img[:] = (60, 140, 90)
    img[80:200] = (40, 40, 50)                                        # the stand
    cv2.line(img, (100, 140), (1100, 140), (250, 250, 250), 2)        # a white board edge on it
    cv2.rectangle(img, (200, 300), (420, 420), (30, 30, 200), -1)     # a red logo mat
    cv2.line(img, (215, 360), (405, 360), (250, 250, 250), 2)         # white text stroke on the mat
    cv2.line(img, (300, 520), (1000, 540), (85, 160, 112), 1)         # a faint one-pixel line, +20 levels
    pix = cc.line_pixels(img)
    assert len(pix) > 400
    assert (np.abs(pix[:, 1] - 530) < 15).all(), np.unique(pix[:, 1].astype(int))
