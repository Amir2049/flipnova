"""Cross-check MIZAN against two independent open-source libraries, on the same real matches.

  1. Loading: kloppy (PySport, BSD-3), the community's standard reader for tracking data, reads the same
     SkillCorner file; every player's position is compared with what MIZAN's own loader produced at the same
     moment. Bar: 99% of samples within 1 cm.
  2. Running: floodlight (MIT) computes each player's distance from kloppy's positions with its own filter
     (Butterworth low-pass) and its own distance model. MIZAN computes the same players' distances its own way
     (moving average, 10 Hz grid). Bar: team total within 3%, each player within 6%; the per-player ratio
     reported so a systematic lean is visible.
  3. IDSSE: MIZAN reads the DFL files through kloppy; floodlight has its own, separately written DFL parser.
     Positions from both are compared frame by frame in each half, and distances each library's own way, with
     the same bars.

  python3 crosscheck.py --skc-tracking <dir> --skc-matches <dir> [--n 3] [--idsse <dir> --idsse-n 7] [--md out.md]
"""
import argparse
import glob
import os
import sys
import warnings

import numpy as np

from mizan import metrics, skillcorner_loader

warnings.simplefilter("ignore")


def kloppy_positions(match_dir, tracking):
    from kloppy import skillcorner
    mid = os.path.basename(os.path.normpath(match_dir))
    ds = skillcorner.load(meta_data=os.path.join(match_dir, f"{mid}_match.json"), raw_data=tracking,
                          coordinates="secondspectrum", include_empty_frames=False)
    df = ds.to_df()
    pids = sorted({c[:-2] for c in df.columns if c.endswith("_x") and c[:-2] != "ball"})
    return df, pids


def mizan_distance_km(a25, present_min):
    """MIZAN's own way: 10 Hz grid, jump breaks, moving average, speed integrated"""
    class M:
        pass
    m = M()
    m.n = len(a25)
    m.inplay = np.ones(m.n, bool)
    m.pos = {"p": a25}
    kin = metrics.kinematics(m)["p"]
    return float(np.nansum(kin["speed"]) / metrics.KIN_HZ / 1000.0)


def floodlight_distance_km(xy10, hz=10):
    from floodlight import XY
    from floodlight.models.kinematics import DistanceModel
    from floodlight.transforms.filter import butterworth_lowpass
    xy = XY(xy10.copy(), framerate=hz)
    xy = butterworth_lowpass(xy, order=3, Wn=1, remove_short_seqs=True)
    dm = DistanceModel()
    dm.fit(xy)
    return float(np.nansum(dm.distance_covered().property) / 1000.0)


def check(match_dir, tracking):
    m = skillcorner_loader.load(match_dir, tracking)
    df, pids = kloppy_positions(match_dir, tracking)
    fr = df["frame_id"].to_numpy().astype(int)
    idx25 = np.clip(np.round(fr * 2.5).astype(int), 0, m.n - 1)
    even = fr % 2 == 0          # a 10 Hz frame lands exactly on a 25 Hz sample only on even frames
    n10 = int(fr.max()) + 1
    errs, rows = [], []
    for pid in pids:
        key = next((k for k in m.pos if k.split(":")[1] == pid), None)
        if key is None:
            continue
        kx, ky = df[f"{pid}_x"].to_numpy(float), df[f"{pid}_y"].to_numpy(float)
        ours = m.pos[key][idx25]
        ok = ~np.isnan(kx) & ~np.isnan(ours[:, 0])
        if ok.sum() < 600 or key in m.keepers:
            continue
        e = np.hypot(ours[ok & even, 0] - kx[ok & even], ours[ok & even, 1] - ky[ok & even])
        errs.append(e)
        # distances from kloppy's positions laid out by frame number, each library its own way
        a10 = np.full((n10, 2), np.nan)
        a10[fr[ok]] = np.stack([kx[ok], ky[ok]], 1)
        a25 = skillcorner_loader._to_grid(a10, int(np.floor((n10 - 1) * 2.5)) + 1)
        rows.append((pid, mizan_distance_km(a25, None), floodlight_distance_km(a10)))
    e = np.concatenate(errs) if errs else np.array([np.nan])
    return dict(name=os.path.basename(tracking), samples=len(e), within_1cm=float(np.mean(e < 0.01)),
                max_err_m=float(np.nanmax(e)), players=rows)


def check_idsse(match_id, root):
    from floodlight.io import dfl
    from mizan import idsse_loader
    meta, _, positions = idsse_loader._files(root, match_id)
    xy, _, _, sheets, _ = dfl.read_position_data_xml(positions, meta)
    m = idsse_loader.load(match_id, root)
    errs, frame_counts, km = [], [], {}
    for half, period in (("firstHalf", 1), ("secondHalf", 2)):
        idx = np.flatnonzero(m.period == period)
        for side in ("Home", "Away"):
            arr = xy[half][side].xy
            frame_counts.append((len(idx), len(arr)))
            t = min(len(idx), len(arr))
            for _, row in sheets[side].teamsheet.iterrows():
                key = next((k for k in m.pos if k.split(":", 1)[1] == str(row["pID"])), None)
                if key is None or key in getattr(m, "keepers", set()):
                    continue
                c = int(row["xID"])
                fl, ours = arr[:t, 2 * c:2 * c + 2], m.pos[key][idx[:t]]
                ok = ~np.isnan(fl[:, 0]) & ~np.isnan(ours[:, 0])
                if ok.sum() == 0:
                    continue
                errs.append(np.hypot(*(ours[ok] - fl[ok]).T))
                d = km.setdefault(key, [0.0, 0.0, 0])
                d[0] += mizan_distance_km(np.where(ok[:, None], ours, np.nan), None)
                d[1] += floodlight_distance_km(np.where(ok[:, None], fl, np.nan), hz=25)
                d[2] += int(ok.sum())
    e = np.concatenate(errs) if errs else np.array([np.nan])
    rows = [(k, a, b) for k, (a, b, n) in km.items() if n >= 25 * 60 * 15]    # 15 minutes or more on the pitch
    return dict(name=match_id, samples=len(e), within_1cm=float(np.mean(e < 0.01)),
                max_err_m=float(np.nanmax(e)), players=rows, frames=frame_counts)


def _row(name, r):
    mz = np.array([x[1] for x in r["players"]])
    fl = np.array([x[2] for x in r["players"]])
    ratio = mz / fl
    team = mz.sum() / fl.sum()
    ok = r["within_1cm"] >= 0.99 and abs(team - 1) <= 0.03 and np.all(np.abs(ratio - 1) <= 0.06)
    line = (f"| {name} | {r['samples']} | {r['within_1cm']:.4f} | {r['max_err_m']:.3f} m | {len(mz)} | "
            f"{mz.sum():.1f} / {fl.sum():.1f} ({team:.3f}) | {np.median(ratio):.3f} "
            f"({ratio.min():.3f}–{ratio.max():.3f}) | {'PASS' if ok else 'FAIL'} |")
    return ok, line


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--skc-tracking", required=True)
    ap.add_argument("--skc-matches", required=True)
    ap.add_argument("--n", type=int, default=3)
    ap.add_argument("--idsse")
    ap.add_argument("--idsse-n", type=int, default=7)
    ap.add_argument("--md")
    a = ap.parse_args(argv)
    out = ["# Cross-check against kloppy and floodlight", "",
           "| match | position samples | within 1 cm | max error | players | team km MIZAN / floodlight | "
           "player ratio median (range) | bars |", "|---|---|---|---|---|---|---|---|"]
    ok_all = True
    for t in sorted(glob.glob(os.path.join(a.skc_tracking, "*.jsonl")))[:a.n]:
        mid = os.path.basename(t)[:-6]
        ok, line = _row(f"SkillCorner {mid}", check(os.path.join(a.skc_matches, mid), t))
        ok_all &= ok
        out.append(line)
        print(line, file=sys.stderr, flush=True)
    if a.idsse:
        ids = sorted({os.path.basename(f).split("-")[-1][:-4]
                      for f in glob.glob(os.path.join(a.idsse, "DFL_04_03_positions_raw_observed_*.xml"))})
        for mid in ids[:a.idsse_n]:
            r = check_idsse(mid, a.idsse)
            ok, line = _row(f"IDSSE {mid} (frames ours/floodlight {r['frames']})", r)
            ok_all &= ok
            out.append(line)
            print(line, file=sys.stderr, flush=True)
    out += ["", f"all bars met: {ok_all}"]
    md = "\n".join(out) + "\n"
    if a.md:
        open(a.md, "w").write(md)
    sys.stdout.write(md)


if __name__ == "__main__":
    main()
