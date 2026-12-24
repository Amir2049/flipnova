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
| The three sister games | `bebeast.js` + `tricks.js`, `wishes.js`, `raise.js` (rules, render-free), `bebeastFx.js`, `wishesFx.js`, `raiseFx.js` (drawing, sounds, words; made by `ColossusFx`), `src/ui/beastUi.js` (cards, tips, phone words) |
| FEED THE BEAST (the main game) | `feast.js` (rules on top of `colossus.js`, render-free; the beast is part of the rules: `B` = where he is and what he does), `feastFx.js` (acting, sounds, words; made by `ColossusFx`), `render/beast.js` (his body, posed by one list of numbers), `belly.js` (what he wears) |
| COLOSSUS | `colossus.js` (all rules, render-free; a body of n lumps is an entry `clay` in the `EffectSet`: size, knock, power, move, reach), `colossusFx.js` (draws and announces the rules' events), helpers in `modeWorld.js` (`floor`, `rim`, `shock`, `fall`, `crowd`) |
| GIANT ROAD | `road.js` (`GiantRoad extends Colossus`: `BOSSES`, `ROAD`, render-free), `roadBook.js` (medals, saved as `mayhem.road` with a copy), `roadFx.js` (ice, steam, whirlpool, sounds, headlines), `ui/roadUi.js` (the road, the card, the bar, the result). The giant is the last fighter, `f.boss`, team 1; his bot has the `skill` of `BOSSES`; the small ones are `modeWorld.mob` |
| Climb and catch | `climb.js` (`Ride`, `Reach`; state `'ride'`, body parked like on the ledge: ask `f.parked`), `catch.js` (`Hands`), `mega.js` (the thirteen signatures of a giant: waves, cracks, traps) |
| Heads off | `heads.js` (`Heads`, numbers in `HEAD`, render-free: off, flying, worn, used, on the way home; its clay is `Clay.hats` / the head's `k`), `headsFx.js` (the loose heads, which copy the face bones of their body every frame, the tower, the stump, headlines). `fighter.wearMove(key, big)` lends a big move, `f.isMega` says whether it is a colossal one |
| Mixed fighters | `cast.js` (the thirteen), `mix.js` (key, stats, persona, name), `mixModel.js` (cuts each model by bone weights into head, body, arms, legs, and joins four of them on the body's skeleton, with a short neck where one is missing and trousers tucked in) |
| Clay Workshop | `workshop.js` (three fighters, saved as `mayhem.workshop` with a copy; which parts are open), `render/turntable.js` (its own small scene, drawn instead of the game while `game.bench` is set), `ui/workshopUi.js` |
| Tests | `tests/*.test.mjs` (node), `mizan/*.mjs` (Playwright: scenarios, smoke, bots, shots) |

## How a new system plugs in
1. Read positions and sizes from `arenaLayout.json`.
2. Own its rules in a render-free class, so it can be unit-tested (`BedLogic`).
3. Change fighters through **effects** (input/channel modifiers) or velocity. These work identically on ODE and Rapier.
4. Log events, and add MIZAN scenarios on **both** engines.

## Graphics levels, training and the album
- `render/levels.js`: `LEVELS` and `AutoLevel.feed(dt)`, fed with real frame times by `game._watch()`. `stage.setLevel(i)` rebuilds the composer while playing. Settings > Graphics fixes a level; `?quality=high|medium|light|low|lowest` does it for tests. Rules must never read the level.
- `game/training.js`: `Course` (render-free list of lessons), `Training` (the marker, the scarecrow, and what counts as done, seen through `game.log` and fighter state). `mizan/training.mjs` plays it with buttons only.
- `game/album.js`: reads the stats of a finished round and match and never touches them. Saved as `mayhem.album` (v 1) with `mayhem.album.bak`. Gold is palette index 4 and midnight 5 (a gold medal on the road), checked against the player's own album before it is sent.
- `net/online.js` `score`: matches won by each side since the two connected. Each page counts for itself from the same simulation.

## The belt and the two-step download
- `belt.js` (rules, saved in `mayhem.belt` with a backup copy, render-free), `beltMesh.js` (measures the waist in the bind pose, hangs on the hips bone), `src/ui/beltUi.js` (title menu, card, results, link). `startMatch(players, { title: true })`; `players[i].belt = n` marks who wears it; `game._beltTo` moves it when the match is won. Looks only: the simulation never reads it.
- `Bot.easy` (0..1): the bot taunts and stands still from time to time. Uses `g.rng`; only title fights set it.
- In a room: `net.belt = { seat, n }`, sent by the host in the `room` message, follows the person when seats move.
- `tools/squeeze.mjs` packs every `.glb` of a build (meshopt, then gzip in the same file name); `assets.fetchGLB` looks at the first bytes, so packed and plain files both load. `public/` stays unpacked.
- `assets.load(progress, first)` brings the maps' common set and the fighters named in `first`; `assets.all(calm)` the rest, each piece in a calm moment. Screens that need everything go through `ui.whole(fn)`, online waits for it before a match. `?whole=1` or `?mizan=1` loads all at once.

## Online play (`src/net/`)
Two to four friends, plus up to 2 bots while there is room. No server of ours. Whoever opens the room is the middle (seat 0): the others talk only to it (`hostHub`), it keeps the seats and passes on what each one pressed.

- **Finding each other** (`transport.js`): PeerJS. The room code is the peer id; `?room=CODE` is the link a friend opens. Then, best first: WebRTC directly; WebRTC through a TURN relay (Open Relay's published static-auth secret; PeerJS's own `*.turn.peerjs.com` have no DNS address any more); after about 7 s without a connection, a secure web socket through shiftr.io's public message server (`relay.js`, 25 packets a second each way, important messages numbered and repeated). Only nicknames and buttons pass there, and anybody could read them.
- **Same game everywhere**: `tools/source_name.mjs` hashes `src/` and `public/`; different names refuse to play. The site, the .html and the .apk must be rebuilt together.
- **Lockstep** (`lockstep.js`, no DOM): everybody simulates everything at 60 ticks a second and only buttons travel, used `delay` ticks later (3 to 24, from the two slowest lines; `_setDelay` changes it during a match when a line gets worse). Each packet repeats whatever is unconfirmed. Things all must do on one tick (rematch, pick a card, back to the room, a seat turning into a bot) travel inside the same stream.
- **The same result on both** (`detmath.js`, `rng.js`): browsers may differ in the last bit of `Math.sin`, `exp`, `pow`, so these are replaced by our own (fdlibm formulas) before anything else loads. Simulation code uses `g.rng` or `rnd()`, **never `Math.random()`, and never `**`**. Nothing in the simulation may depend on the frame rate, the screen, the quality setting or whether a frame was drawn.
- **If they differ anyway** (`online.js`): a fingerprint of the world is compared every half second; on a mismatch the round starts again from a new seed with the scores kept.
- **A line that is cut** (`online.js`, `_cut`, `_second`): after 8 s of silence, or at once when the browser says so, the guest dials again with his token and gets his own seat back; the match waits up to 28 s and goes on at the same tick. After that, or if he is there but his page has not played for 45 s, his seat becomes a bot on one tick for all (`gone`), and he waits (`queue`) for the next match, like anybody who opens the link during one. If the host disappears, each guest plays on alone with bots. Not done: another player taking over the room from a lost host.
- Check it: `node mizan/online.mjs` (two pages, a bad line on purpose; `--net peer --route block --drop 0.2`: a network where WebRTC cannot connect; `--net peer` uses the real server, `--break 1` makes them differ, `--again 1` tests rematch and room, `--leave 1` a friend leaving). `node mizan/friends.mjs --n 3|4 [--cut 1] [--late 1] [--gone 1] [--away 1] [--host 1] [--net peer]`: three or four pages in one room.

## The breaking floor (6.0)
- `floor.js` (slabs, states, blows, `SlabShape`: distance to the edge and to holes; render-free), `stages.js` (the six stages as data; `layoutOf(id)` looks like a map file), `stageLife.js` (volcano and worm, render-free), `slabWorld.js` (glue: colliders of both engines, events, sounds, who falls), `src/render/slabMesh.js` and `src/render/stageSets.js` (looks only).
- `arena.slabs` exists only on a stage; everything else asks `arena.slabs?.`. Map ids `cake`, `volcano`, `jelly`, `ice`, `moon`, `desert` have no json and no glb.
- A bot looks at the ground with `arena.eyes = true` (`edgeDistance` and `inside` then count shaking slabs as gone). Set only inside `Bot.step`.
- `game.forceStage = id` pins the map of a mode on the breaking stages in tests.

## Mini games and the light picture (8.0)
- `src/game/minis.js` (render-free): the twenty games as data, the stars, the cards, who picks. `game.mini` is the entry being played or null; `settings.mini` its key, `settings.mode` the rules class under it. `game._nextParty(key)` builds the next round and carries the stars over. `match.t`/`match.set`: the card before a game, and who has pressed (`_ready`).
- `src/game/miniBook.js`: which games this device has won (`mayhem.minis`); `workshop.js` opens parts by it, `album.js` the midnight colour.
- `src/ui/miniUi.js`: card, star board, picking, list of games, MY FIGHTER, `startMinis()` (PLAY) and `tryGame(key)` (practice of one).
- Online the host sends the order of games and the first one; picks travel in the same stream as the buttons (`{ k: 'pick' }`).
- `src/render/lite.js`: whether this device gets the light picture (phones, `?lite=1`, or a device that proved too slow last time). Looks only. Never read `LITE` in rules.
