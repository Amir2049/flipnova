# THE ART OF MOTION: progress (version 3.3)
The owner's brief of 2026-12-27 ("THREADBREAK 3.1 | THE ART OF MOTION"; its version numbers are its own, the last one sent was 3.2). This file is plan, ledger and point to resume from.

## Baseline (3.2, commit 26c1669; processor graphics, no phone, no person, nobody can hear)
Entry `main.tscn`, Godot 4.6.1 `gl_compatibility`, rules at 120 steps a second in `sim/`. Four buttons and a stick; hold or tap for THREAD (`prefs.tap`).
Unit checks all green: puppets 24, king 45, train 27, words 18, two 74, parts 88, start 17, `run.sh` 0 FAIL, soak 8 runs 0 errors, frame rates 30 to 144 the same place to 0.1 m.
King I, script 0.2 s late, FAIR: ground 6/6, mix 6/6, air 6/6, thread 5/6; masher, camper, waiter, hopper 0/16; blind loops 65 / 48 / 29 % of 168. Something to hit 48 to 56 % of the time. Way: 6 of 6 arrive, 125 to 158 s. A frame 58.9 ms (median, for comparing only).
Buffers: jump 150 ms, thread 160, hit 120, dash 100, ledge 120 (160 on the way), ring just gone 80.

## Plan: small steps, each playable
| | what | hypothesis | state |
|---|---|---|---|
| M1 | the open wrist: caught, carried, thrown where the stick says; the same rule on a counterweight that moves | an attack becomes a way through | verified by rules (`tests/motion.gd` wrist, lost, king_wrist) |
| M2 | what a hit gives in the air (at most two dashes back), the hanging puppet as a relay, CYCLONE, four roles | hitting is moving | verified by rules (branch, chain, relay, shield, cyclone, lift) |
| M3 | one director for everybody who hurts: two tokens, and a way out that is checked | more goes on, and it stays fair | verified by rules (director) |
| M4 | BACKSTAGE between the iron gate and the silence, six blocks, each a place to start from; two blocks also on the old way; the king's hall moves | the ordinary way is as good as the king | verified by scripts at the buttons (stage, `tests/walk.gd`), not by people |
| M5 | bodies, effects, camera, sound, settings; everything measured | it reads and does not stutter | verified by scripts and pictures, see Results; a phone, the ear and people pending |

## How it works
- **The open wrist** (`way_out`, `W_*` in `sim/tune.gd`; one rule for the king and for carts). While his hand sweeps its wrist stands open. THREAD on it: he is carried on a short thread, the speed of the wrist is his once a sweep (the number of the sweep is kept, so nothing counts twice). The stick says where he goes when he lets go: over the hand, on, or down. When the wrist closes or stops he keeps the speed he may have and is free; nothing pulls him.
- **In the air**: neutral = as before; up = lifts one of the light ones; down = bounces off it; THREAD goes on. What is heavy does not fly, he does. A new target gives a dash back, two at most until he stands on something. Rings that stand still give it always.
- **CYCLONE**: on a taut thread, moving, HIT along the way he flies: the blade goes round the ring with him, one hit for each target and pass. Any other direction is the plain blow. Holding does not repeat it.
- **The director** (`sim/director.gd`): who wants to hurt asks. Light = 1, great = 2, together never more than 2. A token goes back at the end, when he is stunned, thrown, taken away or when it starts again. Who waits longest wins in the end. Nobody begins outside the picture, and nobody begins when the places that hurt would leave no place to be.
- **Backstage** (`sim/stage.gd`): counterweight, runner and one that hangs, sliding boards with the king's sweep, two ropes, shield and lift, the trapdoor that goes down while he claps and bites. **Under the first five blocks there is a floor: a missed catch costs height, never a life.** A runner, the shield and the king can still hurt there. The sixth has no way round: everybody goes down with it.
- **His hall**: when a rope is cut (and every 24 s after that) he pulls the scenery: the two middle plates go up to the rings for 9 s. It hurts nobody. The winch at the left lets them down, at once if struck during the warning.

## Where each thing is (integration)
| place | new there | tested how |
|---|---|---|
| roofs, x -380 to -343 | a counterweight over the wide gap beside the three rings | walk, high and low |
| roofs, x -326 to -298 | one that hangs in the gap, a relay below the two rings | walk, high and low |
| train, yard, wheels | nothing: they were full, and the owner likes the train as it is | walk |
| backstage, x 122 to 432 | all six blocks | walk, stage, pictures |
| the king's hall, x 482 to 554 | wrist, crown ring, thrown from his flat hand (from 3.0), pulled scenery, director | king, court, stage, pictures |
| the set-aside bull | the rules of the player are shared, nothing of its own; two of its six recorded scenes had to be found again | scenes, parts, two |

## Counter-routes against the king
floor blow: a step aside, then up on his hand (it throws him when it lifts) | sweep: over it, under it from the boards, HIT on the gold star, or the wrist | clap: down, or a ring above | needles: between them | bolts: HIT | head: under it, or the thread on the crown | bite: aside, then the crown.

## Rulings
- The brief asks for approval nowhere and for execution everywhere: no question to the owner, no agents (their rule), the last review is my own and therefore weaker than somebody else's.
- Rings that stand still go on giving the dash back: they are the way he moves, not a target. The cap of two counts what he hits and what belongs to an enemy.
- UNBOUND with two ends for the CYCLONE: left out (the brief calls it a support with a fallback). The plain CYCLONE is the fallback.
- "Curtain pull": the scenery is moved but never hurts. A third thing that hurts would have broken the two tokens.
- The brief's shorter waiting times for early presses were tried, see Results, and not taken.
- Aiming by dragging and moving the buttons are choices in SETTINGS, off at first: four buttons stay four.
- No fixed colours for the new marks: open brackets, closed ring, dotted way out are shapes first.

## Skills: which, when, and what came of it
"Invoked" = called through the Skill tool for this brief. "Held against" = called earlier in the same session, its text was at hand and applied again; not called a second time, and not claimed.

| skill | milestone | status | what it decided or found |
|---|---|---|---|
| superpowers:writing-plans, executing-plans | all | invoked | the table above, ledger and rulings in this file |
| superpowers:test-driven-development | M1 to M4 | held against | the part `leaves` was written first and failed (2 of 5) before the repair. Not everything went that way: the parts director, stage and replay were written after the rules |
| superpowers:systematic-debugging | all | held against | "0 % with closed eyes" was a test that stood in the wrong place, not a good king |
| code-review (low) | M5 | invoked | the king, drawing back his hand on the way, wiped out his small ones and the player's threads: repaired |
| design:user-research | M5 | invoked | the sheet A / B / C in `PLAYTESTING.md` |
| combat-design, gameplay-design-review | M1 to M3 | held against | warning, commitment, way out for every blow; a shield that is gone round, not hammered |
| platformer, level-design | M4 | held against | each new thing alone and cheap first, a rest (ropes) before the hardest; steps made wider when late hands got stuck |
| camera-systems | M4, M5 | held against | 6 m further back while he is a guest; look-ahead and still zone were there already and stayed |
| game-feel | M5 | held against | one stop for a group of hits, stops and zooms can be switched off |
| game-visuals, godot-3d-essentials, godot-shaders | M4 | held against | the back cloths were nearly black: lifted; nothing behind is brighter than thread and danger |
| blender-image-to-3d, stylized-character | M4 | held against | shield and cap for the two new roles, told apart by outline |
| audio-design | M5 | held against | no new recording; the pulley is heard before the hands close; loudness measured |
| game-ui-ux, design:ux-copy, accessibility-review | M5 | held against | hints under 40 letters (one was covered by the arrow button), settings each by itself, shapes before colours |
| performance-optimization | M5 | held against | frame times below |
| godot-gdscript-headless-testing, verification-before-completion | all | held against | every number below comes from a run after the last change of a rule, or says so |
| game-detail-bar (action, platformer) | M5 | held against | the hall button led to the wrong place after the way grew: repaired |

Looked through and left alone: office, finance, marketing, people and data skills; Figma, Canva, Adobe, Flutter, Unity, Unreal, web and widget skills; promo, trailer and advert skills; `game-asset-pipeline` (pictures from a model are not allowed here); `clay-asset-pipeline`, `mizan-testing` (the other game). No plugin was installed.


## Results (2026-12-27; scripts at the buttons, not people; pictures drawn by the processor, no graphics card; nothing was heard)
**Rules**: motion 117, king 45, puppets 24, train 27, two 74, parts 88, words 19, first start 18, thumbs 18, recorded scenes 6 of 6, way 2 of 2, `run.sh` 0 FAIL, soak 8 runs of 30 s without a script error.
**The way, every press up to 0.2 s late**: everybody arrived. The whole way: high 3 of 3 in 173 to 193 s, low 3 of 3 in 202 to 232 s (3.2, without backstage: 144 to 152 s). From the roofs, last version: high 134 and 202 s, low 174 s twice. Backstage alone: high 56 to 65 s with 0.12 s late, low 77 to 85 s with 0.2 s late. **The brief asks 75 to 100 s: the low way is in, the high way is shorter.** Longest without a jump, thread or dash: 24 to 34 s, on the low way down (blows are not counted).
**King I, FAIR, 0.2 s late, last version**: air, ground, mix, thread 6 of 6 each, 41 to 65 s. Six fights a style are few: an earlier set gave thread and air 5 of 6. Masher, camper, waiter, hopper 0 of 16. King II 17 of 20, King III 13 of 20. FIERCE 19 of 42 against 23 of 42 in 3.2: no clear difference.
**Closed eyes (blind loops) still win too often**: 71 / 45 / 30 % of 168 against king I / II / III (3.2: 65 / 48 / 29). Known since 3.0, not solved here.
**The same at every drawing speed**: 30 s of the way, 18 events, the same place to the last digit at 30, 60, 120 and uneven. A whole fight: identical from 90 to 144, 0.3 m of height apart at 30.
**Early presses, tried**: the brief's 95 / 110 / 110 / 65 / 90 ms against ours (120 / 160 / 150 / 80 / 120 to 160): same wins in the court (8 of 8 in each style), no gain on the way. Ours stay: they forgive more.
**Short stops**: kept at 2 pictures for a light blow, 4 to 5 for a heavy one, 8 for something that breaks; a group is one stop, they do not add up, SETTINGS switches them off. No person has compared them.
**Loudness backstage**: -20.5 LUFS, peak -4.5 dBFS. A little under the aim of -18.

### Time of a frame (1280x720, LOW, processor graphics: only for comparing)
| | median | p95 | p99 | worst |
|---|---|---|---|---|
| king, 3.2 | 58.9 | | | |
| king, 3.3 | 56.7 | 65.8 | 70.0 | 71.3 |
| backstage, stored programs of the graphics switched off, before the repair | 34.4 | 51.6 | 157.3 | 932.9 |
| the same after it | 29.6 | 43.5 | 118.1 | 372.6 |

One picture of 399 ms had looked like chance. With the stored graphics programs switched off, as on a new phone, it came back every time: the king stopped the game for 0.8 to 0.9 s when he first showed himself, the first small puppet for 0.5 s. `_all_out()` in `main.gd` now shows everybody once behind the curtain, lit by a blow. **Not all of it is gone**: 0.37 s for the king and 0.34 s for the first puppet are left here. The price is a longer curtain before the first start (three places more, about 1.7 s here).

### Pictures looked at
`docs/captures/before_after_33.jpg`: left 3.2, right 3.3, the same start, 4 and 20 s after it. `phone_33.jpg`: 844x390 with the thumbs' buttons: the king in 3.2, his wrist in 3.3, and the same with stops, zooms, streaks, shaking and sound off: ring, way out and hint still say it. `backstage_33.jpg`: five of the six blocks at 1280x720 (the ropes, block 4, only at 960x540 and 844x390). Not looked at close up: CYCLONE, the lift, the counterweight on the roofs.

### Changed files
`git diff --stat 26c1669 -- threadbreak`. New: `sim/stage.gd`, `sim/director.gd`, `view/stage.gd`, `view/wrist.gd`, `view/ghosts.gd`, `tests/motion.gd`, `tests/thumbs.gd`.

### Assumed, not tested
A real phone (speed, heat, thumbs), how it sounds, whether the wrist is understood without help, whether it is fun. The code was reviewed by its author only.

## Resume here
Everything of M1 to M5 is built and in the packages 3.3 (17). Next unverified step: somebody who has never played it, with the sheet A / B / C in `PLAYTESTING.md`, on a phone. After that: the blind loops, the rest of the first stop.
