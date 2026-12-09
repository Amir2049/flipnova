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


def test_rows_have_ci_and_verdict():
    r = report.table({"x": [10.0, 12.0, 11.0]}, {"x": [11.0, 11.5, 10.5]})[0]
    assert r["harix_ci"][0] <= 11.0 <= r["harix_ci"][1]
    assert r["verdict"] == "inside real spread"


def test_compare_flags_moved_metric():
    import numpy as np
    rng = np.random.default_rng(0)
    before = {"reaction_s": list(rng.normal(0.24, 0.02, 12)), "km_per90": list(rng.normal(14.7, 0.3, 12))}
    after = {"reaction_s": list(rng.normal(0.70, 0.04, 12)), "km_per90": list(rng.normal(14.7, 0.3, 12))}
    c = {r["metric"]: r for r in report.compare(before, after)}
    assert c["reaction_s"]["significant"] and not c["km_per90"]["significant"]


def test_render_runs():
    rows = report.table({"x": [1.0, 2.0]}, {"x": [1.5]})
    txt = report.render(rows, {"speed": {"verdict": "different", "harix": 0.5, "floor": 0.2, "ratio": 3.0}},
                        report.compare({"x": [1.0, 1.1]}, {"x": [2.0, 2.1]}))
    assert "| x |" in txt and "speed" in txt


def test_pes_is_the_target_when_given():
    # with PES runs, HARIX is judged against PES (the feel we want), and real football stays as a reference
    r = report.table({"x": [10.0, 12.0]}, {"x": [20.0, 20.5]}, pes={"x": [19.0, 21.0]})[0]
    assert abs(r["pes_mean"] - 20.0) < 1e-9
    assert abs(r["z_pes"] - (20.25 - 20.0) / math.sqrt(2.0)) < 1e-9
    assert r["verdict"] == "inside PES spread"
    assert "PES mean" in report.render([r])
