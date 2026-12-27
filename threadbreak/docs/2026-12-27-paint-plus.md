# 3.5: two more looks, CINEMATIC and PAINT+

Both are separate steps of DRAWN AS (SETTINGS and pause; `--art=cinematic`, `--art=paint+`). PAPER stays the first one, the older looks were not changed, no file in `sim/` changed.

## CINEMATIC (the owner's "Cinematic Painted Action": 60 paint, 30 shadow, 10 comic)
`view/cine.gd`, `shaders/cine*.gdshader`: painted surfaces, evening light and a dark frame, ink only on the hero and at a blow. Median of a frame at PICTURE LOW, processor graphics: 35 to 37 ms backstage, PAINT 34 to 39.

## PAINT+ (the owner's "visual overhaul")
A town that made puppets, built anew and not painted over the boxes.

| Asked | What it is now | Where |
|---|---|---|
| Environment | 61 pieces from a Blender script: brick shop fronts, a theatre, clock tower, domes, giant reels, a sewing machine, shears, looms, marionettes, winches. They hide the old boxes, floors and edges stay where the rules have them | `tools/blender/world.py`, `models/world.glb`, `view/plus.gd` |
| Materials | sixteen in one shader (brick, slate, wood, iron, copper, gold, porcelain, velvet, cloth, glass, rope ...): pattern, brush strokes, wear on edges, soot, rust, what each mirrors | `shaders/plus.gdshader`; far away `plus_town.gdshader` |
| Light, air | low golden sun with shadows, cool shade, shafts, moving painted clouds, smoke, steam, dust, wheels turning far behind | `plus_far`, `plus_beam`, `plus_air` |
| The king | same joints, richer parts: eyelids, rouge, embroidery, pearls, medals, hinges on each finger, puffed sleeves. What the ropes lose shows on him: cracks and missing shards in the porcelain, burst seams in the velvet, dull gold | `tools/blender/king.py -- OUT.glb plus`, `models/king_plus.glb`, `hurt` |
| The hero | two scarf tails with a movement of their own, a dry brush stroke behind him when he is quick | `view/plus_fx.gd` |
| Thread, blows | beads of light run down the thread (gold when it is worth letting go), strokes where it takes hold, rings, splinters of what was really hit | `view/plus_fx.gd`, `plus_wave.gdshader` |
| Camera | leans a little into a swing, opens with speed, leans in when a rope is cut. ZOOM OFF = nothing of it | `_eye` in `view/plus.gd` |
| Screen | lives are spools, the chain is a paper ticket, the ropes hang under a pelmet, hints on a paper band, wooden boards in the menus. Same places and meanings | `view/hud_plus.gd`, `dress()` in `hud.gd` and `menu.gd` |

Fonts: Sancreek, Londrina Solid (OFL, texts in `fonts/`).

### What it costs (processor graphics, PICTURE LOW, 960x540; only for comparing)
| Place | PAINT | PAINT+ first | PAINT+ now |
|---|---|---|---|
| Hall | 54.6 ms | 85.9 | 60.9 |
| Roofs | 34.1 | 61.9 | 47.1 |
| Backstage | 35.1 | 53.2 | 42.4 |

What brought it down: one simpler shader without shadows for everything far (`TOWN`), the screen drawn again only when something on it changed (`Sheet` in `hud_plus.gd`, about 150 draw calls less), coarser far meshes and less smoke on weak devices (`tier`). Everything that flies is made once (20 splinters of a kind, six rings). First look behind the curtain (`first`), so that the first blow does not stop the picture.

**60 pictures a second on a phone is not proven**: there is no phone here. PICTURE AUTO steps down by itself when a device does not hold it.

### Checked
looks 23 of 23, start 18, thumbs 18, words 19, puppets 24, train 27, king 45, motion 117, two 74, parts 88; seen and bars without a FAIL. Everything pressed without a plan in eight places, 25 s each: no script error. A whole fight at 844x390 with the pilot: nothing that threatens outside the picture, as in PAINT. Also run in Chromium from the one-file game.

### Weak points
- Processor graphics and a pilot stood in for a phone and a player.
- A chain, a rope and a face at the top of the hall still share the place with the king's three ropes.
- The far reels are plain when one looks for long.
- Bigger to download: web file 19.0 MB, small Android 33.1 MB (3.0: 13.5 and 28.5).

## Skills held against the result
`game-visuals` (nothing behind may be brighter than the thread: gold wheels in the chimney became iron), `godot-shaders`, `godot-3d-essentials`, `stylized-character` and `blender-image-to-3d` (silhouette first, then parts), `game-feel` (splinters say what was hit, ZOOM and FLASHES obeyed), `camera-systems` (never nearer, nothing threatening outside), `game-ui-ux` and `design:accessibility-review` (a lost life is an empty spool, not only a colour; the thumb never on the words), `performance-optimization` (measure, find the one thing, measure again), `game-detail-bar`, `godot-gdscript-headless-testing`, `superpowers:verification-before-completion`. None was newly called in this version. Connected tools that make pictures or models with AI were left alone: the rule of this project.
