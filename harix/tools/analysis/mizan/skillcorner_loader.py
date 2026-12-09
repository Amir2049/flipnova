"""SkillCorner Open Data (MIT, github.com/SkillCorner/opendata): broadcast tracking at 10 Hz with every player
extrapolated off camera, plus dynamic events. Positions are already metres, centred. Loaded onto MIZAN's 25 Hz
grid by linear interpolation; a sample whose nearest 10 Hz frame is missing stays NaN."""
import csv
import json
import os

import numpy as np

import scout
from mizan import model

SRC_HZ = 10.0


def _to_grid(a10, n25):
    """(n10, k) at 10 Hz -> (n25, k) at 25 Hz; NaN where the nearest source frame is NaN"""
    t10 = np.arange(len(a10)) / SRC_HZ
    t25 = np.arange(n25) / scout.HZ
    out = np.full((n25, a10.shape[1]), np.nan)
    near = np.clip(np.round(t25 * SRC_HZ).astype(int), 0, len(a10) - 1)
    for c in range(a10.shape[1]):
        good = ~np.isnan(a10[:, c])
        if good.sum() >= 2:
            out[:, c] = np.interp(t25, t10[good], a10[good, c])
        elif good.sum() == 1:
            out[:, c] = a10[good, c][0]
        out[np.isnan(a10[near, c]), c] = np.nan
    return out


def load(match_dir, tracking_path):
    mid = os.path.basename(os.path.normpath(match_dir))
    meta = json.load(open(os.path.join(match_dir, f"{mid}_match.json")))
    home = meta["home_team"]["id"]
    team_of = {p["id"]: (0 if p["team_id"] == home else 1) for p in meta["players"]}
    gk = {p["id"] for p in meta["players"] if (p.get("player_role") or {}).get("acronym") == "GK"}

    frames = [json.loads(l) for l in open(tracking_path) if l.strip()]
    n10 = frames[-1]["frame"] + 1
    ball10 = np.full((n10, 2), np.nan)
    period10 = np.zeros(n10, int)
    pos10 = {}
    for r in frames:
        f = r["frame"]
        period10[f] = r.get("period") or 0
        b = r.get("ball_data") or {}
        if b.get("x") is not None and b.get("y") is not None:
            ball10[f] = (b["x"], b["y"])
        for p in r.get("player_data") or []:
            if p.get("x") is None or p["player_id"] not in team_of:
                continue
            pos10.setdefault(p["player_id"], np.full((n10, 2), np.nan))[f] = (p["x"], p["y"])

    n = int(np.floor((n10 - 1) * scout.HZ / SRC_HZ)) + 1
    m = model.new_match(f"skillcorner {mid}", n, minutes=n / scout.HZ / 60.0)
    m.ball[:] = _to_grid(ball10, n)
    m.inplay[:] = ~np.isnan(m.ball[:, 0])
    m.inplay_known = False     # the ball is missing whenever it is off camera, not only when it is out
    m.reported_kinds = {"pass", "shot", "foul", "corner", "free_kick", "pressure"}
    near = np.clip(np.round(np.arange(n) * SRC_HZ / scout.HZ).astype(int), 0, n10 - 1)
    m.period = period10[near]
    m.minutes = float(np.sum(m.period > 0)) / scout.HZ / 60.0
    key = lambda pid: f"{team_of[pid]}:{pid}"
    for pid, a in pos10.items():
        k = key(pid)
        m.pos[k] = _to_grid(a, n)
        m.team[k] = team_of[pid]
        m.body[k] = np.full(n, np.nan)
        m.feet[k] = np.full(n, np.nan)
    m.keepers = {key(p) for p in gk if p in pos10}
    sides = meta.get("home_team_side") or []
    m.attack_dir = {}
    for i, s in enumerate(sides, start=1):
        d = 1 if s == "left_to_right" else -1
        m.attack_dir[(0, i)], m.attack_dir[(1, i)] = d, -d

    f25 = lambda f10: int(min(n - 1, round(int(f10) * scout.HZ / SRC_HZ)))
    rows = list(csv.DictReader(open(os.path.join(match_dir, f"{mid}_dynamic_events.csv"))))
    poss = [r for r in rows if r["event_type"] == "player_possession"]
    for i, r in enumerate(poss):
        pid = int(r["player_id"]) if r["player_id"] else None
        if pid not in team_of:
            continue
        team, f0 = team_of[pid], f25(r["frame_end"])
        x = float(r["x_start"]) if r["x_start"] else float("nan")
        y = float(r["y_start"]) if r["y_start"] else float("nan")
        ev = lambda kind, outcome=None, t=team: m.events.append(
            model.Event(f0 / scout.HZ, kind, t, key(pid), x, y, outcome))
        end = r["end_type"]
        if end == "pass":
            ok = r["pass_outcome"] == "successful"
            ev("pass", "success" if ok else "fail")
            if i + 1 < len(poss) and poss[i + 1]["player_id"] and int(poss[i + 1]["player_id"]) in team_of:
                nxt = int(poss[i + 1]["player_id"])
                f1 = f25(poss[i + 1]["frame_start"])
                if f1 > f0:
                    m.passes.append(dict(f0=f0, f1=f1, passer=key(pid), team=team, complete=ok,
                                         toucher=key(nxt)))
        elif end == "shot":
            ev("shot")
        elif end == "foul_suffered":
            ev("foul", t=1 - team)
        gi = r.get("game_interruption_after") or ""
        if gi in ("corner_for", "corner_against"):
            ev("corner", t=team if gi.endswith("_for") else 1 - team)
        elif gi in ("free_kick_for", "free_kick_against"):
            ev("free_kick", t=team if gi.endswith("_for") else 1 - team)
    for r in rows:
        if r["event_type"] == "on_ball_engagement" and r["player_id"] and int(r["player_id"]) in team_of:
            pid = int(r["player_id"])
            m.events.append(model.Event(f25(r["frame_start"]) / scout.HZ, "pressure", team_of[pid], key(pid),
                                        float(r["x_start"] or "nan"), float(r["y_start"] or "nan"),
                                        r.get("event_subtype") or None))
    return scout._real_passes(m)
