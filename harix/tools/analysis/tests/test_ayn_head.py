import math

import numpy as np

import ayn_check as ac


def _q_z(deg):
    a = math.radians(deg) / 2
    return (0.0, 0.0, math.sin(a), math.cos(a))


def _frames(torsos, head_offsets, axis_turn=0.0):
    """one player per frame; the neck's local forward axis is +y when axis_turn is 90 (the rig's choice)"""
    fr = {}
    for i, (t, off) in enumerate(zip(torsos, head_offsets)):
        fr[i * 40] = (1, {(0, 1): (0.0, 0.0, t, _q_z(t + off - axis_turn))})
    return fr


def test_rotate_matches_axis_angle():
    v = ac.rotate(_q_z(90), np.array([1.0, 0, 0]))
    assert np.allclose(v, [0, 1, 0], atol=1e-9)


def test_neck_axis_found_from_torso():
    torsos = np.linspace(-170, 170, 200)
    fr = _frames(torsos, np.zeros(200), axis_turn=-90.0)     # the rig's forward is local -y
    axis, fit = ac.neck_axis(fr)
    assert np.allclose(axis, [0, -1, 0]) and fit < 1e-6


def test_head_off_torso_share():
    torsos = np.linspace(-170, 170, 100)
    offs = np.r_[np.zeros(80), np.full(20, 70.0)]          # a fifth of the time the head looks 70 deg away
    fr = _frames(torsos, offs)
    axis, _ = ac.neck_axis(fr)
    for ms, (inplay, ps) in fr.items():
        for q, (x, y, t, quat) in ps.items():
            ps[q] = (x, y, t, ac.head_deg(quat, axis))
    share, n = ac.head_off_torso(fr)
    assert n == 100 and abs(share - 0.2) < 1e-9


def test_no_axis_when_nothing_follows_the_torso():
    rng = np.random.default_rng(1)
    fr = _frames(rng.uniform(-180, 180, 300), rng.uniform(-180, 180, 300))
    axis, fit = ac.neck_axis(fr)
    assert axis is None and fit > ac.NECK_FIT_DEG
