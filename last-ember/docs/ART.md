# Art direction brief — The Last Ember

## Game frame

- **Player fantasy:** a small, fragile flame carrying light through dead, ash-covered ruins.
- **Core verbs:** run, jump, wall-jump, dash, slash, focus (heal).
- **Engine and renderer:** custom JavaScript with Canvas 2D. Sprites are drawn in code (`G.R.art` in `js/render.js`). The tile layer is pre-rendered once. Lighting uses a 160×90 buffer that is scaled up.
- **Target platforms:** desktop browsers (keyboard or gamepad) and mobile browsers (touch).
- **Camera, view, facing:** side view. The camera clamps to each room. Characters face right by default and are mirrored to face left.
- **Native viewport and display scale:** 180 logical pixels tall. The width follows the screen (at least 15 tiles). The scale is screen height ÷ 180.
- **Typical asset size on screen:** the player is 10×14 logical pixels (about 1 tile), a husk 12×20, the boss 26×34.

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
- **Edges:** no outlines. Silhouettes are separated by value and by light.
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

- **Exported sprite size:** 64×64 (player and enemies); 128×128 (boss).
- **Background:** transparent, alpha required.
- **Tiles:** 16×16 on one world tile grid.
- **Anchor:** bottom centre (feet).
- **Filtering:** nearest-neighbour for world pixels. The light and vignette buffers alone use smoothing.
- **Color space:** sRGB.
- **Budget:** at most 700 particles (pooled), at most 24 particle lights per frame.
- **Names and folders:** `docs/art/<id>.png` (exported by the test run), indexed in `asset-manifest.json`.

## Visual target

- **References:** `docs/contact-sheet.png`, built with `build_preview_sheet.py` from the exported sprites.
- **Do:** keep the ember head readable at 1×, and telegraph every attack with a brighter eye or visor.
- **Don't:** use dark-on-dark enemies with no light accent.
- **Gameplay capture:** `tests/shot-1280x720.png` (made by the test run).
