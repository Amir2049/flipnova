# 11.2: the feel of the bodies, ported from Ballistica

The owner: "what have you not ported? Port all the feel and everything", and before that "our game comes from BombSquad, which is fun and funny". 11.1 made bodies fly; this makes the flight itself funny. Only code ideas and numbers of Ballistica (MIT) were used, none of its assets.

## What was missing (read in the source, measured in the same physics core)
| in Ballistica | in 11.1 | now |
|---|---|---|
| a push is given at a point of head, torso and pelvis (`ApplyImpulse`), so a body turns over | the whole man was moved at once: 0.2 turns a flight | the same push at a point (`bsSpazTumble`): 1.3 to 1.6 turns; theirs 1 to 2.6 |
| a head that hits something hard hurts and dazes (`head whiplash`, `_hit_self`) | nothing | BUMP: thud in three sizes, stars, up to 110 health, a short daze; never the last blow |
| TNT: fists do nothing, a blast sets it off, twice as strong | wooden barrels that broke | red barrels in the fights: a blast or a hard throw lights them, 0.1 s later they go, and light the next one |
| a body blown apart by a big last blow (`shatter`) | he fell over | BURST: head, arms and legs go their own way and bounce; no gore, he is clay |
| a man in the air screams until the floor | a generic sound | a scream of his own, cut short by the landing |
| every character has his own voices | no voices at all | thirteen voices: hurt, effort, scream (CC0 recordings, `docs/AUDIO_LICENSES.md`) |
| a blast throws stones, sparks, lumps with a line of smoke, leaves a mark | smoke and stars | the same, half of it on phones |

Left out: their music (this game has none). The announcer, breaking ice, the curse's ticking and punched bombs were left out of 11.2 and came in 11.3 (`2026-12-25-port-the-rest-design.md`); ice, sticky and impact bombs, mines and the curse were already here, which this line first said wrongly.

## Where
`feel.js` (all numbers, render-free), `feelFx.js` (scream, bump, burst, TNT to see and hear), `voice.js` (whose voice), `src/render/keg.js` (the barrel), `spaz_core.cpp` (`bsSpazImpulse` = theirs exactly, the yardstick; `bsSpazTumble`; `bsSpazImpact`). Everything hangs on `g.slap.on`: the two fights and deathmatch, not the mini games.
The burst uses no new model: the fighters were sculpted lump by lump, hardly a triangle crosses a joint, so six bones are led by loose pieces for 1.6 s and put back. The replay records bones, so it shows it too.

## The review
Verb: the same buttons. Read: red with TNT on it, stars, pieces. Decision: lure somebody beside a barrel, throw a barrel, keep away from it. Counterplay: it says what it is, and fists never set it off. Agency: always somebody's blast. Engines: both; Rapier turns the ragdoll about its middle and takes the bump from its thump.

## Measured (bots; nobody real has played it)
| a minute, first fight | 11.1 | 11.2 |
|---|---|---|
| blows | 65.6 | 67.6 |
| flights | 23.4 | 22.4 |
| two or more flying at once | 4.2 | 4.2 |
| half the flights go up | 1.0 m | 1.4 m |
| share of the time somebody lies or flies limp | 50 % | 47 % |
| heads bumped | 0 | 14 |
| came apart | 0 | 1.1 |
With everything open: 18.4 flights and 1.1 TNT a minute (measured before the daze was shortened). Median round 40.6 s (32 rounds); score of the thirteen 1.00 to 2.10, 9 to 11 rounds each, so only a rough check. Rules p95 2.0 ms running alone.
Unit tests: 357. Scenarios: ODE 165/166 and then the one wrong setup (`feel_tnt`) corrected and passed; Rapier 165/166 (`crate_footing`, old). Online, two pages: brawl and 2 VS 2, 41/41 each. Shaders made late: 0.
Not known: whether the voices sound right (only their pitch and length were measured, nobody listened), whether real people laugh, how it runs on a real phone.
