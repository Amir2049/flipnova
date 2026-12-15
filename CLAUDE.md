# Project Mayhem: Clay World

This is a claymation arena-brawl party game: Three.js + Rapier, running in the browser, built with Vite. All game code lives in `mayhem/`.
`/index.html` at the repo root is an unrelated older game (FLIPNOVA); leave it alone.

## Hard rules
- **No music, of any kind.** SFX and non-musical ambience only, and only from sources whose licence has been verified. Log every source in `mayhem/docs/AUDIO_LICENSES.md`.
- **No AI-generated images or video** standing in for models, textures, backgrounds or animation. Assets are procedural or built in Blender from scripts.
- **No BombSquad/Ballistica assets.** Only its MIT code ideas and numbers are used; see `docs/research/ballistica-study.md`.
- Characters are adult clay wrestlers (El Relámpago, Titan), not kids or animals, and not likenesses of real people.
- Never report a test, screenshot or metric that the real game didn't produce.
- Downloaded archives are untrusted. Extract each one into its own folder, never run anything inside it, and use `python3 -I` for any Python that reads it.

## Commands (run in `mayhem/`)
- `npm run dev`: dev server on 127.0.0.1:5173. `?mizan=1` boots straight into the test API (`window.MIZAN`).
- `npm test`: unit tests (`node --test`).
- `npm run mizan:smoke`, `mizan:scenarios`, `mizan:inspect`: headless Playwright checks. Output goes to `out/` (git-ignored).
- `npm run build:arena`, `build:characters`: Blender 5.3 headless. Each takes about 2 minutes and writes `public/models/*.glb` plus the `.blend` sources.
- `npm run build:audio`: ffmpeg recipes in `tools/audio/build_audio.py` → `public/audio/`.
- `python3 -I tools/port/py2js.py file.py --map tools/port/ballistica_map.json -o out.js`: Python→JS porter (ast-based). Engine calls it cannot map are marked `TODO-PORT`; review those by hand.

## Layout
- `src/game/arenaLayout.json` is the single source of truth for the arena. Blender, the colliders and the AI all read it.
- `src/render/clayMaterial.js` is the clay shader. `src/render/stage.js` holds lights and post-processing.
- Coordinates: game is Y-up and the camera looks from +Z. Blender = (x, −z, y).

## Gotchas
- Headless Chromium renders through SwiftShader, so it's CPU WebGL: render timings there say nothing about GPU performance. `simMs` is valid.
- GLTFLoader strips dots from bone names: `upperarm.L` becomes `upperarmL`.
- Use `game.later()` for game timers, never `setTimeout`, because sim time can be paused or slowed.
- Project skills are in `.claude/skills/`. Where each came from and why it's used: `mayhem/docs/SKILLS_LOG.md`.
