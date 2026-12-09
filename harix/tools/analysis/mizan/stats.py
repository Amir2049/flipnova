"""How sure MIZAN is. Three questions, three tools:

  1. how well is a number known?          bootstrap_ci: percentile bootstrap of the mean across matches
  2. did an engine change move a number?  before_after: Mann-Whitney U (no normality assumed; ~12 runs a side)
                                          plus a bootstrap CI of the difference of means; holm() corrects the
                                          p-values when ~25 metrics are tested at once
  3. can real football tell HARIX apart?  noise_floor: Wasserstein distance from each HARIX run to the real
                                          matches, against the distances among real matches themselves
                                          (leave-one-out). Inside the real-vs-real spread = indistinguishable.
"""
import math

import numpy as np
from scipy import stats as sps


def _clean(v):
    v = np.asarray([x for x in v if x is not None], float)
    return v[~np.isnan(v)]


def bootstrap_ci(values, level=0.95, n=4000, seed=0):
    v = _clean(values)
    if len(v) < 2:
        return math.nan, math.nan
    rng = np.random.default_rng(seed)
    means = rng.choice(v, (n, len(v)), replace=True).mean(1)
    a = (1 - level) / 2
    return float(np.quantile(means, a)), float(np.quantile(means, 1 - a))


def before_after(before, after, n=4000, seed=0):
    b, a = _clean(before), _clean(after)
    if len(b) < 2 or len(a) < 2:
        return dict(diff=math.nan, ci=(math.nan, math.nan), p=math.nan, n=(len(b), len(a)))
    p = float(sps.mannwhitneyu(a, b, alternative="two-sided").pvalue)
    rng = np.random.default_rng(seed)
    d = rng.choice(a, (n, len(a))).mean(1) - rng.choice(b, (n, len(b))).mean(1)
    return dict(diff=float(a.mean() - b.mean()), ci=(float(np.quantile(d, 0.025)), float(np.quantile(d, 0.975))),
                p=p, n=(len(b), len(a)))


def holm(pvalues):
    """Holm-Bonferroni adjusted p-values, in the input order (NaN stays NaN)"""
    p = np.asarray(pvalues, float)
    ok = np.flatnonzero(~np.isnan(p))
    out = np.full(len(p), np.nan)
    order = ok[np.argsort(p[ok])]
    m, run = len(order), 0.0
    for rank, i in enumerate(order):
        run = max(run, min(1.0, (m - rank) * p[i]))
        out[i] = run
    return out


def _w(a, b):
    return float(sps.wasserstein_distance(a, b))


def noise_floor(real_samples, sim_samples, q=0.9):
    """real_samples, sim_samples: one 1-D array per match (e.g. every outfield speed sample, every pass length).
    Floor: for each real match, its distance to the pooled other real matches. HARIX: each run's distance to all
    real matches pooled. Indistinguishable when the median HARIX distance is within the q-quantile of the floor."""
    real = [_clean(r) for r in real_samples if len(_clean(r))]
    sim = [_clean(s) for s in sim_samples if len(_clean(s))]
    if len(real) < 3 or not sim:
        return dict(floor=math.nan, harix=math.nan, verdict="unknown")
    floor = [_w(r, np.concatenate(real[:i] + real[i + 1:])) for i, r in enumerate(real)]
    pooled = np.concatenate(real)
    d = [_w(s, pooled) for s in sim]
    lim = float(np.quantile(floor, q))
    med = float(np.median(d))
    return dict(floor=lim, floor_median=float(np.median(floor)), harix=med,
                ratio=med / float(np.median(floor)) if np.median(floor) > 0 else math.nan,
                verdict="indistinguishable" if med <= lim else "different")


def closeness(z):
    if z is None or math.isnan(z):
        return "unknown"
    z = abs(z)
    return "inside real spread" if z <= 1 else "near" if z <= 2 else "off"
