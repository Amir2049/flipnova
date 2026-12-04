#!/usr/bin/env python3
"""The vertical ads (9:16, 1080x1920) for the game, cut from zocram-engine footage (1280x720, 30 fps, no audio,
already through zf_void.py).

  python3 harix/tools/ad/zf_ad.py <footage.mp4> <out dir> [--name HARIX] [--ads harix/tools/ad/zf_ads.json]

The look is the game's own, from the hara (see assets/brand/README.md): the frame is a sheet of night asphalt, the
footage sits in it inside a chalk outline drawn by hand, the words are chalk written on the asphalt, and the one bright
colour is the sodium street lamp's. The call to play is written on a brick. Every irregular stroke comes from the
seed of the owner's nickname, like the mark.

The footage camera is wide, so the sharp square follows the play: each frame, the shirts of both teams (their two
colours) are found on the grass and the square is centred on them, smoothed so it pans like a camera operator.
Sound: CC0 crowd, kick and whistle recordings from assets/sounds, laid by the ad's script.
"""
import argparse
import hashlib
import json
import random
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "harix/tools/brand"))
import make_mark  # noqa: E402

FONT = str(ROOT / "assets/fonts/Changa-AFC.ttf")
SND = ROOT / "assets/sounds"
W, H, FPS = 1080, 1920, 30
IW, IH = 1280, 720
SQ = 1000                     # the sharp square on the ad frame
SQ_X, SQ_Y = 40, 470
ASPHALT, CHALK, SODIUM, BRICK = make_mark.ASPHALT, make_mark.CHALK, make_mark.SODIUM, make_mark.BRICK
SEED = make_mark.SEED


# ---------------------------------------------------------------- the follow camera

def track(src, start, dur, crop, kits):
    """Per frame: the centre (x, y) of a crop x crop window on the footage that holds the play."""
    cmd = ["ffmpeg", "-loglevel", "error", "-ss", str(start), "-t", str(dur), "-i", src,
           "-vf", "scale=320:180", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    kits = np.array(kits, np.float32)
    pts, last = [], (IW / 2, IH * 0.55)
    yy, xx = np.mgrid[0:180, 0:320]
    while True:
        b = p.stdout.read(320 * 180 * 3)
        if len(b) < 320 * 180 * 3:
            break
        f = np.frombuffer(b, np.uint8).reshape(180, 320, 3).astype(np.float32)
        d = np.min(np.stack([np.abs(f - k).sum(axis=2) for k in kits]), axis=0)
        m = d < 70
        if m.sum() >= 3:
            w = m.astype(np.float32)
            last = (float((xx * w).sum() / w.sum()) * 4, float((yy * w).sum() / w.sum()) * 4)
        pts.append(last)
    p.wait()
    a = np.array(pts) if pts else np.array([last])
    for _ in range(3):                                   # a slow operator: forward and back smoothing
        for i in range(1, len(a)):
            a[i] = a[i - 1] + (a[i] - a[i - 1]) * 0.06
        for i in range(len(a) - 2, -1, -1):
            a[i] = a[i + 1] + (a[i] - a[i + 1]) * 0.06
    a[:, 0] = np.clip(a[:, 0] - crop / 2, 0, IW - crop)
    a[:, 1] = np.clip(a[:, 1] - crop / 2, 0, IH - crop)
    return a


def lerp_expr(vals):
    """ffmpeg expression over t (piecewise linear, knots every 6 frames)."""
    knots = [(i / FPS, vals[i]) for i in range(0, len(vals), 6)]
    if knots[-1][0] < (len(vals) - 1) / FPS:
        knots.append(((len(vals) - 1) / FPS, vals[-1]))
    expr = "%.1f" % knots[-1][1]
    for (ta, xa), (tb, xb) in reversed(list(zip(knots, knots[1:]))):
        expr = "if(lt(t,%.3f),%.1f+(t-%.3f)*%.3f,%s)" % (tb, xa, ta, (xb - xa) / (tb - ta), expr)
    return expr


# ---------------------------------------------------------------- the hara drawing kit

def asphalt(size, seed):
    """Night asphalt: the base colour, its grit, and the faint warm wash of a street lamp from above."""
    w, h = size
    rng = np.random.default_rng(seed)
    a = np.ones((h, w, 3), np.float32) * np.array(ASPHALT, np.float32) * 0.62
    a += rng.normal(0, 7, (h, w, 1))
    grit = rng.random((h, w)) > 0.985
    a[grit] += 38
    yy, xx = np.mgrid[0:h, 0:w]
    lamp = np.exp(-(((xx - w * 0.72) / (w * 0.7)) ** 2 + ((yy + h * 0.05) / (h * 0.45)) ** 2))
    a += lamp[:, :, None] * np.array([70, 42, 8], np.float32)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")


def chalk_text(img, xy, text, size, colour, rng, anchor="mt"):
    """Arabic in chalk: Changa shaped by raqm, then its edge broken by grain and a slight wobble of hand."""
    f = ImageFont.truetype(FONT, size, layout_engine=ImageFont.Layout.RAQM)
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).text(xy, text, font=f, anchor=anchor, fill=255, direction="rtl", language="ar")
    grain = Image.effect_noise(img.size, 80).point(lambda v: 255 if v > 70 else 120)
    m = Image.composite(m, Image.new("L", img.size, 0), grain).filter(ImageFilter.GaussianBlur(0.8))
    m = m.rotate(rng.uniform(-1.6, 1.6), center=xy, resample=Image.BICUBIC)
    img.paste(Image.new("RGBA", img.size, colour + (255,)), (0, 0), m)


def chalk_frame(img, box, rng):
    """The square's outline, drawn by hand in chalk: four strokes that overshoot their corners a little."""
    x0, y0, x1, y1 = box
    j = lambda: rng.uniform(-6, 6)
    o = lambda: rng.uniform(10, 26)
    for a, b in [((x0 - o(), y0 + j()), (x1 + o(), y0 + j())), ((x1 + j(), y0 - o()), (x1 + j(), y1 + o())),
                 ((x1 + o(), y1 + j()), (x0 - o(), y1 + j())), ((x0 + j(), y1 + o()), (x0 + j(), y0 - o()))]:
        mid = ((a[0] + b[0]) / 2 + j(), (a[1] + b[1]) / 2 + j())
        make_mark.chalk_line(img, [a, mid, b], 9, CHALK, rng)


def brick_button(img, cx, cy, w, h, text, rng):
    """The call to play, written on a brick (the goalpost of the hara) in chalk."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    j = lambda: rng.uniform(-6, 6)
    x0, y0, x1, y1 = cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2
    d.polygon([(x0 + j(), y0 + j()), (x1 + j(), y0 + j()), (x1 + j(), y1 + j()), (x0 + j(), y1 + j())], fill=BRICK + (255,))
    d.rectangle((x0 + 8, y0 + 6, x1 - 8, y0 + h * 0.14), fill=tuple(min(255, v + 34) for v in BRICK) + (255,))
    d.polygon([(x1 - 2, y0), (x1 - 40, y0), (x1 - 2, y0 + 30)], fill=(0, 0, 0, 0))          # the chipped corner
    layer = layer.rotate(rng.uniform(-2.2, 2.2), center=(cx, cy), resample=Image.BICUBIC)
    img.alpha_composite(layer)
    chalk_text(img, (cx, cy + 4), text, int(h * 0.42), CHALK, rng, anchor="mm")


def ad_still(caps, rng):
    """The layer over the footage for one caption state: asphalt with a square hole, the chalk frame, the words."""
    img = asphalt((W, H), SEED & 0xFFFF)
    hole = Image.new("L", (W, H), 255)
    ImageDraw.Draw(hole).rectangle((SQ_X, SQ_Y, SQ_X + SQ - 1, SQ_Y + SQ - 1), fill=0)
    img.putalpha(hole)
    chalk_frame(img, (SQ_X, SQ_Y, SQ_X + SQ, SQ_Y + SQ), random.Random(SEED + 7))
    for c in caps:
        y = c.get("y", 150)
        for i, (text, col) in enumerate(c["lines"]):
            chalk_text(img, (W // 2, y + i * int(c.get("size", 110) * 1.2)), text, c.get("size", 110),
                       SODIUM if col == "sodium" else CHALK, rng)
    # the mark, small, in the corner under the square: the signature on every frame
    m = Image.open(ROOT / "assets/brand/mark_chalk.png").convert("RGBA").resize((150, 150), Image.LANCZOS)
    m.putalpha(m.getchannel("A").point(lambda v: int(v * 0.8)))
    img.alpha_composite(m, (W - 200, H - 210))
    return img


def end_card(path, name):
    rng = random.Random(SEED + 99)
    img = asphalt((W, H), SEED & 0xFFF)
    mk = Image.open(ROOT / "assets/brand/mark_color.png").convert("RGBA").resize((760, 760), Image.LANCZOS)
    img.alpha_composite(mk, ((W - 760) // 2, 300))
    f = ImageFont.truetype(FONT, 190)
    ImageDraw.Draw(img).text((W // 2, 1150), name, font=f, anchor="mm", fill=CHALK)
    chalk_text(img, (W // 2, 1290), "العب كأنك الحريف", 92, SODIUM, rng)
    brick_button(img, W // 2, 1560, 640, 190, "حمّلها مجانًا", rng)
    chalk_text(img, (W // 2, 1720), "على أندرويد", 66, CHALK, rng)
    img.convert("RGB").save(path)


# ---------------------------------------------------------------- assembly

def segment(src, work, idx, seg, kits):
    a, dur = seg["from"], seg["to"] - seg["from"]
    crop = seg.get("crop", 560)
    if "focus" in seg:                            # a set-piece: hold the frame on the spot and the goal
        cx, cy = seg["focus"]
        n = max(2, int(round(dur * FPS)))
        xy = np.array([[min(max(cx - crop / 2, 0), IW - crop), min(max(cy - crop / 2, 0), IH - crop)]] * n)
    else:
        xy = track(src, a, dur, crop, kits)
    slow = seg.get("slow", 1.0)
    freeze = seg.get("freeze", 0.0)
    base = work / ("ov_%d_base.png" % idx)       # the bare frame, under every caption state
    ad_still([], random.Random(SEED + idx)).save(base)
    states = [(base, 0.0, 999.0)]                # then one overlay still per caption timing window
    for j, c in enumerate(seg.get("captions", [])):
        p = work / ("ov_%d_%d.png" % (idx, j))
        ad_still([c] if c else [], random.Random(SEED + idx * 31 + j)).save(p)
        states.append((p, c.get("at", 0.0), c.get("until", 999.0)))
    fx, fy = lerp_expr(list(xy[:, 0])), lerp_expr(list(xy[:, 1]))
    filt = "[0:v]crop=%d:%d:'%s':'%s',setpts=%.3f*PTS,scale=%d:%d:flags=lanczos" % (crop, crop, fx, fy, slow, SQ, SQ)
    if seg.get("look") == "freeze":
        filt += ",eq=saturation=0.35:contrast=1.08"
    if freeze:
        filt += ",tpad=stop_mode=clone:stop_duration=%.2f" % freeze
    filt += ",pad=%d:%d:%d:%d:color=black[v0]" % (W, H, SQ_X, SQ_Y)
    inputs = ["-ss", "%.3f" % a, "-t", "%.3f" % dur, "-i", src]
    for k, (p, t1, t2) in enumerate(states):
        inputs += ["-loop", "1", "-i", str(p)]
        filt += ";[v%d][%d:v]overlay=0:0:shortest=1:enable='between(t,%.2f,%.2f)'[v%d]" % (k, k + 1, t1, t2, k + 1)
    total = dur * slow + freeze
    # sound: a crowd bed under everything, plus the events the script names (kick / whistle / roar at a time)
    n = len(states) + 1
    inputs += ["-i", str(SND / "crowd_bed.ogg")]
    afilt = "[%d:a]atrim=0:%.3f,volume=0.55,asetpts=PTS-STARTPTS[bed]" % (n, total)
    mix = ["[bed]"]
    for e, (snd, at, vol) in enumerate(seg.get("sounds", [])):
        inputs += ["-i", str(SND / snd)]
        afilt += ";[%d:a]volume=%.2f,adelay=%d|%d[s%d]" % (n + 1 + e, vol, at * 1000, at * 1000, e)
        mix.append("[s%d]" % e)
    afilt += ";%samix=inputs=%d:duration=first:normalize=0,afade=t=out:st=%.2f:d=0.3[aout]" % ("".join(mix), len(mix), max(0, total - 0.3))
    out = work / ("seg_%d.mp4" % idx)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error"] + inputs + [
        "-filter_complex", filt + ";" + afilt, "-map", "[v%d]" % len(states), "-map", "[aout]", "-t", "%.3f" % total,
        "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", str(out)], check=True)
    return out


def card_segment(work, name, idx, secs=3.0):
    png = work / "end_card.png"
    end_card(png, name)
    out = work / ("seg_%d.mp4" % idx)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-t", "%.2f" % secs, "-i", str(png),
                    "-i", str(SND / "goal_roar.ogg"),
                    "-filter_complex", "[0:v]zoompan=z='1+0.0005*on':d=%d:s=%dx%d:fps=%d[v];[1:a]volume=0.55,"
                    "afade=t=out:st=%.2f:d=0.8,apad[a]" % (int(secs * FPS), W, H, FPS, secs - 0.8),
                    "-map", "[v]", "-map", "[a]", "-t", "%.2f" % secs, "-c:v", "libx264", "-crf", "19",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", str(out)], check=True)
    return out


def build(src, out_dir, ad, name, kits):
    work = Path(out_dir) / ("work_" + ad["id"])
    work.mkdir(parents=True, exist_ok=True)
    parts = [segment(src, work, i, s, kits) for i, s in enumerate(ad["segments"])]
    parts.append(card_segment(work, name, len(parts)))
    lst = work / "list.txt"
    lst.write_text("".join("file '%s'\n" % p for p in parts))
    out = Path(out_dir) / ("ad_%s.mp4" % ad["id"])
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy",
                    "-movflags", "+faststart", str(out)], check=True)
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--name", default="HARIX")
    ap.add_argument("--ads", default=str(Path(__file__).with_name("zf_ads.json")))
    ap.add_argument("--only")
    a = ap.parse_args()
    spec = json.loads(Path(a.ads).read_text())
    for ad in spec["ads"]:
        if a.only and ad["id"] != a.only:
            continue
        print(build(a.src, a.out, ad, a.name, spec["kits"]))
