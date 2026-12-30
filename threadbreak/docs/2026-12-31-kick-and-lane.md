# 16.0: THE FLYING KICK and THE LANE

Two milestones from the owner's brief. 01 is finished first and proven, 02 stands on it.

## 01 The flying kick

**The case.** In the film of 14.0, 5.62 to 6.1 s, one swing towards the guard: the sign says CUT, KICK HIM, TAKE HIM ALONG, KICK HIM, CUT, KICK HIM within 0.45 s. `tests/intent.gd -- old` plays that swing in the real game and presses HIT at 34 moments.

| | 14.0 | 16.0 |
|---|---|---|
| presses that did not do what the sign or the button said | 17 of 34 | 0 of 34 |
| steps on which sign and button say different things | 22 of 150 | 0 of 150 |
| changes of the sign in one swing | 6 | 1 |

**Why.** Four places decided for themselves: the blow (`player.gd _hit`), the sign (`guide.gd`), the button (`hud.gd now_does`), the hint (`main.gd _small`). Each measured the nearest thing in its own way.

**Now.** `sim/intent.gd` decides once in every step: blow, way, whom, word. Sign, button and blow read that one answer.
- Who was meant a moment ago is meant 0.8 m longer in flight (0.15 m on the floor). On the floor 0.8 m was too much: LADY POINT then won 8 of 15 fights she lost before.
- Somebody who is gone, or the stick the other way, ends that at once.
- A restart clears what was pressed before it.

**The kick** (`sim/air.gd`): let go, HIT before the landing. He keeps the speed of the swing (21 to 27 m/s), turns towards the one he means, the stick bends the way, the stick back takes it back. On a hit the guard flies along the kick; he springs up, or on with the stick held, or THREAD takes the next ring. On a miss he falls out of it and is free as soon as he stands.

**Cut or kick.** Both in front of him: the nearer one, the guard first. Stick up = the rope, always.

**The place** (THE STORM, x -402 to -365): the floor starts under the arch, the guard stands 9 m in, his rope 4.5 m behind him. Without a press he comes down at -400 to -391, before both. The whole landing is in the picture before he lets go. A bell at the edge starts it again; so does KICK AND SPAR in the pause menu and under THE PUPPET KING on the title.

**Proof.** `tests/entry.gd` (rules), `tests/intent.gd` (the 34 presses), `tests/press.gd` (the same plans with keyboard events and, apart from that, with two fingers on the glass: kick, cut, miss, kick then ring, landing).

## 02 The lane

**The place.** x -381 to -366, behind his rope: two soldiers, a bell at the entrance (-382.6) that starts it again, KICK AND SPAR on the title and in the pause menu starts before the rope. Optional: whoever runs on is not held. One comes, the other one stands 7.4 m from the player and waits. Whoever has a mate flying at him stops and looks.

**One button, one decision.** HIT means what `sim/player.gd choose()` says; stick, floor or air, and time change it. THREAD, JUMP and DASH get a second meaning only while somebody is up there because of him, and the button says so.

| on the floor, one near | | up there | |
|---|---|---|---|
| UP + HIT | he goes up, the hero stays | HIT, HIT, HIT | air lash, heel, axe |
| UP and a side + HIT | in an arc onto the one who stands there | DASH, then HIT | through him; the thread draws tight |
| then JUMP | after him | DOWN + HIT, short | over him and off his back |
| then THREAD, short | back to the hero | DOWN and a side + HIT | METEOR KICK, on the slant |
| then nothing | he comes down where he went up | DOWN + HIT held, let go | the charged slam |
| HIT as the blade comes, then HIT | thrown where the stick points | DASH, HIT on a blade, JUMP, THREAD to a ring | out of any of it |

**Bindings that were in the way.** UP + HIT was RISING THREAD: still so when nobody is near. THREAD held is the whirl as before, short is the recall. DOWN + HIT decides when it is let go of: short bounce, long slam. With a thumb the slant gives 0.5 to 0.6 upwards, not 0.7: the launch counts from about 33 degrees (found by the test on glass).

**Weight.** Numbers in `sim/air.gd L`. The pause belongs to the two it is about, the world goes on: uppercut 45 ms, through 30, meteor kick and throw 90, slam 100. What is pressed in it counts. A press is kept 0.34 s at most, and a later DASH or JUMP throws it away. A slam on nothing holds him 0.2 s longer. The dash comes back for a blow that meets, once a flight and a body; who is gone gives nothing.

**Bodies.** Each blow has its own poses (`view/moves.gd`) and its own answer (`Puppet.pose`): up = long and bent back, from the side = turns round himself, from above = pressed together. `--bare` hides numbers, names and particles: the pictures were judged like that too.

**The eye** goes up as soon as somebody is up: his head stays under the bar at the top, the floor stays in the picture.

**Found on the way**
- The bounce came only when he happened to be higher than the other one. Now he goes over him first; the same for the meteor kick, which used to go sideways.
- The second soldier walked backwards out of the arc.
- At the edge of the lane there was a line behind which no blade could reach.
- The hero stood behind the HUD during the slam (0.11 of the picture from the top on a phone, now 0.21 or lower).

**Proof** (scripts, not people)
- `tests/air.gd`: the rules. `tests/press.gd`: thirteen plans, five of them 01, with keyboard events and then with two fingers on the glass; it also measures how near his head comes to the bar.
- Blind loops on a flat floor, 40 s (`tests/crowd.gd`; 15.0 in brackets): HIT hammered 17 down (31), UP + HIT hammered 41 (37), UP HIT JUMP HIT HIT without looking 34 (61), the pilot 80 (88).
- King, eight fights each: the pilot won 8, the hammering one 1.

**Open**
- UP + HIT hammered is still worth more than HIT hammered, as before. It is stopped by shields and strong ones, not by soldiers.
- The place before the hall (10) can now be passed by hammering HIT, in 40 s; it could not in 45 s before.
- A real thumb on a real phone, and the sounds by ear.
