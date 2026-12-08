"""Read every player's position from a football game's radar (the mini-map) in a gameplay video.

  python3 harix/tools/analysis/radar_track.py <video> <x0,y0,x1,y1> <out track.txt> [--debug <png>]

<x0,y0,x1,y1> is the pitch outline inside the radar, in video pixels: x0,y0 = the corner of one goal line and
touchline, x1,y1 = the opposite corner. The output is in the same "F ..." format as HARIX's ZF_TRACK dump, at 25 Hz,
so movement_vs_real.py reads it unchanged:
  python3 harix/tools/analysis/movement_vs_real.py <metrica dir> <out track.txt>

This is how we measure other games (PES, eFootball, FC) without their code: every big football game draws all 22
players on its radar. What we get from a radar is positions only. There is no ball (unless it is drawn),
no animation, and dots that overlap are lost for a moment. The tool is checked against HARIX itself, where the
real positions are known (see road_to_pes_gameplay.md).

Teams are found by colour: the two most common saturated hues on the radar. Frames where fewer than 16 dots show
(replays, cut-scenes, menus) end a run of play.
"""
import subprocess
import sys

import numpy as np
from scipy import ndimage
from scipy.optimize import linear_sum_assignment

HZ = 25.0
L, W = 105.0, 68.0


def frames(video, box, pad=6):
    """yields (t_sec, rgb crop) for every frame; the crop is the pitch box plus a margin"""
    x0, y0, x1, y1 = box
    cx0, cy0 = max(0, x0 - pad), max(0, y0 - pad)
    w, h = x1 + pad - cx0, y1 + pad - cy0
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                            "stream=r_frame_rate", "-of", "csv=p=0", video], capture_output=True, text=True).stdout
    num, den = probe.strip().split("/")
    fps = float(num) / float(den)
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", video, "-vf", f"crop={w}:{h}:{cx0}:{cy0}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    i = 0
    while True:
        buf = p.stdout.read(w * h * 3)
        if len(buf) < w * h * 3:
            break
        yield i / fps, np.frombuffer(buf, np.uint8).reshape(h, w, 3), (cx0, cy0)
        i += 1


def hsv(rgb):
    a = rgb.astype(np.float32) / 255
    mx, mn = a.max(axis=2), a.min(axis=2)
    d = mx - mn + 1e-6
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, d / (mx + 1e-6), mx


def team_hues(video, box, n=60):
    """the two dominant saturated hues over the first frames that show the radar"""
    hist = np.zeros(36)
    for k, (_, img, origin) in enumerate(frames(video, box)):
        if k % 15:
            continue
        if not radar_shown(img, origin, box):
            continue
        h, s, v = hsv(img)
        m = (s > 0.45) & (v > 0.45)
        hist += np.histogram(h[m], bins=36, range=(0, 360))[0]
        if k > n * 15:
            break
    first = int(hist.argmax())
    masked = hist.copy()
    for j in range(-4, 5):
        masked[(first + j) % 36] = 0
    second = int(masked.argmax())
    return [first * 10 + 5, second * 10 + 5]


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


def dots(img, hues, origin, box):
    """{team: array (k, 2) pitch metres, engine axes: x along the pitch -52.5..52.5, y -34..34}"""
    x0, y0, x1, y1 = box
    h, s, v = hsv(img)
    out = {}
    for t, hc in enumerate(hues):
        dh = np.abs((h - hc + 180) % 360 - 180)
        m = (dh < 20) & (s > 0.4) & (v > 0.35)
        lab, n = ndimage.label(m)
        if n == 0:
            out[t] = np.zeros((0, 2))
            continue
        idx = range(1, n + 1)
        area = ndimage.sum(m, lab, idx)
        cen = np.array(ndimage.center_of_mass(m, lab, idx))
        keep = area >= 4
        area, cen = area[keep], cen[keep]
        if len(area) == 0:
            out[t] = np.zeros((0, 2))
            continue
        unit = np.median(area)
        pts = []
        for a, (cy, cx) in zip(area, cen):   # two dots on top of each other count twice
            for _ in range(max(1, int(round(a / unit)))):
                pts.append(((cx + origin[0] - x0) / (x1 - x0) * L - L / 2,
                            (cy + origin[1] - y0) / (y1 - y0) * W - W / 2))
        out[t] = np.array(pts)
    return out


class Tracker:
    """keeps 11 identities per team by matching each frame's dots to the last known positions"""

    def __init__(self, n=11, gate=4.0):
        self.n, self.gate = n, gate
        self.pos = None

    def step(self, pts):
        if self.pos is None:
            if len(pts) < self.n:
                return None
            self.pos = pts[:self.n].copy()
            return self.pos.copy()
        cur = np.full((self.n, 2), np.nan)
        if len(pts):
            d = np.hypot(self.pos[:, None, 0] - pts[None, :, 0], self.pos[:, None, 1] - pts[None, :, 1])
            r, c = linear_sum_assignment(d)
            for i, j in zip(r, c):
                if d[i, j] < self.gate:
                    cur[i] = pts[j]
        seen = ~np.isnan(cur[:, 0])
        self.pos[seen] = cur[seen]
        return cur


def main():
    video, box, out = sys.argv[1], [int(v) for v in sys.argv[2].split(",")], sys.argv[3]
    debug = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
    hues = team_hues(video, box)
    print("team hues", hues)
    raw = []   # (t, {team: (11,2) with nan}, live)
    trackers = [Tracker(), Tracker()]
    for t, img, origin in frames(video, box):
        d = dots(img, hues, origin, box)
        live = radar_shown(img, origin, box) and sum(len(v) for v in d.values()) >= 16
        if not live:
            trackers = [Tracker(), Tracker()]
            raw.append((t, None))
            continue
        cur = [trackers[k].step(d[k]) for k in (0, 1)]
        raw.append((t, cur if all(c is not None for c in cur) else None))
        if debug and len(raw) == 300:
            from PIL import Image
            Image.fromarray(img).resize((img.shape[1] * 4, img.shape[0] * 4), Image.NEAREST).save(debug)
    # resample to 25 Hz; a gap > 0.5 s in a player's track stays a gap
    with open(out, "w") as f:
        t_end = raw[-1][0]
        k = 0
        prev = None
        for i in range(int(t_end * HZ)):
            tq = i / HZ
            while k + 1 < len(raw) and raw[k + 1][0] <= tq:
                k += 1
            a = raw[k]
            b = raw[k + 1] if k + 1 < len(raw) else a
            if a[1] is None or b[1] is None:
                if prev is not None:
                    f.write(f"F {int(tq * 1000)} 0 -1 nan nan nan\n")
                prev = None
                continue
            w = 0 if b[0] == a[0] else (tq - a[0]) / (b[0] - a[0])
            toks = []
            for team in (0, 1):
                p = a[1][team] * (1 - w) + b[1][team] * w
                for j, (x, y) in enumerate(p):
                    if not np.isnan(x):
                        toks.append(f"{team}:{team * 100 + j}:{x:.2f}:{y:.2f}:0:0")
            f.write(f"F {int(tq * 1000)} 1 -1 nan nan nan " + " ".join(toks) + "\n")
            prev = True


if __name__ == "__main__":
    main()
