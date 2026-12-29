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
**Against spam.** While he walks his guard is up: no harm, and after a few blows on it a RIPOSTE. While he strikes he does not flinch (only a HEAVY stops him in his wind-up); a blow into his stroke does 15 % of its harm and nothing to his balance. After four blows in a window he is gone. A press counts as meeting a stroke only if the button was left alone before it.
**Fair.** Never the same thing three times; the first time he does something it takes 1.4 times as long; every stroke can be left without meeting one; nothing hurts outside its live moment.

## Weight
Stop / shake / poses by tier, in frames of 1/60 s: light 3, middle 5, heavy 8, met stroke 6, break 14, execution 18. Heavy is more than twice light. The struck one shakes, not the striker.

## Left alone
The scenes, the third side, the giant, the last cut, the knot, the clash. On the third side HIT goes on flying into the depth, but only while he is open, three blows at most, and a press into his guard costs half a second.

## Results
All from the real rules or the real game. "Reader" is a scripted fighter: 0.14 s late, forgets one press in ten. It is not a person.

**Spam, before and after** (`tests/mash.gd`, `tests/masher.gd`; HIT six times a second)
| | 9.0 | 11.0 |
|---|---|---|
| CALM, one life, only HIT | third place after 65 s | second place at most |
| FAIR, one life, only HIT | not measured this way | first place, dead |
| HIT and DASH in six blind rhythms, three fights each, one life: how many reach the second place | not measured | CALM 15 of 18, FAIR 1 of 18, FIERCE 3 of 18; the third place: CALM 4, FAIR and FIERCE none |

On CALM spam still gets somewhere: that is the easy setting, and nobody got to the end in 90 s.
The two-button run was found late: at first one rhythm of HIT and DASH went through two places on FAIR without dying. Cause: blows into his stroke still filled his balance.

**Reading him** (three fights each): CALM 3 of 3 in 159 s, FAIR 3 of 3 in 151 s, FIERCE 3 of 3 in 157 s, 0 / 0.3 / 1.3 lives lost. Only meeting his strokes wins, and only dashing wins: two ways to play.

**A frame** (processor graphics, 960x540, 9.0 and 11.0 one after the other on the same machine, median): city 35.6 -> 33.1 ms, tunnel 62.7 and 66.2 -> 61.6 and 60.0, giant 50.7 -> 48.8.
**Loudness**: city -17.6 LUFS, peak -6.7 dBFS.
**Checks**: blade 67, duel 60, deep 62, duel_game 36, seen, start 29, thumbs 18, looks 35, fleet 58 and 21, sky 54 and 20, words 58, train 27, stays 56, puppets 25, weave 66, king 45, motion 117, two 74, parts 88, soak without an error.

### Found by looking and measuring
- The red floor was pink and thin (a material that brightens): now a plate that fills from the middle, full = now, with a dome for the great cut.
- "HIT" stood there while he was flying away; "TURNED ASIDE" lay on the hint, "ON HIS KNEES" under the button. One word at a time now.
- A hero who dived low on the third side left the picture for up to 0.2 s: the eye goes down with him.
- The whole-game check used a square window, which nobody has: 1280x720 now.
- One run of the whole-game check crashed inside the engine while the picture was loading (three heavy programs at once). Five later runs did not. The cause is not known.

### Skills
Four sets were fetched from GitHub, read, and copied without their scripts: `gamedev-boss-encounter` and `action-combat-design` (called), `act-combat-design` and `sakurai` (read as files). Two repositories could not be added (not allowed): carried on without.
- `gamedev-boss-encounter`: the attack list as data before any picture; never the same thing three times; hurt only while live; each move left from its warning alone. All four are checks now.
- `action-combat-design`: Stand-Still-and-Mash, One-Gear, Lazy Player: **these tests found the old lie and the two-button hole**; length of warnings and rests; 90 to 180 s for a boss.
- `act-combat-design`: his balance as a second bar; the reward right after the risk. `sakurai`: stop by weight, the struck one shakes, the pose before the blow is held.
- From earlier versions, texts in front of me and applied, not opened again: combat-design, game-feel (one owner of the stop), vfx-craft, camera-systems, ux-copy, accessibility-review (a shape and a word beside each colour), test-driven-development, systematic-debugging, performance-optimization, review-game-trailer, verification-before-completion.

### Not done, known
- No person has played it here, nobody has heard it, no real phone. Only a hand can say whether a blow has weight.
- The third side and the giant keep their older fight; only the rests between blows and the broken state are new there.

### Sources
https://gamedeveloper.com/design/enemy-attacks-and-telegraphing · https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer · https://critpoints.net/2024/03/22/no-more-than-mashing · https://www.superjumpmagazine.com/the-art-and-science-of-sekiros-combat/ · https://game-wisdom.com/critical/breakdown-sekiros-combat-broken · https://www.gamedeveloper.com/design/how-i-broke-sekiro-shadows-die-twice · https://molbv.github.io/blog/2025-07-08-boss-phases.html · https://www.wayline.io/blog/crafting-legendary-boss-battles
https://github.com/sekaikx/forgeskills · https://github.com/cjdum/claude-gamedev-skills · https://github.com/koisama0411/act-combat-design · https://github.com/kociden/sakurai-skill
