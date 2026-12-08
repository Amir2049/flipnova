## Design Critique: Cloud Pirates battle screen (iteration 1 art)

### Overall Impression
The painted crew, ship and whale are charming, but the screen mixes two worlds: soft painted
sprites next to flat, thick-outlined code shapes. That clash, plus sizes that do not match, is
what reads as "not logical".

### Usability
| Finding | Severity | Recommendation |
|---|---|---|
| Enemies on the castle are ~20 px tall: the targets are the hardest thing to see | 🔴 Critical | Enemies about 1.6x larger; the castle scaled to them |
| Physics blocks are plain brown rectangles: you cannot tell wood from ice from iron, so you cannot plan a shot | 🔴 Critical | Painted material tiles: wood planks, glass/ice, riveted iron, each with a cracked state |
| The flying crew is a standing pose rotated in the air | 🟡 Moderate | Painted flying (curled / spread) poses for the shot |
| Two cannons on the ship (painted ports + code cannon) | 🟢 Minor | One clear brass cannon on the deck |

### Visual Hierarchy
- **What draws the eye first**: the huge ship sails at left. It should be the target castle.
- **Reading flow**: ship → empty sky → small castle. Too much empty middle.
- **Emphasis**: the ship takes 45% of the height; the crew queue on its deck is tiny.

### Consistency
| Element | Issue | Recommendation |
|---|---|---|
| Rendering | Painted sprites vs flat vector castles, balloons, islands, clouds with black outlines | Everything painted: background painting, painted castle parts, balloon |
| Scale | Ship huge, captain smaller than the cannon, enemies tiny | One scale rule: a crew member ≈ a castle block ≈ an enemy |
| HUD | Dark purple panels and buttons from the old dusk theme on a bright day sky | Warm wood-and-parchment panels, round wooden buttons |
| Background | Flat sun disc, flat islands, faint whale | One painted sky with layered cloud islands |

### Accessibility
- **Color contrast**: HUD text on purple passes; the hint ribbon passes.
- **Touch targets**: climb/sink buttons 72 px, crew bubbles 60 px: fine.
- **Text readability**: fine.

### What Works Well
- The crew and foe character art is appealing, readable and clearly its own.
- The bright day sky already lifts the mood.

### Priority Recommendations
1. **One rendering style**: painted background, painted castle blocks and balloon, no black-outlined code shapes in the cartoon look.
2. **One scale**: smaller ship, bigger enemies and blocks, crew queue readable on deck.
3. **Painted materials with damage states**, so every shot is readable.
4. **HUD reskin** in wood and parchment to match the ship.
