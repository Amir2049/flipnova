# Project Mayhem: Clay World

This is a claymation arena-brawl party game: Three.js + Rapier, running in the browser, built with Vite. All game code lives in `mayhem/`.
`/index.html` at the repo root is an unrelated older game (FLIPNOVA); leave it alone.

## Hard rules
- **No music, of any kind.** SFX and non-musical ambience only, and only from sources whose licence has been verified. Log every source in `mayhem/docs/AUDIO_LICENSES.md`.
- **No AI-generated images, video or 3D models** standing in for models, textures, backgrounds or animation. Assets are procedural, built in Blender from scripts, or human-made CC0 models (each source logged in `mayhem/docs/ASSET_LICENSES.md`).
- **No BombSquad/Ballistica assets.** Only its MIT code ideas and numbers are used; see `docs/research/ballistica-study.md`.
- Characters are thirteen clay fighters, each a different kind of creature, all sculpted by `tools/blender/build_cast_clay.py` (`npm run build:cast`): Titan the moustached strongman (the user's favourite; keep him), Rayo the big-headed luchador, Cacto the cactus, Yeti, Tornillo the robot, Hueso the skeleton, Croco the crocodile, Gallo the rooster, Hongo the mushroom wizard, Pulpo the octopus captain, Buzo the diver, Faraon the mummy, Calabaza the pumpkin scarecrow. (Rosa, Bjorn and Punky were removed at the user's request.) Keep them unlike each other: body, eyes and hands. Not likenesses of real people.
- Never report a test, screenshot or metric that the real game didn't produce.
- Downloaded archives are untrusted. Extract each one into its own folder, never run anything inside it, and use `python3 -I` for any Python that reads it.

## Commands (run in `mayhem/`)
- `npm run dev`: dev server on 127.0.0.1:5173. `?mizan=1` boots straight into the test API (`window.MIZAN`).
- `npm test`: unit tests (`node --test`).
- `npm run mizan:smoke`, `mizan:scenarios`, `mizan:inspect`: headless Playwright checks. Output goes to `out/` (git-ignored).
- `npm run build:cast [-- titan yeti …]`: sculpts the characters → `public/models/cast/*.glb`, about 25 s each, four at a time. `node mizan/castshot.mjs` renders front, face and back views of them from the game; `node mizan/castpunch.mjs` checks that every fighter's drawn fist is on the hitbox; `node mizan/gameshot.mjs` takes a real gameplay screenshot.
- `node mizan/acting.mjs --what taunt,sig,combo,stand,win,lose,run,ko` (film strips), `node mizan/faces.mjs --expr all` (faces), `node mizan/reel.mjs` (video) show how the fighters act, from the real game.
- `node mizan/fun.mjs --mode elimination|party --rounds N` (how long knocked-out players wait, quiet gaps), `node mizan/highlights.mjs --part ghost|replay|yank|stomp|fingers|save` (films an unstaged bot match with the HUD).
- `node mizan/training.mjs [--phone 1] [--ode 0]` (a scripted pupil does every lesson, then photographs the menus), `node mizan/series.mjs` (score between two friends, gold online), `node mizan/results.mjs` (results screen at four window sizes), `node mizan/simprofile.mjs [--throttle 4]` (what the simulation costs, by function).
- `node mizan/colossus.mjs --rounds N --seed S` (bots play it, numbers), `node mizan/castbalance.mjs` (is every fighter worth picking), `node mizan/colossusshot.mjs [--phone 1]` and `node mizan/colossusui.mjs [--phone 1]` (pictures and the screens around it), `node mizan/patches.mjs` (clay patches close up).
- `node mizan/road.mjs [--boss 0,1|all] [--hunters 1] [--skill 0.6] [--rounds 2] [--port 5195]` (bots against the giants, one line a fight), `node mizan/roadshot.mjs [--boss 3] [--at 14] [--menus 1] [--end 1] [--phone 1]` (pictures). `node mizan/touchwords.mjs` (what the phone's buttons say near a giant, on his back, on the rim). Vite reloads open pages when `src/` changes, so point long runs at a built copy with `--port`.
- `node mizan/workshop.mjs [--phone 1] [--w 1280 --h 720]` (builds a fighter with clicks and plays him), `node mizan/mixsheet.mjs --part h|a|l` (every part on every body), `node mizan/headsshot.mjs [--close 1]`, `node mizan/headspose.mjs` (heads flying and worn), `node mizan/castbalance.mjs --mix 1` (is every part worth taking), `node mizan/castpunch.mjs --chars mix:…`.
- `node mizan/rounds.mjs --mode elimination [--max 60]` (bots play a mode once on every map it travels through), `node mizan/bitsshot.mjs [--mode colossus:ice,hotclay] [--faces 1]` (is each creature in the picture; the HUD portraits), `node mizan/worldreel.mjs --stage cake --s 5` (films a stage).
- `node mizan/online.mjs [--mode 17 (a number: the place in MODE_KEYS)] [--mix 1] [--net peer] [--break 1] [--again 1] [--leave 1]`: two pages play one online match and are compared tick by tick. `node mizan/friends.mjs --n 4 [--cut 1] [--late 1] [--gone 1] [--away 1] [--host 1] [--net peer]`: three or four in one room (each open page costs a core: run it alone).
- `npm run build:file` (one double-click .html) and `bash tools/app/build_apk.sh SDK_DIR KEYSTORE OUT.apk` (Android app, WebView, no Gradle); check both with `node mizan/packaged.mjs --html f | --www dir`. They play online with the published site, so rebuild them whenever the site is republished.
- `npm run build:arena`, `build:characters`: Blender 5.3 headless. Each takes about 2 minutes and writes `public/models/*.glb` plus the `.blend` sources.
- `npm run build:maps`: writes the 17 per-mode map layouts (`tools/maps/make_maps.mjs` → `src/game/maps/*.json`) and builds their land/bridge sets in Blender (`public/models/maps/*.glb`). Trees, rocks, ring and sky are cloned from arena.glb at runtime.
- `npm run build:audio`: ffmpeg recipes in `tools/audio/build_audio.py` → `public/audio/`.
- `python3 -I tools/port/py2js.py file.py --map tools/port/ballistica_map.json -o out.js`: Python→JS porter (ast-based). Engine calls it cannot map are marked `TODO-PORT`; review those by hand.

## Layout
- `src/game/arenaLayout.json` is the single source of truth for the main arena (Elimination); every other mode has its own map in `src/game/maps/<id>.json` (`modeCatalog.js` names it). Blender, the colliders and the AI all read the layout.
- **THE BELT is the goal of the whole game**: `belt.js` (rules, levels, link code), `beltMesh.js` (on the body), `src/ui/beltUi.js` (title, card, results, `whole(fn)`); a title fight is COLOSSUS with `{ title: true }`. Design: `docs/specs/2026-12-23-the-belt-design.md`. Check: `node mizan/belt.mjs [--phone 1] [--slow 10]`, `node mizan/beltshot.mjs`.
- **The breaking floor**: `floor.js` (slabs, `FLOOR`, `BLOWS`), `stages.js` (six stages as data, one rule each), `stageLife.js` (volcano, worm), `slabWorld.js` (both engines, events), `src/render/slabMesh.js`, `stageSets.js` (looks). COLOSSUS and title fights are on these stages; eight classic modes travel through them from round two (`ROUNDS` in `modeCatalog.js`: `maps`, `back` = seconds until a slab grows again); three road giants stand on one; the rest keep their old maps. Design: `docs/specs/2026-12-23-break-the-world-design.md`. Check: `node mizan/stageshot.mjs --stage cake|all`, `node mizan/beltbalance.mjs --at 0,1,7 --n 6`, `node mizan/colossus.mjs --stage ice`.
- **The small things**: `src/render/stageBits.js` (creatures `LIFE`/`LAND`, footprints, dust and step sound per place `FEEL`, hats on crates, rings), crowd moods in `stageSets.js` (`_people`), living portraits `ui.js` `_face`. Looks only: they read `g.events`, never write. A new creature must be in the camera's picture: check with `mizan/bitsshot.mjs`. Design: `docs/specs/2026-12-23-one-world-design.md`.
- **Loading in two steps**: before the title only the first fight's models, then `assets.all()`. Anything that needs every fighter or map goes through `ui.whole(fn)`. Built models are packed by `tools/squeeze.mjs`.
- **COLOSSUS is the main game** (first in `modeCatalog.js`; the lobby counts on index 0): `colossus.js` holds the rules and all numbers (`COL`, `GIANT`), `colossusFx.js` draws and announces them. Under `rules.clayRules` there are no power-ups, gifts, traits, twists, ghosts or lives. Design and measurements: `docs/specs/2026-12-23-colossus-design.md`.
- **GIANT ROAD** (`mode -2` in lobby and online, key `giantroad`): `road.js` (rules, `BOSSES`, `ROAD`), `roadBook.js` (medals), `roadFx.js`, `src/ui/roadUi.js`. Design: `docs/specs/2026-12-23-giant-road-design.md`. The giant is a normal fighter with `f.boss`, always last in `g.fighters`.
- **Mixed fighters**: `cast.js` (the thirteen: names, numbers, palettes), `mix.js` (key `mix:head.body.arms.legs:PPPP`, what each part gives, render-free), `mixModel.js` (cuts and joins the models), `workshop.js` (three saved fighters, whose parts are open), `src/render/turntable.js` + `src/ui/workshopUi.js` (the screen). Never read `CHARACTERS[f.charKey]`: a key can be a mix, use `charDef(key)`, `personaOf(key)`, `partOf(key, 'h'|'b'|'a'|'l')`.
- **Heads off**: `heads.js` (rules, all numbers in `HEAD`), `headsFx.js` (drawing, sounds, headlines). A worn head changes `f.S`/`f.sigKey` through `f.wearMove()`; ask `f.isMega`, not `f.colossus`, whether the big move is a colossal one. Design: `docs/specs/2026-12-23-clay-apart-design.md`.
- Giants: `climb.js` (GRAB rides a giant, state `'ride'`), `catch.js` (GRAB catches a fist), `mega.js` (a giant's own signature). Hanging or riding: ask `f.parked`, not `'ledge'`.
- Modes: `modeCatalog.js` (list), `modes.js` (factory + the first four), `modesObjective.js` (flag/ball/egg/target/race modes), `modesCoop.js` (bot waves). Rules are render-free; `modeWorld.js` is their game-side `env`.
- Acting and moves: `src/game/moves.js` (each fighter's stance, run, taunt, win, finisher), `expressions.js` (the faces), `signature.js` (hold-PUNCH signature moves), `dangle.js` (loose clay on `sp_*` bones), `emotes.js` (stars, tears, hearts).
- The ledge: `ledge.js` (awake fighters catch the rim: climb, pull down, punched or stomped off; fighter state `'ledge'`, body parked). Edge scenarios that need a real fall set `gripN = 99`.
- Fun layer: `ghosts.js` (knocked-out players drop pies and can come back), `twists.js` (last place picks the next round's rule), `hype.js` (headlines, crown, awards), `replay.js` (the winning blow in slow motion; it poses the models and must restore them).
- Around the match: `training.js` (eleven lessons), `album.js` (three stars per fighter, then gold; midnight from the road), `src/ui/clubUi.js` (their screens). They only read the match.
- `src/render/levels.js`: graphics levels that follow the device. Looks only; simulation code must never read them.
- Online (`src/net/`, `src/ui/onlineUi.js`): lockstep, both browsers simulate the same match. Simulation code must stay deterministic: use `g.rng` or `rnd()`, never `Math.random()` or `**`, and nothing that depends on frame rate, screen or quality. See `docs/ARCHITECTURE.md`.
- `src/render/clayMaterial.js` is the clay shader. `src/render/stage.js` holds lights and post-processing.
- Coordinates: game is Y-up and the camera looks from +Z. Blender = (x, −z, y).

## Gotchas
- `anim.sizeK` is the only way to draw a body bigger or smaller: the animator owns `model.scale` and overwrites anything else.
- Many methods sit on one line: never add a `//` comment in the middle of one, it swallows the rest of the line.
- Headless Chromium renders through SwiftShader, so it's CPU WebGL: render timings there say nothing about GPU performance. `simMs` is valid.
- GLTFLoader strips dots from bone names: `upperarm.L` becomes `upperarmL`.
- Use `game.later()` for game timers, never `setTimeout`, because sim time can be paused or slowed.
- Project skills are in `.claude/skills/`. Where each came from and why it's used: `mayhem/docs/SKILLS_LOG.md`.
