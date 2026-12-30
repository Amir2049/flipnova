# THREADBREAK: progress

State: 2026-12-30, version 16.0. Milestones 01 and 02 are done, 03 is not begun.

## Start here
KICK AND SPAR: on the title under THE PUPPET KING, or in the pause menu. The bell at the edge starts it again.
Keys: WASD, SPACE jump, K thread, L or SHIFT dash, J hit. Phone: left thumb the stick, right thumb the four buttons.

## 01 The flying kick
Run, JUMP, hold THREAD at the ring, let go in front of the guard, HIT. Stick up = the rope is cut instead. Stick back = he takes it back. THREAD after the kick = the next ring.
Changed: `sim/intent.gd` (one decision for blow, sign and button), `sim/air.gd`, the landing and its bell.

## 02 The lane
All begin with **UP + HIT** beside a soldier.
1. Pull him back: THREAD, short. HIT.
2. After him: JUMP. HIT, HIT. Then one of: DASH and HIT (through him) / DOWN + HIT short (off his back) / DOWN and a side + HIT (meteor kick) / DOWN + HIT held and let go (slam).
3. Leave him: UP **and towards the other one** + HIT, hands off.
Thrown back: HIT as the blade comes, then the stick and HIT.
Changed: `sim/air.gd L`, `sim/player.gd choose()`, `sim/puppets.gd`, poses, camera, words, the moves page IN THE AIR.

## Evidence
RESULTS

## Not verified
A real phone, people, sounds by ear, frame rate on a real graphics chip.

## Blockers
None.

## Next dependency
Milestone 03 of the owner's plan is not in the repository: its text is needed first.
Details: `docs/2026-12-31-kick-and-lane.md`.
