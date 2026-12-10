# HARIX track format (ZF_TRACK)

MIZAN measures any game that writes this file. If the Unreal version writes the same lines, every
MIZAN metric, the real-data comparison and the before/after tests work on it with no change.

Today the engine writes it from `Match::Process` (match.cpp) when the environment variable
`ZF_TRACK=<file>` is set, every 4th physics tick (100 Hz / 4 = 25 Hz).

## One line per frame

```
F <ms> <inplay> <poss> <bx> <by> <bz> [T:<team>:<pid>:<touch_ms>] <player> <player> ...
```

| Field | Meaning |
|---|---|
| `ms` | match clock in milliseconds (integer), increasing by 40 per frame |
| `inplay` | 1 while the ball is in play, 0 during stoppages |
| `poss` | team in possession: 0, 1, or -1 for none |
| `bx by bz` | ball position in metres, 3 decimals |
| `T:team:pid:touch_ms` | last touch: team, player id, and the clock time of that touch. Omitted before the first touch |

Each player is one token, 8 fields joined by `:`:

```
<team>:<pid>:<x>:<y>:<anim_id>:<anim_type>:<feet_deg>:<torso_deg>[:<neck_x>:<neck_y>:<neck_z>:<neck_w>]
```

| Field | Meaning |
|---|---|
| `team` | 0 or 1 |
| `pid` | player id, unique in the match and stable for the whole match |
| `x y` | position in metres, 3 decimals |
| `anim_id` | id of the animation playing, -1 if none. The names go to `<file>.anims` as `<id> <name>` lines, written once per new id |
| `anim_type` | animation function type (engine enum), -1 if none |
| `feet_deg` | facing of the feet, degrees from +x, rounded |
| `torso_deg` | facing of the torso, degrees from +x, rounded. Used for scanning analysis |
| `neck_x..neck_w` | world rotation of the neck node as a quaternion (x, y, z, w), 3 decimals. Newer tracks only; readers must accept tokens without it. `ayn_check.py` finds the rig's forward axis from it and turns it into head facing |

## Recorded video frames (optional)

With the frame recorder on (`frame_recording_path`) the engine also writes, once per video frame it records:

```
R <frame> <ms> <w> <h> <projection 16> <view 16>
```

`frame` is the video frame number (from 0, menus included), `ms` the match clock of the state that frame shows,
`w h` the view size, then the projection and view matrices the renderer drew it with, row-major. A world point
(x, y, z) lands at pixel ((ndc_x + 1) / 2 · w, (1 − ndc_y) / 2 · h) with ndc = (P · V · [x y z 1]) / w_clip.
`ayn_check.py` uses these lines to check readers of the picture against the truth. The recorder can write the
picture flipped; `ayn_check.py` finds the orientation and any lag between `ms` and the drawn state by itself.

## Pitch coordinates

- Metres, origin at the centre spot.
- x runs along the length (goal to goal), y across. The pitch is 105 × 68.
- Unreal works in centimetres with Z up. Divide by 100 and write Unreal X → x and Y → y.
  Check the signs by writing the kick-off frame and comparing it with the engine's own first frame
  (sample below): same team on the same side, same wings.

## Sample

```
F 0 0 -1 0.000 0.000 0.000 0:0:-25.000:0.000:904:1:0:-90 0:1:-18.500:19.250:904:1:-46:-90 ...
```

## Match stats (optional)

At full time the engine writes `<stats_dir>/<date>.json` with `teams[]`, each with `shots`,
`shotsOnTarget`, `saves`, `corners`, `fouls`, `offsides`, `cards[]`, `passes`, `passesCompleted`.
MIZAN uses it for event counts; without it those rows show as missing.

## Check a new writer

```
cd harix/tools/analysis
python3 -m mizan --harix <track.txt> --json /tmp/check.json
```

The first line must read `<file>: ok`. Then compare with the C++ engine's own runs: pass the engine
report as `--before <engine report.json>` and every metric should come out not significant.
