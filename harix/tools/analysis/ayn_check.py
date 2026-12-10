"""AYN check: how well scout_video.py reads players from a game's picture, against the exact truth.

HARIX writes, with ZF_TRACK and the frame recorder on, an "R" line per recorded video frame: the game moment and
the camera matrices the renderer drew it with. So every player's true position and torso facing (F lines) can be
put on the picture exactly, and every read compared with the truth:

  found      share of the players whose feet are in the picture that the detector finds (a box whose foot point
             is within half a box height of the true feet)
  extra      boxes that match no player (referees, people in the stands, double boxes)
  ground     the box's foot point taken down to the pitch through the TRUE camera vs the true position (m):
             what the reader gives once the camera is known; a real game's camera has to be estimated on top
  torso      scout_video's torso yaw (0 = facing the camera, 180 = back to it, unsigned) vs the truth, from the
             true facing and the camera's position
  flips      share of torso reads off by more than 135 degrees: front read as back or back as front

  python3 ayn_check.py <video> <track.txt> --models <dir> [--every 1] [--md out.md] [--preview out.png]

The head cannot be checked here: the engine writes no head direction.
"""
import argparse
import math
import sys

import cv2
import numpy as np

import scout_video

FLIPS = (None, 1, 0, -1)        # cv2.flip codes: as is, left-right, upside down, both
FOOT_TOL = 0.5          # x box height
HEIGHT_M = 1.8


def read_track(path):
    """R lines -> {video frame: (ms, P, V, w, h)}; F lines -> {ms: (in play, {(team, pid): (x, y, torso, head)})}.
    head is the facing of the neck node in degrees from +x (nan on tracks written before the engine exported it)"""
    cams, frames = {}, {}
    for line in open(path):
        if line.startswith("R "):
            v = line.split()
            if len(v) < 37:
                continue
            k, ms, w, h = int(v[1]), int(v[2]), int(v[3]), int(v[4])
            P = np.array(v[5:21], float).reshape(4, 4)
            V = np.array(v[21:37], float).reshape(4, 4)
            cams[k] = (ms, P, V, w, h)
        elif line.startswith("F "):
            v = line.split()
            ms = int(v[1])
            ps = {}
            for tok in v[7:]:
                f = tok.split(":")
                if len(f) >= 8:
                    quat = tuple(map(float, f[8:12])) if len(f) >= 12 else None
                    ps[(int(f[0]), int(f[1]))] = (float(f[2]), float(f[3]), float(f[7]), quat)
            frames[ms] = (int(v[2]), ps)
    axis, fit = neck_axis(frames)
    for ms, (inplay, ps) in frames.items():
        for q, (x, y, torso, quat) in ps.items():
            ps[q] = (x, y, torso, head_deg(quat, axis) if quat and axis is not None else math.nan)
    read_track.neck_fit = fit
    return cams, frames


AXES = [np.array(a, float) for a in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
NECK_FIT_DEG = 30.0     # the chosen neck axis must follow the torso this closely (median) to be trusted


def rotate(quat, v):
    """rotate v by the engine quaternion (x, y, z, w)"""
    x, y, z, w = quat
    u = np.array([x, y, z])
    return 2 * (u @ v) * u + (w * w - u @ u) * v + 2 * w * np.cross(u, v)


def head_deg(quat, axis):
    d = rotate(quat, axis)
    return math.degrees(math.atan2(d[1], d[0])) if math.hypot(d[0], d[1]) > 0.2 else math.nan


def _circ(a, b):
    return abs((a - b + 180.0) % 360.0 - 180.0)


def neck_axis(frames, sample=4000):
    """the neck node's local forward axis is not documented: take the one of the six that best follows the
    torso over many players (heads mostly look where the body faces). None if no axis follows it closely."""
    rows = [(t, quat) for _, ps in frames.values() for (_, _, t, quat) in ps.values() if quat]
    if not rows:
        return None, math.nan
    rows = rows[:: max(1, len(rows) // sample)]
    best = (math.inf, None)
    for ax in AXES:
        d = [_circ(head_deg(q, ax), t) for t, q in rows]
        d = [v for v in d if not math.isnan(v)]
        if len(d) > len(rows) / 2:
            best = min(best, (float(np.median(d)), tuple(ax)), key=lambda b: b[0])
    if best[1] is None or best[0] > NECK_FIT_DEG:
        return None, best[0]
    return np.array(best[1]), best[0]


def head_off_torso(frames, deg=45.0):
    """from the engine truth alone: share of in-play player-frames whose head points deg or more off the torso"""
    d = [_circ(hd, t) for inplay, ps in frames.values() if inplay for (_, _, t, hd) in ps.values()
         if not math.isnan(hd)]
    return (float(np.mean(np.array(d) >= deg)), len(d)) if d else (math.nan, 0)


def project(P, V, w, h, pts, mirror):
    """world points (n, 3) -> pixels (n, 2) and in-front mask"""
    X = np.c_[pts, np.ones(len(pts))]
    clip = (P @ V @ X.T).T
    ok = clip[:, 3] > 1e-6
    ndc = clip[:, :2] / np.where(ok, clip[:, 3], 1)[:, None]
    u = (ndc[:, 0] + 1) / 2 * w
    v = (1 - ndc[:, 1]) / 2 * h
    if mirror:
        u = w - u
    return np.c_[u, v], ok


def to_ground(P, V, w, h, uv, mirror):
    """pixel -> point on the pitch plane z = 0 through the camera"""
    u, v = uv
    if mirror:
        u = w - u
    ndc = np.array([2 * u / w - 1, 1 - 2 * v / h])
    inv = np.linalg.inv(P @ V)
    a = inv @ np.array([ndc[0], ndc[1], -1, 1])
    b = inv @ np.array([ndc[0], ndc[1], 1, 1])
    a, b = a[:3] / a[3], b[:3] / b[3]
    if abs(b[2] - a[2]) < 1e-9:
        return np.array([np.nan, np.nan])
    t = -a[2] / (b[2] - a[2])
    return (a + t * (b - a))[:2]


def camera_pos(V):
    R, t = V[:3, :3], V[:3, 3]
    return -R.T @ t


def true_yaw(x, y, torso_deg, cam):
    """unsigned angle between where the torso faces and the direction to the camera, on the ground"""
    d = np.array([math.cos(math.radians(torso_deg)), math.sin(math.radians(torso_deg))])
    g = cam[:2] - np.array([x, y])
    g /= np.linalg.norm(g) + 1e-9
    return math.degrees(math.acos(float(np.clip(d @ g, -1, 1))))


def match(feet_px, heights, boxes):
    """greedy nearest pairs: truth index -> box index"""
    from scipy.optimize import linear_sum_assignment
    if not len(feet_px) or not len(boxes):
        return {}
    foot = np.c_[(boxes[:, 0] + boxes[:, 2]) / 2, boxes[:, 3]]
    bh = boxes[:, 3] - boxes[:, 1]
    D = np.hypot(feet_px[:, None, 0] - foot[None, :, 0], feet_px[:, None, 1] - foot[None, :, 1])
    tol = FOOT_TOL * np.maximum(heights[:, None], bh[None, :])
    C = np.where(D <= tol, D, 1e6)
    r, c = linear_sum_assignment(C)
    return {int(i): int(j) for i, j in zip(r, c) if C[i, j] < 1e6}


def _truth_at(frames, fms, ms):
    j = int(np.argmin(np.abs(fms - ms)))
    return frames[fms[j]] if abs(fms[j] - ms) <= 25 else (0, {})


def _feet(P, V, w, h, ps):
    keys = list(ps)
    base = np.array([[ps[q][0], ps[q][1], 0.0] for q in keys])
    fp, okf = project(P, V, w, h, base, False)
    tp, _ = project(P, V, w, h, base + [0, 0, HEIGHT_M], False)
    heights = np.abs(fp[:, 1] - tp[:, 1])
    inside = okf & (fp[:, 0] >= 0) & (fp[:, 0] < w) & (fp[:, 1] >= 0) & (fp[:, 1] < h) & (heights > 8)
    return keys, base, fp, heights, inside


def _usable(video, cams, frames, fms, every):
    cap = cv2.VideoCapture(video)
    k = -1
    while True:
        ok, img = cap.read()
        if not ok:
            return
        k += 1
        if k % every or k not in cams:
            continue
        ms = cams[k][0]
        inplay, ps = _truth_at(frames, fms, ms)
        if inplay and ps:
            yield k, img


def calibrate(video, cams, frames, fms, det, every, n=6, lags=range(-600, 601, 40)):
    """the recorder's picture orientation and the lag between the stamped game time and the drawn state: the pair
    under which the most true feet land on a detected box over the first n usable frames"""
    score = {}
    for i, (k, img) in enumerate(_usable(video, cams, frames, fms, every)):
        if i >= n:
            break
        ms, P, V, w, h = cams[k]
        for f in FLIPS:
            boxes, _ = scout_video.detect(det, img if f is None else cv2.flip(img, f))
            for lag in lags:
                _, ps = _truth_at(frames, fms, ms + lag)
                if not ps:
                    continue
                _, _, fp, hts, inside = _feet(P, V, w, h, ps)
                score[(f, lag)] = score.get((f, lag), 0) + len(match(fp[inside], hts[inside], boxes))
    (f, lag), _ = max(score.items(), key=lambda kv: (kv[1], -abs(kv[0][1])))
    return f, lag


def evaluate(video, track, models, every=1, preview=None, max_frames=10 ** 9, log=sys.stderr, pitch_filter=True):
    cams, frames = read_track(track)
    fms = np.array(sorted(frames))
    det, pose = scout_video.load(models)
    flip, lag = calibrate(video, cams, frames, fms, det, every)
    print(f"[ayn] picture orientation: cv2.flip code {flip}; drawn state lags the stamp by {lag} ms", file=log)
    rows = []          # per matched player: ground error, torso read, torso truth
    seen = found = extra = 0
    done = 0
    for k, img in _usable(video, cams, frames, fms, every):
        if done >= max_frames:
            break
        ms, P, V, w, h = cams[k]
        _, ps = _truth_at(frames, fms, ms + lag)
        if not ps:
            continue
        if flip is not None:
            img = cv2.flip(img, flip)
        keys, base, fp, heights, inside = _feet(P, V, w, h, ps)
        idx = np.flatnonzero(inside)
        boxes, _ = scout_video.detect(det, img)
        if pitch_filter and len(boxes):
            boxes = boxes[scout_video.on_pitch(img, boxes)]     # what scout_video keeps by default
        pairs = match(fp[idx], heights[idx], boxes)
        seen += len(idx)
        found += len(pairs)
        extra += len(boxes) - len(pairs)
        cam = camera_pos(V)
        if pairs:
            bsel = boxes[list(pairs.values())]
            kps, kcs = pose(img, bboxes=bsel.tolist())
            for (ti, bi), kp, kc in zip(pairs.items(), kps, kcs):
                q = keys[idx[ti]]
                b = boxes[bi]
                g = to_ground(P, V, w, h, ((b[0] + b[2]) / 2, b[3]), False)
                torso, head = scout_video.angles(kp, kc)
                hd = ps[q][3]
                rows.append(dict(err=float(np.hypot(*(g - base[idx[ti], :2]))), torso=torso,
                                 truth=true_yaw(ps[q][0], ps[q][1], ps[q][2], cam), px=float(heights[idx[ti]]),
                                 head=abs(head) if not math.isnan(head) else math.nan,
                                 head_truth=true_yaw(ps[q][0], ps[q][1], hd, cam) if not math.isnan(hd) else math.nan))
        if preview and done == 0:
            out = img.copy()
            for p, ins in zip(fp, inside):
                if ins:
                    cv2.circle(out, (int(p[0]), int(p[1])), 4, (0, 255, 0), 1)
            for b in boxes:
                cv2.rectangle(out, (int(b[0]), int(b[1])), (int(b[2]), int(b[3])), (0, 255, 255), 1)
            cv2.imwrite(preview, out)
        done += 1
        print(f"[ayn] frame {k} ms {ms}: {len(idx)} in view, {len(pairs)} found, {len(boxes)} boxes", file=log)
    r = summarize(rows, seen, found, extra, done)
    r["lag_ms"], r["flip"] = lag, flip
    r["neck_fit_deg"] = getattr(read_track, "neck_fit", math.nan)
    r["head_off_torso_45"], r["head_off_torso_n"] = head_off_torso(frames)
    return r


def summarize(rows, seen, found, extra, frames):
    err = np.array([r["err"] for r in rows])
    t = np.array([r["torso"] for r in rows], float)
    tt = np.array([r["truth"] for r in rows], float)
    ok = ~np.isnan(t)
    d = np.abs(t[ok] - tt[ok])
    q = lambda a, p: float(np.percentile(a, p)) if len(a) else math.nan
    return dict(frames=frames, players_in_view=seen, found=found / seen if seen else math.nan,
                extra_per_frame=extra / frames if frames else math.nan,
                ground_median_m=q(err, 50), ground_p90_m=q(err, 90),
                torso_reads=int(ok.sum()), torso_read_share=float(ok.mean()) if len(ok) else math.nan,
                torso_median_deg=q(d, 50), torso_p90_deg=q(d, 90),
                torso_within_45=float(np.mean(d <= 45)) if len(d) else math.nan,
                torso_flips=float(np.mean(d > 135)) if len(d) else math.nan,
                player_px_median=q(np.array([r["px"] for r in rows]), 50), **_head_summary(rows))


def _head_summary(rows):
    h = np.array([r.get("head", math.nan) for r in rows], float)
    ht = np.array([r.get("head_truth", math.nan) for r in rows], float)
    has = ~np.isnan(ht)
    ok = has & ~np.isnan(h)
    d = np.abs(h[ok] - ht[ok])
    q = lambda a, p: float(np.percentile(a, p)) if len(a) else math.nan
    return dict(head_truths=int(has.sum()), head_read_share=float(ok.sum() / has.sum()) if has.any() else math.nan,
                head_median_deg=q(d, 50), head_p90_deg=q(d, 90),
                head_within_45=float(np.mean(d <= 45)) if len(d) else math.nan)


def to_md(r):
    return "\n".join([
        "| what | value |", "|---|---|",
        f"| frames checked | {r['frames']} (picture flip {r.get('flip')}, state lag {r.get('lag_ms')} ms) |",
        f"| players in view (frames x players) | {r['players_in_view']} |",
        f"| found | {r['found']:.3f} |",
        f"| extra boxes per frame | {r['extra_per_frame']:.2f} |",
        f"| player height in the picture (median) | {r['player_px_median']:.0f} px |",
        f"| ground position, true camera: median / 90% | {r['ground_median_m']:.2f} / {r['ground_p90_m']:.2f} m |",
        f"| torso read at all | {r['torso_read_share']:.3f} ({r['torso_reads']}) |",
        f"| torso error: median / 90% | {r['torso_median_deg']:.0f} / {r['torso_p90_deg']:.0f} deg |",
        f"| torso within 45 deg | {r['torso_within_45']:.3f} |",
        f"| torso front/back flips (> 135 deg) | {r['torso_flips']:.3f} |",
        f"| head truth on the track (neck axis fit, median off torso) | {r['head_truths']} ({r.get('neck_fit_deg', math.nan):.0f} deg) |",
        f"| head read at all | {r['head_read_share']:.3f} |",
        f"| head error: median / 90% | {r['head_median_deg']:.0f} / {r['head_p90_deg']:.0f} deg |",
        f"| head within 45 deg | {r['head_within_45']:.3f} |",
        f"| engine truth: head 45 deg or more off the torso | {r.get('head_off_torso_45', math.nan):.3f} "
        f"({r.get('head_off_torso_n', 0)} player-frames) |"]) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("track")
    ap.add_argument("--models", required=True)
    ap.add_argument("--every", type=int, default=1)
    ap.add_argument("--max-frames", type=int, default=10 ** 9)
    ap.add_argument("--preview")
    ap.add_argument("--md")
    ap.add_argument("--all-people", action="store_true", help="skip the pitch filter scout_video uses by default")
    a = ap.parse_args()
    r = evaluate(a.video, a.track, a.models, a.every, preview=a.preview, max_frames=a.max_frames,
                 pitch_filter=not a.all_people)
    md = to_md(r)
    if a.md:
        open(a.md, "w").write(md)
    sys.stdout.write(md)


if __name__ == "__main__":
    main()
