"""Draw a game-style radar video from tracking whose true positions are known, so radar_track.py can be graded.

  python3 harix/tools/analysis/radar_synth.py <out.mp4> <truth track.txt> --skc <tracking.jsonl> <match dir>
         [--start-min 10] [--minutes 3] [--fps 60] [--style pes|plain] [--hide 20,4]

The video is a 1920x1080 frame of textured "game" background with a radar in the bottom centre, drawn the way
football games draw theirs: a dark translucent pitch, a pale outline and halfway line, a coloured dot per player,
a white ball dot and a highlighted ring on the player the user controls. It is then H.264-compressed, which
smears colours like a real capture does. Every `--hide a,b` seconds the radar disappears for b seconds, as it does
in replays and cut-scenes.

The truth file is the same "F ..." format radar_track.py writes, at 25 Hz, in the radar's own axes (x along the
pitch, y down the screen), so the two compare frame by frame. The radar's pitch box in the video is printed and
written next to the truth as <truth>.box.
"""
import argparse
import os
import subprocess
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from mizan import skillcorner_loader  # noqa: E402

L, W = 105.0, 68.0
FRAME = (1920, 1080)
BOX = (855, 905, 1065, 1041)        # x0, y0, x1, y1: 210 x 136 px, about 0.5 m per pixel, like a PES radar
STYLES = {
    # dot radius px, team colours (RGB), outline, controlled-player ring
    "pes": dict(r=3, colours=[(230, 40, 40), (40, 90, 235)], line=(200, 200, 200), ring=(250, 230, 40)),
    "plain": dict(r=3, colours=[(230, 40, 40), (40, 90, 235)], line=(200, 200, 200), ring=None),
}


def to_px(x, y):
    x0, y0, x1, y1 = BOX
    return (x0 + (x + L / 2) / L * (x1 - x0), y0 + (y + W / 2) / W * (y1 - y0))


def background(rng):
    """a busy stand-in for the game picture behind the radar: grass stripes, blobs and noise"""
    w, h = FRAME
    img = np.zeros((h, w, 3), np.uint8)
    img[:] = (40, 120, 45)
    for s in range(0, w, 120):
        img[:, s:s + 60] = (48, 135, 52)
    for _ in range(40):
        c = tuple(int(v) for v in rng.integers(0, 255, 3))
        cv2.circle(img, (int(rng.integers(0, w)), int(rng.integers(0, h))), int(rng.integers(5, 40)), c, -1)
    return img


def draw(bg, players, ball, controlled, style, shown):
    img = bg.copy()
    if not shown:
        return img
    st = STYLES[style]
    x0, y0, x1, y1 = BOX
    sub = img[y0 - 6:y1 + 7, x0 - 6:x1 + 7]
    sub[:] = (sub * 0.35 + np.array([10, 30, 12]) * 0.65).astype(np.uint8)
    S = 16                                                  # sub-pixel drawing (cv2 shift)
    q = lambda p: (int(round(p[0] * S)), int(round(p[1] * S)))
    cv2.rectangle(img, (x0, y0), (x1, y1), st["line"], 1)
    cv2.line(img, ((x0 + x1) // 2, y0), ((x0 + x1) // 2, y1), st["line"], 1)
    for team, x, y in players:
        if np.isnan(x):
            continue
        cv2.circle(img, q(to_px(x, y)), st["r"] * S, st["colours"][team], -1, cv2.LINE_AA, 4)
    if controlled is not None and st["ring"] and not np.isnan(controlled[0]):
        cv2.circle(img, q(to_px(*controlled)), (st["r"] + 2) * S, st["ring"], 1, cv2.LINE_AA, 4)
    if ball is not None and not np.isnan(ball[0]):
        cv2.circle(img, q(to_px(*ball)), 2 * S, (255, 255, 255), -1, cv2.LINE_AA, 4)
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("truth")
    ap.add_argument("--skc", nargs=2, required=True, metavar=("TRACKING", "MATCH_DIR"))
    ap.add_argument("--start-min", type=float, default=10.0)
    ap.add_argument("--minutes", type=float, default=3.0)
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--style", default="pes", choices=STYLES)
    ap.add_argument("--hide", default="20,4")
    ap.add_argument("--crf", type=int, default=23)
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args()

    m = skillcorner_loader.load(a.skc[1], a.skc[0])
    hz = 25.0
    i0 = int(a.start_min * 60 * hz)
    every, hide = (float(v) for v in a.hide.split(","))
    write(m, a.out, a.truth, i0, int(a.minutes * 60 * hz), fps=a.fps, style=a.style, every=every, hide=hide,
          crf=a.crf, seed=a.seed)
    print("radar box", ",".join(map(str, BOX)))


def write(m, out, truth, i0, n25, fps=60, style="pes", every=20.0, hide=4.0, crf=23, seed=0):
    """render frames i0 .. i0+n25 (25 Hz) of match m as a radar video, and write the truth track"""
    hz = 25.0
    i1 = i0 + n25
    keys = sorted(m.pos, key=lambda k: (m.team[k], k))
    bg = background(np.random.default_rng(seed))
    shown_at = lambda t: (t % every) < every - hide if every > 0 else True

    def at(t, arr):
        f = i0 + t * hz
        k = min(int(np.floor(f)), i1 - 2)
        w = f - k
        return arr[k] * (1 - w) + arr[k + 1] * w

    w, h = FRAME
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{w}x{h}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "veryfast",
                            "-crf", str(crf), "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for i in range(int(n25 / hz * fps)):
        t = i / fps
        players = [(m.team[k], *at(t, m.pos[k])) for k in keys]
        ball = at(t, m.ball)
        ctrl = None          # the user controls whoever of team 0 is nearest the ball
        if not np.isnan(ball[0]):
            own = [(np.hypot(x - ball[0], y - ball[1]), (x, y)) for tm, x, y in players if tm == 0 and not np.isnan(x)]
            ctrl = min(own)[1] if own else None
        # the game camera pans, so the picture behind the radar moves while the radar stays put
        moving = np.roll(bg, (int(40 * np.sin(t * 0.7)), int(300 * np.sin(t * 0.23))), axis=(0, 1))
        enc.stdin.write(draw(moving, players, ball, ctrl, style, shown_at(t)).tobytes())
    enc.stdin.close()
    enc.wait()

    with open(truth, "w") as f:
        for j in range(n25):
            t = j / hz
            if not shown_at(t):
                f.write(f"F {int(round(t * 1000))} 0 -1 nan nan nan\n")
                continue
            b = m.ball[i0 + j]
            toks = [f"{m.team[k]}:{n}:{m.pos[k][i0 + j][0]:.3f}:{m.pos[k][i0 + j][1]:.3f}:0:0"
                    for n, k in enumerate(keys) if not np.isnan(m.pos[k][i0 + j][0])]
            f.write(f"F {int(round(t * 1000))} 1 -1 {b[0]:.2f} {b[1]:.2f} 0 " + " ".join(toks) + "\n")
    open(truth + ".box", "w").write(",".join(map(str, BOX)) + "\n")


if __name__ == "__main__":
    main()
