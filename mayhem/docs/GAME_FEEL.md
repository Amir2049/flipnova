# Game feel pass

Measured with the MIZAN Feel Lab (`node mizan/feel-lab.mjs --ode 1 --tag <name>`, results in `out/feel/<name>.json`).
It drives the real game with virtual inputs at a fixed 60 Hz on the ODE (Ballistica spaz) engine, with Titan on the open back strip.
These numbers describe responsiveness only. They do not measure fun, and no player feedback was collected.

## Measured: before → after (ODE)

| Measure | Before (`baseline_ode`) | After (`phaseA2_ode`) |
|---|---|---|
| Jump pressed 33 / 67 / 100 ms before landing | no jump / no jump / no jump | jumps 0.85 m / 0.85 m / 0.85 m |
| Standing jump: press → lift, rise, air time | 33 ms, 0.47 m, 483 ms | unchanged |
| Running jumps that fire (12 presses) | 12/12 | 12/12 |
| Start: first movement, 50 %, 90 % of top speed | 17 / 83 / 933 ms | unchanged |
| Stop to standstill | 350 ms | unchanged |
| Reverse at 3.9 m/s: velocity flips | 900 ms | unchanged (deliberate, see below) |
| Sim cost, 4 bots (avg / p95) | 1.95 / 3.1 ms | 1.77 / 2.4 ms (noise; no new cost) |

ODE runs aren't frame-identical from one run to the next.
The lab therefore records the frame each buffered press actually lands on (`landedFramesAfterPress`), and the 150 ms case really landed 2 frames after the press.

## What changed

- **Jump buffer (ODE).** A jump press is kept for 160 ms. It fires once the spaz has had 3 frames of footing.
  - Before, a press in the air was simply lost and also burned the 250 ms cooldown.
  - The 3-frame wait is measured, not guessed. Firing on the landing frame gave only 0.18 m: the landing impact eats the push. With 2 frames it was still weak after a 1.4 m drop.
- **Clay rebound hop.** A buffered jump springs off the landing squash, so it goes higher than a standing jump (0.6–0.85 m against 0.47 m).
  - Chained hops level off around 0.6–0.7 m and don't grow (checked over 8 hops), so it's a bounded reward for timing, not an exploit.
  - It's shown with extra stretch, a ring of dust and a higher-pitched jump sound, and logged as the `rebound_hop` event.
- **Screen shake setting:** off / low / normal / strong (×0, 0.5, 1, 1.5). "Off" was checked to add exactly zero shake.
- **Vibration setting:** on / off.
  - Gamepads get a short `dual-rumble` when you land a punch (weak), take one (stronger), get flattened, or are near a blast (scaled by distance).
  - Phones (touch) use `navigator.vibrate`.
  - It can't be felt in headless tests, so the code path was run but the rumble itself is untested on real hardware.
- Shake and vibration are saved in `localStorage` (`mayhem.feel`). Verified across a page reload.
- The `jump_late_press` scenario now tests the new rule: a press 0.1 s early is buffered, a press 0.3 s early is still ignored.

## Left alone on purpose

- **Turning, reversing and acceleration.** These come from Ballistica's spaz motor, which was ported line for line and which the project owner asked to keep exact.
  - Reversing takes 900 ms and reaching 90 % of top speed takes 933 ms.
  - Tuning them would change the core feel of the copied system, so they stay as measured. A skid puff already marks hard reversals.
- **Landing recovery.** The roller keeps its speed through a running-jump landing (speed back to 90 % on the landing frame), so there is nothing to fix.

## Failed experiments

- Firing the buffered jump on the landing frame: 0.18 m rise. Rejected.
- Waiting 2 frames: full jump after a normal hop, but weak (0.36 m) after a 1.4 m drop. Rejected.
- Waiting 5 frames (0.08 s): 1.02 m super-jumps. Too strong and inconsistent. Rejected.
- First version of the lab's buffer check counted the landing bounce as a jump (vy > 1.5). Replaced by a real rise of more than 0.25 m above the landing height.

## Not done yet from the directive

- Interactive arena objects beyond the existing ones (spring beds, mud, ropes, mushroom, crates, barrels).
- New SFX (would need licence-verified sources).
- Before/after video footage.
- A Fun Lab with real players.

## Pass 2: lighter movement and harder punches

The project owner asked for this pass: the game felt slow and not fun.

**Movement** (ODE, Feel Lab, Titan)

| Measure | Ballistica as ported | Now |
|---|---|---|
| Reverse at 4 m/s: velocity flips | 900 ms | 133 ms |
| Reverse: back to 90 % speed | 1283 ms | 600 ms |
| Turn 90°: facing within 10° | 567 ms | 450 ms |
| Stop to standstill | 350 ms | 333 ms |
| 50 % of top speed | 83 ms | 50 ms |
| Running jumps that fire | 12/12 | 12/12 |

How it's done:
- A velocity assist in `fighter._odeLocomotion` (`TUNE.assist`) pulls the ground velocity toward the stick.
- `turn_mult_` in `spaz_core.cpp` (set from `TUNE.assist.turn`) speeds up the run-direction smoothing and stiffens the stand joint. It's a game-feel change, not Ballistica.

**Punches** (`TUNE.punchKnock`):
- knockback ×1.2;
- a zoom punch scaled by damage;
- a white flash on the victim that fades in about 0.12 s.

**Tried and dropped:**
- **A yaw-velocity push from JS:** the stand joint overwrites it every step, so it had no effect.
- **A stronger assist (rate 11, 4.8 m/s):** it raised top speed, but 90 % took 2.4 s and reversing got worse.
- **Turn ×2.2:** facing in 367 ms, but bots landed fewer punches in the runs we compared.
- **A closer camera (13.5/15, AOI 2.8):** fighters near the bottom edge went off screen (`tests/camera.test.mjs`). With 4 players spread out, the FOV fit widened anyway, so the gain was small. Reverted.

**Bots** (`botstats --ode 1`, about 86 s per run):
- Bot results vary a lot from run to run: the final build alone gave 7.7 and 16.8 hits/min on two seeds.
- One baseline run: 20.4 hits/min, 0 self-falls.
- Final build, two runs: 7.7 and 16.8 hits/min, 0 and 0.7 self-falls/min.
- Bots may hit a little less often, because targets now escape faster. That has not been shown with enough runs.

**Scenarios:**
- `crate_carry_throw` now waits 2.5 s for the crate to settle, because the throw goes further (3.0 m).
- ODE 50/50, Rapier 49/50 (`crate_footing`, pre-existing).

## Pass 3: hits (playtest note "the hitting is not the best", 2026-12-18)
Measured with `node mizan/punchstrip.mjs --a titan --b relampago --gap 0.85` (a standing jab, real game, one frame every 2 steps), before → after:

| | Before | After |
|---|---|---|
| Victim speed right after the hit | 0.33 m/s | 1.59 m/s |
| Hit-stop on a jab | 0.053 s | 0.072 s |
| Hand forward at contact | 0.56 m | 0.59 m |
| Damage (unchanged) | 41 | 41 |

What changed:
- **Shove floor** (`TUNE.punchShove` 1.75 m/s, more with damage, less with mass): a landed punch always pushes the victim. This slightly changes Sumo and ring-outs.
- **Hit-stop** `0.06 + min(0.1, dmg/3500)` s, inside the game-feel skill's tiers.
- **Directional camera kick** along the punch (`camera.kick`), on top of the shake.
- **Directional flinch**: the victim's spine, chest and head snap away from the hit, the arms fly up, the knees give; it scales with damage and wins over the hand IK while it plays.
- **Impact effect from the contact point**: one big flat "smack" star, a cone of small stars along the punch, clay crumbs in the victim's colour that fall and bounce, and a small puff on the attacker's side (the old white puffs covered the victim's face).
- **Effects use their own random generator**, so effects never change gameplay rolls. Bot results on a given seed are therefore different from before this pass.
- Tried and removed: a stretched clay "smear" behind the fist. Filmed in the strip it read as a big cream slab, not motion.
