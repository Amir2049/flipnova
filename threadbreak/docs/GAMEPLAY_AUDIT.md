# Audit of the fight (what 0.5 was, what 0.6 changed)
3.0: audit of the new boss at the end of `2026-12-27-king.md`.

The second, harder look and 0.7: `2026-12-26-critic.md`. It corrects the sentence about hammering here and there.
Asked for by the owner on 2026-12-26: a long directive about combat and movement. It arrived cut off in section 15 (defence); nothing after that is known here.

## What was there (0.5, eight fights of the scripted pilot, 0.2 s late)
| | 0.5 | 0.6 (the new pilot, who knows the new blows, "mix", 16 fights) |
|---|---|---|
| kinds of blow | 1 | 11, and parry, dodge, trap |
| blows landed a minute | 39 | about 120 |
| time between two blows, median / one in ten over | 0.6 s / 5.8 s | 0.3 s / 0.7 s |
| dash presses lost | 4 of 24 (no buffer) | buffered 0.10 s |
| ways to fight that work | 1 (thread, then slash) | 3, and mixing them |

- **Kept, it was already good**: running, jump (coyote 0.12 s, buffer 0.15 s, apex 0.345 s), the swing, letting go for gold, the slingshot, 120 steps a second, no picture in the rules.
- **The root cause of a flat fight**: one blow, so nothing to choose; long gaps in which he waited for the beast to run into a wall; no answer to its attacks but being somewhere else.
- **Found on the way**: making its body solid sounded right and was wrong: unsteady hands were caught in front of the horns (won 2 to 5 fights of about 40 instead of 11 of 24). Taken out.

## Merged or left out, and why
Four buttons on a phone. So a blow is chosen by what he is doing (floor, air, thread, thrown, stick, held), never by a menu.
- Merged: Dive Strike into Down Bounce, Air Lift into Air Lash, Tension Burst into Slingshot, Anchor Attack into Grapple Strike, Reversal into Counter Lash after a perfect dodge. Escape Swing and Projectile Return were in the game.
- Left out: Ground Sweep and Thread Pull (they need small enemies, there are none), Sky Finish (the last blow already has its own moment).

## 2.0
What was there before, what was asked, what was done and what was not: `IMPLEMENTATION_PROGRESS.md`. Root cause of what was missing: the thread only ever joined him to a ring, so nothing in the hall could act on anything else.

# 2.1: the thirty questions (2026-12-27)
Answers from scripts and pictures. "Person" = only somebody who plays can answer.

**Found and mended in this audit**
| | What | Why | Now |
|---|---|---|---|
| P1 | LAUNCH was spent by any bounce: 35 of 35 last blows of the air style | it only asked for DOWN + HIT, which everybody does anyway | needs a fall of 3.4 m; the air style no longer gets it by accident |
| P1 | the floor style won 6 of 12 | its script had no answer to the overdrive charge | lays a thread over its way: 14 of 16. It was the script, not the rule |
| P2 | hitting one plate three times was "a chain of three" | every step counted | only a different thing makes it longer |
| P2 | gold words stood on each other | no rule who goes first | one word in a place, what hurt him always wins (`tests/words.gd`) |

| Question | Answer |
|---|---|
| 1 answers at once? | jump, hit, dash, run and thread after one step, 8 ms, without the time of screen and glass |
| 2 swing keeps speed? | yes, checked; no speed is made from nothing |
| 3 moving fun in an empty hall? | person. The owner called the train fun in 0.8 |
| 4 the ring he will catch is clear? | marked before the press, walls refused |
| 5 one blow rules? | bounce 26 to 38 %, air 22 to 33 %. Only bouncing wins 4 of 8 in 80 s instead of 40. Still the two strongest habits |
| 6 worth learning? | without parts, ties, bank, gear, finishers: 9 of 12 and 51 s; with them 12 of 12 and 41 s |
| 7 can he begin? | yes, median 0.3 s between blows; 0.5 to 1.7 waits over 3 s a fight |
| 8 blow and picture together? | same data (`sim/attacks.gd`) for both |
| 9 each blow felt? | seen in pictures; person, and ears |
| 10 moving and fighting together? | one blow in four within 1 s of the thread |
| 11 air in hand? | yes; what holds him up gets less each time |
| 12 why it was PERFECT? | the thread swells and turns gold first; person |
| 13 is saved speed useful? | half: weave saves 205 and spends 70 a fight. Most of it runs out |
| 14 unexpected chains? | 6 to 20 different ones of three and more in 12 to 16 fights |
| 15 does tying stop the flow? | weave is as fast as the others (39 s) |
| 16 other orders of parts? | 8 to 12 different in 12 fights of the free styles; **armour is first nearly always, on the floor always the front wheel** |
| 17 fair answers? | six to the overdrive; nothing starts in the moment after he was hurt |
| 18 blows nobody can escape? | none found: with 0.3 s late hands 5 of 5 win in 7 to 14 tries |
| 19 waiting? | see 7; longest seen 15.9 s, once |
| 20 camera in the way? | he is out of the picture 0.0 % of the time on 844x390 |
| 21 words in the way? | under a word 0.4 % |
| 22 abilities too many? | see 30 |
| 23 UNBOUND more than damage? | it changes how he moves; it makes a fight about as long as without |
| 24 back from a mistake? | he loses one heart and gets a moment; practice exists |
| 25 more than one way? | five styles win 14 of 16 or more; hammering, hiding, waiting, hopping 0 |
| 26 endless loops? | bank, balance, lift in the air and UNBOUND all have a floor or a rest |
| 27 again at once? | 0.75 s, checked for leftovers |
| 28 steady under load? | everything torn off, tied and kicked: 0.29 ms a step in the middle, 1.0 ms the worst |
| 29 chains understood? | written under the count; person |
| 30 only complicated? | **the great gear**: no style wins faster with it. Kept because two of the six scenes need it. First to go if people do not touch it |

**Not solved**: buttons pressed in a loop without looking win more often than in 2.0 (`BALANCING.md`).
