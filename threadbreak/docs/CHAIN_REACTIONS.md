# One thing leads to another
No rule for any pair of things. `CAN` in `sim/ties.gd` says what a thing can do; what happens follows.

| Thing | mass | hangs | falls on the beast | wears out | pulls in |
|---|---|---|---|---|---|
| ring, floor peg | stands still | | | | |
| winch | stands still | | | | 5 m/s |
| the horn | 12 | | | | |
| iron | 6 | on a chain that holds 620 | 24 to 58 by speed | no, goes up again after 3 s | |
| plate (falls off the beast at each phase) | 2 | | 10 to 24 | after two blows | |

What this makes, none of it written as a case:
- iron tied to the horn: it charges, tears the iron down, the iron comes after it
- floor to iron, across its way: it trips, the thread tears, the iron falls on it
- ring to ring: a rail to slide on, or a bow
- a thread the beast runs through: it trips once, the thread is gone

A chain counts what happens within 2.2 s of the last thing (`LINK`). From the third on it fills the bank a little.
**The bank** (0 to 100) keeps for 2 s, then runs out. In: good releases, stealing its charge, chains, a full bow. Out: a heavy blow (up to 50, up to 30 % stronger), a second dash (35), a weak slingshot (25). Nothing fills it while he does nothing.

**To add a thing**: one line in `CAN`, one `ties.thing(...)` in `world.gd`, a mesh in `view/cords.gd`, a check in `tests/two.gd`.

## 2.1
- New things: a wheel (rolls, presses switches), the armour (stand on it, swing from it, it stops bolts), a horn. New steps: gear, switch, part, finisher.
- The same thing twice in a row keeps a chain alive and does not make it longer.
- The six scenes of the directive: `tests/scenes.gd`, presses in `tests/scenes/*.json`, looked for with `-- find N SECONDS SEED`. After a change of the rules some must be looked for again; that is normal. A scene nobody finds any more is a fault.
