# THREADBREAK
A small 2.5D action game in **Godot 4.6** (`gl_compatibility`, web + Android). Separate from `mayhem/` and from `/index.html`.
One idea: a thread. HOLD it to swing, let go on the way up, DASH while holding = slingshot, HIT; speed is strength, and every blow without touching the floor makes the next one stronger. One way in (about 20 s) and one beast, THE STAMPEDE.

## Rules
- No music. No AI-made pictures, video or models: everything is built in code (`view/`), sounds are listed in `audio/SOURCES.md`, fonts are OFL (`fonts/`).
- **Do not add bosses, moves or systems before real people have said that swinging feels good.** The size was cut on purpose (the first plan had ten bosses).
- Four buttons, never more.
- Never report a number or picture the real game did not make. The pilot is not a person.

## Layout
- `sim/` = the rules, no picture, own physics at 120 steps a second, deterministic. `tune.gd` = every number of the feel; `world.gd` = the way, the arena, hints; `player.gd`; `boss.gd`; `pilot.gd` = a player made of rules who presses the same buttons (tests, pictures, title).
- `view/` = the picture, reads the rules and `w.events`, never writes. `hud.gd` also holds the thumbs' buttons. `main.gd` joins buttons, rules, picture, camera, retries.
- Kindness: a held THREAD catches as soon as it can (`wish`), and reaches further (`SAVE`) while he falls below his last floor.

## Commands
- `bash tests/run.sh GODOT [fights]` parses every script (one that does not load hangs Godot), then the rules: feel, the way, fights.
- `GODOT --headless --path . -s tests/run.gd -- clumsy 0.2 5`: unsteady hands (late by up to 0.2 s, one press in twelve forgotten): where he falls, gets stuck, how many tries the beast takes. **Run it after every change of the way or the beast**: it found a step nobody could climb.
- `bash tools/shots.sh GODOT TAG 1,5,9 [--boss] [--touch] [--idle] [--title] [--zoom=6] [--beast]`: pictures from the real game (`out/shots/TAG`), one step per picture, needs xvfb.
- Web: `GODOT --headless --path . --export-release Web out/web/index.html`, then `python3 tools/one_file.py out/web out/THREADBREAK.html` (one double-click file), check with `node tools/webcheck.cjs FILE.html OUTDIR [phone]`.
- Android: `bash tools/build_apk.sh GODOT KEYSTORE USER PASSWORD OUT.apk`. The keystore never goes in the repo.

## GDScript traps
`if a: x; else: y` on one line and `for …: if …:` followed by an indented block do not parse; `var x :=` fails on untyped values.

## Measured (2026-12-26, pilot, not people)
Way in: 13.5 s without a fall; hands late by up to 0.3 s: 18 to 30 s, about one fall a run. Beast: about one or two tries, 45 to 60 s a win. Not measured: a real phone, the sound by ear, whether it is fun.
