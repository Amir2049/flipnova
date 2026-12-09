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
| `stand_pct` | Share of in-play 10 Hz samples of outfield players with speed < 0.5 m/s. |
| `hiacc_pct` | Share of in-play samples with \|d(speed)/dt\| > 3 m/s² (acceleration along the run, speed smoothed again over 0.5 s). |
| `dir_changes_per_min` | Turns per player-minute in play: the heading now differs from the heading 1 s earlier by > 45°, both samples above 2 m/s; a run of such samples counts once. |
| `top_speed_kmh` | Mean over outfield players of their 99th-percentile speed, km/h. |

## Decisions (SCOUT)

| Key | Definition |
|---|---|
| `reaction_s` | `scout.movement_and_reaction`: median time after a pass is released until an outfield player within 35 m of the ball changes velocity by > 1.2 m/s. |
| `pass_completion` | Share of passes (ball travels ≥ 4 m) reaching a teammate. |
| `lane_weight` | Weight on `lane_safety` in SCOUT's conditional logit of pass choice, fitted on this match (needs > 30 passes). |
| `pass_speed_ms` | Median ball speed over the first 0.4 s after release, for passes lasting ≥ 0.4 s. |

## Shape

| Key | Definition |
|---|---|
| `team_length_in_m` | Mean distance along x between a team's deepest and most advanced outfield player (≥ 8 outfield players on the pitch, in play) while that team has the ball (team of the latest pass). |
| `team_length_out_m` | The same while the other team has the ball. |
| `follow_x` | `scout.off_ball`: median slope of a player's x on the ball's x, in his team's attacking frame. |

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
