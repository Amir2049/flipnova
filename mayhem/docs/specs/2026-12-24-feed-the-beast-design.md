# 7.0 FEED THE BEAST: a new goal

## Why
The user, after 6.1: "The goal is still not fun, it must improve." The numbers agreed (`mizan/colossus.mjs`, 3 bots, 4 rounds): one round was 48 s with **one** goal moment in it (somebody stands as a giant), whoever had most clay after 15 s won **every** round, and falling off, the thing that happens most (8 times a minute) and is the funniest to look at, was worth nothing.

## The goal in one sentence
**A hungry beast lives under the island. Throw them in his mouth. First to seven bites wins.**

| Rule | Numbers (`FEAST` in `feast.js`) |
|---|---|
| Whoever goes over the rim or down a hole is eaten. Whoever hit them last (6 s) has a bite; nobody did: nobody has | `credit` 6 |
| Nobody is out. He chews, the eaten one steers a mark on the floor, he spits them onto it and the landing knocks people over | `chew` 1.0, `aim` 1.25, `fly` 0.8, `land` |
| OPEN WIDE: his chin on the rim, at the back or a side, never in front (you would see the back of his head). He sucks: standing still is fatal, running away works. What goes in counts double | first at 11 s, then every 15 s, 1.3 s warning, 7 s open, `suck` 4.4 m |
| Hanging by the fingers: he comes, looks a second, snaps | `stare` 1.0, `snap` 0.5 |
| Twenty lumps still make a giant, for 12 s. It wins nothing by itself: it is the best thrower there is, and a double bite | `hold` 12, `big` 2 |
| After 75 s he starves: the whole floor cracks, every bite is double. At 120 s whoever has most wins | `starve`, `end` |

The clay economy, heads, climbing, the breaking floor and the six stages stay: `Feast extends Colossus`. What changed is what they are *for*. Less clay = you fly further = you are easier to feed to him. COLOSSUS itself is now the first of the classic modes.

## Review (gameplay-design-review)
1. **Verb**: throw, punch, shove, all on the old buttons. New: steer where you land (the stick).
2. **Read**: a mouth, legs sticking out of it, a face flying onto a card.
3. **Decision**: go near the open mouth for a double, or stay clear? Spend a giant on throwing people or on staying alive?
4. **Counterplay**: 1.3 s warning and rings on the floor; run; climb; land on whoever is ahead.
5. **Interactions**: ledge, throws, giants, bombs, the breaking floor, heads, crates of clay.
6. **Agency**: he opens on a clock, but only a player puts somebody in.
7. **Engines**: elimination, impulses and velocities only; both pass the scenarios.

## Parts
- `src/game/feast.js` rules and bots' wishes, render-free, deterministic. `tests/feast.test.mjs`.
- `src/render/beast.js` his body: procedural clay, one list of numbers (`POSE`) says how he stands, so the replay can show him again.
- `src/game/feastFx.js` his acting, sounds (all from the sounds the game already had), headlines, the marks and the wind.
- `src/game/belly.js` HIS BELLY: every bite you ever gave him counts, won or lost; at 8, 20, 35, 55, 80, 110, 150 and 200 he burps up a hat or a new coat. Kept on the device, looks only.
- HUD: seven places on a card, the face of whoever was eaten in each (`ui.js` `_feastHud`, `bite`), tips that appear when they matter (`_feastTip`).
- `modeWorld.js`: `eat`, `nip`, `suck`, `fling`, `gravity`.

## Measured (bots, ODE, `mizan/castbalance.mjs`, `mizan/feast.mjs`, `mizan/beltbalance.mjs`)
| | COLOSSUS 6.1 | FEED THE BEAST |
|---|---|---|
| goal moments | 1 a round | 13 a minute (53 rounds, four players) |
| round | 48 s | 62 s |
| out of the game after a fall | | 2.3 to 2.9 s |
| who is ahead early also wins | 4 of 4 (at 15 s) | about half (at half time) |

An ordinary player (a bot of skill 0.45) won 4 of 6 first title fights, 3 of 6 at the first defence, 4 of 6 at the seventh. The thirteen fighters give him 3.1 to 4.7 bites a round.
These are bots. Whether it is fun, only people can say.

Pictures: `node mizan/feastshot.mjs --stage cake [--phone 1] [--belly 36]`.
