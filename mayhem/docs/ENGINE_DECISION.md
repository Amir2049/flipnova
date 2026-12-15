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
