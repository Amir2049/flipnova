import os

from mizan import __main__ as cli


def test_cache_key_changes_with_code(tmp_path, monkeypatch):
    f = tmp_path / "a.txt"
    f.write_text("x")
    k1 = cli._key([str(f)])
    monkeypatch.setattr(cli, "CODE_VERSION", "different")
    assert cli._key([str(f)]) != k1


def test_cached_reuses(tmp_path):
    f = tmp_path / "a.txt"
    f.write_text("x")
    calls = []

    def compute():
        calls.append(1)
        return {"metrics": {"x": 1.0}, "dist": {}}

    a = cli.cached(str(tmp_path / "c"), [str(f)], compute)
    b = cli.cached(str(tmp_path / "c"), [str(f)], compute)
    assert a == b and len(calls) == 1


def test_cache_key_changes_with_grade(tmp_path):
    from mizan import metrics
    f = tmp_path / "a.txt"
    f.write_text("x")
    k1 = cli._key([str(f)])
    try:
        metrics.set_grade("radar")
        assert metrics.SMOOTH == 13 and metrics.HIACC_MS2 == 1.25
        assert cli._key([str(f)]) != k1
    finally:
        metrics.set_grade("tracking")
    assert cli._key([str(f)]) == k1
