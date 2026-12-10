"""Hard proofs that TURING finds real differences and only real ones. Each check has its bar written down before
the run; the report says PASS or FAIL per check, with the numbers.

  1. Nothing to find (real vs real): split the real matches of one source into two random halves, five times.
     Bar: every AUC < 0.65 and inside the shuffled-label spread (p > 0.05). A tool that "finds" a difference here
     invents them.
  2. Dose response, pace: take HARIX matches, split them in two, and speed one half up by a known factor (time
     stretch: every speed x s, every acceleration x s^2). Bar: s = 1.00 AUC < 0.65; s = 1.10 AUC > 0.80; AUC never
     falls by more than 0.05 as s grows; at s >= 1.10 the top giveaway is a speed or acceleration feature.
  3. Dose response, twitch: add small, quick wobble to one half (moving-average-smoothed noise over 0.3 s, so it
     reads as fidgety running, not as a teleport). Bar: 0 m AUC < 0.65; 0.3 m AUC > 0.80; the top giveaway is
     turning or acceleration.
  4. The verdict itself: real vs HARIX, with its shuffled-label p-value.

  python3 turing_proof.py --harix run_*/track.txt --skc-tracking <dir> --skc-matches <dir> [--idsse <dir>]
      --cache <dir> [--md out.md]
"""
import argparse
import copy
import glob
import os
import sys

import numpy as np

import turing
from mizan import harix_loader

SPEED_FEATS = {"speed_p50", "speed_p90", "stand_share", "acc_p90", "hiacc_share", "centre_speed", "speed_spread"}
TWITCH_FEATS = {"turn_rate", "acc_p90", "hiacc_share"}


def stretch(m, s):
    """the same match played s times faster"""
    n = int(m.n / s)
    t = np.arange(n) * s
    out = copy.copy(m)
    out.n = n
    out.pos = {}
    for p, a in m.pos.items():
        out.pos[p] = np.stack([np.interp(t, np.arange(m.n), a[:, k]) for k in (0, 1)], 1)
    out.inplay = m.inplay[np.clip(np.round(t).astype(int), 0, m.n - 1)]
    return out


def twitch(m, amp, seed):
    rng = np.random.default_rng(seed)
    k = 7                                             # 0.28 s at 25 Hz
    out = copy.copy(m)
    out.pos = {}
    for p, a in m.pos.items():
        e = rng.normal(0, amp * np.sqrt(k), a.shape)
        e = np.apply_along_axis(lambda c: np.convolve(c, np.ones(k) / k, mode="same"), 0, e)
        out.pos[p] = a + e
    return out


def _row(name, r, bar_ok, note=""):
    return f"| {name} | {r['matches_a']}/{r['matches_b']} ({r['clips_a']}/{r['clips_b']}) | {r['auc']:.2f} | " \
           f"{r['auc_lo']:.2f}–{r['auc_hi']:.2f} | " \
           f"{r['importance'][0][0] if r['importance'] else '—'} | {'PASS' if bar_ok else 'FAIL'} | {note} |"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--harix", nargs="+", required=True)
    ap.add_argument("--skc-tracking")
    ap.add_argument("--skc-matches")
    ap.add_argument("--idsse")
    ap.add_argument("--cache")
    ap.add_argument("--perms", type=int, default=40)
    ap.add_argument("--md")
    a = ap.parse_args(argv)
    lines = ["# TURING proofs", "", "| check | matches (clips) | AUC | 95% | top giveaway | bar | note |",
             "|---|---|---|---|---|---|---|"]
    verdicts = []

    def keep(name, r, ok, note=""):
        lines.append(_row(name, r, ok, note))
        verdicts.append(ok)
        print(lines[-1], file=sys.stderr, flush=True)

    # real clips (cached by turing.py runs)
    real = {}
    jobs = []
    if a.skc_tracking:
        for t in sorted(glob.glob(os.path.join(a.skc_tracking, "*.jsonl"))):
            mid = os.path.basename(t)[:-6]
            jobs.append(("skc", f"skc {mid}", [t], "skc", os.path.join(a.skc_matches, mid), a.cache, "tracking"))
    if a.idsse:
        for q in sorted(glob.glob(os.path.join(a.idsse, "DFL_04_03_positions_raw_observed_*.xml"))):
            mid = q.rsplit("-", 1)[-1][:-4]
            jobs.append(("idsse", f"idsse {mid}", [q], "idsse", (mid, a.idsse), a.cache, "tracking"))
    for j in jobs:
        g, name, r, err = turing._job(j)
        if not err:
            real.setdefault(g, []).append((name, turing._clips(r)))

    # 1. nothing to find
    rng = np.random.default_rng(1)
    for src, ms in real.items():
        if len(ms) < 4:
            continue
        for k in range(5):
            o = rng.permutation(len(ms))
            h = len(ms) // 2
            x, y = [ms[i] for i in o[:h]], [ms[i] for i in o[h:]]
            r = turing.c2st(x, y, seed=k)
            null = turing.null_aucs(x, y, n=a.perms, seed=100 + k)
            p = (1 + np.sum(null >= r["auc"])) / (1 + len(null))
            keep(f"1. {src} vs {src}, split {k + 1}", r, r["auc"] < 0.65 and p > 0.05, f"p = {p:.2f}")

    # 2 and 3 on HARIX, where we can plant a known change
    hm = [(t, harix_loader.load(t, None)) for t in a.harix]
    base = [(t, turing.window_features(m)) for t, m in hm]
    half = len(hm) // 2
    prev = None
    for s in (1.0, 1.02, 1.05, 1.10, 1.20):
        b = [(t + f"@x{s}", turing.window_features(stretch(m, s))) for t, m in hm[half:]]
        r = turing.c2st(base[:half], b)
        ok = True
        if s == 1.0:
            ok = r["auc"] < 0.65
        if s == 1.10:
            ok = r["auc"] > 0.80
        if s >= 1.10:
            ok = ok and r["importance"][0][0] in SPEED_FEATS
        if prev is not None and r["auc"] < prev - 0.05:
            ok = False
        prev = r["auc"]
        keep(f"2. pace x{s:.2f}", r, ok)
    prev = None
    for amp in (0.0, 0.05, 0.1, 0.2, 0.3):
        b = [(t + f"@tw{amp}", turing.window_features(twitch(m, amp, i))) for i, (t, m) in enumerate(hm[half:])]
        r = turing.c2st(base[:half], b)
        ok = True
        if amp == 0.0:
            ok = r["auc"] < 0.65
        if amp == 0.3:
            ok = r["auc"] > 0.80 and r["importance"][0][0] in TWITCH_FEATS
        if prev is not None and r["auc"] < prev - 0.05:
            ok = False
        prev = r["auc"]
        keep(f"3. twitch {amp:.2f} m", r, ok)

    # 4. the verdict
    allreal = real.get("skc", []) + real.get("idsse", [])
    if len(allreal) >= 2:
        r = turing.c2st(allreal, base)
        null = turing.null_aucs(allreal, base, n=a.perms)
        p = (1 + np.sum(null >= r["auc"])) / (1 + len(null))
        lines.append(_row("4. real vs HARIX", r, True, f"p = {p:.3f} (shuffled max {null.max():.2f})"))
        lines += ["", "| giveaway | AUC lost | real median | HARIX median |", "|---|---|---|---|"]
        lines += [f"| {f} | {d:+.3f} | {x:.3g} | {y:.3g} |" for f, d, x, y in r["importance"][:8]]
    lines += ["", f"checks passed: {sum(verdicts)} / {len(verdicts)}"]
    md = "\n".join(lines) + "\n"
    if a.md:
        open(a.md, "w").write(md)
    sys.stdout.write(md)


if __name__ == "__main__":
    main()
