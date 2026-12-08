"""How real is HARIX's movement? Its players against real players, in the same numbers.

  python3 harix/tools/analysis/movement_vs_real.py <metrica dir> <track.txt> [<track.txt> ...]

Real: Metrica Sports' open tracking data (github.com/metrica-sports/sample-data), two professional matches, every
player at 25 Hz: <metrica dir>/G1_Home.csv, G1_Away.csv, G2_Home.csv, G2_Away.csv.
HARIX: the engine's ZF_TRACK dump (match.cpp), the same 25 Hz; <track>.anims names its animations.

Both are smoothed the same way (a 5-sample running mean, 0.2 s) before speeds are taken, so tracking noise in the
real data does not count as movement. Keepers are left out of the movement numbers.
"""
import collections
import csv
import math
import sys

import numpy as np

HZ = 25.0
ZONE_WIN = 2500   # 100 s of play: positional discipline is compared over windows of the same length
L, W = 105.0, 68.0


def smooth(a, k=5):
    if len(a) < k:
        return a
    ker = np.ones(k) / k
    out = np.empty_like(a)
    for c in range(a.shape[1]):
        out[:, c] = np.convolve(np.pad(a[:, c], (k // 2, k // 2), mode="edge"), ker, mode="valid")
    return out


def metrica_tracks(path):
    """{player: array (n, 2) with nan when off the pitch}, ball array"""
    rows = csv.reader(open(path))
    next(rows); next(rows)
    head = next(rows)
    cols = [(h, i) for i, h in enumerate(head) if h.startswith("Player") or h == "Ball"]
    data = collections.defaultdict(list)
    for r in rows:
        for h, i in cols:
            try:
                x, y = float(r[i]), float(r[i + 1])
            except (ValueError, IndexError):
                x = y = float("nan")
            data[h].append((x * L, y * W))
    return {h: np.array(v) for h, v in data.items()}


def segments(arr):
    """runs of consecutive non-nan rows, each at least 2 s"""
    ok = ~np.isnan(arr[:, 0])
    out, start = [], None
    for i, o in enumerate(ok):
        if o and start is None:
            start = i
        if (not o or i == len(ok) - 1) and start is not None:
            end = i + 1 if o else i
            if end - start >= 50:
                out.append(arr[start:end])
            start = None
    return out


def harix_tracks(path):
    """runs of in-play frames: list of (times, {pid: (n,2)}, ball (n,3), anim ids {pid: list})"""
    runs, cur = [], None
    for line in open(path):
        p = line.split()
        if not p or p[0] != "F":
            continue
        inplay = p[2] == "1"
        if cur is not None and cur["t"] and int(p[1]) == cur["t"][-1]:
            continue   # the clock did not move (a repeated frame): not a sample
        if not inplay:
            if cur and len(cur["t"]) >= 50:
                runs.append(cur)
            cur = None
            continue
        if cur is None:
            cur = {"t": [], "pl": collections.defaultdict(list), "ball": [], "anim": collections.defaultdict(list),
                   "fn": collections.defaultdict(list), "team": {}}
        n = len(cur["t"])
        cur["t"].append(int(p[1]))
        cur["ball"].append((float(p[4]), float(p[5]), float(p[6])))
        for tok in p[7:]:
            t, pid, x, y, aid, fn = tok.split(":")
            key = int(pid)
            cur["team"][key] = int(t)
            lst = cur["pl"][key]
            while len(lst) < n:  # a player missing in earlier frames of this run
                lst.append((float("nan"), float("nan")))
            lst.append((float(x), float(y)))
            cur["anim"][key].append(int(aid))
            cur["fn"][key].append(int(fn))
    if cur and len(cur["t"]) >= 50:
        runs.append(cur)
    return runs


class Stats:
    def __init__(self):
        self.speed = []         # m/s, every sample
        self.acc = []           # m/s^2
        self.turn_fast = []     # heading change over 0.2 s (deg) while above 4 m/s
        self.sharp_speed = []   # speed at the moment of a > 60 deg turn within 0.2 s
        self.reversals = 0      # > 120 deg heading flips within 0.4 s while moving 0.5..3 m/s
        self.seconds = 0.0      # player-seconds observed
        self.length, self.width, self.near_ball = [], [], []
        self.nearest_mate, self.herding = [], []
        self.zone_std, self.home_spread = [], []   # a player's spread round his own average spot; spread of the team's average spots

    def add_track(self, xy):
        xy = smooth(xy)
        v = np.diff(xy, axis=0) * HZ
        sp = np.hypot(v[:, 0], v[:, 1])
        self.speed.extend(sp.tolist())
        self.acc.extend((np.abs(np.diff(sp)) * HZ).tolist())
        self.seconds += len(xy) / HZ
        head = np.degrees(np.arctan2(v[:, 1], v[:, 0]))
        for lag, store in ((5, "fast"), (10, "rev")):
            d = np.abs((head[lag:] - head[:-lag] + 180) % 360 - 180)
            s0 = sp[:-lag]
            if store == "fast":
                m = s0 > 4.0
                self.turn_fast.extend(d[m].tolist())
                m2 = (d > 60) & (s0 > 1.0)
                self.sharp_speed.extend(s0[m2].tolist())
            else:
                m = (s0 > 0.5) & (s0 < 3.0) & (sp[lag:] > 0.5) & (d > 120)
                # count each flip once: rising edges
                edges = np.flatnonzero(np.diff(np.concatenate([[0], m.astype(int)])) == 1)
                self.reversals += len(edges)

    def shape(self, pts, prev):
        """pts: one team's outfield players now, prev: the same players 1 s earlier"""
        d = np.hypot(pts[:, None, 0] - pts[None, :, 0], pts[:, None, 1] - pts[None, :, 1])
        np.fill_diagonal(d, 1e9)
        self.nearest_mate.extend(d.min(axis=1).tolist())
        v = pts - prev
        sp = np.hypot(v[:, 0], v[:, 1])
        m = sp > 1.0                      # moving at least 1 m in that second
        if m.sum() >= 5:
            u = v[m] / sp[m, None]
            self.herding.append(float(np.hypot(*u.mean(axis=0))))  # 1 = all the same way, 0 = all different

    def zones(self, tracks):
        """tracks: one team's outfield players, each (n, 2), one half of a match (x not flipped)"""
        means = []
        for a in tracks:
            a = a[~np.isnan(a[:, 0])]
            if len(a) < 25 * 60:
                continue   # a window holds at least a minute of this player
            m = a.mean(axis=0)
            means.append(m)
            self.zone_std.append(float(np.sqrt(np.mean(np.sum((a - m) ** 2, axis=1)))))
        if len(means) >= 9:
            means = np.array(means)
            self.home_spread.append(float(np.sqrt(np.mean(np.sum((means - means.mean(axis=0)) ** 2, axis=1)))))

    def summary(self):
        sp = np.array(self.speed)
        acc = np.array(self.acc)
        bands = [(0, 1), (1, 2), (2, 4), (4, 5.5), (5.5, 7), (7, 99)]
        out = {
            "player-minutes": self.seconds / 60,
            "bands": [float(np.mean((sp >= a) & (sp < b)) * 100) for a, b in bands],
            "mean speed": float(sp.mean()),
            "p99 speed": float(np.percentile(sp, 99)),
            "km per 90": float(sp.mean() * 90 * 60 / 1000),
            "time |a|>3 m/s2 %": float(np.mean(acc > 3) * 100),
            "time |a|>6 m/s2 %": float(np.mean(acc > 6) * 100),
            "turns >45deg in 0.2s at >4m/s %": float(np.mean(np.array(self.turn_fast) > 45) * 100) if self.turn_fast else 0,
            "speed at sharp (>60deg/0.2s) turns": float(np.median(self.sharp_speed)) if self.sharp_speed else 0,
            "direction flips per player-minute": self.reversals / (self.seconds / 60),
        }
        if self.length:
            out["team length m"] = float(np.median(self.length))
            out["team width m"] = float(np.median(self.width))
            out["players within 10 m of ball"] = float(np.mean(self.near_ball))
            out["nearest teammate m (median)"] = float(np.median(self.nearest_mate))
            out["herding: team moving one way (0..1)"] = float(np.mean(self.herding))
        if self.zone_std:
            out["player's spread round his own spot m"] = float(np.median(self.zone_std))
            out["spread of the team's average spots m"] = float(np.median(self.home_spread))
        return out


def keeper_ids(tracks):
    """per team, the player whose mean |x| is largest is the keeper"""
    return {max(ids, key=lambda k: abs(np.nanmean(tracks[k][:, 0] - L / 2)) if tracks[k].size else 0)
            for ids in tracks.get("_teams", [])}


def real_stats(root):
    st = Stats()
    for g in (1, 2):
        teams = {}
        ball = None
        for side in ("Home", "Away"):
            tr = metrica_tracks(f"{root}/G{g}_{side}.csv")
            ball = tr.pop("Ball", ball)
            teams[side] = tr
        for side, tr in teams.items():
            gk = max(tr, key=lambda k: abs(np.nanmean(tr[k][:, 0]) - L / 2) if np.any(~np.isnan(tr[k][:, 0])) else 0)
            for pid, arr in tr.items():
                if pid == gk:
                    continue
                for seg in segments(arr):
                    st.add_track(seg)
            out = [k for k in tr if k != gk]
            n = len(tr[out[0]])
            for w0 in range(0, n - ZONE_WIN, ZONE_WIN):   # the same window length as HARIX's
                st.zones([tr[k][w0:w0 + ZONE_WIN] for k in out])
            # shape, sampled once a second
            stack = np.stack([tr[k] for k in out])  # (p, n, 2)
            for i in range(0, stack.shape[1], 25):
                pts = stack[:, i]
                ok = ~np.isnan(pts[:, 0])
                if i >= 25:
                    ok &= ~np.isnan(stack[:, i - 25, 0])
                if ok.sum() >= 9:
                    p = pts[ok]
                    st.length.append(p[:, 0].max() - p[:, 0].min())
                    st.width.append(p[:, 1].max() - p[:, 1].min())
                    if i >= 25:
                        st.shape(p, stack[ok, i - 25])
        allp = np.concatenate([np.stack(list(t.values())) for t in teams.values()])
        for i in range(0, allp.shape[1], 25):
            b = ball[i]
            if np.isnan(b[0]):
                continue
            pts = allp[:, i]
            pts = pts[~np.isnan(pts[:, 0])]
            if len(pts) >= 18:
                st.near_ball.append(int(np.sum(np.hypot(pts[:, 0] - b[0], pts[:, 1] - b[1]) < 10)))
    return st


def harix_stats(paths):
    st = Stats()
    anim_names = {}
    switches, play_s = 0, 0.0
    fn_count = collections.Counter()
    name_count = collections.Counter()
    for path in paths:
        whole = collections.defaultdict(list)
        whole_team = {}
        try:
            for line in open(path + ".anims"):
                i, n = line.split(" ", 1)
                anim_names[int(i)] = n.strip()
        except OSError:
            pass
        for run in harix_tracks(path):
            n = len(run["t"])
            teams = collections.defaultdict(list)
            for pid, t in run["team"].items():
                teams[t].append(pid)
            gks = set()
            for t, ids in teams.items():
                gks.add(max(ids, key=lambda k: abs(np.nanmean(np.array(run["pl"][k])[:, 0]))))
            for pid, lst in run["pl"].items():
                arr = np.array(lst + [(float("nan"), float("nan"))] * (n - len(lst)))
                if pid in gks:
                    continue
                # the teams change ends at half-time: turn every run so this team defends the -x goal
                gk = [g for g in gks if run["team"][g] == run["team"][pid]]
                flip = gk and np.nanmean(np.array(run["pl"][gk[0]])[:, 0]) > 0
                whole[pid].append(-arr if flip else arr)
                whole_team[pid] = run["team"][pid]
                for seg in segments(arr):
                    st.add_track(seg)
                a = run["anim"][pid]
                switches += sum(1 for i in range(1, len(a)) if a[i] != a[i - 1])
                play_s += len(a) / HZ
                fn_count.update(run["fn"][pid])
                name_count.update(anim_names.get(x, "?") for x in a)
            ball = np.array(run["ball"])
            for t, ids in teams.items():
                ids = [k for k in ids if k not in gks]
                for i in range(0, n, 25):
                    # a radar track (radar_track.py) can lose a player for a moment: use whoever is seen
                    ids_i = [k for k in ids if i < len(run["pl"][k]) and not np.isnan(run["pl"][k][i][0])]
                    pts = np.array([run["pl"][k][i] for k in ids_i])
                    if len(pts) >= 9:
                        st.length.append(np.ptp(pts[:, 0]))
                        st.width.append(np.ptp(pts[:, 1]))
                        if i >= 25:
                            prev = np.array([run["pl"][k][i - 25] for k in ids_i])
                            ok = ~np.isnan(prev[:, 0])
                            if ok.sum() >= 9:
                                st.shape(pts[ok], prev[ok])
            allids = [k for k in run["pl"]]
            for i in range(0, n, 25):
                pts = np.array([run["pl"][k][i] for k in allids if i < len(run["pl"][k])])
                b = ball[i]
                if np.isnan(b[0]):
                    continue   # no ball on the radar
                pts = pts[~np.isnan(pts[:, 0])]
                st.near_ball.append(int(np.sum(np.hypot(pts[:, 0] - b[0], pts[:, 1] - b[1]) < 10)))
        for t in set(whole_team.values()):   # per half: the teams change ends at half-time
            arrs = [np.concatenate(whole[k]) for k in whole if whole_team[k] == t]
            n = min(len(a) for a in arrs)
            for w0 in range(0, n - ZONE_WIN + 1, ZONE_WIN):
                st.zones([a[w0:w0 + ZONE_WIN] for a in arrs])
    extra = {"animation switches per player-second": switches / max(play_s, 1)}
    return st, extra, fn_count, name_count


def main():
    real = real_stats(sys.argv[1]).summary()
    hs, extra, fns, names = harix_stats(sys.argv[2:])
    harix = hs.summary()
    bands = ["0-1", "1-2", "2-4", "4-5.5", "5.5-7", "7+"]
    print(f"{'':42s}{'real':>10s}{'HARIX':>10s}")
    for k in real:
        if k == "bands":
            for i, b in enumerate(bands):
                print(f"  time at {b:>6s} m/s %{'':21s}{real[k][i]:10.1f}{harix[k][i]:10.1f}")
            continue
        print(f"{k:42s}{real[k]:10.2f}{harix.get(k, float('nan')):10.2f}")
    print("(a radar track has no ball and no animations: those rows are empty or 0)" if not names or
          set(names) <= {"?"} else "", end="")
    for k, v in extra.items():
        print(f"{k:42s}{'':10s}{v:10.2f}")
    tot = sum(names.values())
    print("\nHARIX animations by share of outfield player time:")
    for n, c in names.most_common(15):
        print(f"  {c / tot * 100:5.1f}%  {n}")


if __name__ == "__main__":
    main()
