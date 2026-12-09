import json

import numpy as np

from mizan import harix_loader


def _frame(ms, bx, touch=""):
    players = []
    for t in (0, 1):
        for k in range(11):
            pid = t * 18 + k
            x = (-50.0 if k == 0 else -20.0 + k) * (1 if t == 0 else -1)
            players.append(f"{t}:{pid}:{x:.3f}:{k:.3f}:904:1:0:0")
    return f"F {ms} 1 0 {bx:.3f} 0.000 0.000 {touch} " + " ".join(players) + "\n"


def _write(tmp_path, n_frames, step_ms=40):
    p = tmp_path / "t.txt"
    p.write_text("".join(_frame(i * step_ms, float(i)) for i in range(n_frames)))
    return str(p)


def test_load_minimal_track(tmp_path):
    m = harix_loader.load(_write(tmp_path, 3), None)
    assert len(m.pos) == 22
    assert m.hz == 25.0
    assert abs(m.minutes - 3 / 25 / 60) < 1e-9


def test_truncated_track_minutes(tmp_path):
    # a run that stopped after 30 minutes: one frame per minute is enough to read the duration
    m = harix_loader.load(_write(tmp_path, 31, step_ms=60000), None)
    assert abs(m.minutes - 30.0 - 1 / 25 / 60) < 1e-6


def test_stats_totals(tmp_path):
    stats = {"teams": [{"shots": 7, "fouls": 4, "shotsOnTarget": 3, "saves": 1, "corners": 2, "offsides": 1,
                        "cards": [{"minute": 3}], "passes": 100, "passesCompleted": 80},
                       {"shots": 5, "fouls": 5, "shotsOnTarget": 2, "saves": 2, "corners": 3, "offsides": 0,
                        "cards": [], "passes": 90, "passesCompleted": 70}]}
    sp = tmp_path / "s.json"
    sp.write_text(json.dumps(stats))
    m = harix_loader.load(_write(tmp_path, 3), str(sp))
    assert m.totals["shot"] == 12
    assert m.totals["foul"] == 9
    assert m.totals["card"] == 1
    assert m.totals["passes_completed"] == 150
