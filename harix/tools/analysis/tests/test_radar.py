"""radar_track.py graded on a radar video drawn by radar_synth.py from positions we know."""
import os
import subprocess
import sys

import numpy as np
import pytest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import radar_eval  # noqa: E402
import radar_synth  # noqa: E402
from mizan import model  # noqa: E402


def _match(seconds=12.0, seed=1):
    """22 players on smooth random runs up to 7 m/s, with two pairs that cross (dots overlap) mid-clip"""
    rng = np.random.default_rng(seed)
    n = int(seconds * 25)
    m = model.new_match("radar test", n, minutes=n / 1500.0)
    t = np.arange(n) / 25.0
    for team in (0, 1):
        for k in range(11):
            key = f"{team}:{k}"
            x0, y0 = rng.uniform(-45, 45), rng.uniform(-30, 30)
            ax, ay, w = rng.uniform(3, 12), rng.uniform(3, 10), rng.uniform(0.3, 0.7)
            ph = rng.uniform(0, 6.3)
            m.pos[key] = np.stack([x0 + ax * np.sin(w * t + ph), y0 + ay * np.cos(w * t * 0.8 + ph)], 1)
            m.team[key] = team
    # two head-on crossings: 0:1 and 1:1 pass through the same spot at t = 6 s
    m.pos["0:1"] = np.stack([-10 + 2.5 * (t - 2), np.full(n, 5.0)], 1)
    m.pos["1:1"] = np.stack([10 - 2.5 * (t - 2), np.full(n, 5.0)], 1)
    m.ball[:] = np.nan
    return m


@pytest.fixture(scope="module")
def graded(tmp_path_factory):
    d = tmp_path_factory.mktemp("radar")
    vid, truth, read = str(d / "v.mp4"), str(d / "truth.txt"), str(d / "read.txt")
    m = _match()
    radar_synth.write(m, vid, truth, 0, m.n, fps=30, every=8.0, hide=1.5)
    box = ",".join(map(str, radar_synth.BOX))
    subprocess.run([sys.executable, os.path.join(HERE, "radar_track.py"), vid, box, read], check=True,
                   capture_output=True)
    t, r = radar_eval.load(truth), radar_eval.load(read)
    return t, r, radar_eval.best_grade(t, r)


def test_one_line_per_25hz_frame(graded):
    t, r, _ = graded
    assert abs(r.n - t.n) <= 1


def test_finds_nearly_every_player(graded):
    assert graded[2]["coverage"] >= 0.97


def test_positions_within_a_quarter_metre(graded):
    assert graded[2]["error_median_m"] <= 0.25
    assert graded[2]["error_p95_m"] <= 0.8


def test_identities_hold(graded):
    # 22 players x 0.17 min of play: one swapped pair (2 switches) is 0.52 here. Two same-colour dots crossing
    # at similar speed cannot always be told apart; allow at most that one pair.
    assert graded[2]["switches_per_player_min"] <= 0.6


def test_radar_box_found(graded, tmp_path_factory):
    import radar_box
    vid = str(next(tmp_path_factory.getbasetemp().glob("radar*")) / "v.mp4")
    score, box = radar_box.find(radar_box.sample(vid, n=20))
    assert box is not None and score > 0.5
    assert all(abs(a - b) <= 1 for a, b in zip(box, radar_synth.BOX))


def test_team_colours_found_after_an_empty_start(tmp_path):
    # a recording that opens on an empty radar (menus, a cut-scene, a gap in data) must still find both kits
    import radar_track
    m = _match(seconds=8.0, seed=3)
    for k in m.pos:
        m.pos[k][:150] = np.nan                     # nobody on the radar for the first 6 s
    vid = str(tmp_path / "v.mp4")
    radar_synth.write(m, vid, str(tmp_path / "t.txt"), 0, m.n, fps=30, every=0, hide=0)
    # n=10 samples, one every 15 frames at 30 fps, would all fall in the empty first 6 s
    hues = sorted(radar_track.team_hues(vid, radar_synth.BOX, n=10))
    assert abs(hues[0] - 225) <= 15 and abs(hues[1] - 355) <= 15


def _sprint_and_cut(fps=30.0, seconds=8.0, seed=3):
    """a player standing, sprinting to 7 m/s in 1.5 s, then cutting 90 degrees at speed; seen on a 0.5 m pixel
    grid with half a pixel of encoder wobble, as a radar shows him"""
    rng = np.random.default_rng(seed)
    t = np.arange(0, seconds, 1 / fps)
    v = np.zeros((len(t), 2))
    for i, ti in enumerate(t):
        s = 0.0 if ti < 1 else min(7.0, 7.0 * (ti - 1) / 1.5)
        v[i] = (s, 0.0) if ti < 5 else (0.0, s)
    x = np.cumsum(v, 0) / fps
    z = np.round((x + rng.normal(0, 0.12, x.shape)) / 0.5) * 0.5
    return t, x, v, z


def test_kalman_smoother_reads_a_sprint_better_than_any_moving_average():
    import radar_track
    t, x, v, z = _sprint_and_cut()
    w = np.ones(len(t))

    def speed_err(p):
        sp = np.hypot(*np.gradient(p, t, axis=0).T)
        return float(np.sqrt(np.nanmean((sp - np.hypot(*v.T)) ** 2)))

    rts = speed_err(radar_track.rts_smooth(t, z, w))
    box = min(speed_err(radar_track.smooth_track(z, k)) for k in (3, 7, 13, 21, 39))
    assert rts < 0.6 * box, (rts, box)


def test_kalman_smoother_bridges_a_short_hide_and_stops_at_a_long_one():
    import radar_track
    t, x, v, z = _sprint_and_cut()
    w = np.ones(len(t))
    z = z.copy()
    hide = (t > 2.0) & (t < 2.4)
    z[hide] = np.nan
    w[hide] = 0.0
    long_gap = (t > 6.0) & (t < 7.5)
    z[long_gap] = np.nan
    w[long_gap] = 0.0
    s = radar_track.rts_smooth(t, z, w)
    assert np.all(~np.isnan(s[hide])) and np.max(np.hypot(*(s[hide] - x[hide]).T)) < 0.5
    assert np.all(np.isnan(s[long_gap]))
