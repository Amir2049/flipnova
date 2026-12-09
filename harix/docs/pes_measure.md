# Measuring PES 2017 from your own recordings

We read numbers from the screen only: no game files, no memory reading, no assets. The recordings stay on your
machine and are never committed.

## 1. Record

- A bought copy of PES 2017 on PC.
- Exhibition match, both teams COM, default game speed, 10-minute matches. Ten matches, different teams.
- Settings: radar on, as large as the options allow, opaque if there is a choice; any camera.
- OBS: 1920x1080, 60 fps, x264, CRF 18 or better (smaller CRF = sharper dots = better reads).
- Record the whole match including replays: the reader skips them by itself.
- Two kits whose radar colours differ clearly (not red against orange).

## 2. Read the radar (one command per video)

```
cd harix/tools/analysis
python3 radar_box.py pes_01.mp4 --preview box.png          # prints x0,y0,x1,y1; check box.png
python3 radar_track.py pes_01.mp4 <x0,y0,x1,y1> pes_01.txt # positions at 25 Hz
```

If `radar_box.py` finds nothing, open one frame, read the two corners of the radar's pitch outline in pixels and
pass them by hand.

## 3. Compare

```
python3 -m mizan --skc-tracking <skc> --skc-matches <opendata/data/matches> --idsse <idsse> \
    --harix <runs>/run_*/track.txt --pes pes_*.txt --cache <cache> --json pes_report.json
```

With `--pes`, every source is measured at the radar grade (METRICS.md, "Grades") and HARIX is judged against
PES. Real football stays in the table as a reference.

## What a radar can and cannot give

Measured well at the radar grade, checked on synthetic radar drawn from real tracking (`radar_eval.py`), on a clip
the settings were never tuned on (truth / read): distance per 90 9.31 / 9.27 km, standing 8.5 / 8.7 %,
high acceleration 6.6 / 6.5 %, turns 0.77 / 0.82 per minute, top speed 17.3 / 17.4 km/h. At the finer tracking
grade turns and accelerations read about double, which is why radar comparisons use the radar grade. Team shape
is not yet checked on synthetic radar. Not available from a radar: the ball (unless the game draws it), animations, passes and shots. Those need
the broadcast picture (`scout_video.py`) or hand-logged events.

Accuracy on synthetic radar (210 x 136 px, H.264), held-out clip: 99.4 % of players found, median position error
0.12 m, 0.2 identity switches per player-minute, mostly when two same-colour dots cross.
