# Balance (measured 2026-12-26 with rules at the buttons, not people)
Since 3.0 the boss is THE PUPPET KING; his numbers stand at the end of `2026-12-27-king.md`. Below: the beast (`--stampede`).

Final numbers of 0.7, pilots 0.2 s late (`tests/styles.sh`), 16 fights each. Before and after: `2026-12-26-critic.md`.

| Style | won | seconds a win |
|---|---|---|
| in the air | 16 | 39 |
| on the floor (parry, chain, heavy) | 11 | 34 |
| on the thread | 15 | 39 |
| mix | 14 | 42 |
| hammers its face, stands in a corner, waits, only bounces | 0 each | |

- **Unsteady hands** (up to 0.2 s late, one press in twelve forgotten): 24 won in 53 tries as the game is, 21 in 71 when every try starts from the beginning (`clumsy 0.2 24 whole`).
- Kindest numbers to turn first: `tell_shake` (the longer warning helped most and gave the blind loops nothing), `bolts`, `tell_bolt`, `again_t`.
- Every change of a number: `styles`, `clumsy`, and `audit.gd -- known 16 0.03` (blind loops, 16 % now). What helps the first two and not the third is a good change.
- `races`/`tracks` (hidden) behaved as before in 0.6. **Since 2.0 they do not**: see the end.

## 2.0 (2026-12-26, scripted hands, not people)
| 12 fights a style, 0.2 s late | 0.9.1 | 2.0 |
|---|---|---|
| air / ground / thread / mix | 12 / 10 / 12 / 11 | 12 / 11 / 12 / 12 |
| weave (ties things together) | - | 12, with the most hearts left (3.7) |
| masher, camper, waiter, hopper | 0 | 0 |

(Run again after the last change of a rule: the same.)

| Unsteady hands | 0.9.1 | 2.0 |
|---|---|---|
| 0.3 s late: the way / tries for 8 wins | 8 of 8 / 22 | 8 of 8 / 15 |
| 0.4 s late | 8 of 8 / 25 | 8 of 8 / 15 |

- **Weakness, known and left**: blind loops of buttons bred to beat 0.7 (`audit.gd -- known`). Fingers off by 0.03 s: 31 of 168 won in 0.9.1, **56 of 168 in 2.0** (44 without the hanging iron). Fingers off by 0.08 s, nearer to a hand: 27 of 112 and 32 of 112, no difference that means anything. One loop wins 8 of 8 on some seeds, in both versions.
- Tried against it and taken out, because it changed nothing: no bank, no release bonus, no second dash, half damage for iron that is only knocked down, more life.
- 56 fights are too few to see a change here: use at least three sets of seeds.
- **The hidden race was not balanced again.** With the new way of letting go, unsteady hands won 4 of 6 on easy, 2 of 6 on normal, 0 of 6 on hard (before: 10, 9 and 3 of 12). Before it is shown again: `tools/tracks.sh`, then `races`.

## 2.1 (2026-12-27, scripts, not people). Life 1750
| 16 fights a style, 0.2 s late | won | seconds |
|---|---|---|
| air / ground / thread / mix / weave | 16 / 14 / 16 / 15 / 15 | 38 / 39 / 35 / 42 / 42 |
| masher, camper, waiter, hopper | 0 | |

| Unsteady hands, 10 runs each | way | beast |
|---|---|---|
| 0.3 s late | 10 of 10 | 10 of 10 in 23 tries |
| 0.4 s late | 10 of 10 | 9 of 10 in 30 tries |

| mix, 12 fights (section 47) | won | seconds | strongest blow |
|---|---|---|---|
| B: moving and fighting only | 9 | 51 | 32 % |
| C: and tying, parts, gear, finishers | 12 | 43 | 30 % |
| D: and the bank | 12 | 44 | 29 % |
| E: and UNBOUND | 12 | 41 | 27 % |

A was not run beside them (an older version, other life); B is the nearest thing. C, D and E are the same within what 12 fights can tell.

**Risks**
- **Closed eyes** (`tests/blind.sh`, 168 fights): 72 won, 42 %, with fingers off by 0.03 s; 32 % with 0.08 s (measured at 1700 life). 0.9.1: 18 %, 2.0: 33 %. Reason: more things in the hall hit the beast without being aimed at, and it lies 0.5 s longer while the last blow is open. Tried and taken back: 1850 life (floor style 8 of 12), a more impatient beast (no change, slow hands 2 of 5). Newly bred loops: 1 of 114 won while breeding, the best 6 of 16.
- Only heavy blows: 12 of 16. Only the chain on the floor: 13 of 16. Not dominant, but a player who finds one can stay with it.
- Slow hands (0.4 s): one set of five needs 20 tries.
