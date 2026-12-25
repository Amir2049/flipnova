# 11.0: every character has his own things

The owner about 10.0: "now make the characters have things; the game has come close to the Brawl idea", and from four meanings chose: *the same thirteen, but each with his own normal attack, a quick special move of his own, a big move, and a different role.* Only the general idea of a cast with roles is shared with other games; nothing is taken from any of them.

One line holds it together: **choosing a fighter is choosing a way to play.** Until now everybody punched the same punch.

## What everybody has (`kits.js`, render-free)
| fighter | role | PUNCH | TAUNT: the quick move | only he |
|---|---|---|---|---|
| Titan | tank | IRON FISTS: three punches, the last one flattens | BELLY BUMP: a charge nothing stops | pushes hardly move him |
| Rayo | rusher | FLYING KNEE: every blow is a leap, three of them | SWITCHEROO: right through them, and behind | hits from behind hurt more |
| Cacto | shooter | THREE SPINES: a fan, all of them close up | LITTLE BROTHER: a small cactus that shoots too | thorns |
| Yeti | control | SNOWBALLS: they slow, the third freezes | SKATING RINK: they slide, he runs | cold, ink and bandages do nothing |
| Tornillo | control | SPRING FIST: one long heavy punch | TURBO: runs and punches nearly twice as fast | the first blow after a while does half |
| Hueso | shooter | FETCH!: the bone; a hit brings it straight back | FALL APART: a heap nothing can hit | up again in half the time |
| Croco | tank | CHOMP: heals him | DEATH ROLL: bites and throws over his back | faster when somebody near is weak |
| Gallo | rusher | PECK PECK: five a second, the fifth hurts | WAKE UP!: blows them away, stops their moves and shots | one flap in the air |
| Hongo | helper | SPORE POTS: lobbed over everything | GOOD MUSHROOM: heals whoever stands by it | heals when left alone |
| Pulpo | control | LONG SLAP: sweeps everybody in front | INK JET: away, and a puddle behind | weapons last longer |
| Buzo | helper | BUBBLES: slow ones that hang in the way | BUBBLE COAT: eats a blow, his friend gets one too | shots do half |
| Faraon | control | BANDAGE WHIP: the tip hurts twice as much and pulls | WRAP: ties their feet | the first knock-out does not count |
| Calabaza | shooter | HOT SEEDS: five at once, murder from close | SCARECROW: hop back, it bursts | fireproof, his strong hits burn |

- The big move (hold PUNCH) is the one each of them had already.
- **No new button.** TAUNT is the quick move when it is ready and a taunt while it is not; a finished taunt takes two seconds off the wait, so showing off is a choice. In 2 VS 2 it is the high five when the friend stands beside him and no enemy is near.
- Shots are counted: dots at the feet and on the phone's button. An empty hand is the shooter's weak moment.
- A mixed fighter takes the attack and the role from the **arms**, the quick move from the **legs**, the trait from the **body** and the big move from the **head**: 13 x 13 x 13 x 13 ways to play.
- Only in THE FIGHT and 2 VS 2 (`KIT.on`). Mini games, lessons, the road and the older modes keep the fists; `settings.kits = false` switches it off (a check of something else must do that; the scenarios do by default).
- Weapons fall about half as often there: with an attack of his own a weapon is a treat, not the fight.

## The review (skill gameplay-design-review, and the bar's "each skill its own verb")
- **Verb:** thirteen on PUNCH, thirteen on TAUNT; none is another one in a different colour. **Read:** each has its own model in the air (spine, snowball, bone, pot with a landing ring, bubble, seed), its own pose, a zone on the floor or a thing that stands there. **Decision:** which distance is mine, when is his hand empty, is his quick move back (the clock on every card shows it). **Counterplay:** shots can be sidestepped, eaten by a bubble coat, crowed away, halved by brass; the spring and the whip miss from close; the little cactus and the straw man can be kicked over; ice does nothing to fur.
- **Interactions:** shots set off the arenas' machines, push bombs and crates, hit a piñata; strong hits set off the cards (BOOM, COLD, HOT); reach, power and speed cards change them.
- **Engines:** everything goes through `takeHit`, effects and velocities. **Agency:** no dice.

## The look and the screens
`kitsFx.js` (models, sounds, dots), `kitPose.js` (a pose per style), `src/ui/kitUi.js`: the card where a fighter is chosen (role, three moves, trait), the clock of the quick move on every HUD card, the phone's fifth button with a picture, a word and a clock, one line at the bottom until a quick move has been used twice.

## Bots (`kitsAi.js`)
Each plays what he is: shooters keep to the middle of their range and step back while empty, the whip and the tentacle stay at the end of their reach, rushers go in and out, Titan fights as before (`duel.js`). They dodge shots, walk round straw men, kick over small cactuses, go to a friend's mushroom when weak. `skill` is how often and how soon.

## Found on the way
- SWITCHEROO shoved its victim up to eight metres (two bodies at 14 m/s). He now appears behind him instead.
- Measured shove of every attack on both engines: the same order, ODE about half as far on the ground (its floor holds better).

## Measured (bots, skill 0.7, every stage, software graphics; nobody real has played it)
- Unit tests 344/344. Scenarios with ODE 159/159, with Rapier 158/159 (`crate_footing`, an old failure). After the last change of numbers only the eight `kit_` ones were run again, on both engines.
- Balance, score a round (0 = always last, 4 people): 63 rounds after the first tuning 0.89 to 2.37 (Titan far ahead); last tuning, 67 rounds, **0.95 (Hueso) to 1.95 (Cacto)**, the other eleven 1.19 to 1.81. About 20 rounds a fighter: a difference of 0.4 can still be luck, and the order changes from run to run.
- A round: 52 s (median), 7.6 knock-outs, 35 hits with an own attack, 10 quick moves, 5 big moves. Weapons cause 18 % of the knock-outs (26 % before they were made rarer).
- 2 VS 2, 17 rounds before the last tuning: every fighter used his things; too few rounds to judge the balance there.
- Mixed fighters: 7 rounds, no errors; too few to judge their balance.
- Online, two pages with random buttons (the quick move too), mixed fighters in the brawl: brawl 41/41 and 2 VS 2 41/41 fingerprints equal. Four in a room, one drops out and comes back: pass.
- Rules p95 2.0 ms. On a x4 slowed processor, light picture: usually 66 ms between two pictures in the fight, the same as 10.0. Shaders made late: 0. Memory the same after two laps.

## Not known
A real phone and real people. Whether the names of thirteen quick moves are learned without reading.
