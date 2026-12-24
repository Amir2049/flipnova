# Project Mayhem: Clay World

A claymation arena-brawl party game for 1–4 local players (keyboard ×2, gamepads, bots) or up to four friends online, in the browser.
**A brawl of clay.** One press on FIGHT and four fighters are in: the last one standing wins the round, three rounds win the match and **THE BELT**. Every round is on another arena, and every arena has a machine that works for whoever sets it off: ropes that throw you back, a train, a wrecking ball, a bull, cannons, stamps, a giant pinball table. Weapons fall from the sky, whoever is last picks the rule of the next round. MORE FIGHTS has 2 VS 2, KO RUSH, COLOSSUS and others; **MINI GAMES** has twenty different games of about half a minute.
The games: grab gems, throw people into the beast's mouth, be the beast, hold the lamp, hot potato, sumo, clay hockey, freeze tag, bomb rain, paint the ground, and ten more.
You wear the belt until somebody takes it, and a link lets a friend fight your fighter for it. Up to four friends play the same thing online.
Every game you win for the first time opens the parts of another creature: build your own fighter from the head, body, arms and legs of thirteen (28,561 of them before colours).
Phones get a light picture of their own: about a sixth of the triangles, no filters, the same rules.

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
- **MIZAN** (`mizan/`): automated play and inspection: smoke matches, 131 gameplay scenarios, the Clay Visual Inspector, and video recording with the game's real audio.

## Docs
- `docs/ENGINE_DECISION.md`: why Three.js + Rapier and not Ballistica.
- `docs/research/ballistica-study.md`: what was studied in Ballistica, and the licence boundaries.
- `docs/AUDIO_LICENSES.md`: every sound source with its licence and required attribution.
- `docs/SKILLS_LOG.md`: the Claude Code skills used, with their origin, purpose and contribution.

`tools/port/py2js.py` is our Python→JavaScript porter used for that work.

Editable sources live in `assets_src/` (Blender `.blend` files and the original audio) and `tools/` (the scripts that rebuild every asset).
