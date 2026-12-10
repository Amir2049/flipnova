"""TURING: can a classifier tell game clips from real ones, and if so, by what?"""
import numpy as np

from mizan import model
import turing


def _ou_match(name, seed, seconds=300, speed=1.0, jitter=0.0, keep=0.97):
    """22 outfield-ish players whose velocity is a mean-reverting random walk around a drifting team centre.
    speed scales every velocity (a per-match style), jitter adds heading noise (twitchy turning), keep is how much
    of the last velocity survives each 1/25 s (lower = more abrupt)."""
    rng = np.random.default_rng(seed)
    hz = 25
    n = seconds * hz
    m = model.new_match(name, n, minutes=seconds / 60.0)
    m.ball[:] = 0.0
    centre = np.cumsum(rng.normal(0, 0.02, (n, 2)), 0)
    centre[:, 0] = np.clip(centre[:, 0], -30, 30)
    centre[:, 1] = np.clip(centre[:, 1], -20, 20)
    x = rng.uniform(-15, 15, (22, 2))
    v = np.zeros((22, 2))
    pos = np.zeros((n, 22, 2))
    noise = rng.normal(0, 0.25 * speed, (n, 22, 2))
    turn = rng.normal(0, jitter, (n, 22)) if jitter else None
    for i in range(n):
        v = keep * v + (1 - keep) * (0.3 * (centre[i] - x)) + noise[i]
        if turn is not None:
            c, s_ = np.cos(turn[i]), np.sin(turn[i])
            v = np.stack([c * v[:, 0] - s_ * v[:, 1], s_ * v[:, 0] + c * v[:, 1]], 1)
        sp = np.hypot(v[:, 0], v[:, 1])
        v = v * np.minimum(1.0, 8.0 / np.maximum(sp, 1e-9))[:, None]
        x = x + v / hz
        pos[i] = x
    for t in (0, 1):
        for k in range(11):
            key = f"{t}:{k}"
            m.team[key] = t
            m.pos[key] = pos[:, t * 11 + k].copy()
    m.keepers = set()
    return m


def _windows(prefix, n_matches, seed0, **kw):
    return [(f"{prefix}{i}", turing.window_features(_ou_match(f"{prefix}{i}", seed0 + i, **kw))) for i in range(n_matches)]


def test_window_features_ignore_which_way_the_pitch_faces():
    m = _ou_match("a", 1, seconds=120)
    f = turing.window_features(m)
    assert f.shape[1] == len(turing.FEATURES) and len(f) >= 4
    for p in m.pos:
        m.pos[p] = m.pos[p] * np.array([-1.0, -1.0])
    g = turing.window_features(m)
    np.testing.assert_allclose(f, g, atol=1e-6)


def test_same_kind_of_football_is_indistinguishable():
    a = _windows("a", 6, 100)
    b = _windows("b", 6, 200)
    r = turing.c2st(a, b, seed=0)
    assert r["auc_lo"] < 0.5 + 1e-9 < r["auc_hi"] or r["auc"] < 0.62, r


def test_twitchy_turning_is_caught_and_named():
    a = _windows("a", 6, 100)
    b = _windows("b", 6, 200, jitter=0.12)
    r = turing.c2st(a, b, seed=0)
    assert r["auc"] > 0.9, r
    assert r["importance"][0][0] == "turn_rate", r["importance"][:3]


def test_a_match_is_never_in_training_and_testing_at_once():
    """each match has its own pace, both groups draw paces from the same spread: a classifier allowed to see a
    match in training would learn the paces and score high; split by match it must not."""
    paces = [0.7, 1.4] * 6
    a = [(f"a{i}", turing.window_features(_ou_match(f"a{i}", 300 + i, speed=paces[i]))) for i in range(6)]
    b = [(f"b{i}", turing.window_features(_ou_match(f"b{i}", 400 + i, speed=paces[i + 1]))) for i in range(6)]
    r = turing.c2st(a, b, seed=0)
    assert r["auc"] < 0.7, r
