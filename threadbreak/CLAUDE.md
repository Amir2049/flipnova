# THREADBREAK
A small 2.5D action game in **Godot 4.6** (`gl_compatibility`, web + Android). Separate from `mayhem/` and from `/index.html`.
**Since 3.0 the game is the way in and THE PUPPET KING (`docs/2026-12-27-king.md`); THE STAMPEDE is set aside at the owner's request: `--stampede` / `?stampede=1`, code and tests stay.** **Since 0.3 the race (rival, online) is set aside at the owner's request: hidden behind `--race` / `?race=1` (`RACE` in `main.gd`), code and tests stay. Do not bring it back unasked.**

One idea: a thread. HOLD it to swing, let go on the way up, DASH while holding = slingshot; speed is everything. **A race against a friend**: the same way for both, about half a minute, first one there wins, two wins take the match. The other runner is something to swing from too (GRAB). Alone: a rival made of rules, three levels.

## 3.0: THE PUPPET KING
- Rules `sim/king.gd` (`N` = all numbers, `ANGRY`/`HANGS` = king II and III, `Limb` = a hand or the head), its player made of rules `sim/pilot_king.gd`; picture `view/king.gd`, model `tools/blender/king.py` (Blender: `/opt/tools/blender-5.3.1-linux-x64/blender`), hall, words, camera, sounds `view/court.gd`; waves and bolts of both bosses `view/shots.gd`. `World.king` = the hall and the train are his; `court` in `main.gd` is null with the bull.
- Three ropes, no life bar. Taut (his hand lies there) takes double, free very little: do not raise `HANGS`, closed eyes win again.
- Checks after every change of a number: `-s tests/king.gd`, `-s tests/train.gd`, `-s tests/court.gd -- STYLE FIGHTS LATE SEED GRADE` for air, ground, thread, mix, `KING=1 bash tests/blind.sh GODOT` (2, 3 = the harder ones), `bash tests/soak.sh GODOT 60` (everything pressed, no script error allowed), `tools/watch.sh` (is what threatens in the picture).
- Start arguments: `--phase=1|2` = the first ropes are cut, `--grade=0..2`, `--crowns=N` (pictures), `--soak=SEED`. Pictures of a blow: `--when=tell_slam,tell_sweep,…`.
- The packages leave `models/beast.glb` out (`exclude_filter`): there `--stampede` does nothing; from the project it works.
- **3.1: the owner said it was too narrow and too near.** Hall `BROAD` in `sim/world.gd` (72 m), the king hangs along (`cx` moves, `mid` = the middle), eye 28 to 38 m away (`eye` in `view/court.gd`, `back` in `_want`). Never nearer again; after a change `tools/watch.sh`: nothing that threatens may be outside.
- Prefs: `crowns`, `grade`, `times`, `knots`, `ease`.
- **3.2: small puppets, how hard, first steps** (`docs/2026-12-27-puppets.md`). `sim/puppets.gd` rules (places on the way `WAY`, `FIRST` only for a first-timer), `view/puppets.gd` picture, `tools/blender/puppet.py` model; the king calls them in `sim/king.gd` (`_call`, `every`), one knocked into him = `bowled`. Three ways to play: `EASE`/`MOST` in `main.gd`, `w.ease` in the rules, `--ease=0..2`; hearts are `pl.most`, never `T.HEARTS`; times by `race_of`. First steps `STEPS`, hints of the puppets `_small()` in `main.gd`.
- Checks: `-s tests/puppets.gd`, `XDG_DATA_HOME=$(mktemp -d) … --fixed-fps 60 -s tests/start.gd -- --steps` (somebody opens it for the first time), `tests/court.gd` takes EASE as last number and says how long there is something to hit.
- More weapons, a horde, a rage meter were begun and withdrawn by the owner: `docs/aside/2026-12-27-action.patch`. Do not bring them back unasked.

## 3.3: THE ART OF MOTION
The owner's brief of 2026-12-27. Plan, rulings, results, what is where: `docs/action-progress.md`; read it first.
- **Everything of the king moved by `Stage.SHIFT` = 310 m**: hall x 482 to 554, silence 432. In between BACKSTAGE (`sim/stage.gd`: `X0` 122, six blocks, `u` = x - 122). Never write a number of the hall: `w.ARENA`, `w.hall()`. With closed eyes 0 % was measured once because a test still stood at x 177.
- Places: 0..13 as before, 14..19 backstage, 20 silence, 21 hall. `prefs.map` 2 moves old `far`. `HALL` in `main.gd` = "to the king".
- The open wrist: `W_*` in `sim/tune.gd`, `way_out` in `sim/player.gd`, the same for his hand and for carts (`Anchor.run` = which sweep: what it gives is given once). Two dashes back at most until he stands (`_refund`).
- **Whoever hurts asks `w.director`** (`sim/director.gd`, two tokens) and gives it back; `w.may()` for the zone. A new blow without it breaks the promise that there is always a place to be.
- On the way the king is a guest (`lend`, `reach`, `give_back`); `_fresh()` = only his own things, `reset()` = the whole hall. In the hall he pulls the scenery (`w.stage.pull()`): it never hurts.
- Pictures: `view/stage.gd` (backstage, winches), `view/wrist.gd` (open brackets, closed ring, dotted way out, chevrons of CYCLONE), `view/ghosts.gd` (two silhouettes).
- SETTINGS, HITS, ZOOM, BUTTONS: `prefs.holds zooms streaks drag spots`; short stops only through `stop` (`_brief` in `main.gd` keeps them from adding up).
- `_all_out()` in `main.gd` shows every body once behind the curtain, or its first look stops the game (king 0.8 s). A new body in the hall belongs in its list. Measure stutter with `MESA_SHADER_CACHE_DISABLE=true`, otherwise a second run hides it.
- Checks: `-s tests/motion.gd [-- wrist|director|stage|replay|leaves|…]`, `XDG_DATA_HOME=$(mktemp -d) … --fixed-fps 60 -s tests/thumbs.gd`, `[STUCK=60] -s tests/walk.gd -- LATE RUNS rings|wheels FROM SEED` (rings = high way, wheels = low). `--low` = the pilot takes the low way. `--debug` writes beside each ring why it would win.

## 3.4: DRAWN LOOKS (not chosen yet)
`view/art.gd` over the finished world: IRON (as 3.3), PAPER (at first), SHADOW, COMIC, PAINT; `prefs.art`, DRAWN AS in SETTINGS and pause, `--art=` for pictures. A new material or far thing must be looked at in all of them. What, costs, weak points: `docs/2026-12-27-looks.md`. Check: `XDG_DATA_HOME=$(mktemp -d) … --fixed-fps 60 -s tests/looks.gd`.

## 3.5: CINEMATIC and PAINT+ (not chosen yet)
Two more looks of their own, `docs/2026-12-27-paint-plus.md`. Order in `ARTS` (`main.gd`): IRON PAPER SHADOW COMIC PAINT CINEMATIC PAINT+; `L.id` 5 and 6 = `own`.
- PAINT+: kit `tools/blender/world.py` -> `models/world.glb`, king `king.py -- OUT.glb plus` -> `models/king_plus.glb` (without `plus` the old king comes out unchanged), then `tools/import.sh`. `view/plus.gd` puts it into the world (extends `cine.gd`), `plus_fx.gd` = what flies, scarf, thread; `hud_plus.gd` = screen and menu boards.
- A new box in `view/road.gd` or `backstage` that PAINT+ should not show belongs in `road.old`. A thing behind z = -10 gets `TOWN`, nearer ones `PAINT`.
- What `hud_plus.gd` draws through `put()` is drawn again only when its arguments or its `sig` change: a new value that is shown must be in `sig`.
- What PAINT+ puts on (fonts, scarf, king, eye, `mesh_lod_threshold`) it takes off in `_exit_tree`; `tests/looks.gd` checks it.

## 5.0: PAINT IS THE GAME
The owner wants ONE look (2026-12-28): PAINT, richer, everywhere. Read `docs/2026-12-28-paint-evolution.md`. What 3.4 and 3.5 say about choosing is over; `--art=paint|cinematic|…` is only for comparing, the hidden race and bull stay iron (`wear` in `main.gd`).
- Light = `view/light.gd` (`DAY`, ten keys along the way) and nothing else: no colour of light in a shader or a material. Global values `pl_*` in `project.godot`, `shaders/paint.gdshaderinc`.
- A new thing takes `paint()` / a piece of `models/world.glb` with a role; brush = `models/strokes.webp` (`tools/strokes.py`), boards = `models/brush_ui.webp`.
- Comic only in `GREAT` (`view/plus.gd`): a rope, his end. Do not add everyday blows.
- **After any change of light or background run `--mask` + `python3 tools/pop.py DIR`**: he must stand off (dE above 40). The richer picture hid him once.
- A line shader must skip its offset in the shadow pass (`IN_SHADOW_PASS`) or the whole place goes dark. The sheet that reads the depth is off on weak devices except in moments (`lean`).

## 5.1: CUT HIS ROPES
Read `docs/2026-12-28-ropes.md`. `sim/stays.gd` = seven ropes on the way (with his three in the hall ten), `view/stays.gd` their picture, `view/guide.gd` = the one sign on the thing itself, `cords/arrow/sign` in `view/hud_plus.gd`. A new hint belongs in `SAY` with a place in `_where`, not at the bottom. The background stays calm: nothing at the height of his head but what he needs. Checks: `-s tests/stays.gd`, `tests/start.gd -- --steps`; `CUT=1` in front of `tests/court.gd` = all seven cut.

## 6.0: THE STOLEN SKY
The owner (2026-12-28): too much brown, more action, amaze the eye, something other than the boss, a story. Read `docs/2026-12-28-stolen-sky.md`. A chapter of its own and the first thing on the title: `sim/sky.gd`, `view/heaven.gd`, `view/sky_place.gd`; `heaven` in `main.gd` is null on the king's way, `w.sky` null in his world.
- **No brown anywhere, also not on the old way**: palette in `view/plus.gd` and `view/light.gd`. A new thing takes a role from it. After a change of colour: pictures of both worlds and `tools/pop.py`.
- The storm is always behind him: nothing may make him wait longer than about 3 s.
- `Kit.EVERYWHERE` must hold the end of the sky; `tests/seen.gd` checks both worlds.
- Checks: `-s tests/sky.gd`, `tests/sky_game.gd`, `tests/seen.gd`, `tests/soak.sh`.

## 7.0: BURN HIS FLEET
The owner (2026-12-29): 6.0 was no action, nothing to be proud of; action from another world, sound, feel, film shots, another level. Read `docs/2026-12-29-burn-his-fleet.md`. Now the first thing on the title, THE STOLEN SKY and THE KING under it.
- Rules `sim/fleet.gd` (extends `sky.gd`; `M` = numbers, FLASH STRIKE = HIT with somebody in reach), its scripted player `sim/pilot_fleet.gd`; picture `view/war.gd` (extends `heaven.gd`: film shots, words, eye), `view/war_place.gd` (extends `sky_place.gd`), `view/blasts.gd` + `shaders/blast.gdshader` (every explosion, two draw calls), crowd `shaders/doll.gdshader`, models `tools/blender/fleet.py`.
- A blast is drawn behind and under him, never on him. In a film shot `heaven.filming()` is true: bars, no buttons' words; at most about a third of the time.
- **Nothing that a blow draws may be built new** (mesh, material): keep it and use it again (`spare`, `arc_m` in `view/bits.gd`). Measure with `MESA_SHADER_CACHE_DISABLE=true` and `--perf`: "slow frames" must not follow the strikes.
- Sounds of the chapter are 3 dB lower as a whole (`sfx.base`), three of a kind at most: run `tools/loud.sh` after a new one.
- Checks: `-s tests/fleet.gd` (58), `-- fly RUNS LATE SLOPPY EASE`, `-- blind EASE` (no blind loop may get home), `tests/fleet_game.gd` (the whole game), `tests/seen.gd`, `tests/soak.sh`. Pictures: `--fleet [--intro] [--from=1..5] [--when=thru,sunk,great,hold,free]`.

## 8.0: THE DUEL
The owner (2026-12-29): a real level, a legendary fight like Gojo against Sukuna, all skills, and never claim more than was done. Read `docs/2026-12-29-sever.md`. The first thing on the title; HIS FLEET, THE SKY, THE KING under it. **The feeling is taken, never the persons, names or techniques of that show.**
- Rules `sim/duel.gd` (extends `sky.gd`, `w.sky.duel`), scripted fighter `sim/pilot_duel.gd`; `view/rift.gd` (extends `war.gd`), `rift_place.gd`, `sever.gd` (extends `hero.gd`), `slice.gd` = the finished picture is cut; models `tools/blender/sever.py`, `rift.py`.
- Whatever moves the two through the air goes over the roofs (`_over`), or the near camera stands in a house. After a change of the eye: pictures at 1280x592 with `--touch`, not only 16:9.
- `behind(n)` counts 1 to 7, never 0. Everything of the place that is reset for a new try must also be reset when `w.again()` is called alone.
- A MultiMesh with custom data needs `use_colors` and white instance colours, or it is black.
- Checks: `-s tests/duel.gd`, `-- fight RUNS LATE SLOPPY EASE`, `-- blind EASE`, `tests/duel_game.gd` (the whole game), `seen.gd`, `soak.sh`. Pictures: `--duel [--intro] [--from=1..3] [--when=cut,clash,knot_hit,loom,free]`.

## 9.0: THE THIRD SIDE
The owner (2026-12-29): more action shots, another background, take them suddenly into the third dimension, a story, drop annoying rules. Read `docs/2026-12-29-third-side.md`. THE DUEL has five places now: jade city under a black sun, THE FALL, THE THIRD SIDE (flight through a tunnel of towers, the eye behind him), THE GIANT (white paper, a run along his blade, three eyes), THE LAST CUT. TWO WORLDS and the punishment for hitting a guard are gone.
- Rules `sim/deep.gd`: his plane stays x/y, the depth is one number per thing (`hz`, `depth(c)`, `run`). A new threat in the depth is a line or a bar in that plane, never a body with its own z.
- Picture `view/deep_place.gd`, `view/giant.gd`; the eye `_deep_eye` in `view/rift.gd` owns position **and field of view** while `s.deep.on`: nothing else may write `cam.fov` there.
- His own speed says nothing on the third side: whatever follows speed (wind, steps, dust) asks `w.sky.deep.speed`.
- Towers that are whole take `rift_tube.gdshader` (no `discard`), near before far.
- What is timed while drawing in `view/hud.gd` counts with `step_`, never with 1/60.
- Checks: `-s tests/deep.gd` (61), `-s tests/duel.gd` (51, `-- fight`, `-- blind`), `tests/duel_game.gd` (31). Pictures: `--duel --from=0..4 [--hp=2]` (the scene to the next place comes soon).

## 16.0: THE FLYING KICK AND THE LANE
Progress and exact controls: `THREADBREAK_PROGRESS.md`. Design, numbers, what was found: `docs/2026-12-31-kick-and-lane.md`.
- **One decision**: `sim/intent.gd` (`pl.mind.now` = blow, way, whom, word), from `sim/player.gd choose()`. Blow, sign (`view/guide.gd`) and button (`view/hud.gd now_does`) read it; never decide a second time.
- `sim/air.gd` (`pl.air`): flying kick and rope cut (`A`), the lane (`L`): `to_lift`, `arc`, `chase`, `recall`, `through`, `over_him`, `_dive`, pause of the two alone `hold_on`. `says(k)` = the word on JUMP, THREAD, DASH. How a victim flies: `Puppet.pose` rise, spin, flat. Switch: `w.has("kick")`, `--off=kick`.
- Two soldiers at x -381 to -366 (`LANE` in `sim/puppets.gd`), bells in `sim/props.gd`, place `SPAR` in `main.gd` (KICK AND SPAR).
- Check: `-s tests/air.gd`, `tests/entry.gd`, `tests/intent.gd` (rules), `XDG_DATA_HOME=$(mktemp -d) GODOT --headless --fixed-fps 60 --path . -s tests/press.gd -- keys|glass [plan]` (the real game with real events; plans in `tests/hand.gd`; `TRACE=6` prints every sixth picture). Pictures: `--hand=PLAN --way --from=4 [--touch] [--bare] --when=pup_hit_dive,chase --lag=0.08`. Hammering: `tests/crowd.gd -- mash launch string`.

## 15.0: HIS PLAYS
The way is four plays: fair, sea, storm, war, and the great cannon before the hall. Things without the thread: `sim/props.gd` (ball, pins, kegs, crates, waves, ship, wind, fan, cannon, bell; numbers in `N`), looks `view/props.gd` + `models/shows.glb` (`tools/blender/world.py`). `--off=plays` = the way of 14.0. Check: `-s tests/props.gd`. Design: `docs/2026-12-31-his-plays.md`.

## 14.0: THE ROPE IS THE WEAPON
Design, reasons, numbers: `docs/2026-12-31-the-rope-is-the-weapon.md`. The flag `hold` switches all of it off (`OFF=hold`).
- `sim/rope.gd` (`wv.rope`): WRECKING BALL, BUNGEE, HOOKED KICK, STRUNG UP, TORN AWAY. `sim/puppets.gd`: soft blows (`K.SOFT`) leave a small one hanging limp (`ripe` s), the thread ends him, else he comes back `wild`; kinds `acro` (trapeze, clubs, why = `club`) and `disc` (a torn shield). `sim/king.gd`: the last strand of a rope (`frayed`) needs more than a blade. `sim/strong.gd` `seen`: trying again meets only the strong one.
- In the film scenes a dummy without a rope stands in for him: views ask `_rope(pl, key)` (`view/hero.gd`), never `pl.wv.rope.x`.
- Words at the thing: `main.gd` `_on_rope` chooses (`r_*`), `view/guide.gd` `SAY`/`_where` says it, `view/hud.gd` `now_does` names the buttons. MOVES has three pages (`menu.gd` `ROPE`). Camera in a fight: `main.gd` `_ring_of`.
- Check: `tests/rope.gd`, `tests/crowd.gd` (three habits side by side), `tests/onebutton.gd -- mash 4 7 10`, `tests/puppets.gd`; pictures and film with `--show` (the pilot stays until everybody in a place is done), `--then=moves2:1` / `moves3:1` (the pages of MOVES). Tests that go through the real game need `--fixed-fps 60` and a fresh `XDG_DATA_HOME`, or they fail for no reason.

## 13.0: INSIDE THE THEATRE
Design and reasons: `docs/2026-12-30-inside-the-theatre.md`.
- **The whole king's way is one theatre.** `models/theatre.glb` (16 pieces, `tools/blender/world.py`) is placed by `view/plus.gd` when `w.j` is there: `_boxes`, `_wall` (galleries, columns, chandeliers), `_front` (skirt, panel, trestle), `_top`, `_under`. `plus_far.gdshader` `house = 1` = the back wall instead of a sky. The layout did not change.
- **No smears on the king's way**: `main.gd` `smears()` is false there (ghosts, streaks, speed strokes, silhouettes); `plus_ink.gdshader` `dab = 0` (the haze behind him). The picture is never drawn smaller than 0.75 (`COST`).
- **The grab** (`sim/weave.gd`): whoever is struck by the whirled one is hooked on too (up to three more); `clash` = HIT with another in front, `driver` = up with him, HIT in the air. Both strike with the body, so they carry no blade.
- **Two strong ones** (`sim/strong.gd`, all numbers in `N`, `TELL`, `REST`; drawn by `view/strong.gd`, `models/strong.glb` from `tools/blender/strong.py`): BIG JAW before the train, LADY POINT before the hall. Balance gone = he kneels = THREAD; three knots. Her last turn meets nobody: she is dizzy, the longest time to hit. `w.strong.q` = who is up now (null = nobody). Camera, hints (`s_*`) and the board ask for it.
- **Sounds**: `tools/make_theatre.py [names]` makes every sound of the king's way out of recordings only (no sines, no noise, no plucked strings), then `--import`. `view/sfx.gd`: `trim()` sits BEFORE the limiter (it used to sit after it and every loud blow was squeezed). The sky and the duel keep their older sounds. The crowd is CC BY 4.0: its credit stands in SETTINGS and in `audio/SOURCES.md`, keep it.
- Check: `tests/strong.gd -- rules|0|1` (rules; pilot against each; who only hammers loses), `tests/walk.gd` with `WHY=1` (why he was hurt, second by second), `tools/loud.sh`, `tests/tricks.gd -- 25 5` (5 = the first place with puppets).

## 12.1: THE CLIMB
- Before the king's way (which stays as it is): cushions, walls, needles, the scarf. `sim/climb.gd` (`pl.cl`, numbers in `N`), `sim/journey.gd` `_heights`, `view/climb.gd`, `models/climb.glb`. Design and numbers: `docs/2026-12-30-climb.md`. Check: `tests/climb.gd` (37), `tests/walk.gd`, pictures with `--way` in the first 22 s.
- `view/hero.gd` is also the body of SEVER and the puppets: whatever it reads from `pl` that only the player has, ask with `"name" in pl` first.
- The look is the look of 11.0. The owner refused the realistic one: do not change it unasked.

## 11.0: BLADE TO BLADE (and 10.0: LOUD)
The owner played it (2026-12-29): the fight is awful, only spam, the blow has no feeling, he is no boss. Read `docs/2026-12-29-blade-to-blade.md`; the sounds and shots of 10.0: `docs/2026-12-29-loud.md`.
- `sim/blade.gd` (`w.sky.arm`): his body fight in the first two places. Every move is a row in `ATT`, all numbers in `N`. HIT is a blow with reach (`sim/attacks.gd`), it flies to him only when his balance is broken or after going through his line (`gift`). Balance = `s.pos`.
- **Spam must not pay.** After every change of the fight: `-s tests/blade.gd -- EASE` (one button), `-s tests/masher.gd -- EASE` (two buttons, no eyes, six rhythms), `-s tests/mash.gd -- EASE SECONDS`; and the reader must still win: `-s tests/duel.gd -- fight RUNS LATE SLOPPY EASE [both|meet|dash]`. A test that presses must also let go of the button (`hit()`): for three versions it did not, and "hammering loses" was false.
- Two signs: a ring that closes = HIT on it; a red floor = leave. One word on the picture at a time.
- Sounds: `sfx.big`, `quiet`, `soon`; built by `tools/make_impact.py`; `LIVE` in `view/rift.gd` = shots in which he plays on.
- Checks: blade 67, duel 60, deep 62, `tests/duel_game.gd` 36 (window 1280x720). Pictures: `--duel --from=0..4 --when=tell_great,stroke_great,tell_drop,half,broken`.

## 4.0: THE LIVING THREAD
The owner lifted the limits on fighting (2026-12-27): the fight and the hero were rebuilt. Read `docs/2026-12-27-living-thread.md` first (verbs, rulings, measurements).
- `sim/weave.gd` = somebody on the thread (snare, whirl, throw, slam, reel in, own puppet, stitch and draw); only where `wv.on()` (the king's game). Race and bull keep their blows.
- The hero is one skinned body: `tools/blender/hero.py` -> `models/hero.glb`, played by `view/hero.gd` from poses in `view/moves.gd`; the blow's clock `hit_t` drives the pose. A new blow needs a pose (acting, before and after), a line in `CUT` (`main.gd`), a name, a sound: `tests/words.gd` asks for all.
- Way back: `--off=weave`, `--body=old`.
- Checks: `-s tests/weave.gd`, `-s tests/tricks.gd -- 25 5` (each new trick alone: is it used, does it fell somebody, does it loop), `tests/court.gd` (also says what goes on in the long gaps). Look: `--tricks=hurl,slam,reel_in,up,sew,yoyo,world,meteor,trip,chain` = which ones the script does, many pictures 0.05 s apart beside each other, `tools/poses.gd`.
- What was thrown cannot be caught before it lands (`can()`): without it one juggles for ever.
- A lamp behind the curtain must be lit in the frame that is drawn, with what stands around it (`warm_n` in `main.gd`): otherwise the first hit freezes.

## Rules
- **The owner's law: always use many fitting skills** (`.claude/skills/` at the root). At the least, by kind of work:
  - moving, jumping, the way: `platformer`, `level-design`, `camera-systems`, `game-feel`
  - the beast, blows: `combat-design`, `game-feel`, `audio-design`, `game-detail-bar` (action-combat)
  - picture: `game-visuals`, `godot-3d-essentials`, `godot-shaders`, `stylized-character`; models: `blender-image-to-3d`
  - buttons, screens, words: `game-ui-ux`, `design:ux-copy`, `design:accessibility-review`
  - slow or stuttering: `performance-optimization`; a bug: `superpowers:systematic-debugging`
  - before every version goes out: `game-detail-bar` with its platformer and combat guides, `godot-gdscript-headless-testing`, `superpowers:verification-before-completion`
  - Earlier versions are checked again with the same skills; 0.9 left three out and missed the bouncing camera.
- No music. No AI-made pictures, video or models: everything is built in code (`view/`) or by Blender scripts (`tools/blender/`), sounds are listed in `audio/SOURCES.md`, fonts are OFL (`fonts/`).
- **Do not add modes or bosses unasked.** Blows and defence were added in 0.6 because the owner asked for it (a long directive, cut off in its section 15). 0.8: one connected journey to the beast in place of a room.
- Four buttons on the phone, never more: which blow it is comes from what he is doing. The pad has two shortcuts.
- Never report a number or picture the real game did not make. The pilot is not a person.

## Layout
- `sim/` = the rules, no picture, own physics at 120 steps a second, deterministic. `tune.gd` = every number of the feel; `world.gd` = the way, the arena, hints; `player.gd`; `boss.gd`; `pilot.gd` = a player made of rules who presses the same buttons (tests, pictures, title).
- **The race** (`sim/`): `track.gd` makes a way from a number, `tracks.gd` = the list of ways that passed (written by `tools/tracks.sh`; **make it again after any change in `track.gd`, `player.gd`, `runner.gd` or `tune.gd`**), `race.gd` = two lanes, levels (`LEVELS`, the rival waits and hurries), shared gates, the grab; track < 0 = the lesson. `runner.gd` = a racer made of rules, `hands.gd` = unsteady hands over him.
- **Online** (`net/`): `line.gd` one MQTT line over a web socket (web and Android the same), `room.gd` the room: code of four letters, all servers in `ROADS` dialled at once, the first that answers carries, another takes over when it dies; `friend.gd` = where he is, drawn smoothly. Everybody runs his own body; the count starts when both have the way and the clocks agree. The servers are free public test servers: no names go over them, nobody promises that they are up.
- **The fight (0.6)**: `sim/attacks.gd` = every blow as data and every number of his defence; `N` in `sim/boss.gd` = the beast's. `view/signs.gd` = the gold ring, the trap, the coil; `view/weaver.gd` `match pl.id` = a pose for each blow, `SWEEP` = its blade; `sim/latch.gd` = THREAD by tapping; `WHY`/`LOST` in `main.gd` = what hurt him; `view/debug.gd` = `--debug` (F6 stop, F7 step, F8 hide). Read first: `docs/COMBAT_DESIGN.md`, then `BOSS_BEHAVIOR`, `BALANCING`, `MOVEMENT_PHYSICS`, `GAME_FEEL`, `GAMEPLAY_AUDIT`, `PLAYTESTING`, `PERFORMANCE` in `docs/`.
- `view/` = the picture, reads the rules and `w.events`, never writes. `hud.gd` also holds the thumbs' buttons. `menu.gd` = all screens, `prefs.gd` = settings and records (`user://threadbreak.cfg`), `main.gd` joins buttons, rules, picture, camera, menus, online.
- **The journey (0.8)**: `sim/journey.gd` (rules, all numbers; the train stands still, the land goes by), `view/road.gd` (its picture), design and numbers `docs/2026-12-26-journey.md`. The hall is `w.hall()`, never a number; whoever is put back to a place calls `w.again(k)` first. `build(true)` = the old way in, only for the first race. After every change: `tests/run.gd -- way`, `tests/walk.gd -- 0.12 6`, `--way --from=K` for pictures.
- **Comfort (0.9)**: `docs/2026-12-26-comfort.md`. On the way a fall kills nobody: `lost()`/`put()` in `sim/journey.gd` say when and where to, `lift_to` in `sim/player.gd` carries him on the thread (three falls into one gap = over it; 16 s below the same wheel = one balcony up). Fire and four blows still do. Soft knock-back while no beast is there. Kinder edges only through `w.step`, `w.coyote` (never through `T.*`: the race shares them). Signals: `coming()`/`NOW` in `main.gd` say "get ready" and then "JUMP!", checked by `tests/bars.gd`. First look `INTRO`, GO ON = `prefs.far`.
- **0.9.1**: the eye rests on the floor he jumps from (`_calm`), lamps at checkpoints (`_posts`), CLEAN on the train, `buzz()` for the phone; what was tried and taken out is at the end of the comfort document.
- **2.0, CHAIN REACTION**: threads between two things. `sim/ties.gd` = things (`CAN`: what each can do, never a rule for a pair), lines, tension, chains; `view/cords.gd` = their picture; the bank, the steal: end of `sim/attacks.gd`; release tiers `TIER`/`GAIN` in `sim/tune.gd`. Round ring = swing, square mark = only for tying. Read `docs/IMPLEMENTATION_PROGRESS.md` (what the directive asked, done and not; 2.0 up to section 17, 2.1 the rest), `THREAD_PHYSICS`, `CHAIN_REACTIONS`, `BOSS_DESIGN`. After every change: `-s tests/two.gd`, `styles` (weave must win too). Pictures: `--when=tie,snap,drop,steal` (0.12 s after the first two of each), `--rail`, `--style=weave`. Blind loops win more often than before (`docs/BALANCING.md`): judge on three sets of seeds. The hidden race was not balanced again for 2.0.
- **2.1, it comes apart**: `sim/parts.gd` (six parts), `sim/gear.gd` (gear, switches, lift), `sim/tally.gd` (numbers of a fight), last blows `_finish` in `sim/boss.gd`, UNBOUND in `sim/attacks.gd`; `view/works.gd` = their picture. What was asked and left out: end of `docs/IMPLEMENTATION_PROGRESS.md`; the thirty questions: `docs/GAMEPLAY_AUDIT.md`. Checks: `-s tests/parts.gd`, `scenes.gd` (`-- find N SECONDS SEED` looks for a scene again), `words.gd`, `numbers.gd -- STYLE FIGHTS [off,off]` (**what whole fights are made of: run it after every rule, it found what the unit checks could not**), `sets.gd -- 0 4` (every set of missing parts), `tests/blind.sh`, `hands.sh`, `fps.sh`. Start arguments: `--off=parts,gear,…`, `--then=SCREEN:SECONDS`, `--lag=`, `--state=SECONDS`. A test script that calls something that does not exist hangs: always `timeout 60`.
- **Every mesh that is written anew each frame needs `Kit.EVERYWHERE` as its box.** 0.8 and 0.8.1 drew no thread, scarf, blade, sparks or marks before x = -100 (roofs and train) because of old boxes. `tests/seen.gd` checks it. **Look for the thread itself in pictures of every place.**
- Kindness: a held THREAD catches as soon as it can (`wish`), and reaches further (`SAVE`) while he falls below his last floor.

## Commands
- `bash tests/run.sh GODOT [fights]` parses every script (one that does not load hangs Godot), then the rules: feel, the way, fights, some ways, the rival, the beast without the thread, two games over a bad line. `tests/elsetrap.py` finds an `else` that GDScript gives to the wrong `if`.
- `GODOT --headless --path . -s tests/run.gd -- clumsy 0.2 5`: unsteady hands (late by up to 0.2 s, one press in twelve forgotten): where he falls, gets stuck, how many tries the beast takes. **Run it after every change of the way or the beast**: it found a step nobody could climb.
- **0.7, the critic**: `docs/2026-12-26-critic.md`. `bash tests/critic.sh GODOT` tries to break the fight (one blow only, blind loops bred for damage), `tests/audit.gd -- known 16 0.03` = the seven loops that once won (18 % in 0.9.1, 33 % in 2.0): run it with `styles` and `clumsy` after every change of a number. `bash tools/watch.sh GODOT 844x390 --touch --style=mix` = is he in the picture (needs xvfb: headless Godot has a square camera and lies). `clumsy L N whole` = every try from the start.
- `bash tests/styles.sh GODOT 12` after every change of a number in the fight: air, ground, thread, mix must win, masher, camper, waiter, hopper must not. Then `clumsy 0.2 12` (about one try in three). `tools/poses.gd` = all poses in one picture.
- `bash tools/shots.sh GODOT TAG 1,5,9 [--boss] [--touch] [--idle] [--title] [--zoom=6] [--beast]`: pictures from the real game (`out/shots/TAG`), one step per picture, needs xvfb.
- `GODOT --headless --path . -s tests/run.gd -- races A B` (the rival against unsteady hands), `tracks A B`, `lazy masher|walker|camper|pilot N`, `tests/stuck.gd -- TRACK SEED LATE`.
- `bash tests/online.sh GODOT [LAG JITTER LOSS] [cut|leave|quick|roads]`: two real games and a local server; `cut` = the line drops, `leave` = the friend goes, `roads` = one server is down and one dies in the race.
- `node tools/webrace.cjs FILE.html OUTDIR PORT|real SECONDS [bots]`: two web pages, real clicks. Start arguments of the game are read in `main.gd` `_ready` (`--track=N --level= --boss --menu=SCREEN --known --touch --bot`).
- Web: `GODOT --headless --path . --export-release Web out/web/index.html`, then `python3 tools/one_file.py out/web out/THREADBREAK.html` (one double-click file), check with `node tools/webcheck.cjs FILE.html OUTDIR [phone]`.
- Android: `bash tools/build_apk.sh GODOT KEYSTORE USER PASSWORD OUT.apk`. The keystore never goes in the repo.
- **Size (to send)**: `one_file.py` packs with brotli (17.3 to 13.5 MB in 3.0, 19.0 in 3.5; opens about 1 s later here; `tools/vendor/unbrotli.js` unpacks it where the browser cannot). `PRESET="Android small"` before `build_apk.sh`, then `bash tools/squeeze_apk.sh IN.apk OUT.apk BUILDTOOLS KEYSTORE USER PASSWORD`: 64-bit phones only, 54.7 to 28.5 MB in 3.0, 33.1 in 3.5. The rest is the engine itself.

- `bash tools/loud.sh GODOT OUTDIR SECONDS [--way --from=8 | --boss]`: how loud the game is, from a recording (aim about -18 LUFS, peak under -1 dBFS). **Run it after every new sound: nobody here can hear.** `--notch=0.06` = as if the phone had a notch (`inset` in `view/hud.gd`).
- `bash tools/perf.sh GODOT [LOOK 1 low..4 ultra] [FRAMES] [args]`: time of a frame (processor graphics: only for comparing). `--look=N`, `--perf=FRAMES`, `--agx` are read in `main.gd` / `place.gd`.

## The look (0.3)
Design, before/after pictures, costs: `docs/2026-12-26-look.md`. `view/kit.gd` = colours and bevelled parts, `shaders/metal.gdshader` = all metal, `view/place.gd` = depth layers and light, `view/thread.gd` = ribbons in pixels. Bright cyan = thread, red = danger; nothing in the background may be brighter than they are. Render layer 2 = hero and beast (own lights). `COST` in `main.gd` = the steps of picture quality. After every change take the same moments again (`--boss --known`, `--way --known`) and look.

**0.4**: `view/marks.gd` = what the fight leaves behind and what moves because of it (skid marks, cracks, debris, torn plates, haze, motes, impact light, ribbon trail); names, meanings and what was left out: `docs/2026-12-26-techniques.md`. No engine decals or volumetric fog in this renderer. Everything there is emptied by `marks.clear()`.

**0.5**: the beast, the hero and the far pictures are built by scripts in Blender; what, why, costs: `docs/2026-12-26-leap.md`.
- `BL -b --factory-startup --python-exit-code 1 -P tools/blender/beast.py -- $PWD/models/beast.glb` (same with `weaver.py`). Parts are found by name and material name in `view/beast.gd` / `view/weaver.gd`; vertex colour: r = edges, g = dirt, a = openness. Look at a model alone: `look.py -- IN.glb OUT.png side`.
- `hall.py` / `town.py -- OUTDIR cold|warm WIDTH SAMPLES THREADS` (2560 px takes 10 to 25 minutes each on four slow cores; try with 640), then `exr2png.py` (3.0: gain 1.0 for cold, 0.72 for warm, or it outshines the thread), `tools/plates.sh hall`, `tools/import.sh GODOT`. The game mixes the cold and the warm picture by the fight (`LIGHTS` in `view/place.gd`): new light needs no new render.
- **After a fresh checkout run `bash tools/import.sh GODOT`**: `.import` files are not in the repo, without it the far pictures are stored without mipmaps.
- The title is a standing picture (`_poster` in `main.gd`), no fight runs behind it. The win screen writes nothing over the beast.

## GDScript traps
**What stands behind an inline `if …:` / `for …:` on the same line belongs to it**, also after a `;`.

`SurfaceTool.append_from` loses meshes without an index when mixed with indexed ones: `st.index()` first. A web mesh takes at most 256 surfaces: draw many ribbons as one.

`if a: x; else: y` on one line and `for …: if …:` followed by an indented block do not parse; `var x :=` fails on untyped values.

**`else` belongs to the last `if` of the line above**, also when that one is inside a one-line body: run `tests/elsetrap.py`.

## Measured (2026-12-26, rules at the buttons, not people)
Ways: 114 of 210 passed, clean runner 26 to 31 s. Unsteady hands (late by up to 0.2 s, one press in twelve forgotten) won 10 of 12 on easy, 9 of 12 on normal, 3 of 12 on hard, about six changes of the lead a race. Beast: `docs/BALANCING.md`. Online: full matches over a local server with 90 to 170 ms and one message in ten lost, a line cut for 5 s, a server dying in the race; also over a real Mosquitto 2.0.18, between two games and between two web pages.
Not measured: the public servers themselves (this container lets no web socket out; on that day shiftr answered "Instance Unreachable"), a real phone, the sound by ear, whether it is fun.
