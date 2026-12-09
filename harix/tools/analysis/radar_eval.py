"""Grade radar_track.py output against the truth radar_synth.py wrote.

  python3 harix/tools/analysis/radar_eval.py <truth track.txt> <read track.txt>

Reports, over the frames where the radar is shown:
  coverage   share of true players with a read position within 3 m
  error_m    median and 95th percentile distance from each true player to its matched read position
  switches   identity switches per player-minute: a read identity that jumps from one true player to another
             inside one run of play (after a replay the reader starts its identities afresh), judged only where the
             read position is clearly nearer one player than his nearest team-mate
  metrics    MIZAN movement and shape metrics on the truth and on the read track, side by side
"""
import sys

import numpy as np
from scipy.optimize import linear_sum_assignment

import scout
from mizan import metrics, model

MATCH_M = 3.0


def load(path):
    m = model.attach(scout.load_zf(path), 0.0)
    m.minutes = m.n / scout.HZ / 60.0
    return m


def grade(truth, read):
    n = min(truth.n, read.n)
    tk = {t: [k for k in truth.pos if truth.team[k] == t] for t in (0, 1)}
    rk = {t: [k for k in read.pos if read.team[k] == t] for t in (0, 1)}
    errs, hit, total = [], 0, 0
    owner, switches, frames = {}, 0, 0
    for i in range(n):
        if not truth.inplay[i]:
            owner = {}           # identities restart after a replay; only switches inside a run of play count
            continue
        frames += 1
        for t in (0, 1):
            tp = np.array([truth.pos[k][i] for k in tk[t]])
            tok = ~np.isnan(tp[:, 0])
            if not tok.any():
                continue
            total += int(tok.sum())
            # the read track's team numbering may be swapped; grade against the team it was read as
            rp = np.array([read.pos[k][i] for k in rk[t]]) if rk[t] else np.zeros((0, 2))
            rok = ~np.isnan(rp[:, 0]) if len(rp) else np.zeros(0, bool)
            if not rok.any():
                continue
            ti, ri = np.where(tok)[0], np.where(rok)[0]
            d = np.hypot(tp[ti, None, 0] - rp[None, ri, 0], tp[ti, None, 1] - rp[None, ri, 1])
            r, c = linear_sum_assignment(d)
            for a, b in zip(r, c):
                if d[a, b] < MATCH_M:
                    hit += 1
                    errs.append(d[a, b])
                    rid, tid = rk[t][ri[b]], tk[t][ti[a]]
                    # identity is only judged where it is clear: the read position is much nearer this player
                    # than his nearest team-mate (inside a merged dot nobody can tell the two apart)
                    others = np.delete(tp[ti], a, axis=0)
                    sep = np.hypot(*(others - tp[ti[a]]).T).min() if len(others) else np.inf
                    if d[a, b] > 0.35 * sep:
                        continue
                    old = owner.get(rid, tid)
                    if old != tid:
                        switches += 1
                    owner[rid] = tid
    player_min = total / scout.HZ / 60.0
    errs = np.array(errs) if errs else np.array([np.nan])
    return dict(coverage=hit / max(total, 1), error_median_m=float(np.median(errs)),
                error_p95_m=float(np.percentile(errs, 95)), switches_per_player_min=switches / max(player_min, 1e-9),
                frames=frames)


def compare_metrics(truth, read):
    out = {}
    for name, m in (("truth", truth), ("read", read)):
        m.keepers = set()
        kin = metrics.kinematics(m)
        mv = metrics.movement(m, kin)
        sh = metrics.shape(m, metrics._dirs(m))
        out[name] = {**mv, **{k: v for k, v in sh.items() if k.startswith("team_length")}}
    return out


def best_grade(truth, read):
    """the reader numbers teams by colour, not by side: grade both ways round and keep the better (read.team
    is left in the better numbering)"""
    g = grade(truth, read)
    keep, read.team = read.team, {k: 1 - t for k, t in read.team.items()}
    g2 = grade(truth, read)
    if g2["coverage"] > g["coverage"]:
        return g2
    read.team = keep
    return g


def main():
    truth, read = load(sys.argv[1]), load(sys.argv[2])
    g = best_grade(truth, read)
    for k, v in g.items():
        print(f"{k:28s} {v:.3f}" if isinstance(v, float) else f"{k:28s} {v}")
    cm = compare_metrics(truth, read)
    print(f"\n{'metric':24s} {'truth':>9s} {'read':>9s}")
    for k in cm["truth"]:
        print(f"{k:24s} {cm['truth'][k]:9.3f} {cm['read'][k]:9.3f}")


if __name__ == "__main__":
    main()
