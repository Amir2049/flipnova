# HARIX gameplay to PES 2017 feel — design

Approved by the user on 2026-12-09 ("كمل كل النواحي ... وانا موافق"). Background
research: `reports/الطريق لإحساس بيس 21.md` and
`research_notes/الطريق لإحساس بيس 21/`.

## Intent

HARIX (zocram4cc GameplayFootball engine + our patch, Android) should feel like
PES 2017 in every gameplay aspect, as a first rung before PES 2020/21. We
imitate behaviour and feel only: no Konami names, assets, animations or patented
methods. Real football is the measurable target; PES footage is a final
calibration later.

## Goals

Every PES 2017 gameplay aspect found in Konami's announcements and the reviews
has a tool that measures it and a target to hit:

| Aspect (PES 2017) | Tool | Target source |
|---|---|---|
| CPU pass choice, lane safety, release | AQL (= SCOUT) | SkillCorner, IDSSE |
| Perception / reaction delay of CPU players | AQL | real tracking (0.78 s reaction after a pass) |
| Team shape: length, sliding with the ball, support runs | AQL + MIZAN | real tracking |
| Inertia, accel/decel caps, jog state, turn cost | THIQL | real tracking at 25 Hz (IDSSE) |
| Input latency of the controlled player | NABD | engine step count; phone camera at 240 fps |
| Ball physics, pass speed, first touch by context (Real Touch) | LAMSA | ball-roll standard, IDSSE pass speeds |
| User-set pass weight (Precise Pass) | DAQQA (new) | intended vs achieved pass length |
| CPU adapts to the user's habits (Adaptive AI) | TAKYIF (new) | habit share before vs after adaptation |
| Goalkeepers (saves, claimed crosses) | MIZAN keeper panel | real save %, shots per match |
| Physical contact and referee (fouls, cards) | MIZAN discipline panel | real fouls and cards per match |
| Aerial duels and headers | MIZAN aerial panel | real aerial duel counts |
| Dribbling and feints success | MIZAN take-on panel | real take-on success |
| Set pieces (corners, free kicks, penalties) | MIZAN set-piece panel | real counts and conversion |
| Tempo, pressing, fatigue | IQA3 | PPDA, ball-in-play %, km per player |
| Joint tuning of all of the above | MURABBI | the MIZAN loss |
| Final judgement | blind A/B by humans | Bradley-Terry ranking |

## Non-goals

- More animations or new mocap (separate track: task #4 foot IK, #19 CMU clips).
- Graphics, presentation, online play.
- Measuring PES footage now (AYN + `radar_track.py` come last).

## Anti-goals (a failure even if the numbers match)

- The user-controlled player becomes sluggish: delay goes into CPU minds and
  bodies only; the controlled player keeps reaction 0 and full responsiveness.
- Tuned to 17 matches and wrong everywhere else: held-out matches and
  untargeted statistics decide, not the loss alone.
- Any Konami patented method, in particular US 9,180,371 (8 candidate receive
  spots around the carrier). Support runs use Voronoi (EA US 7,588,493, expired)
  or pitch control. TAKYIF gets a patent search before it is built.
- Data shipped in the game from IDSSE (CC-BY), Metrica (no licence), StatsBomb,
  PFF or SoccerNet. Only tuned numbers ship. StatsBomb is not used at all.

## Constraints

- Engine changes live in `$S/zsrc` and are saved into
  `harix/engine/patches/zocram-headless.patch` (base `efd50d9`).
- Headless runs: `ZF_TRACK=<file> $S/zbuild_gles/gameplayfootball <config>`
  writes 25 Hz tracking (+ `.anims`) and `data/stats/<date>.json`
  (shots, on target, saves, corners, fouls, offsides, cards, passes, xG).
- Tools are Python 3 in `harix/tools/analysis/`; only MIT/BSD/Apache libraries
  (numpy, kloppy BSD-3, optuna MIT, cmaes MIT).
- Downloaded datasets live in the scratchpad, never in git.
- Push only to `afc`.

## What the code does today (evidence)

- Perception delay exists: `PlayerController::Process()` reads a mental image
  `GetReactionTime_ms()` old. `GameplayTuning::GetReactionTime_ms()` gives
  **40–80 ms** (+ up to 100 ms on low difficulty), far below human perception
  (~200–300 ms) plus decision. This is the likely root of the 0.24 s reaction.
- Lane safety exists: `ElizaController::_GetPassingOdds()` scores the lane, but
  the pass value is `upside * odds + odds * passWeight` where `upside` can reach
  ~11 for forwards. A risky forward ball still wins, which matches SCOUT's
  negative lane weight (-0.31 vs +0.73 real). `AI_GetPassRatings()` is dead code.
- Feints, fouls with a severity model, referee, keeper attributes, set pieces,
  headers, stamina and weather all exist; none is measured against real data.
- No habit tracking exists (only an offside-trap adapter by philosophy).
- The phone input exposes a power button (`GF_POWER`); pass weight from hold
  duration is not verified.

## Approaches considered

1. **Structure first, then auto-tune, then humans (picked).** Fix the
   structural causes by hand (perception delay, risk pricing, jog state,
   missing systems), measure everything in MIZAN, then let MURABBI tune 10–30
   parameters, then blind tests. Auto-tuning cannot add a missing term; it would
   distort others to compensate.
2. MURABBI straight away: faster start, but tunes around structural errors.
3. Measure PES footage first: `radar_track.py` still fails on most frames and
   AYN does not exist; good as final calibration, bad as foundation.

## Design

### Phase 0 — MIZAN (measure)
`harix/tools/analysis/mizan.py`: one written definition per metric
(`mizan_metrics.md`), loaders for SkillCorner (MIT) and IDSSE (CC-BY) via
kloppy or direct parsing, HARIX loader (ZF_TRACK + stats JSON), output a table
of real mean, real SD, HARIX value, z-score. Panels: movement, decisions,
shape, ball, keeper, discipline, aerial, take-on, set pieces, tempo.
Run 30 fixed-parameter HARIX matches to get HARIX variance. Metrica stays as a
cross-check only.

### Phase 1 — AQL (decisions)
- Perception delay for CPU players from 40–80 ms to a stat-scaled 200–350 ms;
  the controlled player and the ball carrier on his own touch stay at 0.
- Pass value prices risk: odds enter with an exponent / failure cost so a lane
  that will be cut loses to a safe one unless the gain is large.
- Scanning: a player's knowledge of opponents behind him ages unless he
  scans; scan rate 0.5–0.6/s, rising before receiving.
- Exit: lane weight positive near +0.73, reaction near 0.78 s, completion ≥ 80%.

### Phase 2 — shape
Formation depth, ball-following slope near 0.58, team length near real, support
runs from Voronoi / pitch control. Exit: length, slope, km 9.4–10 within 1 SD.

### Phase 3 — THIQL + NABD (body)
Jog state, accel cap 5–6 m/s², decel −5 to −7 m/s², turn cost by angle and
speed. NABD logs command-to-response steps headless. Exit: time above 3 m/s²
< 5%, direction changes near 0.6/min.

### Phase 4 — LAMSA + DAQQA (ball)
Rolling decel 0.6–0.9 m/s², mean pass speed ~16 m/s, first-touch error from
(ball height × speed, skill, body angle, pressure). DAQQA maps hold time to pass
power and logs intended vs achieved length. Exit: in-engine ramp test 5–8 m;
pass speed distribution matches IDSSE.

### Phase 5 — TAKYIF (adaptive AI)
Track the opponent's habits over a rolling window (flank share, favourite
receiver, pass length mix); shift defensive shape and marking toward the
dominant habit with a capped bias. Patent search first. Exit: a scripted
one-flank attacker sees that flank's completion drop and the CPU's shape shift.

### Phase 6 — the other panels
Keepers, discipline, aerial, take-ons, set pieces: bring each within 1 SD of
real using existing engine systems; add a missing system only if MIZAN shows
one.

### Phase 7 — IQA3 (tempo)
Game-speed factor 0.9–1.0×, PPDA by pressing level, ball-in-play %.

### Phase 8 — MURABBI
Sensitivity screen (Morris/Sobol), then CMA-ES through Optuna on short
scenarios and full matches, shared seeds, held-out matches, untargeted stats.

### Phase 9 — blind tests, then AYN on PES footage.

## Left to the builder
Exact parameter values, metric thresholds inside the stated ranges, file
layout inside `harix/tools/analysis/`, and the order of panels within Phase 6.
