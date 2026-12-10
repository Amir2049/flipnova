"""Real football vs HARIX: one row per metric with the real mean and spread across matches, HARIX's mean, its
95% bootstrap CI across runs, z = (HARIX mean - real mean) / real SD and a plain verdict; whole distributions
against the real-vs-real noise floor; and, given an earlier HARIX run set, whether each metric moved."""
import math

import numpy as np

from mizan import stats

ORDER = ["km_per90", "stand_pct", "hiacc_pct", "dir_changes_per_min", "top_speed_kmh", "met_power_wkg", "hi_power_pct",
         "reaction_s", "pass_completion", "lane_weight", "pass_speed_ms",
         "team_length_in_m", "team_length_out_m", "follow_x", "space_poss_pct", "space_att_third_pct",
         "ball_in_play_pct", "ppda",
         "shots", "on_target_pct", "save_pct", "fouls", "cards", "corners", "offsides", "aerials",
         "free_kicks", "penalties", "take_on_success"]
ALPHA = 0.05


def _stats(v):
    v = np.array([x for x in v if x is not None and not math.isnan(x)], float)
    if len(v) == 0:
        return math.nan, math.nan, 0
    return float(v.mean()), float(v.std(ddof=1)) if len(v) > 1 else math.nan, len(v)


def _order(keys):
    keys = set(keys)
    return [k for k in ORDER if k in keys] + sorted(keys - set(ORDER))


def _z(x, mean, sd):
    return (x - mean) / sd if sd and not math.isnan(sd) and sd > 0 and not math.isnan(x) else math.nan


def table(real, harix, pes=None):
    """real, harix, pes: metric -> list of per-match values. Without PES, HARIX is judged against real football;
    with PES, against PES (the feel we are after), and z against real football stays in the row."""
    rows = []
    for k in _order(set(real) | set(harix) | set(pes or {})):
        rm, rs, rn = _stats(real.get(k, []))
        hm, hs, hn = _stats(harix.get(k, []))
        z = _z(hm, rm, rs)
        row = dict(metric=k, real_mean=rm, real_sd=rs, real_n=rn, harix_mean=hm, harix_sd=hs, harix_n=hn,
                   harix_ci=stats.bootstrap_ci(harix.get(k, [])), z=z, verdict=stats.closeness(z))
        if pes is not None:
            pm, ps, pn = _stats(pes.get(k, []))
            zp = _z(hm, pm, ps)
            row.update(pes_mean=pm, pes_sd=ps, pes_n=pn, z_pes=zp,
                       verdict=stats.closeness(zp).replace("real", "PES"))
        rows.append(row)
    return rows


def compare(before, after):
    """before, after: metric -> per-run values. Mann-Whitney per metric, Holm-corrected across metrics."""
    keys = _order(set(before) & set(after))
    res = [dict(metric=k, **stats.before_after(before[k], after[k])) for k in keys]
    adj = stats.holm([r["p"] for r in res])
    for r, p in zip(res, adj):
        r["p_holm"] = float(p)
        r["significant"] = bool(not math.isnan(p) and p < ALPHA)
    return res


def _f(x):
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "—"
    return f"{x:.3g}"


def render(rows, floors=None, cmp=None):
    with_pes = any("pes_mean" in r for r in rows)
    if with_pes:
        out = ["| metric | real mean | PES mean | PES SD | HARIX mean | HARIX 95% CI | z vs real | z vs PES | verdict |",
               "|---|---|---|---|---|---|---|---|---|"]
    else:
        out = ["| metric | real mean | real SD | HARIX mean | HARIX 95% CI | z | verdict |",
               "|---|---|---|---|---|---|---|"]
    for r in rows:
        lo, hi = r.get("harix_ci", (math.nan, math.nan))
        if with_pes:
            out.append(f"| {r['metric']} | {_f(r['real_mean'])} | {_f(r.get('pes_mean'))} | {_f(r.get('pes_sd'))} | "
                       f"{_f(r['harix_mean'])} | {_f(lo)}–{_f(hi)} | {_f(r['z'])} | {_f(r.get('z_pes'))} | "
                       f"{r.get('verdict', '')} |")
        else:
            out.append(f"| {r['metric']} | {_f(r['real_mean'])} | {_f(r['real_sd'])} | {_f(r['harix_mean'])} | "
                       f"{_f(lo)}–{_f(hi)} | {_f(r['z'])} | {r.get('verdict', '')} |")
    if floors:
        out += ["", "| distribution | HARIX distance | real-vs-real 90% | ratio | verdict |", "|---|---|---|---|---|"]
        for k, f in floors.items():
            out.append(f"| {k} | {_f(f.get('harix'))} | {_f(f.get('floor'))} | {_f(f.get('ratio'))} | "
                       f"{f.get('verdict')} |")
    if cmp:
        out += ["", "| metric | change | 95% CI | p (Holm) | moved? |", "|---|---|---|---|---|"]
        for r in cmp:
            out.append(f"| {r['metric']} | {_f(r['diff'])} | {_f(r['ci'][0])}–{_f(r['ci'][1])} | "
                       f"{_f(r['p_holm'])} | {'yes' if r['significant'] else 'no'} |")
    return "\n".join(out)


def _clean(v):
    if isinstance(v, float) and math.isnan(v):
        return None
    if isinstance(v, (list, tuple)):
        return [_clean(x) for x in v]
    if isinstance(v, dict):
        return {k: _clean(x) for k, x in v.items()}
    return v


def to_json(rows, floors, cmp, real, harix, pes=None, grade=None):
    return _clean(dict(rows=rows, floors=floors, compare=cmp, real=real, harix=harix, pes=pes or {}, grade=grade))
