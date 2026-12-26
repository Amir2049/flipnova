# What a blow looks and sounds like
- **Each blow has its own body, blade and arc** (`view/weaver.gd`: `match pl.id`, `SWEEP`). The blade is thread, stiff with speed, as long as the blow reaches and where the blow is. Look at all of them at once: `xvfb-run GODOT --path . --rendering-method gl_compatibility -s tools/poses.gd -- OUT.png`.
- **Standing still** 2 to 5 frames by weight, once per blow, never while one is running. Shake, zoom and sparks grow with the weight; the shake setting goes to zero.
- **The same signs always** (`view/signs.gd`): gold star and closing ring = press HIT when it closes; red = get away; coil round the arm = heavy blow winding up; thread between two pegs = trap; gold line under its life = balance.
- **The beast says it first with its body**: head back and down = horns, tail up like a scorpion = tail.
- In front of the beast he is drawn in front of it, and the camera comes closer when he fights on the floor beside it.
- New sounds: glint, guard, slip, wind, wound, horns, tail, trap. Sources in `audio/SOURCES.md`. No music. Nobody has judged them by ear yet.
