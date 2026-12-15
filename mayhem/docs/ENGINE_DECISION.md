# Engine decision record

**Decision:** a browser game built on Three.js (MIT), Rapier 3D (Apache-2.0) and Vite (MIT). It ships as static files: PC browsers first, with an Android path via a PWA or WebView wrapper.

## Ballistica (BombSquad's engine) was studied first
See `research/ballistica-study.md` for the full study.
- Its **code** is MIT, so the gameplay *numbers and algorithms* were ported: gravity 20, 3 s fuse, blast falloff, run gear-up, punch power from speed, knock-out ragdolls, carry and throw.
- We could not build it into a game of our own:
  - Builds link the closed-source `libballisticaplus.a`.
  - It requires a C++23 toolchain and Python 3.14.
  - **All of its art and audio is proprietary.** Using the engine would have meant rebuilding the whole content pipeline anyway.
  - Its renderer is a fixed-function style pipeline, which limits the custom clay shading this project depends on: triplanar fingerprints, SSS terminator, AO, tilt-shift grade.

## Why Three.js + Rapier
- **Full shader control** for the clay look: `onBeforeCompile` on the physical material, plus a custom post chain (GTAO, ACES, miniature blur, grade, grain).
- **Rapier**: deterministic fixed-step rigid bodies, joints for ragdolls and carrying, collision groups, convex hulls, revolute joints for the seesaw. Simulation cost measured in a real 4-bot match: ~0.4–0.5 ms per frame on average.
- **glTF** comes straight from the scripted Blender pipeline, with skins, morph targets and vertex colours.
- **Testability:** the game runs headless in Chromium, which is what makes MIZAN possible (deterministic stepping, screenshots, video with real audio).
- **Distribution:** static files with no installer. A gamepad and two keyboard layouts give local multiplayer on one PC, and there are touch controls for later Android work.

## Known trade-offs
- WebGL2 limits shadow quality and post effects compared with a native engine. The quality setting drops GTAO and lowers the pixel ratio on weak hardware.
- This build machine has no GPU. Render timings from headless SwiftShader are CPU-only and can't be used as performance claims, so GPU frame-time still has to be measured on real hardware.

## Update: ported code
`src/game/ai.js` is now a line-by-line JavaScript port of Ballistica's `SpazBot.update_ai()`, which is MIT-licensed. It brings across Ballistica's decision cadence, its wait/charge/flee/throw modes, target leading, and its "don't follow targets off cliffs" rule. The MIT notice is kept in `third_party/BALLISTICA_LICENSE.txt`, and the game credits it on the How to play screen. Measured with `npm run mizan:bots` over about 85 s of 4-bot play:
- random jumps fell from 207/min to 38/min
- bots falling off on their own fell from 1.4/min to 0
- knock-offs by opponents rose from 5.6/min to 12.8/min

## Update: camera, bomb types and power-ups ported

| Ballistica source (MIT) | Ported to | What |
|---|---|---|
| `base/graphics/support/game_camera.cc` (follow mode) | `src/game/camera.js` | Nearly fixed camera body that pans slowly; aims at, and sets FOV to, the angular extent of each fighter's area-of-interest sphere; per-ms springs and FOV widen/narrow rates; damped-spring shake. |
| `bascenev1lib/actor/bomb.py` | `src/game/powerups.js`, `src/game/items.js` | Bomb types normal / ice / sticky / impact / land mine with their radius and magnitude multipliers, impact arming (0.2 s), land-mine arming (1.25 s after release), sticky (sticks to fighters or ground), ice freeze 5 s. |
| `bascenev1lib/actor/spaz.py` | `src/game/fighter.js`, `src/game/powerups.js` | 20 s wear-off, triple bombs, boxing gloves, land mines first (max 3), shield 650 hp with 500 spillover, health also lifts a curse, curse 5 s or on touching another fighter, frozen fighters shatter when finished off. |
| `bascenev1/_powerup.py` | `src/game/powerups.js` | Default power-up weights; drop every 8 s. |

The camera port is covered by `tests/camera.test.mjs`; each mechanic has a MIZAN scenario
(`ice_freezes`, `sticky_sticks`, `impact_on_contact`, `land_mine_trigger`, `shield_absorbs`,
`curse_explodes`, `powerup_dist`). All models for the new bombs and boxes are our own Blender clay.

## Update: jump and throw ported

| Ballistica source (MIT) | Ported to | What |
|---|---|---|
| `scene_v1/node/spaz_physics_tuning.h`, `SpazNode::SetJumpPressed` | `src/game/fighter.js` (`TUNE.jumpV`, `coyote`, `jumpBuffer`, `accelAir`) | Jump strength from their leg-spring numbers via `tools/port/sim_jump.py` (take-off 4.1-4.7 m/s, rise 0.60-0.72 m; in game we measure 0.64 m). A press only counts within the 7-step (56 ms) leg push, no variable height, 250 ms cooldown, almost no air control. |
| `SpazNode::Throw`, throw force window, `SetPunch/Pickup/BombPressed` | `Fighter.throwHeld` | Aim from the stick locked at the press; power 0.8*(0.6+0.4*stick), reduced within 0.5 s of a pick-up; force (50, 80, 50) along the stick or (0, 60, 60) forward when idle; 7 x 8 ms on each item's Ballistica mass, on top of the carrier's velocity; 25 % kick-back; backward "pro trick". Punch, grab and bomb all throw what you hold; bomb is press to pull out, press again to throw. |

Measured in the real game (MIZAN scenarios): a standing bomb throw lands 1.3 m ahead and a running one 7.3 m ahead.
Bot stats over 90 s (4 bots, seed 3) after the change: jumps 36/min, bombs 15.6/min, self-falls 1.4/min.

## Update: running, grabbing and funny animation

| Ballistica source (MIT) | Ported to | What |
|---|---|---|
| `SpazNode` run/gear-up and `kSpazPhysicsTuningBgLimbs` | `Fighter.update` locomotion, `TUNE.walkSpeed` and related | Roller-ball run: target speed = 0.3 m × (7.68 × walk scale + gear × run gas × 15). Gear = smoothed speed / 7 (0.985 up, 0.94 down per 8 ms). Run gas eases in (0.95 per step) and drops while carrying or airborne. Uphill 0.2 slower, downhill 0.1 faster. Motor 36 m/s² plus an idle brake. You start at a walk (about 2.3 m/s) and build up to about 6.45 m/s. |
| `SpazNode` pickup and `pickup_joint` | `Fighter._tryGrab`, `hold`, `_stepKO` | The grab lands 64 ms after the press and has a 352 ms cooldown. What you hold hangs on a spring joint (stiffness 180, damping 10 for 1.392 kg, scaled to our masses), so it bobs and wobbles. A held wrestler is floppy, struggles, and can punch the carrier to escape (in Ballistica any damage makes the carrier drop what it holds). Carrying forces a walk. |

Our own additions (not in Ballistica): a comedy animation layer in `src/game/animator.js`:
- arms pinwheel at full sprint;
- a skid when you reverse at speed (leaning back, arms flailing, dust);
- knees shake and the face strains while lifting a wrestler;
- a star jump for El Relámpago and a cannonball tuck for Titan;
- lunging arms on a grab and a stumble on a miss;
- idle taunts after 2.5 s (Titan bounces his pecs, El Relámpago waves you over).

`node mizan/poses.mjs` stages each of these in the real game and saves close-up crops to `out/poses/`.

The throw now inherits the carrier's velocity smoothed over 0.12 s. Without that, the spring of a struggling victim could jerk the carrier on the throw frame and cancel the throw.

An old render bug was fixed along the way. The animator reset the hips bone every frame, including while the ragdoll owned it. Knocked-out wrestlers were therefore drawn where they fell, while their bodies flew elsewhere.

Measured with the MIZAN scenarios (28/28 pass):
- speed every 0.25 s from a standstill: 2.56, 3.08, 3.50 … 5.01 m/s after 2.75 s (top 6.06 for Titan);
- the walk button holds it at 2.16;
- carrying: 1.5 m/s;
- a held victim stays 0.7–1.8 m above the carrier's centre;
- punching out works and costs the carrier 40 HP.

Bots over 90 s (seed 3): jumps 31.5/min, punches 30.8 (27.2 hits), self-falls 0.7/min, knocked off 9.3/min.
