"""Turn the per-frame reads of scout_video.py into movement numbers per player.

Input: the JSON lines scout_video.py writes with --out (one line per read frame: frame number, players with a
track id, torso and head yaw in degrees as the camera sees them). The same measure is run on any footage, a real
match, a PES recording or a HARIX render, so the numbers compare like with like.

Numbers, all per tracked player and pooled over players:
  torso_turn_dps   median speed of torso turning, degrees per second, over steps where the torso was read twice
  torso_fast_pct   share of those steps faster than FAST_DPS (a quick body turn)
  head_checks_pm   head checks per player-minute: the head swings at least CHECK_DEG away from the torso and back
  head_off_pct     share of reads where the head points CHECK_DEG or more away from the torso
  read_s           player-seconds behind the numbers (the sample size)

Yaw from one camera is unsigned (0 facing the camera, 180 back to it), so a turn across the camera axis reads
smaller than it is. Both sides of a comparison have the same blind spot; the numbers are for comparing footage,
not absolute truth. ayn_check.py measures how well the reads match engine truth.
"""
import argparse
import json
import math
import sys

import numpy as np

FAST_DPS = 180.0      # a quick body turn: half a turn in a second
CHECK_DEG = 45.0      # head this far from the torso counts as looking elsewhere
MIN_TRACK_S = 1.0     # tracks shorter than this are dropped (detector flicker)
MAX_GAP_S = 0.5       # reads further apart than this do not make a step


def load(path):
    tracks = {}
    for line in open(path):
        r = json.loads(line)
        for p in r["players"]:
            tracks.setdefault(p["id"], []).append((r["frame"], p["torso"], p["head"]))
    return tracks


def _wrap(d):
    return (d + 180.0) % 360.0 - 180.0


def stats(tracks, fps):
    turns, offs, checks, secs = [], [], 0, 0.0
    for rows in tracks.values():
        rows.sort()
        span = (rows[-1][0] - rows[0][0]) / fps
        if span < MIN_TRACK_S:
            continue
        secs += span
        away = False
        prev = None
        for f, t, h in rows:
            if t is not None and prev is not None and prev[1] is not None:
                dt = (f - prev[0]) / fps
                if 0 < dt <= MAX_GAP_S:
                    turns.append(abs(t - prev[1]) / dt)
            if t is not None and h is not None:
                # head yaw is 0 facing the camera, +-90 profile, 180 away; torso is 0..180 the same way
                rel = abs(_wrap(abs(h) - t)) if abs(h) < 180 else abs(180 - t)
                off = rel >= CHECK_DEG
                offs.append(off)
                if off and not away:
                    checks += 1
                away = off
            prev = (f, t)
    turns = np.array(turns)
    return dict(
        torso_turn_dps=float(np.median(turns)) if len(turns) else math.nan,
        torso_fast_pct=float(np.mean(turns > FAST_DPS)) if len(turns) else math.nan,
        head_checks_pm=checks / (secs / 60) if secs else math.nan,
        head_off_pct=float(np.mean(offs)) if offs else math.nan,
        read_s=round(secs, 1), steps=int(len(turns)), head_reads=len(offs),
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("jsonl", nargs="+")
    ap.add_argument("--fps", type=float, required=True, help="frame rate of the source video (frame numbers are source frames)")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    tracks = {}
    for i, p in enumerate(a.jsonl):
        for k, v in load(p).items():
            tracks[(i, k)] = v
    s = stats(tracks, a.fps)
    if a.json:
        print(json.dumps(s))
    else:
        for k, v in s.items():
            print(f"{k:16s} {v}")


if __name__ == "__main__":
    sys.exit(main())
