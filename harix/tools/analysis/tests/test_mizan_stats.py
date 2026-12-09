import numpy as np

from mizan import stats


def test_bootstrap_ci_covers_mean():
    rng = np.random.default_rng(0)
    v = rng.normal(10.0, 2.0, 40)
    lo, hi = stats.bootstrap_ci(v, seed=1)
    assert lo < v.mean() < hi
    assert hi - lo < 2.0


def test_before_after_detects_shift():
    rng = np.random.default_rng(0)
    r = stats.before_after(rng.normal(0.24, 0.02, 12), rng.normal(0.70, 0.05, 12))
    assert r["p"] < 0.001 and r["diff"] > 0.4 and r["ci"][0] > 0.3


def test_before_after_no_shift():
    rng = np.random.default_rng(1)
    r = stats.before_after(rng.normal(1.0, 0.1, 12), rng.normal(1.0, 0.1, 12))
    assert r["p"] > 0.05


def test_holm():
    adj = stats.holm([0.01, 0.04, 0.03])
    assert np.allclose(adj, [0.03, 0.06, 0.06])


def test_noise_floor_real_like_sim():
    rng = np.random.default_rng(2)
    real = [rng.normal(5, 1, 500) for _ in range(10)]
    same = [rng.normal(5, 1, 500) for _ in range(5)]
    far = [rng.normal(7, 1, 500) for _ in range(5)]
    assert stats.noise_floor(real, same)["verdict"] == "indistinguishable"
    assert stats.noise_floor(real, far)["verdict"] == "different"


def test_verdict_from_z():
    assert stats.closeness(0.5) == "inside real spread"
    assert stats.closeness(-1.7) == "near"
    assert stats.closeness(3.0) == "off"
