"""python3 -I -m mizan (from harix/tools/analysis) --skc-tracking <dir> --skc-matches <opendata/data/matches>
     --idsse <dir> --harix <track.txt ...> [--stats-dir <dir>] [--cache <dir>] [--json out.json]

Per-match metrics are cached (keyed by file path, size and mtime), since a real match takes minutes to load."""
import argparse
import glob
import hashlib
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from mizan import harix_loader, idsse_loader, metrics, report, skillcorner_loader  # noqa: E402


def _key(paths):
    h = hashlib.sha1()
    for p in paths:
        st = os.stat(p)
        h.update(f"{os.path.abspath(p)}:{st.st_size}:{st.st_mtime_ns}".encode())
    return h.hexdigest()[:16]


def cached(cache, paths, fn):
    f = os.path.join(cache, _key(paths) + ".json") if cache else None
    if f and os.path.exists(f):
        return json.load(open(f))
    r = metrics.compute(fn())
    if f:
        os.makedirs(cache, exist_ok=True)
        json.dump(r, open(f, "w"))
    return r


def _stats_for(track, stats_dir):
    """the stats JSON the engine wrote at full time: run_harix.sh points each run's stats_dir at <run>/stats/"""
    found = sorted(glob.glob(os.path.join(os.path.dirname(track), "stats", "*.json")))
    if not found and stats_dir:
        found = sorted(glob.glob(os.path.join(stats_dir, "*.json")))
    return found[-1] if found else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skc-tracking")
    ap.add_argument("--skc-matches")
    ap.add_argument("--idsse")
    ap.add_argument("--harix", nargs="*", default=[])
    ap.add_argument("--stats-dir")
    ap.add_argument("--cache")
    ap.add_argument("--json")
    a = ap.parse_args()
    real, harix = {}, {}
    add = lambda d, r: [d.setdefault(k, []).append(v) for k, v in r.items()]
    if a.skc_tracking:
        for t in sorted(glob.glob(os.path.join(a.skc_tracking, "*.jsonl"))):
            mid = os.path.basename(t)[:-6]
            md = os.path.join(a.skc_matches, mid)
            print("skillcorner", mid, file=sys.stderr)
            add(real, cached(a.cache, [t], lambda: skillcorner_loader.load(md, t)))
    if a.idsse:
        for p in sorted(glob.glob(os.path.join(a.idsse, "DFL_04_03_positions_raw_observed_*.xml"))):
            mid = p.rsplit("-", 1)[-1][:-4]
            print("idsse", mid, file=sys.stderr)
            add(real, cached(a.cache, [p], lambda: idsse_loader.load(mid, a.idsse)))
    for t in a.harix:
        s = _stats_for(t, a.stats_dir)
        print("harix", t, file=sys.stderr)
        add(harix, cached(a.cache, [t] + ([s] if s else []), lambda: harix_loader.load(t, s)))
    rows = report.table(real, harix)
    print(report.render(rows))
    if a.json:
        clean = lambda v: None if isinstance(v, float) and math.isnan(v) else v
        json.dump(dict(rows=[{k: clean(v) for k, v in r.items()} for r in rows], real=real, harix=harix),
                  open(a.json, "w"), indent=1, default=clean)


if __name__ == "__main__":
    main()
