# Three beast games: BE THE BEAST, BEAST WISHES, RAISE YOUR BEAST

## Why
The user, after 7.0: "You don't have to change every match. Make many shapes of the beast. Find one huge, fair idea first." The ideas session (`2026-12-24-ideas-session.md`) ended with three; asked which, the user wanted all three. So the matches have different goals, and the older games stay as they were. FEED THE BEAST is still first in the lobby; the fights for the belt are BEAST WISHES now, because its six worlds have six goals.

## BE THE BEAST (`bebeast.js`, `bebeastFx.js`)
Everybody has one turn as the monster, for the same time; whoever is last goes first. Stick: along the rim. Hold PUNCH: aim, a stripe on the floor shows where; let go: bite. A bite that misses leaves the chin stuck: a fist on it is a tooth and a point. GRAB: this beast's own trick, always with a warning (`tricks.js`: SLURP, FIRE BREATH, FLASH, TUSKS, BEAM, TONGUE). Most points after everybody's turn wins.

## BEAST WISHES (`wishes.js`, `wishesFx.js`)
The cloud beside his head shows what he wants. Numbers in `WISH`.

| World | Beast | Wish | First to |
|---|---|---|---|
| cake | GOBBLER | the one he is thinking of: 3 points, anybody else 1; who outlives it has a point | 13 |
| volcano | CINDER | people | 6 |
| jelly | GLIMMER | her lamp: a point a second for whoever holds it | 24 |
| ice | TUSKER | fish, three at most, carried to his open mouth | 12 |
| moon | ZORBLE | a dance: be alone in the light | 25 |
| desert | SAND BUMP | flies; the golden one counts three | 24 |

A blow makes you drop what you carry. At the end he starves and everything counts double.

## RAISE YOUR BEAST (`raise.js`, `raiseFx.js`)
1. **The nursery, 42 s.** Your egg lies in your colour's ring on the rim. Clay above your own 8 lumps is eaten when you stand beside it; at 3 it hatches, and it grows with every lump (one lump adds 1.7). A fist on somebody else's gets 2 lumps out; after three of those it is angry for 4 s and cannot be touched.
2. **The bell.** Everybody is on the back of his own, as big as it was fed; the floor is whole again.
3. **The rodeo, 30 s.** Same stick. PUNCH: a bite after 0.2 s, 2 lumps (3 from a big one), **twice that from behind**; the lumps lie on the floor for anybody. JUMP: a slam, and only a heavy one breaks the floor. Big: hard to push and slow. Small: quick. A fall costs five lumps. Down to nothing: swallowed, back in 1.7 s. Nobody is ever out. The biggest at the end wins.

The risk named in the session was that whoever feeds best has already won; the measurements below say how often that was so.

## Review (gameplay-design-review)
1. **Verb**: aim and bite; bring what he wants; feed, then ride. All on the old buttons.
2. **Read**: the stripe; the cloud; the size of the animal.
3. **Decision**: aim longer or bite now; carry one fish or three; feed yours or hit theirs; in front of a big one or behind it.
4. **Counterplay**: step off the stripe and hit the chin; knock the lamp out of the hand; an angry nest; bite from behind.
5. **Interactions**: clay, the breaking floor, throws, heads, ledges, the replay.
6. **Agency**: what the beast does by himself has a warning; points come from players.
7. **Engines**: impulses, velocities and effects only; scenarios on ODE and Rapier.

## Parts
Unit tests: `tests/bebeast.test.mjs`, `tests/wishes.test.mjs`, `tests/raise.test.mjs`. Scenarios: `beast_turn`, `beast_bite`, `beast_tricks`, `wishes_six`, `raise_feed`, `raise_ride`. Bots and numbers: `node mizan/kin.mjs --mode bebeast|wishes|raise`. Pictures: `node mizan/kinshot.mjs --mode … --what …`. HUD and tips: `src/ui/beastUi.js`.

## Measured (bots of skill 0.6, not people; ODE unless said)
| | Length of a round | |
|---|---|---|
| BE THE BEAST | about 100 s with four, 88 s with three, 69 s with two | cake 9, 7, 6, 9 points; moon 11, 5, 9, 10 |
| BEAST WISHES | cake 56 and 61 s, volcano 73 and 76 (with seven to win, six now), jelly 56 and 61, ice 43 and 51, moon 90 and 88 (with 36 to win, 25 now), desert 48 and 56 | the volcano and the moon were not timed again after the change |
| RAISE YOUR BEAST | always 75 s | see below |

**Does the feeding matter?** Whoever had the biggest beast at the bell won 4 of 13 rounds at first, no better than chance. A lump was then made worth 1.7: 2 of 9, because a fall took half the animal. With a fall at five lumps at most it is 6 of 9 (one of them a tie at the bell). So feeding helps, and the last half minute can still turn it.

**Title fights as BEAST WISHES** (an average player as a bot of 0.45): first fight 4 of 5 won, first defence 4 of 5, seventh defence 1 of 5.

**Online** (two pages, a bad line, `mizan/online.mjs`): all three stay equal, 41 of 41 fingerprints each; RAISE YOUR BEAST was compared through the bell and into the rodeo.

**Two old faults found on the way** (both are in the published 5.0 too): a friend's fighter whose model had not arrived yet broke the online room (now an empty frame until it is there), and a guest who missed the host's last message stayed in a match that was over (now he follows the host back to the room). Three friends, `mizan/friends.mjs --n 3 --mode 3 --loss 0.3`: pass.

**Not known:** no person has played any of the three, and none has run on a real phone.

