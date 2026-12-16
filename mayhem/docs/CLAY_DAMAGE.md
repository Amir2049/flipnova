# Clay damage: the clay keeps the marks of the fight

This is our own idea; nothing here comes from Ballistica. Damage shows on the clay itself.

## Dents (`src/game/clayDamage.js`, `src/render/clayMaterial.js` with the `fx` option)
- **Where a dent lands:** every hit that carries a world point (`takeHit(..., { at })`) presses a dent in at the nearest skinned vertex. The point comes from the fist for punches, the blast centre for bombs, and the crate for impacts.
  - Only vertices weighted to the hips, spine, chest, upper arms and thighs count. Fists are held up in front, so without this rule the nearest vertex to a chest hit is often a hand.
  - The dent is stored in the skin's bind space, so it stays put as the puppet moves. All character meshes share one bind space; every `bindMatrix` is the identity.
- **How the shader draws it:** it moves each vertex inward along its normal: depth × (1 − d²/r²)². The hollow is darkened, and its slope is added to the bump normal.
  - Dents fade out below the neck line, because the face's thin layers (eyes, mask, brows) pushed through each other when dented.
- **Size:** depth 0.015 + 0.045·k and radius 0.075 + 0.055·k, with k = damage / 600 (capped at 1). A blast dent is 1.5× wider.
  - A hit within 0.6 r of an old dent deepens that dent instead, up to 0.08.
  - There are 12 dent slots per character. When all are used, a new hit merges into the nearest dent.
- **Healing and respawn:** a health pack (`applyPowerup` 'health') smooths the dents out over about half a second. A respawn starts with clean clay.

## Flattened on hard landings
- **Splat:** a landing at 7.5 m/s or faster squashes the puppet flat. The squash is a world-space matrix about the lowest point of the body, so it works standing up or lying down. Height goes down to 42% and width spreads to keep the volume.
- **Stun:** from 9.5 m/s the wrestler is also stunned while flat (0.3–0.9 s with speed), then springs back with an under-damped wobble (about 1.3 s).
- **Respawn drop:** the respawn drop lands at 12 m/s. It gets a short splat with no stun.
- **Why these thresholds:** landing speeds measured in bot fights (ODE, 4 seeds) were 5–7 m/s walking off the ring, 5.7–9 m/s for thrown or blown-up fighters, and 12 m/s for the respawn drop.
- **Known gap:** shadows keep the unsquashed shape, because the shadow depth pass does not run the clay shader.

## Blast craters in the ground
- **What triggers one:** a bomb that goes off within 1 m of the island top, on the island, leaves a crater: radius 0.75 × the blast's radius multiplier, depth 0.16.
  - It is drawn on the grass and earth materials: a darker bowl, a lighter pushed-up rim, and the slope added to the normal.
  - The slope is capped, and the normal is kept facing the camera; the uncapped version drew black crescents on the rim.
- **Limits:** there are 16 crater slots (the oldest is replaced), and a new match clears them.
- **Shading only:** the colliders do not change, so you walk over a crater flat.

## Checks
- **MIZAN scenarios:** `clay_dent_punch`, `flatten_drop` and `blast_crater`.
  - With these: ODE 37/37, Rapier 36/37. The Rapier failure is `crate_footing`, an existing problem: a Rapier crate is pushed into the floor.
- **Scenario readings:**
  - a standing punch for 41–52 HP leaves a dent 0.018–0.019 deep, below the neck line (0.92), and a health pack removes it;
  - dropped from 4.6 m, the wrestler lands at 12.1–12.6 m/s, flattens to 0.78–0.86, cannot move while flat (0.00–0.01 m), and walks 1.54–1.56 m afterwards.

## Tried and removed: health as clay mass
- **What it was:** commits c8dcdea and a60a0ac.
  - Health was the amount of clay a wrestler was made of.
  - Punches knocked off lumps that anyone could absorb.
  - Size, weight and punch strength followed the mass.
- **Why it was removed:** in play it did not matter.
  - Most eliminations are falls off the island, not running out of clay.
  - Respawn reset the mass to the start value.
  - The player's verdict after trying it was that it felt pointless.
- **What stays:** dents, flattening and craters. They are for looks only and do not change play.
