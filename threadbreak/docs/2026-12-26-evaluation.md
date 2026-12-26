# THREADBREAK: continue or not (2026-12-26)
Method: `evaluating-game-ideas` (rubric, gates), `combat-design` and `game-detail-bar` (side view and action combat guides). Assumed creator: no budget, cannot test or design alone, plays football games with friends, phone first. Nobody has played it by hand for this report.

**Verdict: PIVOT.** As a boss rush (the first plan) it scores 17 of 35, which is KILL. The fight can be won without the thread, and it has no place for a friend.

Core loop: hold to swing, let go on the way up to gain speed, hit with that speed, do not fall.

## Who can beat the beast without playing the game (10 fights each, no retries counted)
| Player | On the thread | Won |
|---|---|---|
| pilot who plays properly, 0.25 s late | 36 % | 9 of 10 |
| the same pilot without a thread | 0 % | 3 of 10 |
| masher: runs at it, jumps, hits, never looks | 0 % | 3 of 10 |
| camper: stands in the corner and hits | 0 % | 3 of 10 |

A retry costs under a second, so 3 of 10 means anybody wins within a few tries and never needs the thread. Making it crash into the wall is about 4 % of the damage. A win takes the pilot about half a minute; the guide asks for 2 to 5 minutes.
`tests/run.gd -- lazy masher|walker|camper|pilot 10`

## Score
| Criterion | Boss rush | Race | Why |
|---|---|---|---|
| Simplicity | 3 | 4 | the race drops bosses and combat |
| Content cost | 2 | 5 | bosses are made by hand; tracks can be generated, and the pilot and the unsteady hands already check that they can be done |
| Virality | 3 | 3 | a swing reads without sound; nothing in it is new |
| Money | 2 | 3 | a race has natural breaks |
| Competition | 2 | 2 | SANABI (about 97 % positive, over 40 000 reviews), Grapple Dog (about 700 reviews, very positive), Stickman Hook on phones |
| Timing | 3 | 3 | no evidence of a rise or a fall |
| Fits this creator | 2 | 4 | friends, short matches; automation instead of hand design |
| **Total** | **17** | **24** | 24 is exactly the line for GO, and the race column is a guess until it is played |

## Missing against the guides
No pause at all, held buttons are not released when the window loses focus, no settings (shake, flashes, sound, keys), never opened on a real phone, sound never heard.

## What to keep
Movement, thread, picture, sounds, pilot, tests, builds. The beast stays as it is, or as an extra.

## When to stop
Three friends, one link, no explanation. If fewer than two of them ask for another race by themselves, stop the project. (This line is chosen here, it is not a market number.)
