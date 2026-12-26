# THREADBREAK 2.0, CHAIN REACTION: what is done and what is not
The owner's directive reached us up to the middle of section 17 (OVERSTRETCH, "70 to 90 % high-power tension"). Everything after that is not known here and is not guessed as if it were: what we did beyond the cut is marked **own**.

## What it was before (commit 61ba4da, 0.9.1), measured with the same checks
| | |
|---|---|
| 12 fights a style, eyes 0.2 s late | air 12, ground 10, thread 12, mix 11 won; masher, camper, waiter, hopper 0 |
| unsteady hands, 0.3 / 0.4 s late | the way 8 of 8 and 8 of 8; the beast 8 wins in 22 tries, 8 in 25 |

## One rule before any other: four buttons
JUMP, THREAD, DASH, HIT and a stick. What is new hangs on things he already does:
| He does | What happens |
|---|---|
| DOWN + THREAD on the floor | the trap, as before. **Its end stays in his hand** for a few seconds |
| DOWN + JUMP on the thread | he drops off and leaves it tied there, the other end in his hand |
| THREAD on the next thing, with an end in his hand | **tied**: a thread between those two things |
| falls on a tight thread | he stands on it and slides: jump off, hit, catch the next ring |
| holds DOWN on it | draws it like a bow. JUMP shoots him up. Held too long it snaps |
| THREAD on the horn while it charges | steals its speed: the stick says where he is thrown |
| lets go at the right moment | faster, and the bank fills |
| HIT on a hanging weight, a loose plate, a thread | drops it, knocks it away, cuts it |

## The eight questions (gameplay-design-review) for the big one, the thread between two things
1. **Verb**: tie. 2. **Read**: a line from thing to thing; colour and shaking say how hard it pulls. 3. **Decision**: a trap where it will run, or a weight on its horn, or a bow for himself? Not worth it while the horns are already coming. 4. **Counterplay**: the beast tears loose, and a thread lives only so long. 5. **Touches**: charge, balance, walls, weights, plates, winches, the bank. 6. **Agency**: nothing falls that he did not cause. 7. **Engines**: one set of fixed steps, no physics engine. 8. **Cost**: at most two threads and six things.

## Section by section
| | State |
|---|---|
| 03 audit, documents | done |
| 04 parts | `sim/ties.gd` things and threads, `view/cords.gd` their picture, `tests/two.gd` their checks |
| 05 movement | coyote 0.12 s, jump buffer 0.15 s, thread buffer 0.16 s were there and stayed (longer than asked); new: a ring just gone is still caught 0.08 s, no speed lost in the first 0.10 s after landing, letting go up to 0.05 s late still counts |
| 06 input | right stick points out a ring; L1 lays a trap; HIT at the right moment is the parry, on every device. **Not done**: L2 reel, L1 as parry, D-pad, L3+R3. Reeling and the parry work with the four buttons |
| 07 finding a ring | rings behind walls are refused, a chosen ring is kept a moment, clear sign before the press |
| 08, 09 pull, elastic and tight | done, `THREAD_PHYSICS.md` |
| 10 letting go | done, four steps |
| 11 bank | done, a small bar under the knots |
| 12 stealing the charge | done |
| 13, 14, 15 tying things | done, `CHAIN_REACTIONS.md`. The slow moment: a short one while he takes an end |
| 16 sliding on a thread | done |
| 17 overstretch | as far as the text goes (three steps); the snap above .90 is **own** |
| 18 and on | not received |

Seen only by scripts: no person, no real phone, no ears.
