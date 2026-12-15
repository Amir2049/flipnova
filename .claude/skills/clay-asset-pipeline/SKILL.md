---
name: clay-asset-pipeline
description: Make or change a 3D asset for Project Mayhem (clay wrestler, arena piece, prop) with the scripted Blender clay pipeline, then check it in the clay shader. Use whenever a model, arena layout, prop, material colour or the clay look of Project Mayhem needs to change.
---
<!-- Origin: written for this project (Project Mayhem: Clay World). No third-party code. -->

# Clay asset pipeline (Project Mayhem)

Every model is **sculpted by script**. Never use AI images, and never use downloaded meshes.

1. **Sculpt from primitives.** Use the helpers in `mayhem/tools/blender/clay_lib.py`: `ball`, `cap`, `ell` and `box` lumps (plus negative lumps for grooves) → `sculpt_region()`. That runs metaball → voxel remesh → displace lumps → thumb presses → decimate.
   For exact shapes (the ring, the islands) build a closed mesh yourself (see `loft()` in `build_arena.py`) and pass it through `clay_finish()`.
2. **Colour** comes from the material name. `clay_material(name, hex, rough, kind)` sets `kind`: clay, gloss, glass or ground. The game rebuilds every material with `src/render/clayMaterial.js` and looks up overrides by name in `src/game/assets.js`.
3. **Vertex AO**: `bake_vertex_ao([...objects])`. Bake neighbouring pieces together so that contact shadows show up.
4. **Characters** need bones from `build_armature`, skinning from `skin_by_fields` (one bone per lump), and face shape keys (open, smile, frown, ooh) on the mouth.
5. **Arena**: edit `src/game/arenaLayout.json` first. It is the single source of truth: Blender places pieces from it, and `arena.js` builds colliders from it. Then `npm run build:arena`, which takes about 2.5 minutes.
6. **Verify**:
   - Run `npm test`. The layout tests check that spawns, props, posts and bridges sit on solid ground.
   - Run `node mizan/smoke.mjs` and look at the PNGs in `out/`.
   - For close-ups, run `node mizan/lookdev-shot.mjs --asset titan --views close,face,game`.
   - Judge the result from the actual game camera, not only close-ups. Flat colour on primitives, or a plastic sheen, counts as a failure.

Gotchas:
- Call `reset_scene()` before re-reading `bpy.context.scene`.
- Metaball surface radius is 0.5748 × the element radius (`SURF`).
- Pieces that overlap at the same height z-fight. Keep layers 1–3 cm apart.
