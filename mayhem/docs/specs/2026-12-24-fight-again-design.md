# 9.0 THE FIGHT: arenas with machines, weapons, a clearer picture

Asked for by the owner: the mini games alone are not fun, bring the fighting back and make it more fun; the floors that
fall apart are not liked, make other arenas; keep the good mini games; better graphics.

## What the game is now
- **FIGHT** is the big button: a brawl for the belt. Last one standing wins a round, three rounds win the match, two lives.
- **MORE FIGHTS**: BRAWL, 2 VS 2, KO RUSH, COLOSSUS, KING OF THE RING, FEED THE BEAST, ONSLAUGHT, GIANT ROAD.
- **MINI GAMES** stay as they were, one button beside it.
- No floor breaks any more in any mode (`slabs.F.frozen`). `settings.solid = false` brings it back for the tests of `floor.js`.

## Arenas (`venues.js`, `machines.js`, `venue.js`, `render/venueSets.js`)
One solid floor and one machine each. A machine never decides alone: a fighter sets it off, it warns, he gets the credit.

| Arena | Machine | How a fighter uses it |
|---|---|---|
| THE BIG RING | ropes | run into them, fly back, the next punch is a lariat; a body hit hard goes over the top |
| CLAY STATION | train | the button calls it; bell and lights first |
| THE WRECKING YARD | wrecking ball | punch it at them; faster means harder |
| PINBALL | bumpers, flippers, a steel ball | knock people into them |
| THE BULL | bull | slap him, he charges where you point (nearest foe within 37 degrees), then he is dizzy |
| THE CLAY PIRATES | four cannons, a kraken | punch a cannon; the kraken shows where it will hit |
| THE STAMP FACTORY | three stamps | step on the button of that colour |
| THE CLAY ISLAND | the first arena | mushrooms, ropes, bridges |

Sudden death (45 s): hits count double and the machine hardly rests; in the ring the ropes come down.

## Weapons (`weapons.js`, `weaponsFx.js`, `armPose.js`)
Seven, one verb each: hammer flattens, bat sends flying, fish slaps, pan blocks from the front, plunger drags, lolly
freezes, tube fires a bomb and kicks back. Walk over one to take it, PUNCH uses it, GRAB throws it, a knock-out drops it.
All numbers are in `ARMS` and `ARM`. The modes where they fall: `ARMED`, and a mini game with `arms: true`.

## Round rules added
HAMMER TIME, ARMS RACE, MAD MACHINE (`twists.js`), offered only where weapons or a machine exist.

## The picture
- Fighters have light from behind on their edges in both pictures (`clayMaterial.js`, `liteClay.js`), a weaker vignette, a camera nearer to the one person playing.
- `render/glow.js`: a small blurred picture of the bright places. Before, sixteen looks round each pixel left sixteen faint copies of every bright spot.
- `render/marks.js`: hard hits leave clay in the victim's colour on the floor, one draw call.
- One word at a time over a head; what others do is small and only shown inside the picture.
- On a phone the clock stands in the corner, the cards are small and keep the health bar.
