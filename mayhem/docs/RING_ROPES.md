# Ring ropes and the Gran Arena

Our own mechanic. Ballistica has no ring, so none of this comes from it.

## The map (Gran Arena)
`src/game/arenaLayout.json` is still the single source of truth.
- Main island: superellipse a 12.5 × b 9.0 (it used to be smaller).
- Two islets at x ±18.6, reached by plank bridges.
- The ring sits in the middle: half-size 3.4, mat 0.4 high. Its four corner posts are at ±2.7 from the ring centre (the unit test requires them to stand on the canvas).
- Spawns, crates and barrels, mushrooms, seesaws, pines, rocks and power-up zones are all placed for the bigger island.
- Blender (`npm run build:arena`), the Rapier and ODE colliders and the bots all read the same file.

## Ropes (`src/game/ropes.js`)
- Three clay ropes per side, rendered in-game (Blender builds no ropes), coloured teal, cream and red from the bottom up.
- **Slow: pass through.** Anything moving outward slower than `ropes.slowPass` (3.2 m/s) slips between the ropes. You can walk in and out of the ring.
- **Fast: rebound.** A running, thrown, punched or blasted fighter, or a crate, barrel or bomb, is flung back inward at `clamp(1.05·v, 5.5, 13)` m/s with an upward lift of 1.6 m/s.
- **Leaning on the rope.** For 0.7 s after a bounce, pushing outward against that same rope keeps pushing you back in, so holding forward can't sneak you through.
- **Over the top.** Anything higher than the top rope + 0.75 m flies over it. Bombs and big blasts can still throw people out of the ring.
- **Visual.** The rope bows like a tent at the hit point and wobbles back on a damped spring.
- **Events.** Each bounce logs a `rope` event, plays a lower-pitched `bounce_pad` sound, and gives a small camera punch.

## Checks (MIZAN scenarios)
- `rope_run`: running at the rope gives a rope hit, and the fighter ends inside the ring.
- `rope_walk`: walking out passes through with no rope hit.
- `rope_fling`: a KO'd fighter knocked at the rope bounces back inside.
