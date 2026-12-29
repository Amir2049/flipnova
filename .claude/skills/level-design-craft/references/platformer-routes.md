# Platformers and Jump Puzzles: What to Load, Write and Check

Read first for any platformer, jump sequence, traversal route or movement map. Script paths are relative to the skill folder.

Pick the row for what you're building and load its files; add the genre guide and `verticality.md` only when the level also needs them (a soulslike area, more than one floor). Present no layout until its checker passes; if the checker has no model for your move (launch into glide, momentum, swimming), a scripted play-through of the real build is the check instead. A single sequence needs the spec and an ordered list of beats; a full level also gets the beat chart.

| Building… | Load | Write | Check |
|---|---|---|---|
| 2D tile level | [platformer-craft.md](platformer-craft.md), [platformer-metrics.md](platformer-metrics.md), [platformer-checks.md](platformer-checks.md); [platformer-camera.md](platformer-camera.md) for scrolling or framing | [assets/movement-kit.md](../assets/movement-kit.md) → concept and four beats → rhythm groups → ruled grid | `grid_lint.py` → `platformer_reach.py` (`--teaches`) → `beat_lint.py` |
| 3D jump sequence, traversal route, climbing level; a 2D level that isn't a tile map | [platformer-3d.md](platformer-3d.md) (readability, depth, camera, failure models, link table) | [assets/jump-sequence-spec.md](../assets/jump-sequence-spec.md) tables; section and plan views | `jump_links.py` (`--teaches`) |
| Free-form 2D or 3D you are building now, with movers, companions, changing gravity or other rules the checkers don't model | [build-look-play.md](build-look-play.md); platformer-craft.md for ideas | movement numbers in one place in the code, platforms as data | Measure the real jump in the running build (height, distance, at each gravity), keep required gaps ≤ 75% of it, then finish the route with a `web_play.js bot`. This replaces the checker, not the check |
| Hidden detour, optional jumping puzzle, challenge chamber, puzzle-platforming, ability-gated route, movement map (KZ, surf, obby, Celeste-mod style) | [jump-puzzles.md](jump-puzzles.md), plus platformer-3d.md for 3D | the spec, header first: type, Think/Do, target tier, reward, discovery | `jump_links.py` |

If your level has a rule of its own (tiles that exist only in light, a thrown tool, movers), start from the third row even on a tile map.

Worked example (spec → checker failure → fix → pass): [assets/example-jump-sequence.md](../assets/example-jump-sequence.md).

Gotchas:
- **Challenge before geometry.** Name the concept, the Think/Do label, the failure model and the reward first; a list of jumps with no reason to exist is the typical weak answer.
- **Numbers, not adjectives.** Every jump gets gap, rise, move and % of that move. "A tricky jump across the beams" is not a spec.
- **Bands.** No critical jump above 90% of the move; depth-axis jumps (into the screen) ≤ 75% with landings ≥ 3 × player width; nothing usable at 100–130% (it looks makeable); teasers ≥ 130%.
- **Headroom.** An overhang above the take-off or along the arc cuts the jump short: keep jump height + player height clear, and check it in the running build.
- **The real limit is longer than the stated jump.** Player width and coyote time stretch it (a 5-tile jump at 9 tiles/s with 0.1 s of coyote can clear about 6.4), so a gap meant to be impossible needs that added, and a required one must not rely on it.
- **Goal before path.** The reward or exit is seen before the route; one take-off cue per hidden route; no blind critical jumps; optional puzzles get a vantage and one in-world hint.
- **Every miss has a stated cost**, every respawn sits before every one-way link, and sequences longer than a few jumps get checkpoints. Falls stay clear (±10%) of the damage and lethal heights.
- **Check what you didn't list.** Unlisted pairs within jumping range are skips; the checker's skip scan finds them when nodes have coordinates.
- **Harder = more chaining, techniques and timing**, not wider gaps or more length. Movement-map tiers move several dials at once (jump-puzzles.md §7).
- **Keep thinking and doing apart** on the critical path, and never change the physics for one section.
- **Optional content loops back** and never blocks the ending; observation earns upgrades, pure-skill puzzles earn vistas, cosmetics or achievements.
- **Lifts, movers, enemies and the camera aren't modelled** by any script: give their timing in seconds and list them as playtest risks.
