# 14.0: THE ROPE IS THE WEAPON

The owner, after 13.0: the blows are boring, hanging and the thread are not made use of, and he wants it built, not talked about.

## What was measured before
- One button: a scripted player who only walks up and hammers HIT passes every fight with the small ones (12 + 9 + 6 + 9 + 9 down, hurt 3 times in 18 runs). He fails only at BIG JAW and LADY POINT.
- **Eight of the ten places where one fights had no ring over them.** Hanging, the thing the owner likes most, and fighting never met.
- On a ring HIT swings the blade (ORBIT SLASH) and that is all: nobody is taken, nobody is landed on.

## The rule behind it
A verb is boring when nobody asks for another one (action-combat-design ch. 03: change the enemies first, the numbers last). So:
1. **HIS STRINGS HOLD HIM.** Blows from the floor bring a small one to his knees, never down: he hangs in his strings, limp, for 2.4 s. Then THREAD (or a blow from above, a throw, a swing) ends him. Nobody does: he is pulled up again with half his strength, and strikes.
2. **Every kind asks for something else.** SOLDIER: soften, then thread. SHIELD: THREAD tears the shield out of his hands, and it is yours to whirl and throw; it comes back once from the wall. DROPPER: out of the way, then he lies there. ACROBAT (new): sits on a trapeze over the fight and throws clubs; from the floor nobody reaches him.
3. **A ring over every fight**, and three ways to use it as a weapon.

## The new blows (still four buttons and the stick)
| Where | Press | What |
|---|---|---|
| hanging, somebody ahead | HIT | WRECKING BALL: he takes him between his legs and swings on with him; whoever is in the way flies. HIT again or let go: thrown with all the speed of the swing |
| hanging | DOWN + HIT | BUNGEE: straight down on the thread, everybody round the place goes up, and the thread pulls him back to the ring |
| in the air, somebody 3 to 11 m away | HIT | HOOKED KICK: the thread catches him and pulls the hero in, feet first; he bounces off and the next one is in reach. Each of them once in a flight |
| somebody on the thread, a ring above | UP, let go | STRUNG UP: he hangs from the ring. Whoever strikes him makes him swing into the rest |
| before a shield | THREAD | TORN AWAY |

## Checks
`tests/rope.gd` (rules, written first), `tests/onebutton.gd` (the way with one habit only: hammering alone must not pass any fight), then everything there was.

## What came of it
Added while building, because the measurements asked for it:
- **THE SWOOP**: on a ring he goes to where the limp ones are, a little, when HIT is pressed: without it the wrecking ball met nobody in most swings.
- **WILD**: who was pulled up again strikes through soft blows for three seconds.
- **ONE LAST STRAND**: a king's rope cannot be cut by soft blows. The last strand needs a swing, a throw, a fall or a blow turned round (on CALM any blow, after 14 more).
- **Trying again**: who falls against BIG JAW or LADY POINT meets only them again, not the small ones before them.
- **When a king's rope on the way is cut** the small ones below come down limp, not dead: there is something to do with them at once.
- **The eye comes nearer in a fight** (`main.gd` `_ring_of`, `fight_k`): as near as everybody in it fits, from 24 m to 16.5 m at the nearest; on the rope it stands back again.

Numbers (scripted players without a picture, not people):
| | before 14.0 | 14.0 |
|---|---|---|
| only hammers HIT, three crowds for 40 s each: fights finished / felled / hurt | 19 / 69 / not noted | 2 / 15 / 6 |
| jumps and hammers | 30 / 109 / not noted | 4 / 22 / not noted |
| plays with everything | 20 / 76 / 8 | 19 / 74 / 1, with 23 kinds of blows |
| only hammers, on the way itself (from place 4, 7, 10; three tries each) | passed everywhere, hurt 3 times in 18 | 3 of 3 (hurt 3 times each), 0 of 3, 0 of 3 |

The king: with a late hand (0.15 s) mixing wins 2 of 2, only air 1 of 2, only thread 1 of 2, only the floor 0 of 2. Loops bred to beat him blindly still win on CALM (12 of 14) and seldom on FAIR (4 of 14); every one that wins uses the thread.

Not done: hidden things high up and a mark for each place (reasons to come back).
