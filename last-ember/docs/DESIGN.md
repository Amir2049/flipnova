# The Last Ember (الجمرة الأخيرة) — design notes

An original Metroidvania vertical slice in plain JavaScript and Canvas 2D. Every lantern in the ruins has gone out. You are the last ember. Cross three zones, earn two movement abilities, defeat the Ash Warden and relight the Great Lantern.

Run it by opening `index.html` (it works from `file://` because there is no build step). Test it with `node tests/run.js`, which needs Playwright with Chromium, plus Python 3 and Pillow for the art checks. The test prints every check and writes `tests/report.json`.

## Engine contract (router: custom-engine path)

The engine is the project's own: classic `<script>` files sharing one global `G`, with no framework.

| Contract | Symbol / file | Working call site |
|---|---|---|
| Build and run | `index.html` loads `js/world.js → core.js → actors.js → render.js → game.js` | `tests/run.js` opens `file://…/index.html` |
| Lifecycle | `G.setRoom(r)` rebuilds props and enemies for the room and snaps the camera. `G.respawnAtBench()` handles death and loading | Room change inside `G.step` (`game.js`) |
| Time and input | Fixed 60 Hz `G.step()` driven by an accumulator, at most 5 steps per frame. Hit-stop is `G.fx.freeze`. Actions go through `G.input`. `latch()` makes a press visible for exactly one tick | `frame()` in `game.js`, `G.input.latch()` at the top of `G.step` |
| State and assets | Content is `G.ROOMS`, `GRAPH`, `BEATS` and `GAPS` in `world.js`. Runtime state is `G.st` (the save data), `G.P`, `G.en`, `G.pr`, `G.dr` and `G.props`. Characters and props are pixel-art frames from `art/sprites.json`, baked at load by `js/sprites.js` (`G.drawSpr`); effects are drawn in code (`G.R.art`) | `G.makeProps(room)`, `G.respawnRoomEnemies()` |
| Physics | Tile AABB with axis-separated moves: `pMoveX/pMoveY` for the player, `G.bodyMove` for everything else. One-way planks `=`, gates driven by flags | `G.playerStep()` in `actors.js` |
| Events / UI | `G.on/G.emit` bus. The HUD listens for `hp`, `ash`, `shards`, `room`, `bossintro` and `saved`. `G.ui` is the screen stack | `G.emit('hp')` in `G.hurtPlayer` |
| Audio | `G.audio` buses (master → music (base + combat) → duck, sfx, ui). `G.sfx.*` for effects, `G.music.*` for music | `G.sfx.hit()` in `G.damageEnemy` |
| Persistence | `G.save.write/load`: versioned, atomic (tmp → verify → bak → key), with migration | `G.persist()` at benches, abilities, purchases and levers |

## Critical path and room graph

```
start ─ hall ─ well ─┬─ shrine1 (wall)          benches: start, rest, ante
                     ├─ rest ── [dash] ── bridge ─ ante ─ throne ─[boss]─ lantern
                     └─[wall]─ roots ─ depths ⇣ shrine2 (arena → dash, lever → gate_rest) ─[gate_rest]─ rest
```

- The graph lives in `GRAPH` (`world.js`). `goalReachable()` searches over (room, held keys), as in the level-design skill's Pattern 3.
- Lock-and-key gates: the well shaft needs `wall`, the bridge chasm needs `dash`, the rest-to-shrine2 gate needs the `gate_rest` lever, and the throne exit needs the `boss` flag. The drop from depths into shrine2 is one-way, and the lever in shrine2 is the way out, so the drop is not a soft-lock.
- Secrets are backtrack rewards:
  - A vessel on the hall's high ledge (needs `wall`).
  - A cache behind the cracked roots wall (3 hits).
  - A vessel on a ledge in depths (needs `dash`).
  - A cache on top of a pillar in shrine1.

## Pacing beats

From `BEATS`, checked by `pacingProblems()`:

| Room | Beat | Intensity |
|---|---|---|
| start | teach | 0.1 |
| hall | teach | 0.35 |
| well | explore | 0.3 |
| shrine1 | rest | 0.1 |
| roots | combat | 0.5 |
| depths | combat | 0.7 |
| shrine2 | arena | 0.8 |
| rest | rest | 0.15 |
| bridge | gauntlet | 0.8 |
| ante | rest | 0.1 |
| throne | climax | 1.0 |
| lantern | resolution | 0 |

## Movement and combat numbers

All of these are in `G.C` (`actors.js`).

- **Jump.** Values come from `jump_tuner.py --height 3.5 --apex-time 0.36 --tile 16 --tick 60 --run-speed 7 --integrator half`:
  - RUN 112, ACC 1700, DEC 2300, air multiplier 0.65.
  - Rise gravity 864, fall gravity 1555, VJ 311, cut 0.5, apex hang 0.5 below 0.4·VJ.
  - Coyote time 6 ticks, jump buffer 7 ticks.
  - Measured in-engine: a held jump reaches 4.05 tiles (3.5 plus apex hang). A running jump covers 5.83 tiles. Jump plus dash covers 12.7 tiles.
- **Wall.** Slide 64, wall-jump 140 × 278, 8-tick lock. **Dash** (horizontal): 320 px/s for 12 ticks, a 24-tick cooldown, one use in the air, refilled on landing, on a wall or by a pogo.
- **Slash** (forward, up or down): 20-tick cooldown, active for 6 ticks.
  - A forward hit pushes the player back.
  - A down-slash pogos off enemies and spikes.
  - Hit-stop is 3 ticks, or 6 on a kill. Each hit adds +1 ash.
- **Focus.** Hold heal for 48 ticks while on the ground to turn 3 ash into 1 ember. Ash caps at 9. Taking damage gives 60 ticks of i-frames and knockback.
- **Spikes and pits.** They cost 1 ember and return you to the last safe ground, which is never next to spikes and never recorded during a boss fight.
- **Merchant.**
  - +1 max ember for 80 shards.
  - A sharper blade for 120 shards (×1.5 damage).

## Enemies (game-ai)

Perception runs at 10 Hz, offset by enemy id. Each enemy keeps a blackboard: distance, line of sight from a tile ray to the player's head and feet, and the last known position.

| Enemy | HP | Behaviour |
|---|---|---|
| Crawler | 2 | Patrols and turns at walls and ledges |
| Bat | 2 | Sleeps. Notices within 140 px after 0.35 s. Swoops at the last known position. Gives up past 210 px (hysteresis) and flies home |
| Husk knight | 5 | patrol → alert “!” 0.4 s → chase → windup 0.45 s → lunge → recover → search. A stuck guard jumps once, then gives up |
| Spitter | 3 | Swells for 0.6 s as a telegraph, then fires a ballistic glob at the last known position. The glob can be parried. 1.6 s cooldown |
| Ash Warden (boss) | 34 | See below |

The Ash Warden:
- Attacks: charge (to the wall), leap slam (sends shockwaves both ways), close cleave, and ash rain in phase 2 (≤50% HP; the floor is marked 0.8 s ahead).
- Phase 2 makes it 25% faster.
- 8 accumulated damage staggers it for 100 ticks.
- The fight opens with a title card, closes the arena gates and switches to the boss theme. Its death takes 2.5 s.

## Systems by skill

| Skill | What is in the game | Checked by |
|---|---|---|
| level-design | Room graph, gates, backtrack secrets, beats, measured reach versus gaps | reachability, soft-lock, pacing and gap checks, route bots |
| platformer | Tuned jump, coyote time, buffer, corner correction, wall-jump, dash with ledge nudge | jump measurement, shaft-climb bot, chasm bot, 3-tile vs 4.25-tile rise |
| game-feel | Tiered feedback, trauma² shake, max-not-stack hit-stop, flash toggle, squash and stretch, afterimages | hit-stop and trauma tests, combat tests |
| game-ai | FSMs, staggered perception, LOS, telegraphs, hysteresis, stuck guard, boss phases, anti-starvation move picks (every boss move shows up) | state-coverage tests |
| camera-systems | Look-ahead, vertical settle, room clamp, smoothing by `1-k^dt` | 30 Hz vs 144 Hz difference < 1.5 px |
| input-systems | Actions, two binds per action, rebinding with conflict swap, pause always bound, gamepad radial deadzone 0.25, touch | binding audit, rebind tests, real key event |
| audio-design | Buses, s² volume curve, pitch variation, ducking, base and combat layers, boss theme switched on bar lines | analyser peak/RMS, bar-line test |
| save-systems | Versioned JSON with checksum, atomic write, backup fallback, v1→v2 migration, refuses newer versions | six save tests |
| game-ui-ux | Screen stack, focus on open, D-pad/arrow navigation, settings, controls, map, shop, event-driven HUD, safe areas | focus/navigation tests, size sweep at 1280×720, 2560×1080 and a 1080×2340 phone |
| performance-optimization | Pooled particles (700), cached gradients, one light buffer with the vignette baked in, light sprite | boss-fight frame budget, pool cap |
| create-game-assets | Pixel art from a locked palette, approved hero seed first, then families, auto-outline, provenance and decisions in `asset-manifest.json` | `asset_report.py --require-alpha --max-colors 24`, player `--expect-size 18x25`, `build_preview_sheet.py` contact sheet, in-engine screenshots |

## Known limits

- This is a vertical slice: 12 rooms, about 15–25 minutes of play.
- The sprites are hand-placed pixel art at a small scale (41 frames). Animation is limited: 2–4 frames per action. Tiles and backgrounds are still procedural.
- The music is generative synthesis, not a composed score.
- No accessibility remapping exists beyond key rebinding and the shake and flash toggles.
