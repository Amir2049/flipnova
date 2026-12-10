"""Read every player's position from a football game's radar (the mini-map) in a gameplay video.

  python3 harix/tools/analysis/radar_track.py <video> <x0,y0,x1,y1> <out track.txt> [--hues h0,h1] [--smoother rts|box] [--smooth 0.2 (box only)] [--raw <reads.pkl>] [--debug <png>]

<x0,y0,x1,y1> is the pitch outline inside the radar, in video pixels: x0,y0 = the corner of one goal line and
touchline, x1,y1 = the opposite corner. The output is the HARIX track format (harix/docs/track_format.md) at 25 Hz,
one line per 40 ms whether or not the radar is on screen, so MIZAN reads it like any other match:
  cd harix/tools/analysis && python3 -m mizan --harix <out track.txt>

This is how we measure other games (PES, eFootball, FC) without their code: every big football game draws all 22
players on its radar. What we get from a radar is positions only: no ball (unless it is drawn) and no animation.
radar_synth.py draws radar videos from real tracking whose positions are known, and radar_eval.py grades this
reader against them (tests/test_radar.py).

How it reads:
  - the pitch box is cropped after conversion to RGB (cropping YUV 4:2:0 rounds to even pixels: a 0.5 m shift)
  - teams are the two most common saturated hues on the radar, or --hues
  - each dot's centre is the colour-weighted centroid of its blob, so it lands between pixels; a blob as big as
    two dots is two players on top of each other, and both get its centre
  - per team, a constant-velocity tracker keeps 11 identities: detections are matched to predicted positions with a
    gate that widens the longer a player has gone unseen, and a player unseen for up to COAST_S keeps his
    predicted position
  - frames where the radar outline is not shown or fewer than MIN_DOTS dots show (replays, cut-scenes, menus) are
    gaps: positions are NaN there and the trackers start afresh after it, keeping their slot numbers
"""
import subprocess
import sys

import numpy as np
from scipy import ndimage
from scipy.optimize import linear_sum_assignment

HZ = 25.0
L, W = 105.0, 68.0
MIN_DOTS = 16
COAST_S = 0.5          # a player hidden under another dot keeps his predicted position this long
GATE_M = 2.0           # base match distance, metres
GATE_SPEED = 10.0      # plus this many metres per second unseen
SMOOTH_S = 0.2         # output smoothing: the radar's pixel grid (~0.5 m) makes jittery steps


def video_fps(video):
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                            "stream=r_frame_rate", "-of", "csv=p=0", video], capture_output=True, text=True).stdout
    num, den = probe.strip().split("/")
    return float(num) / float(den)


def frames(video, box, pad=6):
    """yields (t_sec, rgb crop, crop origin) for every frame; the crop is the pitch box plus a margin"""
    x0, y0, x1, y1 = box
    cx0, cy0 = max(0, x0 - pad), max(0, y0 - pad)
    w, h = x1 + pad - cx0, y1 + pad - cy0
    fps = video_fps(video)
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", video, "-vf",
                          f"format=rgb24,crop={w}:{h}:{cx0}:{cy0}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         stdout=subprocess.PIPE)
    i = 0
    try:
        while True:
            buf = p.stdout.read(w * h * 3)
            if len(buf) < w * h * 3:
                break
            yield i / fps, np.frombuffer(buf, np.uint8).reshape(h, w, 3), (cx0, cy0)
            i += 1
    finally:
        p.stdout.close()
        p.kill()
        p.wait()


def hsv(rgb):
    a = rgb.astype(np.float32) / 255
    mx, mn = a.max(axis=2), a.min(axis=2)
    d = mx - mn + 1e-6
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, d / (mx + 1e-6), mx


def radar_shown(img, origin, box):
    """the radar's pitch outline is on screen: most of its four edges are thin, pale, unsaturated lines"""
    x0, y0, x1, y1 = (box[0] - origin[0], box[1] - origin[1], box[2] - origin[0], box[3] - origin[1])
    _, s, v = hsv(img)
    line = (s < 0.45) & (v > 0.22)
    top = line[max(0, y0 - 2):y0 + 3, x0:x1].any(axis=0).mean()
    bot = line[y1 - 2:y1 + 3, x0:x1].any(axis=0).mean()
    lef = line[y0:y1, max(0, x0 - 2):x0 + 3].any(axis=1).mean()
    rig = line[y0:y1, x1 - 2:x1 + 3].any(axis=1).mean()
    return min(top, bot, lef, rig) > 0.4


def team_hues(video, box, n=60):
    """the two dominant saturated hues over the first n sampled frames (one in 15) whose radar shows dots;
    frames with an empty radar (menus, cut-scenes) are skipped. Raises if a second kit colour never shows."""
    hist = np.zeros(36)
    seen = 0
    for k, (_, img, origin) in enumerate(frames(video, box)):
        if k % 15 or not radar_shown(img, origin, box):
            continue
        h, s, v = hsv(img)
        m = (s > 0.45) & (v > 0.6)
        if m.sum() < 40:                       # fewer coloured pixels than a handful of dots: nothing to learn
            continue
        hist += np.histogram(h[m], bins=36, range=(0, 360))[0]
        seen += 1
        if seen >= n:
            break
    if hist.sum() == 0:
        raise SystemExit("no coloured dots found on the radar: check the box, or pass --hues")
    first = int(hist.argmax())
    masked = hist.copy()
    for j in range(-4, 5):
        masked[(first + j) % 36] = 0
    second = int(masked.argmax())
    if masked[second] < 0.1 * hist[first]:
        raise SystemExit("only one kit colour found on the radar: pass --hues h0,h1 (degrees)")
    return [first * 10 + 5, second * 10 + 5]


def dots(img, hues, origin, box):
    """{team: array (k, 3)}: x, y in pitch metres (x along the pitch -52.5..52.5, y down the screen -34..34) and
    how many players the blob holds"""
    x0, y0, x1, y1 = box
    h, s, v = hsv(img)
    out = {}
    for t, hc in enumerate(hues):
        dh = np.abs((h - hc + 180) % 360 - 180)
        m = (dh < 25) & (s > 0.35) & (v > 0.3)
        # weight: how strongly the pixel has the team colour; anti-aliased and compressed edges count less
        wgt = np.where(m, np.clip((s - 0.25) / 0.5, 0, 1) * np.clip((v - 0.2) / 0.5, 0, 1)
                       * np.clip(1 - dh / 25, 0, 1), 0.0)
        lab, n = ndimage.label(m)
        if n == 0:
            out[t] = np.zeros((0, 3))
            continue
        idx = np.arange(1, n + 1)
        area = ndimage.sum(m, lab, idx)
        mass = ndimage.sum(wgt, lab, idx)
        cen = np.array(ndimage.center_of_mass(wgt, lab, idx)).reshape(-1, 2)
        vmax = ndimage.maximum(v, lab, idx)
        # a radar dot is drawn at full brightness; the game picture showing through a translucent radar is dim,
        # and its specks are much smaller than a dot
        keep = (area >= 4) & (mass > 0) & (vmax > 0.6)
        if keep.any():
            keep &= area >= 0.3 * np.median(area[keep])
        area, cen = area[keep], cen[keep]
        if len(area) == 0:
            out[t] = np.zeros((0, 3))
            continue
        unit = np.median(area)
        lab_keep = idx[keep]
        pts = []
        for a, (cy, cx), lb in zip(area, cen, lab_keep):
            k = max(1, int(round(a / unit)))
            centres = [(cy, cx, k)] if k == 1 else split_blob(wgt, lab == lb, k)
            for cy_, cx_, kk in centres:
                for _ in range(kk):
                    pts.append(((cx_ + origin[0] - x0) / (x1 - x0) * L - L / 2,
                                (cy_ + origin[1] - y0) / (y1 - y0) * W - W / 2, kk))
        out[t] = np.array(pts)
    return out


def split_blob(wgt, mask, k, iters=8, min_px=2.0):
    """a blob holding k dots: weighted k-means on its pixels, seeded at the strongest colour peaks. Centres that
    end up closer than min_px are one place (the dots lie on top of each other) and are returned once with their
    combined count. Returns [(cy, cx, count)]."""
    ys, xs = np.nonzero(mask)
    w = wgt[ys, xs] + 1e-6
    sm = ndimage.gaussian_filter(np.where(mask, wgt, 0.0), 1.0)
    peak = (sm == ndimage.maximum_filter(sm, size=3)) & mask
    py, px = np.nonzero(peak)
    order = np.argsort(-sm[py, px])
    seeds = []
    for j in order:                                        # strongest peaks, at least min_px apart
        if all(np.hypot(py[j] - a, px[j] - b) >= min_px for a, b in seeds):
            seeds.append((py[j], px[j]))
        if len(seeds) == k:
            break
    if len(seeds) < 2:
        return [(float(np.average(ys, weights=w)), float(np.average(xs, weights=w)), k)]
    c = np.array(seeds, float)
    for _ in range(iters):
        lab = np.argmin((ys[:, None] - c[None, :, 0]) ** 2 + (xs[:, None] - c[None, :, 1]) ** 2, axis=1)
        for j in range(len(c)):
            sel = lab == j
            if sel.any():
                c[j] = (np.average(ys[sel], weights=w[sel]), np.average(xs[sel], weights=w[sel]))
    counts = [1] * len(c)
    counts[0] += k - len(c)                                # more dots than peaks: the rest sit under the first
    return [(float(a), float(b), n) for (a, b), n in zip(c, counts)]


class Tracker:
    """11 identities for one team: constant-velocity prediction, gated optimal matching, short coasting"""

    def __init__(self, n=11):
        self.n = n
        self.reset()

    def reset(self):
        self.pos = np.full((self.n, 2), np.nan)
        self.vel = np.zeros((self.n, 2))
        self.unseen = np.full(self.n, np.inf)     # seconds since last matched

    def step(self, det, dt):
        """det: (k, 3) dots with blob multiplicity. Returns (n, 2) positions for this frame: measured, predicted
        while coasting, else NaN. A player inside a merged blob keeps moving on his own prediction (held loosely to
        the blob) and is reported there, so the two neither jump to the blob's centre nor swap names."""
        pts, mult = det[:, :2], det[:, 2] if len(det) else np.zeros(0)
        live = ~np.isnan(self.pos[:, 0])
        pred = self.pos + self.vel * dt
        self.unseen += dt
        out = np.full((self.n, 2), np.nan)
        self.trust = np.zeros(self.n)              # per player this frame: 1 a clean dot, 0.25 a merged blob, 0 none
        used = np.zeros(len(pts), bool)
        li = np.where(live)[0]
        if len(li) and len(pts):
            d = np.hypot(pred[li, None, 0] - pts[None, :, 0], pred[li, None, 1] - pts[None, :, 1])
            gate = GATE_M + GATE_SPEED * np.minimum(self.unseen[li], 2.0)
            cost = np.where(d < gate[:, None], d, 1e6)
            r, c = linear_sum_assignment(cost)
            for a, b in zip(r, c):
                if cost[a, b] >= 1e6:
                    continue
                i = li[a]
                z = pts[b]
                used[b] = True
                out[i] = z
                if mult[b] > 1:                      # own path, held loosely to the blob so it cannot drift off
                    self.pos[i] = pred[i] + 0.3 * (z - pred[i])
                    self.unseen[i] = 0.0
                    out[i] = self.pos[i]
                    self.trust[i] = 0.25
                    continue
                if self.unseen[i] <= 0.2 + dt:
                    self.vel[i] = 0.6 * self.vel[i] + 0.4 * (z - self.pos[i]) / max(self.unseen[i], dt)
                else:
                    self.vel[i] = 0.0
                self.pos[i] = z
                self.unseen[i] = 0.0
                self.trust[i] = 1.0
        for i in li:                                 # unmatched: coast on the prediction for a moment
            if self.unseen[i] > 0 and self.unseen[i] <= COAST_S:
                self.pos[i] = pred[i]
                out[i] = pred[i]
            elif self.unseen[i] > COAST_S:
                self.vel[i] = 0.0
        free = [i for i in range(self.n) if np.isnan(self.pos[i, 0]) or self.unseen[i] > COAST_S]
        for b in np.where(~used)[0]:                 # new dots take free slots
            if not free:
                break
            i = free.pop(0)
            self.pos[i], self.vel[i], self.unseen[i] = pts[b], 0.0, 0.0
            out[i] = pts[b]
            self.trust[i] = 1.0
        return out


def read(video, box, hues=None, debug=None):
    """[(t_sec, [(11,2), (11,2)], [(11,), (11,)] trust) or (t_sec, None) for a gap] for every video frame"""
    hues = hues or team_hues(video, box)
    raw = []
    trackers = [Tracker(), Tracker()]
    last_t, gap = None, True
    for k, (t, img, origin) in enumerate(frames(video, box)):
        d = dots(img, hues, origin, box)
        live = radar_shown(img, origin, box) and sum(len(v) for v in d.values()) >= MIN_DOTS
        if not live:
            raw.append((t, None))
            gap = True
            continue
        if gap:
            for tr in trackers:
                tr.reset()
            gap = False
        dt = (t - last_t) if last_t is not None else 0.0
        last_t = t
        pos = [trackers[j].step(d[j], dt) for j in (0, 1)]
        raw.append((t, pos, [trackers[j].trust.copy() for j in (0, 1)]))
        if debug and k == 300:
            from PIL import Image
            Image.fromarray(img).resize((img.shape[1] * 4, img.shape[0] * 4), Image.NEAREST).save(debug)
    return hues, raw


Q_ACC = 1.0              # m^2/s^3: white-noise acceleration; tuned on synthetic radar clip 1, checked on held-out clip 2
R_M = 0.7                # m: one read's error incl. slow encoder wobble and dots leaning on neighbours (same tuning)
MAX_HIDE_S = 1.0         # a player unread longer than this is a new segment: the smoother never invents a run


def rts_smooth(t, z, w, q=Q_ACC, r=R_M, max_hide=MAX_HIDE_S):
    """Kalman filter forward, Rauch-Tung-Striebel smoother back, constant-velocity model with white acceleration.
    t (n,) seconds, z (n, 2) reads (NaN = none), w (n,) trust per read: 1 a clean dot, less inside a merged blob
    (variance r^2 / w), 0 none. Unlike a moving average it knows how fast a player can change pace, so it takes
    out the pixel grid without blunting a sprint or a cut. Returns (n, 2); NaN outside a segment's first and last
    read and across hides longer than max_hide."""
    n = len(t)
    out = np.full((n, 2), np.nan)
    good = (w > 0) & ~np.isnan(z[:, 0])
    idx = np.where(good)[0]
    if not len(idx):
        return out
    segs, s0 = [], idx[0]
    for a, b in zip(idx[:-1], idx[1:]):
        if t[b] - t[a] > max_hide:
            segs.append((s0, a))
            s0 = b
    segs.append((s0, idx[-1]))
    r2 = r * r
    for s, e in segs:
        m = e - s + 1
        xf = np.zeros((m, 2, 2))          # [k, axis, (pos, vel)]
        xp = np.zeros((m, 2, 2))
        Pf = np.zeros((m, 3))             # shared by both axes: (p00, p01, p11)
        Pp = np.zeros((m, 3))
        dts = np.zeros(m)
        x = np.array([[z[s, 0], 0.0], [z[s, 1], 0.0]])
        p00, p01, p11 = r2, 0.0, 25.0
        for j in range(m):
            k = s + j
            if j:
                dt = t[k] - t[k - 1]
                dts[j] = dt
                x = np.stack([x[:, 0] + dt * x[:, 1], x[:, 1]], 1)
                p00, p01, p11 = (p00 + 2 * dt * p01 + dt * dt * p11 + q * dt ** 3 / 3,
                                 p01 + dt * p11 + q * dt * dt / 2, p11 + q * dt)
            xp[j], Pp[j] = x, (p00, p01, p11)
            if good[k]:
                S = p00 + r2 / w[k]
                k0, k1 = p00 / S, p01 / S
                y = z[k] - x[:, 0]
                x = x + np.stack([k0 * y, k1 * y], 1)
                p00, p01, p11 = (1 - k0) * p00, (1 - k0) * p01, p11 - k1 * p01
            xf[j], Pf[j] = x, (p00, p01, p11)
        xs = xf[-1].copy()
        out[e] = xs[:, 0]
        for j in range(m - 2, -1, -1):
            dt = dts[j + 1]
            f00, f01, f11 = Pf[j]
            q00, q01, q11 = Pp[j + 1]
            # C = Pf F^T Pp^-1, F = [[1, dt], [0, 1]]
            a00, a01 = f00 + dt * f01, f01
            a10, a11 = f01 + dt * f11, f11
            det = q00 * q11 - q01 * q01
            i00, i01, i11 = q11 / det, -q01 / det, q00 / det
            C = np.array([[a00 * i00 + a01 * i01, a00 * i01 + a01 * i11],
                          [a10 * i00 + a11 * i01, a10 * i01 + a11 * i11]])
            xs = xf[j] + (xs - xp[j + 1]) @ C.T
            out[s + j] = xs[:, 0]
    return out


def smooth_track(a, k):
    """centred moving average over k samples of one player's (n, 2) track; samples near a gap or an end keep the
    shortest window that fits, so nothing is invented and nothing is dropped"""
    if k <= 1:
        return a
    out = a.copy()
    h = k // 2
    ok = ~np.isnan(a[:, 0])
    for i in np.where(ok)[0]:
        r = h
        while r > 0 and not (i - r >= 0 and i + r < len(a) and ok[i - r:i + r + 1].all()):
            r -= 1
        out[i] = a[i - r:i + r + 1].mean(axis=0)
    return out


def _rts_raw(raw):
    """each player's reads over the video frames, Kalman-smoothed within each stretch the radar stays on:
    (2, 11, frames, 2)"""
    ts = np.array([r[0] for r in raw])
    out = np.full((2, 11, len(raw), 2), np.nan)
    live = np.array([r[1] is not None for r in raw])
    edges = np.flatnonzero(np.diff(np.r_[0, live.astype(int), 0]))
    for a, b in zip(edges[::2], edges[1::2]):
        for team in (0, 1):
            z = np.stack([raw[f][1][team] for f in range(a, b)], 1)            # (11, m, 2)
            w = np.stack([raw[f][2][team] if len(raw[f]) > 2 else (~np.isnan(raw[f][1][team][:, 0])).astype(float)
                          for f in range(a, b)], 1)
            for j in range(11):
                out[team, j, a:b] = rts_smooth(ts[a:b], z[j], w[j])
    return out


def write_track(raw, out, smooth_s=SMOOTH_S, smoother="rts"):
    """one line per 40 ms from 0 to the last video frame, each from the nearest video frame. Each player's track
    is first smoothed to take out the pixel grid's jitter: by default with the Kalman smoother on every video
    frame (rts_smooth), or with smoother="box" a moving average over smooth_s"""
    ts = np.array([r[0] for r in raw])
    n = int(np.floor(ts[-1] * HZ)) + 1
    k = np.array([int(np.argmin(np.abs(ts - i / HZ))) for i in range(n)])
    live = np.array([raw[j][1] is not None for j in k])
    pos = np.full((2, 11, n, 2), np.nan)
    if smoother == "rts":
        sm = _rts_raw(raw)
        for i in np.where(live)[0]:
            pos[:, :, i] = sm[:, :, k[i]]
    else:
        for i in np.where(live)[0]:
            for team in (0, 1):
                pos[team, :, i] = raw[k[i]][1][team]
        w = max(1, int(round(smooth_s * HZ)) | 1)
        for team in (0, 1):
            for j in range(11):
                pos[team, j] = smooth_track(pos[team, j], w)
    with open(out, "w") as f:
        for i in range(n):
            ms = int(round(i / HZ * 1000))
            if not live[i]:
                f.write(f"F {ms} 0 -1 nan nan nan\n")
                continue
            toks = [f"{team}:{team * 100 + j}:{pos[team, j, i, 0]:.3f}:{pos[team, j, i, 1]:.3f}:0:0"
                    for team in (0, 1) for j in range(11) if not np.isnan(pos[team, j, i, 0])]
            f.write(f"F {ms} 1 -1 nan nan nan " + " ".join(toks) + "\n")


def main():
    video, box, out = sys.argv[1], [int(v) for v in sys.argv[2].split(",")], sys.argv[3]
    debug = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
    hues = [int(v) for v in sys.argv[sys.argv.index("--hues") + 1].split(",")] if "--hues" in sys.argv else None
    hues, raw = read(video, box, hues, debug)
    print("team hues", hues)
    smooth = float(sys.argv[sys.argv.index("--smooth") + 1]) if "--smooth" in sys.argv else SMOOTH_S
    smoother = sys.argv[sys.argv.index("--smoother") + 1] if "--smoother" in sys.argv else "rts"
    write_track(raw, out, smooth, smoother)
    if "--raw" in sys.argv:                       # keep the unsmoothed reads, to re-smooth without re-reading
        import pickle
        pickle.dump(raw, open(sys.argv[sys.argv.index("--raw") + 1], "wb"))
    live = sum(r[1] is not None for r in raw)
    print(f"frames {len(raw)}, radar live in {live} ({live / max(len(raw), 1):.0%})")


if __name__ == "__main__":
    main()
