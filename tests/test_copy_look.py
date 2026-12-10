import os, sys
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "harix", "tools", "look"))
import copy_look as cl  # noqa: E402


def test_mkl_carries_mean_and_covariance():
    rng = np.random.default_rng(0)
    src = rng.normal([0.3, 0.4, 0.2], [0.05, 0.08, 0.03], (20000, 3))
    ref = rng.multivariate_normal([0.45, 0.55, 0.3], [[0.004, 0.002, 0], [0.002, 0.006, 0.001], [0, 0.001, 0.002]], 20000)
    out = cl.apply_affine(cl.mkl(src, ref), src)
    assert np.allclose(out.mean(0), ref.mean(0), atol=2e-3)
    assert np.allclose(np.cov(out.T), np.cov(ref.T), atol=3e-4)


def test_identity_transfer_gives_identity_strip():
    rng = np.random.default_rng(1)
    x = rng.random((5000, 3))
    t = cl.mkl(x, x)
    lut = cl.build_lut(t, t, np.zeros((cl.SIZE,) * 3))
    probe = rng.random((200, 3))
    assert np.allclose(cl.apply_lut(lut, probe), probe, atol=1e-6)


def test_strip_layout_matches_engine():
    # engine: x = blue * N + red, y = band * N + green
    n = cl.SIZE
    axis = np.linspace(0, 1, n)
    lut = np.stack(np.meshgrid(axis, axis, axis, indexing="ij"), -1)
    strip = cl.lut_to_strip(lut)
    assert strip.shape == (n * cl.BANDS, n * n, 3)
    r, g, b, band = 5, 20, 30, 2
    px = strip[band * n + g, b * n + r]
    assert tuple(px) == tuple(np.round(np.array([axis[r], axis[g], axis[b]]) * 255).astype(int))
    assert np.allclose(cl.strip_to_lut(strip), lut, atol=1 / 255)


def test_grass_and_rest_transforms_are_kept_apart():
    rng = np.random.default_rng(2)
    grass = rng.normal([0.25, 0.45, 0.12], 0.02, (20000, 3))
    rest = rng.normal([0.5, 0.5, 0.55], 0.03, (20000, 3))
    w = cl.grass_weight(grass, rest)
    t_grass = (np.eye(3), np.zeros(3), np.array([0.1, 0.0, 0.0]))   # grass: +red
    t_rest = (np.eye(3), np.zeros(3), np.array([0.0, 0.0, -0.1]))   # rest: -blue
    lut = cl.build_lut(t_grass, t_rest, w)
    g = cl.apply_lut(lut, np.array([[0.25, 0.45, 0.12]]))[0]
    s = cl.apply_lut(lut, np.array([[0.5, 0.5, 0.55]]))[0]
    assert g[0] > 0.33 and abs(g[2] - 0.12) < 0.02
    assert s[2] < 0.47 and abs(s[0] - 0.5) < 0.02


def test_per_channel_keeps_a_red_kit_red():
    rng = np.random.default_rng(3)
    src = rng.normal([0.5, 0.4, 0.4], [0.2, 0.15, 0.15], (20000, 3))
    ref = rng.normal([0.45, 0.42, 0.41], [0.18, 0.16, 0.16], (20000, 3))
    red = np.array([[0.8, 0.1, 0.1]])
    out = cl.apply_affine(cl.per_channel(src, ref), red)[0]
    assert out[0] > 0.6 and out[1] < 0.2 and out[2] < 0.2


def test_engine_grade_matches_measured_flat_table():
    # engine probe: a table of 0.25/0.5/0.75 everywhere recorded 12/54/131
    n = cl.SIZE
    lut = np.empty((n, n, n, 3))
    lut[...] = [0.25, 0.5, 0.75]
    out = cl.engine_grade(lut, np.array([[0.3, 0.6, 0.2]]))[0] * 255
    assert np.allclose(out, [12, 54, 131], atol=3)  # 8-bit table + x264


def test_compose_applies_before_then_after():
    n = cl.SIZE
    axis = np.linspace(0, 1, n)
    ident = np.stack(np.meshgrid(axis, axis, axis, indexing="ij"), -1)
    half = ident * 0.5
    plus = np.clip(ident + [0.1, 0, 0], 0, 1)
    both = cl.compose(plus, half)
    probe = np.array([[0.8, 0.6, 0.4]])
    assert np.allclose(cl.apply_lut(both, probe)[0], [0.5, 0.3, 0.2], atol=1e-6)


def test_grass_transfer_leaves_red_and_cream_alone():
    n = cl.SIZE
    w = np.ones((n, n, n))  # even if every colour looked like grass
    t_grass = (np.eye(3), np.zeros(3), np.array([0.0, 0.2, 0.0]))
    t_rest = (np.eye(3), np.zeros(3), np.zeros(3))
    lut = cl.build_lut(t_grass, t_rest, w)
    red, cream, turf = cl.apply_lut(lut, np.array([[0.8, 0.15, 0.15], [0.9, 0.85, 0.7], [0.25, 0.5, 0.15]]))
    assert abs(red[1] - 0.15) < 0.02 and abs(cream[1] - 0.85) < 0.03
    assert turf[1] > 0.65


def test_grass_transfer_does_not_reach_pale_line_colours():
    rng = np.random.default_rng(4)
    grass = rng.normal([0.23, 0.47, 0.13], 0.03, (30000, 3))
    # as in real frames: a few line pixels land in the turf mask, and nothing else is near them
    grass = np.vstack([grass, rng.normal([0.55, 0.78, 0.45], 0.01, (60, 3))])
    rest = rng.normal([0.6, 0.15, 0.15], 0.04, (30000, 3))
    w = cl.grass_weight(grass, rest)
    tilt = (np.array([[1.5, -0.6, 0], [0, 1, 0], [0.4, -0.9, 1.2]]), grass.mean(0), np.array([0.46, 0.55, 0.31]))
    lut = cl.build_lut(tilt, (np.eye(3), np.zeros(3), np.zeros(3)), w)
    pale = np.array([[0.55, 0.78, 0.45]])  # a distant white line mixed with turf: green, but far from the turf cloud
    assert np.allclose(cl.apply_lut(lut, pale)[0], pale[0], atol=0.03)
    assert cl.apply_lut(lut, grass.mean(0)[None])[0][0] > 0.4  # turf itself still moves


def test_strip_rows_are_4_byte_aligned():
    # GL_UNPACK_ALIGNMENT is 4 in the engine; an unaligned RGB row skews the table
    strip = cl.lut_to_strip(np.zeros((cl.SIZE,) * 3 + (3,)))
    assert (strip.shape[1] * 3) % 4 == 0
