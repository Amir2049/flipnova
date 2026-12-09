"""Real football vs HARIX: one row per metric with the real mean and spread across matches, HARIX's mean and
spread across runs, and z = (HARIX mean - real mean) / real SD."""
import math

import numpy as np

ORDER = ["km_per90", "stand_pct", "hiacc_pct", "dir_changes_per_min", "top_speed_kmh",
         "reaction_s", "pass_completion", "lane_weight", "pass_speed_ms",
         "team_length_in_m", "team_length_out_m", "follow_x",
         "ball_in_play_pct", "ppda",
         "shots", "on_target_pct", "save_pct", "fouls", "cards", "corners", "offsides", "aerials",
         "free_kicks", "penalties", "take_on_success"]


def _stats(v):
    v = np.array([x for x in v if x is not None and not math.isnan(x)], float)
    if len(v) == 0:
        return math.nan, math.nan, 0
    return float(v.mean()), float(v.std(ddof=1)) if len(v) > 1 else math.nan, len(v)


def table(real, harix):
    """real, harix: metric -> list of per-match values"""
    keys = [k for k in ORDER if k in real or k in harix] + sorted(set(real) | set(harix) - set(ORDER))
    rows = []
    for k in keys:
        rm, rs, rn = _stats(real.get(k, []))
        hm, hs, hn = _stats(harix.get(k, []))
        z = (hm - rm) / rs if rs and not math.isnan(rs) and rs > 0 and not math.isnan(hm) else math.nan
        rows.append(dict(metric=k, real_mean=rm, real_sd=rs, real_n=rn, harix_mean=hm, harix_sd=hs, harix_n=hn, z=z))
    return rows


def render(rows):
    f = lambda x: "—" if x is None or (isinstance(x, float) and math.isnan(x)) else f"{x:.3g}"
    out = ["| metric | real mean | real SD | HARIX mean | HARIX SD | z |", "|---|---|---|---|---|---|"]
    for r in rows:
        out.append(f"| {r['metric']} | {f(r['real_mean'])} | {f(r['real_sd'])} | {f(r['harix_mean'])} | "
                   f"{f(r['harix_sd'])} | {f(r['z'])} |")
    return "\n".join(out)
