# Techniques with a name (0.4)
The owner saw a video in which each improvement of a picture was one English term, and asked to have the ones that suit THREADBREAK found and added. Only the picture changed: nothing in `sim/`, no new move, mode or button. Side by side, same moments of the same fight: `captures/before_after_04.jpg`.

| Name | What it means | Where |
|---|---|---|
| Skid marks (trail decals) | wheels that slip leave dark lines; they wear off after 16 s | `view/marks.gd` `skids`, `shaders/skid.gdshader` |
| Impact decals | cracks and a hot dent where he strikes the wall or the floor | `scar`, `shaders/scar.gdshader` |
| Impact debris | pieces fly, bounce, lie still, and jump again when he rolls through | `debris`, `_fall`, `_kick` |
| Detachable parts | the red plates really come off and stay lying at the back | `tear`; `_part` in `view/beast.gd` |
| Damage states | he spits sparks where the plates were, more in the last part | `main.gd` `_show` |
| Secondary motion | lamps and cables are springs that swing on after a blow | `view/place.gd` `sway`, `ropes`, `struck` |
| Heat haze (distortion) | the picture trembles behind hot air (chimney, burning floor) | `_air`, `shaders/haze.gdshader` |
| Dust motes | specks that hang in the light; the graphics chip moves them alone | `shaders/motes.gdshader` |
| Volumetric beam | the head lamp's light can be seen; it goes red before a charge | kind 3 in `shaders/glow.gdshader`, `beam` |
| Impact light | a blow lights up the hall for a moment | `light` |
| Heat glow (black body) | the horn tips glow after rubbing and cool slowly | `heat`, `tip` in `view/beast.gd` |
| Normal / bump relief | chips, scratches and rust lie deeper or higher | `relief` in `shaders/metal.gdshader` |
| Ribbon trail | a band behind the hero that is as long as he is fast | `_trail` |
| Colour script | each part of the fight has its own light; cold and calm after the win | `SCRIPT` in `view/place.gd` |
| Gradient mapping | fire = moving noise looked up in a row of colours; replaces the cones | `shaders/fire.gdshader` |
| Ambient occlusion (SSAO) | darker where things meet; ULTRA only, and hardly to be seen by eye | `_paint` in `main.gd` |

Kept to the rule of the look: cyan = thread, red = danger. Hot pieces therefore glow amber, not red, because they hurt nobody.

## Left out
- The engine's own **decals** and **volumetric fog**: they do not exist in the Compatibility renderer, the one that runs on the web and on phones. Marks and cracks are thin plates instead, the beam is one plate.
- Gerstner waves, buoyancy, caustics, depth absorption, wake foam: water. There is none here.
- Motion blur, depth of field, lens flare: they would blur or outshine the thread.
- Already there since 0.3: ACES tone mapping, soft shadows, PBR metal, rim light, fog in depth, screen shake, hit-stop.

## Cost
Drawn by the processor (no graphics chip here): only for comparing, says nothing about a phone. `tools/perf.sh`, 90 frames, one run each.

| Picture | 0.3 median | 0.4 median |
|---|---|---|
| HIGH, 1280×720 | 200.5 ms | 207.8 ms |
| MEDIUM, 844×390 | 46.8 ms | 49.4 ms |
| LOW, 844×390 | 34.0 ms | 37.7 ms |

Haze runs at HIGH and ULTRA only, motes not at the two lowest steps, SSAO at ULTRA only.

## Not known
Not tried on a real phone; no new sounds; the player in the pictures is the pilot (rules), not a person.

## Sources
- Which effects each renderer has: https://docs.godotengine.org/en/4.6/tutorials/rendering/renderers.html
- Names of effects: https://vfxdoc.readthedocs.io/en/latest/vfx/lexicon/
- Hand-placed decals, light and reflections in a side-view game: https://blog.playdead.com/articles/the_lighting_of_inside/lighting_of_inside.html
