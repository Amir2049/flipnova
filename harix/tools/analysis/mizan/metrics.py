"""Every MIZAN number, one definition each (METRICS.md says the same in words). Kinematics are measured on a
common 10 Hz grid so 10 Hz broadcast tracking (SkillCorner) and 25 Hz tracking (IDSSE, HARIX) give comparable
speeds and accelerations. A number the source cannot give is NaN, never 0."""
import math

import numpy as np

import scout

KIN_HZ = 10.0
JUMP_MS = 12.5          # m/s; faster than the fastest sprinter, so only a reset or a glitch
SMOOTH = 5                 # samples at 10 Hz = 0.5 s
STAND_MS = 0.5             # m/s
HIACC_MS2 = 3.0            # m/s^2, tangential
TURN_DEG, TURN_WINDOW_S, TURN_MIN_SPEED = 45.0, 1.0, 2.0
PRESENT_SHARE = 0.5        # a player counts for per-player numbers when on the pitch this share of the track
OWN_ZONE_X = 10.5          # PPDA: the passing team's own 60% of a 105 m pitch, x measured toward their attack

# A grade is the time scale every source is measured at. Broadcast and optical tracking resolve half a second;
# a game radar (about 0.5 m per pixel) wobbles at that scale, so radar comparisons measure every source, real and
# HARIX included, at 1.3 s with the acceleration threshold scaled to match (radar_eval.py, synthetic radar).
GRADES = {"tracking": dict(SMOOTH=5, HIACC_MS2=3.0), "radar": dict(SMOOTH=13, HIACC_MS2=1.25)}
GRADE = "tracking"


def set_grade(name):
    global GRADE
    for k, v in GRADES[name].items():
        globals()[k] = v
    GRADE = name


def grade_key():
    return f"{GRADE}:{SMOOTH}:{HIACC_MS2}"


NAN = float("nan")
DIST_MAX = 5000            # samples kept per match per distribution (fixed-seed subsample)


# ------------------------------------------------------------------------------------------------ kinematics

def _grid10(m):
    return np.arange(0.0, m.n / scout.HZ, 1.0 / KIN_HZ)


def _resample(a, m, t10):
    """(n, k) at the match rate -> (len(t10), k) at 10 Hz, NaN where the nearest source sample is NaN"""
    t = np.arange(m.n) / scout.HZ
    near = np.clip(np.round(t10 * scout.HZ).astype(int), 0, m.n - 1)
    out = np.full((len(t10),) + a.shape[1:], np.nan)
    flat = a.reshape(m.n, -1)
    o = out.reshape(len(t10), -1)
    for c in range(flat.shape[1]):
        good = ~np.isnan(flat[:, c])
        if good.sum() >= 2:
            o[:, c] = np.interp(t10, t[good], flat[good, c])
        o[np.isnan(flat[near, c]), c] = np.nan
    return out


def _smooth_nan(a, k=None):
    """centred moving average over k samples (default SMOOTH, read at call time); NaN when any sample in the window
    is NaN or the window runs off the ends"""
    k = k or SMOOTH
    out = np.full(a.shape, np.nan)
    h = k // 2
    if len(a) < k:
        return out
    c = np.cumsum(np.insert(np.nan_to_num(a), 0, 0.0, axis=0), axis=0)
    bad = np.cumsum(np.insert(np.isnan(a).astype(int), 0, 0, axis=0), axis=0)
    s = (c[k:] - c[:-k]) / k
    nb = bad[k:] - bad[:-k]
    s[nb > 0] = np.nan
    out[h:len(a) - h] = s
    return out


def kinematics(m):
    """per player: dict(t10 mask arrays) speed (m/s), tacc (m/s^2, along the run), heading (rad), present, inplay,
    xy (smoothed positions, m)"""
    t10 = _grid10(m)
    inplay = _resample(m.inplay.astype(float)[:, None], m, t10)[:, 0] > 0.5
    out = {}
    for p, a in m.pos.items():
        x = _resample(a, m, t10)
        # a step faster than any human (kick-off and set-piece resets, tracking glitches) is a break, not a run
        jump = np.hypot(*np.diff(x, axis=0).T) * KIN_HZ > JUMP_MS
        x[np.r_[jump, False] | np.r_[False, jump]] = np.nan
        x = _smooth_nan(x)
        v = np.gradient(x, axis=0) * KIN_HZ
        speed = np.hypot(v[:, 0], v[:, 1])
        tacc = np.gradient(_smooth_nan(speed), axis=0) * KIN_HZ
        out[p] = dict(speed=speed, tacc=tacc, heading=np.arctan2(v[:, 1], v[:, 0]),
                      present=~np.isnan(speed), inplay=inplay, xy=x)
    return out


def _outfield(m, kin):
    """non-keepers present for PRESENT_SHARE of the observed time: samples where anyone at all is on the track.
    A radar read is blank in replays and menus; those samples say nothing about who played."""
    observed = np.zeros(len(_grid10(m)), bool)
    for k in kin.values():
        observed |= k["present"]
    need = PRESENT_SHARE * observed.sum()
    return [p for p in m.pos if p not in getattr(m, "keepers", set()) and kin[p]["present"].sum() >= need]


def player_km_per90(m, kin=None):
    kin = kin or kinematics(m)
    res = {}
    for p, k in kin.items():
        ok = k["present"]
        if ok.sum() == 0:
            continue
        km = np.sum(k["speed"][ok]) / KIN_HZ / 1000.0
        minutes = ok.sum() / KIN_HZ / 60.0
        res[p] = km / minutes * 90.0
    return res


def movement(m, kin):
    ps = _outfield(m, kin)
    if not ps:
        return dict(km_per90=NAN, stand_pct=NAN, hiacc_pct=NAN, dir_changes_per_min=NAN, top_speed_kmh=NAN)
    kmp = player_km_per90(m, kin)
    sp = np.concatenate([kin[p]["speed"][kin[p]["present"] & kin[p]["inplay"]] for p in ps])
    acc = np.concatenate([kin[p]["tacc"][kin[p]["inplay"] & ~np.isnan(kin[p]["tacc"])] for p in ps])
    lag = int(TURN_WINDOW_S * KIN_HZ)
    turns, mins = 0, 0.0
    for p in ps:
        k = kin[p]
        ok = k["present"] & k["inplay"] & (k["speed"] > TURN_MIN_SPEED)
        d = np.abs(scout.angdiff(k["heading"][lag:], k["heading"][:-lag]))
        hit = ok[lag:] & ok[:-lag] & (np.degrees(d) > TURN_DEG)
        turns += int(np.sum(hit[1:] & ~hit[:-1]) + (1 if len(hit) and hit[0] else 0))
        mins += np.sum(k["present"] & k["inplay"]) / KIN_HZ / 60.0
    top = [np.nanpercentile(kin[p]["speed"][kin[p]["present"]], 99) * 3.6 for p in ps]
    return dict(km_per90=float(np.mean([kmp[p] for p in ps])),
                stand_pct=float(np.mean(sp < STAND_MS)) if len(sp) else NAN,
                hiacc_pct=float(np.mean(np.abs(acc) > HIACC_MS2)) if len(acc) else NAN,
                dir_changes_per_min=turns / mins if mins > 0 else NAN,
                top_speed_kmh=float(np.mean(top)))


REACT_DV = 1.2            # m/s: a clear change of what a player was doing
REACT_WINDOW_S = 2.0
REACT_RADIUS_M = 35.0


def _first_change(vel, f0, w):
    """frames until velocity leaves its value just before f0 by more than REACT_DV; w + 1 if it never does"""
    with np.errstate(invalid="ignore"):
        pre = vel[f0 - 6:f0 - 1]
        v0 = np.nanmean(pre, 0) if (~np.isnan(pre[:, 0])).any() else np.full(2, np.nan)
    if np.isnan(v0).any():
        return None
    dv = np.hypot(*(vel[f0:f0 + w + 1] - v0).T)
    hit = np.flatnonzero(dv > REACT_DV)
    return int(hit[0]) if len(hit) else w + 1


def reaction_latency(m, kin=None):
    """How long players take to answer a pass, net of how often they change what they do anyway.

    After each pass, for every outfield player near the ball, the wait until his velocity clearly changes is the
    sooner of two clocks: his background changes and his answer to the pass. The same wait measured at moments
    with no pass around gives the background alone. Assuming the two clocks run independently, the survival of
    "no answer yet" is S_pass / S_background, so the answer's distribution is R(L) = 1 - S_pass(L) / S_bg(L).
    Latency = the lag where R reaches half its value at REACT_WINDOW_S: the median answer of those who answer.
    NaN without passes or when passes draw no answer above background."""
    hz = scout.HZ
    w = int(REACT_WINDOW_S * hz)
    passes = [p["f0"] for p in getattr(m, "passes", []) if 10 <= p["f0"] < m.n - w - 1]
    if len(passes) < 10:
        return NAN
    keepers = getattr(m, "keepers", set())
    vel = {p: np.gradient(_smooth_nan(a, 3), axis=0) * hz for p, a in m.pos.items() if p not in keepers}
    passers = {p["f0"]: p.get("passer") for p in m.passes}

    def waits(frames, skip):
        out = []
        for f0 in frames:
            for p, v in vel.items():
                if p == skip.get(f0):
                    continue
                x = m.pos[p][f0]
                if np.isnan(x[0]) or np.isnan(m.ball[f0][0]) or np.hypot(*(x - m.ball[f0])) > REACT_RADIUS_M:
                    continue
                t = _first_change(v, f0, w)
                if t is not None:
                    out.append(t)
        return np.array(out)

    near = np.zeros(m.n, bool)                       # control moments: in play, no pass from 0.5 s before to w after
    for f in passes:
        near[max(0, f - w - 1):f + int(0.5 * hz) + 1] = True
    inplay = getattr(m, "inplay", np.ones(m.n, bool))
    cand = np.flatnonzero(~near & inplay)
    cand = cand[(cand >= 10) & (cand < m.n - w - 1)]
    if len(cand) < 10:
        return NAN
    ctrl = cand[np.linspace(0, len(cand) - 1, min(len(cand), 4 * len(passes))).astype(int)]
    wp, wc = waits(passes, passers), waits(ctrl, {})
    if len(wp) < 20 or len(wc) < 20:
        return NAN
    lags = np.arange(w + 1)
    s_pass = np.array([np.mean(wp > L) for L in lags])
    s_bg = np.array([np.mean(wc > L) for L in lags])
    with np.errstate(divide="ignore", invalid="ignore"):
        r = 1.0 - np.where(s_bg > 0.02, s_pass / s_bg, np.nan)
    r = np.fmax.accumulate(np.nan_to_num(r, nan=0.0))         # a distribution function never falls
    if r[-1] < 0.05:
        return NAN
    half = np.flatnonzero(r >= 0.5 * r[-1])[0]
    return float(half / hz)


# ------------------------------------------------------------------------------------------------ decisions, shape

def _dirs(m):
    """attack direction per team and frame. scout.attack_dirs also guesses the keepers; a loader that knows them
    (from the source's own roles) keeps its own."""
    known = set(getattr(m, "keepers", set()))
    try:
        d = scout.attack_dirs(m)
    except Exception:
        d = None
    if known:
        m.keepers = known
    return d


def decisions(m, dirs):
    r = dict(reaction_s=NAN, pass_completion=NAN, lane_weight=NAN, pass_speed_ms=NAN)
    if not m.passes:
        return r
    r["pass_completion"] = float(np.mean([p["complete"] for p in m.passes]))
    if dirs is not None:
        r["reaction_s"] = reaction_latency(m)
        samples = [o for o in (scout.option_features(m, dirs, ps) for ps in m.passes) if o]
        if len(samples) > 30:
            r["lane_weight"] = float(scout.fit_choice(samples)["weights"]["lane_safety"])
    w = int(0.4 * scout.HZ)
    sp = []
    for p in m.passes:
        a, b = m.ball[p["f0"]], m.ball[min(m.n - 1, p["f0"] + w)]
        if p["f1"] - p["f0"] >= w and not (np.isnan(a[0]) or np.isnan(b[0])):
            sp.append(np.hypot(*(b - a)) / (w / scout.HZ))
    r["pass_speed_ms"] = float(np.median(sp)) if sp else NAN
    return r


def _possession(m):
    """team in possession per frame: the team of the latest pass released at or before it; -1 before the first"""
    own = np.full(m.n, -1)
    for p in sorted(m.passes, key=lambda p: p["f0"]):
        own[p["f0"]:] = p["team"]
    return own


def shape(m, dirs):
    r = dict(team_length_in_m=NAN, team_length_out_m=NAN, follow_x=NAN)
    if not m.passes:
        return r
    own = _possession(m)
    keep = getattr(m, "keepers", set())
    lin, lout = [], []
    for team in (0, 1):
        ps = [p for p in m.pos if m.team[p] == team and p not in keep]
        xs = np.stack([m.pos[p][:, 0] for p in ps], 1)
        cnt = np.sum(~np.isnan(xs), 1)
        ok = m.inplay & (cnt >= 8) & (own >= 0)
        length = np.nanmax(np.where(ok[:, None], xs, np.nan), 1) - np.nanmin(np.where(ok[:, None], xs, np.nan), 1) \
            if ok.any() else np.full(m.n, np.nan)
        lin.append(length[ok & (own == team)])
        lout.append(length[ok & (own != team)])
    lin, lout = np.concatenate(lin), np.concatenate(lout)
    r["team_length_in_m"] = float(np.mean(lin)) if len(lin) else NAN
    r["team_length_out_m"] = float(np.mean(lout)) if len(lout) else NAN
    if dirs is not None:
        try:
            r["follow_x"] = float(scout.off_ball(m, dirs)["follow_x"])
        except Exception:
            pass
    return r


# ------------------------------------------------------------------------------------------------ tempo, events

def tempo(m, dirs):
    r = dict(ball_in_play_pct=NAN, ppda=NAN)
    period = getattr(m, "period", None)
    live = (period > 0) if period is not None else np.ones(m.n, bool)
    if getattr(m, "inplay_known", True) and live.any():
        r["ball_in_play_pct"] = float(np.mean(m.inplay[live]))
    pr = [e for e in m.events if e.kind == "pressure"]
    if pr and dirs is not None:
        frame = lambda e: int(np.clip(round(e.t * scout.HZ), 0, m.n - 1))
        own_half = lambda e, team: not math.isnan(e.x) and e.x * dirs[team][frame(e)] < OWN_ZONE_X
        passes = sum(1 for e in m.events if e.kind == "pass" and own_half(e, e.team))
        acts = sum(1 for e in m.events if e.kind in ("pressure", "foul") and own_half(e, 1 - e.team))
        r["ppda"] = passes / acts if acts else NAN
    return r


EVENT_COUNTS = dict(shots="shot", fouls="foul", cards="card", corners="corner", offsides="offside",
                    aerials="aerial", free_kicks="free_kick", penalties="penalty")


def events(m):
    per90 = 90.0 / m.minutes if m.minutes > 0 else NAN
    r = {}
    if m.events:
        reported = getattr(m, "reported_kinds", None) or {e.kind for e in m.events}
        count = lambda kind: sum(1 for e in m.events if e.kind == kind) if kind in reported else NAN
        shots = count("shot")
        shot_out = [e.outcome for e in m.events if e.kind == "shot"]
        # a source that marks shots but not where they went (SkillCorner) leaves the share unknown
        on = sum(1 for o in shot_out if o in ("on_target", "goal")) \
            if "shot" in reported and any(o is not None for o in shot_out) else NAN
        saves = count("save")
        to = [e.outcome == "success" for e in m.events if e.kind == "take_on"]
        take_on = float(np.mean(to)) if to else NAN
    elif m.totals:
        count = lambda kind: m.totals.get(kind, NAN)
        shots, on, saves, take_on = count("shot"), count("on_target"), count("save"), NAN
    else:
        count = lambda kind: NAN
        shots = on = saves = take_on = NAN
    for name, kind in EVENT_COUNTS.items():
        r[name] = count(kind) * per90
    r["on_target_pct"] = on / shots if shots and not math.isnan(shots) else NAN
    # more saves than shots on target means the source's counts disagree: unknown, not above 100%
    r["save_pct"] = saves / on if on and not math.isnan(on) and saves <= on else NAN
    r["take_on_success"] = take_on
    return r


def compute(m, kin=None):
    kin = kin or kinematics(m)
    dirs = _dirs(m)
    r = {}
    r.update(movement(m, kin))
    r.update(decisions(m, dirs))
    r.update(shape(m, dirs))
    r.update(tempo(m, dirs))
    r.update(events(m))
    from mizan import openmetrics
    r.update(openmetrics.metabolic(m, kin, _outfield(m, kin)))
    r.update(openmetrics.space(m, dirs, _possession(m)))
    return r


def distributions(m, kin=None):
    """samples to compare whole distributions, not only means: outfield in-play speeds (m/s), pass lengths (m,
    release to next touch) and pass speeds over the first 0.4 s (m/s)"""
    kin = kin or kinematics(m)
    rng = np.random.default_rng(0)
    cut = lambda v: v if len(v) <= DIST_MAX else rng.choice(v, DIST_MAX, replace=False)
    ps = _outfield(m, kin)
    sp = np.concatenate([kin[p]["speed"][kin[p]["present"] & kin[p]["inplay"]] for p in ps]) if ps else np.array([])
    pl, pv = [], []
    w = int(0.4 * scout.HZ)
    for p in m.passes:
        a, b = m.ball[p["f0"]], m.ball[p["f1"]]
        if not (np.isnan(a[0]) or np.isnan(b[0])):
            pl.append(float(np.hypot(*(b - a))))
        c = m.ball[min(m.n - 1, p["f0"] + w)]
        if p["f1"] - p["f0"] >= w and not (np.isnan(a[0]) or np.isnan(c[0])):
            pv.append(float(np.hypot(*(c - a)) / (w / scout.HZ)))
    return dict(speed=cut(sp[~np.isnan(sp)]), pass_length=np.array(pl), pass_speed=np.array(pv))
