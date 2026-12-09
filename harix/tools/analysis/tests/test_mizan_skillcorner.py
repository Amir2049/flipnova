import json

import numpy as np

from mizan import skillcorner_loader

HOME, AWAY = 868, 870


def _write(tmp_path, ball_x=(0.0, None, 6.0, 7.0)):
    d = tmp_path / "99"
    d.mkdir()
    players = [dict(id=100 + k, team_id=HOME if k < 11 else AWAY, player_role=dict(acronym="GK" if k in (0, 11) else "CM"))
               for k in range(22)]
    (d / "99_match.json").write_text(json.dumps(dict(
        id=99, home_team=dict(id=HOME), away_team=dict(id=AWAY), players=players,
        home_team_side=["left_to_right", "right_to_left"], pitch_length=105, pitch_width=68)))
    lines = []
    for f, bx in enumerate(ball_x):
        pd = [dict(x=float(k), y=0.0, player_id=100 + k, is_detected=True) for k in range(22)]
        lines.append(json.dumps(dict(frame=f, timestamp="00:00:00.00", period=0 if f == 0 else (1 if f < 3 else 2),
                                     ball_data=dict(x=bx, y=0.0 if bx is not None else None, z=0.0),
                                     player_data=pd)))
    t = tmp_path / "99_tracking_extrapolated.jsonl"
    t.write_text("\n".join(lines) + "\n")
    cols = ["event_type", "frame_start", "frame_end", "period", "player_id", "team_id", "x_start", "y_start",
            "end_type", "pass_outcome", "event_subtype", "game_interruption_after"]
    rows = [["player_possession", "0", "0", "1", "101", str(HOME), "0", "0", "pass", "successful", "", ""],
            ["player_possession", "2", "3", "1", "102", str(HOME), "0", "0", "shot", "", "", "corner_for"]]
    (d / "99_dynamic_events.csv").write_text(",".join(cols) + "\n" + "\n".join(",".join(r) for r in rows) + "\n")
    return str(d), str(t)


def test_nulls_become_nan(tmp_path):
    m = skillcorner_loader.load(*_write(tmp_path))
    f = int(round(1 * 2.5))   # 10 Hz frame 1 on the 25 Hz grid
    assert np.isnan(m.ball[f, 0])
    assert not np.isnan(m.ball[0, 0])
    assert m.hz == 25.0


def test_period_direction(tmp_path):
    m = skillcorner_loader.load(*_write(tmp_path))
    assert m.attack_dir[(0, 1)] == 1
    assert m.attack_dir[(0, 2)] == -1
    assert m.attack_dir[(1, 1)] == -1


def test_events_parsed(tmp_path):
    m = skillcorner_loader.load(*_write(tmp_path))
    kinds = [e.kind for e in m.events]
    assert kinds.count("pass") == 1 and kinds.count("shot") == 1 and kinds.count("corner") == 1
    p = next(e for e in m.events if e.kind == "pass")
    assert p.outcome == "success" and p.team == 0
    assert len(m.passes) == 1 and m.passes[0]["complete"]


def test_minutes_skip_break(tmp_path):
    # frames outside a period (half-time, before kick-off) are not playing time
    m = skillcorner_loader.load(*_write(tmp_path))
    assert abs(m.minutes - np.sum(m.period > 0) / 25.0 / 60.0) < 1e-9
