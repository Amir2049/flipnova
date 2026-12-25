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

## Update: walk cycle, arm targets and the punch

| Ballistica source (MIT) | Ported to | What |
|---|---|---|
| `spaz_pose.cc` "Update legs" | `Animator.limbs` (feet) | Each foot follows a circle around the body: lift 0.14 × sin, stride 0.22 × cos (×1.4 / ×1.3 when running). Feet sit 0.8 × the hip width apart. The circle's phase follows the ball's spin: 0.021 × (speed/0.3 − 0.1) per 8 ms step, ×0.8 when running. Solved with two-bone IK (`src/game/limbIK.js`). The footstep sounds land on the same phase's foot plants, but that circle turns 10+ plants a second, so a plant is only voiced once a running cadence has passed (at most about 3.5 steps a second per wrestler; `npm run mizan:footsteps` measures it). |
| `spaz_pose.cc` "Arms" | `Animator.limbs` (hands) | Each hand is pulled toward a target point in the torso frame by a spring (gain = 0.16 × stiffness/100 per 8 ms, damping 0.3). Targets: hands on the carried object; the other hand pulled back while punching; a forward toss gesture for 100 ms after a throw; a reach-and-swipe for 160 ms after grab; waving arms when cursed; arms up when celebrating; a gentle sway when walking and a strong one when running (arm_swing 0.6). When standing still the arms hang (our guard pose). |
| `spaz_pose.cc` synthetic fist, `spaz_node.cc` punch | `Fighter._bsStep`, `_punchRegion`, `src/game/punch.js` | 400 ms cooldown (300 with gloves). The punch lasts 35 steps. The fist pulls back for 88 ms, then extends 0.53 from the shoulder, lifted 0.09 and pulled 0.025 inward. The punch region is a sphere of r 0.25, 0.1 below the fist, live from 80 ms. Power is a sine bump from 0.7 to 1.0 over the first 200 ms. Left or right is picked by your spin. You can turn mid-punch. |
| `spaz.py` PunchHitMessage, `RigidBody::ApplyImpulse` | `punchHit()` | magnitude = power × 1.2 × (0.2 + spin momentum) × 1.2 × 110, plus running momentum × power × 1.2 × 40. Damage = 0.22 × 5 × that. The push is along the fist's motion, with y doubled and ×1.8, for one 8 ms step. The knockout lasts min(26, dmg×0.02 − 24) × 40 ms. The puncher gets a −400 kick-back on the first hit. Gloves give power scale 1.7. Spin and running momentum build per step exactly as in `spaz_node.cc`. |

`spaz_rig.h` is missing from our copy of the source. So the rig distances were mapped as follows:
- the fitted full reach (0.53) is set equal to our arm length (+10 % for the fist);
- the Ballistica shoulder is assumed to be at (±0.2, 0.2, 0) in the torso frame;
- the legs are scaled so that 0.4 equals our hip-to-ankle height.

The feet are measured from the ground, not pushed below it, because our hips can crouch.

Measured in the real game (MIZAN):
- The punch region becomes active at 128 ms.
- The drawn hand stays within 6–9 mm of the punch region the whole time. The hand you see is where the hit lands.
- Damage: a standing punch does 41 HP. A running punch does 293 HP and knocks out.
- Hand steadiness, left hand in the body frame while running, measured with the same test on the old and new code:

  | | Old FK arms | New |
  |---|---|---|
  | Max movement per frame | 0.195 m | 0.038 m |
  | rms change of motion | 0.085 | 0.013 |

Bots over 90 s (seed 3): punches 62/min, knocked off 8.8/min, self-falls 0.7/min. 31/31 scenarios pass.

## Update: bots grab each other and throw each other into the void

I checked Ballistica's bot code (`spazbot.py`): its bots never pick up a player to throw them. They only pick things up to drop them, or to carry a flag. Grabbing and throwing players is something human players do, with the pickup/throw mechanics already ported (64 ms grab, spring hold, Ballistica throw force, a weak throw within 0.5 s of the pickup). So the bot behaviour below is our own, built on those ported mechanics:

- A dazed opponent within 1.4 m gets grabbed. A standing one within 1.05 m gets grabbed 22 % of the time; they can punch free.
- The carrier heads for the nearest drop that has nothing to land on for 3 m beyond the edge (no bridges or islets). It searches 24 directions.
- It stands at the edge until the hold is 0.5 s old, so the throw has full power, then throws outward. Before this fix, the edge-avoidance steering turned the stick back inland just before the throw, and bots threw at 2 m from the edge, often right after the pickup.
- A grabbed bot waits 0.5–1.4 s before punching free; it used to escape instantly.

Measured with `node mizan/duel_scan.mjs --seeds 1-6 --seconds 60` (1v1, Titan vs El Relámpago):

| | Before | After |
|---|---|---|
| Wrestler throws that end in the void | 3 of 22 | 10 of 25 |

**Fists-only rule** (`?fists=1`, `settings.fistsOnly`): no bombs and no power-ups. With bombs available, two Ballistica-ported bots mostly lob bombs at each other from a distance. Without them, the same AI charges, punches and flees, and grabs and throws.

Scan over 6 seeds × 45 s (`--fists 1`):
- 14 thrown into the void;
- every fall in those matches was a throw.

Video `media/gameplay_v5_duel_fists.mp4` (seed 2, recorded with `--fists 1`): 7 punches land, 6 grabs, 5 throws. El Relámpago throws Titan into the void at 8.9 s, and El Relámpago is knocked out by punches at 22.7 s.

## Update: turning ported from Ballistica (`src/game/spazTurn.js`)

Problem: wrestlers looked like they were spinning on the spot. Two causes, both measured with
`mizan/spin_scan.mjs` and a probe that tags each second the bot turns more than a full circle.

**1. Our turning was not Ballistica's.** We turned the body toward the raw stick at a fixed 13 rad/s.
Ballistica (`spaz_node.cc`) does three things instead, now ported step by step at 8 ms steps:
- **Stick filtering ("normalized values").**
  - The stick is clamped to the circle.
  - While the run button is held: the part pointing more than 90° back is stripped (× run_gas), the length is pushed toward 1, and the direction is blended at 0.975 × (0.9 + 0.1·run_gas), less below 2 m/s.
  - The roller motor and the facing both use this filtered direction, never the raw stick.
- **Stand body + soft fixed joint.**
  - The torso follows the stand body with stiffness 270 / damping 3.5 × balance × 0.6 (0.9 when holding something), reduced with a short stick.
  - With the stick let go, the stand body keeps the torso's own heading (refreshed only after it moves more than 0.05).
  - The head (neck 13 / 0.8) and the pelvis (1.5 / 0.06) lag behind on their own joints. The animator shows that lag.
  - The joints are solved as ODE soft constraints (`CalcERPCFM`) with projected Gauss-Seidel on the yaw axis.
  - Inertias come from the mass shapes.
  - The angular speed cap is 20 rad/s.
- **Balance**, and the punch direction updated from the same filtered stick.

This is a three-body yaw model of those joints. It is not ODE's whole ragdoll.

**2. Our own edge avoidance swapped directions every frame.** It re-tested the slide directions on every physics step, so near the edge the stick flipped between them. The correction is now kept until the next decision. Before this fix, most full-circle seconds came from it (16 of 20 and 18 of 24 in two seeds); after it, none did.

**Carrying.** A standing Ballistica throw sends a wrestler only about 0.7 m. Our carry rule now walks to about 0.5 m from the drop and throws while still moving out.

**Results: 1v1 fists-only bots, 6 seeds × 45 s.**

| Version | Wrestler throws ending in the void | All falls |
|---|---|---|
| Before this update | 14 of 55 | |
| Turning ported, old carry rule | 13 of 75 | |
| New carry rule | 17 of 27 | 20 |

**Checks:** 28/28 unit tests, 31/31 MIZAN scenarios.

## Update: the spaz body on ODE (`?ode=1`)

The turning port above is a model of Ballistica's joints. This step uses the real thing: Ballistica's own copy of ODE, compiled to WebAssembly, with the spaz body built in it exactly as `spaz_node.cc` builds it.

**What is in `public/ode/ode.wasm`:**
- **ODE**, Ballistica's copy, unmodified (BSD option of ODE's licence), plus Ballistica's `JointFixedEF` (MIT). Native and wasm builds give bit-identical results on a self-test (`tests/odeWasm.test.mjs`).
- **`third_party/ode/glue/spaz_core.cpp`**, copied from Ballistica (MIT):
  - the bodies, masses, joints and motors of the `SpazNode` constructor (bg-limbs mode: head, torso, pelvis, roller ball, stand body);
  - the physics parts of `SpazNode::Step()`: stick filtering, run gas, balance, knockout, stand-body tilt and turning, roller motor, brakes, ball size, jump push;
  - `PreFilterCollision`, `CollideCallback`, and the contact set-up of `Dynamics::ProcessCollision_`.
  - Departures are marked `DEPARTURE` in the file. Footing is counted from this step's contacts instead of connect/disconnect messages.

**In the game** (`?ode=1`; the default is still Rapier):
- The arena is rebuilt as ODE geoms from `arenaLayout.json` (`src/game/odeArena.js`). The land pieces and ring are triangle meshes.
- `fighter.js` drives the ODE spaz with the stick. A proxy keeps the Rapier-style calls the rest of the game uses. A kinematic Rapier capsule follows the spaz so props, bombs, rays and ragdolls still meet it.
- The puppet is drawn leaning with the ODE torso.

**Bugs found on the way:**
- **Wall kick pulled into walls.** Ballistica collides terrain in its own `TerrainCollider`, always as (body, terrain), so contact normals point out of the wall. Our pairs came in either order, so the wall kick (100) pulled the roller into a ring post harder than the motor (15) could push. Fixed by ordering pairs like Ballistica.
- **Ragdolls launched.** A knocked-out fighter's capsule was moved away with a kinematic sweep, which flung its own ragdoll. Fixed by disabling the capsule with the spaz and teleporting on large moves.
- **Mushroom overhang.** The roller ball could wedge under the mushroom's cap (a downward normal counts as floor there). The ODE mushroom is now one solid drum.

**Numbers measured (spaz on a flat plane, `tests/odeSpaz.test.mjs`):**

| Measure | Value |
|---|---|
| Standing heights | roller ball 0.30, torso 0.48, head 0.88–0.91 |
| Walk | 2.30 m/s |
| Run | 5.6 m/s after 2 s, still rising slowly |
| Jump | centre-of-mass rise 0.45 m |
| Body mass | 1.472 kg from the code's mass shapes (the tuning comment says 1.392) |

- The 1-D spring estimate in `tools/port/sim_jump.py` said 0.60–0.72 m for the jump. It treated the upper body as one rigid mass; in ODE the head and pelvis hang on soft joints.
- After a 2.6 m drop the body rebounds about 0.5 m on the roller spring.
- These are numbers from our port. We have not run the real BombSquad to compare them.

**Results:**
- Bots, 1v1 fists-only, 4 seeds × 45 s on ODE: 7 wrestler throws into the void, 15 falls in all.
- MIZAN scenarios: 31/31 on ODE and 31/31 on Rapier.
- Two scenarios were changed:
  - `jump_height` expects 0.45 m on ODE.
  - `jump_late_press` moved off the ring apron. It now compares against the same drop with no press, because the ODE landing bounces.

**Carrying, throwing and knock-outs on ODE (follow-up).**

Carried wrestlers used to spin because our hold was a linear spring only. Nothing held the rotation, so the victim swung freely around the anchor. The hold is now Ballistica's own, ported from `SetHoldNode`, `Throw` and `DropHeldObject`:
- **The joint:** an ODE fixed joint in spring mode from the holder's torso. Linear 180 / 10, angular 4 / 0.3, anchor 1.08 up and 0.05 back. Its rest rotation is the holder's, so the held body turns with the carrier.
- **The pickup:** the picked-up spaz loses all balance but stays awake (`spaz.py` → `picked_up`).
- **The throw:** power comes from the smoothed stick. Force goes onto the held body for 50 ms after the drop, with kick-back on the thrower and the pro trick.
- **Knock-out:** the `knockout` node message, `min(40, max(k, amt·0.07))`, on the same ODE body. It goes limp, and gets up by itself when the count runs out.
- **Frozen:** locks and stiffens the pelvis joint (`ApplyRestPose`). Balance is zero, so the statue topples, as the comment in `spaz_node.cc` says.

**Spin while carried**, measured in the real game (4 bot matches × 45 s):

| Measure | Value |
|---|---|
| Mean yaw rate of the held wrestler | 3.4–6.4 rad/s |
| Mean yaw rate of the carrier | about 2.1 rad/s |
| Seconds containing a full turn | 0–1 per match |

The remaining turning has three causes, all from the original's rules:
- one half-turn at pickup when the two faced each other;
- following the carrier's turns, with overshoot from the soft angular spring;
- a held wrestler whose feet touch a ring post gets footing back, so their own stand joint turns them toward their stick.

**Our rule, kept:** a wrestler held awake who punches hurts the holder, and the holder drops them. In the original, any damage makes a spaz drop what it holds; here the held punch itself does not reach the holder.

**Results on ODE:**
- Bots, 4 seeds × 45 s: 15 wrestler throws, 11 of them into the void.
- MIZAN scenarios: 31/31.

### Crates and barrels on ODE (`prop_node.cc`)

With `?ode=1`, crates and barrels are ODE bodies stepped with the spaz (`third_party/ode/glue/spaz_core.cpp`, `bsProp*`):
- **Ported literally:**
  - `PropNode::Step`: angular speed clamped to 20 rad/s, linear speed to `max_speed_` 20 m/s, and a rotational damping torque of −0.02 × mass × angular velocity.
  - `RigidBody::SetDimensions` mass, as density 5 × multiplier over the shape.
  - The TNT crate's materials from `bomb.py`: friction 0.3, and the footing material, so you can stand on a crate.
  - `SpazNode::SetHoldNode` with the prop pickup locations from `PropNode::GetRigidBodyPickupLocations`: object (0, −0.17, 0), character (0, −0.27, 0). It is the same spring joint as for a held wrestler.
  - `Throw` uses the same 50 ms force as for wrestlers.
- **Mass:** our crate mesh is 0.84 m, and Ballistica's TNT crate is 0.7 m and 1.2 kg. The ODE crate keeps the mesh's size and the TNT crate's 1.2 kg. On a flat plane, the TNT-size crate (0.7 m, 1.2 kg) lands 1.7–1.8 m in front of the thrower. The 0.84 m box at the same density (2.07 kg) lands only 0.5–0.8 m away. The 0.84 m box at 1.2 kg lands 1.1–2.1 m away (Node probe).
- **Barrel (DEPARTURE):** Ballistica has no barrel, and this ODE build has no cylinder-cylinder collider, so a cylinder barrel would pass through the mushroom drums and other barrels. The barrel collides as an octagonal prism: a box plus the same box turned 45° inside a geom transform, the way `RigidBody` builds its composite cylinder. It has a cylinder's mass, also 1.2 kg.
- **Rapier side:** a kinematic Rapier copy follows each ODE prop, so Rapier bombs and power-up boxes bump into it. That contact is one-way (DEPARTURE): the ODE prop does not feel a Rapier bomb. Explosions, punches and bouncers act through `applyImpulse`/`setLinvel` on a proxy body (`OdePropBody` in `items.js`). Removing a prop drops it from the hand that held it.

**Measured:**
- `npm test`: 33/33, including two new ODE prop tests (rest height, carry height, throw distance, barrel roll, removal while held).
- **MIZAN scenarios** (three new ones: `crate_carry_throw`, `barrel_punch_roll`, `crate_footing`):
  - ODE: 34/34.
  - Rapier: 33/34. In `crate_footing`, a wrestler dropped onto a Rapier crate pushes it into the floor (crate centre y −0.14). That is an existing Rapier problem; ODE holds the wrestler on top (centre y 1.47, grounded).
- **ODE scenario figures:**
  - carried crate 0.69–0.84 above the carrier's centre;
  - thrown 3.36 m along the stick after a short walk;
  - a running punch knocks a barrel 2.18 m, against 0.54 m for the same run without the punch.
- **Duel scan on ODE** (4 seeds × 45 s, bombs allowed):
  - 3 crate carries and 3 crate throws by bots;
  - 4 crates or barrels shattered by blasts;
  - no crate or barrel sank into the floor, and no NaN values;
  - top prop speed 20.1 m/s, the max-speed cap, reached by props falling into the void.

**Not done yet:**
- Seesaws are Rapier bodies, so they do not carry the ODE spaz. Bombs and power-up boxes are Rapier bodies too, so ODE props do not feel them.
- Impact and jolt damage: ported since (falls `bsSpazImpact` in 11.2, ice that shatters in 11.3), except the jolts of props.
- Titan still has Ballistica's default 0.15 torso ball; Ballistica's heavier styles use 0.2–0.25.
- A mushroom can now only be bounced on by falling onto it: a 0.45 m hop does not reach its 0.78 m top.

## Limp limbs on ODE fighters (held or knocked out)
- **Ballistica's split:** `spaz_node.cc` runs "bg limbs": head, torso, pelvis and roller are simulated in the main simulation, while the arms and legs live on a separate display-only rig that hangs off them.
- **Our version:** when an ODE fighter goes limp (knocked out, or held by anyone), `Ragdoll.pinCore()` builds the Rapier ragdoll from the current pose.
  - Its hips, spine and head become kinematic bodies that follow the ODE pelvis, torso and head every frame.
  - The arms and legs are left free on spherical joints, and they touch only the arena.
  - When the fighter is standing again, the ragdoll is removed and the animator takes the limbs back.
- **Checks:**
  - `carry_limp`: the hand swings about 1.05 m relative to the chest while the fighter is carried.
  - `carry_limp_recover`: the ragdoll is gone and the fighter is standing 4 s after the drop.
- **Default:** the playable build now starts on ODE. Use `#rapier` or `?ode=0` for the Rapier path. MIZAN runs stay on Rapier unless `--ode 1` is passed.
