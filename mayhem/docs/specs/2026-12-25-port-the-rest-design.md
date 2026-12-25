# 11.3: the rest of Ballistica (2026-12-25)

The owner, about 11.2: "keep porting, why only a part?" So: everything of a Ballistica fight that was still missing, read in its source (MIT), written for this
game, with our own names, clay looks and sounds. No art, map, character, name or music of theirs.

## What came over
| In Ballistica | Here | Where |
|---|---|---|
| a frozen body shatters when it is hit or falls hard (`spaz_node`, shatter) | the same impulse test in our copy of the core; ice pieces, a cry | `spaz_core.cpp`, `odeSpaz.js`, `fighter.js` `_iceBreaks` |
| boxes come as a set, lie 8 s, blink, a blast takes them, a curse is followed by a cure | three at a time in the plain fights, two where weapons fall too; at least 3 m apart | `game.js` `_boxes`, `items.js`, `FEEL.box` |
| what wears off warns before (icons over the head) | the same, on the card too | `fighter.js` `_wears`, `ui.js` `_worn` |
| a shield leaks | the same | `FEEL.shield` |
| the curse ticks and then blows him up | the same, faster and faster ticks | `fighter.js` `curseExplode`, `feelFx.js` `_tick` |
| a bomb can be punched away | the same | `items.js` `poke` |
| each bomb has its own blast, its light, the hot air over it | `BLAST` in `vfx.js`; a glow on the floor; ripples in the full picture only | `feelFx.js` `_light`, `_hot` |
| an announcer calls the countdown and what happened | 17 calls from Kenney's voice pack (CC0) | `src/ui/announcer.js` |
| cameras flash for the winner | the crowd's lamps | `feelFx.js` `_photos` |
| the plain fight: fists, bombs, boxes | OLD SCHOOL (`classic`): no own attacks, cards, surprises, weapons, traits or big moves | `modeCatalog.js` `plain`, `game.plain` |
| Epic Mode | SLOW MOTION (`epic`), half speed, drawn between two steps so it stays smooth | `game.slowMo`, `_ahead` |
| `DoFlyPress` and the side-on flying map | SKY FIGHT (`sky`) on an arena of our own | `sky.js`, `skyFx.js`, `VENUES.sky` |

## SKY FIGHT, the review
1. **Verb**: JUMP beats the wings, again and again or held. No new button. 2. **Read**: wings in the player's colour on every back; they beat when he does.
3. **Decision**: height is worth having (falling on somebody, bombs from above) but the way home over the gap is longer. 4. **Counterplay**: whoever hangs above you is
seen coming; bombs fall in a straight line. 5. **Interactions**: bombs, boxes, stars and flights, ice (wings do nothing in it), ghosts. 6. **Agency**: only the players;
the wind at the sides pushes back in. 7. **Engines**: the core's own beat on ODE, a push of the same size on Rapier. 8. **Cost**: below.

Departures from the original, on purpose: holding JUMP keeps beating (0.16 s apart; hammering a phone's glass hurts); holding the stick to one side leans the body, it
does not lay it flat (in the original one steers up at the same time, or sinks: measured, a man at full side stick fell 14 m in two seconds); an island does not bump
the head of somebody who only flew against it; no faster than 8.5 m/s upwards; whoever wins is carried home. Ice: 1.8 s of grace before it can break
(1 s there: ours take 1.3 s to topple and three in four broke by themselves). The picture brightens with a bomb 40 % as much as before, because the floor glows now.

## Measured (the real game, headless, bots; p95 taken alone)
- Unit tests 364 of 364. Scenarios: ODE 189 of 189; Rapier 188 of 189 (`crate_footing`, an old known one). Three of them (`slap_bowl`, `box_waves`, `feel_tnt`) failed at times because a bot walked
  through the test, a box was picked up, or the second barrel stood within reach of the first bomb; the scenarios were made strict about that, not the game softer.
- Online, two pages, 25 s each, brawl, 2 VS 2, OLD SCHOOL, SLOW MOTION, SKY FIGHT: 41 of 41 fingerprints equal in every one.
- SKY FIGHT on ODE, eight rounds: 15 to 54 s, in the air 90 to 96 % of the time, 2.2 to 2.9 beats a second, 2 to 11 flights a round; rules p95 1.5 to 2.2 ms. On Rapier 18 to 24 s.
- The brawl of a new player, 27 rounds: 22.0 flights a minute, 68.7 blows (11.2: 22.4 and 67.6). OLD SCHOOL, 13 rounds: 18.6 flights of 43.8 blows; somebody comes apart 2.1 times a minute.
- Thirteen fighters, 39 rounds: scores 1.00 to 2.09 (11.2: 1.00 to 2.10; 11 to 13 rounds each, so a rough picture).
- Shaders made during a fight: 0 in both pictures (one was: the robot's steel, in the full picture).

## Not taken
- The music and the orchestra hits: no music in this game. Their maps, characters and names.
- Their sticky-bomb and team-bot variants are old modes of ours already (`modes*.js`).

## Not known
Nobody has played this: bots and scripts did. Not tried on a real phone. Nobody has listened to the announcer in a fight; only length and loudness were measured. The graphics chip here
is a software one, so nothing above says how fast the picture is.
