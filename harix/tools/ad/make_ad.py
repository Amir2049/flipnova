#!/usr/bin/env python3
"""Assemble the game's vertical ad videos (9:16, 1080x1920) from footage recorded by tests/ad_capture.gd.

  python3 harix/tools/ad/make_ad.py <footage dir> <out dir> [--name HARIX]

Each clip in the footage dir is <name>.avi (1920x1080, 30 fps, game audio) plus <name>.track (per frame: the ball's
place on screen). The ad is a list of segments (see ADS): a piece of a clip, optionally frozen on its last frame, with
Arabic captions over it; then an end card. Every segment is rendered to the same format and concatenated.

Layout: the clip, blurred and darkened, fills the frame behind; in front, a 1080x1080 square of it that follows the
ball (smoothed so the camera never jerks); captions above and below the square. Arabic is shaped by Pillow + raqm
with the game's font (Changa); ffmpeg overlays the caption images.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
FONT = str(ROOT / "assets/fonts/Changa-AFC.ttf")
W, H = 1080, 1920
SQ = 1080                # the square of the 1920x1080 footage that is shown sharp
SQ_Y = 420               # its top edge on the 1920-high frame
FPS = 30
YELLOW = (255, 214, 10)


def caption(path, lines, size=104, top=True):
    """lines: [(text, colour)], drawn centred above (top) or below the square."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, size, layout_engine=ImageFont.Layout.RAQM)
    y0 = 120 if top else SQ_Y + SQ + 70
    for i, (text, colour) in enumerate(lines):
        d.text((W // 2, y0 + i * int(size * 1.25)), text, font=f, anchor="mt", fill=colour, stroke_width=9,
               stroke_fill=(0, 0, 0), direction="rtl", language="ar")
    im.save(path)


def end_card(path, name):
    im = Image.new("RGB", (W, H), (8, 12, 22))
    d = ImageDraw.Draw(im)
    # a soft pitch-green glow behind the name
    for r in range(700, 0, -20):
        g = int(40 * (1 - r / 700))
        d.ellipse((W // 2 - r, 760 - r, W // 2 + r, 760 + r), fill=(8, 12 + g, 22 + g // 3))
    big = ImageFont.truetype(FONT, 230, layout_engine=ImageFont.Layout.RAQM)
    mid = ImageFont.truetype(FONT, 92, layout_engine=ImageFont.Layout.RAQM)
    small = ImageFont.truetype(FONT, 70, layout_engine=ImageFont.Layout.RAQM)
    d.text((W // 2, 760), name, font=big, anchor="mm", fill="white", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((W // 2, 980), "العب كأنك الحريف", font=mid, anchor="mm", fill=YELLOW, direction="rtl", language="ar")
    d.rounded_rectangle((190, 1270, 890, 1430), radius=80, fill=YELLOW)
    d.text((W // 2, 1350), "حمّلها مجانًا", font=mid, anchor="mm", fill=(10, 10, 10), direction="rtl", language="ar")
    d.text((W // 2, 1530), "على أندرويد", font=small, anchor="mm", fill=(220, 225, 235), direction="rtl", language="ar")
    im.save(path)


def track_x(track_file, start_f, n):
    """Smoothed horizontal centre of the square for frames start_f .. start_f + n - 1 (footage frame numbers)."""
    xs = {}
    for line in Path(track_file).read_text().split("\n"):
        p = line.split()
        if len(p) >= 3 and float(p[1]) >= 0:
            xs[int(p[0])] = float(p[1])
    out, last = [], 960.0
    for i in range(n):
        last = xs.get(start_f + i, last)
        out.append(last)
    # two passes of an exponential smoother forward and back: a slow, even pan
    for _ in range(2):
        for i in range(1, n):
            out[i] = out[i - 1] + (out[i] - out[i - 1]) * 0.08
        for i in range(n - 2, -1, -1):
            out[i] = out[i + 1] + (out[i] - out[i + 1]) * 0.08
    return [min(max(x - SQ / 2, 0), 1920 - SQ) for x in out]


def crop_expr(xs, t0):
    """ffmpeg expression for the crop's x over the segment's own time t (piecewise linear, 0.25 s knots)."""
    knots = [(i / FPS, xs[i]) for i in range(0, len(xs), 8)] + [((len(xs) - 1) / FPS, xs[-1])]
    expr = "%.1f" % knots[-1][1]
    for (ta, xa), (tb, xb) in reversed(list(zip(knots, knots[1:]))):
        if tb <= ta:
            continue
        expr = "if(lt(t,%.3f),%.1f+(t-%.3f)*%.3f,%s)" % (tb, xa, ta, (xb - xa) / (tb - ta), expr)
    return expr


def segment(src_dir, work, idx, seg):
    """Render one segment to work/seg_<idx>.mp4 (1080x1920, 30 fps, stereo 48 kHz)."""
    clip = seg["clip"]
    a, b = seg["from"], seg["to"]
    n = int(round((b - a) * FPS))
    xs = track_x(Path(src_dir) / (clip + ".track"), int(a * FPS) + 1, n)
    freeze = seg.get("freeze", 0.0)
    caps = []
    for j, c in enumerate(seg.get("captions", [])):
        p = work / ("cap_%d_%d.png" % (idx, j))
        caption(p, c["lines"], c.get("size", 104), c.get("top", True))
        caps.append((p, c.get("at", 0.0), c.get("until", 99.0)))
    out = work / ("seg_%d.mp4" % idx)
    fg = "crop=%d:%d:'%s':0" % (SQ, SQ, crop_expr(xs, a))
    if seg.get("slow"):
        fg += ",setpts=%.2f*PTS" % seg["slow"]
    filt = ("[0:v]split[a][b];[a]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,gblur=sigma=28,"
            "eq=brightness=-0.18:saturation=1.2[bg];[b]%s[fg];[bg][fg]overlay=0:%d" % (W, H, W, H, fg, SQ_Y))
    if seg.get("slow"):
        filt = filt.replace("[bg];", ",setpts=%.2f*PTS[bg];" % seg["slow"], 1)
    if freeze:
        filt += ",tpad=stop_mode=clone:stop_duration=%.2f" % freeze
    filt += "[v0]"
    inputs = ["-ss", "%.3f" % a, "-t", "%.3f" % (b - a), "-i", str(Path(src_dir) / (clip + ".avi"))]
    for k, (p, t1, t2) in enumerate(caps):
        inputs += ["-loop", "1", "-i", str(p)]
        filt += ";[v%d][%d:v]overlay=0:0:shortest=1:enable='between(t,%.2f,%.2f)'[v%d]" % (k, k + 1, t1, t2, k + 1)
    dur = (b - a) * seg.get("slow", 1.0) + freeze
    audio = "[0:a]%satempo=1,apad[aout]" % ("asetrate=48000*%.3f,aresample=48000," % (1 / seg["slow"]) if seg.get("slow") else "")
    cmd = ["ffmpeg", "-y", "-loglevel", "error"] + inputs + [
        "-filter_complex", filt + ";" + audio, "-map", "[v%d]" % len(caps), "-map", "[aout]", "-t", "%.3f" % dur,
        "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", str(out)]
    subprocess.run(cmd, check=True)
    return out


def card_segment(work, name, idx, secs=2.8):
    png = work / "end_card.png"
    end_card(png, name)
    out = work / ("seg_%d.mp4" % idx)
    roar = ROOT / "assets/sounds/goal_roar.ogg"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-t", "%.2f" % secs, "-i", str(png), "-i", str(roar),
                    "-filter_complex", "[0:v]zoompan=z='1+0.0006*on':d=%d:s=%dx%d:fps=%d[v];[1:a]volume=0.6,afade=t=out:st=%.2f:d=0.8,apad[a]"
                    % (int(secs * FPS), W, H, FPS, secs - 0.8),
                    "-map", "[v]", "-map", "[a]", "-t", "%.2f" % secs, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", str(out)], check=True)
    return out


def build(src_dir, out_dir, ad, name):
    work = Path(out_dir) / ("work_" + ad["id"])
    work.mkdir(parents=True, exist_ok=True)
    parts = [segment(src_dir, work, i, s) for i, s in enumerate(ad["segments"])]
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
    ap.add_argument("--ads", default=str(Path(__file__).with_name("ads.json")))
    a = ap.parse_args()
    for ad in json.loads(Path(a.ads).read_text()):
        print(build(a.src, a.out, ad, a.name))
