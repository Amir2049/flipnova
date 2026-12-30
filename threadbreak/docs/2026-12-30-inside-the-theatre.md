# 13.0 INSIDE THE THEATRE

The owner, 2026-12-30, about the king's level: the sounds are awful; all of it inside the theatre, not outside; away with the blur when he swings; many ways of hitting, such as grabbing them and spinning round with them; strong enemies like a pre-boss; fun and action.
All decisions were handed over earlier; these are mine.

## One sentence
He swings through the inside of one endless theatre, grabs the king's puppets, whirls them round until the others hang on too, and throws the whole bunch at whoever is too strong to be cut.

## Approaches
| | what | why not / why |
|---|---|---|
| A | new level | he loves this one: layout and swings stay |
| B | only a theatre cloth behind the town | still reads as outside |
| **C** | same floors and rings, everything round them rebuilt as the house: boxes with guests, velvet, lamps, flies, workshop | chosen |

## The grab is the middle of the fight
- THREAD near one of them = he hangs on it and goes round (4.0). New: whoever is struck by him is **hooked on as well**, up to three more. Let go: all of them fly, one after the other.
- HIT while holding: over the shoulder; somebody stands in front: **their heads together** (`clash`).
- JUMP while holding: up with him; HIT up there: **down with him, turning** (`driver`).
- DASH while holding: reeled into the knee (4.0).
- The whirl may last longer (2.4 s) and its circle grows.

## Two strong ones (`sim/strong.gd`)
Each has three knots. Blows wear down the balance, not the life. Balance gone = he kneels: THREAD takes him, he is whirled like the others and thrown: a knot is gone. Who does not take him can beat him open, that costs more time.
| | BIG JAW, he keeps the door | LADY POINT, she never stops turning |
|---|---|---|
| where | the ledge before the train, after his men | the last hall before the king |
| asks | get out of the way of the heavy one, use the others against him | meet the quick one, do not hammer |
| attacks | hammer + waves along the floor (jump), low sweep (jump or meet it), snap of the jaw upward at who hangs over his head (be on the floor), run (dash through; into the curtain he stuns himself), calls two | turns across the floor (meet it or jump), leap onto a red place (away), needles (jump or strike back) |
| habit he punishes | light blows from the front hardly count while he is not open | after three blows in a row she is gone and comes back |
| each knot gone | hammer twice, then he runs twice | turns there and back, then leaps twice |
Curtains fall on both sides until it is over. Hearts come back after.

## Seen
No sky, sun, clouds or town between the pit and the hall. No lines of speed, no ribbon, no dab of haze behind him, no silhouettes on the king's way. The picture is never drawn smaller than 0.75 of the screen on a phone.

## Heard
Measured first, then rebuilt: recordings only (no plucked strings, no noise made by script), fewer layers, less at once. Sources in audio/SOURCES.md.

## Checks
tests/strong.gd first; the pilot wins both; blind loops do not; all old checks.

## What came of it (measured, headless, a player made of rules)
- `tests/strong.gd`: rules 60 of 60. BIG JAW: 3 of 3 calm (28 s), 3 of 3 fair (21 s), 2 of 3 fierce (20 s). LADY POINT: 3 of 3 on each (19 to 21 s). Who only hammers: 0 of 6 against either.
- Hands 0.10 s late that forget one press in twelve: LADY POINT was not to be passed (0 of 6). Cause found by a log of every hurt: the pilot jumped too late (his fault), and after her turn there was no time to answer (hers). Now an empty last turn leaves her dizzy for 1.8 s and in that time blows count twice as far: 4 of 6 within 90 s, the other two still fighting.
- Whole way without mistakes: 233 s.
- Sound: the trim stood after the limiter, so the limiter pressed at every loud blow. Turned round. Way -17.0, king -18.3, duel -18.1 LUFS, peak below -1.3 dBFS. The climb is quieter (-26.8): nobody fights there.
- Whooshes sat at 90 to 180 Hz, which a phone does not play: cut under 260 to 320 Hz, faster pieces, now centred at 320 to 560 Hz.
- **Still open, from before**: buttons with closed eyes against the PUPPET KING himself win 42 of 56 on calm (61 % of 168 was written down in 3.x). The same seven loops at the same seed give the same result in 12.1 and here (5 of 7 calm, 3 of 7 fair): not made worse, not repaired either. The two strong ones do not have this hole.
