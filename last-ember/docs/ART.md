# Art direction brief — The Last Ember

## Game frame

- **Player fantasy:** a small, fragile flame carrying light through dead, ash-covered ruins.
- **Core verbs:** run, jump, wall-jump, dash, slash, focus (heal).
- **Engine and renderer:** custom JavaScript with Canvas 2D. Characters and props are palette-locked pixel art: `art/sprites.json` is the source of truth, `art/build_sprites.py` turns it into `js/sprites.js`, and the game bakes each frame at load (1 px outline, mirrored copy, white hurt-flash copy). Effects (slash arc, glows, projectiles, particles) stay code-drawn. The tile layer is pre-rendered once. Lighting uses a 160×90 buffer that is scaled up.
- **Target platforms:** desktop browsers (keyboard or gamepad) and mobile browsers (touch).
- **Camera, view, facing:** side view. The camera clamps to each room. Characters face right by default and are mirrored to face left.
- **Native viewport and display scale:** 180 logical pixels tall. The width follows the screen (at least 15 tiles). The scale is screen height ÷ 180.
- **Typical asset size on screen:** 1 art pixel = 1 logical pixel (no mixed pixel density). The player sprite is 16×23 (hitbox 10×14), a husk 19×16, the boss 25×36 plus a 20 px cleaver (hitbox 26×34).

## Visual system

- **Shape language:**
  - The player: round and soft (the ember head).
  - Enemies: angular (helmets, spears, a cleaver).
  - Architecture: tall rectangles and spires.
- **Silhouette priorities:**
  1. The player's glowing head.
  2. Enemy eyes and visors, which flash when an attack is coming.
  3. Hazards: pale spike tips.
- **Value structure:**
  - Dark midground, darker background.
  - The only bright values are light sources: the ember, benches, shrines, projectiles.
- **Palette roles and swatches:**
  - Ember: `#ff6a2a` `#ffb35c` `#fff3c4`.
  - Cloak: `#2d2838`.
  - Scarf: `#b3402a`.
  - UI gold: `#ffcf6b`.
  - Zones:
    - Ash ruins: stone `#3a3f55`, edge `#8a93b8`.
    - Fungal roots: `#23434a`, glow `#4fe0c8`.
    - Throne: `#4a2f2a`, glow `#ff8a4a`.
- **Materials:**
  - Cut stone blocks with a 1-pixel mortar.
  - Moss or ember edges on the top faces.
  - Wooden planks with posts.
- **Edges:** a 1 px dark outline on every character and prop, tinted per material (warm brown under the ember, near-black under the cloak). Glow pixels (boss cracks) get no outline.
- **Lighting:**
  - Each zone has an ambient darkness level (0.5–0.7).
  - Lights are cut out of that darkness, and additive glows are drawn on top.
- **Detail density:** low on tiles, high on characters and interactables.
- **Motion character:**
  - Squash and stretch on jumps and landings.
  - The cloak and scarf flutter.
  - A flickering ember gives off sparks.
- **Exclusions:**
  - No characters, logos or level layouts from any existing game.
  - No white masks with horns.
  - No pure white except in hit flashes.

## Technical contract

- **Exported sprite size:** native 1×, frame size + 2 px for the outline. Player body frames are 18×25; attack, fall and dash frames are wider so the blade or trail fits. Each frame uses at most 24 colours (the most-used frame has 18).
- **Background:** transparent, alpha required.
- **Tiles:** 16×16 on one world tile grid.
- **Anchor:** bottom centre (feet).
- **Filtering:** nearest-neighbour for world pixels. The light and vignette buffers alone use smoothing.
- **Color space:** sRGB.
- **Budget:** at most 700 particles (pooled), at most 24 particle lights per frame.
- **Names and folders:** `docs/art/<id>.png` (exported by the test run), indexed in `asset-manifest.json`.

## Visual target

- **References:** `docs/contact-sheet.png`, built with `build_preview_sheet.py` from the exported sprites.
- **Hero seed:** `player_idle0`, approved first. Every other family uses its palette, outline and key light (top-left).
- **Do:** keep the ember head readable at 1×, and telegraph every attack with a brighter eye or visor, or a raised weapon (boss `bossRaise`, husk `huskWind`, spitter `spitAim`).
- **Don't:** use dark-on-dark enemies with no light accent. This happened once: the boss's brown robe merged into the throne background, so it was moved to cool slate (see `asset-manifest.json` decisions).
- **Gameplay capture:** `tests/shot-1280x720.png` (made by the test run).

## Pipeline

1. Edit pixels in `art/sprites.json`. Each palette letter maps to `[fill, outline]`; `.` is transparent. Parts stack into frames, and `{"over": part, "y": n}` overlays.
2. Preview: run `python3 art/preview.py art/sprites.json out.png` to get an 8× sheet over each zone's colours, plus native thumbnails.
3. Build: run `python3 art/build_sprites.py`. It writes `js/sprites.js`.
4. Verify: run `node tests/run.js`. It exports every frame to `docs/art/`, runs `asset_report.py` (alpha, colour cap, player size lock) and rebuilds `docs/contact-sheet.png`.
