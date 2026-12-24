# 9.0.1: no more standing still (2026-12-24)

The owner: "the game lags very, very badly; use modern techniques and find a solution". Earlier measurements stepped the game from a script and called it smooth; they could not see what a player sees. So first a new measurement: `mizan/stalls.mjs` opens the page like a person, presses FIGHT and lists every pause, with what the graphics chip was asked for during it.

## What was wrong (proven, in the order of how much it hurt)
1. **A computer whose browser has no graphics chip to use got the full picture**: about 230 ms a picture. It was offered the light one only the next time, after the lowest level had failed.
2. **Pressing FIGHT stood still for seconds** on a processor four times slower: 15 to 17 shaders made in one picture, each waited for (`getProgramInfoLog`), four portraits read back from the chip (`readPixels`), the arena built.
3. **A shader made at the first sight of each effect**, in the middle of the fight: 28 kinds over the eight arenas, 36 over the twenty mini games.
4. **The arena took about 70 % of what a picture costs**: every dot of floor and scenery ran a fighter's clay shader, and the sky was painted first and then covered.
5. **Every arena left its painted floor in the graphics memory** (about 4 MB on a phone, 15 on a computer): the longer the evening, the heavier the game.
6. A device that cannot hold 60 was told to draw every second picture even when it was already slower than 30; the search for the right level took ten seconds of stumbling.
7. After a heavy load the clock of the next picture could lie before the last one, and the game stood still for up to 0.6 s.

## What was done
- `lite.js`: a browser that paints with the processor is recognised by the name of its chip. `warm.js` `calibrate()`: behind the loading bar a real picture is drawn a few times at a level and timed on the chip (`fenceSync`); too dear, one level down. A computer that cannot hold the full picture starts again, once, with the light one. What was found is remembered.
- `warm.js`: `warm()` makes what the title needs; `Warmer` asks for all other kinds (about fifty) a few a picture behind the title and the arena card, in parallel (`KHR_parallel_shader_compile`), and draws each once under the floor. `checkShaderErrors` is off in the game people play.
- `faces.bin` (made by `mizan/facepack.mjs` from the game's own models): 78 portraits and 11 belts as finished pictures, 0.6 MB. A mixed fighter shows whose head he has until his own picture has come back, without waiting for it.
- `liteSet.js`: scenery that does not shine is lit per corner; each dot only mixes sun and shade by the shadow. A painted floor is multiplied, not toned again. Sky last, floor first, shadows every second picture.
- `sweep.js`: an arena's floor is given back. `levels.js`: windows of 0.9 s, and a phone that grows hot under a steady half gets the smallest picture. `_skip`: half means "not sooner than 33 ms", so a slow device no longer loses a turn.

## Measured (this machine has no graphics chip: compare the columns, do not read them as a phone's)
| | 9.0 | 9.0.1 |
|---|---|---|
| computer without graphics acceleration, one picture in the fight | 236 ms (the full picture; 9.0.1 with `lite=0`) | 34 ms |
| longest pause after pressing FIGHT, processor ×4 slower | 0.9 to 2.4 s | 0.25 to 0.35 s |
| the same, ×6 | not measured | 0.66 s |
| usual time between two drawn pictures in the fight, ×4 | 87 ms | 49 to 60 ms |
| pictures drawn in 12 s of fight, ×4 | 135 | 197 to 222 |
| one picture of the ring / the island at 1477×682 | 222 / 179 ms | 110 / 143 ms |
| shaders made after the first fight began: arenas / mini games | 28 / 36 | 0 to 1 / 0 |
| textures after three laps through all mini games | 20 and growing | 8 |

The price: the first visit loads longer (on this machine the title came after 4 to 5 s instead of 2.4 at ×4). Later visits skip the timing; how much that saves was not measured.

**Not known:** a real phone and the owner's own device; bots and a script played, not people. The full picture's scenery was not made cheaper, only chosen more carefully.
