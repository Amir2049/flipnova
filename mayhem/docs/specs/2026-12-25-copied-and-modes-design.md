# 11.4: what is copied from Ballistica, and which modes stay (2026-12-25)

The owner: "what is copied, how much code, is it everything, what else should be copied? And sort out the modes, let us see which ones we do not need."

## 1. What is copied
Counted in the files, lines with comments and blank ones, on the day of 11.4.

| Theirs (MIT) | Lines | Ours | State |
|---|---|---|---|
| Open Dynamics Engine, the physics library they use | 59,180 | the same files, unmodified, compiled to `ode.wasm` | complete |
| their soft joint (`joint_fixed_ef`) | 387 | the same files | complete |
| the body of a fighter (`spaz_node.cc`, 8,082 lines, of which about 3,400 draw, make hair or set looks) | about 4,700 of rules | `spaz_core.cpp`, 1,584 lines | walking, running, jumping, balance, punch, pick up, throw, tumble, head bumps, ice, flying: in. Drawing and hair: not taken, ours is clay |
| `actor/` (spaz, bomb, bots, boxes, flags) | 8,776 | `fighter.js`, `items.js`, `powerups.js`, `ai.js`, `feel.js` | rules in; every bomb kind and all nine boxes in; text, score board, controls guide: our own |
| `game/`, eighteen games | 10,118 | `modes.js`, `modesObjective.js`, `modesCoop.js` | all eighteen have their rules here; ONSLAUGHT only with its first set of waves (theirs has ten) |
| the camera | | `camera.js` | in |

How much of our own game is that? `src/` has 20,200 lines. Fourteen files are mainly a port (2,378 lines, 8 % of the characters); seven more are part port, part
ours (3,372 lines, 12 %). So between a tenth and a fifth of our JavaScript comes from theirs, plus the C++ core, plus the physics library that we did not write at all.
Of the 1,196 lines of the C++ core that say something, 368 stand word for word in theirs; the rest is the same sums, written again.

Is it everything? No, and it should not be. All of Ballistica is 470,000 lines; most of that is an engine for windows, menus, accounts, networking and other people's
libraries, which a browser does not need. **What makes a fight a fight is in.** Not taken on purpose: their models, maps, characters, names, sounds and music (not under
the MIT licence, and the rule of this project), their menus, accounts and tournaments.

Still not here, small: the waves after the first set of ONSLAUGHT, the hopping bot (`BouncyBot`), Solo Mode (a team enters one after the other), settings of a game
such as time limits, a recording one can keep.
Taken in this version: **Epic Mode as a switch** (thirteen of their eighteen games have it as a setting; we had made a mode of it) and what was missing from LAST STAND (below).

## 2. The modes, measured
`node mizan/modes.mjs`: bots, the rules a player gets, three rounds of each of 36 modes and two of each of twenty mini games. A flight is 2.5 m or 1.3 m up. "Quiet" is
time in which nobody had been hit for four seconds, "wait" the time players spent out of the game. Bots, not people; few rounds; and a game about dodging is quiet when it
is played well, so the numbers were read together with what the game is.

| On the menu before | Blows a min | Flights a min | Quiet | Wait | Verdict |
|---|---|---|---|---|---|
| BRAWL | 67 | 27 | 4 % | 25 % | stays, the main game |
| 2 VS 2 | 63 | 24 | 0 % | 10 % | stays |
| OLD SCHOOL | 50 | 26 | 4 % | 17 % | stays: the original |
| SKY FIGHT | 34 | 12 | 34 % | 24 % | stays, mended (below) |
| KO RUSH | 58 | 25 | 0 % | 12 % | stays: nobody waits |
| COLOSSUS | 69 | 23 | 1 % | 4 % | stays: the only one of its kind |
| GIANT ROAD | 72 | 18 | 4 % | 4 % | stays: thirteen giants, alone or together |
| ONSLAUGHT | 71 | 20 | 16 % | 40 % | **off**: whoever falls waits for the next wave. LAST STAND takes its place |
| SLOW MOTION | 51 | 28 | 5 % | 18 % | **a switch** now, for any of the fights, in the lobby and online too |
| KING OF THE RING | 85 | 21 | 2 % | 7 % | **off**: all three rounds ran two minutes to the clock; as a mini game it is over in 40 s |
| FEED THE BEAST | 65 | 29 | 1 % | 11 % | **off**: it is a mini game already, and shorter there |

Eight fights instead of eleven; they fit a phone without scrolling. (12.0: KO RUSH and COLOSSUS went too, see `2026-12-25-two-and-a-belt-design.md`.)

**Mini games: seventeen instead of twenty.** Off the list: FREEZE TAG (31 % quiet, 7 flights a minute), JUMP THE PIN (a third of the falls are nobody's doing, 29 % waiting),
CATCH THE FLIES (GEM RUSH once more, with fewer flights). BOMB RAIN has the fewest flights of all but stays: it is about dodging. What was won in the three still counts.

**In no menu, before and after:** KEEP AWAY, CHOSEN ONE, CAPTURE THE FLAG, ASSAULT, CONQUEST, FOOTBALL, EGG HUNT, TARGET PRACTICE, RAISE YOUR BEAST, NINJA FIGHT, RUNAROUND
and the long versions of the mini games. Their rules are kept: the mini games are made of some, and online a mode is a number, its place in the list.
Their maps are no longer downloaded: 13 instead of 17, about 1.1 MB less of the packed models.

## 3. What was wrong and is mended
- **RUNAROUND could not begin**: its gate was kept in `this.start`, which is also the name of a hook that `game.js` calls. Nobody could reach it from a menu, and no test started it in the
  real game; now one does (`runaround_goes`).
- **SKY FIGHT**: a bot under the big land tried to go home through its floor, and the others did not look for him down there. One round had 96 seconds without a blow. He now
  leaves at the nearer end first (`sky_under`). Fourteen rounds after it: 25 to 53 s, the longest stretch without a blow 15 s.
- **LAST STAND**, now on the menu: flights, bumps and TNT as in the other fights; a keg at the back of the hill that is back after ten seconds, as in the original; friends
  do not hurt each other. *Departure*: three lives each, not one. With one, two bots of middling skill lasted 12 to 23 s; with three, 54 to 63 s.

## 4. Not known
No person has played it. The verdicts come from bots and from reading what each game asks for. If one of the three mini games is missed, it comes back by taking its name out of `OFF` in `minis.js`.
