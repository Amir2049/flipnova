# THE STAMPEDE
**Since 3.0 the boss is THE PUPPET KING: `2026-12-27-king.md`. This page is about the beast before him (`--stampede`).**

Three phases at two thirds and one third of 1750 life. Rules: `sim/boss.gd`.

| It does | Sign | Answer |
|---|---|---|
| Charge | backs up, red beam, 0.95 to 0.70 s | swing over it, parry, trap, or let it hit the wall |
| Horns (he is close in front) | head back, 0.72 to 0.55 s, gold ring | parry, dodge, jump behind |
| Tail (he is close behind) | tail up, 0.70 to 0.54 s, gold ring | parry, dodge, go up |
| Stamp | rears, 0.75 to 0.55 s | jump the waves |
| Bolts (2, 3, 4 by phase; in phase 1 only for who stays up) | opens its mouth, 1.05 to 0.75 s, aims ahead of him | one calm blow sends them back, or a heavy blow stops it |
| Red ring, 3.9 m (too long on it or over it, at most every 9 s) | ring closes, 1.15 to 0.9 s | leave, or dash through |
| Fire on the floor (phase 3) | glowing floor | stay on the thread |

- Behind it on the floor for more than 3.2 / 2.6 / 2.1 s: it comes round with the horns.
- After a defeat it stands at the beginning of the phase he had reached.
- It never begins an attack in the moment after it has hurt him.
- Down when: it runs into a wall, trips over the trap, or its balance is full.

## Its parts (2.1, `sim/parts.gd`)
Whole, hurt, loose, off. A loose one comes off by a hard blow, TEAR, a tight thread, or its own charge while it is tied.
| Off | Then |
|---|---|
| horns | they reach less far |
| front wheel | it cannot turn in the middle of a charge |
| rear wheel | it runs slower |
| armour | the engine is bare, and it thinks faster |
| pipes | steam that throws him up |
| gun | it cannot spit |

**Overdrive** (from phase 2, at most every 17 s, 1.5 to 1.35 s of warning, red arrows on the floor): be above it, dash through, lay a trap, choke or hit the bare engine, steal its speed, or run the gear. If it finds nothing it lies there 1.9 s.
