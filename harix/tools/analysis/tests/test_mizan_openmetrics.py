"""The two numbers MIZAN takes from floodlight: known answers on synthetic players."""
import numpy as np

from mizan import metrics, openmetrics
from tests.test_mizan_metrics import _match, _run


def _met(m, who=("0:1",)):
    kin = metrics.kinematics(m)
    return openmetrics.metabolic(m, kin, list(who))


def test_constant_run_costs_the_published_power():
    # di Prampero / Minetti-Pavei: about 15 W/kg at a steady 4 m/s, 28.5 W/kg at 7 m/s
    r4, r7 = _met(_match(25 * 60, _run(4.0))), _met(_match(25 * 60, _run(7.0)))
    assert abs(r4["met_power_wkg"] - 15.0) < 0.5 and r4["hi_power_pct"] == 0.0
    assert abs(r7["met_power_wkg"] - 28.5) < 1.0 and r7["hi_power_pct"] > 0.95


def test_stop_start_costs_more_than_steady_at_the_same_distance():
    # 1 s at 8 m/s, 1 s standing, over and over: same 4 m/s on average, but every start is paid for
    hz, n = 25.0, 25 * 60
    pos = np.cumsum([(8.0 if int(i / hz) % 2 == 0 else 0.0) / hz for i in range(n)]) - 30.0
    jerky = _met(_match(n, lambda i: (pos[i], 0.0)))
    steady = _met(_match(n, _run(4.0)))
    assert jerky["met_power_wkg"] > steady["met_power_wkg"] * 1.2
    assert jerky["hi_power_pct"] > 0.2 and steady["hi_power_pct"] == 0.0


def _space(m, own_team, dirs0=1):
    n = m.n
    dirs = {0: np.full(n, dirs0), 1: np.full(n, -dirs0)}
    return openmetrics.space(m, dirs, np.full(n, own_team))


def test_mirrored_teams_split_the_pitch():
    m = _match(25 * 20, lambda i: (-28.0, 0.0))
    a = _space(m, 0)
    assert abs(a["space_poss_pct"] - 0.5) < 0.03
    assert a["space_att_third_pct"] < 0.2          # team 0 sits deep; the far third belongs to team 1


def test_the_share_follows_the_team_with_the_ball():
    m = _match(25 * 20, lambda i: (-28.0, 0.0))
    for k in range(1, 11):
        m.pos[f"0:{k}"] = m.pos[f"0:{k}"] + [30.0, 0.0]     # team 0 owns more of the pitch than team 1
    a, b = _space(m, 0), _space(m, 1)
    assert a["space_poss_pct"] > 0.6
    assert abs(a["space_poss_pct"] + b["space_poss_pct"] - 1.0) < 1e-9


def test_pushing_up_wins_space_in_the_attacking_third():
    m = _match(25 * 20, lambda i: (-28.0, 0.0))
    deep = _space(m, 0)
    for k in range(1, 11):
        m.pos[f"0:{k}"] = m.pos[f"0:{k}"] + [45.0, 0.0]
    high = _space(m, 0)
    assert high["space_att_third_pct"] > deep["space_att_third_pct"] + 0.3
    assert high["space_poss_pct"] > deep["space_poss_pct"]


def test_missing_players_own_nothing_and_thin_frames_are_skipped():
    m = _match(25 * 20, lambda i: (-28.0, 0.0))
    for k in range(5, 11):                          # team 1 drops to 5 tracked players: no frame qualifies
        m.pos[f"1:{k}"][:] = np.nan
    r = _space(m, 0)
    assert np.isnan(r["space_poss_pct"])
    m = _match(25 * 20, lambda i: (-28.0, 0.0))
    m.pos["1:10"][:] = np.nan                       # 10 left: counts, and team 0 gains that player's space
    assert _space(m, 0)["space_poss_pct"] > 0.5


def test_dead_ball_frames_are_skipped():
    m = _match(25 * 20, lambda i: (-28.0, 0.0))
    m.inplay[:] = False
    assert np.isnan(_space(m, 0)["space_poss_pct"])
