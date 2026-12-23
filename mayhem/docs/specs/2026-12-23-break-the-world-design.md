# 6.0: BREAK THE WORLD

**Why.** The owner asked for something radical and fun instead of one more small layer. Until 5.0 the ground was a stage set: it
looked different from map to map and never took part in the fight. Now it is the third player. It is made of clay slabs, it
breaks under what you do, and every belt fight is in a different place.

## The rules (floor.js, render-free)
- A stage is cut into 27 to 29 slabs. Each is whole, cracked, shaking (0.7 s), gone, or growing back (0.9 s).
- **A blow cracks a slab, the next one drops it.** A slam, a stomp, a bomb close by, a big move, a body thrown down hard. A bomb
  right on a slab drops it at once, after the shake.
- **The middle never breaks** (centres within 2.7 m). There is always somewhere to stand, and it is where the clay well is.
- **A colossus is heavy.** When he is born the floor around him cracks (5.2 m); a whole slab cracks after 1.3 s of him, a cracked
  one drops 0.55 s later. When he comes apart the cracks close and up to five slabs grow back.
- A piece that no longer touches the middle falls (CUT OFF!). Hands on a falling rim let go. Whoever broke it gets the credit.

The rhythm this gives a round: whole floor, somebody grows, the world cracks, everybody hunts him over what is left, he falls, the
world closes. No dice and no clock: every hole was made by somebody.

## Six stages (stages.js), each with one rule of its own
| Stage | Rule |
|---|---|
| THE CAKE | none: it teaches the floor. The first title fight is always here |
| THE VOLCANO | every 8 s it shoots at whoever has the most clay, 1.6 s of warning |
| THE JELLY | lands bounce; hold JUMP and it throws you higher |
| THE ICEBERG | slippery; what broke freezes over again after 9 s |
| THE MOON | gravity 9 instead of 20 |
| THE WORM'S DESERT | the worm runs under the floor to whoever is nearest the edge |

All of it is procedural: slabs, layers, icing, folk on the stands, candles, worm. The six stages added no files to the download.

## The belt goes round the world
Every title fight is on the next stage, won or lost. The card before it names the place and its rule. A win stamps the stage; all
six make a WORLD CHAMPION. Old saves keep their belt and start the tour at whatever stage their number of fights points to.

## What the bots had to learn (ai.js)
They see a shaking slab as gone and leave it after a human moment; a giant treats cracked slabs as gone too; standing next to
somebody on a cracked slab they jump on it. **Easy giants are clumsy**: they walk wherever you are and the floor gives way.

## Measured (bots only; "you" is a bot of skill 0.45. `node mizan/beltbalance.mjs`)
| Fight | wins |
|---|---|
| first, before tuning | 6 of 12 |
| first, rivals show off more | 10 of 15 |
| first, clumsy giants as well | 14 of 15 (4 of 5 on the final rules) |
| first defence, final rules | 5 of 6 |
| seventh defence, final rules | 2 of 6 |

Small samples: they say "gentle at first, hard later", not more. A round of four bots lasts about 48 s (3.0: 66 s).

## Two engines
ODE's space ignores a disabled geom, so slabs carry an `off` flag that the contact callback skips (`bsStaticEnable`). Rapier disables
the colliders. The state of all slabs is in the online fingerprint. Running over the seams does not move the feet by more than 1 cm
in ODE, 10 cm in Rapier. Ice slides much further in ODE (the engine everybody plays on) than in Rapier (the reserve).

## Not known
Whether it is fun: nobody has played it by hand yet. Not tried on a real phone or a real graphics card.
