"""Find a game radar's pitch box in a gameplay video, so radar_track.py needs no hand-measured pixels.

  python3 harix/tools/analysis/radar_box.py <video> [--preview out.png]

Prints x0,y0,x1,y1 (the pitch outline inside the radar, in video pixels), ready for radar_track.py.

How: the radar's outline is a thin pale line that stays put while the game picture behind it moves. Over frames
spread through the video, pixels that are pale and unsaturated in nearly every frame are kept; their connected
shapes are scored as pitch outlines: a hollow rectangle with the pitch's 105:68 shape and a halfway line across
its middle. Score boxes, clocks and logos are static too, but are not hollow rectangles of that shape.
"""
import argparse
import subprocess

import numpy as np
from scipy import ndimage

import radar_track

ASPECT = 105.0 / 68.0


def sample(video, n=40):
    """n RGB frames spread evenly through the video"""
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                video], capture_output=True, text=True).stdout.strip())
    wh = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                         "-of", "csv=p=0", video], capture_output=True, text=True).stdout.strip().split(",")
    w, h = int(wh[0]), int(wh[1])
    out = []
    for k in range(n):
        t = dur * (k + 0.5) / n
        buf = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1",
                              "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        if len(buf) == w * h * 3:
            out.append(np.frombuffer(buf, np.uint8).reshape(h, w, 3))
    return out


def stable_lines(frames, share=0.6):
    acc = None
    for img in frames:
        _, s, v = radar_track.hsv(img)
        line = (s < 0.3) & (v > 0.55)
        acc = line.astype(np.float32) if acc is None else acc + line
    return acc / len(frames) >= share


def score_box(mask, x0, y0, x1, y1):
    """how well the box's four edges and halfway line are covered by stable line pixels, minus clutter inside"""
    w, h = x1 - x0, y1 - y0
    if w < 40 or h < 25:
        return 0.0
    aspect = w / h
    if abs(aspect / ASPECT - 1) > 0.12:
        return 0.0
    band = lambda sl: sl.any(axis=0 if sl.shape[0] <= 3 else 1)
    top = mask[max(0, y0 - 1):y0 + 2, x0:x1].any(axis=0).mean()
    bot = mask[y1 - 1:y1 + 2, x0:x1].any(axis=0).mean()
    lef = mask[y0:y1, max(0, x0 - 1):x0 + 2].any(axis=1).mean()
    rig = mask[y0:y1, x1 - 1:x1 + 2].any(axis=1).mean()
    xm = (x0 + x1) // 2
    mid = mask[y0:y1, xm - 2:xm + 3].any(axis=1).mean()
    inner = mask[y0 + 3:y1 - 2, x0 + 3:x1 - 2]
    clutter = inner.mean() if inner.size else 1.0
    return min(top, bot, lef, rig) * (0.5 + 0.5 * mid) * (1 - min(1.0, clutter * 5))


def find(frames):
    mask = stable_lines(frames)
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    best = (0.0, None)
    for sl in ndimage.find_objects(lab):
        y0, y1, x0, x1 = sl[0].start, sl[0].stop - 1, sl[1].start, sl[1].stop - 1
        s = score_box(mask, x0, y0, x1, y1)
        if s > best[0]:
            best = (s, (x0, y0, x1, y1))
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--preview")
    a = ap.parse_args()
    frames = sample(a.video)
    score, box = find(frames)
    if box is None:
        raise SystemExit("no radar outline found: give the box by hand (see radar_track.py)")
    print(",".join(map(str, box)))
    print(f"confidence {score:.2f}", flush=True)
    if a.preview:
        from PIL import Image, ImageDraw
        im = Image.fromarray(frames[len(frames) // 2])
        ImageDraw.Draw(im).rectangle(box, outline=(255, 0, 255), width=2)
        im.save(a.preview)


if __name__ == "__main__":
    main()
