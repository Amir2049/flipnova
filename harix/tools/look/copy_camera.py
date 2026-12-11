"""Copy a game's broadcast camera from its footage: where the camera stands, how high, how far it tilts
down, how wide it sees, and how it moves with play - read off the pitch markings in every frame.

    copy_camera.py fit  clip.mp4 [--every 5] --out cam.jsonl [--preview out.png]
    copy_camera.py truth track.txt --out cam.jsonl          (HARIX: the exact camera from the R lines)
    copy_camera.py check est.jsonl truth.jsonl               (how far the fit is from the truth)
    copy_camera.py compare a.jsonl b.jsonl [--md out.md]     (two cameras side by side)

How a frame is read. The markings of a 105 x 68 m pitch (Law 1) are sampled every 10 cm. A camera is a
pinhole with square pixels and its centre in the middle of the picture, no roll (a broadcast head is
levelled), so six numbers: position (x, y, z), pan, tilt and vertical field of view. The white line pixels
are found in the picture (brighter than the grass on both sides, in long thin pieces so shirts and the
ball drop out; see line_pixels). A camera is scored by a symmetric chamfer distance, each side clamped at CLAMP px: model points
to the nearest line pixel, and line pixels to the nearest model point. The first frame is found by a
coarse search over cameras on the near side of the pitch; each later frame starts from the one before.
Frames that fit badly (replays, close-ups, cut-aways) are marked and left out of the summaries.

Coordinates are the engine's: x along the pitch (+ right as the main camera sees it), y across it with the
main camera on the -y side, z up, metres, origin on the centre spot.

Measures, per frame: camera position, height, distance from the near touchline, tilt below the horizon,
vertical field of view, the point on the pitch at the picture's centre (the aim), and from those the
summaries: medians and spreads, how much the camera itself travels along the touchline as the aim moves
(dolly), how much it zooms as the aim moves, and how fast the aim moves.
"""
import argparse
import json
import math
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

W, H = 1280, 720
HALF_L, HALF_W = 52.5, 34.0
CLAMP = 12.0            # px
STEP = 0.10             # m between model points
HUD_TOP, HUD_BOTTOM = 0.10, 0.92   # rows outside this band hold score bars and name plates
RADAR = (0.41, 0.59, 0.77, 1.0)    # the minimap box (x0, x1, y0, y1 as fractions): it draws a pitch of its own
GOOD = 3.5              # px: a fit at or under this mean clamped distance is a main-camera frame
SEARCH_WAIT = 1.0       # s of video between full searches while no main-camera frame is found


# --- the pitch ---------------------------------------------------------------------------------------------

def _seg(a, b):
    """points and unit tangents along a straight marking"""
    a, b = np.array(a, float), np.array(b, float)
    n = max(2, int(np.linalg.norm(b - a) / STEP) + 1)
    d = (b - a) / np.linalg.norm(b - a)
    return np.c_[a + (b - a) * np.linspace(0, 1, n)[:, None], np.tile(d, (n, 1))]


def _arc(c, r, t0, t1):
    n = max(2, int(abs(t1 - t0) * r / STEP) + 1)
    t = np.linspace(t0, t1, n)
    return np.c_[c[0] + r * np.cos(t), c[1] + r * np.sin(t), -np.sin(t), np.cos(t)]


def pitch_points():
    """(n, 3) points on every marking of a 105 x 68 m pitch, z = 0, and (n, 3) unit tangents"""
    L, Wd = HALF_L, HALF_W
    p = [_seg((-L, -Wd), (L, -Wd)), _seg((-L, Wd), (L, Wd)), _seg((-L, -Wd), (-L, Wd)), _seg((L, -Wd), (L, Wd)),
         _seg((0, -Wd), (0, Wd)), _arc((0, 0), 9.15, 0, 2 * math.pi)]
    for s in (-1, 1):
        gx = s * L
        for depth, half in ((16.5, 20.16), (5.5, 9.16)):
            ix = gx - s * depth
            p += [_seg((gx, -half), (ix, -half)), _seg((gx, half), (ix, half)), _seg((ix, -half), (ix, half))]
        spot = gx - s * 11.0
        a = math.acos(5.5 / 9.15)           # where the arc leaves the penalty area's front line
        mid = math.pi if s > 0 else 0.0
        p.append(_arc((spot, 0), 9.15, mid - a, mid + a))
    pts = np.vstack(p)
    z = np.zeros(len(pts))
    return np.c_[pts[:, :2], z], np.c_[pts[:, 2:], z]


PITCH, TANGENT = pitch_points()


# --- the camera --------------------------------------------------------------------------------------------

def axes(pan, tilt):
    """pan: heading from +y toward +x (rad); tilt: down from the horizon (rad). -> right, up, forward"""
    f = np.array([math.sin(pan) * math.cos(tilt), math.cos(pan) * math.cos(tilt), -math.sin(tilt)])
    r = np.array([math.cos(pan), -math.sin(pan), 0.0])
    u = np.cross(r, f)
    return r, u, f


def project(cam, pts, w=W, h=H):
    """cam = (x, y, z, pan, tilt, fov_v) -> pixels (n, 2), in front (n,)"""
    x, y, z, pan, tilt, fov = cam
    r, u, f = axes(pan, tilt)
    d = pts - np.array([x, y, z])
    zc = d @ f
    ok = zc > 0.5
    fp = (h / 2) / math.tan(fov / 2)
    zc = np.where(ok, zc, 1.0)
    return np.c_[w / 2 + fp * (d @ r) / zc, h / 2 - fp * (d @ u) / zc], ok


def aim(cam):
    """the point on the pitch under the picture's centre"""
    x, y, z, pan, tilt, _ = cam
    _, _, f = axes(pan, tilt)
    if f[2] >= -1e-6:
        return np.array([np.nan, np.nan])
    t = -z / f[2]
    return np.array([x + t * f[0], y + t * f[1]])


def describe(cam):
    a = aim(cam)
    x, y, z, pan, tilt, fov = cam
    return dict(x=x, y=y, z=z, pan=math.degrees(pan), tilt=math.degrees(tilt), fov=math.degrees(fov),
                aim_x=float(a[0]), aim_y=float(a[1]), back=-HALF_W - y,
                dist=float(math.dist((x, y, z), (a[0], a[1], 0))) if np.isfinite(a).all() else math.nan)


# --- the picture -------------------------------------------------------------------------------------------

LINE_GAP, LINE_LIFT, LINE_MIN = 3, 6, 25   # px to the grass on each side, grey levels over it, piece length
LINE_COHERENCE = 0.5                        # structure-tensor coherence: one clear direction around the pixel


def _shift(a, dy, dx):
    """a moved by (dy, dx), edges repeated (no wrap-around)"""
    h, w = a.shape[:2]
    p = np.pad(a, ((abs(dy), abs(dy)), (abs(dx), abs(dx))), mode="edge")
    return p[abs(dy) - dy:abs(dy) - dy + h, abs(dx) - dx:abs(dx) - dx + w]


def line_pixels(img, gap=LINE_GAP, lift=LINE_LIFT, min_len=LINE_MIN, coherence=LINE_COHERENCE):
    """(n, 2) pixel coordinates of white pitch-line pixels, in a W x H picture.

    The line-pixel test of Farin, Krabbe, de With and Effelsberg (2004, "Robust camera calibration for sport
    videos using court models"): a line pixel is brighter by `lift` than both pixels `gap` px away on either
    side, across (left/right) or along (above/below) the picture, and here both of those must be grass. That
    keeps faint one-pixel lines (PES draws them 15-30 levels over the grass) and drops white things that are
    not on grass: stands, boards, logo mats, the score bar. A structure-tensor check keeps pixels with one
    clear direction around them, and only pieces at least `min_len` px long and thin for their size are kept
    (shirts, the ball, the net's knots).
    """
    img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
    g = cv2.GaussianBlur(img, (3, 3), 0)
    lum = g.astype(np.float32).mean(2)
    hsv = cv2.cvtColor(g, cv2.COLOR_BGR2HSV)
    grass = ((hsv[..., 0] >= 28) & (hsv[..., 0] <= 60) & (hsv[..., 1] >= 45)).astype(np.uint8)
    m = np.zeros((H, W), bool)
    for dy, dx in ((0, gap), (gap, 0)):
        m |= ((lum - _shift(lum, dy, dx) > lift) & (lum - _shift(lum, -dy, -dx) > lift)
              & (_shift(grass, dy, dx) > 0) & (_shift(grass, -dy, -dx) > 0))
    gx, gy = cv2.Sobel(lum, cv2.CV_32F, 1, 0, 3), cv2.Sobel(lum, cv2.CV_32F, 0, 1, 3)
    jxx, jyy, jxy = (cv2.blur(v, (7, 7)) for v in (gx * gx, gy * gy, gx * gy))
    m &= np.sqrt((jxx - jyy) ** 2 + 4 * jxy * jxy) > coherence * (jxx + jyy + 1e-6)
    vv, uu = np.mgrid[0:H, 0:W]
    m &= readable(uu, vv)
    # pieces: a one-pixel gap must not split a line, so group on a slightly grown mask
    grown = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(grown, connectivity=8)
    keep = np.zeros(n, bool)
    for i in range(1, n):
        bw, bh, area = st[i, 2], st[i, 3], st[i, 4]
        keep[i] = max(bw, bh) >= min_len and area < 0.25 * bw * bh + 8 * max(bw, bh)
    ys, xs = np.nonzero(keep[lab] & m)
    pts = np.c_[xs, ys].astype(float)
    if len(pts) > 6000:
        pts = pts[np.random.default_rng(0).choice(len(pts), 6000, replace=False)]
    return pts


# --- fitting -----------------------------------------------------------------------------------------------

class Frame:
    """one picture's line pixels, ready to score cameras against at a few scales"""

    def __init__(self, pix):
        self.pix = pix
        self.levels = {}
        for s in (4, 2, 1):
            w, h = W // s, H // s
            m = np.full((h, w), 255, np.uint8)
            q = (pix / s).astype(int)
            m[q[:, 1].clip(0, h - 1), q[:, 0].clip(0, w - 1)] = 0
            self.levels[s] = (cv2.distanceTransform(m, cv2.DIST_L2, 3), np.unique(q, axis=0))

    def cost(self, cam, s=1, clamp=CLAMP, need=300):
        """mean of the two clamped chamfer distances, in full-size pixels"""
        if not (5 < cam[2] < 80) or not (math.radians(4) < cam[5] < math.radians(70)):
            return 1e3
        dt, q = self.levels[s]
        h, w = dt.shape
        uv, ok = project(cam, PITCH)
        uv = uv / s
        inside = in_band(uv, ok, w, h)
        if inside.sum() < need:
            return 1e3
        m = uv[inside].astype(int)
        c = clamp / s
        fwd = np.minimum(dt[m[:, 1], m[:, 0]], c).mean()
        mm = np.full((h, w), 255, np.uint8)
        mm[m[:, 1], m[:, 0]] = 0
        back = np.minimum(cv2.distanceTransform(mm, cv2.DIST_L2, 3)[q[:, 1], q[:, 0]], c).mean()
        return 0.5 * (fwd + back) * s


RADII = (60.0, 30.0, 15.0, 8.0, 5.0)   # px: ICP match radius, wide first


def readable(u, v, w=W, h=H):
    """where line pixels can be read at all: inside the picture, off the HUD"""
    radar = (u >= w * RADAR[0]) & (u < w * RADAR[1]) & (v >= h * RADAR[2]) & (v < h * RADAR[3])
    return (u >= 0) & (u < w) & (v >= h * HUD_TOP) & (v < h * HUD_BOTTOM) & ~radar


def in_band(uv, ok, w=W, h=H):
    """projected points where line pixels can have been read"""
    return ok & readable(uv[:, 0], uv[:, 1], w, h)


def refine(cam, frame, radii=RADII):
    """iterative closest point, point-to-line (Chen and Medioni 1991): pair each projected marking point
    with the nearest line pixel and each line pixel with the nearest marking point, within a radius, then
    fit the six camera numbers by least squares to the pairs' distances across the marking (a pair may
    slide along its line freely, which is what lets it converge fast), repeat as the radius narrows.
    Pairs run both ways, so a camera cannot settle by shrinking the pitch onto one line."""
    pix = frame.pix
    ptree = cKDTree(pix)
    scale = np.array([5, 5, 3, 0.05, 0.03, 0.05])
    cam = np.array(cam, float)
    for rad in radii:
        for _ in range(8):
            uv, ok = project(tuple(cam), PITCH)
            idx = np.nonzero(in_band(uv, ok))[0]
            if len(idx) < 100:
                return 1e3, tuple(cam)
            d1, j1 = ptree.query(uv[idx], distance_upper_bound=rad)
            f1 = np.isfinite(d1)
            d2, j2 = cKDTree(uv[idx]).query(pix, distance_upper_bound=rad)
            f2 = np.isfinite(d2)
            A = np.r_[idx[f1], idx[j2[f2]]]
            B = np.r_[j1[f1], np.nonzero(f2)[0]]
            if len(A) < 50:
                break
            X, Tg, P = PITCH[A], TANGENT[A], pix[B]

            def res(q):
                c = tuple(cam + q * scale)
                u, o = project(c, X)
                u2, _ = project(c, X + 0.3 * Tg)
                t = u2 - u
                n = np.c_[-t[:, 1], t[:, 0]] / (np.linalg.norm(t, axis=1, keepdims=True) + 1e-9)
                e = u - P
                r = np.c_[(e * n).sum(1), 0.1 * (e * (t / (np.linalg.norm(t, axis=1, keepdims=True) + 1e-9))).sum(1)]
                r[~o] = rad
                return (r / rad).ravel()
            # a step at most one scale unit per pairing (5 m, 3 degrees): the pairs are only right near
            # where they were made, and an unbounded step flew the camera kilometres away
            r = least_squares(res, np.zeros(6), loss="soft_l1", f_scale=0.3, max_nfev=80, bounds=(-1, 1))
            cam = cam + r.x * scale
            if np.abs(r.x).max() < 2e-3:
                break
    return frame.cost(tuple(cam)), tuple(cam)


def aimed(cx, cy, cz, ax, ay, fov):
    d = np.array([ax - cx, ay - cy, -cz])
    return (cx, cy, cz, math.atan2(d[0], d[1]), math.atan2(cz, math.hypot(d[0], d[1])), math.radians(fov))


def search(frame, keep=40):
    """a first frame: score a grid of cameras on the near side at the coarsest scale, refine the best few"""
    cands = []
    for cy in (-42, -55, -70, -90, -115):
        for cz in (10, 16, 24, 34, 48):
            for ax in np.arange(-48, 49, 8):
                for dolly in (0.0, 0.5, 0.9):
                    for ay in (-16, -4, 8):
                        for fov in (12, 18, 26, 36):
                            c = aimed(dolly * ax, cy, cz, ax, ay, fov)
                            cands.append((frame.cost(c, 4, 60.0, need=100), c))
    cands.sort(key=lambda t: t[0])
    best = (1e9, None)
    for _, c in cands[:keep]:
        r = refine(c, frame)
        if r[0] < best[0]:
            best = r
        if best[0] < GOOD * 0.5:
            break
    return best


def fit_video(path, every=5, prev_cam=None):
    c = cv2.VideoCapture(path)
    fps = c.get(cv2.CAP_PROP_FPS) or 25
    rows, cam, k = [], prev_cam, 0
    next_search = 0.0     # s: a full search is slow, so after one finds nothing wait this long before the next
    while True:
        ok, img = c.read()
        if not ok:
            break
        if k % every == 0:
            pix = line_pixels(img)
            if len(pix) >= 200:
                frame = Frame(pix)
                res = refine(cam, frame) if cam is not None else (1e9, None)
                if res[0] > GOOD and k / fps >= next_search:   # lost it, or a cut: look again from scratch
                    fresh = search(frame)
                    res = min(res, fresh, key=lambda t: t[0])
                    if res[0] > GOOD:                   # a menu, a fly-over, a replay: not worth every frame
                        next_search = k / fps + SEARCH_WAIT
                err, cand = res
                if cand is not None:
                    row = dict(frame=k, t=k / fps, err=float(err), good=bool(err <= GOOD), cam=list(map(float, cand)))
                    row.update(describe(cand))
                    rows.append(row)
                    cam = cand if err <= GOOD else None
                    print(f"{k:5d} err {err:5.2f} z {row['z']:5.1f} back {row['back']:5.1f} tilt {row['tilt']:5.1f} "
                          f"fov {row['fov']:5.1f} aim {row['aim_x']:6.1f} {row['aim_y']:6.1f}", file=sys.stderr)
        k += 1
    return rows


# --- HARIX truth -------------------------------------------------------------------------------------------

def truth_rows(track):
    rows = []
    for line in open(track):
        if not line.startswith("R "):
            continue
        v = line.split()
        if len(v) < 37 or float(v[5]) == 0:
            continue
        k, ms = int(v[1]), int(v[2])
        P = np.array(v[5:21], float).reshape(4, 4)
        V = np.array(v[21:37], float).reshape(4, 4)
        R, t = V[:3, :3], V[:3, 3]
        C = -R.T @ t
        f = -R[2]                                    # OpenGL looks down -z
        pan = math.atan2(f[0], f[1])
        tilt = math.asin(-f[2] / np.linalg.norm(f))
        fov = 2 * math.atan(1 / P[1, 1])
        cam = (float(C[0]), float(C[1]), float(C[2]), pan, tilt, fov)
        row = dict(frame=k, t=ms / 1000, err=0.0, good=True, cam=list(cam))
        row.update(describe(cam))
        rows.append(row)
    return rows


# --- summaries ---------------------------------------------------------------------------------------------

KEYS = ("z", "back", "tilt", "fov", "dist", "aim_y")


def load(path):
    return [json.loads(l) for l in open(path) if l.strip()]


def summary(rows):
    g = [r for r in rows if r["good"]]
    out = dict(frames=len(rows), good=len(g))
    if len(g) < 3:
        return out
    for k in KEYS:
        v = np.array([r[k] for r in g])
        out[k] = (float(np.median(v)), float(np.percentile(v, 10)), float(np.percentile(v, 90)))
    ax = np.array([r["aim_x"] for r in g])
    cx = np.array([r["x"] for r in g])
    fov = np.array([r["fov"] for r in g])
    if np.ptp(ax) > 5:
        out["dolly"] = float(np.polyfit(ax, cx, 1)[0])             # camera x per metre of aim x
        out["zoom_vs_aim"] = float(np.polyfit(np.abs(ax), fov, 1)[0])  # degrees of fov per metre toward a goal
    t = np.array([r["t"] for r in g])
    if len(t) > 3:
        dt = np.diff(t)
        sp = np.hypot(np.diff(ax), np.diff([r["aim_y"] for r in g])) / np.where(dt > 0, dt, np.nan)
        sp = sp[(dt > 0) & (dt < 0.5)]
        if len(sp):
            out["aim_speed"] = (float(np.median(sp)), float(np.percentile(sp, 90)))
    return out


def fmt(v):
    if isinstance(v, tuple) or isinstance(v, list):
        return f"{v[0]:.1f} ({v[1]:.1f}-{v[2]:.1f})" if len(v) == 3 else f"{v[0]:.1f} / {v[1]:.1f}"
    return f"{v:.2f}" if isinstance(v, float) else str(v)


NAMES = dict(frames="frames read", good="main-camera frames", z="height (m)", back="behind the touchline (m)",
             tilt="tilt down (deg)", fov="vertical fov (deg)", dist="to the aim point (m)",
             aim_y="aim across the pitch (m)", dolly="dolly: camera x per m of aim x",
             zoom_vs_aim="fov change per m toward a goal (deg)", aim_speed="aim speed median / p90 (m/s)")


def compare_table(named):
    s = {n: summary(load(p)) for n, p in named}
    head = "| | " + " | ".join(n for n, _ in named) + " |\n|---|" + "---|" * len(named) + "\n"
    body = ""
    for k, label in NAMES.items():
        body += f"| {label} | " + " | ".join(fmt(s[n][k]) if k in s[n] else "-" for n, _ in named) + " |\n"
    return head + body


def check(est, tru):
    t = {r["frame"]: r for r in load(tru)}
    d = {k: [] for k in ("z", "back", "tilt", "fov", "aim_x", "aim_y")}
    n = 0
    for r in load(est):
        if not r["good"]:
            continue
        # the recorder's frame index and the truth's R index count the same frames
        tr = t.get(r["frame"])
        if tr is None:
            continue
        n += 1
        for k in d:
            d[k].append(r[k] - tr[k])
    return n, {k: (float(np.median(np.abs(v))), float(np.percentile(np.abs(v), 90))) for k, v in d.items() if v}


def preview(path, rows, out, n=4):
    g = [r for r in rows if r["good"]]
    if not g:
        return
    picks = [g[int(i)] for i in np.linspace(0, len(g) - 1, n)]
    c = cv2.VideoCapture(path)
    tiles = []
    for r in picks:
        c.set(cv2.CAP_PROP_POS_FRAMES, r["frame"])
        ok, img = c.read()
        img = cv2.resize(img, (W, H))
        uv, okk = project(tuple(r["cam"]), PITCH)
        for (u, v), o in zip(uv.astype(int), okk):
            if o and 0 <= u < W and 0 <= v < H:
                img[v, u] = (255, 0, 255)
        cv2.putText(img, f"h {r['z']:.0f}m  back {r['back']:.0f}m  tilt {r['tilt']:.0f}  fov {r['fov']:.0f}",
                    (20, H - 20), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2, cv2.LINE_AA)
        tiles.append(cv2.resize(img, (640, 360)))
    while len(tiles) % 2:
        tiles.append(np.zeros_like(tiles[0]))
    cv2.imwrite(out, np.vstack([np.hstack(tiles[i:i + 2]) for i in range(0, len(tiles), 2)]))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("fit"); a.add_argument("video"); a.add_argument("--every", type=int, default=5)
    a.add_argument("--out", required=True); a.add_argument("--preview")
    b = sub.add_parser("truth"); b.add_argument("track"); b.add_argument("--out", required=True)
    c = sub.add_parser("check"); c.add_argument("est"); c.add_argument("truth")
    d = sub.add_parser("compare"); d.add_argument("files", nargs="+"); d.add_argument("--md")
    o = ap.parse_args()
    if o.cmd == "fit":
        rows = fit_video(o.video, o.every)
        with open(o.out, "w") as f:
            for r in rows:
                f.write(json.dumps(r) + "\n")
        if o.preview:
            preview(o.video, rows, o.preview)
        print(json.dumps(summary(rows)))
    elif o.cmd == "truth":
        rows = truth_rows(o.track)
        with open(o.out, "w") as f:
            for r in rows:
                f.write(json.dumps(r) + "\n")
        print(json.dumps(summary(rows)))
    elif o.cmd == "check":
        n, e = check(o.est, o.truth)
        print(f"{n} frames matched")
        for k, (med, p90) in e.items():
            print(f"  {k:6s} |error| median {med:.2f}  p90 {p90:.2f}")
    elif o.cmd == "compare":
        named = [(p.split("/")[-1].rsplit(".", 1)[0], p) for p in o.files]
        t = compare_table(named)
        print(t)
        if o.md:
            open(o.md, "w").write(t)


if __name__ == "__main__":
    main()
