# 5.0: PAINT IS THE GAME (2026-12-28)
The owner: the mixture of looks is needlessly complicated. PAINT becomes the one foundation of everything and grows beyond what it was; nothing is simplified, nothing taken back; cinematic light and camera go into it, comic only for the greatest moments.

## Rulings
1. **One look, no choice.** DRAWN AS is gone from SETTINGS and pause, `prefs.art` is gone. The looks to compare with stay reachable for pictures only: `--art=paint`, `--art=cinematic` …. The hidden race and the hidden bull keep the iron they were made in.
2. **One light.** `view/light.gd` is a script of light: ten keys from the first roof (morning) over train, yard, fire, backstage, silence to the hall, its two redder stages and the morning after. Everything takes its colours from the same global values (`shaders/paint.gdshaderinc`), so two things in one picture cannot stand under two suns.
3. **One brush.** `tools/strokes.py` paints a tile of real strokes (tone, ridge, number of the stroke); all materials, the sky, the edge between light and shade, the halo and the boards of the menus use it.
4. **Colour has a job.** Indigo shade, gold light, vermilion for the king and the scarf, cyan for the thread alone.
5. **Comic is a guest.** Everyday blows have no drawn star any more. A rope of the king and his end turn the picture for about a third of a second into a bill of his show (gold rays, red king, ink in front) and the brush takes it away; SNAP! is written for a rope. Never twice in two seconds; FLASHES OFF: nothing of it.
6. **He is read first.** See the numbers below.

## What is new to see
- Theatre hall: a sun of gold leaf that stands behind the king's head, a town on strings, boxes with guests who jump when a rope goes, a wooden sea, gate, pilasters, catwalks. Two lamps in the dark, one on the king, one on him.
- Clouds that throw shadows over the roofs, tall windows whose light lies on the boards backstage.
- Roofs: bills, bunting, vanes, a sign, paper birds that fly off, a needle as tall as a house. Wheels of the yard: steps of planks with a fringe.
- He, his reel and the small puppets have a closed line of ink; in the dark the side of the lamp takes its colour.
- Menus, moves, report, pause, win: the same painted wood, no black glass.

## Measured (real game, software graphics; the pilot plays, not a person)
**How well he stands off from what is behind him** (`tools/pop.py`, pictures with and without him, mean dE76 over his pixels, 960x540; one moment a place, so a sample, not a proof):

| place | PAINT | CINEMATIC | 5.0 before the fix | 5.0 |
|---|---|---|---|---|
| roofs | 42.9 | 42.4 | - | 56.3 |
| train | 35.8 | 40.4 | - | 58.2 |
| yard | 43.7 | 43.3 | 39.2 | 43.3 |
| backstage | 43.8 | 45.6 | 48.9 | 53.8 |
| hall | 40.6 | 41.2 | 44.7 | 55.0 |
| hall, last rope | 54.3 | 63.7 | 48.9 | 58.4 |

The first comparison sheet showed the richer picture hiding him in the yard and in the hall. Three things answered it: a dab of light behind him (`plus_halo.gdshader`), his own blue lit in dark places, a line that is ink by day and light in the dark. On the lowest picture the line had been wider than his arm: it now follows the size of the picture.
"Before the fix" was measured with a slightly wider circle; read it as a direction only.

FRAMES
## Weak points, said openly
WEAK

## Checks
`-s tests/looks.gd` (one look, no screen offers another, the bill only for the greatest, once in two seconds, obeys FLASHES), `bash tools/perf.sh`, `--mask` with `tools/pop.py`. Look at `tools/kit_sheet.gd -- OUT.png name,name` for single pieces.
