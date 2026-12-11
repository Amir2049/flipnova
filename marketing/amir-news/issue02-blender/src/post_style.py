"""AMIR NEWS issue 02 (Blender) - the "hard" finishing pass, done on the rendered frames (no re-render):
cinematic grade (contrast S-curve, cool shadows / warm highlights, saturation), halation glow, vignette,
film grain, and on every hit a zoom punch + decaying camera shake + chromatic split + flash. Captions pop in
(scale + fade). Letterbox 1920x804 inside 1920x1080, end-card hold, noise-only SFX at -16 LUFS.
Usage: python3 post_style.py <frames_dir> <overlay_dir> <sfx.wav> <out.mp4>"""
import json
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

frames_dir, ovl_dir, sfx, out = sys.argv[1:5]
W, H, FH, TOP = 1920, 1080, 804, 138
FPS, LAST, HOLD = 24, 630, 48
TOTAL = LAST + HOLD
rng = np.random.default_rng(5)

# (film frame, strength): punch zoom, shake, chromatic split
IMPACTS = [(12, .35), (130, .6), (175, .45), (228, .6), (318, .4), (332, 1.0), (347, 1.0), (419, .85), (458, 1.0), (631, .5)]
NEG = {347, 348}                      # 2-frame negative on the landing
WHITE = {332: .55, 458: .6, 419: .3}  # white flash strength


def hit(f):
    z = sh = ca = 0.0
    for f0, s in IMPACTS:
        if f >= f0:
            d = f - f0
            z += .07 * s * np.exp(-d / 3.5)
            sh += s * np.exp(-d / 4.5)
            ca += s * np.exp(-d / 3.0)
    return z, sh, ca


# ---------------------------------------------------------------- look
yy, xx = np.mgrid[0:FH, 0:W].astype(np.float32)
r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - FH / 2) / (FH / 2)) ** 2) / np.sqrt(2)
VIG = (1 - .42 * r ** 2.2)[..., None].astype(np.float32)
LUM = np.array([.2126, .7152, .0722], np.float32)
SH_T = np.array([-.006, .012, .032], np.float32)
HI_T = np.array([.045, .016, -.03], np.float32)
HAL = np.array([1.0, .5, .3], np.float32)


def grade(x, f):
    l = (x @ LUM)[..., None]
    x = x ** 1.06
    s = x * x * (3 - 2 * x)
    x = .58 * x + .42 * s
    x = x + (1 - l) ** 3 * SH_T + l ** 2 * HI_T
    l2 = (x @ LUM)[..., None]
    x = l2 + (x - l2) * 1.2
    hl = np.clip(x - .55, 0, 1)
    small = Image.fromarray((np.clip(hl, 0, 1) * 255).astype(np.uint8)).resize((240, 100), Image.BILINEAR)
    small = small.filter(ImageFilter.GaussianBlur(3.5)).resize((W, FH), Image.BILINEAR)
    x = x + np.asarray(small, np.float32) / 255 * HAL * .6
    x = x * VIG
    x = x + rng.normal(0, .02, (FH, W, 1)).astype(np.float32) * (.55 + .45 * (1 - l))
    return x


def chroma(img, k):
    k = int(round(k))
    if k <= 0:
        return img
    o = img.copy()
    o[:, k:, 0] = img[:, :-k, 0]
    o[:, :-k, 2] = img[:, k:, 2]
    return o


def camera(img8, z, dx, dy):
    if z < 1e-3 and abs(dx) < .3 and abs(dy) < .3:
        return img8
    zz = 1 + z + (abs(dx) + abs(dy)) / 700
    cx, cy = W / 2, FH / 2
    data = (1 / zz, 0, cx - (cx + dx) / zz, 0, 1 / zz, cy - (cy + dy) / zz)
    return np.asarray(Image.fromarray(img8).transform((W, FH), Image.AFFINE, data, resample=Image.BICUBIC))


# ---------------------------------------------------------------- captions
caps = []
for cid, a, b, kind, _ in json.load(open(f"{ovl_dir}/caps.json")):
    im = Image.open(f"{ovl_dir}/{cid}.png").convert("RGBA")
    bb = im.getchannel("A").getbbox()
    caps.append((cid, a, b, kind, im.crop(bb), ((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2)))


def ease_out(u):
    u = min(1.0, max(0.0, u))
    return 1 - (1 - u) ** 3


def comp(canvas, f, shake):
    base = Image.fromarray(canvas)
    for cid, a, b, kind, crop, (cx, cy) in caps:
        if not (a <= f <= b):
            continue
        pop = {"big": .7, "end": .12, "title": .08}.get(kind, .18)
        dur = 6 if kind == "big" else 5
        s = 1 + pop * (1 - ease_out((f - a) / dur))
        al = min(1.0, (f - a + 1) / 3, (b - f + 1) / 4 if b < TOTAL else 1.0)
        im = crop.resize((max(1, int(crop.width * s)), max(1, int(crop.height * s))), Image.BICUBIC)
        if al < 1:
            im.putalpha(im.getchannel("A").point(lambda v: int(v * al)))
        ox, oy = (shake if kind == "big" else (0, 0))
        base.paste(im, (int(cx - im.width / 2 + ox), int(cy - im.height / 2 + oy)), im)
    return np.asarray(base)


# ---------------------------------------------------------------- run
dec = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-framerate", str(FPS), "-start_number", "1",
                        "-i", f"{frames_dir}/frame_%04d.png", "-vf", f"scale={W}:{FH}:flags=lanczos",
                        "-f", "rawvideo", "-pix_fmt", "rgb48le", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                        "-r", str(FPS), "-i", "-", "-i", sfx, "-map", "0:v", "-map", "1:a",
                        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000", "-t", f"{TOTAL / FPS:.3f}",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-maxrate", "14M", "-bufsize", "28M", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
nbytes = W * FH * 3 * 2
src = None
for f in range(1, TOTAL + 1):
    if f <= LAST:
        buf = dec.stdout.read(nbytes)
        src = np.frombuffer(buf, "<u2").reshape(FH, W, 3).astype(np.float32) / 65535
    x = 1 - src if f in NEG else src
    x = grade(x, f)
    if f in WHITE:
        x = x * (1 - WHITE[f]) + WHITE[f]
    z, sh, ca = hit(f)
    x = chroma(x, 1.5 + 11 * ca)
    img8 = (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)
    dx, dy = rng.normal(0, 1, 2) * 16 * sh
    img8 = camera(img8, z, dx, dy)
    canvas = np.zeros((H, W, 3), np.uint8)
    canvas[TOP:TOP + FH] = img8
    canvas = comp(canvas, f, (dx * .6, dy * .6))
    enc.stdin.write(canvas.tobytes())
    if f % 60 == 0:
        print("frame", f, flush=True)
enc.stdin.close()
enc.wait()
dec.wait()
print("wrote", out)
