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
- Clips are written as poses in `view/moves.gd` and played by our own player (`view/actor.gd`), not by an AnimationTree: the blow's own clock (`hit_t`) drives the picture, so what is seen strikes when it strikes, at every speed, and nothing has to be kept equal by hand.
