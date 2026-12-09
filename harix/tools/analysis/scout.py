"""SCOUT: how a football AI moves, looks and thinks, measured from tracking data and compared with real players.

  python3 harix/tools/analysis/scout.py --zf s1.txt [s2.txt ...] --metrica <metrica dir> [--json out.json]

Sources (all become the same Match: 25 Hz, metres, pitch centred, x along the length):
  --zf       HARIX's ZF_TRACK dump (match.cpp): positions, feet and torso facing, last touch.
  --metrica  Metrica Sports' open data (github.com/metrica-sports/sample-data): G{1,2}_{Home,Away}.csv tracking
             plus G{1,2}_Events.csv (Sample_Game_N_RawEventsData.csv). Real players; facing is not in the data,
             so it is taken from the running direction and the orientation numbers that need a head or torso are
             left blank for them.
  --radar    tracks read off a game's radar by radar_track.py (same format as ZF_TRACK, no facing, no touches).

What it measures, in four layers:
  1 movement     speed, sprints, how fast a player starts moving after the ball does (reaction time).
  2 orientation  where the torso points: at the ball, at the goal; the open body at reception (a half turn);
                 scans = quick turns of the torso away from the ball in the 10 s before receiving.
  3 decisions    every pass is a choice among the passer's teammates. Each option gets features a coach would
                 name: distance, metres gained, how safe the lane is, pressure on the receiver, space he runs into,
                 how far the passer must turn. The release model asks when the carrier lets the ball go.
  4 thinking     a conditional logit fitted on the choices recovers the weight the player (or the AI) puts on
                 each feature: its decision equation. Weights are on standardised features, so they compare across
                 sources; the standard errors say which weights are real.

Pass outcome is not used to pick the intended receiver: for every pass, complete or not, the intended receiver is
the teammate nearest to where the ball was next touched, for both sources alike.
"""
import argparse
import collections
import csv
import json
import math
import os
import sys

import numpy as np
from scipy.optimize import minimize

HZ = 25.0
L, W = 105.0, 68.0
GOAL_X = L / 2


# ------------------------------------------------------------------------------------------------- data model

class Match:
    """Positions are (n, 2) arrays in metres, nan when a player is not on the pitch."""

    def __init__(self, name, n):
        self.name = name
        self.n = n
        self.ball = np.full((n, 2), np.nan)
        self.inplay = np.ones(n, bool)
        self.pos = {}       # pid -> (n, 2)
        self.team = {}      # pid -> 0 / 1
        self.body = {}      # pid -> (n,) torso facing, radians, nan if unknown
        self.feet = {}      # pid -> (n,) feet facing
        self.passes = []    # dicts: f0 (release), f1 (next touch), passer, team, complete
        self.has_facing = False

    def players(self, team=None):
        return [p for p in self.pos if team is None or self.team[p] == team]


def _smooth(a, k=5):
    if len(a) < k:
        return a.copy()
    ker = np.ones(k) / k
    pad = np.pad(a, ((k // 2, k // 2),) + ((0, 0),) * (a.ndim - 1), mode="edge")
    if a.ndim == 1:
        return np.convolve(pad, ker, mode="valid")
    return np.stack([np.convolve(pad[:, c], ker, mode="valid") for c in range(a.shape[1])], 1)


def load_zf(path):
    times, ball, inplay, rows, touches = [], [], [], [], []
    for line in open(path):
        tok = line.split()
        if not tok or tok[0] != "F":
            continue
        times.append(int(tok[1]))
        inplay.append(tok[2] == "1")
        ball.append((float(tok[4]), float(tok[5])))
        row, touch = {}, None
        for t in tok[7:]:
            f = t.split(":")
            if f[0] == "T":
                touch = (int(f[1]), int(f[2]), int(f[3]))
                continue
            team, pid = int(f[0]), int(f[1])
            x, y = float(f[2]), float(f[3])
            fd = math.radians(float(f[6])) if len(f) > 7 else math.nan
            bd = math.radians(float(f[7])) if len(f) > 7 else math.nan
            row[(team, pid)] = (x, y, fd, bd)
        rows.append(row)
        touches.append(touch)
    n = len(rows)
    m = Match(os.path.basename(path), n)
    m.ball[:] = ball
    m.inplay[:] = inplay
    ids = sorted({k for r in rows for k in r})
    for k in ids:
        pid = f"{k[0]}:{k[1]}"
        a = np.full((n, 4), np.nan)
        for i, r in enumerate(rows):
            if k in r:
                a[i] = r[k]
        m.pos[pid] = a[:, :2]
        m.feet[pid] = a[:, 2]
        m.body[pid] = a[:, 3]
        m.team[pid] = k[0]
    m.has_facing = any(not np.all(np.isnan(v)) for v in m.body.values())
    # passes: the last-touch player changes. Release = the previous player's last touch; arrival = the new touch.
    times = np.array(times)
    prev = None
    for i, tc in enumerate(touches):
        if tc is None:
            continue
        if prev is not None and (tc[0], tc[1]) != (prev[0], prev[1]):
            f0 = int(np.clip(np.searchsorted(times, prev[2]), 0, n - 1))
            f1 = int(np.clip(np.searchsorted(times, tc[2]), 0, n - 1))
            if f1 > f0 and m.inplay[f0] and m.inplay[f1]:
                m.passes.append(dict(f0=f0, f1=f1, passer=f"{prev[0]}:{prev[1]}", team=prev[0],
                                     complete=tc[0] == prev[0], toucher=f"{tc[0]}:{tc[1]}"))
        prev = tc
    return _real_passes(m)


def _real_passes(m):
    """keep only real passes: the ball travels at least 4 m between release and next touch. A tackle or a
    shared touch also changes the last-touch player, and must not count as a pass."""
    keep = []
    for ps in m.passes:
        a, b = m.ball[ps["f0"]], m.ball[ps["f1"]]
        if not (np.isnan(a[0]) or np.isnan(b[0])) and np.hypot(*(b - a)) >= 4.0:
            keep.append(ps)
    m.passes = keep
    return m


def load_metrica(root, g):
    """Metrica: x 0..1 left to right, y 0..1 top to bottom -> metres, centred, y up."""
    sides = {}
    n = None
    for side, team in (("Home", 0), ("Away", 1)):
        rd = csv.reader(open(f"{root}/G{g}_{side}.csv"))
        next(rd); next(rd)
        head = next(rd)
        cols = [(h, i) for i, h in enumerate(head) if h.startswith("Player") or h == "Ball"]
        per = collections.defaultdict(list)
        periods = []
        for r in rd:
            periods.append(int(r[0]))
            for h, i in cols:
                try:
                    x, y = float(r[i]), float(r[i + 1])
                except (ValueError, IndexError):
                    x = y = math.nan
                per[h].append(((x - 0.5) * L, -(y - 0.5) * W))
        sides[team] = (per, periods)
        n = len(periods) if n is None else min(n, len(periods))
    m = Match(f"metrica G{g}", n)
    m.ball[:] = np.array(sides[0][0]["Ball"][:n])
    for team in (0, 1):
        for h, v in sides[team][0].items():
            if h == "Ball":
                continue
            pid = h.replace("Player", ("H" if team == 0 else "A"))
            m.pos[pid] = np.array(v[:n])
            m.team[pid] = team
            m.body[pid] = np.full(n, np.nan)
            m.feet[pid] = np.full(n, np.nan)
    m.inplay[:] = ~np.isnan(m.ball[:, 0])
    for r in csv.DictReader(open(f"{root}/G{g}_Events.csv")):
        typ = r["Type"]
        if typ not in ("PASS", "BALL LOST"):
            continue
        try:
            f0, f1 = int(r["Start Frame"]) - 1, int(r["End Frame"]) - 1
        except ValueError:
            continue
        if not (0 <= f0 < f1 < n):
            continue
        team = 0 if r["Team"] == "Home" else 1
        passer = r["From"].replace("Player", "H" if team == 0 else "A")
        if passer not in m.pos:
            continue
        m.passes.append(dict(f0=f0, f1=f1, passer=passer, team=team, complete=typ == "PASS",
                             toucher=r["To"].replace("Player", "H" if team == 0 else "A") or None))
    return _real_passes(m)


def attack_dirs(m):
    """+1 where a team attacks +x. The keeper is the player nearest a goal line on average; his side flips at
    half time, so the direction is read per frame from where he stands."""
    dirs = {}
    for team in (0, 1):
        best, gk = -1, None
        for p in m.players(team):
            ax = np.nanmean(np.abs(m.pos[p][:, 0]))
            cover = np.mean(~np.isnan(m.pos[p][:, 0]))
            if cover > 0.3 and ax > best:
                best, gk = ax, p
        gx = m.pos[gk][:, 0].copy()
        good = ~np.isnan(gx)
        gx = np.interp(np.arange(m.n), np.flatnonzero(good), gx[good])
        side = np.sign(_smooth(gx, 251))
        dirs[team] = -side
        m.__dict__.setdefault("keepers", set()).add(gk)
    return dirs


# ------------------------------------------------------------------------------------------------- helpers

def vel(a):
    s = _smooth(a, 5)
    v = np.gradient(s, axis=0) * HZ
    return v


def angdiff(a, b):
    return (a - b + math.pi) % (2 * math.pi) - math.pi


def frame_state(m, f):
    """positions and velocities of everyone at frame f, by team"""
    out = {}
    for p in m.pos:
        x = m.pos[p][f]
        if np.isnan(x[0]):
            continue
        lo, hi = max(0, f - 3), min(m.n - 1, f + 3)
        a, b = m.pos[p][lo], m.pos[p][hi]
        v = (b - a) / ((hi - lo) / HZ) if not (np.isnan(a[0]) or np.isnan(b[0])) and hi > lo else np.zeros(2)
        out[p] = (x, v)
    return out


def facing(m, p, f, v):
    """torso facing at f: from the engine when it says, else the running direction (nan when standing)"""
    b = m.body[p][f]
    if not np.isnan(b):
        return b
    if np.hypot(*v) > 1.0:
        return math.atan2(v[1], v[0])
    return math.nan


# ------------------------------------------------------------------------------------------------- layer 1 + 2

def movement_and_reaction(m, dirs):
    """reaction time: after a pass is released, how long until each outfield player within 35 m of the ball
    clearly changes what he was doing (velocity off its pre-release value by > 1.2 m/s). Real players: ~0.3-0.6 s."""
    vels = {p: vel(m.pos[p]) for p in m.pos}
    rts = []
    for ps in m.passes:
        f0 = ps["f0"]
        if f0 < 10 or f0 + 50 >= m.n:
            continue
        bx = m.ball[f0]
        for p in m.pos:
            if p == ps["passer"] or p in m.keepers:
                continue
            x = m.pos[p][f0]
            if np.isnan(x[0]) or np.hypot(*(x - bx)) > 35:
                continue
            v0 = np.nanmean(vels[p][f0 - 6:f0 - 1], 0)
            dv = np.hypot(*(vels[p][f0:f0 + 50] - v0).T)
            hit = np.flatnonzero(dv > 1.2)
            if len(hit):
                rts.append(hit[0] / HZ)
    speeds = np.concatenate([np.hypot(*vels[p][m.inplay].T) for p in m.pos if p not in m.keepers])
    speeds = speeds[~np.isnan(speeds)]
    return dict(reaction_s=np.median(rts) if rts else math.nan,
                reaction_p25=np.percentile(rts, 25) if rts else math.nan,
                reaction_p75=np.percentile(rts, 75) if rts else math.nan,
                sprint_share=float(np.mean(speeds > 7.0)),
                stand_share=float(np.mean(speeds < 1.0)))


def orientation(m, dirs):
    """only the engine knows the torso; for real data these are blank."""
    out = dict(face_ball=math.nan, open_body_at_receive=math.nan, scans_per_10s=math.nan,
               turn_rate_deg_s=math.nan)
    if not m.has_facing:
        return out
    face_ball, opens, scans, turn = [], [], [], []
    for p in m.pos:
        if p in m.keepers:
            continue
        b = m.body[p]
        x = m.pos[p]
        ok = m.inplay & ~np.isnan(b) & ~np.isnan(x[:, 0])
        idx = np.flatnonzero(ok)[::5]
        to_ball = np.arctan2(m.ball[idx, 1] - x[idx, 1], m.ball[idx, 0] - x[idx, 0])
        face_ball.extend(np.abs(angdiff(b[idx], to_ball)) < math.radians(45))
        db = np.abs(angdiff(b[1:], b[:-1])) * HZ
        turn.extend(db[ok[1:] & ok[:-1]])
    for ps in m.passes:
        if not ps["complete"]:
            continue
        r, f1 = ps["toucher"], ps["f1"]
        if r not in m.body or r in m.keepers or f1 < 250:
            continue
        b = m.body[r]
        if np.isnan(b[f1]):
            continue
        # open body: torso within 90 degrees of the attacking direction as the ball arrives
        goal_dir = 0.0 if dirs[ps["team"]][f1] > 0 else math.pi
        opens.append(abs(angdiff(b[f1], goal_dir)) < math.radians(90))
        # scans: in the 10 s before the pass is released, turns of the torso to > 60 degrees off the ball line
        x = m.pos[r]
        seg = range(max(0, ps["f0"] - 250), ps["f0"])
        off = []
        for f in seg:
            if np.isnan(b[f]) or np.isnan(x[f, 0]):
                off.append(False)
                continue
            tb = math.atan2(m.ball[f, 1] - x[f, 1], m.ball[f, 0] - x[f, 0])
            off.append(abs(angdiff(b[f], tb)) > math.radians(60))
        off = np.array(off, int)
        scans.append(int(np.sum(np.diff(off) == 1)) * 250 / max(1, len(off)))
    out.update(face_ball=float(np.mean(face_ball)) if face_ball else math.nan,
               open_body_at_receive=float(np.mean(opens)) if opens else math.nan,
               scans_per_10s=float(np.mean(scans)) if scans else math.nan,
               turn_rate_deg_s=float(np.degrees(np.median(turn))) if turn else math.nan)
    return out


# ------------------------------------------------------------------------------------------------- layer 3

BALL_SPEED = 15.0    # m/s, a firm ground pass
RUN_SPEED = 7.0      # m/s, an opponent's top speed
RUN_DELAY = 0.7      # s, his reaction plus turn


def lane_margin(src, dst, opps):
    """seconds the ball beats the best-placed opponent to any point of the lane (negative: he gets there first).
    A simplified Spearman interception model, the core of pitch control."""
    d = dst - src
    dl = np.hypot(*d)
    if dl < 1e-3:
        return 5.0
    s = np.linspace(0.15, 1.0, 12)
    pts = src + np.outer(s, d)
    tb = s * dl / BALL_SPEED
    best = 5.0
    for o in opps:
        to = RUN_DELAY + np.hypot(*(pts - o).T) / RUN_SPEED
        best = min(best, float(np.min(to - tb)))
    return best


FEATURES = ["distance", "gain", "lane_safety", "receiver_space", "receiver_run", "turn_needed"]
FEATURE_HELP = {
    "distance": "pass length, metres",
    "gain": "metres the ball moves toward the opponent goal",
    "lane_safety": "seconds the ball beats the best interceptor (clipped to +-2)",
    "receiver_space": "metres from the receiver to his nearest opponent",
    "receiver_run": "receiver's speed toward the opponent goal, m/s",
    "turn_needed": "degrees the passer must turn from his facing to the pass",
}


def option_features(m, dirs, ps):
    f0 = ps["f0"]
    st = frame_state(m, f0)
    if ps["passer"] not in st:
        return None
    src, sv = st[ps["passer"]]
    team = ps["team"]
    ad = dirs[team][f0]
    opps = [x for p, (x, v) in st.items() if m.team[p] != team]
    face = facing(m, ps["passer"], f0, sv)
    opts, feats = [], []
    for p, (x, v) in st.items():
        if m.team[p] != team or p == ps["passer"] or p in m.keepers and np.hypot(*(x - src)) > 40:
            continue
        d = x - src
        dist = float(np.hypot(*d))
        if dist < 2.0:
            continue
        near = min((np.hypot(*(x - o)) for o in opps), default=30.0)
        turn = abs(math.degrees(angdiff(math.atan2(d[1], d[0]), face))) if not math.isnan(face) else 90.0
        feats.append([dist, d[0] * ad, float(np.clip(lane_margin(src, x, opps), -2, 2)), min(near, 20.0),
                      v[0] * ad, turn])
        opts.append(p)
    if len(opts) < 2:
        return None
    # intended receiver: the teammate nearest to where the ball was next touched
    end = m.ball[ps["f1"]]
    if np.isnan(end[0]):
        return None
    st1 = frame_state(m, ps["f1"])
    best = min((p for p in opts if p in st1), key=lambda p: np.hypot(*(st1[p][0] - end)), default=None)
    if best is None:
        return None
    return opts, np.array(feats), opts.index(best)


def fit_choice(samples):
    """conditional logit: P(option j) = exp(w . z_j) / sum_k exp(w . z_k), z standardised over all options.
    Returns weights, standard errors (inverse Hessian), and how often the top-scored option was the one taken."""
    allx = np.concatenate([s[1] for s in samples])
    mu, sd = allx.mean(0), allx.std(0) + 1e-9
    Z = [((s[1] - mu) / sd, s[2]) for s in samples]

    def nll(w):
        tot, g = 0.0, np.zeros_like(w)
        for z, c in Z:
            u = z @ w
            u -= u.max()
            e = np.exp(u)
            pr = e / e.sum()
            tot -= math.log(pr[c] + 1e-12)
            g -= z[c] - pr @ z
        return tot + 0.01 * w @ w, g + 0.02 * w

    r = minimize(nll, np.zeros(allx.shape[1]), jac=True, method="L-BFGS-B")
    w = r.x
    H = np.zeros((len(w), len(w)))
    hits, base, ll0 = 0, 0, 0.0
    for z, c in Z:
        u = z @ w
        e = np.exp(u - u.max())
        pr = e / e.sum()
        H += (z * pr[:, None]).T @ z - np.outer(pr @ z, pr @ z)
        hits += int(np.argmax(u) == c)
        base += int(np.argmin(z[:, 0]) == c)        # naive: always the nearest teammate
        ll0 += math.log(len(z))
    se = np.sqrt(np.diag(np.linalg.pinv(H + 0.02 * np.eye(len(w)))))
    return dict(weights=dict(zip(FEATURES, w.round(3).tolist())), se=dict(zip(FEATURES, se.round(3).tolist())),
                top1=hits / len(Z), nearest_baseline=base / len(Z), n=len(Z),
                pseudo_r2=1 - (r.fun) / ll0, mean_options=float(np.mean([len(z) for z, _ in Z])))


def release_model(m, dirs):
    """when does the carrier let the ball go? Each frame he holds the ball is a sample; the outcome is a pass
    starting within 0.4 s. Logistic on pressure, how good his best option is, and distance to goal."""
    X, y = [], []
    starts = {ps["f0"] for ps in m.passes}
    owners = []
    # possession spells: from a player's receiving touch to his release
    for a, b in zip(m.passes, m.passes[1:]):
        if a["complete"] and b["passer"] == a["toucher"] and b["f0"] > a["f1"]:
            owners.append((a["toucher"], a["f1"], b["f0"], a["team"]))
    for p, s, e, team in owners:
        for f in range(s, e + 1, 3):
            st = frame_state(m, f)
            if p not in st:
                continue
            x, v = st[p]
            opps = [q for q, (o, _) in st.items() if m.team[q] != team]
            mates = [(q, o) for q, (o, _) in st.items() if m.team[q] == team and q != p]
            if not opps or not mates:
                continue
            press = min(np.hypot(*(st[q][0] - x)) for q in opps)
            oxs = [st[q][0] for q in opps]
            best = max(lane_margin(x, o, oxs) for _, o in mates)
            goal = np.hypot(GOAL_X * dirs[team][f] - x[0], x[1])
            X.append([min(press, 15.0), np.clip(best, -2, 2), goal])
            y.append(int(e - f <= 10))
    if len(X) < 50:
        return None
    X, y = np.array(X), np.array(y)
    mu, sd = X.mean(0), X.std(0) + 1e-9
    Z = np.c_[np.ones(len(X)), (X - mu) / sd]

    def nll(w):
        u = Z @ w
        p = 1 / (1 + np.exp(-u))
        return -np.sum(y * np.log(p + 1e-12) + (1 - y) * np.log(1 - p + 1e-12)) + 0.01 * w @ w, \
            Z.T @ (p - y) + 0.02 * w

    r = minimize(nll, np.zeros(Z.shape[1]), jac=True, method="L-BFGS-B")
    hold = [e - s for _, s, e, _ in owners if e > s]
    return dict(weights=dict(zip(["bias", "pressure_m", "best_option_safety", "goal_distance"], r.x.round(3).tolist())),
                hold_s=float(np.median(hold)) / HZ if hold else math.nan, n=len(y))


# ------------------------------------------------------------------------------------------------- layer 4 extras

def off_ball(m, dirs):
    """how each outfield player follows the ball: slope of his position on the ball's position over the match,
    in his team's attacking frame. Real players drift ~0.6-0.8 of the ball's x and ~0.3-0.5 of its y."""
    kx, ky = [], []
    for p in m.pos:
        if p in m.keepers:
            continue
        x = m.pos[p]
        ad = dirs[m.team[p]]
        ok = m.inplay & ~np.isnan(x[:, 0]) & ~np.isnan(m.ball[:, 0])
        if ok.sum() < 500:
            continue
        px, bx = x[ok, 0] * ad[ok], m.ball[ok, 0] * ad[ok]
        py, by = x[ok, 1], m.ball[ok, 1]
        kx.append(np.polyfit(bx, px, 1)[0])
        ky.append(np.polyfit(by, py, 1)[0])
    return dict(follow_x=float(np.median(kx)), follow_y=float(np.median(ky)))


def pressing(m, dirs):
    """when a team receives the ball, how fast the nearest opponent closes: distance at reception and after 1.5 s,
    and how many opponents are within 10 m after 2 s."""
    d0, d15, crowd = [], [], []
    for ps in m.passes:
        if not ps["complete"] or ps["f1"] + 50 >= m.n:
            continue
        r = ps["toucher"]
        if r not in m.pos or r in m.keepers:
            continue
        f = ps["f1"]
        x0, x1, x2 = m.pos[r][f], m.pos[r][f + 38], m.pos[r][f + 50]
        if np.isnan(x0[0]) or np.isnan(x1[0]) or np.isnan(x2[0]):
            continue
        opp = [q for q in m.pos if m.team[q] != ps["team"] and q not in m.keepers]
        a = [np.hypot(*(m.pos[q][f] - x0)) for q in opp if not np.isnan(m.pos[q][f, 0])]
        b = [np.hypot(*(m.pos[q][f + 38] - x1)) for q in opp if not np.isnan(m.pos[q][f + 38, 0])]
        c = [np.hypot(*(m.pos[q][f + 50] - x2)) for q in opp if not np.isnan(m.pos[q][f + 50, 0])]
        if a and b and c:
            d0.append(min(a))
            d15.append(min(b))
            crowd.append(sum(1 for v in c if v < 10))
    return dict(press_dist_at_receive=float(np.median(d0)), press_dist_after_1_5s=float(np.median(d15)),
                opponents_within_10m_after_2s=float(np.mean(crowd)))


# ------------------------------------------------------------------------------------------------- report

def analyse(matches):
    res = {}
    samples, base = [], {}
    for m in matches:
        dirs = attack_dirs(m)
        r = {}
        r.update(movement_and_reaction(m, dirs))
        r.update(orientation(m, dirs))
        r.update(off_ball(m, dirs))
        r.update(pressing(m, dirs))
        cmp_ = [p["complete"] for p in m.passes]
        r["passes"] = len(m.passes)
        r["pass_completion"] = float(np.mean(cmp_)) if cmp_ else math.nan
        for ps in m.passes:
            o = option_features(m, dirs, ps)
            if o:
                samples.append(o)
        rel = release_model(m, dirs)
        if rel:
            r["release"] = rel
        res[m.name] = r
    return res, (fit_choice(samples) if len(samples) > 30 else None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--zf", nargs="*", default=[])
    ap.add_argument("--radar", nargs="*", default=[])
    ap.add_argument("--metrica")
    ap.add_argument("--json")
    a = ap.parse_args()
    groups = {}
    if a.zf:
        groups["HARIX"] = [load_zf(p) for p in a.zf]
    if a.radar:
        groups["radar"] = [load_zf(p) for p in a.radar]
    if a.metrica:
        groups["real (Metrica)"] = [load_metrica(a.metrica, g) for g in (1, 2)
                                    if os.path.exists(f"{a.metrica}/G{g}_Events.csv")]
    out = {}
    for name, ms in groups.items():
        per, choice = analyse(ms)
        out[name] = dict(matches=per, choice=choice)
    report(out)
    if a.json:
        json.dump(out, open(a.json, "w"), indent=1, default=float)


def _avg(per, key):
    v = [r[key] for r in per.values() if key in r and not (isinstance(r[key], float) and math.isnan(r[key]))]
    return float(np.mean(v)) if v else math.nan


ROWS = [
    ("movement", [("reaction_s", "reaction time after a pass, s (median)", 2),
                  ("sprint_share", "share of time sprinting (> 7 m/s)", 3),
                  ("stand_share", "share of time standing (< 1 m/s)", 3)]),
    ("orientation", [("face_ball", "torso within 45 deg of the ball", 2),
                     ("open_body_at_receive", "open body when the ball arrives", 2),
                     ("scans_per_10s", "scans in the 10 s before receiving", 2),
                     ("turn_rate_deg_s", "torso turn rate, deg/s (median)", 0)]),
    ("off the ball", [("follow_x", "follows the ball's x (slope)", 2),
                      ("follow_y", "follows the ball's y (slope)", 2),
                      ("press_dist_at_receive", "nearest opponent at reception, m", 1),
                      ("press_dist_after_1_5s", "nearest opponent 1.5 s later, m", 1),
                      ("opponents_within_10m_after_2s", "opponents within 10 m after 2 s", 2)]),
    ("passing", [("passes", "passes", 0), ("pass_completion", "completion", 2)]),
]


def report(out):
    names = list(out)
    w = 44
    print(f"{'':{w}}" + "".join(f"{n:>17}" for n in names))
    for sec, rows in ROWS:
        print(f"\n{sec.upper()}")
        for key, label, dp in rows:
            line = f"  {label:{w - 2}}"
            for n in names:
                v = _avg(out[n]["matches"], key)
                line += f"{'-' if math.isnan(v) else f'{v:.{dp}f}':>17}"
            print(line)
    print("\nTHINKING: the pass-choice equation (weights on standardised features; +: prefers more of it)")
    line = f"  {'':{w - 2}}"
    print(line + "".join(f"{n:>17}" for n in names))
    for fz in FEATURES:
        line = f"  {fz + ' (' + FEATURE_HELP[fz] + ')':{w - 2}}"[:w]
        for n in names:
            c = out[n]["choice"]
            cell = f"{c['weights'][fz]:+.2f}+-{c['se'][fz]:.2f}" if c else "-"
            line += f"{cell:>17}"
        print(line)
    for key, label in (("top1", "  model picks the real choice"), ("nearest_baseline", "  'nearest teammate' picks it"),
                       ("pseudo_r2", "  pseudo R2"), ("n", "  passes"), ("mean_options", "  options per pass")):
        line = f"{label:{w}}"
        for n in names:
            c = out[n]["choice"]
            line += f"{(f'{c[key]:.2f}' if c else '-'):>17}"
        print(line)
    print("\nRELEASE: when the carrier lets the ball go (logistic weights; +: more likely to pass now)")
    for n in names:
        rel = [r["release"] for r in out[n]["matches"].values() if "release" in r]
        if rel:
            ws = {k: np.mean([r["weights"][k] for r in rel]) for k in rel[0]["weights"]}
            print(f"  {n}: hold {np.mean([r['hold_s'] for r in rel]):.2f} s median; " +
                  ", ".join(f"{k} {v:+.2f}" for k, v in ws.items()))


if __name__ == "__main__":
    main()
