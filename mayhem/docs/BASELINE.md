# Baseline before the gameplay-evolution work

The recoverable baseline is commit `9bb0a83` ("Gran Arena: bigger island, ring ropes…"), tagged locally as `baseline-pre-clayshaping`. Every number below was produced by the real game at that commit, in headless Chromium.

## What the game is at the baseline
- **Content:** 2 wrestlers (El Relámpago, Titan), 1 arena (Gran Arena: island, two islets, a roped ring), up to 4 local players plus bots.
- **Engines:** ODE (Ballistica's spaz, compiled to wasm) by default; Rapier as a fallback.
- **Moves:** punch, grab and throw, 5 bomb types, 9 power-ups, mushrooms, seesaws, ropes.
- **Input:** keyboards, gamepads and touch.

## Measurements
| Check | Result |
|---|---|
| `npm test` | 33/33 |
| MIZAN scenarios, ODE | 42/42 |
| MIZAN scenarios, Rapier | 41/42 (`crate_footing`, a known older failure) |
| `npm run mizan:smoke` (Rapier, 4 bots, 600 frames) | simMs avg 1.02, p95 1.8; no console errors. renderMs is SwiftShader (CPU) and says nothing about GPUs. |

`mizan:bots`, 4 bots for about 114 s of sim:

| Per minute | ODE | Rapier |
|---|---|---|
| jumps | 33.8 | 31.1 |
| punch swings (hits) | 21.7 (25.4) | 23.2 (26.9) |
| self-falls | 0.5 | 1.6 |
| knocked off by others | 8.5 | 7.9 |
| explosions | 33.3 | 30.0 |
| rope bounces | 4.2 | 21.6 |

**Screenshots:** `out/gran/gran_00060.png` and `gran_01500.png`, from `mizan/shot.mjs`. `out/` is git-ignored, so re-create them with the same command.

## Weaknesses found
- The core verbs (punch, grab, throw, bomb) are BombSquad's. The game's identity is mostly the look, the ring and the ropes.
- There are no player-made changes to the arena, and nothing evolves during a match.
- A single dominant loop: grab someone, carry them to the edge, throw.
- Local multiplayer only. There is **no network code**, so "multiplayer synchronization" requirements currently mean *deterministic, seed-replayable sim*.
