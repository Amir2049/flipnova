import math

import numpy as np

from mizan import metrics, model


def _match(n, mover):
    """22 players standing on their own half lines, keeper per team; `mover(i)` gives player 0:1's position"""
    m = model.new_match("synthetic", n, minutes=n / 25.0 / 60.0)
    m.ball[:] = 0.0
    m.period = np.ones(n, int)
    for t in (0, 1):
        for k in range(11):
            key = f"{t}:{k}"
            x = (-50.0 if k == 0 else -30.0 + 2 * k) * (1 if t == 0 else -1)
            a = np.tile([x, float(k * 3 - 15)], (n, 1))
            m.pos[key], m.team[key] = a, t
            m.body[key] = np.full(n, np.nan)
            m.feet[key] = np.full(n, np.nan)
    m.keepers = {"0:0", "1:0"}
    a = np.array([mover(i) for i in range(n)], float)
    m.pos["0:1"] = a
    return m


def _run(speed, hz=25.0):
    return lambda i: (-30.0 + speed * i / hz, 0.0)


def test_resample_10hz():
    # a 5 m/s run: distance must not depend on the source rate once both are on the 10 Hz kinematics grid
    m = _match(25 * 60, _run(5.0))
    km = metrics.player_km_per90(m)["0:1"]
    assert abs(km - 5.0 * 60 * 90 / 1000) / (5.0 * 60 * 90 / 1000) < 0.01


def test_hiacc_zero_for_constant_speed():
    m = _match(25 * 60, _run(5.0))
    assert metrics.compute(m)["hiacc_pct"] == 0.0


def test_stand_pct():
    # one outfielder runs half the time, the 19 others stand: stand share = (19 + 0.5) / 20
    n = 25 * 60
    m = _match(n, lambda i: (-30.0 + 2.0 * min(i, n // 2) / 25.0, 0.0))
    assert abs(metrics.compute(m)["stand_pct"] - 19.5 / 20) < 0.01


def test_nan_frames_skipped():
    def mover(i):
        return (math.nan, math.nan) if 300 <= i < 400 else (-30.0 + 5.0 * i / 25.0, 0.0)
    m = _match(25 * 60, mover)
    r = metrics.compute(m)
    assert all(not (isinstance(v, float) and math.isinf(v)) for v in r.values())
    assert not math.isnan(r["km_per90"])


def test_missing_events_nan():
    m = _match(25 * 60, _run(5.0))
    r = metrics.compute(m)
    assert math.isnan(r["fouls"]) and math.isnan(r["shots"])


def test_events_per90():
    m = _match(25 * 60, _run(5.0))     # one minute
    m.events = [model.Event(1.0, "foul", 0, None), model.Event(2.0, "foul", 1, None)]
    assert abs(metrics.compute(m)["fouls"] - 180.0) < 1e-6


def test_totals_used_when_no_events():
    m = _match(25 * 60, _run(5.0))
    m.totals = dict(shot=4, on_target=2, save=1, foul=3, card=0, corner=1, offside=0)
    r = metrics.compute(m)
    assert abs(r["shots"] - 360.0) < 1e-6 and abs(r["on_target_pct"] - 0.5) < 1e-9
    assert abs(r["save_pct"] - 0.5) < 1e-9 and math.isnan(r["aerials"])


def test_distributions():
    m = _match(25 * 60, _run(5.0))
    m.passes = [dict(f0=10, f1=60, passer="0:2", team=0, complete=True, toucher="0:3")]
    m.ball[10] = (0.0, 0.0)
    m.ball[60] = (12.0, 5.0)
    d = metrics.distributions(m)
    assert 0 < len(d["speed"]) <= metrics.DIST_MAX
    assert abs(d["pass_length"][0] - 13.0) < 1e-9


def test_teleport_is_not_running():
    # the engine puts players back on their spots at kick-offs and set pieces: a 40 m jump in one frame.
    # That is not running: km and top speed must match the 2 m/s jog alone.
    n = 25 * 60
    jog = _run(2.0)
    m = _match(n, lambda i: jog(i) if i < n // 2 else (jog(i)[0] + 40.0, 0.0))
    km = metrics.player_km_per90(m)["0:1"]
    assert abs(km - 2.0 * 60 * 90 / 1000) / (2.0 * 60 * 90 / 1000) < 0.02
    m.pos = {k: v for k, v in m.pos.items() if k in ("0:0", "1:0", "0:1")}
    assert metrics.compute(m)["top_speed_kmh"] < 2.0 * 3.6 * 1.05


def test_presence_counts_observed_time_only():
    # a radar read is blank during replays and before kick-off. A player on the radar whenever it shows is a full
    # player, even if the radar showed only 40% of the file.
    n = 25 * 60
    m = _match(n, _run(3.0))
    for k in m.pos:
        m.pos[k][: int(n * 0.6)] = np.nan
    m.pos["0:2"][int(n * 0.6): int(n * 0.65)] = np.nan          # one player briefly lost as well
    kin = metrics.kinematics(m)
    assert len(metrics._outfield(m, kin)) == 20


def _reacting_match(delay_s, background_hz, seconds=600, seed=0):
    """20 outfielders around the ball whose velocity jumps at random (background_hz per player) and, after each
    pass every 4 s, 70% of them answer it with a velocity jump exactly delay_s after release. A weak spring keeps
    everyone within reach of the ball."""
    rng = np.random.default_rng(seed)
    hz = 25
    n = seconds * hz
    m = model.new_match("reacting", n, minutes=seconds / 60.0)
    m.ball[:] = 0.0
    m.period = np.ones(n, int)
    pass_frames = list(range(5 * hz, n - 5 * hz, 4 * hz))
    for t in (0, 1):
        for k in range(11):
            key = f"{t}:{k}"
            m.team[key] = t
            jumps = rng.random(n) < background_hz / hz
            for f in pass_frames:
                if rng.random() < 0.7:
                    jumps[f + int(round(delay_s * hz))] = True
            pos, cur = np.zeros((n, 2)), rng.normal(0, 1.5, 2)
            x = rng.uniform(-10, 10, 2)
            for i in range(n):
                if jumps[i]:
                    cur = np.clip(cur + 2.5 * rng.choice([-1, 1], 2) / np.sqrt(2) + rng.normal(0, 0.5, 2) - 0.1 * x,
                                  -5, 5)
                x = x + cur / hz
                pos[i] = x
            m.pos[key] = pos
    m.keepers = {"0:0", "1:0"}
    m.passes = [dict(f0=f, f1=f + 25, passer="0:5", team=0, complete=True) for f in pass_frames]
    return m


def test_reaction_latency_is_the_answer_not_the_background():
    # the old measure (first velocity change after a pass) reads the background jitter; this one must recover
    # the true answer delay whatever the background rate
    for delay in (0.3, 0.8):
        for bg in (0.3, 2.0):
            got = metrics.reaction_latency(_reacting_match(delay, bg, seed=int(delay * 10 + bg * 7)))
            assert abs(got - delay) <= 0.12, (delay, bg, got)


def test_shots_without_outcomes_give_no_on_target_share():
    # SkillCorner marks shots but not where they went: that is unknown, not "all missed"
    m = _match(25 * 60, _run(5.0))
    m.events = [model.Event(1.0, "shot", 0, None), model.Event(2.0, "shot", 1, None)]
    m.reported_kinds = {"shot"}
    r = metrics.events(m)
    assert abs(r["shots"] - 180.0) < 1e-6
    assert math.isnan(r["on_target_pct"]) and math.isnan(r["save_pct"])


def test_saves_never_exceed_shots_on_target():
    # the engine's own stats can count more saves than shots on target: the counts disagree, so the
    # save share is unknown rather than above 100%
    m = _match(25 * 60, _run(5.0))
    m.totals = dict(shot=25, on_target=16, save=18)
    assert math.isnan(metrics.events(m)["save_pct"])
