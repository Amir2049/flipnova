# Audit of the fight (what 0.5 was, what 0.6 changed)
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
