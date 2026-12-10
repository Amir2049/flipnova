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

Each player's reads are smoothed with a Kalman filter and Rauch-Tung-Striebel smoother (`rts_smooth`), which
knows how fast a footballer can change pace, instead of a moving average, which cannot tell pixel jitter from a
cut. Its two settings were tuned on synthetic clip 1 only and then checked on clip 2, drawn from real tracking
(`radar_eval.py`), truth / read:

| grade | distance per 90 | standing | high acceleration | turns per minute | top speed |
|---|---|---|---|---|---|
| tracking (0.5 s) | 9.51 / 9.50 km | 8.4 / 8.6 % | 1.0 / 1.1 % | 1.24 / 1.01 | 18.0 / 18.2 km/h |
| radar (1.3 s) | 9.31 / 9.31 km | 8.5 / 8.5 % | 6.6 / 6.8 % | 0.77 / 0.68 | 17.3 / 17.7 km/h |

With the old moving average the tracking grade read turns at 2.40 and high acceleration at 2.3 %, about double;
the Kalman smoother makes the fine grade usable, so quick changes of pace, the feel itself, can be compared.
Turns read up to a fifth low at either grade: allow for it. Team shape
is not yet checked on synthetic radar. Not available from a radar: the ball (unless the game draws it), animations, passes and shots. Those need
the broadcast picture (`scout_video.py`) or hand-logged events.

Accuracy on synthetic radar (210 x 136 px, H.264), held-out clip: 99.4 % of players found, median position error
0.11 m, 0.17 identity switches per player-minute, mostly when two same-colour dots cross.
