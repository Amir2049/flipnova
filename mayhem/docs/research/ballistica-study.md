# Ballistica (BombSquad engine) study: numbers for an original Three.js + Rapier game

Repo: /tmp/claude-0/s/235420875214/scratchpad/ballistica (1.8.11, build 23106). Paths below are relative to it.

## 0. World / step
- `src/ballistica/scene_v1/scene_v1.h`: `kGameStepMilliseconds = 8`, so the sim runs at **125 Hz** (dt 0.008).
- `scene_v1/dynamics/dynamics.cc` `ResetODE_()`: gravity **(0,-20,0)** (about 2x real), `dWorldQuickStep`, 10 iterations, contact surface layer 0.001, auto-disable after 10 steps under 0.1 lin/ang velocity.
- Contacts: soft ERP/CFM come from a spring: `erp = dt*k/(dt*k+c)`, `cfm = 1/(dt*k+c)`. Defaults: k = 8000*sqrt(k1*k2), c = 80*c1+c2, friction = 1.2*sqrt(f1*f2) (material defaults are 1), bounce_vel 0.1, mu2 = 0 (Approx1 pyramid). Materials can override these per pair (`modify_part_collision friction/stiffness/damping`). Bombs use friction 0.3.

## 1. Spaz character
Files: `scene_v1/node/spaz_node.cc` (8k lines; constructor at about l.719, `Step()` from l.1951), `spaz_physics_tuning.h` (**all the feel constants, well commented**), `tools/bacommon/characterrig.py` (rig dimensions; generates `generated/spaz_rig.h`).

**Bodies** (current "bg-limbs" set; arms and legs are visual only, on another thread):
- head: sphere r 0.23, density 1.0 (mass sphere 0.28)
- torso: sphere r 0.11, density 3.65 (mass sphere 0.2)
- pelvis: box 0.35x0.16x0.1, density 6.25 (mass box 0.25 x 0.264 x 0.16)
- **roller ball**: sphere r 0.3, density 0.125. It stands in for the legs.
- total character mass is about 1.39.
- invisible kinematic "stand body" (r 0.3, density 1000, no collision). Every step it is moved to the torso x,z at roller-bottom y + 0.2.

**Joints** (custom spring "JointFixedEF" with stiffness and damping):
- neck: linear 500/1, angular 13/0.8. On knockout: 400/1 and 5/0.3.
- pelvis to torso: linear 400/40, angular 1.5/0.06.
- roller to torso suspension: 1500/6.
- stand joint (torso to stand body): angular-only uprighting spring, **270 / 3.5 x balance-mult x 0.6** (0.9 when holding something). At low stick input, stiffness is scaled by 0.6..1 and damping by 0.3..1.
- the stand body is rotated to face the stick direction and tilted by lean (lean_amount 0.4, x1.2 off-ice, x0.5 when holding, 0 when spinning faster than 10 rad/s). This is how turning and leaning work: no direct torques.

**Balance**: a byte from 0 to 255.
- On footing: +20 per step up to 235, then +1 per step.
- Airborne: -20 per step while above 100, -5 per step while above 10, then -1 per step.
- Forced to 0 while knocked out, frozen, or just picked up.
- mult = 1-(1-b/255)^4.
- Motor strength also scales by min(1, balance/100).

**Locomotion** (an angular motor spins the roller ball):
- target angular velocity is x = -maxVel*ud, z = -maxVel*lr.
- maxVel = walkScale***7.68** + gear*runGas*\***15.0** (rad/s). With r = 0.3 this is about **2.3 m/s walk and about 6.8 m/s full run** (estimate).
- gear = min(1, speedSmoothed/7). speedSmoothed is an EMA with 0.985 when speeding up and 0.94 when slowing, so a run builds up over about 0.5 s.
- motor FMax is 15 on both horizontal axes and 500 on the vertical axis (held still).
- slopes: uphill scales walk speed by max(0, 1-0.2*vy); downhill by 1-0.1*(2vy).
- brakes (an AMotor between torso and ball): FMax 10 x (1-min(1,5|stick|)^3) x (1-runGas) x 0.4 on footing. Full brakes when frozen or dead.

**Roller contacts**:
- floor: k 7000, c 10.
- walls (|n·down| < 0.6): mu 0, k 2000, plus a 100 N kick along the wall normal so characters don't stick.
- non-roller body friction x0.1.
- footing is a counter driven by material messages ('footing' +1/-1).

**Jump**:
- Python gate: 250 ms cooldown (`spaz.py`).
- C++: `jump_ = 7` steps (56 ms). For those steps the suspension anchor is pushed down 0.3, with stiffness x0.4 and damping x0.2. The spring launches the body off the ball; there is **no direct impulse**.
- For Rapier: either emulate this, or apply an impulse that gives a jump apex of about 1-1.5 m at g = 20.

**Knockout** (`knockout_` byte):
- counts down 1 every 5 steps on footing (40 ms per unit) and every 10 steps airborne. 40 is about 1.6 s.
- while knocked out: balance 0, punch cancelled, the ball shrinks to 0.5 size with soft contact (1600/8) and its brakes lock, so the body ragdolls on head/torso/pelvis.
- for 25 steps after waking, the ball has no friction (`wake_slide`).
- from impulses: `knockout = min(26, max(cur, dmg*0.02 - 24))` (behavior v2). The 'knockout' message adds `amt*0.07`, capped at 40.
- dizzy: spinning faster than 10 rad/s (smoothed) for 120 steps gives knockout 40.
- self-impact: a head velocity jolt over 3 while the head is touching something adds up and is sent as an 'impact' hit (`_hit_self`: flat damage 50*intensity plus knockout 50*intensity).

**Frozen**:
- `FreezeMessage.time = 5.0` s.
- balance 0 and full brakes.
- shatters on a head jolt over 2 (over 8 in the first second), on damage over 200, or on death.

**Curse**: `curse_time = 5.0` s, then `curse_explode` makes a Blast of radius 3. While cursed, any damage triggers the explosion.

**Punch**:
- Python gate: 400 ms cooldown (300 with gloves).
- `kPunchDuration = 35` steps. A sensor sphere of radius **0.25** spawns at the fist 80 ms after the press, lowered 0.1.
- `punch_power` follows a sine bump over 200 ms, mapped to 0.7..1.0.
- angular momentum term: `punch_momentum_angular = 0.2 + m`. m builds from torso yaw speed: d += |w|*0.0004, d *= 0.965, m += d, m *= 0.92.
- linear momentum term is similar: built from torso speed (×0.004), applied along the velocity direction.
- `spaz.py` HitMessage: magnitude = power*scale(1.2)*angMomentum*110, velocity_magnitude = power*1.2*40, velocity = linear momentum, force_direction = fist velocity.
- target (`RigidBody::ApplyImpulse`, radius 0): total = mag + |v|*v_mag, y doubled, everything x1.8, applied as a force for one step. Damage = 5x that on head or torso.
- self-kickback: -400 along the punch direction. One hit per node per punch.

**Pickup / throw**:
- pickup sensor r 0.7 between head and torso, pushed 0.3 forward. Window 40 steps, sensor opens after a 4-step delay.
- hold: spring fixed joint, anchor (0, 1.08, -0.05), linear 180/10, angular 4/0.3.
- throw power = 0.8*(0.6+0.4*|stick|), cut to 0.4..1 if the object was held less than 500 ms. Then power' = (p-0.1)*1.15.
- force for 50 ms: with a stick direction, (lr*50, 80, -ud*50)*power'; with no stick, body-local (0, 60, 60). The thrower gets -0.25x kickback.

## 2. Bombs
`src/assets/ba_data/python/bascenev1lib/actor/bomb.py`
- **Fuse 3.0 s** for normal, ice and sticky bombs.
- impact bomb: arms after 0.2 s, auto-explodes at 20 s (warning at 18.3).
- land mine: arms 1.25 s after being dropped, explodes on contact.
- TNT: no fuse.
- Bomb body: sphere r 0.3, density 1. Spaz carries 1 bomb by default.
- **Blast radius**: 2.0 by default (`Spaz.blast_radius`). Ice x1.2, impact x0.7, land mine x0.7, TNT x1.45. A curse explosion is 3.0.
- Blast: a sphere region that lives 0.05 s.
- **magnitude** = 2000. Ice x0.5, land mine x2.5, TNT x2.0.
- per-body falloff (`rigid_body.cc`): amt = 1 - d/R (linear), force = mag*amt*bodyMass along (body - center). x and z are scaled by 0.5, positive y by 2, and the force is applied at a randomized point (±0.3).
- **damage** = sum over bodies of the force magnitudes (head counted 5x), then x0.22 in `spaz.py`.
- HP 1000; shield 650 (spill-over 500).
- Python death safety: impact hits that would kill are reduced to max(dmg-200, hp-10).
- chain reactions: a non-punch hit on a bomb explodes it after 0.1-0.2 s.
- camera shake: 1 (5 for TNT).

## 3. Camera
`src/ballistica/base/graphics/support/game_camera.cc`
- Follow mode: the camera eye is basically fixed at (panX + jitter, 20.5, 22). It looks at the AOI center and **adjusts FOV** to fit every area of interest; it does not dolly.
- AOIs are spheres. A spaz's is r 5.0 (`spaz_node.h`). Points are clamped to the map's `area_of_interest_bounds`, inset by the radius.
- The target is rotated so the min/max yaw and pitch angles of the AOI sphere corners are centered. fov_x and fov_y = the angular spans, and the y FOV is clamped to 1..120.
- Smoothing, per millisecond:
  - target: spring with speed 1.2e-5, damping 0.006 (half speed with no real AOIs).
  - FOV: widens at 0.0025 per ms, narrows at 0.001 per ms.
  - pan: x pan toward the AOI center, clamped to ±9 (accel 4e-5, decay 0.97).
- Small random drift and sinusoidal lr jitter (0.05 amplitude).
- Shake: amount*0.12 into a damped spring (vel += 0.05*amt*rand, pos spring 0.001, decay 0.99, amount decays 0.97 per ms).

## 4. Game flow
Files are in `bascenev1lib/game/`.
- **Elimination** (`elimination.py`):
  - Lives Per Player: default 1. Time limit and Respawn Times multiplier are settings. There are also solo mode and balance-total-lives options.
  - On death: lives-1. If lives remain, respawn (unless solo mode).
  - a 1 s update loop checks living teams; when fewer than 2 are left, `end_game` runs after 0.5 s.
  - Score = team survival seconds.
- **Deathmatch** (`deathmatch.py`):
  - Kills to Win Per Player: default 5. Win target = that x the largest team size.
  - A kill of an enemy gives +1. A suicide gives -1 in FFA (clamped to 0) or +1 to the other teams.
  - Reaching the target ends the game after 0.5 s.
- **Respawn** (`_gameactivity.py`): 3, 5, 6 or 7 s for team sizes 1, 2, 3, 4+, times the setting, rounded, minimum 1 s.
- Powerups drop every 8 s. Leaving the map means death through an out-of-bounds region.
- **Sessions**: Teams is best of 7. FFA plays to 24 points, with placement awards {8,4,2} for 4-6 players (first place gets 6 with 2-3 players).

## 5. Physics tricks summary
- 125 Hz soft-contact ODE with g = 20.
- The character is a roller ball under a spring, driven by a motor, plus an uprighting spring whose strength follows balance. Ragdoll comes "for free" by setting balance to 0.
- Leaning comes from the target orientation.
- Frictionless walls with a push away from them.
- Low body friction so fallen characters slide.
- Exaggerated vertical impulses (x2).
- Force-for-one-step impulses scaled by mass, so blasts move everything equally.

## 6. Licensing
- `LICENSE` and the README FAQ: **all code in the repo is MIT**, including the Python game scripts in `src/assets/ba_data/python` (headers say "Released under the MIT License"). `src/external/*` (ODE, stb, zstd and others) keep their own BSD-style licenses.
- **Proprietary: anything not in the repo, even if build scripts download it automatically.** That covers all meshes, textures, sounds, fonts and maps (now delivered as runtime "asset packages", e.g. `a-0.baclassicassets`, wrappers in `bascenev1lib/_classicassets.py`), `libballisticaplus.a` (prefab lib), and the prefab binaries.
- The repo contains no art assets at all: `src/assets` holds only Python, the server package, sphinx docs and pylib.
- Do not reuse any of those assets, the BombSquad name, or the character designs. The numbers and algorithms above are MIT code (attribution is advisable if we port anything verbatim).

## 7. Build feasibility (assessed only, nothing run)
- `make prefab-server-release` / `prefab-gui-release` (via `pcommand make_prefab`) download prebuilt binaries from efro's file server (efrocache, listed in `.efrocachemap`: `build/prefab/full/linux_x86_64_{gui,server}`).
- `make cmake-server` / `cmake` build from source with `-DHEADLESS=true`, but `update_cmake_prefab_lib` still pulls the closed-source **`libballisticaplus.a`** from efrocache.
- Requirements: **C++23**, **Python 3.14 dev (exact)**, and for the GUI build SDL3, OpenAL Soft, ogg and vorbisfile.
- The `env`/`assets` targets fetch pylib and site-packages, and the game's art comes from asset-package servers at runtime.
- Effort: moderate to high and network-dependent. It is **not useful for our browser game**. At most it could serve as a local reference to compare feel against.

## 8. The feel of the bodies (2026-12-25, for 11.2)
- `rigid_body.cc ApplyImpulse` and `spaz_node.cc kImpulse`: a hit is an impulse at a point of head, torso and pelvis, with a little chance in each; that is what turns a body over. Ported exactly as `bsSpazImpulse`, used only as the yardstick (`tests/feel.test.mjs`).
- `spaz_node.cc` "jolt": the head's change of speed within a step, only just after it touched something and not just after an impulse, becomes damage (`_hit_self`: 50 a unit).
- `bomb.py` TNT: radius x1.45, strength x2, not set off by punches. `Blast`: second sound after 0.25 s, debris sound after 0.4 s, 18 to 37 sparks, rocks in two sizes, 4 to 7 smoke tendrils.
- `spaz.py handlemessage` HitMessage: once he has no health left, a smoothed damage of 1000 or more shatters the body (a frozen one at 200).

## 9. The rest of a fight (2026-12-25, for 11.3)
- Shatter: a frozen spaz breaks when an impulse on a body passes a limit; `DoFlyPress` adds 25 to `fly_power_` a press, which fades and pushes along the torso's own up, so whoever lies flat sinks; a flying spaz is held in one plane until he is dead.
- `powerupbox.py`: 8 s between drops, a box starts to flash after 5.5 s and goes after 7 (ours lies there for 8); `POWERUP_WEAR_OFF_TIME` 20 s, warning 2 s before. `spaz.py`: the shield decays, the curse is 5 s.
- `bomb.py` `Blast`: scorch, light, distortion and a set of pieces for each kind. Epic mode: the same rules, half the clock. What we did with each: `docs/specs/2026-12-25-port-the-rest-design.md`.
