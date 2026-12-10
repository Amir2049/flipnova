import os, sys
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "harix", "tools", "pitch"))
import make_pitch_overlay as mpo  # noqa: E402

W, H = 1200, 800  # 10 px per metre both ways, so metres read straight off


def alpha_at(img, x, y):
    a = np.asarray(img)[..., 3]
    col = int(round((x + mpo.FULL_HALF_W) * W / (2 * mpo.FULL_HALF_W)))
    row = int(round((y + mpo.FULL_HALF_H) * H / (2 * mpo.FULL_HALF_H)))
    return int(a[row, col])


def test_lines_where_the_laws_put_them_and_nothing_else():
    img = mpo.draw(W, H, line=0.3)
    on = [(52.5, 10), (-52.5, -10), (20, 34), (0, 20), (9.15, 0), (36.0, 5), (-36.0, -20.16), (47.0, 9.16)]
    off = [(26, 17), (-26, -17), (3, 3), (4.5, -4.5), (56, 0), (44, 25)]
    for x, y in on:
        assert alpha_at(img, x, y) > 150, (x, y)
    for x, y in off:
        assert alpha_at(img, x, y) == 0, (x, y)


def test_lines_are_white_not_lavender():
    img = np.asarray(mpo.draw(W, H))
    rgb = img[..., :3][img[..., 3] > 0]
    assert rgb.min() >= 230 and abs(int(rgb[:, 0].mean()) - int(rgb[:, 2].mean())) < 10


def test_penalty_arc_only_outside_the_area():
    img = mpo.draw(W, H, line=0.3)
    assert alpha_at(img, 52.5 - 11 - 9.15, 0) > 150      # arc apex, outside the area
    assert alpha_at(img, 52.5 - 11 + 9.15 * 0.4, 8.386) == 0  # same circle, inside the area
