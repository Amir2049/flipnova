"""TURING: a classifier two-sample test for football movement.

MIZAN compares one average at a time. TURING asks the whole question at once: cut every match into 10 s clips of
one team (speeds, accelerations, turning, shape, spacing, how together they move), train a classifier to tell
which source a clip came from, and score it on matches it never saw. AUC 0.5 means it cannot tell: the game moves
like the target. Higher means it can, and the features whose shuffling hurts it most say what gives the game away.

Splits are always by match: clips of one match share its pace and weather, and a classifier that saw some of them in
training would recognise the match, not the football (tests/test_turing.py checks this).

  python3 turing.py --idsse <dir> --skc-tracking <dir> --skc-matches <dir> --harix run_*/track.txt \
      [--pes pes_*.txt] [--cache <dir>] [--jobs 3] [--md out.md] [--json out.json]
"""
import argparse
import glob
import hashlib
import json
import math
import os
import sys
import traceback

import numpy as np

from mizan import metrics

WIN_S = 10.0
MIN_PLAYERS = 8
MIN_SHARE = 0.8          # of a clip: in play, and each counted player present
TURN_MIN_SPEED = 2.0     # m/s at both ends of a step for its heading change to count

FEATURES = ("speed_p50", "speed_p90", "stand_share", "acc_p90", "hiacc_share", "turn_rate", "speed_spread",
            "width", "length", "spread", "centre_speed", "together", "nn_mate", "nn_opp")


def _arrays(m):
    """10 Hz smoothed positions and velocities per player, as MIZAN's kinematics measures them"""
    t10 = metrics._grid10(m)
    inplay = metrics._resample(m.inplay.astype(float)[:, None], m, t10)[:, 0] > 0.5
    xy, vel = {}, {}
    for p, a in m.pos.items():
        x = metrics._resample(a, m, t10)
        jump = np.hypot(*np.diff(x, axis=0).T) * metrics.KIN_HZ > metrics.JUMP_MS
        x[np.r_[jump, False] | np.r_[False, jump]] = np.nan
        x = metrics._smooth_nan(x)
        xy[p] = x
        vel[p] = np.gradient(x, axis=0) * metrics.KIN_HZ
    return inplay, xy, vel


def _team_windows(team, opp, inplay, xy, vel, w):
    P = np.stack([xy[p] for p in team])                  # (k, T, 2)
    V = np.stack([vel[p] for p in team])
    O = np.stack([xy[p] for p in opp]) if opp else np.full((1,) + P.shape[1:], np.nan)
    S = np.hypot(V[..., 0], V[..., 1])
    with np.errstate(invalid="ignore"):
        A = np.gradient(metrics._smooth_nan(S.T), axis=0).T * metrics.KIN_HZ
    H = np.arctan2(V[..., 1], V[..., 0])
    T = P.shape[1]
    rows = []
    for s in range(0, T - w + 1, w):
        sl = slice(s, s + w)
        if inplay[sl].mean() < MIN_SHARE:
            continue
        here = (~np.isnan(S[:, sl])).mean(1) >= MIN_SHARE
        if here.sum() < MIN_PLAYERS:
            continue
        p, v, sp, ac, hd = P[here, sl], V[here, sl], S[here, sl], np.abs(A[here, sl]), H[here, sl]
        o = O[:, sl]
        with np.errstate(invalid="ignore"), _quiet():
            dh = np.abs(np.angle(np.exp(1j * np.diff(hd, axis=1))))
            moving = (sp[:, 1:] > TURN_MIN_SPEED) & (sp[:, :-1] > TURN_MIN_SPEED)
            turn = np.nanmean(np.where(moving, dh, np.nan)) * metrics.KIN_HZ if moving.any() else np.nan
            c = np.nanmean(p, 0)                                     # (w, 2)
            cv = np.gradient(c, axis=0) * metrics.KIN_HZ
            cs = np.hypot(cv[:, 0], cv[:, 1])
            cos = (v[..., 0] * cv[None, :, 0] + v[..., 1] * cv[None, :, 1]) / (sp * cs[None] + 1e-9)
            ok = (sp > 1.0) & (cs[None] > 0.5)
            together = np.nanmean(np.where(ok, cos, np.nan)) if ok.any() else np.nan
            dm = np.hypot(p[:, None, :, 0] - p[None, :, :, 0], p[:, None, :, 1] - p[None, :, :, 1])
            dm[np.arange(len(p)), np.arange(len(p))] = np.nan
            do = np.hypot(p[:, None, :, 0] - o[None, :, :, 0], p[:, None, :, 1] - o[None, :, :, 1])
            rows.append([
                np.nanpercentile(sp, 50), np.nanpercentile(sp, 90), np.nanmean(sp < metrics.STAND_MS),
                np.nanpercentile(ac, 90), np.nanmean(ac > metrics.HIACC_MS2), turn,
                np.nanmean(np.nanstd(sp, 0)),
                np.nanmean(np.nanmax(p[..., 1], 0) - np.nanmin(p[..., 1], 0)),
                np.nanmean(np.nanmax(p[..., 0], 0) - np.nanmin(p[..., 0], 0)),
                np.nanmean(np.hypot(p[..., 0] - c[None, :, 0], p[..., 1] - c[None, :, 1])),
                np.nanmean(cs), together,
                np.nanmean(np.nanmin(dm, 1)), np.nanmean(np.nanmin(do, 1)),
            ])
    return rows


class _quiet:
    def __enter__(self):
        import warnings
        self.w = warnings.catch_warnings()
        self.w.__enter__()
        warnings.simplefilter("ignore", RuntimeWarning)

    def __exit__(self, *a):
        self.w.__exit__(*a)


def window_features(m, win_s=WIN_S):
    """(clips, len(FEATURES)): one row per team per 10 s of play with at least 8 outfield players on the track.
    Nothing depends on which way the pitch faces."""
    inplay, xy, vel = _arrays(m)
    keep = getattr(m, "keepers", set())
    w = int(round(win_s * metrics.KIN_HZ))
    rows = []
    for t in (0, 1):
        team = [p for p in m.pos if m.team[p] == t and p not in keep]
        opp = [p for p in m.pos if m.team[p] != t and p not in keep]
        if len(team) >= MIN_PLAYERS:
            rows += _team_windows(team, opp, inplay, xy, vel, w)
    return np.array(rows, float).reshape(-1, len(FEATURES))


# ------------------------------------------------------------------------------------------------ the test

def _weights(names):
    """every match counts the same, whatever its length"""
    u, inv, cnt = np.unique(names, return_inverse=True, return_counts=True)
    return 1.0 / cnt[inv]


def _auc(y, p, w):
    from sklearn.metrics import roc_auc_score
    return float(roc_auc_score(y, p, sample_weight=w))


def c2st(a, b, seed=0, folds=5, boot=400, importance=True):
    """a, b: lists of (match name, clips array). Returns auc with a 95% interval from resampling matches, and
    importance: [(feature, AUC lost when it is shuffled, median in a, median in b)] most telling first."""
    from sklearn.ensemble import HistGradientBoostingClassifier
    from sklearn.model_selection import StratifiedGroupKFold

    a = [(n, x) for n, x in a if len(x)]
    b = [(n, x) for n, x in b if len(x)]
    k = min(folds, len(a), len(b))
    if k < 2:
        raise ValueError("TURING needs at least two matches on each side")
    X = np.concatenate([x for _, x in a] + [x for _, x in b])
    y = np.r_[np.zeros(sum(len(x) for _, x in a)), np.ones(sum(len(x) for _, x in b))]
    g = np.array([f"a:{n}" for n, x in a for _ in range(len(x))] + [f"b:{n}" for n, x in b for _ in range(len(x))])
    w = _weights(g)
    w = w / np.where(y == 0, w[y == 0].sum(), w[y == 1].sum())

    p = np.full(len(y), np.nan)
    models = []
    for tr, te in StratifiedGroupKFold(k, shuffle=True, random_state=seed).split(X, y, g):
        clf = HistGradientBoostingClassifier(max_iter=200, learning_rate=0.05, max_leaf_nodes=15,
                                             l2_regularization=1.0, random_state=seed)
        clf.fit(X[tr], y[tr], sample_weight=w[tr])
        p[te] = clf.predict_proba(X[te])[:, 1]
        models.append((clf, te))
    auc = _auc(y, p, w)

    rng = np.random.default_rng(seed)
    groups = {c: np.unique(g[y == c]) for c in (0, 1)}
    idx = {name: np.where(g == name)[0] for name in np.unique(g)}
    boots = []
    for _ in range(boot):
        pick = np.concatenate([idx[n] for c in (0, 1) for n in rng.choice(groups[c], len(groups[c]))])
        yy = y[pick]
        if yy.min() == yy.max():
            continue
        boots.append(_auc(yy, p[pick], w[pick]))
    lo, hi = np.percentile(boots, [2.5, 97.5]) if boots else (math.nan, math.nan)

    imp = []
    for j, name in enumerate(FEATURES if importance else ()):
        pj = p.copy()
        for clf, te in models:
            Xs = X[te].copy()
            Xs[:, j] = rng.permutation(Xs[:, j])
            pj[te] = clf.predict_proba(Xs)[:, 1]
        with _quiet():
            imp.append((name, auc - _auc(y, pj, w), float(np.nanmedian(X[y == 0, j])), float(np.nanmedian(X[y == 1, j]))))
    imp.sort(key=lambda r: -r[1])
    return dict(auc=auc, auc_lo=float(lo), auc_hi=float(hi), matches_a=len(a), matches_b=len(b),
                clips_a=int((y == 0).sum()), clips_b=int((y == 1).sum()), importance=imp)


def null_aucs(a, b, n=40, seed=0):
    """AUCs with the match labels shuffled (same counts on each side): what TURING scores when there is nothing
    to find. p = share of these at or above the real AUC."""
    rng = np.random.default_rng(seed)
    pool = list(a) + list(b)
    out = []
    for i in range(n):
        o = rng.permutation(len(pool))
        aa, bb = [pool[j] for j in o[:len(a)]], [pool[j] for j in o[len(a):]]
        out.append(c2st(aa, bb, seed=i, boot=0, importance=False)["auc"])
    return np.array(out)


# ------------------------------------------------------------------------------------------------ real sources

def _version():
    """hash of what a clip's numbers depend on: the feature code and MIZAN's kinematics, not the test around them"""
    import inspect
    h = hashlib.sha1(repr((FEATURES, WIN_S, MIN_PLAYERS, MIN_SHARE, TURN_MIN_SPEED)).encode())
    for f in (_arrays, _team_windows, window_features):
        h.update(inspect.getsource(f).encode())
    from mizan import jobs
    h.update(jobs.CODE_VERSION.encode())
    return h.hexdigest()[:12]


def _job(args):
    """(group, name, paths, kind, extra, cache, grade) -> (group, name, clips list or None, error)"""
    group, name, paths, kind, extra, cache, grade = args
    try:
        from mizan import harix_loader, idsse_loader, skillcorner_loader
        metrics.set_grade(grade)
        h = hashlib.sha1((_version() + metrics.grade_key()).encode())
        for q in paths:
            st = os.stat(q)
            h.update(f"{os.path.abspath(q)}:{st.st_size}:{st.st_mtime_ns}".encode())
        f = os.path.join(cache, "turing", h.hexdigest()[:16] + ".json") if cache else None
        if f and os.path.exists(f):
            return group, name, json.load(open(f)), None
        if kind == "skc":
            m = skillcorner_loader.load(extra, paths[0])
        elif kind == "idsse":
            m = idsse_loader.load(extra[0], extra[1])
        else:
            m = harix_loader.load(paths[0], None)
        x = window_features(m)
        r = np.where(np.isnan(x), None, np.round(x, 4)).tolist()
        if f:
            os.makedirs(os.path.dirname(f), exist_ok=True)
            json.dump(r, open(f + ".tmp", "w"))
            os.replace(f + ".tmp", f)
        return group, name, r, None
    except Exception:
        return group, name, None, traceback.format_exc(limit=3)


def _clips(r):
    return np.array([[math.nan if v is None else v for v in row] for row in r], float).reshape(-1, len(FEATURES))


def render(tests):
    out = ["# TURING: can a classifier tell them apart?", "",
           "AUC 0.5 = cannot tell (moves like the target); 1.0 = always can. Interval: 95%, resampling matches.", "",
           "| test | matches | clips | AUC | 95% |", "|---|---|---|---|---|"]
    for name, r in tests:
        out.append(f"| {name} | {r['matches_a']} vs {r['matches_b']} | {r['clips_a']} vs {r['clips_b']} | "
                   f"{r['auc']:.2f} | {r['auc_lo']:.2f}–{r['auc_hi']:.2f} |")
    for name, r in tests:
        a, b = name.split(" vs ")
        out += ["", f"## {name}: what gives it away", "",
                f"| feature | AUC lost when shuffled | {a} median | {b} median |", "|---|---|---|---|"]
        for f, d, ma, mb in r["importance"][:6]:
            out.append(f"| {f} | {d:+.3f} | {ma:.3g} | {mb:.3g} |")
    return "\n".join(out) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--skc-tracking")
    ap.add_argument("--skc-matches")
    ap.add_argument("--idsse")
    ap.add_argument("--harix", nargs="*", default=[])
    ap.add_argument("--pes", nargs="*", default=[])
    ap.add_argument("--grade", choices=sorted(metrics.GRADES))
    ap.add_argument("--cache")
    ap.add_argument("--jobs", type=int, default=1)
    ap.add_argument("--timeout", type=int, default=2400)
    ap.add_argument("--md")
    ap.add_argument("--json")
    a = ap.parse_args(argv)
    grade = a.grade or ("radar" if a.pes else "tracking")
    jobs = []
    if a.skc_tracking:
        for t in sorted(glob.glob(os.path.join(a.skc_tracking, "*.jsonl"))):
            mid = os.path.basename(t)[:-6]
            jobs.append(("skc", f"skc {mid}", [t], "skc", os.path.join(a.skc_matches, mid)))
    if a.idsse:
        for q in sorted(glob.glob(os.path.join(a.idsse, "DFL_04_03_positions_raw_observed_*.xml"))):
            mid = q.rsplit("-", 1)[-1][:-4]
            jobs.append(("idsse", f"idsse {mid}", [q], "idsse", (mid, a.idsse)))
    jobs += [("harix", t, [t], "harix", None) for t in a.harix]
    jobs += [("pes", t, [t], "harix", None) for t in a.pes]
    jobs = [j + (a.cache, grade) for j in jobs]
    got = {}
    if a.jobs > 1 and len(jobs) > 1:
        from mizan.jobs import run_jobs
        results = run_jobs(_job, jobs, a.jobs, a.timeout)
    else:
        results = (_job(j) for j in jobs)
    for group, name, r, err in results:
        if err:
            print(f"[turing] {name}: {err.strip().splitlines()[-1]}", file=sys.stderr)
            continue
        got.setdefault(group, []).append((name, _clips(r)))
        print(f"[turing] {name}: {len(r)} clips", file=sys.stderr)
    real = got.get("skc", []) + got.get("idsse", [])
    plan = [("skc vs idsse", got.get("skc"), got.get("idsse")),       # the floor: two real sources
            ("idsse vs harix", got.get("idsse"), got.get("harix")),
            ("real vs harix", real or None, got.get("harix")),
            ("pes vs harix", got.get("pes"), got.get("harix"))]
    tests = []
    for name, x, y in plan:
        if x and y and len(x) >= 2 and len(y) >= 2:
            tests.append((name, c2st(x, y)))
    md = render(tests)
    if a.md:
        open(a.md, "w").write(md)
    if a.json:
        json.dump({n: r for n, r in tests}, open(a.json, "w"), indent=1)
    sys.stdout.write(md)


if __name__ == "__main__":
    main()
