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
| 18 and on | received on 2026-12-27, below |

Seen only by scripts: no person, no real phone, no ears.

# 2.1: sections 18 to 53 (received 2026-12-27)
Everything below was measured with scripts that press the four buttons, in a container without a graphics chip. **No person has played 2.0 or 2.1, no real phone was used, nobody has heard it.**

| | State |
|---|---|
| 18 to 26 blows, combos, parry, dodge, trap | were there since 0.6 and 0.7, checked again (35 of 35), nothing built twice |
| 27 three finishers | done. POWER: a heavy blow wound up to the end or the slingshot. TEAR: THREAD on it, then HIT, takes the worst part off. LAUNCH: DOWN + HIT after a fall of 3.4 m, throws him up and fills the bank. One for each fall; ordinary blows go on |
| 28 parts | six, not eight (`sim/parts.gd`): horns, two wheels, armour, pipes, gun. Whole, hurt, loose, off |
| 29 what is missing changes it | done, table in `BOSS_BEHAVIOR.md`. All 64 sets of missing parts can still be beaten, 60 of them at the first try (`tests/sets.gd`, a whole fight each) |
| 30 choice of attack | was there; new: the same blow over and over makes it impatient, and it never reads the buttons |
| 31 attacks | charge, horns, stamp, steam, bolts, turn in the middle of a charge, overdrive, tail, red ring, fire |
| 32 overdrive charge | done: he can be above it, dodge, lay a trap, choke the bare engine, steal its speed, or let the gear stop it |
| 33 great gear | done: stands behind, its crank and belts are in his plane. Slow, fast, choked |
| 34 hall | floor switches, a platform that goes up and down, winches, steam, the armour as something to stand on |
| 35 chains | log with what led to what, 64 entries at most, the same thing twice in a row does not count |
| 36 six scenes | done with the four buttons, `tests/scenes.gd` plays them again. The presses were **found by a random search**, not by a person |
| 37, 38 UNBOUND | five different feats, 8 s, two threads, and THREADBREAK (slingshot and HIT) once |
| 39 to 42 impact, bodies, camera, sound | new events have their own of each; the rest was there. Loudness -17.6 LUFS, peak -4.8 dBFS |
| 43 teaching | one hint for each new thing, gone once done |
| 44 trying again | 0.75 s, everything is put back (`again()` in `tests/parts.gd`) |
| 45 practice | in the pause menu: hearts are not lost, nothing is counted. `--debug`: F6 stop, F7 step, F8 hide, F9 quarter speed. **No separate room**: the hall does it |
| 46 numbers of a fight | THIS FIGHT in the pause menu and after winning; JSON and CSV on the device only (`user://fights`, last 20) |
| 47 variants | `--off=…` leaves a system out, table in `BALANCING.md`. The questions for people are in `PLAYTESTING.md`, unanswered |
| 48, 49 exploits, speed | `GAMEPLAY_AUDIT.md`, `PERFORMANCE.md` |

## Left out, and why
- **Wheel spin and engine burst**: near him there are horns, tail and the red ring already. Two more signs to learn, no new answer.
- **A generator, a left and a right horn**: from the side nobody sees the difference.
- **Turning the gear backwards for as long as he likes**: needs a fifth button.
- **Pistons, counterweights**: the weights on chains and the lift do the same things.
- **A bank above 100 in UNBOUND**: the numbers show more is saved than spent already.

## 3.0
The directive ends with 2.1. 3.0 is another wish of the owner: a new, giant boss. Of 2.x stay the bank, tying, the rail, UNBOUND, the stolen charge, the report; parts, the three last blows, overdrive and the great gear belong to the beast and rest with it (`--stampede`). `2026-12-27-king.md`.
