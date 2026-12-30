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
