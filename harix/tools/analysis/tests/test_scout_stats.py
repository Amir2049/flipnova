import json

import scout_stats as ss


def _write(tmp_path, frames):
    p = tmp_path / "r.jsonl"
    p.write_text("".join(json.dumps(dict(frame=f, players=pl)) + "\n" for f, pl in frames))
    return p


def test_steady_turn_speed(tmp_path):
    # torso turns 90 deg/s, read 10 times a second at 50 fps for 2 s
    fr = [(i * 5, [dict(id=1, torso=i * 9.0, head=None)]) for i in range(21)]
    s = ss.stats(ss.load(_write(tmp_path, fr)), fps=50)
    assert abs(s["torso_turn_dps"] - 90) < 1e-6
    assert s["torso_fast_pct"] == 0
    assert abs(s["read_s"] - 2.0) < 1e-6


def test_head_checks_counted_once_per_glance(tmp_path):
    # 60 s, torso facing the camera; head looks to the side for 3 separate glances
    rows = []
    for i in range(601):
        side = (i // 50) % 4 == 1 and i < 600   # glances at reads 50-99, 250-299, 450-499
        rows.append((i * 5, [dict(id=7, torso=0, head=75 if side else 0)]))
    s = ss.stats(ss.load(_write(tmp_path, rows)), fps=50)
    assert abs(s["head_checks_pm"] - 3.0) < 0.01
    assert abs(s["head_off_pct"] - 150 / 601) < 1e-6


def test_back_of_head_matches_back_of_torso(tmp_path):
    rows = [(i * 5, [dict(id=2, torso=180, head=180)]) for i in range(30)]
    s = ss.stats(ss.load(_write(tmp_path, rows)), fps=50)
    assert s["head_off_pct"] == 0 and s["head_checks_pm"] == 0


def test_short_tracks_and_gaps_dropped(tmp_path):
    rows = [(0, [dict(id=1, torso=0, head=0)]), (5, [dict(id=1, torso=90, head=0)])]   # 0.1 s track: flicker
    rows += [(100, [dict(id=2, torso=0, head=None)]), (200, [dict(id=2, torso=90, head=None)])]  # 2 s gap, no step
    s = ss.stats(ss.load(_write(tmp_path, rows)), fps=50)
    assert s["steps"] == 0 and s["read_s"] == 2.0
