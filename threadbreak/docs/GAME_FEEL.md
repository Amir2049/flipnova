# What a blow looks and sounds like
- **Each blow has its own body, blade and arc** (`view/weaver.gd`: `match pl.id`, `SWEEP`). The blade is thread, stiff with speed, as long as the blow reaches and where the blow is. Look at all of them at once: `xvfb-run GODOT --path . --rendering-method gl_compatibility -s tools/poses.gd -- OUT.png`.
- **Standing still** 2 to 5 frames by weight, once per blow, never while one is running. Shake, zoom and sparks grow with the weight; the shake setting goes to zero.
- **The same signs always** (`view/signs.gd`): gold star and closing ring = press HIT when it closes; red = get away; coil round the arm = heavy blow winding up; thread between two pegs = trap; gold line under its life = balance.
- **The beast says it first with its body**: head back and down = horns, tail up like a scorpion = tail.
- In front of the beast he is drawn in front of it, and the camera comes closer when he fights on the floor beside it.
- New sounds: glint, guard, slip, wind, wound, horns, tail, trap. Sources in `audio/SOURCES.md`. No music. Nobody has judged them by ear yet.

## 2.0
- **The best moment to let go** is felt on the thread itself: it swells and turns gold. Letting go then: +15 %, a short sound, a longer trail. No word unless it was perfect.
- **A tied thread says how hard it pulls**: thin and calm, white and trembling, thick gold, red and fraying. It creaks.
- **Round ring = swing, square mark = only for tying.** A dashed line shows where the thread would go; a red cross says it cannot.
- 11 new sounds (tie, creak, strain, snap, spring, clang, chain, thud, steal), sources in `audio/SOURCES.md`. Nobody has judged them by ear. Loudness: train -21.5 LUFS, fight -17.6 LUFS with the style that ties most (0.9.1: -21.8, -19.3), peaks under -4.9 dBFS.

## 2.1
- When it falls three signs say what the last blow can be. They go away for good once he has done each three times.
- One gold word in a place. The bigger one stays, what hurt him always does.
- A loose part rattles and shows a square mark; the overdrive charge draws its way on the floor in red arrows; the thread that chokes the engine closes like a ring.
