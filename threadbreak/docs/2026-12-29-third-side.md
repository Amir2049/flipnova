# 9.0 THE THIRD SIDE

**The owner (2026-12-29):** more action shots; full freedom; look for better skills; much more action; drop the annoying rules; change the background; if possible throw them suddenly into a third dimension; make a story; very strong action, world class, stunning. All decisions are handed over: nothing is asked, everything is written down here.

## The one idea
Until now the whole game was a picture seen from the side. **SEVER cuts the picture itself, and it has a third side.** The camera swings round behind the hero and he flies into the depth, with the same buttons and the same rules: leave the red line, HIT when the ring is blue, HIT when the gold ring closes. Nothing new has to be learned at the moment when everything looks new.

## The story, told in five lines and five pictures
1. *THE KING HAD ONE LAST HAND. SEVER. HE CUTS. YOU BIND.* Blue night, the moon in two.
2. He cuts the city. It falls. Violet and salmon.
3. *YOU THOUGHT THE WORLD WAS FLAT.* He cuts the picture. A tube of towers from all sides, one burning light at its end. **Real 3D.**
4. *BEHIND EVERY PICTURE THERE IS ONLY PAPER. SO HE DREW HIMSELF BIGGER.* White. A giant of ink. You run along his blade to his face, three times. The third time the needle goes through him.
5. *THE LAST CUT.* The picture hangs in two halves; you sew it, and him with it. Rose morning. *YOU DID NOT CUT HIM. YOU SEWED HIM.*

## What goes (annoying rules)
- **TWO WORLDS** is out: hold THREAD to open, a border that creeps back, rain from above, HIT that does nothing until it is open. Five rules for one place. Git has it (8.0).
- **HE GUARDS** no longer throws you back and takes your chain. HIT always does something: blade on blade, sparks, and after a few he answers: on CALM his guard breaks, else he comes himself (the ring: CLASH).
- LAST CUT: he pulls less often and tears less.
- Own rules lifted: the eye never nearer than 24 m, calm background, film at most a third. Kept: readable on a phone, colour never alone, at most one white picture in half a second, FLASHES and ZOOM off still work, no music, no AI-made assets, no copied persons or techniques.

## Approaches weighed
| | trades | |
|---|---|---|
| a film in 3D, play stays flat | cheap, but he only watches | no |
| free running in 3D with an eye he steers | a second stick, a new game, on two thumbs | no |
| **flying on a rail: he moves in the plane across the way, what threatens comes out of the depth** | one more file of rules; every old rule (line, ring, clash, ball) stays true because it lives in that plane | **chosen** |

## Rules (`sim/deep.gd`, owned by `sim/duel.gd`)
His plane stays x/y. The depth is one number each: `hz` = how far SEVER is ahead, `depth(c)` = how far a cut still is. View looks along -z.
- **THE THIRD SIDE (place 2, "fly")**: stick = where he flies (18 x 10.4 m), JUMP held = up, DASH = roll through anything, THREAD held = it pulls him to the next ring of thread; rings give speed and fill the knot. `cut` as before; `bar` = a fallen tower, a line 2.7 m wide each side. SEVER open: HIT, he flies into the depth to him.
- **THE GIANT (place 3, "run")**: he runs along a blade 150 to 190 m long at 26 m/s, x +-5; low lines: jump; standing lines and posts: aside; DASH through all. At its end he leaps, a ring closes on the eye: HIT (0.45 s wide on CALM). Missed: flicked back 60 m, one heart. Three eyes = three rounds, the last goes through.
- Whole fight with the scripted fighter: aim 100 to 130 s. Blind loops must not win on FAIR and FIERCE.

## Action in the side view
- HIT always flies (`guard`), the last blow of a chain sends him through the towers (`launch`, a shot of 0.8 s from below), the eye goes in to 17 m in a chain and swings to the other side with each blow.

## Shots (rules taken from two public MIT skills, `shot-director` and `camera-cinematography`)
One move per shot; a person in every wide one for scale; one screen direction (he goes right, then *into* the picture); shorter towards the end; silence before the blow; every shot changes what one knows.

## Plan
1. rules + tests (`tests/deep.gd`, `tests/duel.gd`), pilot, blind loops. 2. models (`tools/blender/deep.py`), sky, hero turned into the depth, camera, giant. 3. side view: guard, launch, eye. 4. words, HUD, menu, sounds. 5. all checks, pictures at 16:9 and 1280x592, clip, builds, push.
**Review focus:** dying in the depth and beginning there again; skipping a scene; ZOOM off (no swing of the camera, still playable); the thumbs over the red lines; a weak device (frame time).

## Results (2026-12-29)
**Where:** rules `sim/deep.gd`; picture `view/deep_place.gd` (tunnel, bars, rings, dashes, paper, blade), `view/giant.gd`, `shaders/deep_sky`, `deep_line`, `ink`, `rift_tube`; eye, shots, words, sounds `view/rift.gd`.
**Measured with rules at the buttons, not people.** 0.14 s late, one press in ten forgotten: 3 of 3 on CALM, FAIR and FIERCE, 118 to 132 s, 0 to 1 lives. Seven blind loops on each: none wins. Whole game (`tests/duel_game.gd`): through in about 120 s, about 30 s of 132 s are film, in 12 shots; he and SEVER never out of the picture.
**A frame** (processor graphics, 960x540, lowest picture, only to compare): city 32 ms, tunnel 63 -> 52 to 55, giant 56 -> 45 to 49. The towers were painted in any order and `discard` forbids the card to skip what is hidden: whole towers now have a shader without it (`rift_tube`) and are drawn near before far. No real phone was measured.
**Loudness**: -18.7 LUFS in the depth, peak -4.7 dBFS.
**Contrast of the hero** (`tools/pop.py`, wanted > 40): 44 to 71 in ten pictures.

### What the checks and skills found, and was repaired
- `audio-design` (measure, then ask what is heard): the wind and the steps follow his own speed, and on the third side his own x hardly moves: he flew at 62 m/s in silence. Wind, steps and passing towers now follow the way.
- `code-review`: (1) a line that cut him on the way to a guarding SEVER left a strike without a name: script errors, and he stood still for the rest of the fight; (2) an inline `if` had swallowed the shake and the cut of the picture in the city; (3) the giant's face jumped 25 m away in the moment it was hit. 1 and 3 have tests that failed first.
- `systematic-debugging`: the field of view of the depth was overwritten by `view/plus.gd`; the slow tunnel (above).
- `review-game-trailer` (look at the recording second by second): a story line came back a scene later. `view/hud.gd` counted pictures as sixtieths of a second and only while the film ran; at 30 pictures a second everything written that way stood twice as long. Four clocks, since older versions.
- `review-game-trailer` again: a black ball in the middle of the turn. He came from the city to the tunnel on the way (764 m in half a second) and the sky followed one picture late. Now he is there at once (test failed first) and the sky goes with the eye.
- `design-critique` on a phone's shape: stars and rings half a screen wide in the depth, SEVER's head cut off in his own close-up, an empty second in the turn: all three changed.
- `ux-copy`: "SPACE, and L goes through" -> "SPACE over it, L goes through it"; the hint leaves after 100 m of the first blade.

### Not done, known
- No finger on a real phone, no ear, no person has played it here.
- The first look at a line in the depth still stops about 0.25 s once without a shader cache.
- No new sound was recorded: the 117 files there are used again at other pitches.
