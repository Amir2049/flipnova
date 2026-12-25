# 10.0: much more inside the match

The owner about 9.1: "it needs a lot of additions, it is boring", and then: "additions INSIDE the match". The warning from an earlier round stands: things thrown on a pile feel like filler. So everything here hangs on one line: **a match is about what you turn into**. In round one everybody is an ordinary fighter; by the last round nobody is.

## Clay cards (`cards.js`)
- Before every round of THE FIGHT and of 2 VS 2 everybody takes one card of three and keeps it for the whole match. They stack (the same card two or three times gets stronger) and they are seen: on the body, in the hand, and under the name on the HUD.
- Whoever has the fewest stars sees four cards. Catching up is a choice, never a gift.
- Every card is a verb, not a percentage: jump twice, float, turn to stone when standing still, spikes, clay moons, ram, explode, freeze, burn, bombs with babies, take them along when you go...
- BOOM FIST, COLD and HOT KNUCKLES work through **every** strong touch: a finisher, a slam, a moon, the ram, a dropkick, a thrown body, a weapon. That is why two cards make a third thing without anybody writing it. 23 pairs have a name; found ones are kept (`mayhem.pairs`) and shown as `???` until then.
- From round three on, every second round also has a rule of the round (twists.js); it is shown over the cards. The pick of the last one is gone from the two fights: he has his fourth card instead.
- Cards are not dealt in the mini games, the training, the road and the older modes.

## Moments (`moments.js`)
The first after 7.5 to 10 s, the next 9 to 13 s after the last one is over; one at a time, called out, as far from everybody as it can be, an arrow at the rim of the picture when it is outside.
| | what everybody wants | how it is fought for |
|---|---|---|
| PIÑATA | the last blow heals and readies the big move, the presents are for everybody | six blows; it swings and hits back |
| GOLDEN CLAY | a giant for ten seconds | every blow knocks gold (time) off him |
| EXTRA LIFE | a life; in 2 VS 2 it brings the mate back | two seconds alone in the ring; two sides stop it |
| GOLDEN CHICKEN | a card at once | it runs, gets tired, a blow stuns it |
| BIG BOMB | nobody | shove it, punch it, kick it at them, or over the edge |
| PRESENTS | weapons, health | the one that shivers bites |

## Moves for everybody (`stunts.js`), no new button
- **DROPKICK**: run, JUMP, PUNCH. Hits hard and hops back; a miss lies flat for half a second. JUMP and PUNCH almost together also work. The phone's button says KICK.
- **HUMAN CANNONBALL**: whoever is thrown knocks over the people he hits.
- 2 VS 2: **throw your mate** (aimed, he is not hurt), and a **HIGH FIVE**: both TAUNT side by side: 260 health each, the big move ready, stronger for 7 s; once in 14 s.

## The review (skill gameplay-design-review)
- **Verb:** all with the buttons there are. **Read:** cards are worn (horns, spikes, moons, hat, rings, bombs, boots, coloured fists, a pedestal of stone); a moment has a beam, a ring and its own model. **Decision:** which card against these three; go for the lump or for the one who goes for it. **Counterplay:** spikes and stone do nothing against throws and bombs; a golden giant shrinks when hit; a dropkick can be stepped aside. **Interactions:** cards meet bombs, slams, weapons, throws, ledges, presents. **Agency:** nothing that arrives decides anything by itself. **Engines:** velocities, effects and `takeHit` only. **Cost:** see below.
- `mayhem.pairs` is the only thing stored. `settings.cards` and `settings.moments` switch the two off (tests, comparisons).

## Bots (`aiExtras.js`)
Skill sets how often and how soon: they go for a moment unless two others are nearer, punch the piñata, get behind the big bomb, leave the present that shivers, dropkick out of a run (never towards the drop), use a second jump or the hat to get home, answer a mate's taunt with a high five, and choose cards that go with what they have.

## Measured (bots or scripts played, one computer, software graphics)
- Unit tests 326/326 (32 new). Scenarios 151/151 on ODE, 150/151 on Rapier (`crate_footing`, an old failure); 20 of them new.
- Length: a round of THE FIGHT with three random cards each: median 56 s, 2 VS 2: 57 s (five rounds each).
- A round has 2.2 to 2.4 moments, 2.6 to 3 dropkicks (two of three hit), 0.3 high fives (2 VS 2), 7 to 8 lives lost. No card or moment dominates how people go out: weapons first, then ghosts' pies, machines, fists.
- Cards (elimination, four equal bots, 25 % is even), 114 rounds before the tuning: magnet 46 %, rocket 41 %, bounce 37 % down to catapult 8 %, show-off 14 %, ram 15 %, armed 16 %. Changed after that: magnet reaches less far, SUPER BALL costs some health, the thief takes more, the ram, the catapult, the weapon and the show-off got stronger. 49 rounds after it: magnet 44 %, SECOND WIND 44 %, bounce 36 %, most between 17 and 35 %; feet 4 %, bombs and rocket 7 %, show-off 8 % (strengthened once more, not measured again). With 11 to 36 rounds a card these numbers swing by about ten points: enough to see that nothing wins alone, not enough to rank the cards.
- The belt: the first match won 3 of 3, the first defence 2 of 2, the seventh 0 of 2 (a bot's brain on the player). A match takes 3.3 to 7.7 minutes.
- Online, two pages: THE FIGHT 41/41 and 2 VS 2 41/41 fingerprints equal, over a draft, a rematch, back to the room, a friend who leaves; three friends with a cut line: PASS.
- Speed on a ×4 slowed processor, light picture: usually 66 ms between two pictures (9.1: 77 ms the day before), rules p95 1.5 to 2.7 ms at full speed. New shaders made late: 0 in the light picture, 1 in the full one.
- Found on the way: every bomb and every match left shapes on the graphics card (since long before 10.0). Seven fights: 76 → 159 shapes before, 75 → 87 now; with cards and moments on, 77 → 99, level from the fifth on.

## Not tested
A real phone, real people. Whether it is fun by hand.
