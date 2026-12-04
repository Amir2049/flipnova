#!/usr/bin/env python3
"""zocram4cc's renderer has no stadium without PES data: above the pitch there is only a pale grey void. This puts a
night-stadium backdrop in the game's colours behind it, frame by frame.

  python3 harix/tools/ad/zf_void.py <in.mp4> <out.mp4> [start_s duration_s]

The void is found as the pale, near-grey pixels connected to the top edge of the frame, so white kits and the pitch
lines (cut off from the top by the grass) are never touched. The backdrop: night asphalt sky, a dark band of stands,
the warm glow of sodium floodlights.
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

W, H = 1280, 720


def backdrop():
    """Night sky over a packed, dim crowd: thousands of small shirts in the game's colours, lit from the floodlights."""
    rng = np.random.default_rng(2049)
    arr = np.zeros((H, W, 3), np.float32)
    ys = np.linspace(0, 1, H)[:, None]
    sky = np.stack([18 + 26 * ys, 20 + 18 * ys, 30 + 10 * ys], axis=2) * np.ones((1, W, 1))
    arr[:] = sky
    # the crowd from y = 110 down: dots of shirt colours, dimmer further up, a soft edge to the sky
    crowd = np.zeros((H, W, 3), np.float32)
    palette = np.array([[215, 38, 61], [32, 94, 166], [236, 235, 228], [255, 159, 28], [40, 40, 48], [31, 138, 138]], np.float32)
    n = 26000
    px = rng.integers(0, W, n)
    py = rng.integers(110, H, n)
    col = palette[rng.integers(0, len(palette), n)] * rng.uniform(0.25, 0.55, (n, 1))
    for dx in (0, 1):
        for dy in (0, 1, 2):
            crowd[np.clip(py + dy, 0, H - 1), np.clip(px + dx, 0, W - 1)] = col
    crowd += 26
    fade = np.clip((np.arange(H) - 100) / 40.0, 0, 1)[:, None, None]
    arr = arr * (1 - fade) + crowd * fade
    # floodlight banks and their glow
    glow = np.zeros((H, W), np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    for x in (110, 450, 830, 1170):
        glow += np.exp(-(((xx - x) / 160.0) ** 2 + ((yy - 40) / 110.0) ** 2))
        arr[34:44, x - 22:x + 22] = (255, 238, 205)
    arr += glow[:, :, None] * np.array([90, 62, 22], np.float32)
    return np.clip(arr, 0, 255).astype(np.uint8)


def void_mask(frame):
    f = frame.astype(np.int16)
    lum = f.mean(axis=2)
    sat = f.max(axis=2) - f.min(axis=2)
    pale = (lum > 150) & (sat < 22)
    lab, _ = ndimage.label(pale)
    # the void touches the top or a side of the frame and is big; a white shirt at the edge is neither both
    edge = np.unique(np.concatenate([lab[0, :], lab[:, 0], lab[:, -1]]))
    edge = edge[edge != 0]
    sizes = ndimage.sum(np.ones_like(lab), lab, edge) if len(edge) else []
    keep = [l for l, sz in zip(edge, sizes) if sz > 0.01 * lab.size]
    m = np.isin(lab, keep)
    return ndimage.binary_dilation(m, iterations=1)


LEAGUE = (38, 14, 68, 44)     # the league badge by the match clock (x0, y0, x1, y1) in footage made before brand_data
                              # replaced media/menu/league.png: covered here with the game's icon


def main(src, out, start=None, dur=None):
    bg = backdrop()
    root = __import__("pathlib").Path(__file__).resolve().parents[3]
    x0, y0, x1, y1 = LEAGUE
    icon = np.array(Image.open(root / "assets/brand/app_icon.png").convert("RGBA").resize((x1 - x0, y1 - y0), Image.LANCZOS)).astype(np.float32)
    cmd_in = ["ffmpeg", "-loglevel", "error"] + (["-ss", str(start), "-t", str(dur)] if start is not None else []) + \
             ["-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    cmd_out = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H), "-r", "30",
               "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out]
    pin = subprocess.Popen(cmd_in, stdout=subprocess.PIPE)
    pout = subprocess.Popen(cmd_out, stdin=subprocess.PIPE)
    n = 0
    while True:
        buf = pin.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        fr = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
        m = void_mask(fr)
        fr[m] = bg[m]
        patch = fr[y0:y1, x0:x1].astype(np.int16)
        if (patch.max(axis=2) - patch.min(axis=2)).mean() > 25:      # the badge is on screen (it is colourful)
            a = icon[:, :, 3:] / 255.0
            fr[y0:y1, x0:x1] = (icon[:, :, :3] * a + bg[y0:y1, x0:x1] * (1 - a)).astype(np.uint8)
        pout.stdin.write(fr.tobytes())
        n += 1
    pout.stdin.close()
    pout.wait()
    print("frames", n)


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0], a[1], *(float(x) for x in a[2:4])) if len(a) >= 4 else main(a[0], a[1])
