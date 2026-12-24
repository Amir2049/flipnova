# Project Mayhem: Clay World

A claymation arena-brawl party game for 1–4 local players (keyboard ×2, gamepads, bots) or up to four friends online, in the browser.
**Take THE BELT, keep it, send it to a friend.** Win one fight and you wear it; then everybody comes for it, and a link lets a friend fight your fighter for it.
**Break the world.** Six stages of clay slabs that crack, fall and grow back: a cake, a volcano, a jelly, an iceberg, the moon, a worm's desert. Eight of the classic modes travel through them too, a new one every round.
**FEED THE BEAST** is the main game: a hungry beast lives under the island. Knock people off, or throw them in when he lays his chin on the rim and opens wide (that counts double). First to seven bites wins. Eaten? He spits you out where you point, onto their heads.
**Three more games with the beasts:** BE THE BEAST (everybody has a turn as the monster), BEAST WISHES (six beasts want six different things; the fights for the belt are played like this) and RAISE YOUR BEAST (feed an egg, then ride what hatched).
Your clay is your size: hits knock lumps off, run over lumps and they stick to you, reach 20 and you are a giant for a while. GRAB a giant to climb him and punch his head; GRAB just before a fist lands to catch it.
A blow that floors you can take your **head** off: it flies, rolls and goes on shouting, and whoever puts it on has your big move, once.
In the **CLAY WORKSHOP** you build your own fighter from the head, body, arms and legs of any of the thirteen (28,561 of them before colours), keep three, and play them anywhere, online too.
**GIANT ROAD** is for one to four players against thirteen giants in a row, each with a rule of his own, with medals to better. It is under MORE, with the mini games and 28 classic modes.

```bash
cd mayhem
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # static build in dist/
```

**Controls**
- Keyboard A: WASD to move, Space jump, F punch, G grab/throw, R bomb.
- Keyboard B: arrow keys to move, K/J/L/I for the same actions.
- Gamepad: A jump, X punch, Y grab, B bomb.
- Punches are Ballistica's: power comes from running and spinning (a standing jab is about 40 HP, a running punch about 300 HP and a knock-out). You can turn mid-punch.
- You start at a walk and build up to a sprint (Ballistica's gear-up). Reverse at full speed to skid.
- Grab (it lands a beat after the press) to lift an opponent overhead, carry them to the edge and throw. If you are the one being carried, punch to break free.
- Press bomb to pull one out, press again (or punch/grab) to throw. Push the stick to aim; running throws go furthest. These rules are ported from Ballistica.

## What's inside
- **Thirteen clay fighters**, each another kind of creature (strongman, luchador, cactus, yeti, robot, skeleton, crocodile, rooster, mushroom wizard, octopus captain, diver, mummy, pumpkin scarecrow), sculpted by one Blender script on one skeleton. Because it is one skeleton, their parts fit each other: `mix.js` and `mixModel.js` make one fighter of four.
- **Clay shader**: fingerprints, mottling, wrap light with a subsurface tint, and stop-motion "boil". Post-processing adds GTAO ambient occlusion and a tilt-shift miniature grade.
- **The map (Luchador Mesa)**:
  - a floating mesa with a walk-up clay wrestling ring in the middle
  - two side islets reached by plank bridges, where power-ups land
  - a seesaw, a bounce mushroom, and throwable crates and barrels
  - no ropes anywhere, so the edge is always the danger
- **Ported from Ballistica (MIT code only, no assets)**: the bot AI, the group camera, the five bomb types (normal, ice, sticky, impact, land mine) and all nine power-ups (triple bombs, ice/sticky/impact bombs, land mines, boxing gloves, shield, health, curse) with their original numbers. Details in `docs/ENGINE_DECISION.md`.
- **Physics** (Rapier at 120 Hz): ragdoll knock-outs, carrying and throwing, bomb blasts, hit-stop, and slow motion on the final knock-out.
- **Sound**: 33 licensed SFX events with variants, built from CC0/CC-BY recordings by `tools/audio/build_audio.py`. **There is no music.** Sources are listed in `docs/AUDIO_LICENSES.md`.
- **MIZAN** (`mizan/`): automated play and inspection: smoke matches, 119 gameplay scenarios, the Clay Visual Inspector, and video recording with the game's real audio.

## Docs
- `docs/ENGINE_DECISION.md`: why Three.js + Rapier and not Ballistica.
- `docs/research/ballistica-study.md`: what was studied in Ballistica, and the licence boundaries.
- `docs/AUDIO_LICENSES.md`: every sound source with its licence and required attribution.
- `docs/SKILLS_LOG.md`: the Claude Code skills used, with their origin, purpose and contribution.

`tools/port/py2js.py` is our Python→JavaScript porter used for that work.

Editable sources live in `assets_src/` (Blender `.blend` files and the original audio) and `tools/` (the scripts that rebuild every asset).
