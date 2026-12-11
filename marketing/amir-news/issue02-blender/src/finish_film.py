"""Assemble AMIR NEWS issue 02 (Blender): rendered frames -> 1920x1080 letterbox, end-card hold, caption
overlays with short fades, a 2-frame negative flash on the landing, noise-only SFX, loudness -16 LUFS.
Usage: python3 finish_film.py <frames_dir> <overlay_dir> <sfx.wav> <out.mp4>"""
import json, subprocess, sys

frames, ovl, sfx, out = sys.argv[1:5]
FPS, LAST, HOLD = 24, 630, 36
DUR = (LAST + HOLD) / FPS
caps = json.load(open(f"{ovl}/caps.json"))
cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-start_number", "1", "-i", f"{frames}/frame_%04d.png"]
for c in caps:
    cmd += ["-loop", "1", "-framerate", str(FPS), "-t", f"{DUR:.3f}", "-i", f"{ovl}/{c[0]}.png"]
cmd += ["-i", sfx]
fg = [f"[0]scale=1920:804:flags=lanczos,pad=1920:1080:0:138:black,tpad=stop_mode=clone:stop={HOLD},"
      f"negate=enable='between(n,346,347)',format=yuv420p[v0]"]
prev = "v0"
for i, (cid, a, b, kind, _) in enumerate(caps, 1):
    t0, t1, d = (a - 1) / FPS, b / FPS, 0.17
    fo = "" if b >= LAST + HOLD else f",fade=out:st={t1 - d:.3f}:d={d}:alpha=1"
    fg.append(f"[{i}]format=rgba,fade=in:st={t0:.3f}:d={d}:alpha=1{fo}[o{i}]")
    fg.append(f"[{prev}][o{i}]overlay=enable='between(t,{t0:.3f},{t1:.3f})'[v{i}]")
    prev = f"v{i}"
na = len(caps) + 1
fg.append(f"[{na}]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]")
cmd += ["-filter_complex", ";".join(fg), "-map", f"[{prev}]", "-map", "[a]", "-t", f"{DUR:.3f}",
        "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart", out]
subprocess.run(cmd, check=True)
print("wrote", out)
