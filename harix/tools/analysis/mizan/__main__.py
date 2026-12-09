"""python3 -m mizan (from harix/tools/analysis) --skc-tracking <dir> --skc-matches <opendata/data/matches>
     --idsse <dir> --harix <track.txt ...> [--stats-dir <dir>] [--cache <dir>] [--json out.json]

Per-match metrics are cached (keyed by file path, size and mtime), since a real match takes minutes to load."""
import argparse
import glob
import hashlib
import json
import math
import os
import sys
import traceback

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from mizan import harix_loader, idsse_loader, metrics, report, skillcorner_loader, stats  # noqa: E402


def _code_version():
    """hash of MIZAN's and SCOUT's code: a cached result is stale as soon as a definition changes"""
    h = hashlib.sha1()
    here = os.path.dirname(os.path.abspath(__file__))
    for f in sorted(glob.glob(os.path.join(here, "*.py"))) + [os.path.join(os.path.dirname(here), "scout.py")]:
        h.update(open(f, "rb").read())
    return h.hexdigest()[:12]


CODE_VERSION = _code_version()


def _key(paths):
    h = hashlib.sha1((CODE_VERSION + metrics.grade_key()).encode())
    for p in paths:
        st = os.stat(p)
        h.update(f"{os.path.abspath(p)}:{st.st_size}:{st.st_mtime_ns}".encode())
    return h.hexdigest()[:16]


def cached(cache, paths, compute):
    """compute() -> {"metrics": {...}, "dist": {name: list}}; stored per source files + code version"""
    f = os.path.join(cache, _key(paths) + ".json") if cache else None
    if f and os.path.exists(f):
        return json.load(open(f))
    r = compute()
    if f:
        os.makedirs(cache, exist_ok=True)
        tmp = f + ".tmp"
        json.dump(r, open(tmp, "w"))
        os.replace(tmp, f)       # a killed run never leaves a half-written cache entry
    return r


def measure(load):
    """load() -> Match; returns the cacheable metrics + distributions"""
    m = load()
    kin = metrics.kinematics(m)
    d = metrics.distributions(m, kin)
    return {"metrics": metrics.compute(m, kin), "dist": {k: np.round(v, 3).tolist() for k, v in d.items()}}


def _stats_for(track, stats_dir):
    """the stats JSON the engine wrote at full time: run_harix.sh points each run's stats_dir at <run>/stats/"""
    found = sorted(glob.glob(os.path.join(os.path.dirname(track), "stats", "*.json")))
    if not found and stats_dir:
        found = sorted(glob.glob(os.path.join(stats_dir, "*.json")))
    return found[-1] if found else None


def _job(args):
    """one source match -> (group, name, result or None, error); runs in a worker process"""
    group, name, paths, kind, extra, cache = args
    try:
        if kind == "skc":
            load = lambda: skillcorner_loader.load(extra, paths[0])
        elif kind == "idsse":
            load = lambda: idsse_loader.load(extra[0], extra[1])
        else:
            load = lambda: harix_loader.load(paths[0], paths[1] if len(paths) > 1 else None)
        return group, name, cached(cache, paths, lambda: measure(load)), None
    except Exception:
        return group, name, None, traceback.format_exc(limit=3)


def collect(a):
    jobs = []
    if a.skc_tracking:
        for t in sorted(glob.glob(os.path.join(a.skc_tracking, "*.jsonl"))):
            mid = os.path.basename(t)[:-6]
            jobs.append(("real", f"skc {mid}", [t], "skc", os.path.join(a.skc_matches, mid), a.cache))
    if a.idsse:
        for p in sorted(glob.glob(os.path.join(a.idsse, "DFL_04_03_positions_raw_observed_*.xml"))):
            mid = p.rsplit("-", 1)[-1][:-4]
            jobs.append(("real", f"idsse {mid}", [p], "idsse", (mid, a.idsse), a.cache))
    for t in a.harix:
        s = _stats_for(t, a.stats_dir)
        jobs.append(("harix", t, [t] + ([s] if s else []), "harix", None, a.cache))
    for t in a.pes:
        jobs.append(("pes", t, [t], "harix", None, a.cache))      # same track format, no stats file
    out = {"real": {}, "harix": {}, "pes": {}}
    if a.jobs > 1 and len(jobs) > 1:
        import multiprocessing as mp
        with mp.get_context("fork").Pool(a.jobs) as pool:
            results = pool.imap_unordered(_job, jobs)
            for group, name, r, err in results:
                _keep(out, group, name, r, err)
    else:
        for j in jobs:
            _keep(out, *_job(j))
    return out


def _keep(out, group, name, r, err):
    if err:
        print(f"[mizan] {name}: FAILED, left out\n{err}", file=sys.stderr)
    else:
        print(f"[mizan] {name}: ok", file=sys.stderr)
        out[group][name] = r


def by_metric(results):
    d = {}
    for r in results.values():
        for k, v in r["metrics"].items():
            d.setdefault(k, []).append(v if v is not None else float("nan"))
    return d


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--skc-tracking", help="dir of <match id>.jsonl (fetch_data.sh)")
    ap.add_argument("--skc-matches", help="SkillCorner opendata/data/matches")
    ap.add_argument("--idsse", help="dir of the IDSSE DFL XML files")
    ap.add_argument("--harix", nargs="*", default=[], help="ZF_TRACK files (run_harix.sh: <out>/run_*/track.txt)")
    ap.add_argument("--pes", nargs="*", default=[], help="tracks read from PES footage (radar_track.py): the target")
    ap.add_argument("--grade", choices=sorted(metrics.GRADES), help="time scale for every source; default radar "
                    "when --pes is given, else tracking")
    ap.add_argument("--stats-dir")
    ap.add_argument("--cache", help="per-match results cache (keyed by files + code version)")
    ap.add_argument("--jobs", type=int, default=os.cpu_count() or 1)
    ap.add_argument("--before", help="a previous --json of HARIX runs: adds a before/after test per metric")
    ap.add_argument("--json")
    a = ap.parse_args()
    if a.skc_tracking and not a.skc_matches:
        ap.error("--skc-tracking needs --skc-matches")
    metrics.set_grade(a.grade or ("radar" if a.pes else "tracking"))
    print(f"[mizan] grade {metrics.grade_key()}", file=sys.stderr)
    res = collect(a)
    real, harix, pes = by_metric(res["real"]), by_metric(res["harix"]), by_metric(res["pes"])
    rows = report.table(real, harix, pes=pes or None)
    dist_names = sorted({k for g in res.values() for r in g.values() for k in r["dist"]})
    floors = {k: stats.noise_floor([r["dist"][k] for r in res["real"].values() if k in r["dist"]],
                                   [r["dist"][k] for r in res["harix"].values() if k in r["dist"]])
              for k in dist_names}
    compare = None
    if a.before:
        prev = json.load(open(a.before))["harix"]
        compare = report.compare(prev, harix)
    print(report.render(rows, floors, compare))
    if a.json:
        json.dump(report.to_json(rows, floors, compare, real, harix, pes, metrics.grade_key()), open(a.json, "w"),
                  indent=1)


if __name__ == "__main__":
    main()
