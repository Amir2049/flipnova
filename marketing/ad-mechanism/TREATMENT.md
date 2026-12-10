# FLIPNOVA — Inside One Flip (Color-Coded Mechanism, 1080×1920, ~56 s, no voice, no music)

**Machine:** FLIPNOVA's engine, built as a physical teaching model: a corridor (floor rail + ceiling rail, game units
1:1: ceiling y 36, floor y 156 → 120 px apart; Flippo 12 px), a TAP button, a fixed-step clock wheel, and a judge.

**Colour roles:** energy = INPUT (yellow) · transmission = CLOCK + GRAVITY (green) · control = JUDGE (violet) ·
accent = Flippo at his moment. Everything else is the neutral.

**Every number comes from the game's code** (js/core.js, js/game.js, js/level.js):
FF.STEP = 1/120 · FF.G = 2600 px/s² · FF.MAXV = 460 px/s · FF.FLIP_KICK = 60 px/s · flip cooldown 0.07 s ·
PERFECT = simulated "no flip" death within 0.26 s · hazards hit a box 1 px inside the art · logical screen 320×180 ·
~16,900 lines of JavaScript, no engine. Motion of Flippo is integrated with the game's own step function.

| # | t | Shot | Text (primary) |
|---|---|---|---|
| 1 | 0–5.5 | Opening differs from the demo: the machine arrives **exploded and assembles itself** (layers land, brass clacks). | FIG. 1 · Inside one FLIP |
| 2 | 5.5–11 | Slow orbit, everything neutral; grey Flippo runs on the floor. | Every flip passes through three systems. |
| 3 | 11–17 | Push-in on the TAP button; yellow dye spreads from the press point. | INPUT · one tap · then 0.07 s cooldown |
| 4 | 17–25 | Green dye flows to the clock wheel; the wheel steps one tooth per tick (SLOWED). Readout of the accumulator. | CLOCK · 120 physics ticks a second, whatever your frame rate |
| 5 | 25–31 | Green dye into the rails; gravity arrow on Flippo; real fall curve. | GRAVITY · 2,600 px/s² · top speed 460 px/s |
| 6 | 31–38 | Flippo takes the accent. SLOWED 10×: gravity × −1, kick 60 px/s, live vy readout, lands on the ceiling. | FLIP · gravity × −1 |
| 7 | 38–47 | **Climax:** violet judge. A spike ahead; at the tap a violet ghost replays the moment WITHOUT the flip and dies 0.2 s later. Silence → PERFECT. Section cut through the spike shows the 1 px inset hitbox (hatched). | JUDGE · replays your moment without the flip · dead within 0.26 s → PERFECT |
| 8 | 47–56 | Ending differs from the demo: **camera rises to the whole system** — this corridor is one plate of 12 worlds. Title block end card. | Built from scratch in JavaScript. FLIPNOVA · 12 WORLDS · 2 BOSS FIGHTS · 40+ SKINS · PLAY FREE · WEB + ANDROID · NO ADS |

**Differences from the demo (≥4 of 6):** subject (game engine, not a watch) · opening (exploded → assembles) ·
ending (rise to 12-world system) · structure (follow one input from tap to grade) · climax (a simulated ghost, not a
slowed tick) · sound (effects only, no instruments, no voice) · format (vertical).

**Sound:** effects only — clacks, ticks at the step rate (slowed), a swish for the cut, silence before PERFECT, one
bright chime-free click + whoosh. No music, no tonal instruments.
