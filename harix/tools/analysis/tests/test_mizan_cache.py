import os

from mizan import jobs as cli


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


def _sleepy(args):
    import time
    group, name, secs = args
    time.sleep(secs)
    return group, name, {"metrics": {"x": 1.0}, "dist": {}}, None


def test_a_hung_match_is_killed_and_the_rest_finish():
    import time
    t0 = time.time()
    got = list(cli.run_jobs(_sleepy, [("g", "fast1", 0.1), ("g", "hung", 60), ("g", "fast2", 0.1)], n=2, timeout=3))
    assert time.time() - t0 < 20
    ok = {name for _, name, r, err in got if r is not None}
    bad = {name: err for _, name, r, err in got if r is None}
    assert ok == {"fast1", "fast2"}
    assert "hung" in bad and "timeout" in bad["hung"]


def test_cli_runs_matches_in_parallel(tmp_path):
    # the real entry point: python3 -m mizan with --jobs > 1 (spawned workers must find the job code)
    import subprocess
    import sys
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    tracks = []
    for i in range(2):
        f = tmp_path / f"t{i}.txt"
        lines = []
        for k in range(250):
            toks = " ".join(f"{t}:{t * 11 + j}:{-30 + j * 5 + 0.04 * k:.3f}:{(-1) ** t * j:.3f}:0:0"
                            for t in (0, 1) for j in range(11))
            lines.append(f"F {k * 40} 1 -1 0 0 0 {toks}")
        f.write_text("\n".join(lines) + "\n")
        tracks.append(str(f))
    r = subprocess.run([sys.executable, "-m", "mizan", "--harix", *tracks, "--jobs", "2", "--timeout", "120"],
                       cwd=here, capture_output=True, text=True, timeout=300)
    assert r.returncode == 0, r.stderr
    assert r.stderr.count(": ok") == 2, r.stderr
