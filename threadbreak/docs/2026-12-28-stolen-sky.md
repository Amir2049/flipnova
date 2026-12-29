# 6.0 THE STOLEN SKY (design)
The owner, 2026-12-28: far too much brown; make it very, very action; whoever sees it must be amazed; something else than the boss; something new; a story; legendary. Full freedom.

**One sentence:** the king has stolen the stars and hung them in his theatre as lamps; you are the last thread of the sky: swing from star to star, light them again, ride a whale sewn from the night, and outrun the storm that eats everything behind you.

**Core loop:** see a star -> hold THREAD -> fly -> the star burns again and a golden line joins it to the last one -> the storm is nearer if you wait.
Not a boss, no life bar, no waiting: something chases him from the first island to the last.

## Three ideas that were weighed
| idea | seen in 3 s without sound | uses what he likes (hanging, the train) | can be built without artists | |
|---|---|---|---|---|
| **The stolen sky**: chase through the stars on a whale | 5 | 5 | 4 | chosen |
| The town folds up like paper behind him | 4 | 3 | 2 (every house must fold) | |
| Inside the clock: everything turns | 3 | 4 | 4 | brown again |

## The way (`sim/sky.gd`), a little under two minutes without a mistake
| | what | what is new in it | intensity |
|---|---|---|---|
| 1 | the last roof, four stars | a star is a ring: it lights | .2 |
| 2 | first island: THE STORM WAKES | something hunts him; cloths that sink; a star in the king's cage | .6 |
| 3 | crows cut from black cloth | blow, or THREAD: they are rings too | .8 |
| 4 | a comet | hold on, it carries him | .4 |
| 5 | THE WHALE | he runs on its back while it swims; lightning; crows; it dives and he must hang on the stars; it leaps and throws him | .7 to 1 |
| 6 | two comets, straight up | from one to the other | .6 |
| 7 | THE HEART OF THE SKY | three black cords hold it: cut them, the storm on both sides | 1 |
| | the sky comes back | every star he lit is in the last picture | |

Rules of kindness: falling never kills, the whale's tail throws him up again (it costs the lead over the storm). The storm takes a heart and throws him forward. A constellation that is whole gives a heart back.

## Colour
Night above (indigo), a bright band where he flies (violet, rose, peach), a turquoise sea. Gold = star, cyan = thread, red = danger, black = the storm. No brown anywhere.

## Built (6.0)
What differs from the plan above: the first six places are longer, gaffs (the king's hooks) hang over the whale too, the cords of the heart are red (danger, readable against the storm), and in the end the whale leaps past the moon.

| what | where |
|---|---|
| rules, all numbers | `sim/sky.gd` (`N`, `STARS`, `ISLES`, `HOOKS`, `KNOTS`), hooks in `world.gd`, `player.gd`, `attacks.gd`; the player made of rules `sim/pilot_sky.gd` |
| the chapter in the game: eye, story, words, sounds, end, title picture | `view/heaven.gd` |
| the picture | `view/sky_place.gd`; model `tools/blender/sky.py` -> `models/sky.glb`; `shaders/sky_*.gdshader` (cloth = all solid things, far = sky, aurora, storm, the king's shadow; puff = cushions of cloud; sea; line) |
| light | `SKY_DAY`, `SKY_WAY` in `view/light.gd` |
| title | the box shows the whale. PLAY = the sky, THE PUPPET KING = the way to him as before (`road` in `view/menu.gd`) |
| kept | `prefs.far_sky`, `sky`, `sky_lit`, times `sky0`(`c`, `f`) |

**No more brown.** The palette of the old way changed too (`PAL`, `L` in `view/plus.gd`, `DAY` in `view/light.gd`): plum brick, lilac stone, rose wood. Share of brown pixels (hue 8 to 48, not pale, not bright) in ten pictures of the old way and the hall: 8 to 39 % before, 0.3 to 5 % after (what is left is gold in the shade). He still stands off everywhere: dE 46 to 60 on the old way, 44 to 65 in the sky (more than 40 is asked).

**Measured by the pilot, not by people:** clean run 71 to 73 s; unsteady hands (0.15 s late, one press in ten forgotten) home 6 of 6, 87 s on average, 12 to 18 of 28 stars; closed eyes never. Longest time without anything to do 3 s. A frame costs about what it costs on the roofs (34 ms against 40 on this processor, lowest level). Loudness -19.6 LUFS, peak -4.3 dBFS. Not measured: a real phone, the ear, whether it is fun.

**Found on the way:** `Kit.EVERYWHERE` ended at x = 900, the sky goes to 1090: no thread, sparks or tails were drawn over the last 190 m. `tests/seen.gd` now walks the sky as well. The storm's two sheets stood at infinity in the first frames (division by an eye that is not placed yet).

Checks: `-s tests/sky.gd` (54 rules) `[-- fly RUNS LATE SLOPPY EASE | -- blind EASE]`, `XDG_DATA_HOME=$(mktemp -d) … --fixed-fps 60 -s tests/sky_game.gd` (the whole chapter through the real game, menus included), `tests/soak.sh` (three runs in the sky). Pictures: `--sky --from=0..7 [--intro --idle] [--when=star,whole,comet,whale,leap,bolt_hit,knot_cut,free]`; title: `AUTO= bash tools/shots.sh …`.
