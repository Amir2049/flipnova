import math

from mizan import report


def test_z_scores():
    rows = report.table({"x": [10.0, 12.0]}, {"x": [14.0]})
    r = rows[0]
    assert r["metric"] == "x"
    assert abs(r["real_mean"] - 11.0) < 1e-9
    assert abs(r["z"] - (14.0 - 11.0) / math.sqrt(2.0)) < 1e-9


def test_nan_ignored():
    rows = report.table({"x": [10.0, float("nan"), 12.0]}, {"x": [float("nan")]})
    assert abs(rows[0]["real_mean"] - 11.0) < 1e-9
    assert math.isnan(rows[0]["z"])
