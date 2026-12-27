# How the fight works
4.0: the kicks, the reel, and what he does with a puppet on the thread: `2026-12-27-living-thread.md`, rules `sim/weave.gd`. The table below still holds; new ones are in its table of verbs.
3.0: his blows are the same; the boss is new (`2026-12-27-king.md`, numbers `N` in `sim/king.gd`): what counts is the rope, taut takes double, free very little.

All numbers: `sim/attacks.gd` (his), `N` in `sim/boss.gd` (the beast's). Nothing about a blow stands anywhere else.

| Blow | How | Wind up / live / recover (frames of 1/60 s) | Damage / balance |
|---|---|---|---|
| Quick, Twin, Cross | HIT, HIT, HIT on the floor while they land | 4/3/8, 5/4/10, 7/5/13 | 10/4, 11/5, 18/10 |
| Heavy Break | hold HIT, let go | 14/5/20, full after 0.42 s | 24/18, full x1.15/x1.6 |
| Rising Thread | up + HIT | 6/5/12 | 12/7 |
| Air Lash | HIT in the air | 4/5/7 | 12/6 |
| Down Bounce | down + HIT | 5/6/10 | 9/6, less every bounce |
| Orbit Slash | HIT on the thread | 4/8/8 | 13/6 |
| Grapple Strike | thread on its horn, HIT | 6/5/12 | 18/12 |
| Slingshot | thread, dash, HIT | 4/18/16 | 30/30 at a full pull (8.5 m), 35 % of it from 3 m; the ring rests 4 s |
| Counter Lash | HIT after a parry or a perfect dodge | 3/5/10 | 22/25 |
| Thread Trap | down + THREAD on the floor | once every few seconds | trips a charge: 8/35 |

- **Damage** = base x (1 + 0.5 x speed towards it) x (1 + 0.03 x flow) x 1.2 on the weak point while it is closed, x 1.7 anywhere while it lies, never more than x2.4. Flying away from it adds nothing.
- **Flow** (0 to 10) grows with a blow unlike the last two and is lost when he is hurt. **It gets used to a blow** (0.7): it remembers the last five, and every one of the same kind beyond two takes 17 % off life and balance (Quick, Twin and Cross are one kind). A parry or a perfect dodge makes it forget. The number turns grey and WORN stands beside the name.
- **Leaving a blow**: once it has landed, another kind may follow after 0.09 s, the same one only when the arm is back. A missed heavy blow holds him to the end.
- **One blow hits once** (`struck`), never through a wall (`w.blocked`).
- **Parry**: HIT at most 0.133 s before the horns, the tail or the charge arrive, and only if HIT was not pressed for 0.35 s before. The gold star with the closing ring shows the moment. Waves, fire and the red ring cannot be parried. **Perfect dodge**: a dash in the last moment, through anything but fire.
- **Plates in front** take two thirds of a light blow. Heavy, slingshot and counter go through.
- **Bolts**: one calm blow (HIT left alone for 0.35 s) sends it back, hammering only bursts it.
- **Balance** 100, apart from its life. Full: it lies for 1.9 s, then takes only 35 % for 7 s, so it cannot be held down.
- Combat is one input for a phone and more for others: pad X hit, Y heavy, B dash, A jump, R1/R2 thread, L1 trap.

Checks: `tests/run.gd -- blows` (35), `-- styles`.

## 2.0
New ways to hurt it, all by the same four buttons: iron, plate, trip over any thread, stolen charge, and a heavy blow with what the bank holds. Numbers: `CHAIN_REACTIONS.md`, `BALANCING.md`.

## 2.1
The last blow of a fall: POWER, TEAR or LAUNCH (`_finish` in `sim/boss.gd`), one for each fall, chosen by what he does. LAUNCH needs a fall of `DIVE` m, or every bounce would spend it. UNBOUND: `FEATS` different feats, numbers beside it in `sim/attacks.gd`.
