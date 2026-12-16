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

## Health is clay (mass)
A wrestler's health is how much clay they are made of. A HUD bar shows it, with a mark at the crumble line and another at the starting amount.
- **Numbers** (`MASS` in `clayDamage.js`):
  - start 1.0, max 1.8, crumble line 0.4;
  - HP = (mass − 0.4) / 0.6 × 1000, so a fresh wrestler still has 1000 HP;
  - every HP of damage takes off 0.0006 clay.
- **Lumps:**
  - the lost clay leaves as lumps, coloured like the wrestler: 1 lump per 0.03 or more of clay lost, up to 3 per hit, thrown along the hit;
  - anyone who touches a lump after it has landed (age > 0.6 s, |vy| < 1.5) absorbs it and grows; that includes the owner, who can take it back;
  - lumps last 16 s (blinking for the last 3 s) and are lost if they fall off the island.
- **Size:** bigger clay is bigger, heavier, stronger and slower.
  - Size goes with the cube root of the mass.
  - Punches are scaled by sqrt(mass).
  - Knock-back taken is scaled by mass^−0.7.
  - Stick speed is capped at mass^−0.4.
  - In ODE, `bsSpazSetMassScale` scales the head, torso, pelvis and roller masses.
- **Crumbling:**
  - the hit that takes a wrestler down to the crumble line (HP 0) crumbles them into 4 lumps (what is left above 0.1) and knocks them out for good;
  - a health pack refills to at least 1.0;
  - respawn resets the wrestler to 1.0.
- **Bots:** they walk to lumps within 2.8 m, or within 5 m when they are under 0.8, and bigger lumps count as closer.
- **Known gaps:**
  - ODE collision shapes are not resized, so only the look, mass, punch strength and knock-back change;
  - Rapier fighters keep their capsule size.
- **ODE mass probe** (`bsSpazSetMassScale`, all stable, run speed about 5.3 m/s at every scale):

| Mass × | Jump rise | Held above carrier | Thrown |
|---|---|---|---|
| 0.4 | 1.15 m | 0.91 m | 8.3 m |
| 1 | 0.45 m | 0.81 m | 3.62 m |
| 1.8 | 0.16 m | 0.66 m | 1.38 m |

## Checks
- **Mass scenarios** (both engines):
  - `clay_lumps_absorb`: 4 punches take 0.07–0.13 off the victim; clay in play stays exactly 2.000, and the attacker absorbs lumps (1.00 → 1.05–1.13).
  - `clay_crumble`: a wrestler at 0.43 crumbles into 5 lumps, is left with 0.10, and is KO'd.
  - `clay_heavy_light`:
    - knock-back peak speed is 0.41–0.48 m/s for a 0.6 victim and 0.19 m/s for a 1.7 victim;
    - damage is 54–71 from a 1.7 puncher and 32–39 from a 0.6 puncher.
- **Duel scan, 60 s, seeds 1–4:**
  - Rapier: 9–21 lumps a match, 5–15 absorbs, 0 crumbles.
  - ODE: 11–22 lumps a match, 5–13 absorbs, 1 crumble.
  - Mass ranged over 0.57–1.35; most eliminations are still falls.
- **MIZAN scenarios:** `clay_dent_punch`, `flatten_drop` and `blast_crater`.
  - With these: ODE 37/37, Rapier 36/37. The Rapier failure is `crate_footing`, an existing problem: a Rapier crate is pushed into the floor.
- **Scenario readings:**
  - a standing punch for 41–52 HP leaves a dent 0.018–0.019 deep, below the neck line (0.92), and a health pack removes it;
  - dropped from 4.6 m, the wrestler lands at 12.1–12.6 m/s, flattens to 0.78–0.86, cannot move while flat (0.00–0.01 m), and walks 1.54–1.56 m afterwards.

## Second tuning: making the clay readable in play
- **Why:** players reported that the clay had "no noticeable effect". In bot matches the mass only moved between 0.57 and 1.35, and with size going by the cube root, that difference couldn't be seen.
- **New numbers:**
  - mass: min 0.25, start 1.0, max 2.2, `perHp` 0.00075 (1 HP of damage still takes 1 HP off the meter);
  - size = mass^0.75, which exaggerates past true volume so it reads on screen;
  - punch = mass^0.8;
  - knock-back taken = 1/mass;
  - stick speed capped at mass^−0.5;
  - lumps are bigger;
  - the owner can't take back their own lump for its first 2.5 s, so the hitter can steal it.
  - ODE body mass is clamped to the probed-stable range 0.4–1.8.
- **Measured (ODE, MIZAN):**
  - `clay_sizes`: at 1.9 against 0.45, size ×1.62 against ×0.55, so 2.95 times as big;
  - `clay_heavy_light`: punch damage 84 from a 1.7 puncher, 33 from a 0.6 puncher;
  - duel scan, 4 seeds:
    - per-match mass ran from 0.37 to 1.21;
    - lumps stolen by the other wrestler: 4–7 per match;
    - lumps taken back by their owner: 0–2.
