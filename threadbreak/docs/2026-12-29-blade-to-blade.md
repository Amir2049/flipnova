# THREADBREAK 11.0: blade to blade (the fight with SEVER, built anew)

The owner played it (9.0): "the fight is awful, I only spam, the blow has no feeling, and he is not like any normal boss." He is right, and it can be measured.

## What was wrong (measured, `tests/mash.gd`, 90 s, HIT pressed six times a second, never moving)
| | blows landed | hearts lost | strength taken | cannot be hurt |
|---|---|---|---|---|
| CALM | 128 | 21 | 303 % of a place | 69 % of the time |
| FAIR | 115 | 30 | 237 % | 47 % |
| FIERCE | 92 | 34 | 196 % | 51 % |

On CALM somebody who stands still and presses HIT was through three places in 65 s without losing a life. **The older checks said "hammering loses": they were wrong.** The helper `hit()` in the tests pressed the button in every step (120 times a second), and a press counts only if the button had been left alone. No thumb does that.

Causes, in `sim/duel.gd`: HIT was a teleport to him from 26 m, unhurtable on the way, 0.09 s between two blows, it could not miss, and each blow held him open for the next one. He floated 9 m away and drew lines in a fixed order. Twenty blows with reach, wind-up and recovery have been in the game since 0.6 to 4.0 (`sim/attacks.gd`); this fight never used them.

## What the genre does (sources at the end)
One question per attack and a clear answer; wind-up, active, recovery; the reward lies right after the risk; no stagger from light blows but a balance bar that breaks; he comes to you, and chooses by where you are; phases that change the question.

## The rules now
**You.** HIT is a real blow with reach and a price: LASH, TWIN, CROSS, HAMMER on the floor (in the air AIR, HEEL, AXE; stick up RISE; held HEAVY; from the thread ORBIT, SLINGSHOT). Out of reach it cuts air. Nothing flies to him any more, but for two things one has earned: his guard is **broken**, or you went **through** his line.
**He** (`sim/blade.gd`) stands on the floor, comes to you, keeps his guard up, strikes with his body. Everything is a row in `ATT`.

| | when | question | answers |
|---|---|---|---|
| SNIP | near | three strokes, the third waits | HIT on each ring; DASH through; step out |
| LUNGE | a few steps away | one long thrust | HIT on the ring; JUMP; DASH |
| RISE | you are above him | upwards | HIT on the ring; DASH aside |
| DROP | near or middle | falls on you, two waves run along the floor | leave the red, JUMP the wave |
| THROW | far | half of the shears flies out and back | HIT sends it back; JUMP; DASH |
| GREAT CUT | near, later | all round him, cannot be met | out of the red |
| RIPOSTE | you hammer on his guard | quick | HIT on the ring; DASH |
| lines, tower | far, later | red lines (8.0) | leave; DASH through = you may fly to him |
| RUSH | his balance is half gone | the ring | HIT = CLASH |

Two signs, never by colour alone: **a ring that closes = HIT on it. A red shape on the floor = be elsewhere.**

**Balance.** A second bar under his life. Blows in his recovery, met strokes, dodges and lines you went through fill it; it sinks when left alone. Full: he goes down on one knee, HIT flies to him, NEEDLE RAIN (10.0) is the execution. His life at nothing does the same: a place ends with an execution, not with a scratch.
**Against spam.** While he walks his guard is up: no harm, and after a few blows on it a RIPOSTE. While he strikes he does not flinch (only a HEAVY stops him in his wind-up). After four blows in a window he is gone. A press counts as meeting a stroke only if the button was left alone before it.
**Fair.** Never the same thing three times; the first time he does something it takes 1.4 times as long; every stroke can be left without meeting one; nothing hurts outside its live moment.

## Weight
Stop / shake / poses by tier, in frames of 1/60 s: light 3, middle 5, heavy 8, met stroke 6, break 14, execution 18. Heavy is more than twice light. The struck one shakes, not the striker.

## Left alone
The scenes, the third side, the giant, the last cut, the knot, the clash. On the third side HIT goes on flying into the depth, but only while he is open, three blows at most, and a press into his guard costs half a second.
