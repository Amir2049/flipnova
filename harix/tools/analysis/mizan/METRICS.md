# MIZAN metric definitions

One definition per number. `metrics.py` implements exactly this; change both together.
Every source is first loaded onto a 25 Hz grid (metres, pitch centred, x along the length). Kinematics are then
resampled to **10 Hz** and smoothed with a centred 0.5 s moving average, so 10 Hz broadcast tracking and 25 Hz
optical tracking give comparable speeds. A number the source cannot give is NaN, never 0.

"Outfield player" = not a keeper and on the pitch for at least half of the track. "Per 90" = per 90 minutes of
**playing time the track covers** (frames inside a period; for HARIX, the simulated time of the run).

## Movement

| Key | Definition |
|---|---|
| `km_per90` | Mean over outfield players of (distance covered ÷ minutes present × 90), in km. |
| (outfield players) | A non-keeper counts when present for half the observed time: samples where anyone at all is tracked, so replays and gaps in a radar read do not drop players. |
| `stand_pct` | Share of in-play 10 Hz samples of outfield players with speed < 0.5 m/s. |
| `hiacc_pct` | Share of in-play samples with \|d(speed)/dt\| > 3 m/s² (acceleration along the run, speed smoothed again over 0.5 s). |
| `dir_changes_per_min` | Turns per player-minute in play: the heading now differs from the heading 1 s earlier by > 45°, both samples above 2 m/s; a run of such samples counts once. |
| `top_speed_kmh` | Mean over outfield players of their 99th-percentile speed, km/h. |
| `met_power_wkg` | floodlight `MetabolicPowerModel` (di Prampero & Osgnach; running cost after Minetti & Pavei) on the same 10 Hz smoothed positions: mean metabolic power of outfield players in play, W/kg. Constant 4 m/s reads 15 W/kg. |
| `hi_power_pct` | Share of those samples above 20 W/kg (Osgnach 2010 high-power line). Every hard start costs power, so stop-start movement shows here. |

## Decisions (SCOUT)

| Key | Definition |
|---|---|
| `reaction_s` | `metrics.reaction_latency`: how long outfield players within 35 m of the ball take to answer a pass, net of background. After each pass, the wait until a player's velocity leaves its pre-pass value by > 1.2 m/s; the same wait at moments with no pass gives the background; the answer's distribution is 1 − S_pass/S_background (competing clocks), and the latency is where it reaches half its 2 s value. (The old measure, first change after a pass, read the background: it gives 0.24 s on synthetic players whose true answer is 0.8 s.) |
| `pass_completion` | Share of passes (ball travels ≥ 4 m) reaching a teammate. |
| `lane_weight` | Weight on `lane_safety` in SCOUT's conditional logit of pass choice, fitted on this match (needs > 30 passes). |
| `pass_speed_ms` | Median ball speed over the first 0.4 s after release, for passes lasting ≥ 0.4 s. |

## Shape

| Key | Definition |
|---|---|
| `team_length_in_m` | Mean distance along x between a team's deepest and most advanced outfield player (≥ 8 outfield players on the pitch, in play) while that team has the ball (team of the latest pass). |
| `team_length_out_m` | The same while the other team has the ball. |
| `follow_x` | `scout.off_ball`: median slope of a player's x on the ball's x, in his team's attacking frame. |
| `space_poss_pct` | floodlight `DiscreteVoronoiModel` (Euclidean, about 2 m cells) once per second of play with at least 9 players per team on the track: share of the pitch the team in possession reaches first. |
| `space_att_third_pct` | Same frames: share of its attacking third (beyond 17.5 m past halfway) the team in possession reaches first. |

## Tempo

| Key | Definition |
|---|---|
| `ball_in_play_pct` | Share of frames inside a period with the ball in play. NaN for SkillCorner (its ball goes missing off camera, which is not "out"). |
| `ppda` | Passes the attacking team makes in its own 60% of the pitch ÷ defensive actions (pressure/tackle won/recovery/foul events) the other team makes in that zone. Needs event data. |

## Events (per 90 unless a share)

| Key | Definition |
|---|---|
| `shots`, `fouls`, `cards`, `corners`, `offsides`, `aerials`, `free_kicks`, `penalties` | Count of that event kind for both teams, per 90. From the source's events; HARIX from its stats JSON totals. |
| `on_target_pct` | Shots saved or scored ÷ shots. |
| `save_pct` | Saves ÷ shots on target. |
| `take_on_success` | Ground duels started by the ball carrier that he won ÷ all of them (IDSSE TacklingGame). |

## Grades (time scale)

Every source in one report is measured at the same grade, so a coarse source never meets a fine one.

| grade | smoothing | high-acceleration threshold | for |
|---|---|---|---|
| `tracking` (default) | 0.5 s | 3.0 m/s² | broadcast or optical tracking (SkillCorner, IDSSE) and HARIX |
| `radar` (default with `--pes`) | 1.3 s | 1.25 m/s² | anything read from a game radar (`radar_track.py`) |

Why: a radar draws about 0.5 m per pixel. radar_eval.py on synthetic radar from real tracking shows the read
position is unbiased (error SD about 0.11 m) but wobbles slowly as a dot crosses the pixel grid, which looks like
acceleration and turning at the half-second scale (hiacc 2.8 % read vs 1.1 % true, turns 4.2 vs 2.8 per minute).
At 1.3 s with a 1.25 m/s² threshold the read and the truth agree (hiacc 8.3 % vs 8.1 %, turns 2.53 vs 2.49).
Distance per 90 agrees at every grade. The grade is part of the cache key.

## PES as the target

`--pes <tracks>` adds PES runs read from footage. HARIX is then judged against PES (z vs PES, verdict "inside
PES spread"), and z against real football stays in each row as a sanity reference.
