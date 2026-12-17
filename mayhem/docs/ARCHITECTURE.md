# Architecture (as of the clay-shaping phase)

## Stack
- Three.js renders the game.
- Physics runs on one of two engines:
  - Ballistica's ODE spaz, compiled to wasm (`public/ode/`, wrapped by `src/game/odeSpaz.js`). This is the default.
  - Rapier3d as the fallback (`world.js`). Both are behind one fighter API.
- Vite builds it. Assets come from scripted Blender 5.3, and sound effects from the ffmpeg recipes. It is a single-page browser game.

## Frame and sim
`game.js` runs `frame()`, which steps the sim at a fixed 1/60 s (`simStep`). Each step runs in this order:
1. Input is read (`core/input.js` for devices, `ai.js` for bots).
2. **Effects bend the input** (`effects.js`).
3. `fighter.step` runs.
4. `items.step` runs.
5. Arena systems run: mushrooms (`_bouncers`), ring ropes (`ropes.js`) and **clay beds (`clayBeds.js`)**.
6. Physics steps (ODE `_odeStep`, then Rapier `phys.step`).
7. Match flow updates.

Timers use `game.later()` (sim time), never `setTimeout`. Every gameplay fact is written to `game.log(type, data)`. MIZAN tests and bot stats read those events.

## Modules
| Area | Files |
|---|---|
| Arena data | `arenaLayout.json` is the single source of truth, read by Blender, both colliders, AI, ropes and clay beds |
| Fighter | `fighter.js` (state machine: normal / ko / dead, punch, grab, throw), `spazTurn.js`, `animator.js`, `ragdoll.js`, `limbIK.js`, `clayDamage.js` (dents) |
| Effects | `effects.js`: an `EffectSet` per fighter, with tags, durations, per-channel modifiers and opt-in repeat resistance |
| Arena systems | `arena.js`, `ropes.js`, `clayBeds.js`, seesaws and mushrooms in `arena.js`/`game.js` |
| Items | `items.js` (crates, barrels, bombs, power-up boxes), `powerups.js` (Ballistica numbers) |
| AI | `ai.js` (port of SpazBot plus our own rules, including slams) |
| UI | `ui/ui.js`, `ui/touch.js`, `ui/style.css` |
| Render | `render/clayMaterial.js` (clay shader, craters), `render/stage.js` |
| Tests | `tests/*.test.mjs` (node), `mizan/*.mjs` (Playwright: scenarios, smoke, bots, shots) |

## How a new system plugs in
1. Read positions and sizes from `arenaLayout.json`.
2. Own its rules in a render-free class, so it can be unit-tested (`BedLogic`).
3. Change fighters through **effects** (input/channel modifiers) or velocity. These work identically on ODE and Rapier.
4. Log events, and add MIZAN scenarios on **both** engines.
