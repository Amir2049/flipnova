# 4.0 THE LIVING THREAD: plan, ledger, results
The owner's brief of 2026-12-27 ("FULL CREATIVE AND TECHNICAL FREEDOM"): combat, action and animation may be rebuilt; four aims before all: joy, answer at once, blows that are told apart, freedom. The list of blows it speaks of ("the listed attacks and animations") was not in the message: the list below is ours.
Way back: commit `b6be19a` is 3.5 whole; `--off=weave` switches the new rules off in this version.

## What was wrong in 3.5 (looked at, not guessed: `tools/poses.gd`)
- He is a bell with a head. Arms and legs a third of a metre long under a skirt: thirteen blows, one picture (a white leaf beside a bell). Everything turns in one plane.
- Every blow is the same verb: a line from the hand touches something, it loses life. Small ones died of two of them, so no chain ever ended.
- The thread, the one idea of the game, was for swinging. It never held an enemy.

## The new verbs (four buttons as before; which one it is comes from what he does)
| verb | how | what only this one does |
|---|---|---|
| FLYING KICK | HIT while running at somebody 2.4 to 6.5 m away | crosses the distance, he flies back into the others |
| fourth of the chain, SPOOL HAMMER | HIT x4 | the reel off his back into the floor: whoever stands near jumps up |
| LOW SWEEP | DOWN + HIT on the floor | takes the legs away: he is in the air, helpless |
| HEEL, AXE | HIT x2, x3 in the air | round himself, then down: he strikes the floor and those beside him |
| SWING KICK | HIT on the thread with somebody ahead | the speed of the swing goes into the one he meets, the swing goes on |
| REEL OUT | HIT held | the reel runs out 7 m and comes back: two hits, the second from behind (so past a shield) |
| ROUND THE WORLD | HIT held, UP | all round him, twice |
| METEOR | HIT held, DOWN, in the air | he comes down on the reel |
| SNARE | THREAD at somebody near, on the floor or just hit | he hangs on the thread and is whirled round: he is the weapon. Let go = THROW, HIT = SLAM over the shoulder, DASH = REEL IN and knee him up, JUMP = TAKE HIS STRING |
| YOUR PUPPET | the last one, when he is weak | he does every blow with you, takes one blow for you, 12 s |
| STITCH, DRAW | DASH through them, then HIT | whoever was passed is sewn together; the pull brings all of them to him at once. Works on the ropes of the king |

## Rulings
- New rules only where the king is (`w.king`): the race and the bull keep theirs, their recorded scenes stay true.
- No fifth button: with somebody on the thread the four buttons change their words.
- Thrown is not dead: it costs him a lot. Weak first, then thrown, is the good order; the king is hurt by it either way.
- The body: a real skeleton and one skinned mesh in place of seventeen hung parts.
- Clips are written as poses in `view/moves.gd` and played by our own player (in `view/hero.gd`), not by an AnimationTree: the blow's own clock (`hit_t`) drives the picture, so what is seen strikes when it strikes, at every speed, and nothing has to be kept equal by hand.
- Who was thrown cannot be caught again before he lands, and one can be caught twice at most until the thrower stands: without it one puppet was juggled for ever (40 catches, nobody down).
- METEOR stops on the king's hand only. A puppet on the way down is driven down with it.
- From far away the puppets run (8.5 m/s), near they walk (3.6): counting showed that somebody was nearly always there in the long gaps of the king's fight, only far away.

## Where it is
`sim/weave.gd` (snare, whirl, throw, slam, reel, own puppet, stitches, draw; `W` = numbers), blows in `sim/attacks.gd`, what a puppet takes in `sim/puppets.gd`. `view/hero.gd` + `view/moves.gd` (body and poses), `view/living.gd` (thread to the one who hangs on it, rings, stitches), `view/puppets.gd` (loose limbs), sounds and stops in `view/court.gd`. Model: `tools/blender/hero.py`.
The way back: `--off=weave` (the old blows), `--body=old` (the old body); before all of it: commit `b6be19a`.

## Measured (scripts at the buttons, no people; processor graphics)
| | 3.5 | 4.0 |
|---|---|---|
| king I, five fights each, late by up to 0.12 s: ground / air / mix / thread | 5, 4, 5, 5 of 5; 45, 64, 48, 52 s | 5, 5, 5, 5 of 5; 34, 55, 44, 52 s |
| mindless: masher, camper, waiter, hopper | not run again | 0 of 3 each on FAIR; **on CALM jumping and hitting wins, 3 of 3** |
| CALM, FIERCE (king I); king II, king III (mix) | | 5, 3, 4, 3 of 5 |
| 28 bred loops with closed eyes, 84 fights | 74 % | 69 % |
| share of the fight in gaps over 4 s without a blow that lands | 46 to 62 % | 46 to 68 %: **no better**. A puppet stands near more often, the script dodges the king instead of striking it |
| the whole way, high, two runs | 173, 202 s | 212, 192 s |
| a frame, PAINT+, roofs / king | 47 / 64 ms | 45 to 49 / 64 ms |
| the first good hit, no shader cache | stands 617 ms | 238 ms. Five smaller ones (130 to 230 ms) are as before |
| loudness, way / king | | -21.7 / -19.2 LUFS, peak -4.7 dBFS |
| picture on a phone, 921 steps | | he outside 0 %, puppets that strike outside 0 of 54 |

Not known: a real phone, how it sounds, whether it is fun for a person. The low way at the wheels still stops the walking script for up to a minute, in 3.5 as well.
