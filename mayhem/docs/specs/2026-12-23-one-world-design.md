# 6.1: one game, evened out, full of small things

The owner asked for three things: balance between everything the versions added, fun in every corner, and a great many small details.

## One game
The breaking floor (6.0) was only under COLOSSUS. Now the older parts use it too:
- **Eight classic modes travel.** Elimination, Deathmatch, Meteor Shower, Keep Away, Chosen One, Hot Clay, Freeze Tag and Balloon Brawl
  start on their own map, then every round is on another stage (`ROUNDS` in `modeCatalog.js`). The playlist of mini games does the same.
- **The floor follows the mode.** Where people come back to life a fallen slab grows again (9 to 12 s); where a life is a life it stays gone.
  Sudden death cracks the whole floor.
- **The volcano shoots at whoever is ahead**: most clay in COLOSSUS, most points, lives or health elsewhere.
- **Three giants moved**: the Yeti to the iceberg, Faraon to the desert, Calabaza to the volcano. A road giant does not break the floor by weight.

## Evened out
Bots only, four of them, 90 s rounds, `node mizan/castbalance.mjs`. "Share" is the part of all clay a fighter holds on average; a fair share is 25 %.

| | best | worst | rounds |
|---|---|---|---|
| before | Croco 30.9 | Buzo 21.0 | 39 |
| after | Titan 27.1 | Pulpo 20.7 | 48 |

Pulpo got a little more weight and speed after that and was not measured again. With 15 rounds a fighter a point or two is chance.
The Diver's bubble and the Wizard's spores now squeeze clay out of whoever is in them: their moves used to cost the victim nothing in COLOSSUS.
Title fights, a bot of skill 0.45 as "you": first fight 4 of 6 won, first defence 6 of 6, seventh 2 of 6. Calabaza was easier on the volcano
(5 of 5, in 32 to 57 s, against 2 of 3 on his old map), so he has three lumps more: 6 of 6 since, in 61 to 97 s of the 100. Bots, small samples.

## The small things (`src/render/stageBits.js`, the crowd in `stageSets.js`)
Looks and sounds only. They read the match and never touch it, so two friends online may see different fish.
- **Who lives there**: bees, a rubber duck and balloons at the cake; lava fish and bats; leaping fish, a whale that breathes, a penguin on its own floe and gulls;
  a UFO, a lost astronaut and shooting stars; gummy fish, a gummy worm and bubbles; tumbleweeds, vultures and dust devils. The old maps have butterflies, gulls, a hot air
  balloon, bats, vultures or bees. Every place was chosen by measuring what the game's camera really shows (`mizan/bitsshot.mjs`).
- **The ground remembers**: footprints that fade (they glow on the volcano), dust the colour of the place, jelly that gives under a foot, slabs that dip when somebody lands,
  cracked slabs that trickle, crumbs that float after a slab went under, rings and splashes on the sea.
- **Bodies**: breath in the cold, sweat at the volcano, dripping after a fall into the sea.
- **The crowd**: looks at the giant, or at whoever hangs by the fingers; stretches when somebody falls; does the wave when a giant falls; ducks when the worm hunts; leans back from a blast;
  waves flags in the colour of whoever is close to 20; throws confetti in the winner's colour; one of them faints at a giant; one nods off when nothing happens.
- **Things**: ribbons, snow, sand, sweets, embers or an aerial on the crates and barrels; candles blow out and light again; the flag on the iceberg waves; the crater smokes.
- **Sound**: steps sound like the ground they are on, the wind is as loud as the place. No new files, no music.
- **The portraits live**: they flinch, see stars, swing with a hanging fighter, go grey, and a won round drops its star in. The clock beats in the last ten seconds and ticks in the last five.

## Not known
Nobody has played it by hand. Not tried on a real phone or a real graphics card.
